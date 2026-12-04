import { KeyboardAvoidingView, Platform, StyleSheet, Text, View } from 'react-native'
import { ShieldCheck, LogOut } from 'lucide-react-native'
import { useAuth } from '../context/AuthProvider'
import { Button, Screen } from '../components/ui'
import { PasswordForm } from '../components/PasswordForm'
import { BrandLockup } from '../components/Brand'
import { colors, radius, space, type } from '../theme'

export default function ChangePasswordScreen() {
  const { profile, signOut } = useAuth()
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen>
        <BrandLockup />
        <View style={styles.intro}>
          <View style={styles.introIcon}>
            <ShieldCheck size={26} color={colors.brand600} />
          </View>
          <Text style={styles.title} accessibilityRole="header">
            Create your own password
          </Text>
          <Text style={styles.body}>
            {profile?.full_name ? `Assalam-o-Alaikum, ${profile.full_name}. ` : ''}
            The committee gave you a temporary password. Choose a new one that only you know before you continue.
          </Text>
        </View>
        <PasswordForm submitLabel="Save and continue" />
        <Button title="Sign out" variant="ghost" icon={LogOut} onPress={signOut} />
      </Screen>
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  intro: { gap: space.sm, marginTop: space.md },
  introIcon: {
    width: 52,
    height: 52,
    borderRadius: radius.md,
    backgroundColor: colors.brand50,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: space.xs,
  },
  title: { ...type.title, color: colors.text },
  body: { ...type.body, color: colors.textMuted },
})
