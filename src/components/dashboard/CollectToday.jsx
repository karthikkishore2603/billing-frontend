'use client'

import { MessageCircle, TrendingDown } from 'lucide-react'
import { formatCurrency, formatDate } from '@/lib/format'

/* ── Skeleton ── */
function SkeletonItem() {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid var(--card-border, #E8EAED)' }}>
      <div style={{ flex: 1 }}>
        <div style={{ height: 13, width: 130, borderRadius: 4, marginBottom: 6, background: 'linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%)', backgroundSize: '200% 100%', animation: 'shimmer 1.5s infinite' }} />
        <div style={{ height: 11, width: 80,  borderRadius: 4, background: 'linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%)', backgroundSize: '200% 100%', animation: 'shimmer 1.5s infinite' }} />
      </div>
      <div style={{ height: 13, width: 70, borderRadius: 4, marginLeft: 12, background: 'linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%)', backgroundSize: '200% 100%', animation: 'shimmer 1.5s infinite' }} />
      <style>{`@keyframes shimmer { 0%{background-position:200% 0} 100%{background-position:-200% 0} }`}</style>
    </div>
  )
}

function PaymentItem({ item }) {
  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: '10px 0',
      borderBottom: '1px solid var(--card-border, #E8EAED)',
    }}>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-primary, #0A0A0A)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {item.party_name}
        </div>
        <div style={{ fontSize: 11, color: 'var(--text-secondary, #6B7280)', marginTop: 1 }}>
          Due: {formatDate(item.due_date)}
        </div>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginLeft: 12, flexShrink: 0 }}>
        <span style={{ fontSize: 13, fontFamily: 'monospace', fontWeight: 600, color: '#111844' }}>
          {formatCurrency(item.balance_due)}
        </span>
        <button
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 3,
            padding: '3px 8px',
            fontSize: 11,
            color: '#25D366',
            background: 'transparent',
            border: '1px solid var(--card-border)',
            borderRadius: 6,
            cursor: 'pointer',
            transition: 'all 150ms',
          }}
          onMouseEnter={e => { e.currentTarget.style.background = '#F0FFF4'; e.currentTarget.style.borderColor = '#25D366' }}
          onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.borderColor = '#E8EAED' }}
          title="Send WhatsApp reminder"
        >
          <MessageCircle size={11} />
          Remind
        </button>
      </div>
    </div>
  )
}

export default function CollectToday({ dashData, loading }) {
  const items = dashData?.due_today_receivable || []
  const total = items.reduce((sum, inv) => sum + (inv.balance_due || 0), 0)

  return (
    <div style={{
      background: 'var(--card-bg, #ffffff)',
      border: '1px solid var(--card-border, #E8EAED)',
      borderRadius: 10,
      padding: 20,
      boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
    }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 12 }}>
        <div>
          <div style={{ fontSize: 14, fontWeight: 600, color: '#111844' }}>Collect Today</div>
          <div style={{ fontSize: 11, color: 'var(--text-secondary, #6B7280)', marginTop: 2 }}>Payments you should receive</div>
        </div>
        <TrendingDown size={18} style={{ color: '#16A34A', flexShrink: 0, marginTop: 2 }} />
      </div>

      {/* Items */}
      {loading ? (
        <>{[0, 1, 2].map(i => <SkeletonItem key={i} />)}</>
      ) : items.length === 0 ? (
        <div style={{ padding: '20px 0', textAlign: 'center', color: 'var(--text-muted, #9CA3AF)', fontSize: 13 }}>
          ✅ Nothing due today
        </div>
      ) : (
        items.map((item, i) => <PaymentItem key={item.id || i} item={item} />)
      )}

      {/* Total */}
      {!loading && (
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          paddingTop: 10,
          marginTop: 2,
        }}>
          <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-secondary, #6B7280)' }}>Total to Collect</span>
          <span style={{ fontSize: 14, fontFamily: 'monospace', fontWeight: 700, color: '#16A34A' }}>
            {formatCurrency(total)}
          </span>
        </div>
      )}
    </div>
  )
}
