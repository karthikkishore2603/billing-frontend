'use client'

import { formatCurrency } from '@/lib/format'

/* ── Skeleton ── */
function Skeleton({ width = '100%', height = 14, style = {} }) {
  return (
    <div style={{
      width, height, borderRadius: 4,
      background: 'linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%)',
      backgroundSize: '200% 100%',
      animation: 'shimmer 1.5s infinite',
      ...style,
    }}>
      <style>{`@keyframes shimmer { 0%{background-position:200% 0} 100%{background-position:-200% 0} }`}</style>
    </div>
  )
}

function calcFYProgress(fyFrom, fyTo) {
  const start = new Date(fyFrom)
  const end   = new Date(fyTo)
  const now   = new Date()
  const total = end - start
  const elapsed = Math.min(now - start, total)
  const pct = Math.round((elapsed / total) * 100)
  const months = Math.round(elapsed / (1000 * 60 * 60 * 24 * 30.44))
  const totalMonths = 12
  return { pct: Math.max(0, Math.min(100, pct)), months: Math.max(0, months), totalMonths }
}

function getFYLabel(fyFrom, fyTo) {
  if (!fyFrom || !fyTo) return 'FY Progress'
  const from = new Date(fyFrom)
  const to   = new Date(fyTo)
  const fy1  = from.getFullYear()
  const fy2  = to.getFullYear()
  return `FY ${fy1}-${String(fy2).slice(-2)}`
}

function getFYRange(fyFrom, fyTo) {
  if (!fyFrom || !fyTo) return ''
  const from = new Date(fyFrom).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })
  const to   = new Date(fyTo).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })
  return `${from} — ${to}`
}

export default function FYProgress({ dashData, loading, company }) {
  const fySales    = dashData?.fy_sales_total    ?? 0
  const fyPurchase = dashData?.fy_purchase_total  ?? 0
  const netProfit  = fySales - fyPurchase

  /* Get FY dates from company data */
  const fy     = company?.financial_years?.[0]
  const fyFrom = fy?.from_date
  const fyTo   = fy?.to_date
  const { pct, months, totalMonths } = fyFrom && fyTo
    ? calcFYProgress(fyFrom, fyTo)
    : { pct: 25, months: 3, totalMonths: 12 }
  const remaining = totalMonths - months

  const fyLabel = getFYLabel(fyFrom, fyTo)
  const fyRange = getFYRange(fyFrom, fyTo)

  const STATS = [
    { label: 'This FY Sales',    value: formatCurrency(fySales),    color: '#111844' },
    { label: 'This FY Purchase', value: formatCurrency(fyPurchase),  color: '#111844' },
    { label: 'Net Profit',       value: formatCurrency(netProfit),   color: netProfit >= 0 ? '#16A34A' : '#DC2626' },
  ]

  return (
    <div style={{
      background: 'var(--card-bg, #ffffff)',
      border: '1px solid var(--card-border, #E8EAED)',
      borderRadius: 10,
      padding: 20,
      boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
    }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
        <span style={{ fontSize: 14, fontWeight: 600, color: '#111844' }}>{fyLabel} Progress</span>
        <span style={{ fontSize: 12, color: 'var(--text-secondary, #6B7280)' }}>{fyRange}</span>
      </div>

      {/* Progress bar */}
      <div style={{
        height: 6,
        borderRadius: 3,
        background: 'var(--card-border, #E8EAED)',
        overflow: 'hidden',
        marginBottom: 8,
      }}>
        <div style={{
          height: '100%',
          width: `${pct}%`,
          background: 'linear-gradient(90deg, #111844, #4B5694)',
          borderRadius: 3,
          transition: 'width 600ms ease',
        }} />
      </div>

      {/* Month labels */}
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 20 }}>
        <span style={{ fontSize: 11, color: 'var(--text-secondary, #6B7280)' }}>
          Month {months} of {totalMonths}
        </span>
        <span style={{ fontSize: 11, color: 'var(--text-secondary, #6B7280)' }}>
          {remaining > 0 ? `${remaining} months remaining` : 'FY Complete'}
        </span>
      </div>

      {/* Mini stats */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(3, 1fr)',
        gap: 16,
        paddingTop: 16,
        borderTop: '1px solid var(--card-border, #E8EAED)',
      }}>
        {STATS.map((stat, i) => (
          <div key={stat.label} style={{ textAlign: i === 0 ? 'left' : i === 1 ? 'center' : 'right' }}>
            <div style={{ fontSize: 10, fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted, #9CA3AF)', marginBottom: 4 }}>
              {stat.label}
            </div>
            {loading ? (
              <Skeleton width={80} height={16} style={{ display: 'inline-block' }} />
            ) : (
              <div style={{ fontSize: 14, fontWeight: 600, color: stat.color, fontFamily: 'monospace' }}>
                {stat.value}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
