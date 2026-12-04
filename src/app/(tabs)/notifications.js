import { Pressable, StyleSheet, Text, View } from 'react-native'
import { useRouter } from 'expo-router'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import {
  AlertTriangle,
  BellOff,
  BellRing,
  CalendarClock,
  CheckCheck,
  CheckCircle2,
  Clock3,
  Droplets,
  FileText,
  Megaphone,
  PlugZap,
  ReceiptText,
  XCircle,
} from 'lucide-react-native'
import { useNotifications } from '../../hooks/useAccount'
import { markAllNotificationsRead, markNotificationRead } from '../../api'
import { keys } from '../../lib/queryClient'
import { relativeTime } from '../../lib/format'
import { Banner, Button, Card, EmptyState, ErrorState, Screen, ScreenHeader, SkeletonCard } from '../../components/ui'
import { OfflineBanner } from '../../components/OfflineBanner'
import { colors, fonts, radius, space, type } from '../../theme'

const KIND_META = {
  payment_submitted: { icon: Clock3, fg: colors.warning, bg: colors.warningBg, label: 'Payment' },
  payment_approved: { icon: CheckCircle2, fg: colors.success, bg: colors.successBg, label: 'Payment' },
  payment_rejected: { icon: XCircle, fg: colors.danger, bg: colors.dangerBg, label: 'Payment' },
  payment: { icon: ReceiptText, fg: colors.success, bg: colors.successBg, label: 'Receipt' },
  bill: { icon: FileText, fg: colors.brand600, bg: colors.brand50, label: 'Bill' },
  fee_reminder: { icon: CalendarClock, fg: colors.warning, bg: colors.warningBg, label: 'Reminder' },
  interruption: { icon: Droplets, fg: colors.danger, bg: colors.dangerBg, label: 'Water interruption' },
  general: { icon: Megaphone, fg: colors.accent700, bg: colors.accent50, label: 'Committee notice' },
  connection: { icon: PlugZap, fg: colors.brand600, bg: colors.brand50, label: 'Connection' },
}

const PAYMENT_KINDS = ['payment_submitted', 'payment_approved', 'payment_rejected', 'payment', 'bill', 'fee_reminder']

export default function NotificationsScreen() {
  const router = useRouter()
  const queryClient = useQueryClient()
  const { data, unread, isPending, isError, error, refetch, isRefetching } = useNotifications()

  const setRead = (predicate) => {
    const now = new Date().toISOString()
    queryClient.setQueryData(keys.notifications, (current) =>
      (current || []).map((row) => (predicate(row) && !row.read_at ? { ...row, read_at: now } : row)),
    )
  }

  const markOne = useMutation({
    mutationFn: markNotificationRead,
    onMutate: (id) => setRead((row) => row.id === id),
    onError: () => queryClient.invalidateQueries({ queryKey: keys.notifications }),
  })

  const markAll = useMutation({
    mutationFn: markAllNotificationsRead,
    onMutate: () => setRead(() => true),
    onError: () => queryClient.invalidateQueries({ queryKey: keys.notifications }),
  })

  const open = (item) => {
    if (!item.read_at) markOne.mutate(item.id)
    if (PAYMENT_KINDS.includes(item.kind)) router.push('/fees')
  }

  const header = (
    <ScreenHeader
      title="Notifications"
      subtitle={unread ? `${unread} unread` : 'You are all caught up'}
      right={
        unread > 0 ? (
          <Button title="Mark all read" icon={CheckCheck} size="sm" variant="ghost" onPress={() => markAll.mutate()} />
        ) : null
      }
    />
  )

  if (isPending) {
    return (
      <Screen inTabs>
        {header}
        <SkeletonCard lines={2} />
        <SkeletonCard lines={2} />
        <SkeletonCard lines={2} />
      </Screen>
    )
  }

  if (!data) {
    return (
      <Screen inTabs onRefresh={refetch} refreshing={isRefetching}>
        {header}
        <OfflineBanner />
        <ErrorState message={error?.message} onRetry={refetch} retrying={isRefetching} />
      </Screen>
    )
  }

  return (
    <Screen inTabs onRefresh={refetch} refreshing={isRefetching}>
      {header}
      <OfflineBanner />
      {isError ? (
        <Banner tone="warning" icon={AlertTriangle}>
          {`Showing saved notifications. ${error?.message || ''}`.trim()}
        </Banner>
      ) : null}

      {data.length === 0 ? (
        <EmptyState
          icon={BellOff}
          title="No notifications yet"
          message="Payment updates, fee reminders and committee announcements will show up here."
        />
      ) : (
        <Card style={{ padding: 0, overflow: 'hidden' }}>
          {data.map((item, index) => {
            const meta = KIND_META[item.kind] || { icon: BellRing, fg: colors.brand600, bg: colors.brand50, label: 'Update' }
            const Icon = meta.icon
            const isUnread = !item.read_at
            return (
              <Pressable
                key={item.id}
                accessibilityRole="button"
                accessibilityLabel={`${isUnread ? 'Unread. ' : ''}${item.title}. ${item.body}`}
                onPress={() => open(item)}
                style={({ pressed }) => [
                  styles.item,
                  index < data.length - 1 && styles.divider,
                  isUnread && styles.unread,
                  pressed && { backgroundColor: colors.brand50 },
                ]}
              >
                <View style={[styles.icon, { backgroundColor: meta.bg }]}>
                  <Icon size={20} color={meta.fg} />
                </View>
                <View style={{ flex: 1, gap: 3 }}>
                  <View style={styles.titleRow}>
                    <Text style={[styles.kind, { color: meta.fg }]}>{meta.label}</Text>
                    <Text style={styles.time}>{relativeTime(item.created_at)}</Text>
                  </View>
                  <Text style={[styles.title, isUnread && { fontFamily: fonts.bold }]}>{item.title}</Text>
                  <Text style={styles.body}>{item.body}</Text>
                </View>
                {isUnread ? <View style={styles.dot} accessibilityElementsHidden /> : null}
              </Pressable>
            )
          })}
        </Card>
      )}
    </Screen>
  )
}

const styles = StyleSheet.create({
  item: { flexDirection: 'row', gap: space.md, padding: space.lg, alignItems: 'flex-start' },
  divider: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  unread: { backgroundColor: '#F7FBFE' },
  icon: { width: 40, height: 40, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  titleRow: { flexDirection: 'row', justifyContent: 'space-between', gap: space.sm },
  kind: { ...type.caption, textTransform: 'uppercase' },
  time: { ...type.small, color: colors.textSubtle },
  title: { fontFamily: fonts.semibold, fontSize: 15, lineHeight: 21, color: colors.text },
  body: { ...type.small, color: colors.textMuted },
  dot: { width: 9, height: 9, borderRadius: 5, backgroundColor: colors.brand500, marginTop: 6 },
})
