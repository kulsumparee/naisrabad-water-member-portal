import { useState } from 'react'
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { useRouter } from 'expo-router'
import { AlertTriangle, ReceiptText, Send } from 'lucide-react-native'
import { useAccount } from '../../hooks/useAccount'
import { Banner, Button, Card, EmptyState, ErrorState, Screen, ScreenHeader, SkeletonCard } from '../../components/ui'
import { OfflineBanner } from '../../components/OfflineBanner'
import { MonthRow } from '../../components/MonthRow'
import { formatPkr } from '../../lib/format'
import { STATUS, payableRows } from '../../lib/fees'
import { colors, fonts, radius, space, type } from '../../theme'

const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'due', label: 'Due', match: [STATUS.UNPAID, STATUS.PARTIAL, STATUS.REJECTED] },
  { id: 'pending', label: 'Pending', match: [STATUS.PENDING] },
  { id: 'paid', label: 'Paid', match: [STATUS.PAID] },
]

export default function FeesScreen() {
  const router = useRouter()
  const { data, rows, summary, isPending, isError, error, refetch, isRefetching } = useAccount()
  const [filter, setFilter] = useState('all')

  if (isPending) {
    return (
      <Screen inTabs>
        <ScreenHeader title="Monthly fees" />
        <SkeletonCard lines={2} />
        <SkeletonCard lines={5} />
      </Screen>
    )
  }

  if (!data) {
    return (
      <Screen inTabs onRefresh={refetch} refreshing={isRefetching}>
        <ScreenHeader title="Monthly fees" />
        <OfflineBanner />
        <ErrorState message={error?.message} onRetry={refetch} retrying={isRefetching} />
      </Screen>
    )
  }

  const active = FILTERS.find((item) => item.id === filter)
  const visible = active.match ? rows.filter((row) => active.match.includes(row.status)) : rows
  const canPay = payableRows(rows).length > 0

  return (
    <Screen
      inTabs
      onRefresh={refetch}
      refreshing={isRefetching}
      footer={canPay ? <Button title="Pay a monthly fee" icon={Send} onPress={() => router.push('/pay')} /> : null}
    >
      <ScreenHeader title="Monthly fees" subtitle="Fees, payments and receipts for each month" />
      <OfflineBanner />
      {isError ? (
        <Banner tone="warning" icon={AlertTriangle}>
          {`Showing saved information. ${error?.message || ''}`.trim()}
        </Banner>
      ) : null}

      <Card style={styles.summary}>
        <View style={styles.summaryItem}>
          <Text style={styles.summaryLabel}>Outstanding</Text>
          <Text style={[styles.summaryValue, { color: summary.totalOutstanding > 0 ? colors.danger : colors.success }]}>
            {formatPkr(summary.totalOutstanding)}
          </Text>
          <Text style={styles.summaryHint}>
            {summary.unpaidMonths} unpaid month{summary.unpaidMonths === 1 ? '' : 's'}
          </Text>
        </View>
        <View style={styles.summaryDivider} />
        <View style={styles.summaryItem}>
          <Text style={styles.summaryLabel}>Total paid</Text>
          <Text style={[styles.summaryValue, { color: colors.success }]}>{formatPkr(summary.totalPaid)}</Text>
          <Text style={styles.summaryHint}>
            {rows.filter((row) => row.status === STATUS.PAID).length} months fully paid
          </Text>
        </View>
      </Card>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>
        {FILTERS.map((item) => {
          const count = item.match ? rows.filter((row) => item.match.includes(row.status)).length : rows.length
          const selected = item.id === filter
          return (
            <Pressable
              key={item.id}
              accessibilityRole="tab"
              accessibilityState={{ selected }}
              onPress={() => setFilter(item.id)}
              style={[styles.chip, selected && styles.chipSelected]}
            >
              <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
                {item.label} · {count}
              </Text>
            </Pressable>
          )
        })}
      </ScrollView>

      {visible.length ? (
        <Card style={{ padding: 0, overflow: 'hidden' }}>
          {visible.map((row, index) => (
            <MonthRow key={row.key} row={row} last={index === visible.length - 1} />
          ))}
        </Card>
      ) : (
        <EmptyState
          icon={ReceiptText}
          title={rows.length ? `No ${active.label.toLowerCase()} months` : 'No fees yet'}
          message={
            rows.length
              ? 'Try another filter to see the rest of your months.'
              : 'Your monthly fees will appear here once the committee starts billing your connection.'
          }
        />
      )}
    </Screen>
  )
}

const styles = StyleSheet.create({
  summary: { flexDirection: 'row', alignItems: 'stretch' },
  summaryItem: { flex: 1, gap: 2 },
  summaryDivider: { width: 1, backgroundColor: colors.border, marginHorizontal: space.lg },
  summaryLabel: { ...type.small, color: colors.textMuted },
  summaryValue: { fontFamily: fonts.bold, fontSize: 22, lineHeight: 28 },
  summaryHint: { ...type.small, color: colors.textSubtle },
  filters: { gap: space.sm, paddingVertical: 2 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.card,
  },
  chipSelected: { backgroundColor: colors.brand800, borderColor: colors.brand800 },
  chipText: { fontFamily: fonts.medium, fontSize: 13, color: colors.text },
  chipTextSelected: { color: colors.white },
})
