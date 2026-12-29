'use client'

import { demoFetch } from '@/lib/demo/request';

import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { useCompany } from '@/context/CompanyContext'
import { Plus, Package, Search, ArrowLeft, RefreshCw, X, ChevronRight, TrendingUp, TrendingDown, Calendar } from 'lucide-react'
import dayjs from 'dayjs'

const N = '#111844'
const M = '#4B5694'
const IN_C = '#16A34A'
const OUT_C = '#C0392B'

const SITUATION_STYLES = {
  'Damaged Goods':    { bg: '#FEF2F2', color: '#991B1B', border: '#FECACA', dot: OUT_C },
  'Found Extra':      { bg: '#F0FFF4', color: '#14532D', border: '#BBF7D0', dot: IN_C },
  'Count Correction': { bg: '#EFF6FF', color: '#1E3A5F', border: '#BFDBFE', dot: '#1D4ED8' },
  'Expired Goods':    { bg: '#FFF7ED', color: '#7C2D12', border: '#FDBA74', dot: '#D97706' },
  'Return to Vendor': { bg: '#F5F3FF', color: '#4C1D95', border: '#DDD6FE', dot: '#7C3AED' },
  'Sample Given':     { bg: '#FFFBEB', color: '#78350F', border: '#FDE68A', dot: '#D97706' },
}
const sitStyle = s => SITUATION_STYLES[s] || { bg: 'var(--section-bg)', color: M, border: 'var(--card-border)', dot: M }

