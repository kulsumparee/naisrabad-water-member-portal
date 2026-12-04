import { useCallback, useState } from 'react'
import { Alert, Linking, Platform, StyleSheet, Text, View } from 'react-native'
import { useFocusEffect, useRouter } from 'expo-router'
import Constants from 'expo-constants'
import { BellRing, ChevronRight, KeyRound, LogOut, ShieldCheck } from 'lucide-react-native'
import { useAuth } from '../../context/AuthProvider'
import { useAccount } from '../../hooks/useAccount'
import { Banner, Button, Card, ErrorState, InfoRow, Screen, ScreenHeader, SectionTitle, SkeletonCard } from '../../components/ui'
import { OfflineBanner } from '../../components/OfflineBanner'
import { CATEGORY_LABEL, CONNECTION_STATUS } from '../../components/MonthRow'
import { formatDate, formatPhone, initials } from '../../lib/format'
import { pushPermissionStatus, registerForPush } from '../../lib/push'
import { isDemo } from '../../lib/config'
import { colors, fonts, radius, space, type } from '../../theme'

const PUSH_COPY = {
  granted: { label: 'On', tone: colors.success, body: 'Payment updates, fee reminders and committee notices arrive on this phone.' },
  denied: { label: 'Off', tone: colors.danger, body: 'Notifications are blocked. Turn them on to hear when a payment is approved.' },
  undetermined: { label: 'Not set', tone: colors.warning, body: 'Allow notifications to hear when a payment is approved.' },
  unsupported: { label: 'App only', tone: colors.textMuted, body: 'Push alerts work in the installed Android app. You can still read every update in Alerts.' },
}

export default function ProfileScreen() {
  const router = useRouter()
  const { signOut } = useAuth()
  const { data, isPending, error, refetch, isRefetching } = useAccount()
  const [pushStatus, setPushStatus] = useState(null)
  const [enabling, setEnabling] = useState(false)
  const [signingOut, setSigningOut] = useState(false)

  useFocusEffect(
    useCallback(() => {
      let active = true
      pushPermissionStatus()
        .then((status) => active && setPushStatus(status))
        .catch(() => active && setPushStatus('unsupported'))
      return () => {
        active = false
      }
    }, []),
  )

  const enablePush = async () => {
    setEnabling(true)
    try {
      const result = await registerForPush()
      if (result === 'denied') {
        if (Platform.OS === 'android') Linking.openSettings()
      }
      setPushStatus(await pushPermissionStatus())
    } catch {
      Alert.alert('Could not turn on notifications', 'Check your internet connection and try again.')
    } finally {
      setEnabling(false)
    }
  }

  const confirmSignOut = () => {
    const run = async () => {
      setSigningOut(true)
      await signOut()
    }
    if (Platform.OS === 'web') {
      run()
      return
    }
    Alert.alert('Sign out?', 'You will need your Member Code and password to sign in again.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign out', style: 'destructive', onPress: run },
    ])
  }

  if (isPending) {
    return (
      <Screen inTabs>
        <ScreenHeader title="My profile" />
        <SkeletonCard lines={2} />
        <SkeletonCard lines={4} />
      </Screen>
    )
  }

  const member = data?.member
  const connection = data?.connection
  const connectionMeta = CONNECTION_STATUS[connection?.status] || CONNECTION_STATUS.applied
  const push = PUSH_COPY[pushStatus] || PUSH_COPY.undetermined

  return (
    <Screen inTabs onRefresh={refetch} refreshing={isRefetching}>
      <ScreenHeader title="My profile" />
      <OfflineBanner />

      {member ? (
        <>
          <View style={styles.identity}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{initials(member.full_name)}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{member.full_name}</Text>
              <Text style={styles.code} selectable>
                {member.member_code}
              </Text>
            </View>
          </View>

          <SectionTitle>Personal details</SectionTitle>
          <Card style={styles.listCard}>
            <InfoRow label="Member Code" value={member.member_code} />
            <InfoRow label="Phone" value={formatPhone(member.phone)} />
            <InfoRow label="Area" value={member.area || connection?.area || '—'} />
            <InfoRow label="Address" value={member.address} />
            <InfoRow label="Member since" value={formatDate(member.created_at)} last />
          </Card>

          <SectionTitle>Water connection</SectionTitle>
          <Card style={styles.listCard}>
            <InfoRow label="Connection" value={connection?.connection_code || 'Not assigned'} />
            <InfoRow label="Type" value={connection ? CATEGORY_LABEL[connection.category] || connection.category : '—'} />
            <InfoRow label="Status" value={connection ? connectionMeta.label : '—'} valueColor={connection ? connectionMeta.fg : undefined} last />
          </Card>
          <Text style={styles.footnote}>Details wrong? Ask the committee to update your record.</Text>
        </>
      ) : (
        <ErrorState message={error?.message} onRetry={refetch} retrying={isRefetching} />
      )}

      <SectionTitle>Notifications</SectionTitle>
      <Card style={{ gap: space.md }}>
        <View style={styles.settingRow}>
          <View style={styles.settingIcon}>
            <BellRing size={20} color={colors.brand600} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.settingTitle}>Push notifications</Text>
            <Text style={styles.settingBody}>{push.body}</Text>
          </View>
          <Text style={[styles.settingState, { color: push.tone }]}>{push.label}</Text>
        </View>
        {pushStatus && !['granted', 'unsupported'].includes(pushStatus) && !isDemo ? (
          <Button title={pushStatus === 'denied' ? 'Open settings' : 'Turn on notifications'} variant="secondary" size="sm" onPress={enablePush} loading={enabling} />
        ) : null}
      </Card>

      <SectionTitle>Security</SectionTitle>
      <Card onPress={() => router.push('/security')} accessibilityLabel="Change password" style={styles.settingRow}>
        <View style={styles.settingIcon}>
          <KeyRound size={20} color={colors.brand600} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.settingTitle}>Change password</Text>
          <Text style={styles.settingBody}>Update the password you use to sign in.</Text>
        </View>
        <ChevronRight size={18} color={colors.textSubtle} />
      </Card>

      {isDemo ? (
        <Banner tone="info" icon={ShieldCheck} title="Demo mode">
          This build shows sample data. Add the Supabase URL and anon key to connect it to the committee database.
        </Banner>
      ) : null}

      <Button title="Sign out" variant="danger" icon={LogOut} onPress={confirmSignOut} loading={signingOut} />
      <Text style={styles.version}>Nasirabad Water · version {Constants.expoConfig?.version || '1.0.0'}</Text>
    </Screen>
  )
}

const styles = StyleSheet.create({
  identity: { flexDirection: 'row', alignItems: 'center', gap: space.lg },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: radius.pill,
    backgroundColor: colors.brand800,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontFamily: fonts.bold, fontSize: 22, color: colors.white },
  name: { fontFamily: fonts.bold, fontSize: 20, lineHeight: 26, color: colors.text },
  code: { ...type.bodyStrong, color: colors.brand600 },
  listCard: { paddingVertical: space.xs },
  footnote: { ...type.small, color: colors.textSubtle, marginTop: -space.sm },
  settingRow: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  settingIcon: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    backgroundColor: colors.brand50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  settingTitle: { ...type.bodyStrong, color: colors.text },
  settingBody: { ...type.small, color: colors.textMuted },
  settingState: { fontFamily: fonts.semibold, fontSize: 13 },
  version: { ...type.small, color: colors.textSubtle, textAlign: 'center' },
})
