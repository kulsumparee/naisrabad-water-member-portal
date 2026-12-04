import { useRef, useState } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { AlertCircle, Check, KeyRound, LockKeyhole } from 'lucide-react-native'
import { PASSWORD_RULES, useAuth, validateNewPassword } from '../context/AuthProvider'
import { Banner, Button, TextField } from './ui'
import { colors, space, type } from '../theme'

function Rule({ met, children }) {
  return (
    <View style={styles.rule}>
      <View style={[styles.ruleDot, met && styles.ruleDotMet]}>{met ? <Check size={11} color={colors.white} /> : null}</View>
      <Text style={[styles.ruleText, met && { color: colors.success }]}>{children}</Text>
    </View>
  )
}

export function PasswordForm({ askCurrent = false, submitLabel = 'Save new password', onDone }) {
  const { changePassword } = useAuth()
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState(null)
  const [saving, setSaving] = useState(false)
  const nextRef = useRef(null)
  const confirmRef = useRef(null)

  const submit = async () => {
    if (saving) return
    if (askCurrent && !current) {
      setError('Enter your current password.')
      return
    }
    const problem = validateNewPassword(next)
    if (problem) {
      setError(problem)
      return
    }
    if (next !== confirm) {
      setError('The two new passwords do not match.')
      return
    }
    setSaving(true)
    setError(null)
    try {
      await changePassword({ currentPassword: askCurrent ? current : undefined, newPassword: next })
      onDone?.()
    } catch (changeError) {
      setError(changeError.message)
      setSaving(false)
    }
  }

  return (
    <View style={{ gap: space.lg }}>
      {error ? (
        <Banner tone="danger" icon={AlertCircle}>
          {error}
        </Banner>
      ) : null}
      {askCurrent ? (
        <TextField
          label="Current password"
          icon={LockKeyhole}
          value={current}
          onChangeText={setCurrent}
          secure
          autoCapitalize="none"
          autoComplete="current-password"
          returnKeyType="next"
          onSubmitEditing={() => nextRef.current?.focus()}
        />
      ) : null}
      <TextField
        ref={nextRef}
        label="New password"
        icon={KeyRound}
        value={next}
        onChangeText={setNext}
        secure
        autoCapitalize="none"
        autoComplete="new-password"
        textContentType="newPassword"
        returnKeyType="next"
        onSubmitEditing={() => confirmRef.current?.focus()}
      />
      <TextField
        ref={confirmRef}
        label="Confirm new password"
        icon={KeyRound}
        value={confirm}
        onChangeText={setConfirm}
        secure
        autoCapitalize="none"
        autoComplete="new-password"
        returnKeyType="done"
        onSubmitEditing={submit}
        error={confirm && next !== confirm ? 'Passwords do not match yet.' : null}
      />
      <View style={styles.rules} accessibilityLabel={PASSWORD_RULES}>
        <Rule met={next.length >= 8}>At least 8 characters</Rule>
        <Rule met={/[A-Za-z]/.test(next) && /\d/.test(next)}>Contains a letter and a number</Rule>
        <Rule met={Boolean(confirm) && next === confirm}>Both entries match</Rule>
      </View>
      <Button title={submitLabel} onPress={submit} loading={saving} />
    </View>
  )
}

const styles = StyleSheet.create({
  rules: { gap: 6 },
  rule: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  ruleDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ruleDotMet: { backgroundColor: colors.success, borderColor: colors.success },
  ruleText: { ...type.small, color: colors.textMuted },
})
