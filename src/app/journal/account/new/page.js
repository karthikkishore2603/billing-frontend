'use client'

import { demoFetch } from '@/lib/demo/request';

import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { useCompany } from '@/context/CompanyContext'
import { ChevronLeft, Save, GripVertical, AlertCircle, Calculator, Trash2 } from 'lucide-react'
import dayjs from 'dayjs'

const PRIMARY = '#2563EB' // Professional Blue
const BORDER = '#E5E7EB'
const TEXT_MAIN = '#111827'
const TEXT_MUTED = '#6B7280'

export default function NewAccountJournal() {
  const router = useRouter()
  const { currentCompany, currentFY, user } = useCompany()
  
  const [date, setDate] = useState(dayjs().format('YYYY-MM-DD'))
  const [notes, setNotes] = useState('')
  
  const [entries, setEntries] = useState([
    { id: 1, type: 'DR', ledger_id: '', amount: '', narration: '' },
    { id: 2, type: 'CR', ledger_id: '', amount: '', narration: '' },
    { id: 3, type: 'DR', ledger_id: '', amount: '', narration: '' },
    { id: 4, type: 'CR', ledger_id: '', amount: '', narration: '' }
  ])
  const [ledgers, setLedgers] = useState([])
  const [saving, setSaving] = useState(false)
  const tbodyRef = useRef(null)

  const totalDr = entries.reduce((sum, e) => sum + (e.type === 'DR' ? Number(e.amount) || 0 : 0), 0)
  const totalCr = entries.reduce((sum, e) => sum + (e.type === 'CR' ? Number(e.amount) || 0 : 0), 0)
  const difference = Math.abs(totalDr - totalCr)
  const isBalanced = difference < 0.01 && totalDr > 0

  useEffect(() => {
    if (currentCompany && currentFY) fetchLedgers()
  }, [currentCompany, currentFY])

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault()
        if (isBalanced && !saving) handleSave()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [isBalanced, saving, entries])

  const fetchLedgers = async () => {
    try {
      const res = await demoFetch(`/api/ledgers?company_id=${currentCompany.id}&fy_id=${currentFY.id}`)
      const data = await res.json()
      if (res.ok) setLedgers(data.data)
    } catch (err) {}
  }

  const addRow = () => {
    setEntries(prev => [...prev, { id: Date.now(), type: 'DR', ledger_id: '', amount: '', narration: '' }])
  }

  const removeRow = (id) => {
    if (entries.length <= 2) return
    setEntries(entries.filter(e => e.id !== id))
  }

  const updateEntry = (id, field, value) => {
    setEntries(prev => prev.map(e => e.id === id ? { ...e, [field]: value } : e))
  }

  // --- Keyboard Matrix Logic ---
  const MAX_COL = 4 // cols: 0=Type, 1=Account, 2=Debit, 3=Credit, 4=Narration

  const focusCell = (r, c) => {
    if (!tbodyRef.current) return
    const rowEl = tbodyRef.current.children[r]
    if (!rowEl) return
    const input = rowEl.querySelector(`[data-col="${c}"]`)
    if (input && !input.disabled && !input.readOnly) {
      input.focus()
      if (input.tagName === 'INPUT') setTimeout(() => input.select(), 0)
    } else if (input && (input.disabled || input.readOnly)) {
      if (c === 2) focusCell(r, 3)
      else if (c === 3) focusCell(r, 4)
    }
  }

  const handleGridKeyDown = (e, rIdx, cIdx) => {
    const isSelect = e.target.tagName.toLowerCase() === 'select'
    if (e.altKey) return

    if (e.key === 'ArrowDown') {
      e.preventDefault()
      focusCell(rIdx + 1, cIdx)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      focusCell(rIdx - 1, cIdx)
    } else if (e.key === 'ArrowRight') {
      if (isSelect || (e.target.selectionEnd === e.target.value.length)) {
        e.preventDefault()
        focusCell(rIdx, cIdx + 1)
      }
    } else if (e.key === 'ArrowLeft') {
      if (isSelect || (e.target.selectionStart === 0)) {
        e.preventDefault()
        focusCell(rIdx, cIdx - 1)
      }
    } else if (e.key === 'Enter') {
      e.preventDefault()
      if (cIdx === MAX_COL && rIdx === entries.length - 1) {
        addRow()
        setTimeout(() => focusCell(rIdx + 1, 0), 50)
      } else if (cIdx === MAX_COL) {
        focusCell(rIdx + 1, 0)
      } else {
        focusCell(rIdx, cIdx + 1)
      }
    } else if (e.key === 'Backspace' && e.target.value === '') {
      if (cIdx > 0) {
        e.preventDefault()
        focusCell(rIdx, cIdx - 1)
      }
    }
  }

  const handleSave = async () => {
    if (!isBalanced) return
    const validEntries = entries.filter(e => e.ledger_id && Number(e.amount) > 0)
    if (validEntries.length < 2) {
      alert("Please enter at least one Debit and one Credit.")
      return
    }
    
    const vDr = validEntries.reduce((s, e) => s + (e.type === 'DR' ? Number(e.amount) : 0), 0)
    const vCr = validEntries.reduce((s, e) => s + (e.type === 'CR' ? Number(e.amount) : 0), 0)
    if (Math.abs(vDr - vCr) > 0.01) {
      alert("The entered amounts do not balance.")
      return
    }

    setSaving(true)
    try {
      const res = await demoFetch('/api/journal/account', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          company_id: currentCompany.id, fy_id: currentFY.id, created_by: user.id, date, notes,
          entries: validEntries.map(e => ({ ledger_id: e.ledger_id, type: e.type, amount: e.amount, narration: e.narration }))
        })
      })
      if (res.ok) router.push('/journal/account')
      else { alert((await res.json()).error); setSaving(false) }
    } catch (err) { console.error(err); setSaving(false) }
  }

  const fmt = n => new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n || 0)

  // -- UI Styles --
  const cellStyle = {
    padding: '0', 
    position: 'relative',
    borderRight: `1px solid ${BORDER}`,
    borderBottom: `1px solid ${BORDER}`,
    background: '#fff'
  }
  const inputStyle = {
    width: '100%', height: 36, padding: '0 12px', border: 'none', borderRadius: 0, 
    fontSize: 13, color: TEXT_MAIN, outline: 'none', background: 'transparent',
    boxShadow: 'inset 0 0 0 transparent'
  }
  
  const handleFocus = (e) => {
    e.target.style.boxShadow = `inset 0 0 0 2px ${PRIMARY}`
    e.target.style.zIndex = '10'
    e.target.style.background = '#fff'
  }
  const handleBlur = (e) => {
    e.target.style.boxShadow = 'inset 0 0 0 transparent'
    e.target.style.zIndex = '1'
    e.target.style.background = 'transparent'
  }

  return (
    <div style={{ display:'flex', flexDirection:'column', height:'100%', overflow:'hidden', background:'#F9FAFB', fontFamily:'Inter, sans-serif' }}>
      
      {/* 1. App Header */}
      <div style={{ height: 56, display:'flex', alignItems:'center', justifyContent:'space-between', padding:'0 24px', background:'#fff', borderBottom:`1px solid ${BORDER}`, flexShrink: 0 }}>
        <div style={{ display:'flex', alignItems:'center', gap:12 }}>
          <button onClick={() => router.back()} style={{ background:'transparent', border:'1px solid #E5E7EB', borderRadius:4, width:28, height:28, display:'flex', alignItems:'center', justifyContent:'center', cursor:'pointer', color:TEXT_MUTED }}>
            <ChevronLeft size={16} />
          </button>
          <div style={{ fontSize:15, fontWeight:600, color:TEXT_MAIN }}>Journal Entry</div>
        </div>
        <div style={{ display:'flex', alignItems:'center', gap:12 }}>
          <button onClick={() => router.back()} disabled={saving} style={{ padding:'6px 16px', background:'transparent', color:TEXT_MUTED, border:'none', fontSize:13, fontWeight:500, cursor:saving?'not-allowed':'pointer' }}>
            Discard
          </button>
          <button onClick={handleSave} disabled={saving || !isBalanced} style={{ padding:'6px 16px', background:isBalanced ? PRIMARY : '#D1D5DB', color:'#fff', border:'none', borderRadius:4, cursor:(saving || !isBalanced)?'not-allowed':'pointer', fontWeight:500, fontSize:13, display:'flex', alignItems:'center', gap:8 }}>
            <Save size={14} /> Save
            <kbd style={{ fontFamily:'monospace', fontSize:10, background:'rgba(255,255,255,0.2)', padding:'2px 4px', borderRadius:2, marginLeft:4 }}>Ctrl+Enter</kbd>
          </button>
        </div>
      </div>

      {/* 2. Document Header (Edge-to-edge) */}
      <div style={{ background:'#fff', borderBottom:`1px solid ${BORDER}`, padding:'16px 24px', display:'flex', gap:32, flexShrink: 0 }}>
        <div style={{ width: 160 }}>
          <label style={{ display:'block', fontSize:11, fontWeight:600, color:TEXT_MUTED, marginBottom:6 }}>Date</label>
          <input type="date" value={date} onChange={e => setDate(e.target.value)} autoFocus
            style={{ width:'100%', height:34, padding:'0 10px', border:`1px solid ${BORDER}`, borderRadius:4, fontSize:13, color:TEXT_MAIN, outline:'none', background:'#fff' }}
            onFocus={e=>{e.target.style.borderColor=PRIMARY; e.target.style.boxShadow=`0 0 0 1px ${PRIMARY}`}} 
            onBlur={e=>{e.target.style.borderColor=BORDER; e.target.style.boxShadow='none'}} />
        </div>
        <div style={{ flex: 1, maxWidth: 600 }}>
          <label style={{ display:'block', fontSize:11, fontWeight:600, color:TEXT_MUTED, marginBottom:6 }}>Narration</label>
          <input type="text" value={notes} onChange={e => setNotes(e.target.value)} placeholder="Journal description..."
            style={{ width:'100%', height:34, padding:'0 10px', border:`1px solid ${BORDER}`, borderRadius:4, fontSize:13, color:TEXT_MAIN, outline:'none', background:'#fff' }}
            onFocus={e=>{e.target.style.borderColor=PRIMARY; e.target.style.boxShadow=`0 0 0 1px ${PRIMARY}`}} 
            onBlur={e=>{e.target.style.borderColor=BORDER; e.target.style.boxShadow='none'}} />
        </div>
      </div>

      {/* 3. Main Grid Area */}
      <div style={{ flex:1, overflowY:'auto', background:'#F9FAFB', padding:'24px' }}>
        
        {/* The Grid */}
        <div style={{ background:'#fff', border:`1px solid ${BORDER}`, borderRadius:6, boxShadow:'0 1px 2px rgba(0,0,0,0.05)', overflow:'hidden' }}>
          <table style={{ width:'100%', borderCollapse:'collapse', tableLayout:'fixed' }}>
            <colgroup>
              <col style={{width:40}}/>
              <col style={{width:90}}/>
              <col style={{width:300}}/>
              <col style={{width:140}}/>
              <col style={{width:140}}/>
              <col/>
              <col style={{width:48}}/>
            </colgroup>
            <thead>
              <tr style={{ background:'#F3F4F6' }}>
                <th style={{ padding:'0', borderRight:`1px solid ${BORDER}`, borderBottom:`1px solid ${BORDER}` }}></th>
                <th style={{ padding:'10px 12px', textAlign:'left', fontSize:12, fontWeight:600, color:TEXT_MUTED, borderRight:`1px solid ${BORDER}`, borderBottom:`1px solid ${BORDER}` }}>Type</th>
                <th style={{ padding:'10px 12px', textAlign:'left', fontSize:12, fontWeight:600, color:TEXT_MUTED, borderRight:`1px solid ${BORDER}`, borderBottom:`1px solid ${BORDER}` }}>Account</th>
                <th style={{ padding:'10px 12px', textAlign:'right', fontSize:12, fontWeight:600, color:TEXT_MUTED, borderRight:`1px solid ${BORDER}`, borderBottom:`1px solid ${BORDER}` }}>Debit</th>
                <th style={{ padding:'10px 12px', textAlign:'right', fontSize:12, fontWeight:600, color:TEXT_MUTED, borderRight:`1px solid ${BORDER}`, borderBottom:`1px solid ${BORDER}` }}>Credit</th>
                <th style={{ padding:'10px 12px', textAlign:'left', fontSize:12, fontWeight:600, color:TEXT_MUTED, borderRight:`1px solid ${BORDER}`, borderBottom:`1px solid ${BORDER}` }}>Narration</th>
                <th style={{ padding:'0', borderBottom:`1px solid ${BORDER}` }}></th>
              </tr>
            </thead>
            <tbody ref={tbodyRef}>
              {entries.map((entry, rIdx) => (
                <tr key={entry.id}>
                  <td style={{ ...cellStyle, textAlign:'center', color:'#D1D5DB' }}>
                    <GripVertical size={14} style={{ cursor:'grab', display:'inline-block' }} />
                  </td>
                  <td style={cellStyle}>
                    <select data-col="0" value={entry.type} onChange={e => updateEntry(entry.id, 'type', e.target.value)} onKeyDown={e => handleGridKeyDown(e, rIdx, 0)}
                      style={{ ...inputStyle, fontWeight:600, color: TEXT_MAIN, appearance:'none', cursor:'pointer' }}
                      onFocus={handleFocus} onBlur={handleBlur}>
                      <option value="DR">Dr</option>
                      <option value="CR">Cr</option>
                    </select>
                  </td>
                  <td style={cellStyle}>
                    <select data-col="1" value={entry.ledger_id} onChange={e => updateEntry(entry.id, 'ledger_id', e.target.value)} onKeyDown={e => handleGridKeyDown(e, rIdx, 1)}
                      style={{ ...inputStyle, fontWeight:500, appearance:'none', cursor:'pointer', color:entry.ledger_id ? TEXT_MAIN : '#9CA3AF' }}
                      onFocus={handleFocus} onBlur={handleBlur}>
                      <option value=""></option>
                      {ledgers.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
                    </select>
                  </td>
                  <td style={{ ...cellStyle, background:entry.type==='DR'?'#fff':'#F9FAFB' }}>
                    <input data-col="2" type="number" value={entry.type==='DR'?entry.amount:''} onChange={e => updateEntry(entry.id, 'amount', e.target.value)} readOnly={entry.type!=='DR'} onKeyDown={e => handleGridKeyDown(e, rIdx, 2)}
                      style={{ ...inputStyle, textAlign:'right', fontFamily:'monospace', fontWeight:500, color:entry.type==='DR'?TEXT_MAIN:'transparent' }}
                      onFocus={handleFocus} onBlur={handleBlur} />
                  </td>
                  <td style={{ ...cellStyle, background:entry.type==='CR'?'#fff':'#F9FAFB' }}>
                    <input data-col="3" type="number" value={entry.type==='CR'?entry.amount:''} onChange={e => updateEntry(entry.id, 'amount', e.target.value)} readOnly={entry.type!=='CR'} onKeyDown={e => handleGridKeyDown(e, rIdx, 3)}
                      style={{ ...inputStyle, textAlign:'right', fontFamily:'monospace', fontWeight:500, color:entry.type==='CR'?TEXT_MAIN:'transparent' }}
                      onFocus={handleFocus} onBlur={handleBlur} />
                  </td>
                  <td style={cellStyle}>
                    <input data-col="4" type="text" value={entry.narration} onChange={e => updateEntry(entry.id, 'narration', e.target.value)} onKeyDown={e => handleGridKeyDown(e, rIdx, 4)}
                      style={{ ...inputStyle }} onFocus={handleFocus} onBlur={handleBlur} />
                  </td>
                  <td style={{ ...cellStyle, textAlign:'center' }}>
                    <button tabIndex={-1} onClick={() => removeRow(entry.id)} disabled={entries.length <= 2}
                      style={{ background:'transparent', border:'none', color:entries.length <= 2 ? '#E5E7EB' : '#9CA3AF', cursor:entries.length <= 2 ? 'default' : 'pointer', padding:4 }}>
                      <Trash2 size={15} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          
          {/* Add Row helper */}
          <div style={{ padding:'8px 12px', background:'#fff', borderBottom:`1px solid ${BORDER}` }}>
            <button onClick={addRow} style={{ background:'transparent', border:'none', color:PRIMARY, fontSize:12, fontWeight:500, cursor:'pointer' }}>
              + Add Line
            </button>
          </div>
        </div>

      </div>

      {/* 4. Fixed Bottom Status Bar */}
      <div style={{ height: 64, background:'#fff', borderTop:`1px solid ${BORDER}`, display:'flex', alignItems:'center', padding:'0 24px', flexShrink: 0 }}>
        
        {/* Keyboard Hints */}
        <div style={{ flex:1, display:'flex', alignItems:'center', gap:16, fontSize:12, color:TEXT_MUTED }}>
          <span style={{ display:'flex', alignItems:'center', gap:6 }}><kbd style={{ padding:'2px 6px', background:'#F3F4F6', border:`1px solid ${BORDER}`, borderRadius:4, fontFamily:'monospace', color:TEXT_MAIN }}>↑↓←→</kbd> Move</span>
          <span style={{ display:'flex', alignItems:'center', gap:6 }}><kbd style={{ padding:'2px 6px', background:'#F3F4F6', border:`1px solid ${BORDER}`, borderRadius:4, fontFamily:'monospace', color:TEXT_MAIN }}>Enter</kbd> Next</span>
          <span style={{ display:'flex', alignItems:'center', gap:6 }}><kbd style={{ padding:'2px 6px', background:'#F3F4F6', border:`1px solid ${BORDER}`, borderRadius:4, fontFamily:'monospace', color:TEXT_MAIN }}>Alt+↓</kbd> Dropdown</span>
        </div>
        
        {/* Balance Status */}
        <div style={{ padding:'0 24px', display:'flex', alignItems:'center', borderRight:`1px solid ${BORDER}` }}>
          {isBalanced && totalDr > 0 ? (
            <div style={{ display:'flex', alignItems:'center', gap:6, color:'#059669', fontSize:13, fontWeight:500 }}>
              <Calculator size={15} /> Balanced
            </div>
          ) : (totalDr > 0 || totalCr > 0) ? (
            <div style={{ display:'flex', alignItems:'center', gap:6, color:'#DC2626', fontSize:13, fontWeight:500 }}>
              <AlertCircle size={15} /> Diff: {fmt(difference)}
            </div>
          ) : null}
        </div>

        {/* Totals */}
        <div style={{ display:'flex', gap:32, marginLeft: 24 }}>
          <div>
            <div style={{ fontSize:11, fontWeight:600, color:TEXT_MUTED, marginBottom:2 }}>Total Debit</div>
            <div style={{ fontFamily:'monospace', fontSize:16, fontWeight:600, color:TEXT_MAIN }}>{fmt(totalDr)}</div>
          </div>
          <div>
            <div style={{ fontSize:11, fontWeight:600, color:TEXT_MUTED, marginBottom:2 }}>Total Credit</div>
            <div style={{ fontFamily:'monospace', fontSize:16, fontWeight:600, color:TEXT_MAIN }}>{fmt(totalCr)}</div>
          </div>
        </div>

      </div>

    </div>
  )
}
