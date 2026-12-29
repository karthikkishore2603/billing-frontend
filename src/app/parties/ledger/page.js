'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { useCompany } from '@/context/CompanyContext'
import { api } from '@/lib/api-client'
import { formatCurrency, formatDate } from '@/lib/format'
import {
  Plus, Search, Lock, X, Trash2, Info,
  Download, Printer, Calendar,
  AlertCircle, TrendingUp, TrendingDown, DollarSign, Banknote,
  Users, ShoppingCart, BarChart3, RefreshCw, CheckCircle2, ChevronRight
} from 'lucide-react'

const N = '#111844'
const M = '#4B5694'
const DR = '#C0392B'
const CR = '#16A34A'

const TYPE = {
  CASH:     { color:'#16A34A', soft:'#DCFCE7', border:'#BBF7D0', label:'Cash',     icon:Banknote     },
  BANK:     { color:'#1D4ED8', soft:'#DBEAFE', border:'#BFDBFE', label:'Bank',     icon:DollarSign   },
  DEBTOR:   { color:'#7C3AED', soft:'#EDE9FE', border:'#DDD6FE', label:'Debtor',   icon:Users        },
  CREDITOR: { color:'#9333EA', soft:'#F5F3FF', border:'#E9D5FF', label:'Creditor', icon:ShoppingCart },
  INCOME:   { color:'#0891B2', soft:'#CFFAFE', border:'#A5F3FC', label:'Income',   icon:TrendingDown },
  EXPENSE:  { color:'#D97706', soft:'#FEF3C7', border:'#FDE68A', label:'Expense',  icon:BarChart3    },
}

const GROUPS = [
  { key:'Cash & Bank',        types:['CASH','BANK']                         },
  { key:'Party (Debtors)',    types:['DEBTOR']                               },
  { key:'Party (Creditors)',  types:['CREDITOR']                             },
  { key:'Income',             types:['INCOME']                               },
  { key:'Expenses',           types:['EXPENSE']                              },
  { key:'Other',              types:[]   /* catch-all */                     },
]

const inp = (extra={}) => ({
  width:'100%', height:34, padding:'0 11px',
  border:'1.5px solid var(--card-border)', borderRadius:7,
  fontSize:13, outline:'none', boxSizing:'border-box',
  background:'var(--card-bg)', color:'var(--text-primary)',
  transition:'border-color 120ms', fontFamily:'inherit',
  ...extra,
})

/* ══════════════════════════════════════
   Type badge
══════════════════════════════════════ */
function TypeBadge({ type }) {
  const t = TYPE[type]
  if (!t) return <span style={{ fontSize:11, color:'#9CA3AF' }}>{type}</span>
  return (
    <span style={{ display:'inline-flex', alignItems:'center', gap:4, padding:'2px 8px', borderRadius:4, fontSize:10.5, fontWeight:700, color:t.color, background:t.soft, border:`1px solid ${t.border}`, whiteSpace:'nowrap' }}>
      {t.label}
    </span>
  )
}

/* ══════════════════════════════════════
   Period Modal
══════════════════════════════════════ */
function PeriodModal({ fy, from, to, onApply, onClose }) {
  const [f,setF]=useState(from); const [t,setT]=useState(to)
  const fyS=fy?.from_date?new Date(fy.from_date).toISOString().slice(0,10):''
  const fyE=fy?.to_date?new Date(fy.to_date).toISOString().slice(0,10):''
  const now=new Date()
  const mS=new Date(now.getFullYear(),now.getMonth(),1).toISOString().slice(0,10)
  const mE=new Date(now.getFullYear(),now.getMonth()+1,0).toISOString().slice(0,10)
  return (
    <div style={{position:'fixed',inset:0,zIndex:9999,background:'rgba(0,0,0,0.45)',display:'flex',alignItems:'center',justifyContent:'center'}} onClick={e=>e.target===e.currentTarget&&onClose()}>
      <div style={{width:350,background:'#fff',borderRadius:12,boxShadow:'0 24px 80px rgba(0,0,0,0.25)',overflow:'hidden'}}>
        <div style={{padding:'13px 17px',borderBottom:'1px solid #E8EAED',display:'flex',justifyContent:'space-between',alignItems:'center'}}>
          <div style={{display:'flex',alignItems:'center',gap:7}}><Calendar size={14} style={{color:M}}/><span style={{fontWeight:700,fontSize:13.5,color:N}}>Select Period</span></div>
          <button onClick={onClose} style={{background:'none',border:'none',cursor:'pointer',color:'#9CA3AF',padding:4,borderRadius:5}}><X size={14}/></button>
        </div>
        <div style={{padding:'16px 17px'}}>
          <div style={{display:'flex',flexDirection:'column',gap:7,marginBottom:16}}>
            {[{label:'This Month',f:mS,t:mE},{label:'Full Financial Year',f:fyS,t:fyE}].map((p,i)=>(
              <button key={p.label} onClick={()=>onApply(p.f,p.t)}
                style={{padding:'10px 14px',borderRadius:8,textAlign:'left',cursor:'pointer',fontSize:13,border:'1.5px solid #E8EAED',background:'#fff',color:N,fontWeight:500,display:'flex',alignItems:'center',gap:10}}
                onMouseEnter={e=>{e.currentTarget.style.borderColor=N;e.currentTarget.style.background='#F7F8FA'}}
                onMouseLeave={e=>{e.currentTarget.style.borderColor='#E8EAED';e.currentTarget.style.background='#fff'}}>
                <span style={{width:20,height:20,borderRadius:4,background:N,color:'#fff',fontSize:10,fontFamily:'monospace',fontWeight:700,display:'flex',alignItems:'center',justifyContent:'center'}}>{i+1}</span>
                {p.label}
              </button>
            ))}
          </div>
          <div style={{padding:'14px',background:'#F7F8FA',borderRadius:8,border:'1px solid #E8EAED'}}>
            <div style={{fontSize:10.5,fontWeight:700,color:'#9CA3AF',textTransform:'uppercase',letterSpacing:'0.07em',marginBottom:9}}>Custom Range</div>
            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:8,marginBottom:10}}>
              {[['From',f,setF],['To',t,setT]].map(([l,v,s])=>(
                <div key={l}><div style={{fontSize:11,color:'#6B7280',fontWeight:500,marginBottom:4}}>{l}</div>
                <input type="date" value={v} onChange={e=>s(e.target.value)} style={{width:'100%',height:32,padding:'0 9px',border:'1.5px solid #E8EAED',borderRadius:6,fontSize:12.5,outline:'none',boxSizing:'border-box',background:'#fff',color:N}} onFocus={e=>e.target.style.borderColor=N} onBlur={e=>e.target.style.borderColor='#E8EAED'}/></div>
              ))}
            </div>
            <button onClick={()=>onApply(f,t)} style={{width:'100%',padding:'9px',background:N,color:'#fff',border:'none',borderRadius:7,cursor:'pointer',fontWeight:700,fontSize:13}}>Apply</button>
          </div>
        </div>
      </div>
    </div>
  )
}

