import { AppState, Platform } from 'react-native'
import { createClient } from '@supabase/supabase-js'
import { isConfigured, supabaseAnonKey, supabaseUrl } from './config'
import { secureStorage } from './secureStorage'

export const supabase = isConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        storage: secureStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
      },
    })
  : null

if (supabase && Platform.OS !== 'web') {
  AppState.addEventListener('change', (state) => {
    if (state === 'active') supabase.auth.startAutoRefresh()
    else supabase.auth.stopAutoRefresh()
  })
}

// PostgREST/RPC errors carry Postgres messages written for members (see the
// submit_payment function), so pass those through and replace transport errors.
export function friendlyError(error, fallback = 'Something went wrong. Please try again.') {
  if (!error) return fallback
  const message = String(error.message || error)
  if (/network request failed|failed to fetch|fetch failed|timeout/i.test(message)) {
    return 'No internet connection. Check your signal and try again.'
  }
  if (/jwt|refresh token|session/i.test(message)) {
    return 'Your session has ended. Please sign in again.'
  }
  if (/permission denied|row-level security/i.test(message)) {
    return 'You do not have access to this information.'
  }
  return message.length > 200 ? fallback : message
}
