import { Pressable, StyleSheet, Text, View } from 'react-native'
import { useRouter } from 'expo-router'
import {
  AlertTriangle,
  Bell,
  CalendarClock,
  CheckCircle2,
  Clock3,
  Home as HomeIcon,
  MapPin,
  PlugZap,
  Send,
  Wallet,
  XCircle,
} from 'lucide-react-native'
import { useAccount, useNotifications } from '../../hooks/useAccount'
import { Banner, Button, Card, ErrorState, InfoRow, Screen, SectionTitle, SkeletonCard, StatusPill } from '../../components/ui'
import { OfflineBanner } from '../../components/OfflineBanner'
import { CATEGORY_LABEL, CONNECTION_STATUS, MonthRow } from '../../components/MonthRow'
import { formatDate, formatPkr, periodLabel } from '../../lib/format'
import { STATUS } from '../../lib/fees'
import { colors, fonts, radius, space, type } from '../../theme'

function greeting() {
  const hour = new Date().getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
}

function Stat({ label, value, tone, icon: Icon }) {
  return (
    <View style={styles.stat}>
      <View style={[styles.statIcon, { backgroundColor: tone.bg }]}>
        <Icon size={16} color={tone.fg} />
      </View>
      <Text style={styles.statValue} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  )
}

function CurrentMonthCard({ row, onPay, onOpen }) {
  if (!row) {
    return (
      <View style={styles.hero}>
        <Text style={styles.heroEyebrow}>This month</Text>
        <Text style={styles.heroAmount}>No fee yet</Text>
        <Text style={styles.heroNote}>The committee has not billed this month. Pull down to refresh later.</Text>
      </View>
    )
  }
  const canPay = row.billed && row.remaining > 0 && row.status !== STATUS.PENDING
  return (
    <View style={styles.hero}>
      <View style={styles.heroTop}>
        <Text style={styles.heroEyebrow}>{periodLabel(row.year, row.month)}</Text>
        <StatusPill status={row.status} />
      </View>
      <Text style={styles.heroAmount}>{formatPkr(row.fee)}</Text>
      <Text style={styles.heroNote}>
        {row.status === STATUS.PAID
          ? `Paid${row.latestReceipt ? ` on ${formatDate(row.latestReceipt.paidAt)}` : ''}. Thank you!`
          : row.status === STATUS.PENDING
            ? 'Your payment proof is with the committee for checking.'
            : row.paid > 0
              ? `${formatPkr(row.paid)} paid, ${formatPkr(row.remaining)} still due.`
              : row.dueDate
                ? `Monthly water fee · due ${formatDate(row.dueDate)}`
                : 'Monthly water fee'}
      </Text>
      <View style={styles.heroActions}>
        {canPay ? (
          <Button title="Pay this month" icon={Send} onPress={onPay} style={styles.heroPrimary} />
        ) : null}
        <Button title="Details" variant="onDark" onPress={onOpen} style={[styles.heroSecondary, !canPay && { flex: 1 }]} />
      </View>
    </View>
  )
}

