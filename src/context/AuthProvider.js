import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import * as SecureStore from 'expo-secure-store'
import { Platform } from 'react-native'
import { supabase, friendlyError } from '../lib/supabase'
import { isDemo, supabaseAnonKey, supabaseUrl } from '../lib/config'
import { DEMO_CREDENTIALS, demo } from '../lib/demoData'
import { clearQueryCache } from '../lib/queryClient'
import { unregisterPush } from '../lib/push'

const AuthContext = createContext(null)
const PROFILE_KEY = 'nasirabad.profile'
const SIGN_IN_TIMEOUT_MS = 20000

export const PASSWORD_RULES = 'At least 8 characters, with at least one letter and one number.'

export function validateNewPassword(password) {
  if (password.length < 8) return 'Use at least 8 characters.'
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) return 'Include at least one letter and one number.'
  if (password.length > 72) return 'Use 72 characters or fewer.'
  return null
}

export function normalizeMemberCode(value) {
  const raw = String(value || '').toUpperCase().replace(/\s+/g, '')
  if (/^\d{1,6}$/.test(raw)) return `NWP-M-${raw.padStart(4, '0')}`
  const match = raw.match(/^(?:NWP-?)?M-?(\d{1,6})$/)
  if (match) return `NWP-M-${match[1].padStart(4, '0')}`
  return raw
}