export default function StockJournalList() {
  const router = useRouter()
  const { currentCompany, currentFY } = useCompany()
  const [journals, setJournals] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [sitFilter, setSitFilter] = useState('ALL')
  const [selected, setSelected] = useState(null)
  const [focusIdx, setFocusIdx] = useState(0)
  const searchRef = useRef(null)

  useEffect(() => {
    if (currentCompany && currentFY) fetchJournals()
  }, [currentCompany, currentFY])

  const fetchJournals = async () => {
    setLoading(true)
    try {
      const res = await demoFetch(`/api/journal/stock?company_id=${currentCompany.id}&fy_id=${currentFY.id}`)
      const data = await res.json()
      if (res.ok) setJournals(data.data || [])
    } catch { } finally { setLoading(false) }
  }

  const situations = [...new Set(journals.map(j => j.situation).filter(Boolean))]

  const filtered = journals.filter(j => {
    const ms = !search ||
      j.voucher_number?.toLowerCase().includes(search.toLowerCase()) ||
      j.notes?.toLowerCase().includes(search.toLowerCase()) ||
      (j.movements || []).some(m => m.item?.name?.toLowerCase().includes(search.toLowerCase()))
    const mf = sitFilter === 'ALL' || j.situation === sitFilter
    return ms && mf
  })

  useEffect(() => {
    const h = e => {
      const inp = ['input', 'textarea', 'select'].includes(e.target.tagName.toLowerCase())
      if (e.key === '/' && !inp) { e.preventDefault(); searchRef.current?.focus() }
      if (e.key === '+' && !inp) router.push('/journal/stock/new')
      if (e.key === 'Escape' && selected) setSelected(null)
      if (e.key === 'ArrowDown' && !inp) { e.preventDefault(); setFocusIdx(i => Math.min(i + 1, filtered.length - 1)) }
      if (e.key === 'ArrowUp' && !inp) { e.preventDefault(); setFocusIdx(i => Math.max(i - 1, 0)) }
      if (e.key === 'Enter' && !inp && filtered[focusIdx]) setSelected(filtered[focusIdx])
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [selected, filtered, focusIdx, router])

  return (
    <div style={{ display: 'flex', height: '100%', overflow: 'hidden' }}>

      {/* ════ LEFT PANEL ════ */}
      <div style={{ width: 320, borderRight: '1px solid var(--card-border)', display: 'flex', flexDirection: 'column', flexShrink: 0, background: 'var(--section-bg)' }}>

        {/* Header */}
        <div style={{ padding: '12px 14px 10px', borderBottom: '1px solid var(--card-border)', background: 'var(--card-bg)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 9, marginBottom: 10 }}>
            <button onClick={() => router.push('/journal')}
              style={{ background: 'none', border: 'none', cursor: 'pointer', color: M, display: 'flex', padding: 0 }}>
              <ArrowLeft size={14} />
            </button>
            <div style={{ width: 28, height: 28, borderRadius: 7, background: '#D97706', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Package size={13} color="#fff" />
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: N }}>Stock Journals</div>
              <div style={{ fontSize: 10.5, color: '#9CA3AF' }}>{journals.length} vouchers</div>
            </div>
            <button onClick={() => router.push('/journal/stock/new')}
              style={{ width: 28, height: 28, borderRadius: 6, background: N, color: '#fff', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Plus size={13} />
            </button>
          </div>

          {/* Search */}
          <div style={{ position: 'relative', marginBottom: 8 }}>
            <Search size={12} style={{ position: 'absolute', left: 9, top: '50%', transform: 'translateY(-50%)', color: '#9CA3AF', pointerEvents: 'none' }} />
            <input ref={searchRef} value={search} onChange={e => setSearch(e.target.value)}
              placeholder="Search voucher or item..."
              style={{ width: '100%', height: 31, paddingLeft: 28, paddingRight: 8, border: '1.5px solid var(--card-border)', borderRadius: 6, fontSize: 12.5, outline: 'none', boxSizing: 'border-box', background: 'var(--card-bg)', color: 'var(--text-primary)' }}
              onFocus={e => e.target.style.borderColor = N} onBlur={e => e.target.style.borderColor = 'var(--card-border)'} />
          </div>

          {/* Situation filter pills */}
          <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
            {['ALL', ...situations].map(s => {
              const sty = sitStyle(s)
              const active = sitFilter === s
              return (
                <button key={s} onClick={() => setSitFilter(s)}
                  style={{ padding: '2px 9px', borderRadius: 20, border: `1px solid ${active ? sty.border : 'var(--card-border)'}`, background: active ? sty.bg : 'transparent', color: active ? sty.color : '#9CA3AF', fontSize: 11, fontWeight: active ? 700 : 500, cursor: 'pointer', transition: 'all 100ms' }}>
                  {s === 'ALL' ? 'All' : s}
                </button>
              )
            })}
          </div>
        </div>

        {/* List */}
        <div style={{ flex: 1, overflowY: 'auto' }}>
          {loading && <div style={{ padding: 32, textAlign: 'center', color: '#9CA3AF', fontSize: 13, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}><RefreshCw size={14} style={{ animation: 'spin 0.8s linear infinite' }} /> Loading…</div>}
          {!loading && filtered.length === 0 && <div style={{ padding: 32, textAlign: 'center', color: '#9CA3AF', fontSize: 13 }}>No journals found.</div>}
          {filtered.map((j, idx) => {
            const isSelected = selected?.id === j.id
            const sty = sitStyle(j.situation)
            const inItems = (j.movements || []).filter(m => m.type === 'IN')
            const outItems = (j.movements || []).filter(m => m.type === 'OUT')
            return (
              <div key={j.id} onClick={() => { setSelected(j); setFocusIdx(idx) }}
                style={{ padding: '11px 14px', cursor: 'pointer', borderBottom: '1px solid var(--card-border)', background: isSelected ? `${N}0A` : 'transparent', borderLeft: `3px solid ${isSelected ? N : 'transparent'}`, transition: 'all 80ms' }}
                onMouseEnter={e => { if (!isSelected) e.currentTarget.style.background = 'var(--card-bg)' }}
                onMouseLeave={e => { if (!isSelected) e.currentTarget.style.background = 'transparent' }}>

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                  <span style={{ fontFamily: 'monospace', fontSize: 13, fontWeight: 700, color: isSelected ? N : 'var(--text-primary)' }}>{j.voucher_number}</span>
                  <span style={{ fontSize: 11, color: '#9CA3AF' }}>{dayjs(j.date).format('DD MMM YYYY')}</span>
                </div>

                {/* Situation badge */}
                <div style={{ marginBottom: 7 }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '2px 8px', borderRadius: 4, fontSize: 11, fontWeight: 700, background: sty.bg, color: sty.color, border: `1px solid ${sty.border}` }}>
                    <span style={{ width: 6, height: 6, borderRadius: '50%', background: sty.dot }} />
                    {j.situation}
                  </span>
                </div>

                {/* Item previews */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                  {inItems.slice(0, 1).map((m, i) => (
                    <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                      <TrendingUp size={10} style={{ color: IN_C, flexShrink: 0 }} />
                      <span style={{ fontSize: 11.5, fontWeight: 600, color: IN_C, flexShrink: 0 }}>+{Number(m.qty)}</span>
                      <span style={{ fontSize: 11.5, color: '#374151', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{m.item?.name}</span>
                    </div>
                  ))}
                  {outItems.slice(0, 1).map((m, i) => (
                    <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                      <TrendingDown size={10} style={{ color: OUT_C, flexShrink: 0 }} />
                      <span style={{ fontSize: 11.5, fontWeight: 600, color: OUT_C, flexShrink: 0 }}>−{Number(m.qty)}</span>
                      <span style={{ fontSize: 11.5, color: '#374151', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{m.item?.name}</span>
                    </div>
                  ))}
                  {(j.movements || []).length > 2 && <span style={{ fontSize: 10.5, color: '#9CA3AF', marginLeft: 15 }}>+{j.movements.length - 2} more items</span>}
                  {(j.movements || []).length === 0 && <span style={{ fontSize: 11, color: '#D1D5DB' }}>No items recorded</span>}
                </div>
              </div>
            )
          })}
        </div>

        {/* Hint bar */}
        <div style={{ padding: '7px 14px', borderTop: '1px solid var(--card-border)', display: 'flex', gap: 10, background: 'var(--card-bg)' }}>
          {[['↑↓', 'Nav'], ['↵', 'Open'], ['+', 'New'], ['/', 'Search']].map(([k, l]) => (
            <span key={k} style={{ display: 'flex', alignItems: 'center', gap: 3, fontSize: 10.5, color: '#9CA3AF' }}>
              <kbd style={{ padding: '1px 5px', background: 'var(--section-bg)', border: '1px solid var(--card-border)', borderRadius: 3, fontFamily: 'monospace', fontSize: 9.5 }}>{k}</kbd>{l}
            </span>
          ))}
        </div>
      </div>

      {/* ════ RIGHT PANEL ════ */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', minWidth: 0 }}>
        {!selected ? (
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'auto' }}>
            {/* Summary header */}
            <div style={{ padding: '18px 24px 14px', borderBottom: '1px solid var(--card-border)', background: 'var(--card-bg)' }}>
              <div style={{ fontSize: 16, fontWeight: 800, color: N, marginBottom: 2 }}>Stock Journal Summary</div>
              <div style={{ fontSize: 12, color: '#9CA3AF' }}>Inventory adjustments — damages, extras, corrections · Select a journal to view items</div>
            </div>

            {/* Stats */}
            <div style={{ padding: 24, display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16 }}>
              {[
                { label: 'Total Vouchers', value: journals.length, color: N, bg: `${N}0A`, border: `${N}25` },
                { label: 'Stock In (items)', value: journals.reduce((s, j) => s + (j.movements || []).filter(m => m.type === 'IN').length, 0), color: IN_C, bg: '#F0FFF4', border: '#BBF7D0' },
                { label: 'Stock Out (items)', value: journals.reduce((s, j) => s + (j.movements || []).filter(m => m.type === 'OUT').length, 0), color: OUT_C, bg: '#FFF5F5', border: '#FECACA' },
              ].map(s => (
                <div key={s.label} style={{ padding: '18px 20px', borderRadius: 10, border: `1.5px solid ${s.border}`, background: s.bg }}>
                  <div style={{ fontSize: 10.5, fontWeight: 700, color: s.color, textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 8, opacity: 0.7 }}>{s.label}</div>
                  <div style={{ fontSize: 36, fontWeight: 900, color: s.color, letterSpacing: '-0.03em', lineHeight: 1 }}>{s.value}</div>
                </div>
              ))}
            </div>

            {/* Situation breakdown */}
            {situations.length > 0 && (
              <div style={{ padding: '0 24px 24px' }}>
                <div style={{ fontSize: 10.5, fontWeight: 700, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 12 }}>By Situation</div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 10 }}>
                  {situations.map(s => {
                    const sty = sitStyle(s)
                    const count = journals.filter(j => j.situation === s).length
                    return (
                      <div key={s} onClick={() => setSitFilter(s)} style={{ padding: '14px 16px', borderRadius: 9, border: `1.5px solid ${sty.border}`, background: sty.bg, cursor: 'pointer', transition: 'all 120ms' }}
                        onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-1px)'}
                        onMouseLeave={e => e.currentTarget.style.transform = 'none'}>
                        <div style={{ fontSize: 22, fontWeight: 900, color: sty.color, lineHeight: 1, marginBottom: 4 }}>{count}</div>
                        <div style={{ fontSize: 12, fontWeight: 700, color: sty.color }}>{s}</div>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}
          </div>
        ) : (
          <>
            {/* Detail header */}
            <div style={{ padding: '14px 20px', borderBottom: '1px solid var(--card-border)', background: 'var(--card-bg)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{ width: 38, height: 38, borderRadius: 9, background: '#FEF3C7', border: '2px solid #FDE68A', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Package size={17} style={{ color: '#D97706' }} />
                </div>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontSize: 17, fontWeight: 800, color: N, fontFamily: 'monospace', letterSpacing: '-0.01em' }}>{selected.voucher_number}</span>
                    {(() => { const sty = sitStyle(selected.situation); return <span style={{ fontSize: 11.5, fontWeight: 700, background: sty.bg, color: sty.color, padding: '2px 10px', borderRadius: 5, border: `1px solid ${sty.border}` }}>{selected.situation}</span> })()}
                  </div>
                  <div style={{ fontSize: 11.5, color: '#9CA3AF', marginTop: 2, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Calendar size={11} />
                    {dayjs(selected.date).format('dddd, DD MMMM YYYY')} · {selected.created_by_user?.name || 'System'}
                  </div>
                </div>
              </div>
              <button onClick={() => setSelected(null)}
                style={{ padding: '6px 10px', border: '1.5px solid var(--card-border)', background: 'transparent', borderRadius: 7, cursor: 'pointer', color: '#9CA3AF' }}>
                <X size={14} />
              </button>
            </div>

            {selected.notes && (
              <div style={{ padding: '10px 20px', background: '#FFFBEB', borderBottom: '1px solid #FDE68A', fontSize: 12.5, color: '#78350F', display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                <span style={{ fontSize: 10.5, fontWeight: 700, color: '#D97706', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Notes</span>
                {selected.notes}
              </div>
            )}

            {/* Items table */}
            <div style={{ flex: 1, overflowY: 'auto', padding: 20, background: 'var(--section-bg)' }}>
              <div style={{ background: 'var(--card-bg)', border: '1px solid var(--card-border)', borderRadius: 10, overflow: 'hidden' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                  <thead>
                    <tr style={{ background: 'var(--section-bg)', borderBottom: '2px solid var(--card-border)' }}>
                      {[['Type', 'center'], ['Item Name', 'left'], ['Qty', 'right'], ['Rate', 'right'], ['Balance After', 'right']].map(([c, a]) => (
                        <th key={c} style={{ padding: '9px 16px', textAlign: a, fontSize: 10.5, fontWeight: 700, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '0.07em' }}>{c}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {(selected.movements || []).length === 0 ? (
                      <tr><td colSpan={5} style={{ padding: 40, textAlign: 'center', color: '#9CA3AF', fontSize: 13 }}>No items recorded.</td></tr>
                    ) : (selected.movements || []).map((m, i) => {
                      const isIn = m.type === 'IN'
                      return (
                        <tr key={i} style={{ borderBottom: '1px solid var(--card-border)', background: i % 2 === 0 ? 'var(--card-bg)' : 'var(--section-bg)' }}>
                          <td style={{ padding: '12px 16px', textAlign: 'center' }}>
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '3px 8px', borderRadius: 4, fontSize: 11, fontWeight: 800, color: isIn ? IN_C : OUT_C, background: isIn ? '#F0FFF4' : '#FFF5F5', border: `1px solid ${isIn ? '#BBF7D0' : '#FECACA'}` }}>
                              {isIn ? <TrendingUp size={10} /> : <TrendingDown size={10} />} {m.type}
                            </span>
                          </td>
                          <td style={{ padding: '12px 16px', fontSize: 13.5, fontWeight: 700, color: N }}>{m.item?.name}</td>
                          <td style={{ padding: '12px 16px', textAlign: 'right', fontFamily: 'monospace', fontSize: 14, fontWeight: 800, color: isIn ? IN_C : OUT_C }}>
                            {isIn ? '+' : '−'}{Number(m.qty)}
                          </td>
                          <td style={{ padding: '12px 16px', textAlign: 'right', fontFamily: 'monospace', fontSize: 13, color: '#6B7280' }}>
                            {m.rate ? `₹${Number(m.rate).toFixed(2)}` : '—'}
                          </td>
                          <td style={{ padding: '12px 16px', textAlign: 'right', fontFamily: 'monospace', fontSize: 13, fontWeight: 700, color: N }}>
                            {Number(m.balance_qty)}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>

                {/* Footer */}
                <div style={{ background: N, padding: '12px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ display: 'flex', gap: 24 }}>
                    <div>
                      <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.4)', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 2 }}>Items Adjusted</div>
                      <div style={{ fontFamily: 'monospace', fontWeight: 900, fontSize: 20, color: '#fff' }}>{(selected.movements || []).length}</div>
                    </div>
                    <div>
                      <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.4)', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 2 }}>Stock In</div>
                      <div style={{ fontFamily: 'monospace', fontWeight: 900, fontSize: 20, color: '#86EFAC' }}>
                        +{(selected.movements || []).filter(m => m.type === 'IN').reduce((s, m) => s + Number(m.qty), 0)}
                      </div>
                    </div>
                    <div>
                      <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.4)', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 2 }}>Stock Out</div>
                      <div style={{ fontFamily: 'monospace', fontWeight: 900, fontSize: 20, color: '#FCA5A5' }}>
                        −{(selected.movements || []).filter(m => m.type === 'OUT').reduce((s, m) => s + Number(m.qty), 0)}
                      </div>
                    </div>
                  </div>
                  <div style={{ fontSize: 11.5, color: 'rgba(255,255,255,0.5)' }}>{dayjs(selected.created_at).format('DD MMM YYYY, h:mm A')}</div>
                </div>
              </div>
            </div>
          </>
        )}
      </div>

      <style>{`@keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}`}</style>
    </div>
  )
}
