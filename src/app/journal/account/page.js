'use client'

import { demoFetch } from '@/lib/demo/request';

import { useState, useEffect, useRef, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { useCompany } from '@/context/CompanyContext'
import { Plus, BookOpen, Search, ArrowLeft, RefreshCw, X, ChevronRight, ArrowLeftRight, Calendar } from 'lucide-react'
import dayjs from 'dayjs'

const N = '#111844'
const M = '#4B5694'
const DR = '#C0392B'
const CR = '#16A34A'

const fmt = n => new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n || 0)

export default function AccountJournalList() {
  const router = useRouter()
  const { currentCompany, currentFY } = useCompany()
  const [journals, setJournals] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState(null)
  const [focusIdx, setFocusIdx] = useState(0)
  const searchRef = useRef(null)

  useEffect(() => {
    if (currentCompany && currentFY) fetchJournals()
  }, [currentCompany, currentFY])

  const fetchJournals = async () => {
    setLoading(true)
    try {
      const res = await demoFetch(`/api/journal/account?company_id=${currentCompany.id}&fy_id=${currentFY.id}`)
      const data = await res.json()
      if (res.ok) setJournals(data.data || [])
    } catch { } finally { setLoading(false) }
  }

  const filtered = journals.filter(j =>
    !search ||
    j.voucher_number?.toLowerCase().includes(search.toLowerCase()) ||
    j.notes?.toLowerCase().includes(search.toLowerCase()) ||
    (j.entries || []).some(e => e.ledger?.name?.toLowerCase().includes(search.toLowerCase()))
  )

  useEffect(() => {
    const h = e => {
      const inp = ['input', 'textarea', 'select'].includes(e.target.tagName.toLowerCase())
      if (e.key === '/' && !inp) { e.preventDefault(); searchRef.current?.focus() }
      if (e.key === '+' && !inp) router.push('/journal/account/new')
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
            <div style={{ width: 28, height: 28, borderRadius: 7, background: '#1D4ED8', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <BookOpen size={13} color="#fff" />
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: N }}>Account Journals</div>
              <div style={{ fontSize: 10.5, color: '#9CA3AF' }}>{journals.length} vouchers</div>
            </div>
            <button onClick={() => router.push('/journal/account/new')}
              style={{ width: 28, height: 28, borderRadius: 6, background: N, color: '#fff', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Plus size={13} />
            </button>
          </div>

          {/* Search */}
          <div style={{ position: 'relative' }}>
            <Search size={12} style={{ position: 'absolute', left: 9, top: '50%', transform: 'translateY(-50%)', color: '#9CA3AF', pointerEvents: 'none' }} />
            <input ref={searchRef} value={search} onChange={e => setSearch(e.target.value)}
              placeholder="Search voucher or ledger..."
              style={{ width: '100%', height: 31, paddingLeft: 28, paddingRight: 8, border: '1.5px solid var(--card-border)', borderRadius: 6, fontSize: 12.5, outline: 'none', boxSizing: 'border-box', background: 'var(--card-bg)', color: 'var(--text-primary)' }}
              onFocus={e => e.target.style.borderColor = N} onBlur={e => e.target.style.borderColor = 'var(--card-border)'} />
          </div>
        </div>

        {/* List */}
        <div style={{ flex: 1, overflowY: 'auto' }}>
          {loading && <div style={{ padding: 32, textAlign: 'center', color: '#9CA3AF', fontSize: 13, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}><RefreshCw size={14} style={{ animation: 'spin 0.8s linear infinite' }} /> Loading…</div>}
          {!loading && filtered.length === 0 && <div style={{ padding: 32, textAlign: 'center', color: '#9CA3AF', fontSize: 13 }}>No journals found.</div>}
          {filtered.map((j, idx) => {
            const isSelected = selected?.id === j.id
            const drEntries = (j.entries || []).filter(e => e.type === 'DR')
            const crEntries = (j.entries || []).filter(e => e.type === 'CR')
            return (
              <div key={j.id} onClick={() => { setSelected(j); setFocusIdx(idx) }}
                style={{ padding: '11px 14px', cursor: 'pointer', borderBottom: '1px solid var(--card-border)', background: isSelected ? `${N}0A` : 'transparent', borderLeft: `3px solid ${isSelected ? N : 'transparent'}`, transition: 'all 80ms' }}
                onMouseEnter={e => { if (!isSelected) e.currentTarget.style.background = 'var(--card-bg)' }}
                onMouseLeave={e => { if (!isSelected) e.currentTarget.style.background = 'transparent' }}>

                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 6 }}>
                  <div style={{ display: 'flex', align: 'center', gap: 8 }}>
                    <span style={{ fontFamily: 'monospace', fontSize: 13, fontWeight: 700, color: isSelected ? N : 'var(--text-primary)' }}>{j.voucher_number}</span>
                  </div>
                  <span style={{ fontSize: 11, color: '#9CA3AF', fontWeight: 500 }}>{dayjs(j.date).format('DD MMM YYYY')}</span>
                </div>

                {/* First Dr / Cr line preview */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 2, marginBottom: j.notes ? 5 : 0 }}>
                  {drEntries.slice(0, 1).map((e, i) => (
                    <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                      <span style={{ fontSize: 9.5, fontWeight: 800, color: DR, background: '#FFF5F5', padding: '0px 4px', borderRadius: 2, letterSpacing: '0.04em' }}>DR</span>
                      <span style={{ fontSize: 11.5, color: '#374151', fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1 }}>{e.ledger?.name}</span>
                      <span style={{ fontSize: 11, fontFamily: 'monospace', fontWeight: 700, color: DR, flexShrink: 0 }}>₹{fmt(e.amount)}</span>
                    </div>
                  ))}
                  {crEntries.slice(0, 1).map((e, i) => (
                    <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                      <span style={{ fontSize: 9.5, fontWeight: 800, color: CR, background: '#F0FFF4', padding: '0px 4px', borderRadius: 2, letterSpacing: '0.04em' }}>CR</span>
                      <span style={{ fontSize: 11.5, color: '#374151', fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1 }}>{e.ledger?.name}</span>
                      <span style={{ fontSize: 11, fontFamily: 'monospace', fontWeight: 700, color: CR, flexShrink: 0 }}>₹{fmt(e.amount)}</span>
                    </div>
                  ))}
                  {(j.entries || []).length > 2 && <span style={{ fontSize: 10.5, color: '#9CA3AF', marginLeft: 22 }}>+{j.entries.length - 2} more lines</span>}
                </div>

                {j.notes && <div style={{ fontSize: 11, color: '#9CA3AF', fontStyle: 'italic', marginTop: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{j.notes}</div>}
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
          /* Empty state */
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'auto' }}>
            {/* Summary header */}
            <div style={{ padding: '18px 24px 14px', borderBottom: '1px solid var(--card-border)', background: 'var(--card-bg)' }}>
              <div style={{ fontSize: 16, fontWeight: 800, color: N, marginBottom: 2 }}>Account Journal Vouchers</div>
              <div style={{ fontSize: 12, color: '#9CA3AF' }}>Double-entry bookkeeping · Debit must equal Credit · Select a voucher to inspect</div>
            </div>

            {/* Stats */}
            <div style={{ padding: 24, display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16 }}>
              {[
                { label: 'Total Vouchers', value: journals.length, color: N, bg: `${N}0A`, border: `${N}25` },
                { label: 'Total Debit', value: `₹${fmt(journals.reduce((s, j) => s + (j.total_dr || 0), 0))}`, color: DR, bg: '#FFF5F5', border: '#FECACA' },
                { label: 'Total Credit', value: `₹${fmt(journals.reduce((s, j) => s + (j.total_cr || 0), 0))}`, color: CR, bg: '#F0FFF4', border: '#BBF7D0' },
              ].map(s => (
                <div key={s.label} style={{ padding: '18px 20px', borderRadius: 10, border: `1.5px solid ${s.border}`, background: s.bg }}>
                  <div style={{ fontSize: 10.5, fontWeight: 700, color: s.color, textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 8, opacity: 0.7 }}>{s.label}</div>
                  <div style={{ fontSize: 26, fontWeight: 900, color: s.color, letterSpacing: '-0.02em', lineHeight: 1 }}>{s.value}</div>
                </div>
              ))}
            </div>

            {/* Recent */}
            {journals.length > 0 && (
              <div style={{ padding: '0 24px 24px' }}>
                <div style={{ fontSize: 10.5, fontWeight: 700, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 12 }}>Recent Vouchers</div>
                <div style={{ background: 'var(--card-bg)', border: '1px solid var(--card-border)', borderRadius: 10, overflow: 'hidden' }}>
                  {journals.slice(0, 5).map((j, i) => (
                    <div key={j.id} onClick={() => setSelected(j)}
                      style={{ padding: '11px 16px', borderBottom: i < 4 ? '1px solid var(--card-border)' : 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 12 }}
                      onMouseEnter={e => e.currentTarget.style.background = `${N}06`}
                      onMouseLeave={e => e.currentTarget.style.background = ''}>
                      <span style={{ fontFamily: 'monospace', fontSize: 13, fontWeight: 700, color: N, minWidth: 60 }}>{j.voucher_number}</span>
                      <span style={{ fontSize: 12, color: '#6B7280', minWidth: 90 }}>{dayjs(j.date).format('DD MMM YYYY')}</span>
                      <span style={{ flex: 1, fontSize: 12.5, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{j.notes || ((j.entries || [])[0]?.ledger?.name) || '—'}</span>
                      <span style={{ fontFamily: 'monospace', fontWeight: 700, fontSize: 13, color: DR }}>₹{fmt(j.total_dr)}</span>
                      <ChevronRight size={13} style={{ color: '#D1D5DB', flexShrink: 0 }} />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          /* Detail view */
          <>
            {/* Detail header */}
            <div style={{ padding: '14px 20px', borderBottom: '1px solid var(--card-border)', background: 'var(--card-bg)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{ width: 38, height: 38, borderRadius: 9, background: '#DBEAFE', border: '2px solid #BFDBFE', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <ArrowLeftRight size={17} style={{ color: '#1D4ED8' }} />
                </div>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontSize: 17, fontWeight: 800, color: N, fontFamily: 'monospace', letterSpacing: '-0.01em' }}>{selected.voucher_number}</span>
                    <span style={{ fontSize: 11, background: '#EFF6FF', color: '#1D4ED8', padding: '2px 8px', borderRadius: 4, fontWeight: 700 }}>JOURNAL</span>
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

            {/* Notes bar */}
            {selected.notes && (
              <div style={{ padding: '10px 20px', background: '#FFFBEB', borderBottom: '1px solid #FDE68A', fontSize: 12.5, color: '#78350F', display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                <span style={{ fontSize: 10.5, fontWeight: 700, color: '#D97706', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Notes</span>
                {selected.notes}
              </div>
            )}

            {/* Entries table */}
            <div style={{ flex: 1, overflowY: 'auto', padding: 20, background: 'var(--section-bg)' }}>
              <div style={{ background: 'var(--card-bg)', border: '1px solid var(--card-border)', borderRadius: 10, overflow: 'hidden' }}>
                {/* Table header */}
                <div style={{ background: 'var(--section-bg)', borderBottom: '2px solid var(--card-border)', padding: '0 16px' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <thead>
                      <tr>
                        {[['Dr/Cr', 'center', 50], ['Ledger Account', 'left', null], ['Narration', 'left', null], ['Amount', 'right', 130]].map(([c, a, w]) => (
                          <th key={c} style={{ padding: '9px 10px', textAlign: a, width: w || 'auto', fontSize: 10.5, fontWeight: 700, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '0.07em' }}>{c}</th>
                        ))}
                      </tr>
                    </thead>
                  </table>
                </div>

                {/* Rows */}
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                  <tbody>
                    {(selected.entries || []).map((e, i) => {
                      const isDr = e.type === 'DR'
                      return (
                        <tr key={i} style={{ borderBottom: '1px solid var(--card-border)', background: isDr ? '#FFFAFA' : '#FAFFFA' }}>
                          <td style={{ padding: '12px 16px', textAlign: 'center', width: 50 }}>
                            <span style={{ fontSize: 11, fontWeight: 800, color: isDr ? DR : CR, background: isDr ? '#FFF5F5' : '#F0FFF4', padding: '3px 7px', borderRadius: 4, border: `1px solid ${isDr ? '#FECACA' : '#BBF7D0'}`, letterSpacing: '0.04em' }}>
                              {e.type}
                            </span>
                          </td>
                          <td style={{ padding: '12px 10px', fontSize: 13.5, fontWeight: 700, color: N }}>{e.ledger?.name}</td>
                          <td style={{ padding: '12px 10px', fontSize: 12.5, color: '#6B7280', fontStyle: e.narration ? 'normal' : 'italic' }}>{e.narration || '—'}</td>
                          <td style={{ padding: '12px 16px', textAlign: 'right', fontFamily: 'monospace', fontSize: 14, fontWeight: 800, color: isDr ? DR : CR }}>
                            ₹{fmt(e.amount)}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>

                {/* Totals footer */}
                <div style={{ background: N, padding: '12px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', gap: 28 }}>
                    <div>
                      <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.5)', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 2 }}>Total Debit</div>
                      <div style={{ fontFamily: 'monospace', fontWeight: 900, fontSize: 16, color: '#FCA5A5', letterSpacing: '-0.02em' }}>₹{fmt(selected.total_dr)}</div>
                    </div>
                    <div>
                      <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.5)', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 2 }}>Total Credit</div>
                      <div style={{ fontFamily: 'monospace', fontWeight: 900, fontSize: 16, color: '#86EFAC', letterSpacing: '-0.02em' }}>₹{fmt(selected.total_cr)}</div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    {Math.abs((selected.total_dr || 0) - (selected.total_cr || 0)) < 0.01 ? (
                      <span style={{ fontSize: 12, fontWeight: 700, color: '#86EFAC', background: 'rgba(134,239,172,0.12)', padding: '4px 12px', borderRadius: 20, border: '1px solid rgba(134,239,172,0.3)' }}>✓ Balanced</span>
                    ) : (
                      <span style={{ fontSize: 12, fontWeight: 700, color: '#FCA5A5' }}>⚠ Imbalanced</span>
                    )}
                  </div>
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
