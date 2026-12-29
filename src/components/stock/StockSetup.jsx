'use client'

import { demoFetch } from '@/lib/demo/request';

import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { useCompany } from '@/context/CompanyContext'
import { ChevronLeft, Save, GripVertical, AlertCircle, Package, FileText, CheckCircle2 } from 'lucide-react'

const PRIMARY = '#2563EB' 
const BORDER = '#E5E7EB'
const TEXT_MAIN = '#111827'
const TEXT_MUTED = '#6B7280'
const BG_HEADER = '#F9FAFB'

export default function StockSetup({ initialTab = 'opening' }) {
  const router = useRouter()
  const { currentCompany } = useCompany()
  
  const [activeTab, setActiveTab] = useState(initialTab) // 'opening' or 'pricelist'
  
  const [openingItems, setOpeningItems] = useState([
    { id: 1, item_id: '', name: '', qty: '', rate: '', value: '' },
    { id: 2, item_id: '', name: '', qty: '', rate: '', value: '' },
    { id: 3, item_id: '', name: '', qty: '', rate: '', value: '' },
  ])
  
  const [priceListItems, setPriceListItems] = useState([
    { id: 1, item_id: '', name: '', std_cost: '', sales_price: '', min_sales_price: '' },
    { id: 2, item_id: '', name: '', std_cost: '', sales_price: '', min_sales_price: '' },
    { id: 3, item_id: '', name: '', std_cost: '', sales_price: '', min_sales_price: '' },
  ])

  const [availableItems, setAvailableItems] = useState([])
  const [saving, setSaving] = useState(false)
  const tbodyRef = useRef(null)

  useEffect(() => {
    if (currentCompany) fetchItems()
  }, [currentCompany])

  const fetchItems = async () => {
    try {
      const res = await demoFetch(`/api/stock-items?company_id=${currentCompany.id}`)
      const data = await res.json()
      if (res.ok) setAvailableItems(data.data)
    } catch (err) {}
  }

  // --- Keyboard Matrix Logic ---
  const MAX_COL = activeTab === 'opening' ? 2 : 3 

  const focusCell = (r, c) => {
    if (!tbodyRef.current) return
    const rowEl = tbodyRef.current.children[r]
    if (!rowEl) return
    const input = rowEl.querySelector(`[data-col="${c}"]`)
    if (input && !input.disabled && !input.readOnly) {
      input.focus()
      if (input.tagName === 'INPUT') setTimeout(() => input.select(), 0)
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
      const list = activeTab === 'opening' ? openingItems : priceListItems
      if (cIdx === MAX_COL && rIdx === list.length - 1) {
        addRow()
        setTimeout(() => focusCell(rIdx + 1, 0), 50)
      } else if (cIdx === MAX_COL) {
        focusCell(rIdx + 1, 0)
      } else {
        focusCell(rIdx, cIdx + 1)
      }
    }
  }

  const addRow = () => {
    if (activeTab === 'opening') {
      setOpeningItems(prev => [...prev, { id: Date.now(), item_id: '', name: '', qty: '', rate: '', value: '' }])
    } else {
      setPriceListItems(prev => [...prev, { id: Date.now(), item_id: '', name: '', std_cost: '', sales_price: '', min_sales_price: '' }])
    }
  }

  const updateItem = (id, field, value) => {
    if (activeTab === 'opening') {
      setOpeningItems(prev => prev.map(i => {
        if (i.id === id) {
          const updated = { ...i, [field]: value }
          if (field === 'qty' || field === 'rate') {
            updated.value = (Number(updated.qty || 0) * Number(updated.rate || 0)).toFixed(2)
          }
          if (field === 'item_id') {
            const match = availableItems.find(a => a.id === parseInt(value))
            updated.name = match ? match.name : ''
          }
          return updated
        }
        return i
      }))
    } else {
      setPriceListItems(prev => prev.map(i => {
        if (i.id === id) {
          const updated = { ...i, [field]: value }
          if (field === 'item_id') {
            const match = availableItems.find(a => a.id === parseInt(value))
            updated.name = match ? match.name : ''
          }
          return updated
        }
        return i
      }))
    }
  }

  const handleSave = async () => {
    setSaving(true)
    setTimeout(() => {
      alert("Changes saved successfully.")
      setSaving(false)
    }, 800)
  }

  // -- UI Styles --
  const cellStyle = {
    padding: '0', 
    position: 'relative',
    borderRight: `1px solid ${BORDER}`,
    borderBottom: `1px solid ${BORDER}`,
    background: '#fff'
  }
  const inputStyle = {
    width: '100%', height: 38, padding: '0 12px', border: 'none', borderRadius: 0, 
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

  const itemsList = activeTab === 'opening' ? openingItems : priceListItems
  const hasItems = itemsList.some(i => i.item_id !== '')

  return (
    <div style={{ display:'flex', flexDirection:'column', height:'100%', overflow:'hidden', background:'#fff', fontFamily:'Inter, sans-serif' }}>
      
      {/* 1. App Header */}
      <div style={{ height: 56, display:'flex', alignItems:'center', justifyContent:'space-between', padding:'0 24px', background:'#fff', borderBottom:`1px solid ${BORDER}`, flexShrink: 0 }}>
        <div style={{ display:'flex', alignItems:'center', gap:12 }}>
          <button onClick={() => router.back()} style={{ background:'transparent', border:`1px solid ${BORDER}`, borderRadius:4, width:28, height:28, display:'flex', alignItems:'center', justifyContent:'center', cursor:'pointer', color:TEXT_MUTED }}>
            <ChevronLeft size={16} />
          </button>
          <div style={{ fontSize:15, fontWeight:600, color:TEXT_MAIN }}>Stock Master Data Setup</div>
        </div>
        <div style={{ display:'flex', alignItems:'center', gap:12 }}>
          <button onClick={handleSave} disabled={saving} style={{ padding:'6px 16px', background:PRIMARY, color:'#fff', border:'none', borderRadius:4, cursor:saving?'not-allowed':'pointer', fontWeight:500, fontSize:13, display:'flex', alignItems:'center', gap:8 }}>
            <Save size={14} /> {saving ? 'Saving...' : 'Save Configuration'}
          </button>
        </div>
      </div>

      {/* 2. Full-Width Nav Tabs */}
      <div style={{ display:'flex', background: BG_HEADER, borderBottom:`1px solid ${BORDER}`, padding:'0 24px', flexShrink: 0 }}>
        <button onClick={() => { setActiveTab('opening'); router.replace('/stock/opening') }} 
          style={{ padding:'14px 24px', background:'transparent', border:'none', borderBottom: activeTab === 'opening' ? `2px solid ${PRIMARY}` : '2px solid transparent', color: activeTab === 'opening' ? PRIMARY : TEXT_MUTED, fontSize:13, fontWeight:600, cursor:'pointer', display:'flex', alignItems:'center', gap:8, opacity: activeTab === 'opening' ? 1 : 0.7 }}>
          <Package size={16} /> Opening Stock Entries
        </button>
        <button onClick={() => { setActiveTab('pricelist'); router.replace('/stock/pricelist') }} 
          style={{ padding:'14px 24px', background:'transparent', border:'none', borderBottom: activeTab === 'pricelist' ? `2px solid ${PRIMARY}` : '2px solid transparent', color: activeTab === 'pricelist' ? PRIMARY : TEXT_MUTED, fontSize:13, fontWeight:600, cursor:'pointer', display:'flex', alignItems:'center', gap:8, opacity: activeTab === 'pricelist' ? 1 : 0.7 }}>
          <FileText size={16} /> Standard Price List
        </button>
      </div>

      {/* 3. Main Grid Area (Edge-to-Edge) */}
      <div style={{ flex:1, overflowY:'auto', background:'#fff' }}>
        <table style={{ width:'100%', borderCollapse:'collapse', tableLayout:'fixed' }}>
          <colgroup>
            <col style={{width:48}}/>
            <col style={{width:320}}/>
            {activeTab === 'opening' ? (
              <>
                <col style={{width:200}}/>
                <col style={{width:200}}/>
                <col/>
              </>
            ) : (
              <>
                <col style={{width:200}}/>
                <col style={{width:200}}/>
                <col style={{width:200}}/>
                <col/>
              </>
            )}
          </colgroup>
          <thead>
            <tr style={{ background: BG_HEADER }}>
              <th style={{ padding:'0', borderRight:`1px solid ${BORDER}`, borderBottom:`1px solid ${BORDER}` }}></th>
              <th style={{ padding:'12px 16px', textAlign:'left', fontSize:12, fontWeight:600, color:TEXT_MUTED, borderRight:`1px solid ${BORDER}`, borderBottom:`1px solid ${BORDER}` }}>Item Code / Name</th>
              {activeTab === 'opening' ? (
                <>
                  <th style={{ padding:'12px 16px', textAlign:'right', fontSize:12, fontWeight:600, color:TEXT_MUTED, borderRight:`1px solid ${BORDER}`, borderBottom:`1px solid ${BORDER}` }}>Opening Quantity</th>
                  <th style={{ padding:'12px 16px', textAlign:'right', fontSize:12, fontWeight:600, color:TEXT_MUTED, borderRight:`1px solid ${BORDER}`, borderBottom:`1px solid ${BORDER}` }}>Valuation Rate</th>
                  <th style={{ padding:'12px 16px', textAlign:'right', fontSize:12, fontWeight:600, color:TEXT_MUTED, borderBottom:`1px solid ${BORDER}` }}>Total Value</th>
                </>
              ) : (
                <>
                  <th style={{ padding:'12px 16px', textAlign:'right', fontSize:12, fontWeight:600, color:TEXT_MUTED, borderRight:`1px solid ${BORDER}`, borderBottom:`1px solid ${BORDER}` }}>Standard Cost</th>
                  <th style={{ padding:'12px 16px', textAlign:'right', fontSize:12, fontWeight:600, color:TEXT_MUTED, borderRight:`1px solid ${BORDER}`, borderBottom:`1px solid ${BORDER}` }}>Selling Price</th>
                  <th style={{ padding:'12px 16px', textAlign:'right', fontSize:12, fontWeight:600, color:TEXT_MUTED, borderRight:`1px solid ${BORDER}`, borderBottom:`1px solid ${BORDER}` }}>Min Selling Price</th>
                  <th style={{ padding:'12px 16px', textAlign:'left', fontSize:12, fontWeight:600, color:TEXT_MUTED, borderBottom:`1px solid ${BORDER}` }}></th>
                </>
              )}
            </tr>
          </thead>
          <tbody ref={tbodyRef}>
            {itemsList.map((row, rIdx) => (
              <tr key={row.id}>
                <td style={{ ...cellStyle, textAlign:'center', color:'#D1D5DB' }}>
                  <GripVertical size={14} style={{ cursor:'grab', display:'inline-block' }} />
                </td>
                <td style={cellStyle}>
                  <select data-col="0" value={row.item_id} onChange={e => updateItem(row.id, 'item_id', e.target.value)} onKeyDown={e => handleGridKeyDown(e, rIdx, 0)}
                    style={{ ...inputStyle, fontWeight:500, appearance:'none', cursor:'pointer', color:row.item_id ? TEXT_MAIN : '#9CA3AF' }}
                    onFocus={handleFocus} onBlur={handleBlur}>
                    <option value="">Select item...</option>
                    {availableItems.map(i => <option key={i.id} value={i.id}>{i.name}</option>)}
                  </select>
                </td>
                {activeTab === 'opening' ? (
                  <>
                    <td style={cellStyle}>
                      <input data-col="1" type="number" value={row.qty} onChange={e => updateItem(row.id, 'qty', e.target.value)} onKeyDown={e => handleGridKeyDown(e, rIdx, 1)} placeholder="0.00"
                        style={{ ...inputStyle, textAlign:'right', fontFamily:'monospace', fontWeight:500, color:TEXT_MAIN }} onFocus={handleFocus} onBlur={handleBlur} />
                    </td>
                    <td style={cellStyle}>
                      <input data-col="2" type="number" value={row.rate} onChange={e => updateItem(row.id, 'rate', e.target.value)} onKeyDown={e => handleGridKeyDown(e, rIdx, 2)} placeholder="0.00"
                        style={{ ...inputStyle, textAlign:'right', fontFamily:'monospace', fontWeight:500, color:TEXT_MAIN }} onFocus={handleFocus} onBlur={handleBlur} />
                    </td>
                    <td style={{ ...cellStyle, background: BG_HEADER, borderRight:'none' }}>
                      <div style={{ display:'flex', alignItems:'center', justifyContent:'flex-end', height:'100%', padding:'0 16px', fontSize:14, fontFamily:'monospace', fontWeight:600, color:TEXT_MAIN }}>
                        {row.value || '0.00'}
                      </div>
                    </td>
                  </>
                ) : (
                  <>
                    <td style={cellStyle}>
                      <input data-col="1" type="number" value={row.std_cost} onChange={e => updateItem(row.id, 'std_cost', e.target.value)} onKeyDown={e => handleGridKeyDown(e, rIdx, 1)} placeholder="0.00"
                        style={{ ...inputStyle, textAlign:'right', fontFamily:'monospace', fontWeight:500, color:TEXT_MAIN }} onFocus={handleFocus} onBlur={handleBlur} />
                    </td>
                    <td style={cellStyle}>
                      <input data-col="2" type="number" value={row.sales_price} onChange={e => updateItem(row.id, 'sales_price', e.target.value)} onKeyDown={e => handleGridKeyDown(e, rIdx, 2)} placeholder="0.00"
                        style={{ ...inputStyle, textAlign:'right', fontFamily:'monospace', fontWeight:500, color:TEXT_MAIN }} onFocus={handleFocus} onBlur={handleBlur} />
                    </td>
                    <td style={cellStyle}>
                      <input data-col="3" type="number" value={row.min_sales_price} onChange={e => updateItem(row.id, 'min_sales_price', e.target.value)} onKeyDown={e => handleGridKeyDown(e, rIdx, 3)} placeholder="0.00"
                        style={{ ...inputStyle, textAlign:'right', fontFamily:'monospace', fontWeight:500, color:TEXT_MAIN }} onFocus={handleFocus} onBlur={handleBlur} />
                    </td>
                    <td style={{ ...cellStyle, background: BG_HEADER, borderRight:'none' }}></td>
                  </>
                )}
              </tr>
            ))}
          </tbody>
        </table>
        
        {/* Add Row helper */}
        <div style={{ padding:'8px 16px', borderBottom:`1px solid ${BORDER}` }}>
          <button onClick={addRow} style={{ background:'transparent', border:'none', color:PRIMARY, fontSize:12, fontWeight:600, cursor:'pointer' }}>
            + Add Another Line
          </button>
        </div>
      </div>

      {/* 4. Fixed Status Bar */}
      <div style={{ height: 48, background:'#fff', borderTop:`1px solid ${BORDER}`, display:'flex', alignItems:'center', padding:'0 24px', flexShrink: 0 }}>
        {hasItems ? (
          <div style={{ display:'flex', alignItems:'center', gap:8, color:'#059669', fontSize:13, fontWeight:500 }}>
            <CheckCircle2 size={16} /> Ready to save
          </div>
        ) : (
          <div style={{ color:TEXT_MUTED, fontSize:13, fontWeight:500 }}>Select items to configure setup</div>
        )}
      </div>

    </div>
  )
}
