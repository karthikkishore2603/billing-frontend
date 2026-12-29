// Indian currency format: ₹1,25,000
export function formatCurrency(amount) {
  if (!amount && amount !== 0) return '₹0'
  const num = parseFloat(amount)
  return '₹' + num.toLocaleString('en-IN', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })
}

// Days pending since a date
export function daysPending(dateStr) {
  if (!dateStr) return 0
  const date = new Date(dateStr)
  const today = new Date()
  const diff = Math.floor((today - date) / (1000 * 60 * 60 * 24))
  return diff
}

// Date display: 13 Jun 2026
export function formatDate(dateStr) {
  if (!dateStr) return '—'
  return new Date(dateStr).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

// Status badge color variant
export function getStatusColor(status) {
  const colors = {
    PAID: 'success',
    UNPAID: 'warning',
    PARTIAL: 'info',
    OVERDUE: 'danger',
    CANCELLED: 'default',
    DRAFT: 'default',
  }
  return colors[status] || 'default'
}

// Amount in words (Indian numbering)
export function amountInWords(amount) {
  const ones = [
    '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
    'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen',
    'Seventeen', 'Eighteen', 'Nineteen',
  ]
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety']

  function convertHundreds(n) {
    if (n === 0) return ''
    if (n < 20) return ones[n]
    if (n < 100) return tens[Math.floor(n / 10)] + (n % 10 ? ' ' + ones[n % 10] : '')
    return ones[Math.floor(n / 100)] + ' Hundred' + (n % 100 ? ' ' + convertHundreds(n % 100) : '')
  }

  const num = Math.floor(parseFloat(amount))
  if (!num || isNaN(num)) return 'Zero Rupees Only'

  let result = ''
  if (num >= 10000000) result += convertHundreds(Math.floor(num / 10000000)) + ' Crore '
  if (num >= 100000)   result += convertHundreds(Math.floor((num % 10000000) / 100000)) + ' Lakh '
  if (num >= 1000)     result += convertHundreds(Math.floor((num % 100000) / 1000)) + ' Thousand '
  result += convertHundreds(num % 1000)

  return result.trim() + ' Rupees Only'
}

export function formatFYName(fromDate, toDate) {
  const fromYear = new Date(fromDate).getFullYear()
  const toYear = new Date(toDate).getFullYear()
  return `FY ${fromYear}-${String(toYear).slice(2)}`
}

export function formatFYDateRange(fromDate, toDate) {
  const from = new Date(fromDate).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })
  const to = new Date(toDate).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })
  return `${from} — ${to}`
}
