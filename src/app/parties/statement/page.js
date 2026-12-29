'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { useCompany } from '@/context/CompanyContext'
import { api } from '@/lib/api-client'
import { formatCurrency, formatDate } from '@/lib/format'
import {
  Search, FileText, BookOpen, User, Calendar,
  AlertCircle, RefreshCw, Download, Printer, X,
  ChevronRight, Clock, TrendingUp, TrendingDown
} from 'lucide-react'

/* ─────────────────────────────────────────────────────────────
   Design tokens
───────────────────────────────────────────────────────────── */
const N   = '#111844'   // Navy primary
const M   = '#4B5694'   // Medium
const DR  = '#C0392B'   // Debit red
const CR  = '#16A34A'   // Credit green
const OPN = '#1D4ED8'   // Opening blue

const TX_TYPE = {
  SALES:       { label: 'Sales Inv.',   badge: '#1D4ED8', bg: '#EFF6FF' },
  PURCHASE:    { label: 'Purchase',     badge: '#D97706', bg: '#FFFBEB' },
  RECEIPT:     { label: 'Receipt',      badge: '#16A34A', bg: '#F0FFF4' },
  PAYMENT:     { label: 'Payment',      badge: '#C0392B', bg: '#FFF5F5' },
  CREDIT_NOTE: { label: 'Cr. Note',    badge: '#7C3AED', bg: '#F5F3FF' },
  DEBIT_NOTE:  { label: 'Dr. Note',    badge: '#EA580C', bg: '#FFF7ED' },
  JOURNAL:     { label: 'Journal',      badge: '#6B7280', bg: '#F9FAFB' },
  OPENING:     { label: 'Opening',      badge: OPN,       bg: '#EFF6FF' },
}

/* ─────────────────────────────────────────────────────────────
   Period Modal
───────────────────────────────────────────────────────────── */
function PeriodModal({ fy, from, to, onApply, onClose }) {
  const [f, setF] = useState(from)
  const [t, setT] = useState(to)
  const fyS = fy?.from_date ? new Date(fy.from_date).toISOString().slice(0,10) : ''
  const fyE = fy?.to_date   ? new Date(fy.to_date).toISOString().slice(0,10)   : ''
  const now = new Date()
  const mS  = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().slice(0,10)
  const mE  = new Date(now.getFullYear(), now.getMonth()+1, 0).toISOString().slice(0,10)
  const lmS = new Date(now.getFullYear(), now.getMonth()-1, 1).toISOString().slice(0,10)
  const lmE = new Date(now.getFullYear(), now.getMonth(), 0).toISOString().slice(0,10)
  const presets = [
    { label: 'This Month',          f: mS,  t: mE  },
    { label: 'Last Month',          f: lmS, t: lmE },
    { label: 'Full Financial Year', f: fyS, t: fyE },
  ]
  return (
    <div style={{ position:'fixed', inset:0, zIndex:9999, background:'rgba(0,0,0,0.45)', display:'flex', alignItems:'center', justifyContent:'center' }}
      onClick={e => e.target===e.currentTarget && onClose()}>
      <div style={{ width:360, background:'#fff', borderRadius:12, boxShadow:'0 24px 80px rgba(0,0,0,0.25)', overflow:'hidden' }}>
        <div style={{ padding:'14px 18px', borderBottom:'1px solid #E8EAED', display:'flex', justifyContent:'space-between', alignItems:'center' }}>
          <div style={{ display:'flex', alignItems:'center', gap:8 }}>
            <Calendar size={15} style={{ color:M }}/>
            <span style={{ fontWeight:700, fontSize:14, color:N }}>Select Period</span>
          </div>
          <button onClick={onClose} style={{ background:'none', border:'none', cursor:'pointer', color:'#9CA3AF', padding:4, borderRadius:4 }}>
            <X size={14}/>
          </button>
        </div>
        <div style={{ padding:'16px 18px' }}>
          <div style={{ display:'flex', flexDirection:'column', gap:6, marginBottom:16 }}>
            {presets.map((p, i) => (
              <button key={p.label} onClick={() => onApply(p.f, p.t)}
                style={{ padding:'10px 14px', borderRadius:8, textAlign:'left', cursor:'pointer', fontSize:13, border:'1.5px solid #E8EAED', background:'#fff', color:N, fontWeight:500, display:'flex', alignItems:'center', gap:10 }}
                onMouseEnter={e => { e.currentTarget.style.borderColor=N; e.currentTarget.style.background='#F7F8FA' }}
                onMouseLeave={e => { e.currentTarget.style.borderColor='#E8EAED'; e.currentTarget.style.background='#fff' }}>
                <span style={{ width:20, height:20, borderRadius:4, background:N, color:'#fff', fontSize:10, fontFamily:'monospace', fontWeight:700, display:'flex', alignItems:'center', justifyContent:'center' }}>{i+1}</span>
                {p.label}
              </button>
            ))}
          </div>
          <div style={{ padding:'14px', background:'#F7F8FA', borderRadius:8, border:'1px solid #E8EAED' }}>
            <div style={{ fontSize:10.5, fontWeight:700, color:'#9CA3AF', textTransform:'uppercase', letterSpacing:'0.07em', marginBottom:10 }}>Custom Date Range</div>
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:8, marginBottom:10 }}>
              {[['From', f, setF], ['To', t, setT]].map(([lbl, val, set]) => (
                <div key={lbl}>
                  <div style={{ fontSize:11, color:'#6B7280', marginBottom:4, fontWeight:500 }}>{lbl}</div>
                  <input type="date" value={val} onChange={e => set(e.target.value)}
                    style={{ width:'100%', height:34, padding:'0 10px', border:'1.5px solid #E8EAED', borderRadius:6, fontSize:12.5, outline:'none', boxSizing:'border-box', background:'#fff', color:N }}
                    onFocus={e => e.target.style.borderColor=N}
                    onBlur={e => e.target.style.borderColor='#E8EAED'}/>
                </div>
              ))}
            </div>
            <button onClick={() => onApply(f, t)}
              style={{ width:'100%', padding:'9px', background:N, color:'#fff', border:'none', borderRadius:7, cursor:'pointer', fontWeight:600, fontSize:13 }}>
              Apply Custom Range
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