export default function DashboardScreen() {
  const router = useRouter()
  const { data, rows, summary, isPending, isError, error, refetch, isRefetching } = useAccount()
  const { unread, refetch: refetchNotifications } = useNotifications()

  const refresh = () => {
    refetch()
    refetchNotifications()
  }

  if (isPending) {
    return (
      <Screen inTabs>
        <SkeletonCard lines={1} />
        <SkeletonCard lines={3} />
        <SkeletonCard lines={4} />
      </Screen>
    )
  }

  if (!data) {
    return (
      <Screen inTabs onRefresh={refresh} refreshing={isRefetching}>
        <OfflineBanner />
        <ErrorState message={error?.message} onRetry={refetch} retrying={isRefetching} />
      </Screen>
    )
  }

  const { member, connection } = data
  const connectionMeta = CONNECTION_STATUS[connection?.status] || CONNECTION_STATUS.applied
  const rejected = rows.find((row) => row.status === STATUS.REJECTED)
  const pendingCount = summary.pendingCount
  const firstName = (member.full_name || '').split(' ')[0]

  return (
    <Screen inTabs onRefresh={refresh} refreshing={isRefetching}>
      <View style={styles.topBar}>
        <View style={{ flex: 1 }}>
          <Text style={styles.greeting}>{greeting()},</Text>
          <Text style={styles.name} numberOfLines={1}>
            {member.full_name || firstName}
          </Text>
          <View style={styles.codeChip}>
            <Text style={styles.codeText} selectable>
              {member.member_code}
            </Text>
          </View>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={unread ? `${unread} unread notifications` : 'Notifications'}
          onPress={() => router.push('/notifications')}
          style={({ pressed }) => [styles.bell, pressed && { opacity: 0.6 }]}
        >
          <Bell size={22} color={colors.brand800} />
          {unread > 0 ? <View style={styles.bellDot} /> : null}
        </Pressable>
      </View>

      <OfflineBanner />
      {isError ? (
        <Banner tone="warning" icon={AlertTriangle}>
          {`Showing saved information. ${error?.message || ''}`.trim()}
        </Banner>
      ) : null}

      <CurrentMonthCard
        row={summary.current}
        onPay={() => router.push({ pathname: '/pay', params: { month: summary.current.key } })}
        onOpen={() => router.push(`/month/${summary.current.key}`)}
      />

      <View style={styles.stats}>
        <Stat
          label="Outstanding"
          value={formatPkr(summary.totalOutstanding)}
          icon={Wallet}
          tone={summary.totalOutstanding > 0 ? { fg: colors.danger, bg: colors.dangerBg } : { fg: colors.success, bg: colors.successBg }}
        />
        <Stat label="Total paid" value={formatPkr(summary.totalPaid)} icon={CheckCircle2} tone={{ fg: colors.success, bg: colors.successBg }} />
        <Stat
          label={summary.unpaidMonths === 1 ? 'Unpaid month' : 'Unpaid months'}
          value={String(summary.unpaidMonths)}
          icon={CalendarClock}
          tone={summary.unpaidMonths > 0 ? { fg: colors.warning, bg: colors.warningBg } : { fg: colors.success, bg: colors.successBg }}
        />
      </View>

      {pendingCount > 0 ? (
        <Banner tone="info" icon={Clock3} title="Waiting for verification">
          {`${pendingCount} payment${pendingCount === 1 ? ' is' : 's are'} with the committee. You will get a notification when it is checked.`}
        </Banner>
      ) : null}
      {rejected ? (
        <Card onPress={() => router.push(`/month/${rejected.key}`)} style={styles.rejectedCard} accessibilityLabel="Open rejected payment">
          <XCircle size={20} color={colors.danger} />
          <View style={{ flex: 1 }}>
            <Text style={styles.rejectedTitle}>{periodLabel(rejected.year, rejected.month)} payment was rejected</Text>
            <Text style={styles.rejectedBody} numberOfLines={2}>
              {rejected.latestSubmission?.rejection_reason || 'Tap to see the reason and send it again.'}
            </Text>
          </View>
        </Card>
      ) : null}

      {summary.totalOutstanding > 0 && !(summary.current?.billed && summary.current.remaining > 0 && summary.current.status !== STATUS.PENDING) ? (
        <Button title={`Pay outstanding (${formatPkr(summary.totalOutstanding)})`} icon={Send} onPress={() => router.push('/pay')} />
      ) : null}

      <SectionTitle>Connection</SectionTitle>
      <Card>
        <View style={styles.connHeader}>
          <View style={styles.connIcon}>
            <PlugZap size={20} color={colors.brand600} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.connCode}>{connection?.connection_code || 'No connection yet'}</Text>
            <Text style={styles.connType}>
              {connection ? `${CATEGORY_LABEL[connection.category] || connection.category} connection` : 'Ask the committee about your connection'}
            </Text>
          </View>
          {connection ? (
            <View style={[styles.connStatus, { backgroundColor: connectionMeta.bg }]}>
              <Text style={[styles.connStatusText, { color: connectionMeta.fg }]}>{connectionMeta.label}</Text>
            </View>
          ) : null}
        </View>
        <View style={styles.addressRow}>
          <MapPin size={16} color={colors.textMuted} />
          <Text style={styles.addressText}>{connection?.area || member.area || 'Area not set'}</Text>
        </View>
        <View style={styles.addressRow}>
          <HomeIcon size={16} color={colors.textMuted} />
          <Text style={styles.addressText}>{member.address}</Text>
        </View>
        {data.billingInfo?.monthly_fee != null ? (
          <InfoRow label="Monthly fee" value={formatPkr(data.billingInfo.monthly_fee)} last />
        ) : null}
      </Card>

      {rows.length ? (
        <>
          <SectionTitle
            action={
              <Pressable onPress={() => router.push('/fees')} hitSlop={10} accessibilityRole="link">
                <Text style={styles.link}>See all</Text>
              </Pressable>
            }
          >
            Recent months
          </SectionTitle>
          <Card style={{ padding: 0, overflow: 'hidden' }}>
            {rows.slice(0, 3).map((row, index, list) => (
              <MonthRow key={row.key} row={row} last={index === list.length - 1} />
            ))}
          </Card>
        </>
      ) : null}
    </Screen>
  )
}