async function readCachedProfile() {
  try {
    const raw = Platform.OS === 'web' ? globalThis.localStorage?.getItem(PROFILE_KEY) : await SecureStore.getItemAsync(PROFILE_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

async function writeCachedProfile(profile) {
  try {
    if (Platform.OS === 'web') {
      if (profile) globalThis.localStorage?.setItem(PROFILE_KEY, JSON.stringify(profile))
      else globalThis.localStorage?.removeItem(PROFILE_KEY)
    } else if (profile) {
      await SecureStore.setItemAsync(PROFILE_KEY, JSON.stringify(profile))
    } else {
      await SecureStore.deleteItemAsync(PROFILE_KEY)
    }
  } catch {
    // A missing profile cache only costs an extra network round trip.
  }
}

function pickProfile(row) {
  if (!row?.id) return null
  return {
    id: row.id,
    full_name: row.full_name,
    role: row.role,
    is_active: row.is_active,
    must_change_password: row.must_change_password,
  }
}

async function loadProfile(userId) {
  const { data, error } = await supabase.rpc('my_profile')
  if (error) {
    const cached = await readCachedProfile()
    if (cached?.id === userId) return cached
    throw new Error(friendlyError(error, 'Could not load your account.'))
  }
  const profile = pickProfile(data)
  await writeCachedProfile(profile)
  return profile
}

export function AuthProvider({ children }) {
  const [initializing, setInitializing] = useState(!isDemo)
  const [session, setSession] = useState(null)
  const [profile, setProfile] = useState(null)
  const [notice, setNotice] = useState(null)

  const resetLocal = useCallback(async (message = null) => {
    setSession(null)
    setProfile(null)
    setNotice(message)
    await writeCachedProfile(null)
    await clearQueryCache()
  }, [])

  const adoptSession = useCallback(
    async (nextSession) => {
      if (!nextSession) {
        setSession(null)
        setProfile(null)
        return
      }
      const nextProfile = await loadProfile(nextSession.user.id)
      if (!nextProfile || nextProfile.role !== 'member' || !nextProfile.is_active) {
        await supabase.auth.signOut({ scope: 'local' })
        await resetLocal(
          nextProfile && nextProfile.role !== 'member'
            ? 'This app is for registered members. Committee staff should use the Admin Dashboard.'
            : 'Your member login is inactive. Please contact the committee.',
        )
        return
      }
      setProfile(nextProfile)
      setSession(nextSession)
    },
    [resetLocal],
  )

  useEffect(() => {
    if (isDemo) return undefined

    let cancelled = false
    supabase.auth
      .getSession()
      .then(({ data }) => (cancelled ? null : adoptSession(data.session)))
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setInitializing(false)
      })

    const { data: listener } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (event === 'SIGNED_OUT') {
        setSession(null)
        setProfile(null)
      } else if (event === 'TOKEN_REFRESHED' && nextSession) {
        setSession(nextSession)
      }
    })

    return () => {
      cancelled = true
      listener.subscription.unsubscribe()
    }
  }, [adoptSession])

  const signIn = useCallback(
    async (memberCode, password) => {
      setNotice(null)
      const code = normalizeMemberCode(memberCode)

      if (isDemo) {
        await new Promise((resolve) => setTimeout(resolve, 700))
        if (code !== DEMO_CREDENTIALS.memberCode || password !== DEMO_CREDENTIALS.password) {
          throw new Error('Invalid Member Code or password.')
        }
        demo.reset()
        setProfile(demo.state.profile)
        setSession({ demo: true, user: { id: demo.state.profile.id } })
        return
      }

      const controller = new AbortController()
      const timer = setTimeout(() => controller.abort(), SIGN_IN_TIMEOUT_MS)
      let response
      try {
        response = await fetch(`${supabaseUrl}/functions/v1/member-sign-in`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            apikey: supabaseAnonKey,
            Authorization: `Bearer ${supabaseAnonKey}`,
          },
          body: JSON.stringify({ memberCode: code, password }),
          signal: controller.signal,
        })
      } catch (error) {
        throw new Error(
          error?.name === 'AbortError'
            ? 'The server is taking too long to answer. Check your signal and try again.'
            : 'No internet connection. Check your signal and try again.',
        )
      } finally {
        clearTimeout(timer)
      }

      const body = await response.json().catch(() => ({}))
      if (!response.ok || !body.session) {
        if (response.status === 429) {
          throw new Error(body.error || 'Too many attempts. Please wait 15 minutes and try again.')
        }
        if (response.status >= 500) throw new Error('The server could not sign you in right now. Please try again.')
        throw new Error(body.error || 'Invalid Member Code or password.')
      }

      const { data, error } = await supabase.auth.setSession({
        access_token: body.session.access_token,
        refresh_token: body.session.refresh_token,
      })
      if (error) throw new Error(friendlyError(error, 'Could not start your session.'))
      await adoptSession(data.session)
    },
    [adoptSession],
  )

  const changePassword = useCallback(
    async ({ currentPassword, newPassword }) => {
      const problem = validateNewPassword(newPassword)
      if (problem) throw new Error(problem)

      if (isDemo) {
        await new Promise((resolve) => setTimeout(resolve, 600))
        setProfile((current) => ({ ...current, must_change_password: false }))
        return
      }

      if (currentPassword !== undefined) {
        if (currentPassword === newPassword) throw new Error('Choose a password different from your current one.')
        const email = session?.user?.email
        const { error: verifyError } = await supabase.auth.signInWithPassword({ email, password: currentPassword })
        if (verifyError) throw new Error('Your current password is not correct.')
      }

      const { error } = await supabase.auth.updateUser({ password: newPassword })
      if (error) {
        if (/same|different/i.test(error.message)) throw new Error('Choose a password different from your current one.')
        throw new Error(friendlyError(error, 'Could not change your password.'))
      }
      const { error: completeError } = await supabase.rpc('complete_password_change')
      if (completeError) throw new Error(friendlyError(completeError, 'Could not finish the password change.'))

      const nextProfile = { ...profile, must_change_password: false }
      await writeCachedProfile(nextProfile)
      setProfile(nextProfile)
    },
    [profile, session],
  )

  const signOut = useCallback(async () => {
    if (isDemo) {
      await resetLocal()
      return
    }
    await unregisterPush()
    await supabase.auth.signOut({ scope: 'local' }).catch(() => {})
    await resetLocal()
  }, [resetLocal])

  const value = useMemo(
    () => ({
      initializing,
      session,
      profile,
      notice,
      mustChangePassword: Boolean(profile?.must_change_password),
      signIn,
      signOut,
      changePassword,
      clearNotice: () => setNotice(null),
    }),
    [initializing, session, profile, notice, signIn, signOut, changePassword],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside AuthProvider')
  return context
}
