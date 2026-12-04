// Sample household used only when the app has no Supabase settings (demo mode).
// Months are generated relative to today so the demo always looks current.

function monthOffset(offset) {
  const now = new Date()
  const date = new Date(now.getFullYear(), now.getMonth() - offset, 1)
  return { year: date.getFullYear(), month: date.getMonth() + 1 }
}

function iso(year, month, day, hour = 10) {
  return new Date(year, month - 1, day, hour, 15).toISOString()
}

let idCounter = 1
const nextId = (prefix) => `${prefix}-${String(idCounter++).padStart(4, '0')}`

function makeBill(offset, amountPaid, payments = []) {
  const { year, month } = monthOffset(offset)
  const due = `${year}-${String(month).padStart(2, '0')}-10`
  const remaining = 100 - amountPaid
  const overdue = new Date(due) < new Date() && remaining > 0
  return {
    id: nextId('bill'),
    period_year: year,
    period_month: month,
    amount_due: 100,
    late_fee: 0,
    amount_paid: amountPaid,
    due_date: due,
    status: remaining <= 0 ? 'paid' : overdue ? 'overdue' : amountPaid > 0 ? 'partial' : 'unpaid',
    payments,
  }
}

function makePayment(offset, amount, method, receiptNumber, day = 6) {
  const { year, month } = monthOffset(offset)
  return {
    id: nextId('pay'),
    amount,
    kind: 'collection',
    method,
    collected_at: iso(year, month, day),
    receipts: [{ id: nextId('rcpt'), receipt_number: receiptNumber, issued_at: iso(year, month, day, 11) }],
  }
}

function buildState() {
  const year = monthOffset(0).year
  const bills = [
    makeBill(5, 100, [makePayment(5, 100, 'cash', `R-${year}-000112`)]),
    makeBill(4, 100, [makePayment(4, 100, 'other', `R-${year}-000187`, 8)]),
    makeBill(3, 100, [makePayment(3, 100, 'bank_transfer', `R-${year}-000241`, 4)]),
    makeBill(2, 60, [makePayment(2, 60, 'cash', `R-${year}-000305`, 12)]),
    makeBill(1, 0),
  ]

  const rejectedMonth = monthOffset(2)
  const pendingMonth = monthOffset(1)
  const submissions = [
    {
      id: nextId('sub'),
      bill_id: bills[3].id,
      period_year: rejectedMonth.year,
      period_month: rejectedMonth.month,
      amount: 40,
      method: 'jazzcash',
      transaction_ref: '3518829471',
      status: 'rejected',
      rejection_reason: 'Transaction ID not found in the committee JazzCash statement. Please check and resend.',
      submitted_at: iso(rejectedMonth.year, rejectedMonth.month, 20),
      reviewed_at: iso(rejectedMonth.year, rejectedMonth.month, 21),
      proof_path: null,
      payment_id: null,
    },
    {
      id: nextId('sub'),
      bill_id: bills[4].id,
      period_year: pendingMonth.year,
      period_month: pendingMonth.month,
      amount: 100,
      method: 'easypaisa',
      transaction_ref: '20931177465',
      status: 'pending_verification',
      rejection_reason: null,
      submitted_at: new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString(),
      reviewed_at: null,
      proof_path: null,
      payment_id: null,
    },
  ]

  const notifications = [
    {
      id: nextId('ntf'),
      title: 'Payment submitted',
      body: `Your PKR 100.00 payment is waiting for committee verification.`,
      kind: 'payment_submitted',
      read_at: null,
      created_at: submissions[1].submitted_at,
    },
    {
      id: nextId('ntf'),
      title: 'Water supply interruption',
      body: 'Main line repair near the Upper Mohalla tank on Saturday from 9 AM to 2 PM. Please store water on Friday night.',
      kind: 'interruption',
      read_at: null,
      created_at: new Date(Date.now() - 1000 * 60 * 60 * 30).toISOString(),
    },
    {
      id: nextId('ntf'),
      title: 'Monthly water fee reminder',
      body: 'Your water fee for this month is due. 2 unpaid months, PKR 140.00 outstanding.',
      kind: 'fee_reminder',
      read_at: iso(monthOffset(0).year, monthOffset(0).month, 1, 9),
      created_at: iso(monthOffset(0).year, monthOffset(0).month, 1, 9),
    },
    {
      id: nextId('ntf'),
      title: 'Payment rejected',
      body: `Your PKR 40.00 payment was not accepted. Reason: ${submissions[0].rejection_reason}`,
      kind: 'payment_rejected',
      read_at: submissions[0].reviewed_at,
      created_at: submissions[0].reviewed_at,
    },
    {
      id: nextId('ntf'),
      title: 'Committee meeting',
      body: 'All households are invited to the monthly committee meeting at the village hujra after Asr prayer on Friday.',
      kind: 'general',
      read_at: iso(rejectedMonth.year, rejectedMonth.month, 15),
      created_at: iso(rejectedMonth.year, rejectedMonth.month, 15),
    },
    {
      id: nextId('ntf'),
      title: 'Payment approved',
      body: `Your PKR 100.00 payment was approved. Receipt R-${year}-000241 is ready.`,
      kind: 'payment_approved',
      read_at: iso(monthOffset(3).year, monthOffset(3).month, 5),
      created_at: iso(monthOffset(3).year, monthOffset(3).month, 5),
    },
  ]

  return {
    profile: {
      id: 'demo-user',
      full_name: 'Muhammad Arif Khan',
      role: 'member',
      is_active: true,
      must_change_password: false,
    },
    member: {
      id: 'demo-member',
      member_code: 'NWP-M-0001',
      full_name: 'Muhammad Arif Khan',
      phone: '03451234567',
      address: 'House 14, Street 3, near Jamia Masjid',
      is_active: true,
      created_at: iso(monthOffset(5).year, monthOffset(5).month, 1),
      area: 'Upper Mohalla',
    },
    connection: {
      id: 'demo-connection',
      connection_code: 'NWP-C-0001',
      category: 'residential',
      status: 'active',
      area: 'Upper Mohalla',
      created_at: iso(monthOffset(5).year, monthOffset(5).month, 1),
    },
    billingInfo: { monthly_fee: 100, due_day: 10, currency: 'PKR' },
    bills,
    submissions,
    notifications: notifications.sort((left, right) => new Date(right.created_at) - new Date(left.created_at)),
  }
}

export const demo = {
  state: buildState(),
  reset() {
    this.state = buildState()
  },
  nextId,
}

export const DEMO_CREDENTIALS = { memberCode: 'NWP-M-0001', password: 'demo1234' }
