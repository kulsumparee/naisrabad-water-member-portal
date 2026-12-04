import { Alert, KeyboardAvoidingView, Platform, Text } from 'react-native'
import { useRouter } from 'expo-router'
import { Screen, ScreenHeader } from '../components/ui'
import { PasswordForm } from '../components/PasswordForm'
import { colors, type } from '../theme'

export default function SecurityScreen() {
  const router = useRouter()
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen>
        <ScreenHeader back title="Change password" />
        <Text style={{ ...type.body, color: colors.textMuted }}>
          Enter your current password, then choose a new one. You will stay signed in on this phone.
        </Text>
        <PasswordForm
          askCurrent
          onDone={() => {
            if (Platform.OS === 'web') router.back()
            else Alert.alert('Password changed', 'Use your new password the next time you sign in.', [{ text: 'OK', onPress: () => router.back() }])
          }}
        />
      </Screen>
    </KeyboardAvoidingView>
  )
}