/* ─────────────────────────────────────────────────────────────
   Stat Pill — used in top summary bar
───────────────────────────────────────────────────────────── */
function StatPill({ label, amount, drCr, color }) {
  return (
    <div style={{ display:'flex', flexDirection:'column', alignItems:'flex-start', padding:'6px 14px', borderLeft:'1px solid #E8EAED' }}>
      <div style={{ fontSize:9.5, fontWeight:700, color:'#9CA3AF', textTransform:'uppercase', letterSpacing:'0.08em', marginBottom:2 }}>{label}</div>
      <div style={{ display:'flex', alignItems:'baseline', gap:4 }}>
        <span style={{ fontFamily:'monospace', fontWeight:800, fontSize:14, color: color || N, letterSpacing:'-0.02em' }}>
          {amount > 0 ? formatCurrency(amount) : <span style={{ color:'#D1D5DB', fontWeight:500, fontSize:12 }}>Nil</span>}
        </span>
        {drCr && amount > 0 && (
          <span style={{ fontSize:9.5, fontWeight:700, color, opacity:0.8 }}>{drCr}</span>
        )}
      </div>
    </div>
  )
}

/* ─────────────────────────────────────────────────────────────
   Type badge
───────────────────────────────────────────────────────────── */
function TxType({ type }) {
  const m = TX_TYPE[type] || TX_TYPE.JOURNAL
  return (
    <span style={{ display:'inline-block', padding:'2px 8px', borderRadius:4, fontSize:10.5, fontWeight:700, color: m.badge, background: m.bg, whiteSpace:'nowrap' }}>
      {m.label}
    </span>
  )
}

