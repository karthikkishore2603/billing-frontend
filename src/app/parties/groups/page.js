'use client'

import { useState, useEffect, useRef } from 'react'
import { useCompany } from '@/context/CompanyContext'
import { api } from '@/lib/api-client'
import { formatCurrency } from '@/lib/format'
import {
  Plus, Search, Lock, X, Trash2,
  Layers, TrendingUp, TrendingDown, DollarSign, BarChart3,
  AlertCircle, CheckCircle2, ChevronRight, Info
} from 'lucide-react'

const N = '#111844'
const M = '#4B5694'

const TYPE = {
  Assets:      { color:'#16A34A', bg:'#F0FFF4', border:'#BBF7D0', soft:'#DCFCE7', icon:TrendingUp,   nature:'Debit',  report:'Balance Sheet — Assets' },
  Liabilities: { color:'#C0392B', bg:'#FFF5F5', border:'#FECACA', soft:'#FEE2E2', icon:TrendingDown, nature:'Credit', report:'Balance Sheet — Liabilities' },
  Income:      { color:'#1D4ED8', bg:'#EFF6FF', border:'#BFDBFE', soft:'#DBEAFE', icon:DollarSign,   nature:'Credit', report:'P&L — Income' },
  Expenses:    { color:'#D97706', bg:'#FFFBEB', border:'#FDE68A', soft:'#FEF3C7', icon:BarChart3,    nature:'Debit',  report:'P&L — Expenses' },
}

const inp = (extra={}) => ({
  width:'100%', height:34, padding:'0 11px',
  border:'1.5px solid var(--card-border)', borderRadius:7,
  fontSize:13, outline:'none', boxSizing:'border-box',
  background:'var(--card-bg)', color:'var(--text-primary)',
  transition:'border-color 120ms', fontFamily:'inherit',
  ...extra,
})

