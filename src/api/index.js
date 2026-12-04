import { randomUUID } from 'expo-crypto'
import { supabase, friendlyError } from '../lib/supabase'
import { isDemo } from '../lib/config'
import { demo } from '../lib/demoData'
import { readImageBytes } from '../lib/image'

const PROOF_BUCKET = 'payment-proofs'

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function unwrap({ data, error }, fallback) {
  if (error) throw new Error(friendlyError(error, fallback))
  return data
}

function clone(value) {
  return JSON.parse(JSON.stringify(value))
}

export async function fetchAccount() {
  if (isDemo) {
    await wait(350)
    const { member, connection, billingInfo, bills, submissions } = demo.state
    return clone({ member, connection, billingInfo, bills, submissions })
  }

  const [memberResult, connectionResult, billingResult, billsResult, submissionsResult] = await Promise.all([
    supabase
      .from('members')
      .select('id, member_code, full_name, phone, address, is_active, created_at, areas(name)')
      .maybeSingle(),
    supabase
      .from('connections')
      .select('id, connection_code, category, status, created_at, areas(name)')
      .order('created_at', { ascending: false }),
    supabase.rpc('my_billing_info'),
    supabase
      .from('bills')
      .select(
        'id, period_year, period_month, amount_due, late_fee, amount_paid, due_date, status, ' +
          'payments(id, amount, kind, method, collected_at, receipts(id, receipt_number, issued_at))',
      )
      .order('period_year', { ascending: false })
      .order('period_month', { ascending: false })
      .limit(60),
    supabase
      .from('payment_submissions')
      .select(
        'id, bill_id, period_year, period_month, amount, method, transaction_ref, payer_account, ' +
          'member_note, status, rejection_reason, submitted_at, reviewed_at, proof_path, payment_id',
      )
      .order('submitted_at', { ascending: false })
      .limit(100),
  ])

  const memberRow = unwrap(memberResult, 'Could not load your member record.')
  if (!memberRow) {
    throw new Error('This login is not linked to a member record. Please contact the committee.')
  }
  const connections = unwrap(connectionResult, 'Could not load your connection.') || []
  const preferred =
    connections.find((row) => row.status === 'active') ||
    connections.find((row) => ['suspended', 'disconnected'].includes(row.status)) ||
    connections[0] ||
    null

  return {
    member: { ...memberRow, area: memberRow.areas?.name || null },
    connection: preferred ? { ...preferred, area: preferred.areas?.name || memberRow.areas?.name || null } : null,
    billingInfo: unwrap(billingResult, 'Could not load the monthly fee.') || null,
    bills: unwrap(billsResult, 'Could not load your monthly fees.') || [],
    submissions: unwrap(submissionsResult, 'Could not load your payment submissions.') || [],
  }
}

export async function fetchNotifications() {
  if (isDemo) {
    await wait(250)
    return clone(demo.state.notifications)
  }
  const result = await supabase
    .from('notifications')
    .select('id, title, body, kind, read_at, created_at')
    .order('created_at', { ascending: false })
    .limit(60)
  return unwrap(result, 'Could not load notifications.') || []
}

export async function markNotificationRead(id) {
  if (isDemo) {
    const item = demo.state.notifications.find((row) => row.id === id)
    if (item && !item.read_at) item.read_at = new Date().toISOString()
    return
  }
  unwrap(await supabase.rpc('mark_notification_read', { target: id }), 'Could not update the notification.')
}

export async function markAllNotificationsRead() {
  if (isDemo) {
    const now = new Date().toISOString()
    demo.state.notifications.forEach((row) => {
      if (!row.read_at) row.read_at = now
    })
    return
  }
  unwrap(await supabase.rpc('mark_all_notifications_read'), 'Could not update notifications.')
}

export async function fetchReceipt(receiptId) {
  if (isDemo) {
    await wait(250)
    for (const bill of demo.state.bills) {
      for (const payment of bill.payments || []) {
        const receipt = (payment.receipts || []).find((row) => row.id === receiptId)
        if (receipt) {
          return clone({
            ...receipt,
            payments: {
              amount: payment.amount,
              method: payment.method,
              notes: null,
              collected_at: payment.collected_at,
              bills: bill,
            },
          })
        }
      }
    }
    throw new Error('Receipt not found.')
  }
  const result = await supabase
    .from('receipts')
    .select(
      'id, receipt_number, issued_at, payments(amount, method, notes, collected_at, ' +
        'bills(period_year, period_month, amount_due, late_fee, amount_paid, status))',
    )
    .eq('id', receiptId)
    .maybeSingle()
  const receipt = unwrap(result, 'Could not load this receipt.')
  if (!receipt) throw new Error('Receipt not found.')
  return receipt
}

export async function fetchProofUrl(path) {
  if (!path) return null
  if (isDemo) return null
  const result = await supabase.storage.from(PROOF_BUCKET).createSignedUrl(path, 120)
  return unwrap(result, 'Could not open the screenshot.')?.signedUrl || null
}

export async function submitPayment({ memberId, year, month, amount, method, transactionRef, payerAccount, note, image, onStage }) {
  if (isDemo) {
    await wait(800)
    onStage?.('Submitting payment…')
    await wait(600)
    const bill = demo.state.bills.find((row) => row.period_year === year && row.period_month === month)
    const submission = {
      id: demo.nextId('sub'),
      bill_id: bill?.id || null,
      period_year: year,
      period_month: month,
      amount,
      method,
      transaction_ref: transactionRef || null,
      payer_account: payerAccount || null,
      member_note: note || null,
      status: 'pending_verification',
      rejection_reason: null,
      submitted_at: new Date().toISOString(),
      reviewed_at: null,
      proof_path: null,
      payment_id: null,
    }
    if (!bill) {
      demo.state.bills.unshift({
        id: demo.nextId('bill'),
        period_year: year,
        period_month: month,
        amount_due: demo.state.billingInfo.monthly_fee,
        late_fee: 0,
        amount_paid: 0,
        due_date: `${year}-${String(month).padStart(2, '0')}-10`,
        status: 'unpaid',
        payments: [],
      })
      submission.bill_id = demo.state.bills[0].id
    }
    demo.state.submissions.unshift(submission)
    demo.state.notifications.unshift({
      id: demo.nextId('ntf'),
      title: 'Payment submitted',
      body: `Your PKR ${Number(amount).toFixed(2)} payment is waiting for committee verification.`,
      kind: 'payment_submitted',
      read_at: null,
      created_at: submission.submitted_at,
    })
    return { submission_id: submission.id, status: submission.status, amount }
  }

  const path = `${memberId}/${randomUUID()}.jpg`
  const bytes = await readImageBytes(image.uri)
  const upload = await supabase.storage.from(PROOF_BUCKET).upload(path, bytes, {
    contentType: 'image/jpeg',
    upsert: false,
  })
  if (upload.error) {
    throw new Error(friendlyError(upload.error, 'The screenshot could not be uploaded. Please try again.'))
  }

  onStage?.('Submitting payment…')
  const result = await supabase.rpc('submit_payment', {
    target_year: year,
    target_month: month,
    amount,
    method,
    transaction_ref: transactionRef || null,
    payer_account: payerAccount || null,
    member_note: note || null,
    proof_path: path,
  })
  return unwrap(result, 'Your payment could not be submitted.')
}