/* ─────────────────────────────────────────────────────────────
   Main Component
───────────────────────────────────────────────────────────── */
export default function PartyStatementPage() {
  const { activeCompanyId, fy } = useCompany()

  const [partySearch, setPartySearch]   = useState('')
  const [parties, setParties]           = useState([])
  const [partiesLoading, setPartiesLoading] = useState(false)
  const [selectedParty, setSelectedParty]   = useState(null)
  const [selectedOrgId, setSelectedOrgId]   = useState('ALL')
  const [recentParties, setRecentParties]   = useState([])

  const fyStart = fy?.from_date ? new Date(fy.from_date).toISOString().slice(0,10) : ''
  const fyEnd   = fy?.to_date   ? new Date(fy.to_date).toISOString().slice(0,10)   : ''
  const [fromDate, setFromDate] = useState(fyStart)
  const [toDate,   setToDate]   = useState(fyEnd)
  const [periodOpen, setPeriodOpen] = useState(false)

  const [statement,    setStatement]    = useState(null)
  const [loading,      setLoading]      = useState(false)
  const [error,        setError]        = useState(null)
  const [focusedRow,   setFocusedRow]   = useState(0)

  const searchRef = useRef(null)

  useEffect(() => {
    if (fy) {
      setFromDate(new Date(fy.from_date).toISOString().slice(0,10))
      setToDate(new Date(fy.to_date).toISOString().slice(0,10))
    }
  }, [fy])

  /* Party list fetch */
  useEffect(() => {
    if (!activeCompanyId) { setParties([]); return }
    const tid = setTimeout(async () => {
      setPartiesLoading(true)
      try {
        const params = { company_id: activeCompanyId }
        if (partySearch.trim()) params.search = partySearch.trim()
        const d = await api.getParties(params)
        setParties(d || [])
      } catch { setParties([]) }
      finally { setPartiesLoading(false) }
    }, 260)
    return () => clearTimeout(tid)
  }, [partySearch, activeCompanyId])

  const loadStatement = useCallback(async (party = selectedParty, from = fromDate, to = toDate, org = selectedOrgId) => {
    if (!party) return
    setLoading(true); setError(null); setStatement(null)
    try {
      const params = { company_id: activeCompanyId, from_date: from, to_date: to }
      if (org !== 'ALL') params.org_id = org
      const data = await api.getPartyStatement(party.id, params)
      setStatement(data)
      setRecentParties(prev => [party, ...prev.filter(p => p.id !== party.id)].slice(0, 8))
    } catch (e) { setError(e.message) }
    finally { setLoading(false) }
  }, [selectedParty, fromDate, toDate, selectedOrgId, activeCompanyId])

  const selectParty = (p) => {
    setSelectedParty(p); setSelectedOrgId('ALL'); setPartySearch('')
    loadStatement(p, fromDate, toDate, 'ALL')
  }

  /* Keyboard */
  useEffect(() => {
    const h = e => {
      const inp = ['input','textarea','select'].includes(e.target.tagName.toLowerCase())
      if (e.key==='/' && !inp) { e.preventDefault(); searchRef.current?.focus() }
      if ((e.key==='p'||e.key==='P') && !inp && statement) { e.preventDefault(); setPeriodOpen(true) }
      if (e.key==='ArrowDown' && !inp && statement) { e.preventDefault(); setFocusedRow(r => Math.min(r+1,(statement.transactions?.length||1)-1)) }
      if (e.key==='ArrowUp'   && !inp && statement) { e.preventDefault(); setFocusedRow(r => Math.max(r-1, 0)) }
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [statement])

  /* Group txns by month */
  const tableRows = useCallback(() => {
    if (!statement?.transactions?.length) return []
    const out = []
    let curMK = null
    for (const tx of statement.transactions) {
      const d = new Date(tx.date)
      const mk = `${d.getFullYear()}-${d.getMonth()}`
      const ml = d.toLocaleDateString('en-IN', { month: 'long', year:'numeric' })
      if (mk !== curMK) { curMK = mk; out.push({ _divider: true, label: ml, key: mk }) }
      out.push(tx)
    }
    return out
  }, [statement])

  const exportCSV = () => {
    if (!statement) return
    const rows = [
      ['Date','Type','Reference','Particulars','Debit','Credit','Balance'],
      ...(statement.transactions||[]).map(t => [
        formatDate(t.date), t.type, t.ref_number||'', t.particulars||'',
        t.debit||'', t.credit||'', `${t.balance} ${t.balance_type}`
      ])
    ]
    const blob = new Blob([rows.map(r=>r.join(',')).join('\n')], { type:'text/csv' })
    Object.assign(document.createElement('a'), { href:URL.createObjectURL(blob), download:`${selectedParty?.name}_Statement.csv` }).click()
  }

  const rows = tableRows()
  let txCounter = 0

  /* ─── RENDER ─── */
  return (
    <div style={{ display:'flex', height:'100%', overflow:'hidden', background:'var(--card-bg)' }}>

      {/* ══════════════════════════════════════════
          LEFT PANEL — Party navigator
      ══════════════════════════════════════════ */}
      <div style={{
        width: 268,
        borderRight: '1px solid var(--card-border)',
        display: 'flex',
        flexDirection: 'column',
        flexShrink: 0,
        background: 'var(--section-bg)',
      }}>

        {/* Panel title */}
        <div style={{ padding:'14px 14px 10px', borderBottom:'1px solid var(--card-border)', background:'var(--card-bg)' }}>
          <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:10 }}>
            <div style={{ width:28, height:28, borderRadius:7, background:N, display:'flex', alignItems:'center', justifyContent:'center' }}>
              <BookOpen size={13} color="#fff"/>
            </div>
            <div>
              <div style={{ fontSize:13, fontWeight:700, color:N }}>Party Statement</div>
              <div style={{ fontSize:10.5, color:'#9CA3AF' }}>Account ledger</div>
            </div>
          </div>

          {/* Search box */}
          <div style={{ position:'relative' }}>
            {partiesLoading
              ? <RefreshCw size={13} style={{ position:'absolute', left:10, top:'50%', transform:'translateY(-50%)', color:'#9CA3AF', animation:'spin 0.8s linear infinite' }}/>
              : <Search size={13} style={{ position:'absolute', left:10, top:'50%', transform:'translateY(-50%)', color:'#9CA3AF', pointerEvents:'none' }}/>
            }
            <input
              ref={searchRef}
              autoFocus
              value={partySearch}
              onChange={e => setPartySearch(e.target.value)}
              placeholder="Search party name…"
              style={{ width:'100%', height:34, paddingLeft:30, paddingRight:10, border:'1.5px solid var(--card-border)', borderRadius:7, fontSize:13, outline:'none', boxSizing:'border-box', background:'var(--card-bg)', color:'var(--text-primary)', transition:'border-color 120ms' }}
              onFocus={e => e.target.style.borderColor=N}
              onBlur={e => e.target.style.borderColor='var(--card-border)'}
            />
          </div>

          {/* Hint */}
          <div style={{ marginTop:6, fontSize:10.5, color:'#9CA3AF' }}>
            <kbd style={{ padding:'0 4px', background:'var(--section-bg)', border:'1px solid var(--card-border)', borderRadius:3, fontFamily:'monospace', fontSize:9.5 }}>/</kbd> to focus search
          </div>
        </div>

        {/* Dropdown removed */}

        {/* Selected party card */}
        {selectedParty && (
          <div style={{ padding:'12px 14px', background:'var(--card-bg)', borderBottom:'1px solid var(--card-border)' }}>
            <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom: selectedParty.organisations?.length > 0 ? 10 : 0 }}>
              <div style={{ width:36, height:36, borderRadius:'50%', background:N, display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
                <User size={15} color="#fff"/>
              </div>
              <div style={{ flex:1, overflow:'hidden' }}>
                <div style={{ fontSize:13.5, fontWeight:700, color:'var(--text-primary)', whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }}>{selectedParty.name}</div>
                <div style={{ fontSize:11, color:'#9CA3AF' }}>{selectedParty.type} · {selectedParty.phone}</div>
              </div>
              <button onClick={() => { setSelectedParty(null); setStatement(null); setTimeout(()=>searchRef.current?.focus(),50) }}
                style={{ background:'none', border:'none', cursor:'pointer', color:'#9CA3AF', padding:3, borderRadius:4, flexShrink:0 }}>
                <X size={13}/>
              </button>
            </div>
            {selectedParty.organisations?.length > 0 && (
              <select value={selectedOrgId} onChange={e => { setSelectedOrgId(e.target.value); loadStatement(selectedParty, fromDate, toDate, e.target.value) }}
                style={{ width:'100%', height:30, padding:'0 8px', border:'1.5px solid var(--card-border)', borderRadius:6, fontSize:12, outline:'none', background:'var(--card-bg)', color:'var(--text-primary)' }}>
                <option value="ALL">All Organisations</option>
                {selectedParty.organisations.map(o => <option key={o.id} value={o.id}>{o.legal_name}</option>)}
              </select>
            )}
          </div>
        )}

        {/* Period picker */}
        <div style={{ padding:'12px 14px', background:'var(--card-bg)', borderBottom:'1px solid var(--card-border)' }}>
          <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:8 }}>
            <div style={{ fontSize:10.5, fontWeight:700, color:'#9CA3AF', textTransform:'uppercase', letterSpacing:'0.07em' }}>Period</div>
            <button onClick={() => setPeriodOpen(true)}
              style={{ fontSize:11, color:M, background:'none', border:'none', cursor:'pointer', fontWeight:600, display:'flex', alignItems:'center', gap:4 }}>
              <kbd style={{ background:N, color:'#fff', padding:'0 4px', borderRadius:3, fontSize:9, fontFamily:'monospace' }}>P</kbd>
              Quick select
            </button>
          </div>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:6, marginBottom: selectedParty ? 8 : 0 }}>
            {[['From', fromDate, setFromDate], ['To', toDate, setToDate]].map(([lbl, val, set]) => (
              <div key={lbl}>
                <div style={{ fontSize:10, color:'#9CA3AF', fontWeight:600, marginBottom:3 }}>{lbl}</div>
                <input type="date" value={val} onChange={e => set(e.target.value)}
                  style={{ width:'100%', height:28, padding:'0 6px', border:'1.5px solid var(--card-border)', borderRadius:5, fontSize:11.5, outline:'none', boxSizing:'border-box', background:'var(--card-bg)', color:'var(--text-primary)' }}
                  onFocus={e => e.target.style.borderColor=N}
                  onBlur={e => e.target.style.borderColor='var(--card-border)'}/>
              </div>
            ))}
          </div>
          {selectedParty && (
            <button onClick={() => loadStatement()} disabled={loading}
              style={{ width:'100%', height:30, background: loading ? '#6B7280' : N, color:'#fff', border:'none', borderRadius:6, cursor: loading ? 'not-allowed' : 'pointer', fontWeight:700, fontSize:12.5, display:'flex', alignItems:'center', justifyContent:'center', gap:7 }}>
              {loading ? <><RefreshCw size={12} style={{ animation:'spin 0.8s linear infinite' }}/> Loading…</> : 'View Statement →'}
            </button>
          )}
        </div>

        {/* Parties list */}
        <div style={{ flex:1, overflowY:'auto' }}>
          <div style={{ padding:'10px 14px 6px', fontSize:10.5, fontWeight:700, color:'#9CA3AF', textTransform:'uppercase', letterSpacing:'0.07em' }}>
            {partySearch ? 'Search Results' : 'All Parties'}
          </div>
          {parties.length === 0 && !partiesLoading && (
            <div style={{ padding:'20px 14px', fontSize:12, color:'#9CA3AF', textAlign:'center' }}>No parties found.</div>
          )}
          {parties.map(p => (
            <div key={p.id} onClick={() => selectParty(p)}
              style={{ padding:'8px 14px', cursor:'pointer', display:'flex', alignItems:'center', gap:9, borderBottom:'1px solid var(--card-border)', background: selectedParty?.id===p.id ? `${N}09` : 'transparent', borderLeft:`3px solid ${selectedParty?.id===p.id?N:'transparent'}` }}
              onMouseEnter={e => { if (selectedParty?.id!==p.id) e.currentTarget.style.background='var(--card-bg)' }}
              onMouseLeave={e => { if (selectedParty?.id!==p.id) e.currentTarget.style.background='' }}>
              <div style={{ width:7, height:7, borderRadius:'50%', background: selectedParty?.id===p.id ? N : '#D1D5DB', flexShrink:0, transition:'background 150ms' }}/>
              <div style={{ flex:1, overflow:'hidden' }}>
                <div style={{ fontSize:12.5, color: selectedParty?.id===p.id ? N : 'var(--text-primary)', fontWeight: selectedParty?.id===p.id ? 700 : 500, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{p.name}</div>
              </div>
            </div>
          ))}
        </div>

        {/* Keyboard hints at bottom */}
        <div style={{ padding:'8px 14px', borderTop:'1px solid var(--card-border)', display:'flex', gap:10, flexWrap:'wrap' }}>
          {[['/', 'Search'], ['P', 'Period'], ['↑↓', 'Rows']].map(([k, l]) => (
            <span key={k} style={{ display:'flex', alignItems:'center', gap:3, fontSize:10.5, color:'#9CA3AF' }}>
              <kbd style={{ padding:'1px 5px', background:'var(--card-bg)', border:'1px solid var(--card-border)', borderRadius:3, fontFamily:'monospace', fontSize:9.5 }}>{k}</kbd>{l}
            </span>
          ))}
        </div>
      </div>

      {/* ══════════════════════════════════════════
          RIGHT PANEL — Statement
      ══════════════════════════════════════════ */}
      <div style={{ flex:1, display:'flex', flexDirection:'column', overflow:'hidden', minWidth:0 }}>

        {/* ── Top summary bar ── */}
        {statement ? (
          <div style={{
            borderBottom: '1px solid var(--card-border)',
            display: 'flex',
            alignItems: 'center',
            flexShrink: 0,
            background: 'var(--card-bg)',
            minHeight: 52,
          }}>
            {/* Party name + period */}
            <div style={{ padding:'10px 18px', display:'flex', flexDirection:'column', justifyContent:'center', borderRight:'1px solid var(--card-border)', minWidth:200 }}>
              <div style={{ fontSize:14.5, fontWeight:800, color:N, letterSpacing:'-0.01em', marginBottom:2 }}>{statement.party?.name}</div>
              <div style={{ fontSize:11, color:'#9CA3AF', display:'flex', alignItems:'center', gap:4 }}>
                <Clock size={10}/>
                {formatDate(fromDate)} — {formatDate(toDate)}
                <button onClick={() => setPeriodOpen(true)}
                  style={{ marginLeft:4, background:'none', border:'none', cursor:'pointer', color:M, fontSize:10.5, fontWeight:600, padding:0 }}>
                  <kbd style={{ background:`${N}15`, color:N, padding:'0 4px', borderRadius:3, fontSize:9, fontFamily:'monospace' }}>P</kbd>
                </button>
              </div>
            </div>

            {/* Stats */}
            <StatPill label="Opening"  amount={statement.opening_balance} drCr={statement.opening_type} color={statement.opening_type==='CR'?CR:N}/>
            <StatPill label="Debit"    amount={statement.total_debit}     color={DR}/>
            <StatPill label="Credit"   amount={statement.total_credit}    color={CR}/>
            <StatPill label="Closing"  amount={statement.closing_balance} drCr={statement.closing_type} color={statement.closing_type==='CR'?CR:N}/>

            {/* Actions */}
            <div style={{ marginLeft:'auto', padding:'0 14px', display:'flex', gap:7, alignItems:'center' }}>
              <button onClick={exportCSV}
                style={{ display:'flex', alignItems:'center', gap:5, padding:'6px 12px', border:'1.5px solid var(--card-border)', background:'var(--card-bg)', borderRadius:7, cursor:'pointer', fontSize:12, fontWeight:500, color:'var(--text-secondary)', transition:'all 120ms' }}
                onMouseEnter={e => { e.currentTarget.style.borderColor=N; e.currentTarget.style.color=N }}
                onMouseLeave={e => { e.currentTarget.style.borderColor='var(--card-border)'; e.currentTarget.style.color='' }}>
                <Download size={13}/> Export CSV
              </button>
              <button onClick={() => window.print()}
                style={{ display:'flex', alignItems:'center', gap:5, padding:'6px 12px', border:'1.5px solid var(--card-border)', background:'var(--card-bg)', borderRadius:7, cursor:'pointer', fontSize:12, fontWeight:500, color:'var(--text-secondary)' }}>
                <Printer size={13}/>
              </button>
            </div>
          </div>
        ) : (
          <div style={{ height:52, padding:'0 18px', borderBottom:'1px solid var(--card-border)', display:'flex', alignItems:'center', background:'var(--card-bg)' }}>
            <span style={{ fontSize:13, color:'#9CA3AF', fontStyle:'italic' }}>
              {loading ? 'Loading statement…' : 'Select a party from the left panel to view their statement'}
            </span>
          </div>
        )}

        {/* Error banner */}
        {error && (
          <div style={{ padding:'8px 18px', background:'#FEF2F2', borderBottom:'1px solid #FECACA', display:'flex', alignItems:'center', gap:8, fontSize:12.5, color:'#DC2626', flexShrink:0 }}>
            <AlertCircle size={13}/> {error}
            <button onClick={() => setError(null)} style={{ marginLeft:'auto', background:'none', border:'none', cursor:'pointer', color:'#DC2626' }}><X size={13}/></button>
          </div>
        )}

        {/* ── Statement table ── */}
        <div style={{ flex:1, overflowY:'auto', overflowX:'auto' }}>
          {!statement && !loading && (
            <div style={{ height:'100%', display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', gap:14, color:'#E5E7EB' }}>
              <FileText size={52} strokeWidth={1.2} style={{ color:'#D1D5DB' }}/>
              <div style={{ textAlign:'center' }}>
                <div style={{ fontSize:15, fontWeight:600, color:'#9CA3AF', marginBottom:4 }}>No statement loaded</div>
                <div style={{ fontSize:12.5, color:'#D1D5DB' }}>Search and select a party on the left</div>
              </div>
            </div>
          )}

          {loading && (
            <div style={{ height:'100%', display:'flex', alignItems:'center', justifyContent:'center', gap:10, color:'#9CA3AF', fontSize:13 }}>
              <RefreshCw size={16} style={{ animation:'spin 0.8s linear infinite' }}/> Loading statement…
            </div>
          )}

          {statement && (
            <table style={{ width:'100%', borderCollapse:'collapse', fontSize:12.5 }}>
              <thead>
                <tr style={{ background:'var(--section-bg)', position:'sticky', top:0, zIndex:2 }}>
                  <th style={th()}>Date</th>
                  <th style={th()}>Type</th>
                  <th style={th()}>Reference</th>
                  <th style={{ ...th(), width:'40%' }}>Particulars</th>
                  <th style={{ ...th(), textAlign:'right' }}>Debit (Dr)</th>
                  <th style={{ ...th(), textAlign:'right' }}>Credit (Cr)</th>
                  <th style={{ ...th(), textAlign:'right' }}>Balance</th>
                </tr>
              </thead>
              <tbody>
                {/* Opening balance row */}
                <tr style={{ background:'#EFF6FF', borderBottom:'1px solid #BFDBFE', borderTop:'1px solid #BFDBFE' }}>
                  <td style={td()}><span style={{ fontSize:11.5, color:'#64748B' }}>{formatDate(fromDate)}</span></td>
                  <td style={td()}><span style={{ fontSize:10.5, fontWeight:700, color:OPN, background:'#DBEAFE', padding:'2px 8px', borderRadius:4 }}>OPENING</span></td>
                  <td style={td()}/>
                  <td style={td()}><span style={{ fontSize:12.5, color:OPN, fontStyle:'italic', fontWeight:500 }}>Opening Balance as on {formatDate(fromDate)}</span></td>
                  <td style={{ ...td(), textAlign:'right', fontFamily:'monospace', fontWeight:700, color:DR, fontSize:13 }}>
                    {statement.opening_type==='DR' && statement.opening_balance>0 ? formatCurrency(statement.opening_balance) : ''}
                  </td>
                  <td style={{ ...td(), textAlign:'right', fontFamily:'monospace', fontWeight:700, color:CR, fontSize:13 }}>
                    {statement.opening_type==='CR' && statement.opening_balance>0 ? formatCurrency(statement.opening_balance) : ''}
                  </td>
                  <td style={{ ...td(), textAlign:'right', fontFamily:'monospace', fontWeight:800, fontSize:13, color:statement.opening_type==='CR'?CR:N, whiteSpace:'nowrap' }}>
                    {statement.opening_balance>0 ? `${formatCurrency(statement.opening_balance)} ${statement.opening_type}` : <span style={{color:'#CBD5E1',fontSize:12,fontWeight:400}}>Nil</span>}
                  </td>
                </tr>

                {/* Transaction rows */}
                {rows.map((row, i) => {
                  if (row._divider) return (
                    <tr key={row.key}>
                      <td colSpan={7} style={{ padding:'5px 16px', background:'linear-gradient(90deg, #F0F4FF, var(--section-bg))', borderBottom:'1px solid var(--card-border)', borderTop:'1px solid var(--card-border)' }}>
                        <span style={{ fontSize:10.5, fontWeight:700, color:M, textTransform:'uppercase', letterSpacing:'0.08em' }}>{row.label}</span>
                      </td>
                    </tr>
                  )

                  const isActive = focusedRow === txCounter
                  const rowNum = txCounter++
                  const isEven = rowNum % 2 === 0

                  return (
                    <tr key={`${row.id}-${i}`}
                      onClick={() => setFocusedRow(rowNum)}
                      style={{
                        borderBottom: '1px solid var(--card-border)',
                        background: isActive ? `${N}07` : isEven ? 'var(--card-bg)' : 'var(--section-bg)',
                        borderLeft: `3px solid ${isActive ? N : 'transparent'}`,
                        cursor: 'pointer',
                        transition: 'background 60ms',
                      }}
                      onMouseEnter={e => { if (!isActive) e.currentTarget.style.background = `${N}04` }}
                      onMouseLeave={e => { if (!isActive) e.currentTarget.style.background = isEven ? 'var(--card-bg)' : 'var(--section-bg)' }}>
                      <td style={td()}><span style={{ fontSize:12, color:'#64748B', whiteSpace:'nowrap' }}>{formatDate(row.date)}</span></td>
                      <td style={td()}><TxType type={row.type}/></td>
                      <td style={td()}><span style={{ fontSize:11.5, fontFamily:'monospace', color:M, whiteSpace:'nowrap' }}>{row.ref_number||'—'}</span></td>
                      <td style={td()}><span style={{ fontSize:12.5, color:'var(--text-primary)' }}>{row.particulars||row.narration||'—'}</span></td>
                      <td style={{ ...td(), textAlign:'right', fontFamily:'monospace', fontWeight: row.debit ? 700 : 400, color: row.debit ? DR : '#D1D5DB', fontSize:13, whiteSpace:'nowrap' }}>
                        {row.debit ? formatCurrency(row.debit) : '—'}
                      </td>
                      <td style={{ ...td(), textAlign:'right', fontFamily:'monospace', fontWeight: row.credit ? 700 : 400, color: row.credit ? CR : '#D1D5DB', fontSize:13, whiteSpace:'nowrap' }}>
                        {row.credit ? formatCurrency(row.credit) : '—'}
                      </td>
                      <td style={{ ...td(), textAlign:'right', fontFamily:'monospace', fontWeight:700, fontSize:13, color: row.balance_type==='CR'?CR:N, whiteSpace:'nowrap' }}>
                        {row.balance>0 ? `${formatCurrency(row.balance)} ${row.balance_type}` : <span style={{color:'#D1D5DB',fontWeight:400,fontSize:11}}>Nil</span>}
                      </td>
                    </tr>
                  )
                })}

                {(statement?.transactions||[]).length === 0 && (
                  <tr><td colSpan={7} style={{ padding:'40px', textAlign:'center', color:'#9CA3AF', fontSize:13 }}>No transactions in this period.</td></tr>
                )}

                {/* Closing row */}
                <tr style={{ background:N }}>
                  <td style={{ padding:'11px 16px', fontSize:11.5, color:'rgba(255,255,255,0.45)', whiteSpace:'nowrap' }}>{formatDate(toDate)}</td>
                  <td style={{ padding:'11px 16px' }}><span style={{ fontSize:10.5, fontWeight:700, color:'#fff', background:'rgba(255,255,255,0.15)', padding:'2px 8px', borderRadius:4 }}>CLOSING</span></td>
                  <td/>
                  <td style={{ padding:'11px 16px', fontSize:12, color:'rgba(255,255,255,0.4)', fontStyle:'italic' }}>Closing Balance as on {formatDate(toDate)}</td>
                  <td style={{ padding:'11px 16px', textAlign:'right', fontFamily:'monospace', fontSize:13.5, color:'#FCA5A5', fontWeight:700, whiteSpace:'nowrap' }}>{formatCurrency(statement.total_debit)}</td>
                  <td style={{ padding:'11px 16px', textAlign:'right', fontFamily:'monospace', fontSize:13.5, color:'#86EFAC', fontWeight:700, whiteSpace:'nowrap' }}>{formatCurrency(statement.total_credit)}</td>
                  <td style={{ padding:'11px 16px', textAlign:'right', fontFamily:'monospace', fontWeight:800, fontSize:16, color:'#fff', whiteSpace:'nowrap', letterSpacing:'-0.02em' }}>
                    {formatCurrency(statement.closing_balance)} {statement.closing_type}
                  </td>
                </tr>
              </tbody>
            </table>
          )}
        </div>
      </div>

      {periodOpen && (
        <PeriodModal fy={fy} from={fromDate} to={toDate}
          onApply={(f,t) => { setFromDate(f); setToDate(t); setPeriodOpen(false); loadStatement(selectedParty,f,t,selectedOrgId) }}
          onClose={() => setPeriodOpen(false)}/>
      )}

      <style>{`
        @keyframes spin { from { transform:rotate(0deg) } to { transform:rotate(360deg) } }
        tbody tr { transition: background 60ms; }
      `}</style>
    </div>
  )
}

/* ─── Style helpers ─── */
function th(extra={}) {
  return {
    padding: '9px 16px',
    textAlign: 'left',
    fontSize: 10.5,
    fontWeight: 700,
    color: '#9CA3AF',
    textTransform: 'uppercase',
    letterSpacing: '0.08em',
    borderBottom: '2px solid var(--card-border)',
    whiteSpace: 'nowrap',
    ...extra,
  }
}
function td(extra={}) {
  return { padding: '8px 16px', verticalAlign: 'middle', ...extra }
}
