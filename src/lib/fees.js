import { toAmount } from './format'

export const STATUS = {
  PAID: 'paid',
  UNPAID: 'unpaid',
  PARTIAL: 'partial',
  PENDING: 'pending',
  REJECTED: 'rejected',
}

export function remainingBalance(bill) {
  if (!bill) return 0
  return Math.max(0, toAmount(bill.amount_due) + toAmount(bill.late_fee) - toAmount(bill.amount_paid))
}

function periodKey(year, month) {
  return `${year}-${String(month).padStart(2, '0')}`
}

function collectionReceipts(bill) {
  return (bill?.payments || [])
    .filter((payment) => payment.kind !== 'advance')
    .flatMap((payment) => {
      const receipts = Array.isArray(payment.receipts) ? payment.receipts : payment.receipts ? [payment.receipts] : []
      return receipts.map((receipt) => ({
        receiptId: receipt.id,
        receiptNumber: receipt.receipt_number,
        paidAt: payment.collected_at,
        amount: toAmount(payment.amount),
        method: payment.method,
      }))
    })
    .sort((left, right) => new Date(right.paidAt) - new Date(left.paidAt))
}

function currentPeriod(now = new Date()) {
  return { year: now.getFullYear(), month: now.getMonth() + 1 }
}

// One row per billing month. The current month is shown at the policy fee before the
// committee bills it, but it only becomes payable (and counts as owed) once billed.
export function buildMonthRows({ bills = [], submissions = [], billingInfo, connection, now = new Date() }) {
  const submissionsByPeriod = new Map()
  submissions.forEach((submission) => {
    const key = periodKey(submission.period_year, submission.period_month)
    const list = submissionsByPeriod.get(key) || []
    list.push(submission)
    submissionsByPeriod.set(key, list)
  })
  submissionsByPeriod.forEach((list) => list.sort((a, b) => new Date(b.submitted_at) - new Date(a.submitted_at)))

  const rows = bills.map((bill) => {
    const key = periodKey(bill.period_year, bill.period_month)
    const periodSubmissions = submissionsByPeriod.get(key) || []
    const latest = periodSubmissions[0] || null
    const fee = toAmount(bill.amount_due) + toAmount(bill.late_fee)
    const paid = toAmount(bill.amount_paid)
    const remaining = remainingBalance(bill)
    const receipts = collectionReceipts(bill)

    let status = STATUS.UNPAID
    if (latest?.status === 'pending_verification') status = STATUS.PENDING
    else if (remaining <= 0) status = STATUS.PAID
    else if (latest?.status === 'rejected') status = STATUS.REJECTED
    else if (paid > 0) status = STATUS.PARTIAL

    return {
      key,
      year: bill.period_year,
      month: bill.period_month,
      bill,
      fee,
      lateFee: toAmount(bill.late_fee),
      paid,
      remaining,
      status,
      overdue: bill.status === 'overdue' && remaining > 0,
      dueDate: bill.due_date,
      receipts,
      latestReceipt: receipts[0] || null,
      submissions: periodSubmissions,
      latestSubmission: latest,
      billed: true,
    }
  })

  const { year, month } = currentPeriod(now)
  const hasCurrent = rows.some((row) => row.year === year && row.month === month)
  const monthlyFee = billingInfo?.monthly_fee
  if (!hasCurrent && connection?.status === 'active' && monthlyFee !== null && monthlyFee !== undefined) {
    rows.push({
      key: periodKey(year, month),
      year,
      month,
      bill: null,
      fee: toAmount(monthlyFee),
      lateFee: 0,
      paid: 0,
      remaining: toAmount(monthlyFee),
      status: STATUS.UNPAID,
      overdue: false,
      dueDate: billingInfo?.due_day ? `${year}-${String(month).padStart(2, '0')}-${String(billingInfo.due_day).padStart(2, '0')}` : null,
      receipts: [],
      latestReceipt: null,
      submissions: [],
      latestSubmission: null,
      billed: false,
    })
  }

  return rows.sort((left, right) => (left.key < right.key ? 1 : -1))
}

export function summarize(rows, now = new Date()) {
  const { year, month } = currentPeriod(now)
  const current = rows.find((row) => row.year === year && row.month === month) || null
  const open = rows.filter((row) => row.billed && row.remaining > 0)
  return {
    current,
    totalOutstanding: open.reduce((sum, row) => sum + row.remaining, 0),
    totalPaid: rows.reduce((sum, row) => sum + row.paid, 0),
    unpaidMonths: open.length,
    pendingCount: rows.filter((row) => row.status === STATUS.PENDING).length,
  }
}

export function payableRows(rows) {
  return rows
    .filter((row) => row.billed && row.remaining > 0 && row.status !== STATUS.PENDING)
    .sort((left, right) => (left.key < right.key ? -1 : 1))
}
