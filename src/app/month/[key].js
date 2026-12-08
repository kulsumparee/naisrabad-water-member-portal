import { useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { ChevronRight, Clock3, ImageIcon, ReceiptText, Send, XCircle } from 'lucide-react-native'
import { useAccount } from '../../hooks/useAccount'
import { Banner, Button, Card, EmptyState, ErrorState, InfoRow, Screen, ScreenHeader, SectionTitle, SkeletonCard, StatusPill } from '../../components/ui'
import { OfflineBanner } from '../../components/OfflineBanner'
import { ProofViewer } from '../../components/ProofViewer'
import { formatDate, formatDateTime, formatPkr, methodLabel, periodLabel } from '../../lib/format'
import { STATUS } from '../../lib/fees'
import { colors, fonts, radius, space, type } from '../../theme'

const SUBMISSION_STATUS = {
  pending_verification: STATUS.PENDING,
  approved: STATUS.PAID,
  rejected: STATUS.REJECTED,
}

export default function MonthScreen() {
  const { key } = useLocalSearchParams()
  const router = useRouter()
  const { data, rows, isPending, error, refetch, isRefetching } = useAccount()
  const [proofPath, setProofPath] = useState(null)

  if (isPending) {
    return (
      <Screen>
        <ScreenHeader back title="Month details" />
        <SkeletonCard lines={2} />
        <SkeletonCard lines={5} />
      </Screen>
    )
  }
  if (!data) {
    return (
      <Screen>
        <ScreenHeader back title="Month details" />
        <ErrorState message={error?.message} onRetry={refetch} retrying={isRefetching} />
      </Screen>
    )
  }

  const row = rows.find((item) => item.key === key)
  if (!row) {
    return (
      <Screen>
        <ScreenHeader back title="Month details" />
        <EmptyState icon={ReceiptText} title="Month not found" message="This month is not on your account." />
      </Screen>
    )
  }

  const latest = row.latestSubmission
  const canPay = row.billed && row.remaining > 0 && row.status !== STATUS.PENDING
  const payLabel = row.status === STATUS.REJECTED ? 'Send payment again' : row.paid > 0 ? 'Pay the remaining balance' : 'Pay this month'

  return (
    <Screen
      onRefresh={refetch}
      refreshing={isRefetching}
      footer={canPay ? <Button title={payLabel} icon={Send} onPress={() => router.push({ pathname: '/pay', params: { month: row.key } })} /> : null}
    >
      <ScreenHeader back title={periodLabel(row.year, row.month)} subtitle="Monthly water fee" />
      <OfflineBanner />

      <Card style={styles.statusCard}>
        <StatusPill status={row.status} />
        <Text style={styles.bigAmount}>{formatPkr(row.status === STATUS.PAID ? row.paid : row.remaining)}</Text>
        <Text style={styles.bigCaption}>
          {row.status === STATUS.PAID ? 'Paid in full' : row.status === STATUS.PENDING ? 'Remaining while the committee checks your proof' : 'Remaining balance'}
        </Text>
      </Card>

      {row.status === STATUS.REJECTED && latest ? (
        <Banner tone="danger" icon={XCircle} title="Your payment proof was rejected">
          <Text style={styles.bannerText}>{latest.rejection_reason || 'No reason was given.'}</Text>
          <Text style={styles.bannerMeta}>Checked {formatDateTime(latest.reviewed_at)}. Fix the problem and send it again.</Text>
        </Banner>
      ) : null}
      {row.status === STATUS.PENDING && latest ? (
        <Banner tone="warning" icon={Clock3} title="Pending verification">
          {`You sent ${formatPkr(latest.amount)} by ${methodLabel(latest.method)} on ${formatDateTime(latest.submitted_at)}. The committee will approve it or tell you what is wrong.`}
        </Banner>
      ) : null}

      <SectionTitle>Breakdown</SectionTitle>
      <Card style={{ paddingVertical: space.xs }}>
        <InfoRow label="Monthly fee" value={formatPkr(row.fee - row.lateFee, { decimals: true })} />
        {row.lateFee > 0 ? <InfoRow label="Late fee" value={formatPkr(row.lateFee, { decimals: true })} valueColor={colors.danger} /> : null}
        <InfoRow label="Amount paid" value={formatPkr(row.paid, { decimals: true })} valueColor={row.paid > 0 ? colors.success : undefined} />
        <InfoRow label="Remaining balance" value={formatPkr(row.remaining, { decimals: true })} strong valueColor={row.remaining > 0 ? colors.danger : colors.success} />
        <InfoRow label="Due date" value={row.dueDate ? formatDate(row.dueDate) : 'Not billed yet'} />
        <InfoRow label="Payment date" value={row.latestReceipt ? formatDate(row.latestReceipt.paidAt) : '—'} />
        <InfoRow label="Receipt number" value={row.latestReceipt?.receiptNumber || '—'} last />
      </Card>

      {row.receipts.length ? (
        <>
          <SectionTitle>Receipts</SectionTitle>
          <Card style={{ padding: 0, overflow: 'hidden' }}>
            {row.receipts.map((receipt, index) => (
              <Pressable
                key={receipt.receiptId}
                accessibilityRole="button"
                accessibilityLabel={`Open receipt ${receipt.receiptNumber}`}
                onPress={() => router.push(`/receipt/${receipt.receiptId}`)}
                style={({ pressed }) => [
                  styles.listRow,
                  index < row.receipts.length - 1 && styles.divider,
                  pressed && { backgroundColor: colors.brand50 },
                ]}
              >
                <View style={[styles.listIcon, { backgroundColor: colors.successBg }]}>
                  <ReceiptText size={18} color={colors.success} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.listTitle}>{receipt.receiptNumber}</Text>
                  <Text style={styles.listMeta}>
                    {formatPkr(receipt.amount)} · {methodLabel(receipt.method)} · {formatDate(receipt.paidAt)}
                  </Text>
                </View>
                <ChevronRight size={18} color={colors.textSubtle} />
              </Pressable>
            ))}
          </Card>
        </>
      ) : null}

      {row.submissions.length ? (
        <>
          <SectionTitle>Payments sent from the app</SectionTitle>
          <Card style={{ padding: 0, overflow: 'hidden' }}>
            {row.submissions.map((submission, index) => (
              <View key={submission.id} style={[styles.submission, index < row.submissions.length - 1 && styles.divider]}>
                <View style={styles.submissionTop}>
                  <Text style={styles.listTitle}>
                    {formatPkr(submission.amount)} · {methodLabel(submission.method)}
                  </Text>
                  <StatusPill status={SUBMISSION_STATUS[submission.status]} compact />
                </View>
                <Text style={styles.listMeta}>
                  Sent {formatDateTime(submission.submitted_at)}
                  {submission.transaction_ref ? ` · Ref ${submission.transaction_ref}` : ''}
                </Text>
                {submission.status === 'rejected' && submission.rejection_reason ? (
                  <Text style={styles.reason}>Reason: {submission.rejection_reason}</Text>
                ) : null}
                {submission.proof_path ? (
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => setProofPath(submission.proof_path)}
                    style={({ pressed }) => [styles.proofLink, pressed && { opacity: 0.6 }]}
                    hitSlop={6}
                  >
                    <ImageIcon size={15} color={colors.brand600} />
                    <Text style={styles.proofLinkText}>View screenshot</Text>
                  </Pressable>
                ) : null}
              </View>
            ))}
          </Card>
        </>
      ) : null}

      <ProofViewer path={proofPath} visible={Boolean(proofPath)} onClose={() => setProofPath(null)} />
    </Screen>
  )
}

const styles = StyleSheet.create({
  statusCard: { alignItems: 'flex-start', gap: space.xs },
  bigAmount: { fontFamily: fonts.bold, fontSize: 34, lineHeight: 42, color: colors.text, marginTop: space.xs },
  bigCaption: { ...type.small, color: colors.textMuted },
  bannerText: { ...type.small, color: colors.text },
  bannerMeta: { ...type.small, color: colors.textMuted, marginTop: 4 },
  listRow: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.lg },
  divider: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  listIcon: { width: 38, height: 38, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  listTitle: { fontFamily: fonts.semibold, fontSize: 15, color: colors.text },
  listMeta: { ...type.small, color: colors.textMuted, marginTop: 2 },
  submission: { padding: space.lg, gap: 2 },
  submissionTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: space.sm },
  reason: { ...type.small, color: colors.danger, marginTop: 4 },
  proofLink: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: space.sm, alignSelf: 'flex-start' },
  proofLinkText: { ...type.smallStrong, color: colors.brand600 },
})
