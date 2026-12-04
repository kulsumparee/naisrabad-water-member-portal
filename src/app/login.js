import { useRef, useState } from 'react'
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { AlertCircle, IdCard, Info, LockKeyhole, LogIn, ShieldCheck } from 'lucide-react-native'
import { useAuth } from '../context/AuthProvider'
import { Banner, Button, TextField } from '../components/ui'
import { BrandLockup } from '../components/Brand'
import { OfflineBanner } from '../components/OfflineBanner'
import { isDemo } from '../lib/config'
import { DEMO_CREDENTIALS } from '../lib/demoData'
import { colors, fonts, radius, shadow, space, type } from '../theme'

export default function LoginScreen() {
  const insets = useSafeAreaInsets()
  const { signIn, notice, clearNotice } = useAuth()
  const [memberCode, setMemberCode] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const passwordRef = useRef(null)

  const submit = async () => {
    if (submitting) return
    if (!memberCode.trim() || !password) {
      setError('Enter your Member Code and password.')
      return
    }
    setSubmitting(true)
    setError(null)
    clearNotice()
    try {
      await signIn(memberCode, password)
    } catch (signInError) {
      setError(signInError.message)
      setSubmitting(false)
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.brand900 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled" bounces={false}>
        <View style={[styles.hero, { paddingTop: insets.top + space.xxl }]}>
          <BrandLockup inverted />
          <Text style={styles.heroTitle}>Your water fees, payments and receipts in one place.</Text>
          <View style={styles.heroPoints}>
            <Text style={styles.heroPoint}>Check what is due each month</Text>
            <Text style={styles.heroPoint}>Send JazzCash, Easypaisa or bank payment proof</Text>
            <Text style={styles.heroPoint}>Get committee notices on your phone</Text>
          </View>
        </View>

        <View style={[styles.sheet, { paddingBottom: insets.bottom + space.xxl }]}>
          <View>
            <Text style={styles.sheetTitle} accessibilityRole="header">
              Member sign in
            </Text>
            <Text style={styles.sheetSubtitle}>Use the Member Code and password given by the committee.</Text>
          </View>

          <OfflineBanner message="You are offline. Connect to the internet to sign in." />
          {notice ? (
            <Banner tone="warning" icon={AlertCircle}>
              {notice}
            </Banner>
          ) : null}
          {error ? (
            <Banner tone="danger" icon={AlertCircle}>
              {error}
            </Banner>
          ) : null}

          <TextField
            label="Member Code"
            icon={IdCard}
            placeholder="NWP-M-0001"
            value={memberCode}
            onChangeText={(value) => {
              setMemberCode(value)
              if (error) setError(null)
            }}
            autoCapitalize="characters"
            autoCorrect={false}
            autoComplete="username"
            textContentType="username"
            returnKeyType="next"
            onSubmitEditing={() => passwordRef.current?.focus()}
            hint="You can also type just the number, for example 1."
          />
          <TextField
            ref={passwordRef}
            label="Password"
            icon={LockKeyhole}
            placeholder="Enter your password"
            value={password}
            onChangeText={(value) => {
              setPassword(value)
              if (error) setError(null)
            }}
            secure
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="current-password"
            textContentType="password"
            returnKeyType="go"
            onSubmitEditing={submit}
          />

          <Button title="Sign in" icon={LogIn} onPress={submit} loading={submitting} />

          <View style={styles.help}>
            <ShieldCheck size={18} color={colors.brand600} />
            <Text style={styles.helpText}>
              Forgot your password or have no login yet? Ask the water committee to reset it from the Admin Dashboard.
            </Text>
          </View>

          {isDemo ? (
            <View style={styles.demo}>
              <View style={{ flexDirection: 'row', gap: space.sm, alignItems: 'center' }}>
                <Info size={16} color={colors.accent700} />
                <Text style={styles.demoTitle}>Demo mode</Text>
              </View>
              <Text style={styles.demoText}>
                This build is not connected to the live database. Sign in with {DEMO_CREDENTIALS.memberCode} and password{' '}
                {DEMO_CREDENTIALS.password} to explore sample data.
              </Text>
              <Button
                title="Fill demo login"
                variant="secondary"
                size="sm"
                onPress={() => {
                  setMemberCode(DEMO_CREDENTIALS.memberCode)
                  setPassword(DEMO_CREDENTIALS.password)
                  setError(null)
                }}
              />
            </View>
          ) : null}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  hero: { paddingHorizontal: space.xxl, paddingBottom: space.xxxl + space.lg, gap: space.lg },
  heroTitle: { fontFamily: fonts.bold, fontSize: 26, lineHeight: 33, color: colors.white, marginTop: space.md },
  heroPoints: { gap: 6 },
  heroPoint: { ...type.small, color: colors.brand200 },
  sheet: {
    flexGrow: 1,
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.xl + 6,
    borderTopRightRadius: radius.xl + 6,
    marginTop: -space.xl,
    paddingHorizontal: space.xl,
    paddingTop: space.xxl + 4,
    gap: space.lg,
    ...shadow.raised,
  },
  sheetTitle: { ...type.title, color: colors.text },
  sheetSubtitle: { ...type.body, color: colors.textMuted, marginTop: 4 },
  help: {
    flexDirection: 'row',
    gap: space.sm,
    padding: space.md,
    borderRadius: radius.md,
    backgroundColor: colors.brand50,
  },
  helpText: { ...type.small, color: colors.brand800, flex: 1 },
  demo: {
    gap: space.sm,
    padding: space.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.accent100,
    backgroundColor: colors.accent50,
  },
  demoTitle: { ...type.smallStrong, color: colors.accent700 },
  demoText: { ...type.small, color: colors.text },
})