const styles = StyleSheet.create({
  topBar: { flexDirection: 'row', alignItems: 'flex-start', gap: space.md, paddingTop: space.sm },
  greeting: { ...type.body, color: colors.textMuted },
  name: { fontFamily: fonts.bold, fontSize: 24, lineHeight: 30, color: colors.text },
  codeChip: {
    alignSelf: 'flex-start',
    marginTop: 6,
    backgroundColor: colors.brand100,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  codeText: { fontFamily: fonts.semibold, fontSize: 12, color: colors.brand800, letterSpacing: 0.4 },
  bell: {
    width: 46,
    height: 46,
    borderRadius: radius.pill,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bellDot: {
    position: 'absolute',
    top: 11,
    right: 12,
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: colors.danger,
    borderWidth: 1.5,
    borderColor: colors.card,
  },
  hero: { backgroundColor: colors.brand900, borderRadius: radius.xl, padding: space.xl, gap: space.sm },
  heroTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: space.sm },
  heroEyebrow: { ...type.smallStrong, color: colors.brand200, textTransform: 'uppercase', letterSpacing: 0.8 },
  heroAmount: { fontFamily: fonts.bold, fontSize: 36, lineHeight: 44, color: colors.white },
  heroNote: { ...type.body, color: colors.brand100 },
  heroActions: { flexDirection: 'row', gap: space.sm, marginTop: space.sm },
  heroPrimary: { flex: 1.4, backgroundColor: colors.accent500, borderColor: colors.accent500 },
  heroSecondary: { flex: 1 },
  stats: { flexDirection: 'row', gap: space.sm },
  stat: {
    flex: 1,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: space.md,
    gap: 6,
  },
  statIcon: { width: 30, height: 30, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center' },
  statValue: { fontFamily: fonts.bold, fontSize: 17, color: colors.text },
  statLabel: { ...type.small, color: colors.textMuted },
  rejectedCard: { flexDirection: 'row', gap: space.md, borderColor: colors.dangerBorder, backgroundColor: colors.dangerBg },
  rejectedTitle: { ...type.smallStrong, color: colors.danger },
  rejectedBody: { ...type.small, color: colors.text, marginTop: 2 },
  connHeader: { flexDirection: 'row', alignItems: 'center', gap: space.md, marginBottom: space.md },
  connIcon: {
    width: 42,
    height: 42,
    borderRadius: radius.md,
    backgroundColor: colors.brand50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  connCode: { fontFamily: fonts.semibold, fontSize: 16, color: colors.text },
  connType: { ...type.small, color: colors.textMuted },
  connStatus: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill },
  connStatusText: { fontFamily: fonts.semibold, fontSize: 12 },
  addressRow: { flexDirection: 'row', gap: space.sm, alignItems: 'flex-start', paddingVertical: 4 },
  addressText: { ...type.body, color: colors.text, flex: 1 },
  link: { ...type.smallStrong, color: colors.brand600 },
})
