import { useState, useEffect } from 'react'
import { Table, Skeleton } from 'antd'
import { Package, ArrowDownLeft, ArrowUpRight, Star, PlusCircle, MinusCircle, RotateCcw, RotateCw, ArrowLeft } from 'lucide-react'
import { formatCurrency, formatDate } from '@/lib/format'

const COLORS = {
  navy: '#111844',
  medium: '#4B5694',
  muted: '#7288AE',
  cream: '#EAE0CF',
  amber: '#D97706',
  red: '#DC2626',
  green: '#16A34A',
}

export default function StockDetail({ item, activeTab, setActiveTab, onEdit, onAdjust, onBack, movements, movementsLoading, loadStockMovements }) {
  const [period, setPeriod] = useState('3') // 1: This Month, 2: This Quarter, 3: This FY, 4: Custom

  useEffect(() => {
    if (item && activeTab === '3') {
      // Load movements for the full FY by default (or based on period later)
      loadStockMovements()
    }
  }, [item, activeTab])

  if (!item) return null

  const saleRate = Number(item.sale_rate) || 0
  const purchaseRate = Number(item.purchase_rate) || 0
  const currentStock = Number(item.current_stock) || 0
  const openingQty = Number(item.opening_qty || item.opening_stock) || 0
  const openingRate = Number(item.opening_rate) || 0
  
  const marginAmt = saleRate - purchaseRate
  const marginPct = purchaseRate > 0 ? (marginAmt / purchaseRate) * 100 : 0
  
  const formatQty = (qty) => Number(qty).toFixed(item.decimal_places) + ' ' + (item.unit?.symbol || item.unit_symbol || '')

  const movementCols = [
    { title: 'Date', dataIndex: 'date', width: 100, render: d => formatDate(d) },
    { 
      title: 'Type', dataIndex: 'type', width: 150,
      render: (t, r) => {
        if (r.ref_type === 'OPENING') return <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#3B82F6' }}><Star size={14} /> Opening Stock</div>
        if (r.ref_type === 'PURCHASE') return <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: COLORS.green }}><ArrowDownLeft size={14} /> Purchase</div>
        if (r.ref_type === 'SALES') return <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: COLORS.red }}><ArrowUpRight size={14} /> Sales</div>
        if (r.ref_type === 'ADJ_IN') return <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: COLORS.green }}><PlusCircle size={14} /> Adjustment In</div>
        if (r.ref_type === 'ADJ_OUT') return <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: COLORS.red }}><MinusCircle size={14} /> Adjustment Out</div>
        if (r.ref_type === 'RET_IN') return <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#8B5CF6' }}><RotateCcw size={14} /> Sales Return</div>
        if (r.ref_type === 'RET_OUT') return <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: COLORS.amber }}><RotateCw size={14} /> Purchase Return</div>
        return t
      }
    },
    { title: 'Reference', dataIndex: 'description' },
    { title: 'In', dataIndex: 'in', align: 'right', render: (_, r) => ['IN', 'OPENING', 'ADJ_IN', 'RET_IN'].includes(r.type) ? <span style={{ color: COLORS.green }}>{Number(r.qty).toFixed(item.decimal_places)}</span> : '-' },
    { title: 'Out', dataIndex: 'out', align: 'right', render: (_, r) => ['OUT', 'ADJ_OUT', 'RET_OUT'].includes(r.type) ? <span style={{ color: COLORS.red }}>{Number(r.qty).toFixed(item.decimal_places)}</span> : '-' },
    { title: 'Balance', dataIndex: 'balance_qty', align: 'right', render: v => <span style={{ fontFamily: 'monospace', color: COLORS.navy }}>{Number(v).toFixed(item.decimal_places)}</span> },
    { title: 'Rate', dataIndex: 'rate', align: 'right', render: v => <span style={{ color: '#6B7280' }}>{formatCurrency(v)}/{(item.unit?.symbol || item.unit_symbol || '')}</span> },
    { title: 'Value', dataIndex: 'val', align: 'right', render: (_, r) => formatCurrency(Number(r.qty) * Number(r.rate)) }
  ]

  const totalIn = (movements || []).filter(m => ['IN', 'ADJ_IN', 'RET_IN'].includes(m.type)).reduce((sum, m) => sum + Number(m.qty), 0)
  const totalOut = (movements || []).filter(m => ['OUT', 'ADJ_OUT', 'RET_OUT'].includes(m.type)).reduce((sum, m) => sum + Number(m.qty), 0)
  const closingBal = openingQty + totalIn - totalOut

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {/* HEADER CARD */}
      <div style={{ background: 'var(--card-bg)', borderBottom: '1px solid var(--card-border)', padding: '16px 24px', marginBottom: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <Package size={24} color={COLORS.navy} />
            <div>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
                <span style={{ fontSize: 18, fontWeight: 600, color: '#0A0A0A' }}>{item.name}</span>
                {item.alias && <span style={{ fontSize: 12, fontStyle: 'italic', color: '#9CA3AF' }}>{item.alias}</span>}
              </div>
              <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
                <span style={{ fontSize: 11, background: '#F3F4F6', padding: '2px 8px', borderRadius: 12, color: '#4B5563' }}>{item.group?.name || item.group_name}</span>
                <span style={{ fontSize: 11, background: '#F3F4F6', padding: '2px 8px', borderRadius: 12, color: '#4B5563' }}>HSN: {item.hsn_code}</span>
                <span style={{ fontSize: 11, background: '#F3F4F6', padding: '2px 8px', borderRadius: 12, color: '#4B5563' }}>{item.type_of_supply}</span>
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button onClick={onAdjust} style={{ padding: '6px 12px', background: 'transparent', border: '1px solid var(--card-border)', borderRadius: 6, cursor: 'pointer', fontSize: 13, fontWeight: 500 }}>A — Adjust Stock</button>
            <button onClick={onEdit} style={{ padding: '6px 12px', background: 'transparent', border: '1px solid var(--card-border)', borderRadius: 6, cursor: 'pointer', fontSize: 13, fontWeight: 500 }}>E — Alter</button>
            <button onClick={onBack} style={{ padding: '6px 12px', background: 'transparent', border: '1px solid var(--card-border)', borderRadius: 6, cursor: 'pointer', fontSize: 13, fontWeight: 500, display: 'flex', alignItems: 'center', gap: 6 }}><ArrowLeft size={14} /> Esc — Back</button>
          </div>
        </div>
      </div>

      {/* SUMMARY CARDS */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 24 }}>
        <div style={{ background: 'var(--card-bg)', borderRadius: 10, padding: 20, border: '1px solid var(--card-border)', borderLeft: `4px solid ${currentStock <= 0 ? COLORS.red : currentStock <= item.reorder_level ? COLORS.amber : COLORS.navy}` }}>
          <div style={{ fontSize: 13, color: '#6B7280', marginBottom: 8 }}>Current Stock</div>
          <div style={{ fontSize: 24, fontWeight: 600, color: currentStock <= 0 ? COLORS.red : currentStock <= item.reorder_level ? COLORS.amber : COLORS.navy }}>{formatQty(currentStock)}</div>
          <div style={{ fontSize: 12, color: '#6B7280', marginTop: 4 }}>UQC: {item.unit?.uqc || item.uqc}</div>
        </div>
        <div style={{ background: 'var(--card-bg)', borderRadius: 10, padding: 20, border: '1px solid var(--card-border)' }}>
          <div style={{ fontSize: 13, color: '#6B7280', marginBottom: 8 }}>Sale Rate</div>
          <div style={{ fontSize: 24, fontWeight: 600, color: COLORS.navy }}>{formatCurrency(saleRate)} <span style={{ fontSize: 14, color: '#6B7280', fontWeight: 400 }}>/ {(item.unit?.symbol || item.unit_symbol || '')}</span></div>
          <div style={{ fontSize: 12, color: '#6B7280', marginTop: 4 }}>Purchase: {formatCurrency(purchaseRate)}</div>
        </div>
        <div style={{ background: 'var(--card-bg)', borderRadius: 10, padding: 20, border: '1px solid var(--card-border)' }}>
          <div style={{ fontSize: 13, color: '#6B7280', marginBottom: 8 }}>Margin</div>
          <div style={{ fontSize: 24, fontWeight: 600, color: marginPct > 0 ? COLORS.green : COLORS.navy }}>{marginPct.toFixed(2)}%</div>
          <div style={{ fontSize: 12, color: '#6B7280', marginTop: 4 }}>{formatCurrency(marginAmt)} per {(item.unit?.symbol || item.unit_symbol || '')}</div>
        </div>
        <div style={{ background: 'var(--card-bg)', borderRadius: 10, padding: 20, border: '1px solid var(--card-border)' }}>
          <div style={{ fontSize: 13, color: '#6B7280', marginBottom: 8 }}>Stock Value</div>
          <div style={{ fontSize: 24, fontWeight: 600, color: COLORS.navy }}>{formatCurrency(currentStock * saleRate)}</div>
          <div style={{ fontSize: 12, color: '#6B7280', marginTop: 4 }}>Purchase value: {formatCurrency(currentStock * purchaseRate)}</div>
        </div>
      </div>

      {/* TABS HEADER */}
      <div style={{ display: 'flex', gap: 32, borderBottom: '1px solid var(--card-border)', marginBottom: 24 }}>
        {['1', '2', '3'].map((key, i) => {
          const labels = ['Item Details', 'GST & Statutory', 'Stock Movement']
          const active = activeTab === key
          return (
            <div 
              key={key}
              onClick={() => setActiveTab(key)}
              style={{
                paddingBottom: 12, cursor: 'pointer', fontSize: 14, fontWeight: active ? 600 : 400,
                color: active ? COLORS.navy : '#6B7280',
                borderBottom: `2px solid ${active ? COLORS.navy : 'transparent'}`,
                marginBottom: -1
              }}
            >
              {key} — {labels[i]}
            </div>
          )
        })}
      </div>

      {/* TABS CONTENT */}
      <div style={{ flex: 1, minHeight: 0, overflow: 'auto' }}>
        {activeTab === '1' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
              {/* Left Card - Basic Information */}
              <div style={{ background: 'var(--card-bg)', borderRadius: 10, padding: 24, border: '1px solid var(--card-border)' }}>
                <div style={{ fontSize: 14, fontWeight: 600, color: COLORS.navy, marginBottom: 16 }}>Basic Information</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div style={{ display: 'flex' }}><span style={{ width: 140, color: '#6B7280', fontSize: 13 }}>Item Name</span><span style={{ fontSize: 14, fontWeight: 500, color: COLORS.navy }}>: {item.name}</span></div>
                  <div style={{ display: 'flex' }}><span style={{ width: 140, color: '#6B7280', fontSize: 13 }}>Alias</span><span style={{ fontSize: 14, fontWeight: 500, color: COLORS.navy }}>: {item.alias || '—'}</span></div>
                  <div style={{ display: 'flex' }}><span style={{ width: 140, color: '#6B7280', fontSize: 13 }}>Under</span><span style={{ fontSize: 14, fontWeight: 500, color: COLORS.navy }}>: {item.group?.name || item.group_name}</span></div>
                  <div style={{ display: 'flex' }}><span style={{ width: 140, color: '#6B7280', fontSize: 13 }}>Type of Supply</span><span style={{ fontSize: 14, fontWeight: 500, color: COLORS.navy }}>: {item.type_of_supply}</span></div>
                  <div style={{ display: 'flex' }}><span style={{ width: 140, color: '#6B7280', fontSize: 13 }}>Unit</span><span style={{ fontSize: 14, fontWeight: 500, color: COLORS.navy }}>: {(item.unit?.symbol || item.unit_symbol || '')}</span></div>
                  <div style={{ display: 'flex' }}><span style={{ width: 140, color: '#6B7280', fontSize: 13 }}>UQC</span><span style={{ fontSize: 14, fontWeight: 500, color: COLORS.navy }}>: {item.unit?.uqc || item.uqc}</span></div>
                  <div style={{ display: 'flex' }}><span style={{ width: 140, color: '#6B7280', fontSize: 13 }}>Decimal Places</span><span style={{ fontSize: 14, fontWeight: 500, color: COLORS.navy }}>: {item.decimal_places}</span></div>
                  <div style={{ display: 'flex' }}><span style={{ width: 140, color: '#6B7280', fontSize: 13 }}>Reorder Level</span><span style={{ fontSize: 14, fontWeight: 500, color: COLORS.navy }}>: {formatQty(item.reorder_level)}</span></div>
                </div>
              </div>

              {/* Right Card - Pricing & Stock */}
              <div style={{ background: 'var(--card-bg)', borderRadius: 10, padding: 24, border: '1px solid var(--card-border)' }}>
                <div style={{ fontSize: 14, fontWeight: 600, color: COLORS.navy, marginBottom: 16 }}>Pricing & Stock</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div style={{ display: 'flex' }}><span style={{ width: 140, color: '#6B7280', fontSize: 13 }}>Sale Rate</span><span style={{ fontSize: 14, fontWeight: 500, color: COLORS.navy }}>: {formatCurrency(saleRate)} / {(item.unit?.symbol || item.unit_symbol || '')}</span></div>
                  <div style={{ display: 'flex' }}><span style={{ width: 140, color: '#6B7280', fontSize: 13 }}>Purchase Rate</span><span style={{ fontSize: 14, fontWeight: 500, color: COLORS.navy }}>: {formatCurrency(purchaseRate)} / {(item.unit?.symbol || item.unit_symbol || '')}</span></div>
                  <div style={{ display: 'flex' }}><span style={{ width: 140, color: '#6B7280', fontSize: 13 }}>Gross Margin</span><span style={{ fontSize: 14, fontWeight: 500, color: COLORS.navy }}>: {marginPct.toFixed(2)}% ({formatCurrency(marginAmt)} / {(item.unit?.symbol || item.unit_symbol || '')})</span></div>
                  <div style={{ display: 'flex' }}><span style={{ width: 140, color: '#6B7280', fontSize: 13 }}>Current Stock</span><span style={{ fontSize: 14, fontWeight: 500, color: COLORS.navy }}>: {formatQty(currentStock)}</span></div>
                  <div style={{ display: 'flex' }}><span style={{ width: 140, color: '#6B7280', fontSize: 13 }}>Stock Value (Sale)</span><span style={{ fontSize: 14, fontWeight: 500, color: COLORS.navy }}>: {formatCurrency(currentStock * saleRate)}</span></div>
                  <div style={{ display: 'flex' }}><span style={{ width: 140, color: '#6B7280', fontSize: 13 }}>Stock Value (Pur)</span><span style={{ fontSize: 14, fontWeight: 500, color: COLORS.navy }}>: {formatCurrency(currentStock * purchaseRate)}</span></div>
                </div>
              </div>
            </div>

            {/* Bottom Card - Opening Balance */}
            <div style={{ background: 'var(--card-bg)', borderRadius: 10, padding: 24, border: '1px solid var(--card-border)' }}>
              <div style={{ fontSize: 14, fontWeight: 600, color: COLORS.navy, marginBottom: 16 }}>Opening Balance</div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 24 }}>
                <div>
                  <div style={{ fontSize: 10, textTransform: 'uppercase', color: '#9CA3AF', marginBottom: 4 }}>Quantity</div>
                  <div style={{ fontSize: 14, fontWeight: 500, color: COLORS.navy }}>{formatQty(openingQty)}</div>
                </div>
                <div>
                  <div style={{ fontSize: 10, textTransform: 'uppercase', color: '#9CA3AF', marginBottom: 4 }}>Rate</div>
                  <div style={{ fontSize: 14, fontWeight: 500, color: COLORS.navy }}>{formatCurrency(openingRate)} / {(item.unit?.symbol || item.unit_symbol || '')}</div>
                </div>
                <div>
                  <div style={{ fontSize: 10, textTransform: 'uppercase', color: '#9CA3AF', marginBottom: 4 }}>Value</div>
                  <div style={{ fontSize: 14, fontWeight: 500, color: COLORS.navy }}>{formatCurrency(openingQty * openingRate)}</div>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === '2' && (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
            <div style={{ background: 'var(--card-bg)', borderRadius: 10, border: '1px solid var(--card-border)', overflow: 'hidden' }}>
              <div style={{ padding: '12px 16px', background: '#F7F8FA', borderBottom: '1px solid var(--card-border)', fontSize: 12, fontWeight: 600, color: COLORS.navy, textDecoration: 'underline' }}>
                HSN/SAC & Related Details
              </div>
              <div style={{ padding: 16 }}>
                <div style={{ display: 'flex', padding: '8px 0', borderBottom: '0.5px solid #F3F4F6' }}>
                  <span style={{ width: 160, fontSize: 12, color: '#6B7280' }}>HSN/SAC Details</span>
                  <span style={{ fontSize: 13, fontWeight: 500, color: COLORS.navy }}>{item.hsn_source === 'Item Level' || item.hsn_source === 'Item' ? 'Item Level ▾' : 'As per Group ▾'}</span>
                </div>
                <div style={{ display: 'flex', padding: '8px 0', borderBottom: '0.5px solid #F3F4F6' }}>
                  <span style={{ width: 160, fontSize: 12, color: '#6B7280' }}>Source of details</span>
                  <span style={{ fontSize: 13, fontWeight: 500, color: COLORS.navy }}>{item.hsn_source === 'Item Level' || item.hsn_source === 'Item' ? 'Item Level' : 'As per Group'}</span>
                </div>
                <div style={{ display: 'flex', padding: '8px 0', borderBottom: '0.5px solid #F3F4F6' }}>
                  <span style={{ width: 160, fontSize: 12, color: '#6B7280' }}>HSN/SAC Code</span>
                  <span style={{ fontSize: 13, fontWeight: 500, color: COLORS.navy }}>{item.hsn_code}</span>
                </div>
                <div style={{ display: 'flex', padding: '8px 0', borderBottom: '0.5px solid #F3F4F6' }}>
                  <span style={{ width: 160, fontSize: 12, color: '#6B7280' }}>HSN Description</span>
                  <span style={{ fontSize: 13, fontWeight: 500, color: COLORS.navy }}>{item.hsn_description}</span>
                </div>
              </div>
            </div>

            <div style={{ background: 'var(--card-bg)', borderRadius: 10, border: '1px solid var(--card-border)', overflow: 'hidden' }}>
              <div style={{ padding: '12px 16px', background: '#F7F8FA', borderBottom: '1px solid var(--card-border)', fontSize: 12, fontWeight: 600, color: COLORS.navy, textDecoration: 'underline' }}>
                GST Rate & Related Details
              </div>
              <div style={{ padding: 16 }}>
                <div style={{ display: 'flex', padding: '8px 0', borderBottom: '0.5px solid #F3F4F6' }}>
                  <span style={{ width: 160, fontSize: 12, color: '#6B7280' }}>GST Rate Details</span>
                  <span style={{ fontSize: 13, fontWeight: 500, color: COLORS.navy }}>{item.gst_source === 'Item Level' || item.gst_source === 'Item' ? 'Item Level ▾' : 'As per Group ▾'}</span>
                </div>
                <div style={{ display: 'flex', padding: '8px 0', borderBottom: '0.5px solid #F3F4F6' }}>
                  <span style={{ width: 160, fontSize: 12, color: '#6B7280' }}>Source of details</span>
                  <span style={{ fontSize: 13, fontWeight: 500, color: COLORS.navy }}>{item.gst_source === 'Item Level' || item.gst_source === 'Item' ? 'Item Level' : 'As per Group'}</span>
                </div>
                <div style={{ display: 'flex', padding: '8px 0', borderBottom: '0.5px solid #F3F4F6' }}>
                  <span style={{ width: 160, fontSize: 12, color: '#6B7280' }}>Taxability Type</span>
                  <span style={{ fontSize: 13, fontWeight: 500, color: COLORS.navy }}>{item.taxability}</span>
                </div>
                <div style={{ display: 'flex', padding: '8px 0', borderBottom: '0.5px solid #F3F4F6' }}>
                  <span style={{ width: 160, fontSize: 12, color: '#6B7280' }}>GST Rate</span>
                  <span style={{ fontSize: 13, fontWeight: 500, color: COLORS.navy }}>{item.gst_rate?.rate || item.gst_rate || 0}%</span>
                </div>
                <div style={{ display: 'flex', padding: '8px 0', borderBottom: '0.5px solid #F3F4F6' }}>
                  <span style={{ width: 160, fontSize: 12, color: '#6B7280' }}>CGST</span>
                  <span style={{ fontSize: 13, fontWeight: 500, color: COLORS.navy }}>{item.gst_rate?.cgst || item.cgst || 0}%</span>
                </div>
                <div style={{ display: 'flex', padding: '8px 0', borderBottom: '0.5px solid #F3F4F6' }}>
                  <span style={{ width: 160, fontSize: 12, color: '#6B7280' }}>SGST</span>
                  <span style={{ fontSize: 13, fontWeight: 500, color: COLORS.navy }}>{item.gst_rate?.sgst || item.sgst || 0}%</span>
                </div>
                <div style={{ display: 'flex', padding: '8px 0', borderBottom: '0.5px solid #F3F4F6' }}>
                  <span style={{ width: 160, fontSize: 12, color: '#6B7280' }}>IGST</span>
                  <span style={{ fontSize: 13, fontWeight: 500, color: COLORS.navy }}>{item.gst_rate?.igst || item.igst || 0}%</span>
                </div>
                <div style={{ display: 'flex', padding: '8px 0', borderBottom: '0.5px solid #F3F4F6' }}>
                  <span style={{ width: 160, fontSize: 12, color: '#6B7280' }}>Type of Supply</span>
                  <span style={{ fontSize: 13, fontWeight: 500, color: COLORS.navy }}>{item.type_of_supply}</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === '3' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ display: 'flex', gap: 8 }}>
              {['1 This Month', '2 This Quarter', '3 This FY', '4 Custom'].map((p, i) => (
                <div
                  key={i}
                  style={{
                    padding: '6px 16px', fontSize: 13, borderRadius: 6, cursor: 'pointer',
                    background: period === String(i+1) ? '#F3F4F6' : 'transparent',
                    color: period === String(i+1) ? COLORS.navy : '#6B7280',
                    fontWeight: period === String(i+1) ? 500 : 400,
                    border: `1px solid ${period === String(i+1) ? '#E5E7EB' : 'transparent'}`
                  }}
                  onClick={() => setPeriod(String(i+1))}
                >
                  {p}
                </div>
              ))}
            </div>
            <div style={{ background: 'var(--card-bg)', borderRadius: 10, border: '1px solid var(--card-border)', overflow: 'hidden' }}>
              <div style={{ background: '#EFF6FF', padding: '12px 16px', display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--card-border)' }}>
                <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
                  <span style={{ width: 100 }}></span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#3B82F6', fontWeight: 500, width: 150 }}><Star size={14} /> Opening Balance</div>
                </div>
                <div style={{ display: 'flex', gap: 32 }}>
                  <span style={{ width: 80, textAlign: 'right' }}></span>
                  <span style={{ width: 80, textAlign: 'right' }}></span>
                  <span style={{ width: 80, textAlign: 'right', fontFamily: 'monospace', fontWeight: 600, color: COLORS.navy }}>{formatQty(openingQty)}</span>
                  <span style={{ width: 100, textAlign: 'right' }}></span>
                  <span style={{ width: 100, textAlign: 'right' }}></span>
                </div>
              </div>
              <Table
                dataSource={(movements || []).filter(m => m.type !== 'OPENING')}
                columns={movementCols}
                rowKey="id"
                pagination={false}
                size="small"
                showHeader={true}
                loading={movementsLoading}
              />
              <div style={{ background: COLORS.navy, color: '#fff', padding: '12px 16px', display: 'flex', justifyContent: 'space-between', borderTop: '1px solid var(--card-border)' }}>
                <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
                  <span style={{ width: 100 }}></span>
                  <span style={{ width: 150, fontWeight: 500 }}>Closing Balance</span>
                </div>
                <div style={{ display: 'flex', gap: 32 }}>
                  <span style={{ width: 80, textAlign: 'right', color: '#86EFAC' }}>{Number(totalIn).toFixed(item.decimal_places)}</span>
                  <span style={{ width: 80, textAlign: 'right', color: '#FCA5A5' }}>{Number(totalOut).toFixed(item.decimal_places)}</span>
                  <span style={{ width: 80, textAlign: 'right', fontFamily: 'monospace', fontWeight: 600 }}>{formatQty(closingBal)}</span>
                  <span style={{ width: 100, textAlign: 'right' }}></span>
                  <span style={{ width: 100, textAlign: 'right' }}></span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
