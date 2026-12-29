'use client'

import { useRouter } from 'next/navigation'
import { formatCurrency, daysPending } from '@/lib/format'

/* ── Shimmer rows ── */
function SkeletonRow() {
  return (
    <tr>
      {[130, 90, 40, 60].map((w, i) => (
        <td key={i} style={{ padding: '12px 20px' }}>
          <div style={{
            height: 14, width: w,
            borderRadius: 4,
            background: 'linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%)',
            backgroundSize: '200% 100%',
            animation: 'shimmer 1.5s infinite',
          }} />
        </td>
      ))}
      <style>{`@keyframes shimmer { 0%{background-position:200% 0} 100%{background-position:-200% 0} }`}</style>
    </tr>
  )
}

/* ── Badge helper ── */
function StatusBadge({ days }) {
  if (days > 60) return <span className="badge-danger">Overdue</span>
  if (days > 30) return <span className="badge-warning">Pending</span>
  if (days > 0)  return <span className="badge-info">Active</span>
  return <span className="badge-success">Due Soon</span>
}

export default function OutstandingTable({ dashData, loading }) {
  const router = useRouter()

  const parties = dashData?.top_outstanding || []
  const totalOutstanding = parties.reduce((sum, p) => sum + (p.outstanding || 0), 0)

  return (
    <div style={{
      background: 'var(--card-bg, #ffffff)',
      border: '1px solid var(--card-border, #E8EAED)',
      borderRadius: 10,
      boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
      overflow: 'hidden',
    }}>
      {/* Header */}
      <div style={{
        padding: '16px 20px',
        borderBottom: '1px solid var(--card-border, #E8EAED)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}>
        <span style={{ fontSize: 14, fontWeight: 600, color: '#111844' }}>Top Outstanding</span>
        <button
          onClick={() => router.push('/reports/outstanding')}
          style={{
            fontSize: 12, color: '#4B5694', background: 'none', border: 'none',
            cursor: 'pointer', fontWeight: 500, display: 'flex', alignItems: 'center', gap: 4,
          }}
          onMouseEnter={e => e.currentTarget.style.color = '#111844'}
          onMouseLeave={e => e.currentTarget.style.color = '#4B5694'}
        >
          View All →
        </button>
      </div>

      {/* Table */}
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead>
          <tr style={{ background: 'var(--section-bg, #F7F8FA)' }}>
            {['Party', 'Outstanding', 'Days', 'Status'].map(col => (
              <th key={col} style={{
                padding: '8px 20px',
                fontSize: 10, fontWeight: 500, textTransform: 'uppercase',
                letterSpacing: '0.06em', color: 'var(--text-muted, #9CA3AF)',
                textAlign: col === 'Outstanding' ? 'right' : col === 'Days' ? 'center' : 'left',
                borderBottom: '1px solid var(--card-border, #E8EAED)',
              }}>
                {col}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {loading ? (
            <>{[0, 1, 2].map(i => <SkeletonRow key={i} />)}</>
          ) : parties.length === 0 ? (
            <tr>
              <td colSpan={4} style={{
                padding: '32px 20px', textAlign: 'center',
                color: 'var(--text-muted, #9CA3AF)', fontSize: 13,
              }}>
                🎉 No outstanding dues
              </td>
            </tr>
          ) : (
            parties.map((party, i) => {
              const days    = daysPending(party.oldest_invoice_date || null)
              const isLate  = days > 60
              return (
                <tr
                  key={party.party_id || i}
                  style={{
                    borderBottom: i < parties.length - 1 ? '1px solid var(--card-border, #E8EAED)' : 'none',
                    cursor: 'pointer',
                    transition: 'background 100ms',
                  }}
                  onMouseEnter={e => e.currentTarget.style.background = 'var(--section-bg, #F7F8FA)'}
                  onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                  onClick={() => router.push('/reports/outstanding')}
                >
                  <td style={{ padding: '0 20px', height: 44, fontSize: 13, fontWeight: 500, color: isLate ? '#DC2626' : 'var(--text-primary, #0A0A0A)' }}>
                    {party.party_name || 'Unknown'}
                  </td>
                  <td style={{ padding: '0 20px', textAlign: 'right', fontSize: 13, fontFamily: 'monospace', fontWeight: 600, color: '#111844' }}>
                    {formatCurrency(party.outstanding)}
                  </td>
                  <td style={{ padding: '0 20px', textAlign: 'center', fontSize: 13, color: 'var(--text-secondary, #6B7280)' }}>
                    {days > 0 ? `${days}d` : '—'}
                  </td>
                  <td style={{ padding: '0 20px' }}>
                    <StatusBadge days={days} />
                  </td>
                </tr>
              )
            })
          )}
        </tbody>
      </table>

      {/* Footer total */}
      <div style={{
        padding: '12px 20px',
        borderTop: '1px solid var(--card-border, #E8EAED)',
        display: 'flex',
        justifyContent: 'flex-end',
        background: 'var(--section-bg, #F7F8FA)',
      }}>
        <span style={{ fontSize: 13, fontWeight: 600, color: '#111844' }}>
          Total Outstanding: <span style={{ fontFamily: 'monospace' }}>{formatCurrency(totalOutstanding)}</span>
        </span>
      </div>
    </div>
  )
}
