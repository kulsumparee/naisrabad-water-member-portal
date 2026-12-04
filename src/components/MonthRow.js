import { Pressable, StyleSheet, Text, View } from 'react-native'
import { ChevronRight } from 'lucide-react-native'
import { useRouter } from 'expo-router'
import { StatusPill } from './ui'
import { formatDate, formatPkr, periodLabel } from '../lib/format'
import { STATUS } from '../lib/fees'
import { colors, fonts, radius, space, type } from '../theme'

export const CONNECTION_STATUS = {
  active: { label: 'Active', fg: colors.success, bg: colors.successBg },
  applied: { label: 'Application pending', fg: colors.warning, bg: colors.warningBg },
  suspended: { label: 'Suspended', fg: colors.warning, bg: colors.warningBg },
  disconnected: { label: 'Disconnected', fg: colors.danger, bg: colors.dangerBg },
  rejected: { label: 'Rejected', fg: colors.danger, bg: colors.dangerBg },
}

export const CATEGORY_LABEL = { residential: 'Residential', commercial: 'Commercial' }

function detailLine(row) {
  if (row.status === STATUS.PAID) {
    return row.latestReceipt ? `Paid ${formatDate(row.latestReceipt.paidAt)} · ${row.latestReceipt.receiptNumber}` : 'Paid in full'
  }
  if (row.status === STATUS.PENDING) return `Sent ${formatDate(row.latestSubmission.submitted_at)} · awaiting committee`
  if (row.status === STATUS.REJECTED) return 'Payment proof rejected · tap for reason'
  if (row.status === STATUS.PARTIAL) return `${formatPkr(row.paid)} paid · ${formatPkr(row.remaining)} left`
  return row.dueDate ? `${row.overdue ? 'Was due' : 'Due'} ${formatDate(row.dueDate)}` : 'Not billed yet'
}

export function MonthRow({ row, last = false }) {
  const router = useRouter()
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${periodLabel(row.year, row.month)}, ${formatPkr(row.fee)}`}
      onPress={() => router.push(`/month/${row.key}`)}
      style={({ pressed }) => [styles.row, !last && styles.divider, pressed && { backgroundColor: colors.brand50 }]}
    >
      <View style={styles.dateBadge}>
        <Text style={styles.dateMonth}>{periodLabel(row.year, row.month).slice(0, 3).toUpperCase()}</Text>
        <Text style={styles.dateYear}>{row.year}</Text>
      </View>
      <View style={{ flex: 1, gap: 4 }}>
        <View style={styles.topLine}>
          <Text style={styles.amount}>{formatPkr(row.status === STATUS.PAID ? row.paid : row.remaining || row.fee)}</Text>
          <StatusPill status={row.status} compact />
        </View>
        <Text style={[styles.detail, row.overdue && row.status !== STATUS.PENDING && { color: colors.danger }]} numberOfLines={1}>
          {detailLine(row)}
        </Text>
      </View>
      <ChevronRight size={18} color={colors.textSubtle} />
    </Pressable>
  )
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.md, paddingHorizontal: space.lg },
  divider: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  dateBadge: {
    width: 50,
    height: 50,
    borderRadius: radius.md,
    backgroundColor: colors.brand50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateMonth: { fontFamily: fonts.bold, fontSize: 14, color: colors.brand700, letterSpacing: 0.5 },
  dateYear: { fontFamily: fonts.medium, fontSize: 11, color: colors.brand600 },
  topLine: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm },
  amount: { fontFamily: fonts.semibold, fontSize: 16, color: colors.text },
  detail: { ...type.small, color: colors.textMuted },
})
