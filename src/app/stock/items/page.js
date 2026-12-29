'use client'

import { useState, useEffect, useMemo, useRef } from 'react'
import { Table, Input, Select, Dropdown, message, Skeleton } from 'antd'
import { PackageOpen, AlertTriangle, AlertCircle, Plus, MoreHorizontal } from 'lucide-react'
import { formatCurrency, formatDate } from '@/lib/format'
import { useCompany } from '@/context/CompanyContext'
import { api } from '@/lib/api-client'
import StockDetail from '@/components/stock/StockDetail'
import StockItemDrawer from '@/components/stock/StockItemDrawer'
import StockAdjustmentDrawer from '@/components/stock/StockAdjustmentDrawer'
import StockGroupDrawer from '@/components/stock/StockGroupDrawer'
import AddUnitDrawer from '@/components/stock/AddUnitDrawer'
import { useListNavigation } from '@/hooks/useListNavigation'

const COLORS = {
  navy: '#111844',
  medium: '#4B5694',
  muted: '#7288AE',
  cream: '#EAE0CF',
  amber: '#D97706',
  red: '#DC2626',
  green: '#16A34A',
}

export default function StockItemsPage() {
  const { activeCompanyId, activeFyId } = useCompany()

  const [viewState, setViewState] = useState('LIST') // LIST, DETAIL
  const [items, setItems] = useState([])
  const [groups, setGroups] = useState([])
  const [groupTree, setGroupTree] = useState([])
  const [units, setUnits] = useState([])
  const [gstRates, setGstRates] = useState([])
  const [summary, setSummary] = useState({
    total_items: 0,
    total_value: 0,
    low_stock_count: 0,
    out_of_stock_count: 0,
  })

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [detailLoading, setDetailLoading] = useState(false)
  const [movementsLoading, setMovementsLoading] = useState(false)
  const [movements, setMovements] = useState([])

  // Selection
  const [selectedItem, setSelectedItem] = useState(null)
  const [activeTab, setActiveTab] = useState('1')

  // Filters
  const [search, setSearch] = useState('')
  const [filterType, setFilterType] = useState('ALL') // ALL, IN_STOCK, LOW, OUT
  const [categoryFilter, setCategoryFilter] = useState('ALL')
  const [sortField, setSortField] = useState('name_asc')

  // Modals/Drawers
  const [itemDrawerOpen, setItemDrawerOpen] = useState(false)
  const [adjustDrawerOpen, setAdjustDrawerOpen] = useState(false)
  const [groupDrawerOpen, setGroupDrawerOpen] = useState(false)
  const [unitDrawerOpen, setUnitDrawerOpen] = useState(false)
  const [unitDrawerMode, setUnitDrawerMode] = useState('list')

  const searchInputRef = useRef(null)

  // Load all data on mount and when filters change
  useEffect(() => {
    if (activeCompanyId) {
      Promise.all([
        fetchItems(),
        fetchGroups(),
        fetchUnits(),
        fetchGstRates(),
        fetchSummary()
      ])
    }
  }, [activeCompanyId, search, categoryFilter, filterType])

  async function fetchSummary() {
    try {
      const res = await api.getStockSummary({ company_id: activeCompanyId })
      if (res && res.summary) setSummary(res.summary)
    } catch (err) {
      message.error('Failed to load summary')
    }
  }

  async function fetchItems() {
    setLoading(true)
    try {
      const data = await api.getStockItems({
        company_id: activeCompanyId,
        search,
        group_id: categoryFilter !== 'ALL' ? categoryFilter : '',
        low_stock: filterType === 'LOW',
        out_of_stock: filterType === 'OUT',
      })
      setItems(data || [])
    } catch (err) {
      message.error('Failed to load items')
    } finally {
      setLoading(false)
    }
  }

  function convertToTreeData(groupsList, parentId = null) {
    return groupsList
      .filter(g => g.parent_id === parentId)
      .map(g => ({
        title: g.name,
        value: g.id,
        key: g.id,
        children: convertToTreeData(groupsList, g.id)
      }))
  }

  async function fetchGroups() {
    try {
      const data = await api.getStockGroups({ company_id: activeCompanyId })
      setGroups(data || [])
      setGroupTree(convertToTreeData(data || []))
    } catch (err) {
      message.error('Failed to load groups')
    }
  }

  async function fetchUnits() {
    try {
      const data = await api.getUnits({ company_id: activeCompanyId })
      setUnits(data || [])
    } catch (err) {
      message.error('Failed to load units')
    }
  }

  async function fetchGstRates() {
    try {
      const data = await api.getGstRates({ company_id: activeCompanyId })
      setGstRates(data || [])
    } catch (err) {
      message.error('Failed to load GST rates')
    }
  }

  async function loadItemDetail(itemId) {
    setDetailLoading(true)
    try {
      const data = await api.getStockItem(itemId)
      setSelectedItem(data)
    } catch (err) {
      message.error('Failed to load item details')
    } finally {
      setDetailLoading(false)
    }
  }

  async function loadStockMovements(itemId, fromDate, toDate) {
    setMovementsLoading(true)
    try {
      const data = await api.getStockMovements(itemId, {
        from_date: fromDate,
        to_date: toDate,
        fy_id: activeFyId,
        company_id: activeCompanyId
      })
      setMovements(data?.movements || [])
    } catch (err) {
      message.error('Failed to load movements')
    } finally {
      setMovementsLoading(false)
    }
  }

  const updateDetailItem = async () => {
    fetchItems()
    fetchSummary()
    if (selectedItem?.id) {
      await loadItemDetail(selectedItem.id)
    }
    setItemDrawerOpen(false)
    setAdjustDrawerOpen(false)
  }

  // Derived Items (Just sort since filtering is API driven now, except IN_STOCK local if we want, but API handled most)
  const filteredItems = useMemo(() => {
    let filtered = [...items]

    if (filterType === 'IN_STOCK') {
      filtered = filtered.filter(i => i.current_stock > i.reorder_level)
    }

    if (sortField === 'name_asc') {
      filtered.sort((a, b) => a.name.localeCompare(b.name))
    } else if (sortField === 'name_desc') {
      filtered.sort((a, b) => b.name.localeCompare(a.name))
    } else if (sortField === 'stock_asc') {
      filtered.sort((a, b) => a.current_stock - b.current_stock)
    } else if (sortField === 'stock_desc') {
      filtered.sort((a, b) => b.current_stock - a.current_stock)
    } else if (sortField === 'value_asc') {
      filtered.sort((a, b) => (a.current_stock * a.sale_rate) - (b.current_stock * b.sale_rate))
    } else if (sortField === 'value_desc') {
      filtered.sort((a, b) => (b.current_stock * b.sale_rate) - (a.current_stock * a.sale_rate))
    }

    return filtered
  }, [items, filterType, sortField])

  const isDrawerOpen = itemDrawerOpen || adjustDrawerOpen || groupDrawerOpen || unitDrawerOpen

  const { focusedIndex, setFocusedIndex } = useListNavigation(filteredItems, {
    disabled: viewState !== 'LIST' || isDrawerOpen,
    onEnter: (item) => openDetail(item),
    onAction: (key, item, idx, e) => {
      if (key === 'e') {
        e.preventDefault()
        setSelectedItem(item)
        setItemDrawerOpen(true)
      } else if (key === 'a') {
        e.preventDefault()
        setSelectedItem(item)
        setAdjustDrawerOpen(true)
      }
    }
  })

  // Keyboard Navigation for non-list actions
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)) {
        if (e.key === 'Escape') document.activeElement.blur()
        return
      }

      if (viewState === 'LIST' && !isDrawerOpen) {
        if (e.key === '/') {
          e.preventDefault()
          searchInputRef.current?.focus()
        } else if (e.key === '+') {
          e.preventDefault()
          setSelectedItem(null)
          setItemDrawerOpen(true)
        }
      }

      if (viewState === 'DETAIL' && !isDrawerOpen) {
        if (e.key === 'Escape') {
          setViewState('LIST')
        } else if (e.key === '1') {
          setActiveTab('1')
        } else if (e.key === '2') {
          setActiveTab('2')
        } else if (e.key === '3') {
          setActiveTab('3')
        } else if (e.key.toLowerCase() === 'e') {
          e.preventDefault()
          setItemDrawerOpen(true)
        } else if (e.key.toLowerCase() === 'a') {
          e.preventDefault()
          setAdjustDrawerOpen(true)
        }
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [viewState, isDrawerOpen])

  const openDetail = (item) => {
    setSelectedItem(item)
    setViewState('DETAIL')
    setActiveTab('1')
    loadItemDetail(item.id)
  }

  const columns = [
    { 
      title: '#', key: 'index', width: 40, 
      render: (_,__,i) => <span style={{color: '#9CA3AF'}}>{i+1}</span> 
    },
    { 
      title: 'Name & Alias', dataIndex: 'name', 
      render: (name, record) => (
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <span style={{ fontSize: 13, fontWeight: 500, color: '#0A0A0A' }}>{name}</span>
          {record.alias && <span style={{ fontSize: 11, fontStyle: 'italic', color: '#9CA3AF' }}>{record.alias}</span>}
        </div>
      )
    },
    { 
      title: 'Group', dataIndex: ['group', 'name'], width: 120, 
      render: (v) => <span style={{ fontSize: 12, color: '#6B7280' }}>{v || '—'}</span> 
    },
    { 
      title: 'HSN', dataIndex: 'hsn_code', width: 80, 
      render: v => <span style={{ fontFamily: 'monospace', color: '#6B7280', fontSize: 12 }}>{v || '—'}</span> 
    },
    { 
      title: 'Unit/UQC', dataIndex: ['unit', 'symbol'], width: 80, 
      render: (v, r) => (
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <span style={{ fontSize: 12, fontWeight: 500, color: '#0A0A0A' }}>{v || '—'}</span>
          <span style={{ fontSize: 10, color: '#9CA3AF' }}>{r.unit?.uqc}</span>
        </div>
      )
    },
    { 
      title: 'GST', dataIndex: ['gst_rate', 'rate'], width: 70, 
      render: (v, r) => {
        let color = COLORS.green
        if (v === 12) color = COLORS.amber
        else if (v >= 18) color = COLORS.red
        return (
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <span style={{ fontSize: 12, fontWeight: 500, color }}>{v}%</span>
            <span style={{ fontSize: 10, color: '#9CA3AF' }}>{r.taxability}</span>
          </div>
        )
      }
    },
    { 
      title: 'Sale Rate', dataIndex: 'sale_rate', width: 100, align: 'right', 
      render: (v, r) => (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
          <span style={{ fontSize: 13, fontFamily: 'monospace', color: COLORS.navy }}>{formatCurrency(v)}</span>
          <span style={{ fontSize: 11, color: '#9CA3AF' }}>/{r.unit?.symbol}</span>
        </div>
      ) 
    },
    { 
      title: 'Stock', dataIndex: 'current_stock', width: 100, align: 'right', 
      render: (v, r) => {
        let color = COLORS.navy
        if (v <= 0) color = COLORS.red
        else if (v <= r.reorder_level) color = COLORS.amber
        
        const formattedQty = Number(v).toFixed(r.decimal_places)
        return <span style={{ fontSize: 13, fontFamily: 'monospace', color }}>{formattedQty} {r.unit?.symbol}</span>
      }
    },
    { 
      title: 'Reorder', dataIndex: 'reorder_level', width: 80, align: 'right', 
      render: (v, r) => {
        const formattedQty = Number(v).toFixed(r.decimal_places)
        return <span style={{ fontSize: 12, color: '#9CA3AF' }}>{formattedQty} {r.unit?.symbol}</span>
      }
    },
    { 
      title: 'Value', dataIndex: 'current_stock', width: 110, align: 'right', 
      render: (v, r) => <span style={{ fontSize: 13, fontFamily: 'monospace', color: COLORS.navy }}>{formatCurrency(v * r.sale_rate)}</span> 
    },
    { 
      title: 'Status', key: 'status', width: 90, align: 'center',
      render: (_, r) => {
        let label = 'In Stock', color = COLORS.green, bg = '#F0FDF4'
        if (r.current_stock <= 0) { label = 'Out of Stock'; color = COLORS.red; bg = '#FEF2F2' }
        else if (r.current_stock <= r.reorder_level) { label = 'Low Stock'; color = COLORS.amber; bg = '#FFFBEB' }
        return <span style={{ fontSize: 11, fontWeight: 500, color, background: bg, padding: '2px 8px', borderRadius: 12 }}>{label}</span>
      }
    },
    {
      title: 'Actions', key: 'actions', width: 50, align: 'center',
      render: (_, record) => (
        <Dropdown menu={{ items: [
          { key: 'view', label: 'View Details', onClick: () => { openDetail(record) } },
          { key: 'edit', label: 'Alter Item', onClick: () => { setSelectedItem(record); setItemDrawerOpen(true) } },
          { key: 'adjust', label: 'Stock Journal', onClick: () => { setSelectedItem(record); setAdjustDrawerOpen(true) } }
        ]}} trigger={['click']}>
          <div style={{ cursor: 'pointer', padding: 4 }}><MoreHorizontal size={16} /></div>
        </Dropdown>
      )
    }
  ]

  return (
    <div style={{ height: '100%', padding: '20px 32px', display: 'flex', flexDirection: 'column' }}>
      
      {viewState === 'LIST' && (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 24 }}>
          <div>
            <h1 style={{ fontSize: 20, fontWeight: 600, color: COLORS.navy, margin: '0 0 4px 0' }}>Stock Items</h1>
            <p style={{ fontSize: 12, color: '#6B7280', margin: 0 }}>Manage your products and inventory</p>
          </div>
          <div style={{ display: 'flex', gap: 12 }}>
            <button onClick={() => { setUnitDrawerMode('list'); setUnitDrawerOpen(true); }} style={{ padding: '8px 16px', background: 'transparent', border: '1px solid var(--card-border)', borderRadius: 6, color: '#4B5563', cursor: 'pointer', fontSize: 13, fontWeight: 500 }}>Units</button>
            <button onClick={() => setGroupDrawerOpen(true)} style={{ padding: '8px 16px', background: 'transparent', border: '1px solid var(--card-border)', borderRadius: 6, color: '#4B5563', cursor: 'pointer', fontSize: 13, fontWeight: 500 }}>Stock Groups</button>
            <button onClick={() => { setSelectedItem(null); setItemDrawerOpen(true) }} style={{ padding: '8px 16px', background: COLORS.navy, border: 'none', borderRadius: 6, color: '#fff', cursor: 'pointer', fontSize: 13, fontWeight: 500, display: 'flex', alignItems: 'center', gap: 6 }}>+ Add Item</button>
          </div>
        </div>
      )}

      {viewState === 'LIST' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 24 }}>
          <div style={{ background: 'var(--card-bg)', borderRadius: 10, padding: 20, boxShadow: '0 1px 2px rgba(0,0,0,0.05)', border: '1px solid var(--card-border)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <div style={{ fontSize: 13, color: '#6B7280', marginBottom: 8 }}>Total Items</div>
              <PackageOpen size={18} color={COLORS.navy} />
            </div>
            <div style={{ fontSize: 24, fontWeight: 600, color: COLORS.navy }}>
              {loading ? <Skeleton.Button active size="small" /> : summary.total_items}
            </div>
            <div style={{ fontSize: 12, color: '#6B7280', marginTop: 4 }}>Active items</div>
          </div>
          <div style={{ background: 'var(--card-bg)', borderRadius: 10, padding: 20, boxShadow: '0 1px 2px rgba(0,0,0,0.05)', border: '1px solid var(--card-border)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <div style={{ fontSize: 13, color: '#6B7280', marginBottom: 8 }}>Total Stock Value</div>
              <div style={{ fontSize: 16 }}>₹</div>
            </div>
            <div style={{ fontSize: 24, fontWeight: 600, color: COLORS.navy }}>
              {loading ? <Skeleton.Button active size="small" /> : formatCurrency(summary.total_value)}
            </div>
            <div style={{ fontSize: 12, color: '#6B7280', marginTop: 4 }}>At sale price</div>
          </div>
          <div style={{ background: 'var(--card-bg)', borderRadius: 10, padding: 20, boxShadow: '0 1px 2px rgba(0,0,0,0.05)', border: '1px solid var(--card-border)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <div style={{ fontSize: 13, color: '#6B7280', marginBottom: 8 }}>Low Stock</div>
              <AlertTriangle size={18} color={COLORS.amber} />
            </div>
            <div style={{ fontSize: 24, fontWeight: 600, color: COLORS.amber }}>
              {loading ? <Skeleton.Button active size="small" /> : summary.low_stock_count}
            </div>
            <div style={{ fontSize: 12, color: '#6B7280', marginTop: 4 }}>Needs attention</div>
          </div>
          <div style={{ background: 'var(--card-bg)', borderRadius: 10, padding: 20, boxShadow: '0 1px 2px rgba(0,0,0,0.05)', border: '1px solid var(--card-border)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <div style={{ fontSize: 13, color: '#6B7280', marginBottom: 8 }}>Out of Stock</div>
              <AlertCircle size={18} color={COLORS.red} />
            </div>
            <div style={{ fontSize: 24, fontWeight: 600, color: COLORS.red }}>
              {loading ? <Skeleton.Button active size="small" /> : summary.out_of_stock_count}
            </div>
            <div style={{ fontSize: 12, color: '#6B7280', marginTop: 4 }}>Needs restocking</div>
          </div>
        </div>
      )}

      {viewState === 'LIST' && (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', background: 'var(--card-bg)', borderRadius: 10, boxShadow: '0 1px 3px rgba(0,0,0,0.1)', overflow: 'hidden' }}>
          <div style={{ padding: 16, borderBottom: '1px solid var(--card-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', gap: 16, flex: 1 }}>
              <Input.Search
                ref={searchInputRef}
                placeholder="Search by name, alias, HSN code..."
                style={{ width: 300 }}
                value={search}
                onChange={e => setSearch(e.target.value)}
                allowClear
              />
              <Select
                value={categoryFilter}
                onChange={setCategoryFilter}
                style={{ width: 180 }}
                options={[{ label: 'All Groups', value: 'ALL' }, ...groups.map(c => ({ label: c.name, value: c.id }))]}
              />
              <div style={{ display: 'flex', background: '#F3F4F6', padding: 2, borderRadius: 6 }}>
                {[
                  { label: 'All', val: 'ALL' },
                  { label: 'In Stock', val: 'IN_STOCK' },
                  { label: 'Low Stock', val: 'LOW' },
                  { label: 'Out of Stock', val: 'OUT' }
                ].map(f => (
                  <div
                    key={f.val}
                    onClick={() => setFilterType(f.val)}
                    style={{
                      padding: '4px 12px', fontSize: 13, cursor: 'pointer', borderRadius: 4,
                      background: filterType === f.val ? '#fff' : 'transparent',
                      color: filterType === f.val ? COLORS.navy : '#6B7280',
                      fontWeight: filterType === f.val ? 500 : 400,
                      boxShadow: filterType === f.val ? '0 1px 2px rgba(0,0,0,0.05)' : 'none'
                    }}
                  >
                    {f.label}
                  </div>
                ))}
              </div>
              <Select
                value={sortField}
                onChange={setSortField}
                style={{ width: 150 }}
                options={[
                  { label: 'Name ↑', value: 'name_asc' },
                  { label: 'Name ↓', value: 'name_desc' },
                  { label: 'Stock ↑', value: 'stock_asc' },
                  { label: 'Stock ↓', value: 'stock_desc' },
                  { label: 'Value ↑', value: 'value_asc' },
                  { label: 'Value ↓', value: 'value_desc' },
                ]}
              />
            </div>
            <div style={{ fontSize: 13, color: '#6B7280' }}>
              {filteredItems.length} items
            </div>
          </div>
          
          <div style={{ flex: 1, overflow: 'auto' }}>
            {loading ? (
              <div style={{ padding: 20 }}>
                <Skeleton active paragraph={{ rows: 5 }} />
              </div>
            ) : filteredItems.length === 0 ? (
              <div style={{ padding: 60, textAlign: 'center' }}>
                <PackageOpen size={48} color="#D1D5DB" style={{ marginBottom: 16 }} />
                <div style={{ fontSize: 16, fontWeight: 500, color: COLORS.navy, marginBottom: 8 }}>No items found</div>
                <div style={{ fontSize: 13, color: '#6B7280', marginBottom: 24 }}>Try adjusting your filters or search.</div>
              </div>
            ) : (
              <Table
                dataSource={filteredItems}
                columns={columns}
                rowKey="id"
                pagination={false}
                size="small"
                rowClassName={(r, i) => `table-row ${i === focusedIndex ? 'focused-row' : ''} ${r.current_stock <= 0 ? 'row-red' : r.current_stock <= r.reorder_level ? 'row-amber' : ''}`}
                onRow={(record, idx) => ({
                  onClick: () => {
                    setFocusedIndex(idx)
                    openDetail(record)
                  }
                })}
              />
            )}
          </div>
        </div>
      )}

      {viewState === 'DETAIL' && selectedItem && (
        <div style={{ flex: 1, animation: 'fadeIn 0.2s ease-in-out' }}>
          <StockDetail
            item={selectedItem}
            activeTab={activeTab}
            setActiveTab={setActiveTab}
            onEdit={() => setItemDrawerOpen(true)}
            onAdjust={() => setAdjustDrawerOpen(true)}
            onBack={() => setViewState('LIST')}
            movements={movements}
            movementsLoading={movementsLoading}
            loadStockMovements={(from, to) => loadStockMovements(selectedItem.id, from, to)}
          />
        </div>
      )}

      <StockItemDrawer 
        open={itemDrawerOpen} 
        onClose={() => setItemDrawerOpen(false)} 
        item={selectedItem}
        onSuccess={updateDetailItem}
        onAddGroup={() => setGroupDrawerOpen(true)}
        onAddUnit={() => { setUnitDrawerMode('create'); setUnitDrawerOpen(true); }}
        groups={groups}
        groupTree={groupTree}
        units={units}
        gstRates={gstRates}
      />
      <StockAdjustmentDrawer 
        open={adjustDrawerOpen} 
        onClose={() => setAdjustDrawerOpen(false)} 
        item={selectedItem}
        onSuccess={updateDetailItem}
      />
      <StockGroupDrawer 
        open={groupDrawerOpen} 
        onClose={() => { setGroupDrawerOpen(false); fetchGroups(); }} 
      />
      <AddUnitDrawer 
        open={unitDrawerOpen} 
        onClose={() => { setUnitDrawerOpen(false); fetchUnits(); }} 
        defaultIsCreating={unitDrawerMode === 'create'} 
      />

      <div style={{ marginTop: 24, marginBottom: 32, display: 'flex', gap: 24, fontSize: 12, color: '#6B7280', padding: '12px 16px', background: 'var(--card-bg)', borderRadius: 8, border: '1px solid var(--card-border)' }}>
        {viewState === 'LIST' ? (
          <>
            <div><kbd style={{ padding: '2px 6px', background: '#F3F4F6', borderRadius: 4, marginRight: 4 }}>↑↓</kbd> Navigate</div>
            <div><kbd style={{ padding: '2px 6px', background: '#F3F4F6', borderRadius: 4, marginRight: 4 }}>Enter</kbd> View</div>
            <div><kbd style={{ padding: '2px 6px', background: '#F3F4F6', borderRadius: 4, marginRight: 4 }}>E</kbd> Alter</div>
            <div><kbd style={{ padding: '2px 6px', background: '#F3F4F6', borderRadius: 4, marginRight: 4 }}>A</kbd> Adjust</div>
            <div><kbd style={{ padding: '2px 6px', background: '#F3F4F6', borderRadius: 4, marginRight: 4 }}>+</kbd> Create</div>
            <div><kbd style={{ padding: '2px 6px', background: '#F3F4F6', borderRadius: 4, marginRight: 4 }}>/</kbd> Search</div>
          </>
        ) : (
          <>
            <div><kbd style={{ padding: '2px 6px', background: '#F3F4F6', borderRadius: 4, marginRight: 4 }}>1,2,3</kbd> Sections</div>
            <div><kbd style={{ padding: '2px 6px', background: '#F3F4F6', borderRadius: 4, marginRight: 4 }}>E</kbd> Alter</div>
            <div><kbd style={{ padding: '2px 6px', background: '#F3F4F6', borderRadius: 4, marginRight: 4 }}>A</kbd> Stock Journal</div>
            <div><kbd style={{ padding: '2px 6px', background: '#F3F4F6', borderRadius: 4, marginRight: 4 }}>Esc</kbd> Back</div>
          </>
        )}
      </div>

      <style jsx global>{`
        .focused-row { 
          background: #EAE0CF15 !important; 
          border-left: 2px solid #111844 !important;
        }
        .row-red { border-left: 2px solid #FEF2F2; }
        .row-amber { border-left: 2px solid #FFFBEB; }
        .table-row { transition: all 0.2s; cursor: pointer; border-left: 2px solid transparent; background: #fff; }
        .table-row:hover { background: #F7F8FA; }
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
      `}</style>
    </div>
  )
}
