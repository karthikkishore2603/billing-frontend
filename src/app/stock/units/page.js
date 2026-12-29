'use client'

import { useState } from 'react'
import { Plus, Search, Edit2, Trash2, X, Scale, ArrowRight } from 'lucide-react'

const PRIMARY = '#2563EB'
const BORDER = '#E5E7EB'
const TEXT_MAIN = '#111827'
const TEXT_MUTED = '#6B7280'
const BG_HEADER = '#F9FAFB'

export default function UnitsOfMeasurePage() {
  const [units, setUnits] = useState([
    { id: 1, symbol: 'PCS', formal_name: 'Pieces', decimal_places: 0 },
    { id: 2, symbol: 'KG', formal_name: 'Kilograms', decimal_places: 2 },
    { id: 3, symbol: 'LTR', formal_name: 'Liters', decimal_places: 2 },
  ])
  const [search, setSearch] = useState('')
  
  // Drawer state
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [formData, setFormData] = useState({ symbol: '', formal_name: '', decimal_places: 0 })

  const filteredUnits = units.filter(u => u.symbol.toLowerCase().includes(search.toLowerCase()) || u.formal_name.toLowerCase().includes(search.toLowerCase()))

  const openDrawer = (unit = null) => {
    if (unit) {
      setEditingId(unit.id)
      setFormData({ symbol: unit.symbol, formal_name: unit.formal_name, decimal_places: unit.decimal_places })
    } else {
      setEditingId(null)
      setFormData({ symbol: '', formal_name: '', decimal_places: 0 })
    }
    setDrawerOpen(true)
  }

  const closeDrawer = () => {
    setDrawerOpen(false)
    setEditingId(null)
    setFormData({ symbol: '', formal_name: '', decimal_places: 0 })
  }

  const handleSave = () => {
    if (!formData.symbol.trim()) return alert('Symbol is required')
    
    if (editingId) {
      setUnits(units.map(u => u.id === editingId ? { ...u, ...formData } : u))
    } else {
      setUnits([...units, { id: Date.now(), ...formData }])
    }
    closeDrawer()
  }

  const handleDelete = (id) => {
    if (confirm('Are you sure you want to delete this unit?')) {
      setUnits(units.filter(u => u.id !== id))
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', background: '#fff', fontFamily: 'Inter, sans-serif' }}>
      
      {/* Header Area */}
      <div style={{ height: 64, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 24px', borderBottom: `1px solid ${BORDER}`, flexShrink: 0, background: '#fff' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 32, height: 32, background: '#EFF6FF', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', color: PRIMARY }}>
            <Scale size={18} />
          </div>
          <div>
            <div style={{ fontSize: 16, fontWeight: 600, color: TEXT_MAIN }}>Units of Measure</div>
            <div style={{ fontSize: 13, color: TEXT_MUTED, marginTop: 2 }}>Manage UoMs and decimal precision</div>
          </div>
        </div>
        
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <div style={{ position: 'relative' }}>
            <Search size={14} color={TEXT_MUTED} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)' }} />
            <input 
              type="text" 
              placeholder="Search units..." 
              value={search}
              onChange={e => setSearch(e.target.value)}
              style={{ width: 240, height: 36, padding: '0 12px 0 32px', border: `1px solid ${BORDER}`, borderRadius: 6, fontSize: 13, outline: 'none', background: '#F9FAFB' }}
              onFocus={e => e.target.style.borderColor = PRIMARY}
              onBlur={e => e.target.style.borderColor = BORDER}
            />
          </div>
          <button onClick={() => openDrawer()} style={{ height: 36, padding: '0 16px', background: PRIMARY, color: '#fff', border: 'none', borderRadius: 6, fontSize: 13, fontWeight: 500, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8 }}>
            <Plus size={16} /> New Unit
          </button>
        </div>
      </div>

      {/* Main List Area */}
      <div style={{ flex: 1, overflowY: 'auto' }}>
        {filteredUnits.length === 0 ? (
          <div style={{ padding: 48, textAlign: 'center', color: TEXT_MUTED }}>
            <Scale size={48} style={{ opacity: 0.2, margin: '0 auto 16px' }} />
            <div style={{ fontSize: 15, fontWeight: 500, color: TEXT_MAIN }}>No units found</div>
            <div style={{ fontSize: 13, marginTop: 4 }}>Try adjusting your search or create a new unit.</div>
          </div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: BG_HEADER, borderBottom: `1px solid ${BORDER}` }}>
                <th style={{ padding: '12px 24px', textAlign: 'left', fontSize: 12, fontWeight: 600, color: TEXT_MUTED }}>Symbol</th>
                <th style={{ padding: '12px 24px', textAlign: 'left', fontSize: 12, fontWeight: 600, color: TEXT_MUTED }}>Formal Name</th>
                <th style={{ padding: '12px 24px', textAlign: 'right', fontSize: 12, fontWeight: 600, color: TEXT_MUTED }}>Decimal Places</th>
                <th style={{ padding: '12px 24px', width: 100 }}></th>
              </tr>
            </thead>
            <tbody>
              {filteredUnits.map(unit => (
                <tr key={unit.id} style={{ borderBottom: `1px solid ${BORDER}`, transition: 'background 0.15s ease' }}
                    onMouseEnter={e => e.currentTarget.style.background = '#F8FAFC'}
                    onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                  <td style={{ padding: '16px 24px' }}>
                    <div style={{ fontSize: 14, fontWeight: 600, color: TEXT_MAIN }}>{unit.symbol}</div>
                  </td>
                  <td style={{ padding: '16px 24px' }}>
                    <div style={{ fontSize: 13, color: TEXT_MAIN }}>{unit.formal_name || '—'}</div>
                  </td>
                  <td style={{ padding: '16px 24px', textAlign: 'right' }}>
                    <div style={{ display: 'inline-block', padding: '2px 8px', background: BG_HEADER, border: `1px solid ${BORDER}`, borderRadius: 4, fontSize: 12, fontFamily: 'monospace', color: TEXT_MAIN }}>
                      {unit.decimal_places}
                    </div>
                  </td>
                  <td style={{ padding: '16px 24px', textAlign: 'right' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 8 }}>
                      <button onClick={() => openDrawer(unit)} style={{ padding: 6, background: 'transparent', border: 'none', color: TEXT_MUTED, cursor: 'pointer', borderRadius: 4 }} title="Edit">
                        <Edit2 size={15} />
                      </button>
                      <button onClick={() => handleDelete(unit.id)} style={{ padding: 6, background: 'transparent', border: 'none', color: '#EF4444', cursor: 'pointer', borderRadius: 4 }} title="Delete">
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Slide-out Drawer Overlay */}
      {drawerOpen && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, zIndex: 100 }}>
          {/* Backdrop */}
          <div onClick={closeDrawer} style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.4)' }} />
          
          {/* Drawer Panel */}
          <div style={{ position: 'absolute', top: 0, right: 0, bottom: 0, width: 440, background: '#fff', boxShadow: '-8px 0 24px rgba(0,0,0,0.1)', display: 'flex', flexDirection: 'column', animation: 'slideIn 0.2s cubic-bezier(0.16, 1, 0.3, 1)' }}>
            
            <div style={{ height: 64, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 24px', borderBottom: `1px solid ${BORDER}` }}>
              <div style={{ fontSize: 16, fontWeight: 600, color: TEXT_MAIN }}>
                {editingId ? 'Edit Unit of Measure' : 'New Unit of Measure'}
              </div>
              <button onClick={closeDrawer} style={{ background: 'transparent', border: 'none', color: TEXT_MUTED, cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>
            
            <div style={{ flex: 1, padding: 24, overflowY: 'auto' }}>
              <div style={{ marginBottom: 24 }}>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: TEXT_MAIN, marginBottom: 8 }}>
                  Symbol <span style={{color: '#EF4444'}}>*</span>
                </label>
                <input 
                  type="text" 
                  autoFocus
                  value={formData.symbol}
                  onChange={e => setFormData({ ...formData, symbol: e.target.value.toUpperCase() })}
                  placeholder="e.g. PCS, KG"
                  style={{ width: '100%', height: 40, padding: '0 12px', border: `1px solid ${BORDER}`, borderRadius: 6, fontSize: 14, outline: 'none' }}
                  onFocus={e => { e.target.style.borderColor = PRIMARY; e.target.style.boxShadow = `0 0 0 3px rgba(37, 99, 235, 0.1)` }}
                  onBlur={e => { e.target.style.borderColor = BORDER; e.target.style.boxShadow = 'none' }}
                />
              </div>
              
              <div style={{ marginBottom: 24 }}>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: TEXT_MAIN, marginBottom: 8 }}>
                  Formal Name
                </label>
                <input 
                  type="text" 
                  value={formData.formal_name}
                  onChange={e => setFormData({ ...formData, formal_name: e.target.value })}
                  placeholder="e.g. Pieces, Kilograms"
                  style={{ width: '100%', height: 40, padding: '0 12px', border: `1px solid ${BORDER}`, borderRadius: 6, fontSize: 14, outline: 'none' }}
                  onFocus={e => { e.target.style.borderColor = PRIMARY; e.target.style.boxShadow = `0 0 0 3px rgba(37, 99, 235, 0.1)` }}
                  onBlur={e => { e.target.style.borderColor = BORDER; e.target.style.boxShadow = 'none' }}
                />
              </div>

              <div style={{ marginBottom: 24 }}>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: TEXT_MAIN, marginBottom: 8 }}>
                  Decimal Places
                </label>
                <input 
                  type="number" 
                  min="0"
                  max="4"
                  value={formData.decimal_places}
                  onChange={e => setFormData({ ...formData, decimal_places: parseInt(e.target.value) || 0 })}
                  style={{ width: '100%', height: 40, padding: '0 12px', border: `1px solid ${BORDER}`, borderRadius: 6, fontSize: 14, outline: 'none' }}
                  onFocus={e => { e.target.style.borderColor = PRIMARY; e.target.style.boxShadow = `0 0 0 3px rgba(37, 99, 235, 0.1)` }}
                  onBlur={e => { e.target.style.borderColor = BORDER; e.target.style.boxShadow = 'none' }}
                />
                <div style={{ fontSize: 13, color: TEXT_MUTED, marginTop: 8 }}>For example, use 2 for KGs (1.50) and 0 for PCS (1).</div>
              </div>
            </div>

            <div style={{ padding: '16px 24px', borderTop: `1px solid ${BORDER}`, display: 'flex', gap: 12, background: BG_HEADER }}>
              <button onClick={closeDrawer} style={{ flex: 1, height: 40, background: '#fff', border: `1px solid ${BORDER}`, borderRadius: 6, color: TEXT_MAIN, fontWeight: 500, cursor: 'pointer' }}>
                Cancel
              </button>
              <button onClick={handleSave} style={{ flex: 1, height: 40, background: PRIMARY, border: 'none', borderRadius: 6, color: '#fff', fontWeight: 500, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                {editingId ? 'Save Changes' : 'Create Unit'} <ArrowRight size={16} />
              </button>
            </div>

          </div>
        </div>
      )}

      <style jsx global>{`
        @keyframes slideIn {
          from { transform: translateX(100%); }
          to { transform: translateX(0); }
        }
      `}</style>
    </div>
  )
}
