import { Share, StyleSheet, Text, View } from 'react-native'
import { useLocalSearchParams } from 'expo-router'
import { useQuery } from '@tanstack/react-query'
import { BadgeCheck, Share2 } from 'lucide-react-native'
import { fetchReceipt } from '../../api'
import { keys } from '../../lib/queryClient'
import { useAccount } from '../../hooks/useAccount'
import { formatDate, formatDateTime, formatPkr, methodLabel, periodLabel } from '../../lib/format'
import { remainingBalance } from '../../lib/fees'
import { Button, ErrorState, Screen, ScreenHeader, SkeletonCard } from '../../components/ui'
import { BrandMark } from '../../components/Brand'
import { OfflineBanner } from '../../components/OfflineBanner'
import { colors, fonts, radius, shadow, space, type } from '../../theme'

function Line({ label, value, strong }) {
  return (
    <View style={styles.line}>
      <Text style={styles.lineLabel}>{label}</Text>
      <Text style={[styles.lineValue, strong && styles.lineStrong]} selectable>
        {value}
      </Text>
    </View>
  )
}

export default function ReceiptScreen() {
  const { id } = useLocalSearchParams()
  const { data: account } = useAccount()
  const { data: receipt, isPending, error, refetch, isRefetching } = useQuery({
    queryKey: keys.receipt(id),
    queryFn: () => fetchReceipt(id),
    staleTime: Infinity,
  })

  if (isPending) {
    return (
      <Screen>
        <ScreenHeader back title="Payment receipt" />
        <SkeletonCard lines={6} />
      </Screen>
    )
  }
  if (!receipt) {
    return (
      <Screen>
        <ScreenHeader back title="Payment receipt" />
        <OfflineBanner />
        <ErrorState message={error?.message} onRetry={refetch} retrying={isRefetching} />
      </Screen>
    )
  }

  const payment = receipt.payments || {}
  const bill = payment.bills || null
  const member = account?.member
  const connection = account?.connection
  const period = bill ? periodLabel(bill.period_year, bill.period_month) : 'Advance payment'
  const balance = bill ? remainingBalance(bill) : 0

  const share = () => {
    const lines = [
      'Nasirabad Water — Payment receipt',
      `Receipt: ${receipt.receipt_number}`,
      member ? `Member: ${member.full_name} (${member.member_code})` : null,
      `Month: ${period}`,
      `Amount paid: ${formatPkr(payment.amount, { decimals: true })}`,
      `Method: ${methodLabel(payment.method)}`,
      `Paid on: ${formatDate(payment.collected_at)}`,
    ].filter(Boolean)
    Share.share({ message: lines.join('\n') }).catch(() => {})
  }

  return (
    <Screen footer={<Button title="Share receipt" icon={Share2} variant="secondary" onPress={share} />}>
      <ScreenHeader back title="Payment receipt" subtitle={receipt.receipt_number} />

      <View style={styles.paper}>
        <View style={styles.paperHead}>
          <BrandMark size={44} />
          <View style={{ flex: 1 }}>
            <Text style={styles.org}>Nasirabad Water Pipeline</Text>
            <Text style={styles.orgSub}>Village water committee</Text>
          </View>
        </View>

        <View style={styles.amountBlock}>
          <Text style={styles.amountLabel}>Amount received</Text>
          <Text style={styles.amount}>{formatPkr(payment.amount, { decimals: true })}</Text>
          <View style={styles.stamp}>
            <BadgeCheck size={16} color={colors.success} />
            <Text style={styles.stampText}>Verified by the committee</Text>
          </View>
        </View>

        <View style={styles.perforation} />

        <Line label="Receipt number" value={receipt.receipt_number} strong />
        <Line label="Issued" value={formatDateTime(receipt.issued_at)} />
        {member ? <Line label="Member" value={member.full_name} /> : null}
        {member ? <Line label="Member Code" value={member.member_code} /> : null}
        {connection?.connection_code ? <Line label="Connection" value={connection.connection_code} /> : null}
        <Line label="Fee month" value={period} strong />
        <Line label="Payment method" value={methodLabel(payment.method)} />
        <Line label="Payment date" value={formatDate(payment.collected_at)} />
        {bill ? <Line label="Month fee" value={formatPkr(Number(bill.amount_due) + Number(bill.late_fee || 0), { decimals: true })} /> : null}
        {bill ? <Line label="Balance after payment" value={balance > 0 ? formatPkr(balance, { decimals: true }) : 'Fully paid'} /> : null}

        <Text style={styles.footer}>Keep this receipt as proof of payment. Ask the committee if any detail looks wrong.</Text>
      </View>
    </Screen>
  )
}

const styles = StyleSheet.create({
  paper: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: space.xl,
    gap: space.xs,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow.card,
  },
  paperHead: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  org: { fontFamily: fonts.bold, fontSize: 16, color: colors.text },
  orgSub: { ...type.small, color: colors.textMuted },
  amountBlock: { alignItems: 'center', paddingVertical: space.xl, gap: 4 },
  amountLabel: { ...type.caption, color: colors.textMuted, textTransform: 'uppercase' },
  amount: { fontFamily: fonts.bold, fontSize: 36, lineHeight: 44, color: colors.text },
  stamp: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: space.sm,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: radius.pill,
    backgroundColor: colors.successBg,
    borderWidth: 1,
    borderColor: colors.successBorder,
  },
  stampText: { fontFamily: fonts.semibold, fontSize: 13, color: colors.success },
  perforation: { borderTopWidth: 1.5, borderStyle: 'dashed', borderColor: colors.borderStrong, marginBottom: space.sm },
  line: { flexDirection: 'row', justifyContent: 'space-between', gap: space.lg, paddingVertical: 7 },
  lineLabel: { ...type.small, color: colors.textMuted },
  lineValue: { ...type.smallStrong, color: colors.text, flexShrink: 1, textAlign: 'right' },
  lineStrong: { fontFamily: fonts.bold, fontSize: 14 },
  footer: { ...type.small, color: colors.textSubtle, textAlign: 'center', marginTop: space.lg },
})