/* ══════════════════════════════════════════════════════════
   Drawer — Create / Alter Account Group
══════════════════════════════════════════════════════════ */
function GroupDrawer({ open, group, companyId, onClose, onSave }) {
  const isEdit = !!group
  const [name,   setName]   = useState('')
  const [type,   setType]   = useState('Assets')
  const [saving, setSaving] = useState(false)
  const [error,  setError]  = useState(null)
  const nameRef = useRef(null)

  useEffect(() => {
    if (open) { setName(group?.name||''); setType(group?.type||'Assets'); setError(null); setTimeout(()=>nameRef.current?.focus(),100) }
  }, [open, group])

  useEffect(() => {
    const h = e => {
      if (!open) return
      if ((e.ctrlKey||e.metaKey)&&e.key==='Enter') { e.preventDefault(); save() }
      if (e.key==='Escape') onClose()
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [open, name, type])

  const save = async () => {
    if (!name.trim()) { setError('Group name is required'); return }
    setSaving(true); setError(null)
    try {
      if (isEdit) await api.updateAccountGroup(group.id, { company_id:companyId, name:name.trim(), type })
      else await api.createAccountGroup({ company_id:companyId, name:name.trim(), type })
      onSave()
    } catch(e) { setError(e.message) }
    finally { setSaving(false) }
  }

  const del = async () => {
    if (!confirm(`Delete group "${group?.name}"? This cannot be undone.`)) return
    setSaving(true)
    try { await api.deleteAccountGroup(group.id); onSave() }
    catch(e) { setError(e.message); setSaving(false) }
  }

  if (!open) return null
  const cfg = TYPE[type] || {}
  const Icon = cfg.icon || Layers

  return (
    <div style={{ position:'fixed', inset:0, zIndex:9999, display:'flex', animation:'fadeIn 120ms ease' }}>
      <div style={{ flex:1, background:'rgba(0,0,0,0.4)', cursor:'pointer' }} onClick={onClose}/>
      <div style={{ width:440, background:'var(--card-bg)', boxShadow:'-8px 0 48px rgba(0,0,0,0.2)', display:'flex', flexDirection:'column', animation:'slideIn 180ms ease' }}>
        {/* Drawer head */}
        <div style={{ height:54, padding:'0 20px', borderBottom:'1px solid var(--card-border)', display:'flex', alignItems:'center', justifyContent:'space-between', background:'var(--section-bg)', flexShrink:0 }}>
          <div style={{ display:'flex', alignItems:'center', gap:10 }}>
            <div style={{ width:30, height:30, borderRadius:8, background:N, display:'flex', alignItems:'center', justifyContent:'center' }}>
              <Layers size={14} color="#fff"/>
            </div>
            <div>
              <div style={{ fontSize:14, fontWeight:700, color:N }}>{isEdit?'Alter Group':'Create Group'}</div>
              <div style={{ fontSize:11, color:'#9CA3AF' }}>Account Group</div>
            </div>
          </div>
          <button onClick={onClose} style={{ background:'none', border:'none', cursor:'pointer', color:'#9CA3AF', padding:4, borderRadius:5 }}><X size={15}/></button>
        </div>

        {/* Body */}
        <div style={{ flex:1, padding:20, overflowY:'auto', display:'flex', flexDirection:'column', gap:18 }}>
          {error && (
            <div style={{ display:'flex', alignItems:'center', gap:8, padding:'10px 13px', background:'#FFF5F5', border:'1.5px solid #FECACA', borderRadius:7, color:'#C0392B', fontSize:12.5 }}>
              <AlertCircle size={13}/> {error}
            </div>
          )}

          {/* Group name */}
          <div>
            <label style={{ fontSize:11, fontWeight:700, color:'#6B7280', textTransform:'uppercase', letterSpacing:'0.07em', display:'block', marginBottom:7 }}>Group Name *</label>
            <input
              ref={nameRef}
              value={name}
              onChange={e => setName(e.target.value)}
              onKeyDown={e => e.key==='Enter' && document.getElementById('grp-type')?.focus()}
              placeholder="e.g. Sundry Debtors, Trade Creditors"
              disabled={isEdit&&group?.is_default}
              style={inp({ opacity:isEdit&&group?.is_default?0.55:1 })}
              onFocus={e => e.target.style.borderColor=N}
              onBlur={e => e.target.style.borderColor='var(--card-border)'}
            />
            {isEdit&&group?.is_default && (
              <div style={{ marginTop:5, fontSize:11, color:'#9CA3AF', display:'flex', alignItems:'center', gap:4 }}>
                <Lock size={10}/> System group — name is locked
              </div>
            )}
          </div>

          {/* Type selector — visual cards */}
          <div>
            <label style={{ fontSize:11, fontWeight:700, color:'#6B7280', textTransform:'uppercase', letterSpacing:'0.07em', display:'block', marginBottom:9 }}>Account Type *</label>
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:9 }}>
              {Object.entries(TYPE).map(([t, cfg]) => {
                const Ico = cfg.icon
                const active = type === t
                return (
                  <button key={t} onClick={() => setType(t)}
                    style={{
                      padding:'13px 15px', borderRadius:9, textAlign:'left', cursor:'pointer',
                      border: `2px solid ${active ? cfg.color : 'var(--card-border)'}`,
                      background: active ? cfg.bg : 'var(--card-bg)',
                      transition: 'all 120ms', outline:'none',
                      boxShadow: active ? `0 2px 12px ${cfg.color}25` : 'none',
                    }}>
                    <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:5 }}>
                      <div style={{ display:'flex', alignItems:'center', gap:7 }}>
                        <div style={{ width:26, height:26, borderRadius:6, background:cfg.soft, display:'flex', alignItems:'center', justifyContent:'center' }}>
                          <Ico size={13} style={{ color:cfg.color }}/>
                        </div>
                        <span style={{ fontSize:13.5, fontWeight:700, color:active?cfg.color:N }}>{t}</span>
                      </div>
                      {active && <CheckCircle2 size={14} style={{ color:cfg.color }}/>}
                    </div>
                    <div style={{ fontSize:11, color:active?cfg.color:'#9CA3AF', fontWeight:500 }}>{cfg.report}</div>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Nature pill */}
          {type && (
            <div style={{ padding:'11px 14px', background:cfg.soft||'var(--section-bg)', borderRadius:8, border:`1px solid ${cfg.border||'var(--card-border)'}`, display:'flex', alignItems:'center', gap:10 }}>
              <Icon size={15} style={{ color:cfg.color, flexShrink:0 }}/>
              <div>
                <div style={{ fontSize:12.5, fontWeight:700, color:cfg.color }}>{cfg.nature} Balance Nature</div>
                <div style={{ fontSize:11.5, color:'#6B7280', marginTop:1 }}>{cfg.report}</div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div style={{ height:54, padding:'0 20px', borderTop:'1px solid var(--card-border)', display:'flex', alignItems:'center', gap:9, flexShrink:0 }}>
          {isEdit&&!group?.is_default&&group?._count?.ledgers===0 && (
            <button onClick={del} disabled={saving}
              style={{ padding:'7px 14px', border:'1.5px solid #FECACA', background:'#FFF5F5', color:'#C0392B', borderRadius:7, cursor:'pointer', fontSize:12.5, display:'flex', alignItems:'center', gap:6, fontWeight:600 }}>
              <Trash2 size={12}/> Delete
            </button>
          )}
          <div style={{ display:'flex', gap:8, marginLeft:'auto' }}>
            <button onClick={onClose} style={{ padding:'8px 16px', border:'1.5px solid var(--card-border)', background:'transparent', color:'var(--text-secondary)', borderRadius:7, cursor:'pointer', fontSize:12.5, fontWeight:500 }}>
              Cancel
            </button>
            <button onClick={save} disabled={saving}
              style={{ padding:'8px 22px', background: saving ? '#6B7280' : N, color:'#fff', border:'none', borderRadius:7, cursor: saving?'not-allowed':'pointer', fontWeight:700, fontSize:13, display:'flex', alignItems:'center', gap:8, transition:'background 120ms' }}>
              {saving ? 'Saving…' : 'Accept'}
              {!saving && <kbd style={{ fontSize:9.5, background:'rgba(255,255,255,0.18)', padding:'1px 5px', borderRadius:3 }}>Ctrl+↵</kbd>}
            </button>
          </div>
        </div>
      </div>
      <style>{`
        @keyframes fadeIn { from { opacity:0 } to { opacity:1 } }
        @keyframes slideIn { from { transform:translateX(20px); opacity:0 } to { transform:translateX(0); opacity:1 } }
      `}</style>
    </div>
  )
}

/* ══════════════════════════════════════════════════════════
   Main Page
══════════════════════════════════════════════════════════ */
export default function AccountGroupsPage() {
  const { activeCompanyId } = useCompany()
  const [groups,       setGroups]       = useState([])
  const [loading,      setLoading]      = useState(true)
  const [search,       setSearch]       = useState('')
  const [typeFilter,   setTypeFilter]   = useState('All')
  const [selectedGroup, setSelectedGroup] = useState(null)
  const [groupDetail,  setGroupDetail]  = useState(null)
  const [detailLoading,setDetailLoading]= useState(false)
  const [activeTab,    setActiveTab]    = useState('info')
  const [focusedIdx,   setFocusedIdx]   = useState(0)
  const [drawerOpen,   setDrawerOpen]   = useState(false)
  const [drawerGroup,  setDrawerGroup]  = useState(null)
  const searchRef = useRef(null)

  const fetchGroups = async () => {
    if (!activeCompanyId) return
    setLoading(true)
    try { const d = await api.getAccountGroups({ company_id:activeCompanyId }); setGroups(d||[]) }
    catch { setGroups([]) }
    finally { setLoading(false) }
  }
  useEffect(() => { fetchGroups() }, [activeCompanyId])

  const openDetail = async (g) => {
    setSelectedGroup(g); setActiveTab('info'); setDetailLoading(true)
    try { const d = await api.getAccountGroup(g.id); setGroupDetail(d) }
    catch {}
    finally { setDetailLoading(false) }
  }

  useEffect(() => {
    const h = e => {
      const inp = ['input','textarea','select'].includes(e.target.tagName.toLowerCase())
      if (e.key==='Escape'&&selectedGroup) { setSelectedGroup(null); return }
      if (e.key==='/'&&!inp) { e.preventDefault(); searchRef.current?.focus() }
      if (e.key==='+'&&!inp) { setDrawerGroup(null); setDrawerOpen(true) }
      if ((e.key==='e'||e.key==='E')&&!inp&&selectedGroup&&!drawerOpen) { setDrawerGroup(groupDetail); setDrawerOpen(true) }
      if (e.key==='ArrowDown'&&!inp) { e.preventDefault(); setFocusedIdx(i=>Math.min(i+1,filtered.length-1)) }
      if (e.key==='ArrowUp'&&!inp) { e.preventDefault(); setFocusedIdx(i=>Math.max(i-1,0)) }
      if (e.key==='Enter'&&!inp&&!selectedGroup&&filtered[focusedIdx]) openDetail(filtered[focusedIdx])
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [selectedGroup, groupDetail, focusedIdx, groups, drawerOpen])

  const filtered = groups.filter(g => {
    const ms = g.name.toLowerCase().includes(search.toLowerCase())
    const mt = typeFilter==='All' || g.type===typeFilter
    return ms && mt
  })

  const summary = Object.keys(TYPE).reduce((a,t) => ({ ...a, [t]: groups.filter(g=>g.type===t).length }), {})

  /* ── LAYOUT ── */
  return (
    <div style={{ display:'flex', height:'100%', overflow:'hidden' }}>

      {/* ════ LEFT: group list ════ */}
      <div style={{ width:280, borderRight:'1px solid var(--card-border)', display:'flex', flexDirection:'column', flexShrink:0, background:'var(--section-bg)' }}>

        {/* Header */}
        <div style={{ padding:'13px 14px 10px', borderBottom:'1px solid var(--card-border)', background:'var(--card-bg)' }}>
          <div style={{ display:'flex', alignItems:'center', gap:9, marginBottom:10 }}>
            <div style={{ width:28, height:28, borderRadius:7, background:N, display:'flex', alignItems:'center', justifyContent:'center' }}>
              <Layers size={13} color="#fff"/>
            </div>
            <div>
              <div style={{ fontSize:13, fontWeight:700, color:N }}>Account Groups</div>
              <div style={{ fontSize:10.5, color:'#9CA3AF' }}>{groups.length} groups total</div>
            </div>
            <button onClick={() => { setDrawerGroup(null); setDrawerOpen(true) }}
              style={{ marginLeft:'auto', height:28, padding:'0 10px', background:N, color:'#fff', border:'none', borderRadius:6, cursor:'pointer', fontWeight:700, fontSize:12, display:'flex', alignItems:'center', gap:5 }}>
              <Plus size={12}/> New
            </button>
          </div>
          {/* Search */}
          <div style={{ position:'relative' }}>
            <Search size={12} style={{ position:'absolute', left:9, top:'50%', transform:'translateY(-50%)', color:'#9CA3AF', pointerEvents:'none' }}/>
            <input ref={searchRef} value={search} onChange={e => setSearch(e.target.value)} placeholder="Search groups... (/)"
              style={{ width:'100%', height:31, paddingLeft:28, paddingRight:8, border:'1.5px solid var(--card-border)', borderRadius:6, fontSize:12.5, outline:'none', boxSizing:'border-box', background:'var(--card-bg)', color:'var(--text-primary)' }}
              onFocus={e => e.target.style.borderColor=N}
              onBlur={e => e.target.style.borderColor='var(--card-border)'}/>
          </div>
        </div>

        {/* Type tabs */}
        <div style={{ display:'flex', borderBottom:'2px solid var(--card-border)', background:'var(--card-bg)', flexShrink:0 }}>
          {['All', ...Object.keys(TYPE)].map(t => {
            const cfg = TYPE[t]
            const active = typeFilter === t
            const label = t==='All' ? 'All' : t==='Liabilities' ? 'Liab.' : t
            return (
              <button key={t} onClick={() => setTypeFilter(t)}
                style={{ flex:1, padding:'7px 4px', border:'none', background:'transparent', cursor:'pointer', fontSize:11, fontWeight:active?700:500, color: active ? (cfg?.color||N) : '#9CA3AF', borderBottom:`2px solid ${active?(cfg?.color||N):'transparent'}`, marginBottom:-2, transition:'all 100ms', letterSpacing:'-0.01em' }}>
                {label}
                <div style={{ fontSize:10, opacity:active?1:0.6 }}>{t!=='All'&&(summary[t]||0)}</div>
              </button>
            )
          })}
        </div>

        {/* Groups list */}
        <div style={{ flex:1, overflowY:'auto' }}>
          {loading && <div style={{ padding:'32px 16px', textAlign:'center', color:'#9CA3AF', fontSize:13 }}>Loading…</div>}
          {!loading && filtered.length===0 && (
            <div style={{ padding:'32px 16px', textAlign:'center', color:'#9CA3AF', fontSize:13 }}>No groups found.</div>
          )}
          {filtered.map((g, idx) => {
            const cfg = TYPE[g.type] || {}
            const Icon = cfg.icon || Layers
            const isSelected = selectedGroup?.id === g.id
            return (
              <div key={g.id}
                onClick={() => { setFocusedIdx(idx); openDetail(g) }}
                style={{ padding:'10px 14px', cursor:'pointer', borderBottom:'1px solid var(--card-border)', display:'flex', alignItems:'center', gap:10, background: isSelected ? `${N}09` : 'transparent', borderLeft:`3px solid ${isSelected?N:'transparent'}`, transition:'all 80ms' }}
                onMouseEnter={e => { if (!isSelected) e.currentTarget.style.background='var(--card-bg)' }}
                onMouseLeave={e => { if (!isSelected) e.currentTarget.style.background='transparent' }}>
                <div style={{ width:30, height:30, borderRadius:7, background:cfg.soft||'#F3F4F6', border:`1.5px solid ${cfg.border||'var(--card-border)'}`, display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
                  <Icon size={13} style={{ color:cfg.color||'#6B7280' }}/>
                </div>
                <div style={{ flex:1, overflow:'hidden' }}>
                  <div style={{ fontSize:13, fontWeight:600, color:isSelected?N:'var(--text-primary)', whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis', display:'flex', alignItems:'center', gap:5 }}>
                    {g.name}
                    {g.is_default && <Lock size={10} style={{ color:'#D1D5DB', flexShrink:0 }}/>}
                  </div>
                  <div style={{ fontSize:11, color:cfg.color||'#9CA3AF', fontWeight:500, marginTop:1 }}>
                    {g.type} · {g._count?.ledgers||0} ledger{g._count?.ledgers!==1?'s':''}
                  </div>
                </div>
                {isSelected && <ChevronRight size={13} style={{ color:N, flexShrink:0 }}/>}
              </div>
            )
          })}
        </div>

        {/* Hint bar */}
        <div style={{ padding:'7px 14px', borderTop:'1px solid var(--card-border)', display:'flex', gap:10, background:'var(--card-bg)' }}>
          {[['↑↓','Nav'],['↵','Open'],['+','New'],['E','Edit']].map(([k,l]) => (
            <span key={k} style={{ display:'flex', alignItems:'center', gap:3, fontSize:10.5, color:'#9CA3AF' }}>
              <kbd style={{ padding:'1px 5px', background:'var(--section-bg)', border:'1px solid var(--card-border)', borderRadius:3, fontFamily:'monospace', fontSize:9.5 }}>{k}</kbd>{l}
            </span>
          ))}
        </div>
      </div>

      {/* ════ RIGHT: detail ════ */}
      <div style={{ flex:1, display:'flex', flexDirection:'column', overflow:'hidden', minWidth:0 }}>

        {/* Empty state — show summary tiles */}
        {!selectedGroup ? (
          <div style={{ flex:1, display:'flex', flexDirection:'column', overflow:'auto' }}>
            {/* Summary header */}
            <div style={{ padding:'18px 24px 14px', borderBottom:'1px solid var(--card-border)', background:'var(--card-bg)' }}>
              <div style={{ fontSize:16, fontWeight:800, color:N, marginBottom:2 }}>Account Group Summary</div>
              <div style={{ fontSize:12, color:'#9CA3AF' }}>Classify ledger accounts for financial reports · Select a group from the left to view details</div>
            </div>

            {/* 4 type tiles */}
            <div style={{ padding:24, display:'grid', gridTemplateColumns:'repeat(2,1fr)', gap:16 }}>
              {Object.entries(TYPE).map(([type, cfg]) => {
                const Icon = cfg.icon
                const count = summary[type] || 0
                const total = groups.filter(g=>g.type===type).reduce((sum,g)=>sum+(g._count?.ledgers||0),0)
                return (
                  <div key={type}
                    onClick={() => setTypeFilter(type)}
                    style={{ padding:'22px 24px', borderRadius:12, border:`2px solid ${cfg.border}`, background:cfg.bg, cursor:'pointer', transition:'all 150ms' }}
                    onMouseEnter={e => { e.currentTarget.style.boxShadow=`0 4px 20px ${cfg.color}20`; e.currentTarget.style.transform='translateY(-1px)' }}
                    onMouseLeave={e => { e.currentTarget.style.boxShadow='none'; e.currentTarget.style.transform='none' }}>
                    <div style={{ display:'flex', alignItems:'flex-start', justifyContent:'space-between', marginBottom:16 }}>
                      <div style={{ width:40, height:40, borderRadius:10, background:cfg.soft, display:'flex', alignItems:'center', justifyContent:'center', border:`1.5px solid ${cfg.border}` }}>
                        <Icon size={18} style={{ color:cfg.color }}/>
                      </div>
                      <span style={{ fontSize:11, fontWeight:700, color:cfg.color, background:cfg.soft, padding:'3px 10px', borderRadius:20, border:`1px solid ${cfg.border}` }}>
                        {cfg.nature} Balance
                      </span>
                    </div>
                    <div style={{ fontSize:15, fontWeight:800, color:cfg.color, marginBottom:4 }}>{type}</div>
                    <div style={{ fontSize:11.5, color:'#6B7280', marginBottom:16 }}>{cfg.report}</div>
                    <div style={{ display:'flex', gap:20 }}>
                      <div>
                        <div style={{ fontSize:28, fontWeight:900, color:cfg.color, lineHeight:1 }}>{count}</div>
                        <div style={{ fontSize:11, color:cfg.color, opacity:0.7, marginTop:2 }}>Group{count!==1?'s':''}</div>
                      </div>
                      <div>
                        <div style={{ fontSize:28, fontWeight:900, color:cfg.color, lineHeight:1 }}>{total}</div>
                        <div style={{ fontSize:11, color:cfg.color, opacity:0.7, marginTop:2 }}>Ledger{total!==1?'s':''}</div>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        ) : (
          <>
            {/* ── Detail header ── */}
            {(() => {
              const cfg = TYPE[selectedGroup.type] || {}
              const Icon = cfg.icon || Layers
              return (
                <div style={{ padding:'14px 20px', borderBottom:'1px solid var(--card-border)', background:'var(--card-bg)', display:'flex', alignItems:'center', justifyContent:'space-between', flexShrink:0 }}>
                  <div style={{ display:'flex', alignItems:'center', gap:12 }}>
                    <div style={{ width:38, height:38, borderRadius:9, background:cfg.soft, border:`2px solid ${cfg.border}`, display:'flex', alignItems:'center', justifyContent:'center' }}>
                      <Icon size={17} style={{ color:cfg.color }}/>
                    </div>
                    <div>
                      <div style={{ display:'flex', alignItems:'center', gap:8 }}>
                        <span style={{ fontSize:16, fontWeight:800, color:N }}>{selectedGroup.name}</span>
                        {selectedGroup.is_default && (
                          <span style={{ fontSize:10.5, background:'#F3F4F6', color:'#6B7280', padding:'2px 8px', borderRadius:4, fontWeight:700, display:'flex', alignItems:'center', gap:3 }}>
                            <Lock size={9}/> System
                          </span>
                        )}
                        <span style={{ fontSize:11.5, fontWeight:700, color:cfg.color, background:cfg.soft, padding:'3px 10px', borderRadius:20, border:`1px solid ${cfg.border}` }}>
                          {selectedGroup.type}
                        </span>
                      </div>
                      <div style={{ fontSize:11.5, color:'#9CA3AF', marginTop:2 }}>
                        {cfg.report} · {groupDetail?._count?.ledgers||0} ledgers
                      </div>
                    </div>
                  </div>
                  <div style={{ display:'flex', gap:8 }}>
                    {!selectedGroup.is_default && (
                      <button onClick={() => { setDrawerGroup(groupDetail); setDrawerOpen(true) }}
                        style={{ padding:'7px 14px', border:'1.5px solid var(--card-border)', background:'var(--card-bg)', borderRadius:7, cursor:'pointer', fontSize:12.5, fontWeight:600, display:'flex', alignItems:'center', gap:6, color:'var(--text-primary)' }}
                        onMouseEnter={e => { e.currentTarget.style.borderColor=N; e.currentTarget.style.color=N }}
                        onMouseLeave={e => { e.currentTarget.style.borderColor='var(--card-border)'; e.currentTarget.style.color='' }}>
                        Alter <kbd style={{ fontSize:9.5, background:'var(--section-bg)', border:'1px solid var(--card-border)', padding:'1px 5px', borderRadius:3 }}>E</kbd>
                      </button>
                    )}
                    <button onClick={() => setSelectedGroup(null)}
                      style={{ padding:'7px 10px', border:'1.5px solid var(--card-border)', background:'transparent', borderRadius:7, cursor:'pointer', color:'#9CA3AF' }}>
                      <X size={14}/>
                    </button>
                  </div>
                </div>
              )
            })()}

            {/* ── Tabs ── */}
            <div style={{ display:'flex', borderBottom:'1px solid var(--card-border)', background:'var(--card-bg)', flexShrink:0, paddingLeft:20 }}>
              {[{id:'info',label:'Group Info'}, {id:'ledgers',label:`Ledgers (${groupDetail?._count?.ledgers||0})`}].map((t,i) => (
                <button key={t.id} onClick={() => setActiveTab(t.id)}
                  style={{ padding:'10px 18px', border:'none', background:'transparent', cursor:'pointer', fontSize:13, fontWeight:activeTab===t.id?700:500, color:activeTab===t.id?N:'#9CA3AF', borderBottom:`2.5px solid ${activeTab===t.id?N:'transparent'}`, marginBottom:-1, transition:'all 120ms', display:'flex', alignItems:'center', gap:7 }}>
                  <kbd style={{ background:activeTab===t.id?N:'transparent', color:activeTab===t.id?'#fff':'#9CA3AF', padding:'0 5px', borderRadius:3, fontSize:9.5, fontFamily:'monospace', transition:'all 120ms', border:activeTab===t.id?'none':'1px solid var(--card-border)' }}>{i+1}</kbd>
                  {t.label}
                </button>
              ))}
            </div>

            {/* ── Tab content ── */}
            <div style={{ flex:1, overflowY:'auto', padding:20, background:'var(--section-bg)' }}>
              {detailLoading ? (
                <div style={{ padding:40, textAlign:'center', color:'#9CA3AF', fontSize:13 }}>Loading…</div>
              ) : activeTab==='info' ? (
                <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:16 }}>
                  {/* Details */}
                  <div style={{ background:'var(--card-bg)', border:'1px solid var(--card-border)', borderRadius:10, overflow:'hidden' }}>
                    <div style={{ padding:'10px 16px', borderBottom:'1px solid var(--card-border)', background:'var(--section-bg)', fontSize:10.5, fontWeight:700, color:'#9CA3AF', textTransform:'uppercase', letterSpacing:'0.07em' }}>
                      Group Details
                    </div>
                    {[
                      { label:'Group Name',     val: groupDetail?.name },
                      { label:'Type',           val: <span style={{ fontSize:11.5, fontWeight:700, color:TYPE[groupDetail?.type]?.color, background:TYPE[groupDetail?.type]?.soft, padding:'2px 9px', borderRadius:4 }}>{groupDetail?.type}</span> },
                      { label:'Balance Nature', val: TYPE[groupDetail?.type]?.nature + ' Balance' },
                      { label:'System Group',   val: groupDetail?.is_default ? 'Yes — System Defined' : 'No — User Created' },
                      { label:'Parent',         val: groupDetail?.parent?.name || 'Primary' },
                    ].map(row => (
                      <div key={row.label} style={{ display:'flex', justifyContent:'space-between', alignItems:'center', padding:'10px 16px', borderBottom:'1px solid var(--card-border)' }}>
                        <span style={{ fontSize:12.5, color:'#6B7280' }}>{row.label}</span>
                        <span style={{ fontSize:12.5, fontWeight:600, color:'var(--text-primary)' }}>{row.val}</span>
                      </div>
                    ))}
                  </div>

                  {/* Stats + Report placement */}
                  <div style={{ display:'flex', flexDirection:'column', gap:14 }}>
                    {(() => {
                      const cfg = TYPE[selectedGroup?.type] || {}
                      const Icon = cfg.icon || Layers
                      return (
                        <div style={{ padding:'16px 18px', background:cfg.bg||'var(--card-bg)', border:`1.5px solid ${cfg.border||'var(--card-border)'}`, borderRadius:10 }}>
                          <div style={{ fontSize:10.5, fontWeight:700, color:cfg.color||'#9CA3AF', textTransform:'uppercase', letterSpacing:'0.07em', marginBottom:10, display:'flex', alignItems:'center', gap:5 }}>
                            <Icon size={11}/> Report Placement
                          </div>
                          <div style={{ fontSize:14, fontWeight:800, color:cfg.color||N, marginBottom:6 }}>{cfg.report}</div>
                          <div style={{ fontSize:12.5, color:'#6B7280', lineHeight:1.6 }}>
                            {groupDetail?.type==='Assets'      && 'Shown in Balance Sheet under Assets. Normally carries a Debit balance.'}
                            {groupDetail?.type==='Liabilities' && 'Shown in Balance Sheet under Liabilities. Normally carries a Credit balance.'}
                            {groupDetail?.type==='Income'      && 'Shown in Profit & Loss under Income. Normally carries a Credit balance.'}
                            {groupDetail?.type==='Expenses'    && 'Shown in Profit & Loss under Expenses. Normally carries a Debit balance.'}
                          </div>
                        </div>
                      )
                    })()}

                    <div style={{ padding:'18px 20px', background:'var(--card-bg)', border:'1px solid var(--card-border)', borderRadius:10, textAlign:'center' }}>
                      <div style={{ fontSize:10.5, fontWeight:700, color:'#9CA3AF', textTransform:'uppercase', letterSpacing:'0.07em', marginBottom:8 }}>Active Ledgers</div>
                      <div style={{ fontSize:48, fontWeight:900, color:N, lineHeight:1, letterSpacing:'-0.03em' }}>{groupDetail?._count?.ledgers||0}</div>
                      <div style={{ fontSize:12, color:'#9CA3AF', marginTop:6 }}>ledger accounts in this group</div>
                    </div>
                  </div>
                </div>
              ) : (
                /* Ledgers table */
                <div style={{ background:'var(--card-bg)', border:'1px solid var(--card-border)', borderRadius:10, overflow:'hidden' }}>
                  <table style={{ width:'100%', borderCollapse:'collapse', fontSize:12.5 }}>
                    <thead>
                      <tr style={{ background:'var(--section-bg)' }}>
                        {['Ledger Name','Current Balance','Dr/Cr','Type'].map((c,i) => (
                          <th key={c} style={{ padding:'9px 14px', textAlign:i>0?'right':'left', fontSize:10.5, fontWeight:700, color:'#9CA3AF', textTransform:'uppercase', letterSpacing:'0.07em', borderBottom:'2px solid var(--card-border)' }}>{c}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {(groupDetail?.ledgers||[]).length===0 ? (
                        <tr><td colSpan={4} style={{ padding:'40px', textAlign:'center', color:'#9CA3AF', fontSize:13 }}>No ledgers in this group yet.</td></tr>
                      ) : (groupDetail?.ledgers||[]).map((l,i) => (
                        <tr key={l.id} style={{ borderBottom:'1px solid var(--card-border)', background:i%2===0?'var(--card-bg)':'var(--section-bg)' }}
                          onMouseEnter={e => e.currentTarget.style.background=`${N}06`}
                          onMouseLeave={e => e.currentTarget.style.background=i%2===0?'var(--card-bg)':'var(--section-bg)'}>
                          <td style={{ padding:'9px 14px', fontWeight:600, color:'var(--text-primary)', display:'flex', alignItems:'center', gap:7 }}>
                            <div style={{ width:7, height:7, borderRadius:'50%', background:l.balance_type==='CR'?'#16A34A':N, flexShrink:0 }}/>
                            {l.name}
                          </td>
                          <td style={{ padding:'9px 14px', textAlign:'right', fontFamily:'monospace', fontWeight:700, fontSize:13, color:l.balance_type==='CR'?'#16A34A':N }}>{formatCurrency(l.current_balance)}</td>
                          <td style={{ padding:'9px 14px', textAlign:'right', fontWeight:700, color:l.balance_type==='CR'?'#16A34A':'#C0392B', fontSize:12 }}>{l.balance_type}</td>
                          <td style={{ padding:'9px 14px', textAlign:'right', fontSize:11.5, color:'#9CA3AF' }}>{l.type}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )}
      </div>

      <GroupDrawer open={drawerOpen} group={drawerGroup} companyId={activeCompanyId}
        onClose={() => setDrawerOpen(false)}
        onSave={() => { setDrawerOpen(false); fetchGroups(); if(selectedGroup) openDetail(selectedGroup) }}/>
    </div>
  )
}