/* ══════════════════════════════════════
   Ledger Drawer — Create / Alter
══════════════════════════════════════ */
function LedgerDrawer({ open, ledger, groups, companyId, fyId, onClose, onSave }) {
  const isEdit=!!ledger
  const [name,setName]=useState(''); const [groupId,setGroupId]=useState('')
  const [obAmt,setObAmt]=useState(''); const [obType,setObType]=useState('DR')
  const [bankName,setBankName]=useState(''); const [acctNum,setAcctNum]=useState(''); const [ifsc,setIfsc]=useState('')
  const [isActive,setIsActive]=useState(true)
  const [saving,setSaving]=useState(false); const [error,setError]=useState(null)
  const nameRef=useRef(null)

  const selGroup=groups.find(g=>g.id===parseInt(groupId))
  const isBankType=selGroup?.name?.toLowerCase().includes('bank')

  useEffect(()=>{
    if(open){
      setName(ledger?.name||''); setGroupId(String(ledger?.group_id||ledger?.account_group?.id||''))
      setObAmt(ledger?.opening_balance || ''); setObType(ledger?.opening_type || 'DR'); setBankName(ledger?.bank_name||'')
      setAcctNum(ledger?.account_number||''); setIfsc(ledger?.ifsc||'')
      setIsActive(ledger?.is_active??true); setError(null)
      setTimeout(()=>nameRef.current?.focus(),100)
    }
  },[open,ledger])

  useEffect(()=>{
    const h=e=>{
      if(!open) return
      if((e.ctrlKey||e.metaKey)&&e.key==='Enter'){e.preventDefault();save()}
      if(e.key==='Escape') onClose()
    }
    window.addEventListener('keydown',h)
    return ()=>window.removeEventListener('keydown',h)
  },[open,name,groupId,obAmt,obType])

  const save=async()=>{
    if(!name.trim()){setError('Ledger name is required');return}
    if(!groupId){setError('Account group is required');return}
    setSaving(true);setError(null)
    try{
      if(isEdit){await api.updateLedger(ledger.id,{name:name.trim(),bank_name:bankName||null,account_number:acctNum||null,ifsc:ifsc||null,is_active:isActive,opening_balance:parseFloat(obAmt)||0,opening_type:obType})}
      else{await api.createLedger({company_id:companyId,fy_id:fyId,name:name.trim(),group_id:parseInt(groupId),opening_balance:parseFloat(obAmt)||0,opening_type:obType,bank_name:isBankType?bankName:null,account_number:isBankType?acctNum:null,ifsc:isBankType?ifsc:null})}
      onSave()
    }catch(e){setError(e.message)}finally{setSaving(false)}
  }

  const del=async()=>{
    if(!confirm(`Delete ledger "${ledger?.name}"?`)) return
    setSaving(true)
    try{await api.deleteLedger(ledger.id);onSave()}
    catch(e){setError(e.message);setSaving(false)}
  }

  if(!open) return null
  const groupsByType=groups.reduce((a,g)=>({...a,[g.type]:[...(a[g.type]||[]),g]}),{})

  return (
    <div style={{position:'fixed',inset:0,zIndex:9999,display:'flex',animation:'fadeIn 120ms ease'}}>
      <div style={{flex:1,background:'rgba(0,0,0,0.4)',cursor:'pointer'}} onClick={onClose}/>
      <div style={{width:500,background:'var(--card-bg)',boxShadow:'-8px 0 48px rgba(0,0,0,0.2)',display:'flex',flexDirection:'column',animation:'slideIn 180ms ease'}}>
        {/* Head */}
        <div style={{height:54,padding:'0 20px',borderBottom:'1px solid var(--card-border)',display:'flex',alignItems:'center',justifyContent:'space-between',background:'var(--section-bg)',flexShrink:0}}>
          <div style={{display:'flex',alignItems:'center',gap:10}}>
            <div style={{width:30,height:30,borderRadius:8,background:N,display:'flex',alignItems:'center',justifyContent:'center'}}>
              <DollarSign size={14} color="#fff"/>
            </div>
            <div>
              <div style={{fontSize:14,fontWeight:700,color:N}}>{isEdit?'Alter Ledger':'Create Ledger'}</div>
              <div style={{fontSize:11,color:'#9CA3AF'}}>{isEdit?ledger?.name:'New account ledger'}</div>
            </div>
          </div>
          <button onClick={onClose} style={{background:'none',border:'none',cursor:'pointer',color:'#9CA3AF',padding:4,borderRadius:5}}><X size={15}/></button>
        </div>

        {/* Body */}
        <div style={{flex:1,padding:20,overflowY:'auto',display:'flex',flexDirection:'column',gap:20}}>
          {error&&<div style={{display:'flex',alignItems:'center',gap:8,padding:'10px 13px',background:'#FFF5F5',border:'1.5px solid #FECACA',borderRadius:7,color:'#C0392B',fontSize:12.5}}><AlertCircle size={13}/>{error}</div>}

          {/* Basic */}
          <div>
            <div style={{fontSize:10.5,fontWeight:700,color:'#9CA3AF',textTransform:'uppercase',letterSpacing:'0.07em',marginBottom:12,display:'flex',alignItems:'center',gap:6}}>
              <div style={{width:2,height:12,background:N,borderRadius:1}}/> Basic Details
            </div>
            <div style={{display:'flex',flexDirection:'column',gap:12}}>
              <div>
                <label style={{fontSize:11,fontWeight:700,color:'#6B7280',display:'block',marginBottom:6}}>Ledger Name *</label>
                <input ref={nameRef} value={name} onChange={e=>setName(e.target.value)}
                  onKeyDown={e=>e.key==='Enter'&&document.getElementById('ld-grp')?.focus()}
                  placeholder="e.g. Transport Charges, HDFC Bank, Rent Expense"
                  disabled={isEdit&&ledger?.is_default}
                  style={inp({opacity:isEdit&&ledger?.is_default?0.55:1})}
                  onFocus={e=>e.target.style.borderColor=N} onBlur={e=>e.target.style.borderColor='var(--card-border)'}/>
              </div>
              <div>
                <label style={{fontSize:11,fontWeight:700,color:'#6B7280',display:'block',marginBottom:6}}>Account Group *</label>
                <select id="ld-grp" value={groupId} onChange={e=>setGroupId(e.target.value)} disabled={isEdit}
                  style={inp({opacity:isEdit?0.65:1})}
                  onFocus={e=>e.target.style.borderColor=N} onBlur={e=>e.target.style.borderColor='var(--card-border)'}>
                  <option value="">— Select Account Group —</option>
                  {Object.entries(groupsByType).map(([t,grps])=>(
                    <optgroup key={t} label={`── ${t} ──`}>
                      {grps.map(g=><option key={g.id} value={g.id}>{g.name}</option>)}
                    </optgroup>
                  ))}
                </select>
                {selGroup&&(
                  <div style={{marginTop:7,padding:'8px 11px',background:'var(--section-bg)',borderRadius:6,display:'flex',alignItems:'center',gap:7,border:'1px solid var(--card-border)'}}>
                    <CheckCircle2 size={13} style={{color:'#16A34A',flexShrink:0}}/>
                    <span style={{fontSize:12,color:'var(--text-secondary)'}}><strong>{selGroup.type}</strong> ledger · under <strong>{selGroup.name}</strong></span>
                  </div>
                )}
                {isEdit&&<div style={{marginTop:5,fontSize:11,color:'#9CA3AF',display:'flex',alignItems:'center',gap:4}}><Lock size={10}/>Group cannot be changed after creation</div>}
              </div>
            </div>
          </div>

          {/* Bank details */}
          {isBankType&&(
            <div>
              <div style={{fontSize:10.5,fontWeight:700,color:'#9CA3AF',textTransform:'uppercase',letterSpacing:'0.07em',marginBottom:12,display:'flex',alignItems:'center',gap:6}}>
                <div style={{width:2,height:12,background:'#1D4ED8',borderRadius:1}}/> Bank Details
              </div>
              <div style={{display:'flex',flexDirection:'column',gap:10}}>
                <div><label style={{fontSize:11,fontWeight:700,color:'#6B7280',display:'block',marginBottom:6}}>Bank Name *</label>
                <input value={bankName} onChange={e=>setBankName(e.target.value)} placeholder="e.g. State Bank of India" style={inp()} onFocus={e=>e.target.style.borderColor=N} onBlur={e=>e.target.style.borderColor='var(--card-border)'}/></div>
                <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:10}}>
                  <div><label style={{fontSize:11,fontWeight:700,color:'#6B7280',display:'block',marginBottom:6}}>Account Number *</label>
                  <input value={acctNum} onChange={e=>setAcctNum(e.target.value)} placeholder="Account number" style={inp()} onFocus={e=>e.target.style.borderColor=N} onBlur={e=>e.target.style.borderColor='var(--card-border)'}/></div>
                  <div><label style={{fontSize:11,fontWeight:700,color:'#6B7280',display:'block',marginBottom:6}}>IFSC Code *</label>
                  <input value={ifsc} onChange={e=>setIfsc(e.target.value.toUpperCase())} placeholder="SBIN0001234" style={inp({fontFamily:'monospace'})} onFocus={e=>e.target.style.borderColor=N} onBlur={e=>e.target.style.borderColor='var(--card-border)'}/></div>
                </div>
              </div>
            </div>
          )}

          {/* Opening balance */}
          <div>
            <div style={{fontSize:10.5,fontWeight:700,color:'#9CA3AF',textTransform:'uppercase',letterSpacing:'0.07em',marginBottom:12,display:'flex',alignItems:'center',gap:6}}>
              <div style={{width:2,height:12,background:'#16A34A',borderRadius:1}}/> Opening Balance
            </div>
            <div style={{display:'flex',gap:10,alignItems:'flex-end',marginBottom:9}}>
              <div style={{flex:2}}>
                <label style={{fontSize:11,fontWeight:700,color:'#6B7280',display:'block',marginBottom:6}}>Amount (₹)</label>
                <input type="number" min="0" step="0.01" value={obAmt} onChange={e=>setObAmt(e.target.value)} placeholder="0.00" style={inp()} onFocus={e=>e.target.style.borderColor=N} onBlur={e=>e.target.style.borderColor='var(--card-border)'}/>
              </div>
              <div style={{flex:1}}>
                <label style={{fontSize:11,fontWeight:700,color:'#6B7280',display:'block',marginBottom:6}}>Dr / Cr</label>
                <div style={{display:'flex',gap:6}}>
                  {['DR','CR'].map(t=>(
                    <button key={t} onClick={()=>setObType(t)}
                      style={{flex:1,height:34,borderRadius:7,cursor:'pointer',fontWeight:800,fontSize:14,border:`2px solid ${obType===t?(t==='DR'?DR:CR):'var(--card-border)'}`,background:obType===t?(t==='DR'?'#FFF5F5':'#F0FFF4'):'transparent',color:obType===t?(t==='DR'?DR:CR):'var(--text-secondary)',transition:'all 120ms'}}>
                      {t}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div style={{padding:'9px 12px',background:'var(--section-bg)',borderRadius:7,border:'1px solid var(--card-border)',fontSize:12,color:'#9CA3AF',display:'flex',alignItems:'center',gap:6}}>
              <Info size={12}/><span><strong style={{color:DR}}>Dr</strong> = Asset / Expense · <strong style={{color:CR}}>Cr</strong> = Liability / Income · A journal entry will be auto-created.</span>
            </div>
          </div>

          {/* Settings */}
          <div>
            <div style={{fontSize:10.5,fontWeight:700,color:'#9CA3AF',textTransform:'uppercase',letterSpacing:'0.07em',marginBottom:10,display:'flex',alignItems:'center',gap:6}}>
              <div style={{width:2,height:12,background:'#9CA3AF',borderRadius:1}}/> Settings
            </div>
            <div style={{padding:'12px 14px',background:'var(--section-bg)',borderRadius:9,border:'1px solid var(--card-border)',display:'flex',alignItems:'center',justifyContent:'space-between',cursor:'pointer',transition:'background 100ms'}} onClick={()=>setIsActive(v=>!v)}
              onMouseEnter={e=>e.currentTarget.style.background='var(--card-bg)'}
              onMouseLeave={e=>e.currentTarget.style.background='var(--section-bg)'}>
              <div>
                <div style={{fontSize:13.5,fontWeight:700,color:'var(--text-primary)'}}>Active Ledger</div>
                <div style={{fontSize:11.5,color:'#9CA3AF',marginTop:2}}>{isActive?'Appears in all transaction dropdowns':'Hidden from entry screens'}</div>
              </div>
              {/* Toggle switch */}
              <div style={{width:40,height:22,background:isActive?N:'#D1D5DB',borderRadius:11,position:'relative',transition:'background 200ms',flexShrink:0}}>
                <div style={{position:'absolute',top:3,left:isActive?20:3,width:16,height:16,background:'#fff',borderRadius:'50%',boxShadow:'0 1px 4px rgba(0,0,0,0.25)',transition:'left 200ms'}}/>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div style={{height:54,padding:'0 20px',borderTop:'1px solid var(--card-border)',display:'flex',alignItems:'center',gap:9,flexShrink:0}}>
          {isEdit&&!ledger?.is_default&&(
            <button onClick={del} disabled={saving} style={{padding:'8px 14px',border:'1.5px solid #FECACA',background:'#FFF5F5',color:'#C0392B',borderRadius:7,cursor:'pointer',fontSize:12.5,display:'flex',alignItems:'center',gap:6,fontWeight:600}}>
              <Trash2 size={12}/>Delete
            </button>
          )}
          <div style={{display:'flex',gap:8,marginLeft:'auto'}}>
            <button onClick={onClose} style={{padding:'8px 16px',border:'1.5px solid var(--card-border)',background:'transparent',color:'var(--text-secondary)',borderRadius:7,cursor:'pointer',fontSize:12.5,fontWeight:500}}>
              Cancel <kbd style={{fontSize:9.5,background:'var(--section-bg)',border:'1px solid var(--card-border)',padding:'1px 4px',borderRadius:3,marginLeft:4}}>Esc</kbd>
            </button>
            <button onClick={save} disabled={saving}
              style={{padding:'8px 24px',background:saving?'#6B7280':N,color:'#fff',border:'none',borderRadius:7,cursor:saving?'not-allowed':'pointer',fontWeight:700,fontSize:13,display:'flex',alignItems:'center',gap:8,transition:'background 120ms'}}>
              {saving?'Saving…':'Accept'}{!saving&&<kbd style={{fontSize:9.5,background:'rgba(255,255,255,0.18)',padding:'1px 5px',borderRadius:3}}>Ctrl+↵</kbd>}
            </button>
          </div>
        </div>
      </div>
      <style>{`@keyframes fadeIn{from{opacity:0}to{opacity:1}} @keyframes slideIn{from{transform:translateX(20px);opacity:0}to{transform:translateX(0);opacity:1}} @keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}`}</style>
    </div>
  )
}

/* ══════════════════════════════════════
   Ledger Row
══════════════════════════════════════ */
function LedgerRow({ l, isSelected, onOpen, onAlter }) {
  const t = TYPE[l.type] || { color:'#6B7280', soft:'#F3F4F6', border:'#E5E7EB', label:l.type, icon:Info }
  const Icon = t.icon || Info
  const balClr = l.balance_type==='CR' ? CR : N
  return (
    <tr onClick={onOpen}
      style={{ borderBottom:'1px solid var(--card-border)', cursor:'pointer', background:isSelected?`${N}08`:'transparent', borderLeft:`3px solid ${isSelected?N:'transparent'}` }}
      onMouseEnter={e => { if(!isSelected) e.currentTarget.style.background=`${N}04` }}
      onMouseLeave={e => { if(!isSelected) e.currentTarget.style.background='' }}>
      <td style={{ padding:'9px 14px' }}>
        <div style={{ display:'flex', alignItems:'center', gap:9 }}>
          <div style={{ width:28, height:28, borderRadius:7, background:t.soft, border:`1.5px solid ${t.border}`, display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
            <Icon size={12} style={{ color:t.color }}/>
          </div>
          <div>
            <div style={{ fontSize:13, fontWeight:600, color:'var(--text-primary)', display:'flex', alignItems:'center', gap:5 }}>
              {l.name}{l.is_default&&<Lock size={10} style={{ color:'#D1D5DB' }}/>}
            </div>
            {l.alias && <div style={{ fontSize:11, color:'#9CA3AF' }}>{l.alias}</div>}
          </div>
        </div>
      </td>
      <td style={{ padding:'9px 14px', fontSize:12, color:'#9CA3AF', fontWeight:500 }}>{l.account_group?.name}</td>
      <td style={{ padding:'9px 14px' }}><TypeBadge type={l.type}/></td>
      <td style={{ padding:'9px 14px', textAlign:'right', fontFamily:'monospace', fontSize:12.5, color:l.opening_type==='CR'?CR:N, fontWeight:500 }}>
        {l.opening_balance>0 ? `${formatCurrency(l.opening_balance)} ${l.opening_type}` : <span style={{color:'#E5E7EB'}}>—</span>}
      </td>
      <td style={{ padding:'9px 14px', textAlign:'right', fontFamily:'monospace', fontSize:13.5, fontWeight:800, color:l.current_balance>0?balClr:'#D1D5DB', letterSpacing:'-0.01em' }}>
        {l.current_balance>0 ? `${formatCurrency(l.current_balance)} ${l.balance_type}` : '—'}
      </td>
      <td style={{ padding:'9px 14px', textAlign:'center' }}>
        {l.is_default ? <Lock size={11} style={{ color:'#D1D5DB' }}/> : null}
      </td>
      <td style={{ padding:'9px 10px', textAlign:'right' }}>
        {!l.is_default && (
          <button onClick={e => { e.stopPropagation(); onAlter() }}
            style={{ padding:'5px 11px', border:'1.5px solid var(--card-border)', background:'var(--card-bg)', borderRadius:6, cursor:'pointer', fontSize:12, fontWeight:600, color:'var(--text-secondary)', transition:'all 100ms' }}
            onMouseEnter={e => { e.currentTarget.style.borderColor=N; e.currentTarget.style.color=N }}
            onMouseLeave={e => { e.currentTarget.style.borderColor='var(--card-border)'; e.currentTarget.style.color='' }}>
            Alter
          </button>
        )}
      </td>
    </tr>
  )
}

/* ══════════════════════════════════════
   Main Page
══════════════════════════════════════ */
export default function LedgersPage() {
  const { activeCompanyId, activeFyId, fy } = useCompany()
  const [viewState,  setViewState]  = useState('list')
  const [ledgers,    setLedgers]    = useState([])
  const [groups,     setGroups]     = useState([])
  const [loading,    setLoading]    = useState(true)
  const [search,     setSearch]     = useState('')
  const [typeFilter, setTypeFilter] = useState('ALL')
  const [groupFilter,setGroupFilter]= useState('ALL')
  const [viewMode,   setViewMode]   = useState('grouped')
  const [selLedger,  setSelLedger]  = useState(null)
  const [statement,  setStatement]  = useState(null)
  const [stmtLoad,   setStmtLoad]   = useState(false)
  const [focRow,     setFocRow]     = useState(0)
  const fyS = fy?.from_date ? new Date(fy.from_date).toISOString().slice(0,10) : ''
  const fyE = fy?.to_date   ? new Date(fy.to_date).toISOString().slice(0,10)   : ''
  const [from, setFrom] = useState(fyS)
  const [to,   setTo]   = useState(fyE)
  const [periodOpen, setPeriodOpen] = useState(false)
  const [drawerOpen,  setDrawerOpen]  = useState(false)
  const [drawerLedger,setDrawerLedger]= useState(null)
  const searchRef = useRef(null)

  useEffect(() => {
    if (fy) { setFrom(new Date(fy.from_date).toISOString().slice(0,10)); setTo(new Date(fy.to_date).toISOString().slice(0,10)) }
  }, [fy])

  const fetchLedgers = async () => {
    if (!activeCompanyId) return
    setLoading(true)
    try {
      const [ld,gd] = await Promise.all([api.getLedgers({company_id:activeCompanyId}), api.getAccountGroups({company_id:activeCompanyId})])
      setLedgers(ld||[]); setGroups(gd||[])
    } catch {} finally { setLoading(false) }
  }
  useEffect(() => { fetchLedgers() }, [activeCompanyId])

  const openStatement = async (ledger) => {
    setSelLedger(ledger); setViewState('detail'); setStmtLoad(true)
    try { const d = await api.getLedgerStatement(ledger.id, {from_date:from, to_date:to}); setStatement(d) }
    catch {} finally { setStmtLoad(false) }
  }

  const reloadStatement = async () => {
    if (!selLedger) return
    setStmtLoad(true)
    try { const d = await api.getLedgerStatement(selLedger.id, {from_date:from, to_date:to}); setStatement(d) }
    catch {} finally { setStmtLoad(false) }
  }

  useEffect(() => {
    const h = e => {
      const inp = ['input','textarea','select'].includes(e.target.tagName.toLowerCase())
      if (e.key==='Escape'&&viewState==='detail') { setViewState('list'); return }
      if ((e.key==='p'||e.key==='P')&&!inp&&viewState==='detail') { e.preventDefault(); setPeriodOpen(true) }
      if (e.key==='/'&&!inp&&viewState==='list') { e.preventDefault(); searchRef.current?.focus() }
      if (e.key==='+'&&!inp&&viewState==='list') { setDrawerLedger(null); setDrawerOpen(true) }
      if ((e.key==='e'||e.key==='E')&&!inp&&viewState==='detail') { setDrawerLedger(selLedger); setDrawerOpen(true) }
      if (e.key==='ArrowDown'&&!inp&&viewState==='detail') { e.preventDefault(); setFocRow(r=>Math.min(r+1,(statement?.transactions?.length||1)-1)) }
      if (e.key==='ArrowUp'&&!inp&&viewState==='detail') { e.preventDefault(); setFocRow(r=>Math.max(r-1,0)) }
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [viewState, selLedger, statement])

  const filtered = ledgers.filter(l => {
    const ms = l.name.toLowerCase().includes(search.toLowerCase())
    const mt = typeFilter==='ALL' || l.type===typeFilter
    const mg = groupFilter==='ALL' || l.group_id===parseInt(groupFilter)
    return ms && mt && mg
  })

  const groupedRows = useCallback(() => {
    const knownTypes = ['CASH','BANK','DEBTOR','CREDITOR','INCOME','EXPENSE']
    const buckets = {
      'Cash & Bank':       filtered.filter(l=>l.type==='CASH'||l.type==='BANK'),
      'Party (Debtors)':   filtered.filter(l=>l.type==='DEBTOR'),
      'Party (Creditors)': filtered.filter(l=>l.type==='CREDITOR'),
      'Income':            filtered.filter(l=>l.type==='INCOME'),
      'Expenses':          filtered.filter(l=>l.type==='EXPENSE'),
      'Other':             filtered.filter(l=>!knownTypes.includes(l.type)),
    }
    return Object.entries(buckets).filter(([,v])=>v.length>0)
  }, [filtered])

  const exportStmt = () => {
    if (!statement) return
    const r=[['Date','Type','Ref','Narration','Debit','Credit','Balance'],...(statement.transactions||[]).map(t=>[formatDate(t.date),t.ref_type,t.ref_id,t.narration,t.debit||'',t.credit||'',`${t.balance} ${t.balance_type}`])]
    const blob=new Blob([r.map(x=>x.join(',')).join('\n')],{type:'text/csv'})
    Object.assign(document.createElement('a'),{href:URL.createObjectURL(blob),download:`${selLedger?.name}_Statement.csv`}).click()
  }

  /* ── STATEMENT VIEW ── */
  if (viewState==='detail' && selLedger) {
    const t = TYPE[selLedger.type] || { color:'#6B7280', soft:'#F3F4F6', border:'#E5E7EB', label:selLedger.type, icon:Info }
    const Icon = t.icon
    const balClr = selLedger.balance_type==='CR' ? CR : N
    return (
      <div style={{ display:'flex', flexDirection:'column', height:'100%', overflow:'hidden' }}>
        {/* Top bar */}
        <div style={{ borderBottom:'1px solid var(--card-border)', background:'var(--card-bg)', flexShrink:0 }}>
          {/* Breadcrumb + ledger identity */}
          <div style={{ padding:'10px 18px 0', display:'flex', alignItems:'center', justifyContent:'space-between' }}>
            <div style={{ display:'flex', alignItems:'center', gap:8 }}>
              <button onClick={()=>setViewState('list')} style={{ background:'none', border:'none', cursor:'pointer', color:M, fontSize:12.5, fontWeight:600, padding:0, display:'flex', alignItems:'center', gap:4 }}>
                ← Ledgers
              </button>
              <span style={{ color:'#D1D5DB', fontSize:14 }}>/</span>
              <div style={{ display:'flex', alignItems:'center', gap:8 }}>
                <div style={{ width:26, height:26, borderRadius:6, background:t.soft, border:`1.5px solid ${t.border}`, display:'flex', alignItems:'center', justifyContent:'center' }}>
                  <Icon size={12} style={{ color:t.color }}/>
                </div>
                <span style={{ fontSize:15, fontWeight:800, color:N, letterSpacing:'-0.01em' }}>{selLedger.name}</span>
                <TypeBadge type={selLedger.type}/>
                <span style={{ fontSize:12, color:'#9CA3AF' }}>{selLedger.account_group?.name}</span>
              </div>
            </div>
            <div style={{ display:'flex', gap:7, alignItems:'center' }}>
              {!selLedger.is_default && (
                <button onClick={()=>{setDrawerLedger(selLedger);setDrawerOpen(true)}}
                  style={{ padding:'6px 13px', border:'1.5px solid var(--card-border)', background:'var(--card-bg)', borderRadius:7, cursor:'pointer', fontSize:12.5, fontWeight:600, display:'flex', alignItems:'center', gap:6 }}
                  onMouseEnter={e=>{e.currentTarget.style.borderColor=N;e.currentTarget.style.color=N}}
                  onMouseLeave={e=>{e.currentTarget.style.borderColor='var(--card-border)';e.currentTarget.style.color=''}}>
                  Alter <kbd style={{fontSize:9.5,background:'var(--section-bg)',border:'1px solid var(--card-border)',padding:'1px 4px',borderRadius:3}}>E</kbd>
                </button>
              )}
              <button onClick={exportStmt} style={{ padding:'6px 12px', border:'1.5px solid var(--card-border)', background:'var(--card-bg)', borderRadius:7, cursor:'pointer', fontSize:12.5, display:'flex', alignItems:'center', gap:5, color:'var(--text-secondary)' }}>
                <Download size={13}/> CSV
              </button>
              <button onClick={()=>window.print()} style={{ padding:'6px 10px', border:'1.5px solid var(--card-border)', background:'var(--card-bg)', borderRadius:7, cursor:'pointer', fontSize:12.5, color:'var(--text-secondary)', display:'flex', alignItems:'center' }}>
                <Printer size={13}/>
              </button>
            </div>
          </div>

          {/* Summary bar */}
          <div style={{ padding:'8px 18px 0', display:'flex', alignItems:'center', gap:0, borderTop:'1px solid var(--card-border)', marginTop:10 }}>
            {/* Balance pill */}
            <div style={{ padding:'7px 16px 7px 0', marginRight:16, borderRight:'1px solid var(--card-border)' }}>
              <div style={{ fontSize:10, fontWeight:700, color:'#9CA3AF', textTransform:'uppercase', letterSpacing:'0.08em', marginBottom:2 }}>Current Balance</div>
              <div style={{ fontFamily:'monospace', fontWeight:900, fontSize:17, color:balClr, letterSpacing:'-0.02em' }}>
                {selLedger.current_balance>0 ? `${formatCurrency(selLedger.current_balance)} ${selLedger.balance_type}` : <span style={{fontSize:13,fontWeight:500,color:'#D1D5DB'}}>Nil</span>}
              </div>
            </div>
            {/* Period stats */}
            {statement && [
              { label:'Opening', val:statement.opening_balance, drCr:statement.opening_type, clr:statement.opening_type==='CR'?CR:N },
              { label:'Debit Total', val:statement.total_debit, clr:DR },
              { label:'Credit Total', val:statement.total_credit, clr:CR },
              { label:'Closing', val:statement.closing_balance, drCr:statement.closing_type, clr:statement.closing_type==='CR'?CR:N },
            ].map(s => (
              <div key={s.label} style={{ padding:'7px 16px', borderRight:'1px solid var(--card-border)' }}>
                <div style={{ fontSize:10, fontWeight:700, color:'#9CA3AF', textTransform:'uppercase', letterSpacing:'0.07em', marginBottom:2 }}>{s.label}</div>
                <div style={{ fontFamily:'monospace', fontWeight:700, fontSize:13.5, color:s.clr }}>
                  {s.val>0 ? formatCurrency(s.val) : <span style={{color:'#D1D5DB',fontSize:11,fontWeight:400}}>Nil</span>}
                  {s.drCr && s.val>0 && <span style={{ fontSize:10, marginLeft:3, opacity:0.7 }}>{s.drCr}</span>}
                </div>
              </div>
            ))}
            {/* Period picker */}
            <div style={{ marginLeft:'auto', padding:'7px 0 7px 16px', display:'flex', alignItems:'center', gap:8 }}>
              <button onClick={()=>setPeriodOpen(true)}
                style={{ display:'flex', alignItems:'center', gap:7, padding:'6px 13px', border:'1.5px solid var(--card-border)', background:'var(--section-bg)', borderRadius:7, cursor:'pointer', fontSize:12.5, fontWeight:500, color:'var(--text-secondary)' }}
                onMouseEnter={e=>{e.currentTarget.style.borderColor=N;e.currentTarget.style.background='var(--card-bg)'}}
                onMouseLeave={e=>{e.currentTarget.style.borderColor='var(--card-border)';e.currentTarget.style.background='var(--section-bg)'}}>
                <Calendar size={13}/> {formatDate(from)} — {formatDate(to)}
                <kbd style={{ background:N, color:'#fff', padding:'0 5px', borderRadius:3, fontSize:9, fontFamily:'monospace' }}>P</kbd>
              </button>
            </div>
          </div>
        </div>

        {/* Statement table */}
        <div style={{ flex:1, overflowY:'auto', overflowX:'auto' }}>
          {stmtLoad ? (
            <div style={{ padding:40, textAlign:'center', color:'#9CA3AF', display:'flex', alignItems:'center', justifyContent:'center', gap:9, fontSize:13 }}>
              <RefreshCw size={15} style={{ animation:'spin 0.8s linear infinite' }}/> Loading statement…
            </div>
          ) : (
            <table style={{ width:'100%', borderCollapse:'collapse', fontSize:12.5 }}>
              <thead>
                <tr style={{ background:'var(--section-bg)', position:'sticky', top:0, zIndex:2 }}>
                  {['Date','Type','Reference','Narration / Particulars','Debit (Dr)','Credit (Cr)','Balance'].map((c,i)=>(
                    <th key={c} style={{ padding:'9px 16px', textAlign:i>=4?'right':'left', fontSize:10.5, fontWeight:700, color:'#9CA3AF', textTransform:'uppercase', letterSpacing:'0.07em', borderBottom:'2px solid var(--card-border)', whiteSpace:'nowrap' }}>{c}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {/* Opening */}
                {statement && (
                  <tr style={{ background:'#EFF6FF', borderBottom:'1px solid #BFDBFE', borderTop:'1px solid #BFDBFE' }}>
                    <td style={{ padding:'8px 16px', fontSize:12, color:'#64748B', whiteSpace:'nowrap' }}>{formatDate(from)}</td>
                    <td style={{ padding:'8px 16px' }}><span style={{ fontSize:10.5, fontWeight:700, color:'#1D4ED8', background:'#DBEAFE', padding:'2px 8px', borderRadius:4 }}>OPENING</span></td>
                    <td/><td style={{ padding:'8px 16px', fontSize:12.5, color:'#1D4ED8', fontStyle:'italic', fontWeight:500 }}>Opening Balance as on {formatDate(from)}</td>
                    <td style={{ padding:'8px 16px', textAlign:'right', fontFamily:'monospace', fontWeight:700, color:DR, fontSize:13 }}>
                      {statement.opening_type==='DR'&&statement.opening_balance>0?formatCurrency(statement.opening_balance):''}
                    </td>
                    <td style={{ padding:'8px 16px', textAlign:'right', fontFamily:'monospace', fontWeight:700, color:CR, fontSize:13 }}>
                      {statement.opening_type==='CR'&&statement.opening_balance>0?formatCurrency(statement.opening_balance):''}
                    </td>
                    <td style={{ padding:'8px 16px', textAlign:'right', fontFamily:'monospace', fontWeight:800, fontSize:13, color:statement.opening_type==='CR'?CR:N, whiteSpace:'nowrap' }}>
                      {statement.opening_balance>0?`${formatCurrency(statement.opening_balance)} ${statement.opening_type}`:<span style={{color:'#CBD5E1',fontSize:11,fontWeight:400}}>Nil</span>}
                    </td>
                  </tr>
                )}

                {/* Transactions */}
                {(statement?.transactions||[]).length===0 ? (
                  <tr><td colSpan={7} style={{ padding:'40px', textAlign:'center', color:'#9CA3AF', fontSize:13 }}>No transactions in this period.</td></tr>
                ) : (statement?.transactions||[]).map((tx,idx)=>{
                  const isActive = focRow===idx
                  const isEven = idx%2===0
                  return (
                    <tr key={tx.id} onClick={()=>setFocRow(idx)}
                      style={{ borderBottom:'1px solid var(--card-border)', background:isActive?`${N}07`:isEven?'var(--card-bg)':'var(--section-bg)', borderLeft:`3px solid ${isActive?N:'transparent'}`, cursor:'pointer' }}
                      onMouseEnter={e=>{if(!isActive)e.currentTarget.style.background=`${N}04`}}
                      onMouseLeave={e=>{if(!isActive)e.currentTarget.style.background=isEven?'var(--card-bg)':'var(--section-bg)'}}>
                      <td style={{ padding:'8px 16px', fontSize:12, color:'#64748B', whiteSpace:'nowrap' }}>{formatDate(tx.date)}</td>
                      <td style={{ padding:'8px 16px', fontSize:11, fontWeight:700, color:'#9CA3AF', textTransform:'uppercase', letterSpacing:'0.04em', whiteSpace:'nowrap' }}>{tx.ref_type}</td>
                      <td style={{ padding:'8px 16px', fontSize:12, fontFamily:'monospace', color:M, whiteSpace:'nowrap' }}>{tx.ref_id||'—'}</td>
                      <td style={{ padding:'8px 16px', fontSize:13, color:'var(--text-primary)' }}>{tx.narration||'—'}</td>
                      <td style={{ padding:'8px 16px', textAlign:'right', fontFamily:'monospace', fontWeight:tx.debit?700:400, color:tx.debit?DR:'#E5E7EB', fontSize:13, whiteSpace:'nowrap' }}>
                        {tx.debit?formatCurrency(tx.debit):'—'}
                      </td>
                      <td style={{ padding:'8px 16px', textAlign:'right', fontFamily:'monospace', fontWeight:tx.credit?700:400, color:tx.credit?CR:'#E5E7EB', fontSize:13, whiteSpace:'nowrap' }}>
                        {tx.credit?formatCurrency(tx.credit):'—'}
                      </td>
                      <td style={{ padding:'8px 16px', textAlign:'right', fontFamily:'monospace', fontWeight:700, fontSize:13, color:tx.balance_type==='CR'?CR:N, whiteSpace:'nowrap' }}>
                        {tx.balance>0?`${formatCurrency(tx.balance)} ${tx.balance_type}`:<span style={{color:'#D1D5DB',fontWeight:400,fontSize:11}}>Nil</span>}
                      </td>
                    </tr>
                  )
                })}

                {/* Closing */}
                {statement && (
                  <tr style={{ background:N }}>
                    <td style={{ padding:'10px 16px', fontSize:11.5, color:'rgba(255,255,255,0.4)', whiteSpace:'nowrap' }}>{formatDate(to)}</td>
                    <td style={{ padding:'10px 16px' }}><span style={{ fontSize:10.5, fontWeight:700, color:'#fff', background:'rgba(255,255,255,0.15)', padding:'2px 8px', borderRadius:4 }}>CLOSING</span></td>
                    <td/><td style={{ padding:'10px 16px', fontSize:12, color:'rgba(255,255,255,0.4)', fontStyle:'italic' }}>As on {formatDate(to)}</td>
                    <td style={{ padding:'10px 16px', textAlign:'right', fontFamily:'monospace', fontSize:13.5, color:'#FCA5A5', fontWeight:700, whiteSpace:'nowrap' }}>{formatCurrency(statement.total_debit)}</td>
                    <td style={{ padding:'10px 16px', textAlign:'right', fontFamily:'monospace', fontSize:13.5, color:'#86EFAC', fontWeight:700, whiteSpace:'nowrap' }}>{formatCurrency(statement.total_credit)}</td>
                    <td style={{ padding:'10px 16px', textAlign:'right', fontFamily:'monospace', fontWeight:900, fontSize:16, color:'#fff', whiteSpace:'nowrap', letterSpacing:'-0.02em' }}>
                      {formatCurrency(statement.closing_balance)} {statement.closing_type}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
        </div>

        {/* Bottom hint */}
        <div style={{ height:30, padding:'0 16px', borderTop:'1px solid var(--card-border)', display:'flex', alignItems:'center', gap:14, background:'var(--section-bg)', flexShrink:0 }}>
          {[['P','Period'],['↑↓','Navigate'],['E','Alter'],['Esc','Back to list']].map(([k,l])=>(
            <span key={k} style={{ display:'flex', alignItems:'center', gap:3, fontSize:11, color:'#9CA3AF' }}>
              <kbd style={{ padding:'1px 5px', background:'var(--card-bg)', border:'1px solid var(--card-border)', borderRadius:3, fontFamily:'monospace', fontSize:9.5 }}>{k}</kbd>{l}
            </span>
          ))}
          <span style={{ marginLeft:'auto', fontSize:11, color:'#9CA3AF' }}>{statement?.transactions?.length||0} transactions</span>
        </div>

        {periodOpen&&<PeriodModal fy={fy} from={from} to={to} onApply={(f,t)=>{setFrom(f);setTo(t);setPeriodOpen(false);setTimeout(reloadStatement,50)}} onClose={()=>setPeriodOpen(false)}/>}
        <LedgerDrawer open={drawerOpen} ledger={drawerLedger} groups={groups} companyId={activeCompanyId} fyId={activeFyId} onClose={()=>setDrawerOpen(false)} onSave={()=>{setDrawerOpen(false);fetchLedgers()}}/>
        <style>{`@keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}`}</style>
      </div>
    )
  }

  /* ── LIST VIEW ── */
  return (
    <div style={{ display:'flex', flexDirection:'column', height:'100%', overflow:'hidden' }}>

      {/* Toolbar */}
      <div style={{ padding:'10px 16px', borderBottom:'1px solid var(--card-border)', display:'flex', gap:8, alignItems:'center', flexShrink:0, background:'var(--section-bg)' }}>
        <div style={{ display:'flex', alignItems:'center', gap:9 }}>
          <div style={{ width:28, height:28, borderRadius:7, background:N, display:'flex', alignItems:'center', justifyContent:'center' }}>
            <DollarSign size={13} color="#fff"/>
          </div>
          <div>
            <div style={{ fontSize:13, fontWeight:700, color:N }}>Ledgers</div>
            <div style={{ fontSize:10.5, color:'#9CA3AF' }}>{ledgers.length} total · {filtered.length} shown</div>
          </div>
        </div>

        <div style={{ width:1, height:28, background:'var(--card-border)', margin:'0 4px' }}/>

        {/* Search */}
        <div style={{ position:'relative', width:220 }}>
          <Search size={12} style={{ position:'absolute', left:9, top:'50%', transform:'translateY(-50%)', color:'#9CA3AF', pointerEvents:'none' }}/>
          <input ref={searchRef} value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search ledgers... (/)"
            style={{ width:'100%', height:30, paddingLeft:27, paddingRight:8, border:'1.5px solid var(--card-border)', borderRadius:6, fontSize:12.5, outline:'none', boxSizing:'border-box', background:'var(--card-bg)', color:'var(--text-primary)' }}
            onFocus={e=>e.target.style.borderColor=N}
            onBlur={e=>e.target.style.borderColor='var(--card-border)'}/>
        </div>

        {/* Group filter */}
        <select value={groupFilter} onChange={e=>setGroupFilter(e.target.value)}
          style={{ height:30, padding:'0 9px', border:'1.5px solid var(--card-border)', borderRadius:6, fontSize:12, outline:'none', background:'var(--card-bg)', color:'var(--text-primary)', maxWidth:160 }}>
          <option value="ALL">All Groups</option>
          {groups.map(g=><option key={g.id} value={g.id}>{g.name}</option>)}
        </select>

        {/* Type pills */}
        <div style={{ display:'flex', background:'var(--card-bg)', border:'1.5px solid var(--card-border)', borderRadius:6, overflow:'hidden' }}>
          {['ALL','CASH','BANK','DEBTOR','CREDITOR','INCOME','EXPENSE'].map(t=>{
            const cfg = TYPE[t]
            const active = typeFilter===t
            return (
              <button key={t} onClick={()=>setTypeFilter(t)}
                style={{ height:30, padding:'0 11px', border:'none', borderRight:'1px solid var(--card-border)', background:active?(cfg?.color||N):'transparent', color:active?'#fff':(cfg?.color||'#9CA3AF'), cursor:'pointer', fontSize:11.5, fontWeight:active?700:500, transition:'all 100ms', whiteSpace:'nowrap' }}>
                {t==='ALL'?'All':t.charAt(0)+t.slice(1).toLowerCase()}
              </button>
            )
          })}
        </div>

        {/* View mode */}
        <div style={{ display:'flex', background:'var(--card-bg)', border:'1.5px solid var(--card-border)', borderRadius:6, overflow:'hidden' }}>
          {[['grouped','Grouped'],['flat','Flat']].map(([m,l])=>(
            <button key={m} onClick={()=>setViewMode(m)}
              style={{ height:30, padding:'0 11px', border:'none', borderRight:'1px solid var(--card-border)', background:viewMode===m?N:'transparent', color:viewMode===m?'#fff':'var(--text-secondary)', cursor:'pointer', fontSize:11.5, fontWeight:viewMode===m?700:500 }}>
              {l}
            </button>
          ))}
        </div>

        <div style={{ marginLeft:'auto' }}>
          <button onClick={()=>{setDrawerLedger(null);setDrawerOpen(true)}}
            style={{ height:30, padding:'0 16px', background:N, color:'#fff', border:'none', borderRadius:6, cursor:'pointer', fontWeight:700, fontSize:12.5, display:'flex', alignItems:'center', gap:6 }}
            onMouseEnter={e=>e.currentTarget.style.opacity='0.85'}
            onMouseLeave={e=>e.currentTarget.style.opacity='1'}>
            <Plus size={13}/> Create Ledger
            <kbd style={{ fontSize:9.5, background:'rgba(255,255,255,0.18)', padding:'1px 5px', borderRadius:3, fontFamily:'monospace' }}>+</kbd>
          </button>
        </div>
      </div>

      {/* Column headers */}
      <div style={{ flexShrink:0, background:'var(--section-bg)', borderBottom:'2px solid var(--card-border)' }}>
        <table style={{ width:'100%', borderCollapse:'collapse' }}>
          <colgroup>
            <col/><col style={{width:130}}/><col style={{width:85}}/><col style={{width:140}}/><col style={{width:150}}/><col style={{width:46}}/><col style={{width:78}}/>
          </colgroup>
          <thead>
            <tr>
              {['Ledger Name','Group','Type','Opening Bal.','Current Balance','Sys','Action'].map((c,i)=>(
                <th key={c} style={{ padding:'8px 14px', textAlign:i>1?'right':'left', fontSize:10.5, fontWeight:700, color:'#9CA3AF', textTransform:'uppercase', letterSpacing:'0.07em' }}>{c}</th>
              ))}
            </tr>
          </thead>
        </table>
      </div>

      {/* Rows */}
      <div style={{ flex:1, overflowY:'auto' }}>
        {loading ? (
          <div style={{ padding:'48px', textAlign:'center', color:'#9CA3AF', display:'flex', alignItems:'center', justifyContent:'center', gap:9, fontSize:13 }}>
            <RefreshCw size={15} style={{ animation:'spin 0.8s linear infinite' }}/> Loading ledgers…
          </div>
        ) : (
          <table style={{ width:'100%', borderCollapse:'collapse', fontSize:12.5 }}>
            <colgroup>
              <col/><col style={{width:130}}/><col style={{width:85}}/><col style={{width:140}}/><col style={{width:150}}/><col style={{width:46}}/><col style={{width:78}}/>
            </colgroup>
            <tbody>
              {viewMode==='flat' ? (
                filtered.length===0
                  ? <tr><td colSpan={7} style={{padding:'48px',textAlign:'center',color:'#9CA3AF',fontSize:13}}>No ledgers found.</td></tr>
                  : filtered.map(l=><LedgerRow key={l.id} l={l} isSelected={selLedger?.id===l.id} onOpen={()=>openStatement(l)} onAlter={()=>{setDrawerLedger(l);setDrawerOpen(true)}}/>)
              ) : (
                groupedRows().length===0
                  ? <tr><td colSpan={7} style={{padding:'48px',textAlign:'center',color:'#9CA3AF',fontSize:13}}>No ledgers found.</td></tr>
                  : groupedRows().map(([groupName,items])=>(
                    <>
                      <tr key={`h-${groupName}`}><td colSpan={7} style={{ padding:'6px 14px', background:'linear-gradient(90deg,#F0F4FF,var(--section-bg))', borderBottom:'1px solid var(--card-border)', borderTop:'1px solid var(--card-border)' }}>
                        <div style={{ display:'flex', alignItems:'center', gap:7 }}>
                          <div style={{ width:2, height:11, background:M, borderRadius:1 }}/>
                          <span style={{ fontSize:10.5, fontWeight:700, color:M, textTransform:'uppercase', letterSpacing:'0.08em' }}>{groupName}</span>
                          <span style={{ fontSize:10, color:'#9CA3AF' }}>({items.length})</span>
                        </div>
                      </td></tr>
                      {items.map(l=><LedgerRow key={l.id} l={l} isSelected={selLedger?.id===l.id} onOpen={()=>openStatement(l)} onAlter={()=>{setDrawerLedger(l);setDrawerOpen(true)}}/>)}
                    </>
                  ))
              )}
            </tbody>
          </table>
        )}
      </div>

      {/* Bottom hint bar */}
      <div style={{ height:30, padding:'0 16px', borderTop:'1px solid var(--card-border)', display:'flex', alignItems:'center', gap:14, background:'var(--section-bg)', flexShrink:0 }}>
        {[['↵','Open Statement'],['+','Create'],['/','Search']].map(([k,l])=>(
          <span key={k} style={{ display:'flex', alignItems:'center', gap:3, fontSize:11, color:'#9CA3AF' }}>
            <kbd style={{ padding:'1px 5px', background:'var(--card-bg)', border:'1px solid var(--card-border)', borderRadius:3, fontFamily:'monospace', fontSize:9.5 }}>{k}</kbd>{l}
          </span>
        ))}
        <span style={{ marginLeft:'auto', fontSize:11, color:'#9CA3AF' }}>{filtered.length} of {ledgers.length} ledgers</span>
      </div>

      <LedgerDrawer open={drawerOpen} ledger={drawerLedger} groups={groups} companyId={activeCompanyId} fyId={activeFyId} onClose={()=>setDrawerOpen(false)} onSave={()=>{setDrawerOpen(false);fetchLedgers()}}/>
      <style>{`@keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}} @keyframes fadeIn{from{opacity:0}to{opacity:1}} @keyframes slideIn{from{transform:translateX(20px);opacity:0}to{transform:translateX(0);opacity:1}}`}</style>
    </div>
  )
}
