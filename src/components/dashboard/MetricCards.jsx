'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { TrendingUp, Clock, Banknote, AlertTriangle } from 'lucide-react'
import { formatCurrency } from '@/lib/format'

/* ── Shimmer skeleton ── */
function Skeleton({ width = '100%', height = 20, style = {} }) {
  return (
    <div style={{
      width,
      height,
      borderRadius: 6,
      background: 'linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%)',
      backgroundSize: '200% 100%',
      animation: 'shimmer 1.5s infinite',
      ...style,
    }} />
  )
}

function MetricCardSkeleton() {
  return (
    <div style={{
      background: 'var(--card-bg, #ffffff)',
      border: '1px solid var(--card-border, #E8EAED)',
      borderRadius: 10,
      padding: 20,
      boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
      display: 'flex',
      flexDirection: 'column',
      gap: 10,
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
        <Skeleton width={120} height={12} />
        <Skeleton width={18} height={18} style={{ borderRadius: '50%' }} />
      </div>
      <Skeleton width={140} height={32} />
      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 'auto' }}>
        <Skeleton width={100} height={12} />
        <Skeleton width={80} height={12} />
      </div>
      <style>{`
        @keyframes shimmer {
          0%   { background-position: 200% 0 }
          100% { background-position: -200% 0 }
        }
      `}</style>
    </div>
  )
}

function MetricCard({ card }) {
  const router = useRouter()
  const [hovered, setHovered] = useState(false)
  const Icon = card.icon

  return (
    <div
      onClick={() => router.push(card.href)}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        background: 'var(--card-bg, #ffffff)',
        border: '1px solid var(--card-border, #E8EAED)',
        borderLeft: card.leftBorder || '1px solid var(--card-border, #E8EAED)',
        borderRadius: 10,
        padding: 20,
        boxShadow: hovered
          ? 'var(--card-hover-shadow, 0 4px 12px rgba(0,0,0,0.08))'
          : '0 1px 3px rgba(0,0,0,0.06)',
        cursor: 'pointer',
        transition: 'box-shadow 200ms ease, transform 200ms ease',
        transform: hovered ? 'translateY(-1px)' : 'none',
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
      }}
    >
      {/* Top row */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span style={{
          fontSize: 12, fontWeight: 600, textTransform: 'uppercase',
          letterSpacing: '0.025em', color: 'var(--text-secondary)',
        }}>
          {card.label}
        </span>
        <Icon size={16} style={{ color: card.iconColor, flexShrink: 0 }} />
      </div>

      {/* Amount */}
      <div style={{
        fontSize: 28, fontWeight: 700, color: card.amountColor,
        fontFamily: 'monospace', fontVariantNumeric: 'tabular-nums', lineHeight: 1,
      }}>
        {card.amount}
      </div>

      {/* Bottom row */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 'auto' }}>
        <span style={{ fontSize: 12, color: card.bottomLeft.color }}>
          {card.bottomLeft.text}
        </span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginLeft: 'auto' }}>
          <span style={{ fontSize: 12, color: card.bottomRight.color, fontWeight: card.bottomRight.fontWeight }}>
            {card.bottomRight.text}
          </span>
          {card.shortcut && (
            <kbd className="kbd" style={{ marginLeft: 4 }}>{card.shortcut}</kbd>
          )}
        </div>
      </div>
    </div>
  )
}

export default function MetricCards({ dashData, loading, error }) {
  if (loading) {
    return (
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16 }} className="metric-cards-grid">
        {[0, 1, 2, 3].map(i => <MetricCardSkeleton key={i} />)}
        <style>{`
          @media (max-width: 1024px) { .metric-cards-grid { grid-template-columns: repeat(2, 1fr) !important; } }
          @media (max-width: 640px)  { .metric-cards-grid { grid-template-columns: 1fr !important; } }
        `}</style>
      </div>
    )
  }

  const d = dashData || {}
  const todaySales           = d.today_sales ?? 0
  const invoiceCount         = d.today_invoice_count ?? 0
  const outstanding          = d.outstanding_receivable ?? 0
  const outstandingPayable   = d.outstanding_payable ?? 0
  const cashInHand           = d.cash_in_hand ?? 0
  const bankBalance          = d.bank_balance ?? 0
  const lowStock             = d.low_stock_count ?? 0
  const outOfStock           = d.out_of_stock_count ?? 0

  const CARDS = [
    {
      id: 'sales',
      label: "TODAY'S SALES",
      amount: formatCurrency(todaySales),
      amountColor: '#111844',
      icon: TrendingUp,
      iconColor: '#16A34A',
      bottomLeft: { text: invoiceCount > 0 ? `${invoiceCount} invoice${invoiceCount !== 1 ? 's' : ''}` : 'No invoices today', color: '#16A34A' },
      bottomRight: { text: '', color: 'var(--text-secondary, #6B7280)' },
      shortcut: 'Alt+N',
      href: '/sales/invoice/new',
      leftBorder: null,
    },
    {
      id: 'outstanding',
      label: 'OUTSTANDING RECEIVABLE',
      amount: formatCurrency(outstanding),
      amountColor: '#111844',
      icon: Clock,
      iconColor: '#D97706',
      bottomLeft: { text: outstanding > 0 ? 'Pending collection' : 'All clear', color: '#D97706' },
      bottomRight: { text: outstandingPayable > 0 ? `Payable: ${formatCurrency(outstandingPayable)}` : '', color: '#DC2626' },
      shortcut: 'Ctrl+O',
      href: '/reports/outstanding',
      leftBorder: null,
    },
    {
      id: 'cash',
      label: 'CASH IN HAND',
      amount: formatCurrency(cashInHand),
      amountColor: '#111844',
      icon: Banknote,
      iconColor: '#4B5694',
      bottomLeft: { text: `Bank: ${formatCurrency(bankBalance)}`, color: 'var(--text-secondary, #6B7280)' },
      bottomRight: { text: `Total: ${formatCurrency(cashInHand + bankBalance)}`, color: '#111844', fontWeight: 500 },
      shortcut: null,
      href: '/reports/cashbook',
      leftBorder: null,
    },
    {
      id: 'stock',
      label: 'LOW STOCK ITEMS',
      amount: String(lowStock),
      amountColor: lowStock > 0 ? '#DC2626' : '#16A34A',
      icon: AlertTriangle,
      iconColor: lowStock > 0 ? '#DC2626' : '#16A34A',
      bottomLeft: { text: 'Items below reorder level', color: 'var(--text-secondary, #6B7280)' },
      bottomRight: { text: outOfStock > 0 ? `${outOfStock} out of stock` : 'None out of stock', color: outOfStock > 0 ? '#DC2626' : '#16A34A' },
      shortcut: null,
      href: '/stock/items',
      leftBorder: lowStock > 0 ? '3px solid #DC2626' : null,
    },
  ]

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16 }} className="metric-cards-grid">
      {CARDS.map(card => <MetricCard key={card.id} card={card} />)}
      <style>{`
        @media (max-width: 1024px) { .metric-cards-grid { grid-template-columns: repeat(2, 1fr) !important; } }
        @media (max-width: 640px)  { .metric-cards-grid { grid-template-columns: 1fr !important; } }
      `}</style>
    </div>
  )
}
