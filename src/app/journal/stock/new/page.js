'use client'

import { demoFetch } from '@/lib/demo/request';

import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { useCompany } from '@/context/CompanyContext'
import { ChevronLeft, Save, GripVertical, AlertCircle, Package, Trash2 } from 'lucide-react'
import dayjs from 'dayjs'

const PRIMARY = '#2563EB' // Professional Blue
const BORDER = '#E5E7EB'
const TEXT_MAIN = '#111827'
const TEXT_MUTED = '#6B7280'

const SITUATIONS = [
  { id: 'DAMAGED', label: 'Damaged Goods', type: 'OUT' },
  { id: 'FOUND_EXTRA', label: 'Found Extra', type: 'IN' },
  { id: 'OPENING', label: 'Opening Stock', type: 'IN' },
  { id: 'TRANSFER_OUT', label: 'Transfer Out', type: 'OUT' },
  { id: 'TRANSFER_IN', label: 'Transfer In', type: 'IN' },
  { id: 'CORRECTION', label: 'Manual Count Correction', type: 'CUSTOM' }
]

export default function NewStockJournal() {
  const router = useRouter()
  const { currentCompany, currentFY, user } = useCompany()
  
  const [situation, setSituation] = useState(SITUATIONS[5])
  const [date, setDate] = useState(dayjs().format('YYYY-MM-DD'))
  const [notes, setNotes] = useState('')
  
  const [items, setItems] = useState([
    { id: 1, item_id: '', name: '', unit: '', current_stock: 0, type: 'IN', qty: '' },
    { id: 2, item_id: '', name: '', unit: '', current_stock: 0, type: 'OUT', qty: '' }
  ])
  const [availableItems, setAvailableItems] = useState([])
  const [saving, setSaving] = useState(false)
  const tbodyRef = useRef(null)

  useEffect(() => {
    if (currentCompany) fetchItems()
  }, [currentCompany])

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault()
        if (items.some(i => i.item_id && i.qty > 0) && !saving) handleSave()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [items, saving])

  const fetchItems = async () => {
    try {
      const res = await demoFetch(`/api/stock-items?company_id=${currentCompany.id}`)
      const data = await res.json()
      if (res.ok) setAvailableItems(data.data)
    } catch (err) {}
  }

  const handleSituationChange = (e) => {
    const sit = SITUATIONS.find(s => s.id === e.target.value)
    setSituation(sit)
    if (sit.type !== 'CUSTOM') {
      setItems(items.map(i => ({ ...i, type: sit.type })))
    }
  }

  const addRow = () => {
    const defaultType = situation.type === 'CUSTOM' ? 'IN' : situation.type
    setItems(prev => [...prev, { id: Date.now(), item_id: '', name: '', unit: '', current_stock: 0, type: defaultType, qty: '' }])
  }

  const removeRow = (id) => {
    if (items.length <= 1) return
    setItems(items.filter(i => i.id !== id))
  }

  const updateItemSelect = (id, itemId) => {
    if (!itemId) {
      setItems(prev => prev.map(i => i.id === id ? { ...i, item_id: '', name: '', unit: '', current_stock: 0 } : i))
      return
    }
    const stockItem = availableItems.find(i => i.id === parseInt(itemId))
    setItems(prev => prev.map(i => i.id === id ? { ...i, item_id: stockItem.id, name: stockItem.name, unit: stockItem.unit?.symbol || '', current_stock: stockItem.current_stock } : i))
  }

  const updateEntry = (id, field, value) => {
    setItems(prev => prev.map(i => i.id === id ? { ...i, [field]: value } : i))
  }

  // --- Keyboard Matrix Logic ---
  const MAX_COL = 2 // cols: 0=Item, 1=Type (if custom), 2=Qty

  const focusCell = (r, c) => {
    if (!tbodyRef.current) return
    const rowEl = tbodyRef.current.children[r]
    if (!rowEl) return
    const input = rowEl.querySelector(`[data-col="${c}"]`)
    if (input && !input.disabled && !input.readOnly) {
      input.focus()
      if (input.tagName === 'INPUT') setTimeout(() => input.select(), 0)
    } else if (input && (input.disabled || input.readOnly)) {
      if (c === 1) focusCell(r, 2)
      else if (c === 2) focusCell(r, 3)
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
      if (cIdx === MAX_COL && rIdx === items.length - 1) {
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
    const validItems = items.filter(i => i.item_id && Number(i.qty) > 0)
    if (validItems.length === 0) {
      alert("Please enter at least one valid item with a quantity greater than zero.")
      return
    }
    setSaving(true)
    try {
      const res = await demoFetch('/api/journal/stock', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          company_id: currentCompany.id, fy_id: currentFY.id, created_by: user.id, date,
          notes: notes || situation.label, situation: situation.label,
          items: validItems.map(i => ({ item_id: i.item_id, qty: i.qty, type: i.type }))
        })
      })
      if (res.ok) router.push('/journal/stock')
      else { alert((await res.json()).error); setSaving(false) }
    } catch (err) { console.error(err); setSaving(false) }
  }

  const totalIn = items.filter(i => i.type === 'IN').reduce((s, i) => s + Number(i.qty || 0), 0)
  const totalOut = items.filter(i => i.type === 'OUT').reduce((s, i) => s + Number(i.qty || 0), 0)
  const hasItems = items.some(i => i.item_id && Number(i.qty) > 0)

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
          <div style={{ fontSize:15, fontWeight:600, color:TEXT_MAIN }}>Stock Journal Adjustment</div>
        </div>
        <div style={{ display:'flex', alignItems:'center', gap:12 }}>
          <button onClick={() => router.back()} disabled={saving} style={{ padding:'6px 16px', background:'transparent', color:TEXT_MUTED, border:'none', fontSize:13, fontWeight:500, cursor:saving?'not-allowed':'pointer' }}>
            Discard
          </button>
          <button onClick={handleSave} disabled={saving || !hasItems} style={{ padding:'6px 16px', background:hasItems ? PRIMARY : '#D1D5DB', color:'#fff', border:'none', borderRadius:4, cursor:(saving || !hasItems)?'not-allowed':'pointer', fontWeight:500, fontSize:13, display:'flex', alignItems:'center', gap:8 }}>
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
        <div style={{ width: 220 }}>
          <label style={{ display:'block', fontSize:11, fontWeight:600, color:TEXT_MUTED, marginBottom:6 }}>Adjustment Type</label>
          <select value={situation.id} onChange={handleSituationChange}
            style={{ width:'100%', height:34, padding:'0 10px', border:`1px solid ${BORDER}`, borderRadius:4, fontSize:13, color:TEXT_MAIN, outline:'none', background:'#fff', cursor:'pointer' }}
            onFocus={e=>{e.target.style.borderColor=PRIMARY; e.target.style.boxShadow=`0 0 0 1px ${PRIMARY}`}} 
            onBlur={e=>{e.target.style.borderColor=BORDER; e.target.style.boxShadow='none'}}>
            {SITUATIONS.map(sit => (
              <option key={sit.id} value={sit.id}>{sit.label} {sit.type!=='CUSTOM'?`(${sit.type})`:''}</option>
            ))}
          </select>
        </div>
        <div style={{ flex: 1, maxWidth: 600 }}>
          <label style={{ display:'block', fontSize:11, fontWeight:600, color:TEXT_MUTED, marginBottom:6 }}>Notes / Reference</label>
          <input type="text" value={notes} onChange={e => setNotes(e.target.value)} placeholder="Adjustment details..."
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
              <col style={{width:320}}/>
              {situation.type === 'CUSTOM' && <col style={{width:130}}/>}
              <col style={{width:160}}/>
              <col style={{width:160}}/>
              <col/>
              <col style={{width:48}}/>
            </colgroup>
            <thead>
              <tr style={{ background:'#F3F4F6' }}>
                <th style={{ padding:'0', borderRight:`1px solid ${BORDER}`, borderBottom:`1px solid ${BORDER}` }}></th>
                <th style={{ padding:'10px 12px', textAlign:'left', fontSize:12, fontWeight:600, color:TEXT_MUTED, borderRight:`1px solid ${BORDER}`, borderBottom:`1px solid ${BORDER}` }}>Item</th>
                {situation.type === 'CUSTOM' && <th style={{ padding:'10px 12px', textAlign:'left', fontSize:12, fontWeight:600, color:TEXT_MUTED, borderRight:`1px solid ${BORDER}`, borderBottom:`1px solid ${BORDER}` }}>Type</th>}
                <th style={{ padding:'10px 12px', textAlign:'right', fontSize:12, fontWeight:600, color:TEXT_MUTED, borderRight:`1px solid ${BORDER}`, borderBottom:`1px solid ${BORDER}` }}>Current Stock</th>
                <th style={{ padding:'10px 12px', textAlign:'right', fontSize:12, fontWeight:600, color:TEXT_MUTED, borderRight:`1px solid ${BORDER}`, borderBottom:`1px solid ${BORDER}` }}>Adj. Qty</th>
                <th style={{ padding:'10px 12px', textAlign:'right', fontSize:12, fontWeight:600, color:TEXT_MUTED, borderRight:`1px solid ${BORDER}`, borderBottom:`1px solid ${BORDER}` }}>New Stock</th>
                <th style={{ padding:'0', borderBottom:`1px solid ${BORDER}` }}></th>
              </tr>
            </thead>
            <tbody ref={tbodyRef}>
              {items.map((item, rIdx) => {
                const current = Number(item.current_stock)
                const adjustment = Number(item.qty || 0)
                const newStock = item.type === 'IN' ? current + adjustment : current - adjustment

                return (
                  <tr key={item.id}>
                    <td style={{ ...cellStyle, textAlign:'center', color:'#D1D5DB' }}>
                      <GripVertical size={14} style={{ cursor:'grab', display:'inline-block' }} />
                    </td>
                    <td style={cellStyle}>
                      <select data-col="0" value={item.item_id} onChange={e => updateItemSelect(item.id, e.target.value)} onKeyDown={e => handleGridKeyDown(e, rIdx, 0)}
                        style={{ ...inputStyle, fontWeight:500, appearance:'none', cursor:'pointer', color:item.item_id ? TEXT_MAIN : '#9CA3AF' }}
                        onFocus={handleFocus} onBlur={handleBlur}>
                        <option value=""></option>
                        {availableItems.map(i => <option key={i.id} value={i.id}>{i.name}</option>)}
                      </select>
                    </td>
                    {situation.type === 'CUSTOM' && (
                      <td style={cellStyle}>
                        <select data-col="1" value={item.type} onChange={e => updateEntry(item.id, 'type', e.target.value)} onKeyDown={e => handleGridKeyDown(e, rIdx, 1)}
                          style={{ ...inputStyle, fontWeight:600, color:TEXT_MAIN, appearance:'none', cursor:'pointer' }}
                          onFocus={handleFocus} onBlur={handleBlur}>
                          <option value="IN">IN (+)</option>
                          <option value="OUT">OUT (-)</option>
                        </select>
                      </td>
                    )}
                    <td style={{ ...cellStyle, background:'#F9FAFB' }}>
                      <div style={{ display:'flex', alignItems:'center', justifyContent:'flex-end', height:'100%', padding:'0 12px', fontSize:13, fontFamily:'monospace', color:TEXT_MUTED }}>
                        {current.toFixed(2)} <span style={{fontSize:11, marginLeft:4}}>{item.unit}</span>
                      </div>
                    </td>
                    <td style={cellStyle}>
                      <input data-col="2" type="number" value={item.qty} onChange={e => updateEntry(item.id, 'qty', e.target.value)} onKeyDown={e => handleGridKeyDown(e, rIdx, 2)} placeholder="0.00"
                        style={{ ...inputStyle, textAlign:'right', fontFamily:'monospace', fontWeight:600, color:TEXT_MAIN }}
                        onFocus={handleFocus} onBlur={handleBlur} />
                    </td>
                    <td style={{ ...cellStyle, background:'#F9FAFB' }}>
                      <div style={{ display:'flex', alignItems:'center', justifyContent:'flex-end', height:'100%', padding:'0 12px', fontSize:14, fontFamily:'monospace', fontWeight:600, color:TEXT_MAIN }}>
                        {newStock.toFixed(2)} <span style={{fontSize:11, color:TEXT_MUTED, marginLeft:4, fontWeight:400}}>{item.unit}</span>
                      </div>
                    </td>
                    <td style={{ ...cellStyle, textAlign:'center' }}>
                      <button tabIndex={-1} onClick={() => removeRow(item.id)} disabled={items.length <= 1}
                        style={{ background:'transparent', border:'none', color:items.length <= 1 ? '#E5E7EB' : '#9CA3AF', cursor:items.length <= 1 ? 'default' : 'pointer', padding:4 }}>
                        <Trash2 size={15} />
                      </button>
                    </td>
                  </tr>
                )
              })}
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
        
        {/* Status */}
        <div style={{ padding:'0 24px', display:'flex', alignItems:'center', borderRight:`1px solid ${BORDER}` }}>
          {hasItems ? (
            <div style={{ display:'flex', alignItems:'center', gap:6, color:'#059669', fontSize:13, fontWeight:500 }}>
              <Package size={15} /> Ready
            </div>
          ) : null}
        </div>

        {/* Totals */}
        <div style={{ display:'flex', gap:32, marginLeft: 24 }}>
          <div>
            <div style={{ fontSize:11, fontWeight:600, color:TEXT_MUTED, marginBottom:2 }}>Total Stock In</div>
            <div style={{ fontFamily:'monospace', fontSize:16, fontWeight:600, color:TEXT_MAIN }}>+{fmt(totalIn)}</div>
          </div>
          <div>
            <div style={{ fontSize:11, fontWeight:600, color:TEXT_MUTED, marginBottom:2 }}>Total Stock Out</div>
            <div style={{ fontFamily:'monospace', fontSize:16, fontWeight:600, color:TEXT_MAIN }}>-{fmt(totalOut)}</div>
          </div>
        </div>

      </div>

    </div>
  )
}
