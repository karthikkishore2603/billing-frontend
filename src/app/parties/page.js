'use client'

import React, { useState, useEffect, useMemo, useRef } from 'react'
import { Drawer, Input, Collapse, Divider, Button, message, Skeleton, Result, Alert } from 'antd'
import { 
  Search, MoreHorizontal, Users, ArrowLeft, Phone, Building2,
  CheckCircle, FileText, ArrowDownLeft, ArrowUpRight, User, Building, Plus, AlertTriangle
} from 'lucide-react'
import { useCompany } from '@/context/CompanyContext'
import { api } from '@/lib/api-client'
import OrgLedger from '@/components/parties/OrgLedger'
import AddPartyFlow from '@/components/parties/AddPartyFlow'

// Utilities
const formatCurrency = (amount) => {
  if (amount === undefined || amount === null) return '₹0'
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount)
}

const formatDate = (dateString) => {
  if (!dateString) return ''
  const date = new Date(dateString)
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  }).format(date)
}

// Brand Colors
const COLORS = {
  navy: '#111844',
  medium: '#4B5694',
  muted: '#7288AE',
  cream: '#EAE0CF',
}

export default function PartiesPage() {
  const { activeCompanyId, activeFyId } = useCompany()
  
  const [viewState, setViewState] = useState('LIST') // 'LIST', 'DETAIL', 'LEDGER'
  const [selectedParty, setSelectedParty] = useState(null)
  
  // List State
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('ALL')
  const [focusedIndex, setFocusedIndex] = useState(0)
  
  const [parties, setParties] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  
  // Detail State
  const [activeTab, setActiveTab] = useState('1')
  const [outTabOrgFilter, setOutTabOrgFilter] = useState('ALL')
  const [focusedOrgIndex, setFocusedOrgIndex] = useState(0)
  const [detailLoading, setDetailLoading] = useState(false)
  
  // Ledger State
  const [selectedOrg, setSelectedOrg] = useState(null)
  
  // Drawers
  const [addDrawerOpen, setAddDrawerOpen] = useState(false)
  const [editDrawerOpen, setEditDrawerOpen] = useState(false)
  const [saving, setSaving] = useState(false)

  const searchInputRef = useRef(null)

  const fetchParties = async () => {
    if (!activeCompanyId) return
    setLoading(true)
    setError(null)
    try {
      const params = { company_id: activeCompanyId }
      if (search) params.search = search
      if (filter !== 'ALL') params.type = filter

      const data = await api.getParties(params)
      setParties(data || [])
      setFocusedIndex(0)
    } catch (err) {
      setError(err.message)
      message.error('Failed to load parties')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchParties()
    }, 300)
    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeCompanyId, activeFyId, search, filter])

  const loadPartyDetail = async (partyId) => {
    setDetailLoading(true)
    setViewState('DETAIL')
    setActiveTab('1')
    try {
      const data = await api.getParty(partyId, activeCompanyId)
      setSelectedParty(data)
    } catch (err) {
      message.error('Failed to load party details')
      setViewState('LIST')
    } finally {
      setDetailLoading(false)
    }
  }

  const handleSaveParty = async (formData) => {
    setSaving(true)
    try {
      const payload = {
        company_id: activeCompanyId,
        name: formData.name,
        phone: formData.phone,
        email: formData.email,
        type: formData.type,
        credit_limit: parseFloat(formData.credit_limit) || 0,
        credit_days: parseInt(formData.credit_days) || 30,
        organisations: formData.organisations.map(org => ({
          legal_name: org.legal_name,
          gstin: org.gstin,
          address: org.address,
          city: org.city,
          state: org.state,
          state_code: org.state_code,
          pincode: org.pincode,
          credit_limit: parseFloat(org.credit_limit) || 0,
          credit_days: parseInt(org.credit_days) || 30,
          opening_balance: parseFloat(org.opening_balance) || 0,
          opening_type: org.opening_type || 'DR',
        }))
      }
      await api.createParty(payload)
      message.success('Party added successfully')
      setAddDrawerOpen(false)
      fetchParties()
    } catch (err) {
      message.error(err.message || 'Failed to save party')
    } finally {
      setSaving(false)
    }
  }

  const handleUpdateParty = async (partyId, formData) => {
    setSaving(true)
    try {
      await api.updateParty(partyId, {
        name: formData.name,
        email: formData.email,
        type: formData.type,
        credit_limit: parseFloat(formData.credit_limit) || 0,
        credit_days: parseInt(formData.credit_days) || 30,
      })
      for (const org of formData.organisations) {
        if (org.id) {
          await api.updateOrganisation(org.id, org)
        } else {
          await api.createOrganisation({ ...org, party_id: partyId, company_id: activeCompanyId })
        }
      }
      message.success('Party updated successfully')
      setEditDrawerOpen(false)
      loadPartyDetail(partyId)
      fetchParties()
    } catch (err) {
      message.error(err.message || 'Failed to update party')
    } finally {
      setSaving(false)
    }
  }

  useEffect(() => {
    const handleKeyDown = (e) => {
      const isInput = e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT'
      
      if (e.key === 'Escape') {
        if (addDrawerOpen) setAddDrawerOpen(false)
        else if (editDrawerOpen) setEditDrawerOpen(false)
        else if (viewState === 'LEDGER') { setViewState('DETAIL'); setSelectedOrg(null) }
        else if (viewState === 'DETAIL') { setViewState('LIST'); setSelectedParty(null) }
        else if (isInput && e.target === searchInputRef.current) { setSearch(''); searchInputRef.current.blur() }
        return
      }

      if (addDrawerOpen || editDrawerOpen) return

      if (viewState === 'LIST') {
        if (e.key === 'ArrowDown') {
          e.preventDefault()
          setFocusedIndex(prev => Math.min(prev + 1, parties.length - 1))
        } else if (e.key === 'ArrowUp') {
          e.preventDefault()
          setFocusedIndex(prev => Math.max(prev - 1, 0))
        } else if (e.key === 'Enter' && !isInput) {
          e.preventDefault()
          if (parties[focusedIndex]) {
            loadPartyDetail(parties[focusedIndex].id)
          }
        } else if (e.key === '/' && !isInput) {
          e.preventDefault()
          searchInputRef.current?.focus()
        } else if (!isInput) {
          if (e.key === '1') setFilter('ALL')
          if (e.key === '2') setFilter('CUSTOMER')
          if (e.key === '3') setFilter('SUPPLIER')
          if (e.key === '4') setFilter('BOTH')
          if (e.key.toLowerCase() === 'e' && parties[focusedIndex]) {
            loadPartyDetail(parties[focusedIndex].id).then(() => setEditDrawerOpen(true))
          }
        }
      } else if (viewState === 'DETAIL') {
        if (!isInput) {
          if (e.key === '1') setActiveTab('1')
          if (e.key === '2') setActiveTab('2')
          if (e.key === '3') setActiveTab('3')
          if (e.key.toLowerCase() === 'e') setEditDrawerOpen(true)
          
          if (activeTab === '1' && selectedParty) {
            if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
              e.preventDefault()
              setFocusedOrgIndex(prev => Math.min(prev + 1, (selectedParty.organisations?.length || 1) - 1))
            } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
              e.preventDefault()
              setFocusedOrgIndex(prev => Math.max(prev - 1, 0))
            } else if (e.key === 'Enter') {
              e.preventDefault()
              if (selectedParty.organisations?.[focusedOrgIndex]) {
                setSelectedOrg(selectedParty.organisations[focusedOrgIndex])
                setViewState('LEDGER')
              }
            }
          }
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [viewState, parties, focusedIndex, addDrawerOpen, editDrawerOpen, selectedParty, activeTab, focusedOrgIndex])

  useEffect(() => {
    document.title = "Parties & Accounts — KBillings"
    if (viewState === 'LIST') searchInputRef.current?.focus()
  }, [viewState])

  const getTypeBadge = (type) => {
    switch(type) {
      case 'CUSTOMER': return <span style={{ background: '#EFF6FF', color: '#1D4ED8', padding: '2px 8px', borderRadius: 4, fontSize: 11, fontWeight: 500 }}>Customer</span>
      case 'SUPPLIER': return <span style={{ background: '#FFFBEB', color: '#B45309', padding: '2px 8px', borderRadius: 4, fontSize: 11, fontWeight: 500 }}>Supplier</span>
      case 'BOTH': return <span style={{ background: '#F5F3FF', color: '#6D28D9', padding: '2px 8px', borderRadius: 4, fontSize: 11, fontWeight: 500 }}>Both</span>
      default: return null
    }
  }

  return (
    <div style={{ height: '100vh', display: 'flex', flexDirection: 'column', backgroundColor: '#FAFAFA' }}>
      <div style={{ flex: 1, position: 'relative', overflow: 'hidden' }}>
        
        {/* LIST VIEW */}
        <div style={{ 
          position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, padding: 24,
          opacity: viewState === 'LIST' ? 1 : 0, 
          transform: viewState === 'LIST' ? 'scale(1)' : 'scale(0.98)',
          pointerEvents: viewState === 'LIST' ? 'auto' : 'none',
          transition: 'all 0.2s ease-in-out',
          display: 'flex', flexDirection: 'column'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 24 }}>
            <div>
              <h1 style={{ fontSize: 20, fontWeight: 600, color: COLORS.navy, margin: 0 }}>Parties & Accounts</h1>
              <div style={{ fontSize: 12, color: '#6B7280', marginTop: 4 }}>Manage your customers and suppliers</div>
            </div>
            <button 
              onClick={() => setAddDrawerOpen(true)}
              style={{ background: COLORS.navy, color: '#fff', border: 'none', borderRadius: 6, padding: '8px 16px', fontSize: 13, fontWeight: 500, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}
            >
              + Add Party
            </button>
          </div>

          <div style={{ marginBottom: 20 }}>
            <div style={{ position: 'relative', marginBottom: 16 }}>
              <Search size={16} color="#9CA3AF" style={{ position: 'absolute', left: 12, top: 12 }} />
              <input 
                ref={searchInputRef}
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search by name, phone, GSTIN... or press ↑↓ to navigate"
                style={{ width: '100%', height: 40, paddingLeft: 36, paddingRight: 16, borderRadius: 8, border: '1px solid var(--card-border)', fontSize: 14, outline: 'none', transition: 'border 0.2s' }}
                onFocus={e => e.target.style.borderColor = COLORS.navy}
                onBlur={e => e.target.style.borderColor = '#E5E7EB'}
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', gap: 8 }}>
                {['ALL', 'CUSTOMER', 'SUPPLIER', 'BOTH'].map(pill => (
                  <button 
                    key={pill}
                    onClick={() => setFilter(pill)}
                    style={{ 
                      padding: '4px 12px', borderRadius: 16, fontSize: 12, fontWeight: 500, cursor: 'pointer',
                      border: filter === pill ? '1px solid ' + COLORS.navy : '1px solid #E5E7EB',
                      background: filter === pill ? COLORS.navy : '#fff',
                      color: filter === pill ? '#fff' : '#4B5563',
                      transition: 'all 0.1s'
                    }}
                  >
                    {pill === 'ALL' ? 'All' : pill.charAt(0) + pill.slice(1).toLowerCase()}
                  </button>
                ))}
              </div>
              <div style={{ fontSize: 12, color: '#6B7280' }}>{parties.length} parties</div>
            </div>
          </div>

          <div style={{ flex: 1, background: 'var(--card-bg)', borderRadius: 10, border: '1px solid var(--card-border)', boxShadow: '0 1px 3px rgba(0,0,0,0.05)', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', alignItems: 'center', height: 36, background: '#F7F8FA', borderBottom: '1px solid var(--card-border)', fontSize: 10, textTransform: 'uppercase', color: '#9CA3AF', fontWeight: 600, padding: '0 16px' }}>
              <div style={{ width: 40 }}>#</div>
              <div style={{ flex: 1 }}>Party Name</div>
              <div style={{ width: 100, textAlign: 'center' }}>Organisations</div>
              <div style={{ width: 180, textAlign: 'right' }}>Outstanding</div>
              <div style={{ width: 100, textAlign: 'center' }}>Type</div>
              <div style={{ width: 120, textAlign: 'center' }}>Last Transaction</div>
              <div style={{ width: 80, textAlign: 'center' }}>Actions</div>
            </div>
            
            <div style={{ flex: 1, overflowY: 'auto' }}>
              {loading ? (
                Array(5).fill(0).map((_, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', height: 52, padding: '0 16px', borderBottom: '0.5px solid #F3F4F6' }}>
                    <Skeleton active paragraph={false} title={{ width: '100%' }} />
                  </div>
                ))
              ) : error ? (
                <div style={{ padding: 40 }}><Alert type="error" message="Failed to load parties" description={error} showIcon action={<Button onClick={fetchParties}>Retry</Button>} /></div>
              ) : parties.length === 0 ? (
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', color: '#9CA3AF' }}>
                  <Users size={60} style={{ marginBottom: 16, opacity: 0.5 }} />
                  <div style={{ fontSize: 14 }}>{search ? `No results for '${search}'` : 'No parties found'}</div>
                  <button onClick={() => setAddDrawerOpen(true)} style={{ marginTop: 12, color: COLORS.navy, background: 'none', border: 'none', fontWeight: 500, cursor: 'pointer' }}>+ Add Party</button>
                </div>
              ) : (
                parties.map((party, idx) => {
                  const isFocused = idx === focusedIndex
                  const orgs = party.organisations || []
                  const totalOut = orgs.reduce((sum, o) => sum + (parseFloat(o.outstanding) || 0), 0)
                  return (
                    <div 
                      key={party.id} onClick={() => { setFocusedIndex(idx); loadPartyDetail(party.id); }} onMouseEnter={() => setFocusedIndex(idx)}
                      style={{ 
                        display: 'flex', alignItems: 'center', height: 52, padding: '0 16px', borderBottom: '0.5px solid #F3F4F6', cursor: 'pointer',
                        background: isFocused ? `${COLORS.cream}15` : '#fff', borderLeft: isFocused ? `2px solid ${COLORS.navy}` : '2px solid transparent',
                      }}
                    >
                      <div style={{ width: 40, fontSize: 12, color: isFocused ? COLORS.navy : '#9CA3AF' }}>{isFocused ? '▶' : idx + 1}</div>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: 13, fontWeight: 500, color: '#0A0A0A' }}>{party.name}</div>
                        <div style={{ fontSize: 11, color: '#6B7280' }}>{party.phone}</div>
                      </div>
                      <div style={{ width: 100, textAlign: 'center' }}>
                        <span style={{ background: '#F3F4F6', borderRadius: 4, padding: '2px 8px', fontSize: 11, color: '#4B5563' }}>{orgs.length} orgs</span>
                      </div>
                      <div style={{ width: 180, textAlign: 'right', display: 'flex', flexDirection: 'column', gap: 4 }}>
                        <span style={{ fontFamily: 'monospace', fontSize: 13, fontWeight: 500, color: totalOut > 0 ? '#D97706' : '#16A34A' }}>
                          {totalOut === 0 ? 'Clear ✓' : formatCurrency(totalOut)}
                        </span>
                      </div>
                      <div style={{ width: 100, textAlign: 'center' }}>{getTypeBadge(party.type)}</div>
                      <div style={{ width: 120, textAlign: 'center', fontSize: 12, color: '#6B7280' }}>{formatDate(party.updatedAt)}</div>
                      <div style={{ width: 80, textAlign: 'center' }} onClick={e => e.stopPropagation()}>
                        <button style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9CA3AF' }}><MoreHorizontal size={16} /></button>
                      </div>
                    </div>
                  )
                })
              )}
            </div>
          </div>
        </div>

        {/* DETAIL VIEW */}
        <div style={{ 
          position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, padding: 24, overflowY: 'auto',
          opacity: viewState === 'DETAIL' ? 1 : 0, 
          transform: viewState === 'DETAIL' ? 'scale(1)' : 'scale(1.02)',
          pointerEvents: viewState === 'DETAIL' ? 'auto' : 'none',
          transition: 'all 0.2s ease-in-out'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', marginBottom: 20 }}>
            <button onClick={() => setViewState('LIST')} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6B7280', fontSize: 13, display: 'flex', alignItems: 'center', gap: 4, padding: 0 }}>
              <ArrowLeft size={14} /> Parties
            </button>
            <div style={{ color: '#D1D5DB', margin: '0 12px' }}>|</div>
            <div style={{ fontSize: 13, color: '#9CA3AF' }}>Parties & Accounts › <span style={{ color: '#111844', fontWeight: 500 }}>{selectedParty?.name || 'Loading...'}</span></div>
          </div>

          {detailLoading ? (
            <Skeleton active />
          ) : selectedParty ? (
            <>
              <div style={{ background: 'var(--card-bg)', border: '1px solid var(--card-border)', borderRadius: 10, padding: 20, marginBottom: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                  <div style={{ width: 48, height: 48, borderRadius: '50%', background: COLORS.navy, color: COLORS.cream, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, fontWeight: 600 }}>
                    {selectedParty.name?.substring(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <div style={{ fontSize: 20, fontWeight: 600, color: COLORS.navy }}>{selectedParty.name}</div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: '#6B7280', marginTop: 4 }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><Phone size={12}/> +91 {selectedParty.phone}</span>
                      {selectedParty.email && <><span style={{ color: '#D1D5DB' }}>·</span><span>{selectedParty.email}</span></>}
                      <span style={{ color: '#D1D5DB' }}>·</span>
                      {getTypeBadge(selectedParty.type)}
                      <span style={{ color: '#D1D5DB' }}>·</span>
                      <span>{selectedParty.credit_days || 0} days credit</span>
                    </div>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button onClick={() => setEditDrawerOpen(true)} style={{ background: 'none', border: '1px solid var(--card-border)', borderRadius: 6, padding: '6px 12px', fontSize: 12, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, color: '#4B5563' }}><span style={{ background: '#F3F4F6', padding: '2px 4px', borderRadius: 4, fontSize: 10, color: '#9CA3AF' }}>E</span> Edit</button>
                  <button style={{ background: '#FEF2F2', border: '1px solid #FECACA', borderRadius: 6, padding: '6px 12px', fontSize: 12, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, color: '#DC2626' }}><span style={{ background: '#FEE2E2', padding: '2px 4px', borderRadius: 4, fontSize: 10, color: '#EF4444' }}>Ctrl+Del</span> Delete</button>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 24 }}>
                <div style={{ background: 'var(--card-bg)', padding: 16, borderRadius: 8, border: '1px solid var(--card-border)' }}>
                  <div style={{ fontSize: 12, color: '#6B7280', marginBottom: 4 }}>Total Invoices</div>
                  <div style={{ fontSize: 20, fontWeight: 600, color: COLORS.navy, fontFamily: 'monospace' }}>
                    {selectedParty.outstanding_invoices?.length || 0} invoices
                  </div>
                  <div style={{ fontSize: 11, color: '#9CA3AF', marginTop: 4 }}>Unpaid this FY</div>
                </div>
                <div style={{ background: 'var(--card-bg)', padding: 16, borderRadius: 8, border: '1px solid var(--card-border)' }}>
                  <div style={{ fontSize: 12, color: '#6B7280', marginBottom: 4 }}>Credit Limit</div>
                  <div style={{ fontSize: 20, fontWeight: 600, color: COLORS.navy, fontFamily: 'monospace' }}>
                    {selectedParty.credit_limit === 0 ? 'No Limit' : formatCurrency(selectedParty.credit_limit)}
                  </div>
                  {selectedParty.credit_limit > 0 && <div style={{ fontSize: 11, color: '#16A34A', marginTop: 4 }}>{formatCurrency(selectedParty.credit_limit - (selectedParty.total_outstanding || 0))} available</div>}
                </div>
                <div style={{ background: 'var(--card-bg)', padding: 16, borderRadius: 8, border: '1px solid var(--card-border)' }}>
                  <div style={{ fontSize: 12, color: '#6B7280', marginBottom: 4 }}>Total Business</div>
                  <div style={{ fontSize: 20, fontWeight: 600, color: COLORS.navy, fontFamily: 'monospace' }}>
                    {formatCurrency(selectedParty.total_business || 0)}
                  </div>
                  <div style={{ fontSize: 11, color: '#9CA3AF', marginTop: 4 }}>This FY</div>
                </div>
                <div style={{ background: 'var(--card-bg)', padding: 16, borderRadius: 8, border: '1px solid var(--card-border)' }}>
                  <div style={{ fontSize: 12, color: '#6B7280', marginBottom: 4 }}>Total Outstanding</div>
                  <div style={{ fontSize: 20, fontWeight: 600, color: COLORS.navy }}>
                    {formatCurrency(selectedParty.total_outstanding || 0)}
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', borderBottom: '1px solid var(--card-border)', marginBottom: 24 }}>
                {[{ id: '1', label: 'Organisations' }, { id: '2', label: 'Outstanding Invoices' }, { id: '3', label: 'Recent Transactions' }].map(tab => (
                  <div key={tab.id} onClick={() => setActiveTab(tab.id)} style={{ height: 40, padding: '0 20px', cursor: 'pointer', fontSize: 13, display: 'flex', alignItems: 'center', gap: 8, borderBottom: activeTab === tab.id ? `2px solid ${COLORS.navy}` : '2px solid transparent', color: activeTab === tab.id ? COLORS.navy : '#6B7280', fontWeight: activeTab === tab.id ? 500 : 400 }}>
                    <span style={{ fontSize: 10, background: activeTab === tab.id ? '#F3F4F6' : 'transparent', padding: '2px 4px', borderRadius: 4, color: '#9CA3AF' }}>{tab.id}</span>{tab.label}
                  </div>
                ))}
              </div>

              {activeTab === '1' && (
                <div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 16 }}>
                    {(selectedParty.organisations || []).map((org, idx) => {
                      const isOrgFocused = focusedOrgIndex === idx
                      return (
                        <div key={org.id} onClick={() => { setFocusedOrgIndex(idx); setSelectedOrg(org); setViewState('LEDGER'); }} onMouseEnter={(e) => { setFocusedOrgIndex(idx); e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.05)'; e.currentTarget.style.borderColor = COLORS.medium }} onMouseLeave={(e) => { e.currentTarget.style.boxShadow = 'none'; if (!isOrgFocused) e.currentTarget.style.borderColor = '#E8EAED' }} style={{ background: isOrgFocused ? `${COLORS.cream}15` : '#fff', border: isOrgFocused ? `1px solid ${COLORS.navy}` : '1px solid #E8EAED', borderRadius: 8, padding: 16, position: 'relative', transition: 'all 0.2s', cursor: 'pointer' }}>
                          <div style={{ position: 'absolute', top: 16, right: 16, fontSize: 11, color: COLORS.medium, fontWeight: 500 }}>View Ledger →</div>
                          <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start', marginBottom: 16, paddingRight: 80 }}>
                            <Building2 size={16} color="#4B5694" style={{ marginTop: 2 }} />
                            <div><div style={{ fontSize: 14, fontWeight: 600, color: COLORS.navy }}>{org.legal_name}</div><div style={{ fontSize: 11, color: '#6B7280', marginTop: 2 }}>{org.gstin || 'No GSTIN'} · {org.city || 'No City'}</div></div>
                          </div>
                          <div style={{ display: 'flex', gap: 24, marginBottom: 16 }}>
                            <div style={{ flex: 1 }}><div style={{ fontSize: 10, textTransform: 'uppercase', color: '#9CA3AF', marginBottom: 4 }}>Outstanding</div><div style={{ fontSize: 18, fontWeight: 600, fontFamily: 'monospace', color: org.outstanding === 0 ? '#16A34A' : '#D97706' }}>{formatCurrency(org.outstanding)}</div></div>
                            <div style={{ flex: 1 }}><div style={{ fontSize: 10, textTransform: 'uppercase', color: '#9CA3AF', marginBottom: 4 }}>Credit Limit</div><div style={{ fontSize: 16, fontWeight: 500, fontFamily: 'monospace', color: COLORS.navy }}>{org.credit_limit === 0 ? 'No limit' : formatCurrency(org.credit_limit)}</div></div>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}

              {activeTab === '2' && (
                <div style={{ background: 'var(--card-bg)', borderRadius: 8, border: '1px solid var(--card-border)', overflow: 'hidden' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
                    <thead>
                      <tr style={{ background: '#F7F8FA', borderBottom: '1px solid var(--card-border)', textAlign: 'left', color: '#9CA3AF', textTransform: 'uppercase', fontSize: 10 }}>
                        <th style={{ padding: '12px 16px', fontWeight: 600 }}>Invoice No</th><th style={{ padding: '12px 16px', fontWeight: 600 }}>Date</th><th style={{ padding: '12px 16px', fontWeight: 600, textAlign: 'right' }}>Amount</th><th style={{ padding: '12px 16px', fontWeight: 600, textAlign: 'right' }}>Balance</th><th style={{ padding: '12px 16px', fontWeight: 600, textAlign: 'center' }}>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(selectedParty.outstanding_invoices || []).map(inv => (
                        <tr key={inv.id} style={{ borderBottom: '1px solid #F3F4F6' }}>
                          <td style={{ padding: '12px 16px', fontWeight: 500 }}>{inv.invoice_number}</td><td style={{ padding: '12px 16px', color: '#6B7280' }}>{formatDate(inv.date)}</td><td style={{ padding: '12px 16px', textAlign: 'right', fontFamily: 'monospace' }}>{formatCurrency(inv.total_amount)}</td><td style={{ padding: '12px 16px', textAlign: 'right', fontFamily: 'monospace', fontWeight: 500 }}>{formatCurrency(inv.balance_due)}</td>
                          <td style={{ padding: '12px 16px', textAlign: 'center' }}><span style={{ background: '#FFFBEB', color: '#D97706', padding: '2px 8px', borderRadius: 4, fontSize: 10, fontWeight: 600 }}>{inv.status}</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {activeTab === '3' && (
                <div style={{ background: 'var(--card-bg)', borderRadius: 8, border: '1px solid var(--card-border)', overflow: 'hidden' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
                    <thead>
                      <tr style={{ background: '#F7F8FA', borderBottom: '1px solid var(--card-border)', textAlign: 'left', color: '#9CA3AF', textTransform: 'uppercase', fontSize: 10 }}>
                        <th style={{ padding: '12px 16px', fontWeight: 600 }}>Date</th><th style={{ padding: '12px 16px', fontWeight: 600 }}>Type</th><th style={{ padding: '12px 16px', fontWeight: 600 }}>Reference</th><th style={{ padding: '12px 16px', fontWeight: 600, textAlign: 'right' }}>Amount</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(selectedParty.recent_transactions || []).map(txn => (
                        <tr key={txn.id} style={{ borderBottom: '1px solid #F3F4F6' }}>
                          <td style={{ padding: '12px 16px', color: '#6B7280' }}>{formatDate(txn.date)}</td><td style={{ padding: '12px 16px' }}>{txn.type}</td><td style={{ padding: '12px 16px', fontWeight: 500 }}>{txn.ref}</td><td style={{ padding: '12px 16px', textAlign: 'right', fontFamily: 'monospace' }}>{formatCurrency(txn.amount)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          ) : null}
        </div>

        {/* LEDGER VIEW */}
        {viewState === 'LEDGER' && selectedOrg && (
          <OrgLedger orgData={selectedOrg} onBack={() => { setViewState('DETAIL'); setSelectedOrg(null); }} />
        )}

      </div>

      <div style={{ height: 32, background: COLORS.navy, color: '#9CA3AF', display: 'flex', alignItems: 'center', padding: '0 16px', fontSize: 11, fontWeight: 500, letterSpacing: 0.5, borderTop: `1px solid ${COLORS.navy}` }}>
        {viewState === 'LIST' ? (
          <div style={{ display: 'flex', gap: 24 }}>
            <span><span style={{ color: '#fff' }}>[↑↓]</span> Navigate</span><span><span style={{ color: '#fff' }}>[Enter]</span> Open</span><span><span style={{ color: '#fff' }}>[/]</span> Search</span><span><span style={{ color: '#fff' }}>[+]</span> Add Party</span>
          </div>
        ) : viewState === 'DETAIL' ? (
          <div style={{ display: 'flex', gap: 24 }}>
            <span><span style={{ color: '#fff' }}>[1][2][3]</span> Tabs</span>
            {activeTab === '1' && <span><span style={{ color: '#fff' }}>[↑↓]</span> Navigate Orgs</span>}
            {activeTab === '1' && <span><span style={{ color: '#fff' }}>[Enter]</span> Open Ledger</span>}
            <span><span style={{ color: '#fff' }}>[E]</span> Edit</span><span><span style={{ color: '#fff' }}>[Esc]</span> Back</span>
          </div>
        ) : null}
      </div>

      <Drawer title="Edit Party" placement="right" size="default" onClose={() => setEditDrawerOpen(false)} open={editDrawerOpen} bodyStyle={{ padding: 0 }}>
        {selectedParty && <EditPartyFlow party={selectedParty} saving={saving} onSave={(data) => handleUpdateParty(selectedParty.id, data)} onClose={() => setEditDrawerOpen(false)} />}
      </Drawer>

      <Drawer title="Add New Party" placement="right" size="default" onClose={() => setAddDrawerOpen(false)} open={addDrawerOpen} bodyStyle={{ padding: 0 }}>
        <AddPartyFlow saving={saving} onSave={handleSaveParty} onClose={() => setAddDrawerOpen(false)} />
      </Drawer>
    </div>
  )
}

function EditPartyFlow({ party, saving, onSave, onClose }) {
  const [formData, setFormData] = useState({
    name: party.name || '', phone: party.phone || '', email: party.email || '', type: party.type || 'CUSTOMER',
    credit_limit: party.credit_limit || 0, credit_days: party.credit_days || 30, organisations: party.organisations || []
  })

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div style={{ padding: 24, flex: 1, overflowY: 'auto' }}>
        <div style={{ marginBottom: 16 }}><label style={{ display: 'block', fontSize: 12, marginBottom: 4 }}>Name *</label><Input value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} /></div>
        <div style={{ marginBottom: 16 }}><label style={{ display: 'block', fontSize: 12, marginBottom: 4 }}>Phone (Disabled)</label><Input value={formData.phone} disabled /></div>
        <div style={{ marginBottom: 16 }}><label style={{ display: 'block', fontSize: 12, marginBottom: 4 }}>Email</label><Input value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} /></div>
        <div style={{ marginBottom: 16 }}><label style={{ display: 'block', fontSize: 12, marginBottom: 4 }}>Type</label>
          <select value={formData.type} onChange={e => setFormData({...formData, type: e.target.value})} style={{ width: '100%', height: 32, border: '1px solid #d9d9d9', borderRadius: 6 }}>
            <option value="CUSTOMER">Customer</option><option value="SUPPLIER">Supplier</option><option value="BOTH">Both</option>
          </select>
        </div>
        <div style={{ display: 'flex', gap: 16, marginBottom: 16 }}>
          <div style={{ flex: 1 }}><label style={{ display: 'block', fontSize: 12, marginBottom: 4 }}>Credit Limit</label><Input type="number" value={formData.credit_limit} onChange={e => setFormData({...formData, credit_limit: e.target.value})} /></div>
          <div style={{ flex: 1 }}><label style={{ display: 'block', fontSize: 12, marginBottom: 4 }}>Credit Days</label><Input type="number" value={formData.credit_days} onChange={e => setFormData({...formData, credit_days: e.target.value})} /></div>
        </div>
        
        <Divider style={{ margin: '24px 0' }} />
        <h4 style={{ fontSize: 14, fontWeight: 500, marginBottom: 16 }}>Organisations</h4>
        {formData.organisations.map((org, i) => (
          <div key={i} style={{ border: '1px solid var(--card-border)', padding: 16, borderRadius: 8, marginBottom: 16 }}>
            <div style={{ marginBottom: 16 }}><label style={{ display: 'block', fontSize: 12, marginBottom: 4 }}>Legal Name</label><Input value={org.legal_name} onChange={e => { const orgs = [...formData.organisations]; orgs[i].legal_name = e.target.value; setFormData({...formData, organisations: orgs}) }} /></div>
            <div style={{ display: 'flex', gap: 12 }}>
              <div style={{ flex: 1 }}><label style={{ display: 'block', fontSize: 12, marginBottom: 4 }}>GSTIN</label><Input value={org.gstin} onChange={e => { const orgs = [...formData.organisations]; orgs[i].gstin = e.target.value; setFormData({...formData, organisations: orgs}) }} /></div>
              <div style={{ flex: 1 }}><label style={{ display: 'block', fontSize: 12, marginBottom: 4 }}>City</label><Input value={org.city} onChange={e => { const orgs = [...formData.organisations]; orgs[i].city = e.target.value; setFormData({...formData, organisations: orgs}) }} /></div>
            </div>
          </div>
        ))}
        <Button block icon={<Plus size={14}/>} onClick={() => setFormData({...formData, organisations: [...formData.organisations, { legal_name: '', gstin: '', city: '' }]})}>Add Org</Button>
      </div>
      
      <div style={{ padding: '16px 24px', background: 'var(--card-bg)', borderTop: '1px solid var(--card-border)', display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
        <Button onClick={onClose} disabled={saving}>Cancel</Button>
        <Button type="primary" loading={saving} onClick={() => onSave(formData)} style={{ background: '#111844' }}>Save Changes</Button>
      </div>
    </div>
  )
}
