const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]

export function toAmount(value) {
  const amount = Number(value)
  return Number.isFinite(amount) ? amount : 0
}

export function formatPkr(value, { decimals = false } = {}) {
  const amount = toAmount(value)
  const fixed = decimals ? amount.toFixed(2) : String(Math.round(amount))
  const [whole, fraction] = fixed.split('.')
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
  return `PKR ${fraction ? `${grouped}.${fraction}` : grouped}`
}

export function periodLabel(year, month) {
  return `${MONTHS[month - 1] || month} ${year}`
}

export function shortPeriodLabel(year, month) {
  return `${(MONTHS[month - 1] || String(month)).slice(0, 3)} ${year}`
}

function pad(value) {
  return String(value).padStart(2, '0')
}

export function formatDate(value) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return `${pad(date.getDate())} ${MONTHS[date.getMonth()].slice(0, 3)} ${date.getFullYear()}`
}

export function formatDateTime(value) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  const hours = date.getHours()
  const suffix = hours >= 12 ? 'PM' : 'AM'
  const twelve = hours % 12 === 0 ? 12 : hours % 12
  return `${formatDate(value)}, ${twelve}:${pad(date.getMinutes())} ${suffix}`
}

export function relativeTime(value) {
  if (!value) return ''
  const diff = Date.now() - new Date(value).getTime()
  const minutes = Math.round(diff / 60000)
  if (minutes < -1) return formatDate(value)
  if (minutes < 1) return 'Just now'
  if (minutes < 60) return `${minutes} min ago`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `${hours} hr ago`
  const days = Math.round(hours / 24)
  if (days < 7) return `${days} day${days === 1 ? '' : 's'} ago`
  return formatDate(value)
}

export function initials(name) {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean)
  if (!parts.length) return '?'
  return parts.slice(0, 2).map((part) => part[0].toUpperCase()).join('')
}

export function formatPhone(value) {
  const digits = String(value || '').replace(/\D/g, '')
  if (digits.length === 11) return `${digits.slice(0, 4)}-${digits.slice(4)}`
  return value || '—'
}

export const PAYMENT_METHODS = [
  { value: 'jazzcash', label: 'JazzCash', needsRef: true, refHint: 'JazzCash transaction ID (TID)' },
  { value: 'easypaisa', label: 'Easypaisa', needsRef: true, refHint: 'Easypaisa transaction ID' },
  { value: 'bank_transfer', label: 'Bank transfer', needsRef: true, refHint: 'Bank reference / IBFT number' },
  { value: 'cash', label: 'Cash', needsRef: false, refHint: 'Slip number (optional)' },
]

export function methodLabel(value) {
  if (value === 'other') return 'Mobile wallet'
  return PAYMENT_METHODS.find((method) => method.value === value)?.label || value || '—'
}
