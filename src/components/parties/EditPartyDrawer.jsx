'use client'

import { demoFetch } from '@/lib/demo/request';
import React, { useState, useEffect } from 'react'
import { Drawer, Input, Select, Button, Radio, App, Popconfirm } from 'antd'
import { Plus, X, CheckCircle, AlertCircle, Lock } from 'lucide-react'
import { useCompany } from '@/context/CompanyContext'
import { api } from '@/lib/api-client'
import { INDIAN_STATES, STATE_CODE_MAP } from '@/lib/states'

const initialOrgState = {
  legal_name: '',
  gstin: '',
  address: '',
  city: '',
  state: '',
  state_code: '',
  pincode: '',
  credit_limit: '',
  credit_days: '',
  opening_balance: '',
  opening_type: 'DR',
  gstinValid: null
}

export default function EditPartyDrawer({ open, onClose, onSuccess, partyId }) {
  const { message } = App.useApp()
  const { activeCompanyId, activeFyId } = useCompany()

  const [loading, setLoading] = useState(false)
  const [fetching, setFetching] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const [form, setForm] = useState({
    name: '',
    phone: '',
    email: '',
    type: 'CUSTOMER',
    credit_days: 30,
    credit_limit: ''
  })

  const [orgs, setOrgs] = useState([])
  const [errors, setErrors] = useState({})

  useEffect(() => {
    if (open && partyId) {
      fetchParty()
    }
  }, [open, partyId])

  const fetchParty = async () => {
    setFetching(true)
    try {
      const data = await api.getParty(partyId)
      setForm({
        name: data.name || '',
        phone: data.phone || '',
        email: data.email || '',
        type: data.type || 'CUSTOMER',
        credit_days: data.credit_days || 30,
        credit_limit: data.credit_limit || ''
      })
      setOrgs(
        data.organisations?.length > 0 
          ? data.organisations.map(o => ({ ...o, gstinValid: o.gstin ? true : null }))
          : [{ ...initialOrgState, uid: Date.now() }]
      )
    } catch (e) {
      message.error('Failed to fetch party details')
      onClose()
    } finally {
      setFetching(false)
    }
  }

  // Handle keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (open && e.ctrlKey && e.key === 'Enter') {
        e.preventDefault()
        handleSave()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [open, form, orgs])

  const validate = () => {
    const newErrors = {}
    if (!form.name.trim()) newErrors.name = 'Name is required'

    orgs.forEach((org, idx) => {
      if (!org.legal_name?.trim()) newErrors[`org_${idx}_name`] = 'Legal name required'
      if (org.gstin && org.gstinValid === false) newErrors[`org_${idx}_gstin`] = 'Invalid GSTIN'
    })

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSave = async () => {
    if (!validate()) return

    setLoading(true)
    try {
      const payload = {
        company_id: activeCompanyId,
        fy_id: activeFyId,
        ...form,
        credit_limit: form.credit_limit || 0,
        credit_days: form.credit_days || 30,
        organisations: orgs.map(org => ({
          ...org,
          credit_limit: org.credit_limit || form.credit_limit || 0,
          credit_days: org.credit_days || form.credit_days || 30,
          opening_balance: org.opening_balance || 0
        }))
      }

      await api.updateParty(partyId, payload)
      message.success('Party updated successfully')
      onSuccess?.()
      onClose()
    } catch (e) {
      message.error(e.message || 'Failed to update party')
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async () => {
    setDeleting(true)
    try {
      // Assuming a DELETE /api/parties/[id] is correctly set to handle logic
      await apiFetch(`/api/parties/${partyId}?company_id=${activeCompanyId}`, { method: 'DELETE' })
      message.success('Party deleted successfully')
      onSuccess?.()
      onClose()
    } catch (e) {
      message.error(e.message || 'Cannot delete party. They might have existing transactions.')
    } finally {
      setDeleting(false)
    }
  }

  const handleVerifyGstin = async (idx, gstin) => {
    if (!gstin) return
    try {
      const res = await api.verifyGstin(gstin)
      const updatedOrgs = [...orgs]
      if (res.valid) {
        updatedOrgs[idx].gstinValid = true
        updatedOrgs[idx].state_code = res.state_code
        updatedOrgs[idx].state = res.state
        updatedOrgs[idx].legal_name = updatedOrgs[idx].legal_name || res.legal_name
        updatedOrgs[idx].address = updatedOrgs[idx].address || res.address
      } else {
        updatedOrgs[idx].gstinValid = false
      }
      setOrgs(updatedOrgs)
      setErrors(prev => ({ ...prev, [`org_${idx}_gstin`]: res.valid ? null : 'Invalid GSTIN format' }))
    } catch (e) {
      console.error(e)
    }
  }

  const updateOrg = (idx, field, val) => {
    const updated = [...orgs]
    updated[idx][field] = val
    if (field === 'state') {
      updated[idx].state_code = STATE_CODE_MAP[val] || ''
    }
    setOrgs(updated)
  }

  const renderSectionLabel = (text) => (
    <div style={{ fontSize: 11, fontWeight: 600, color: '#6B7280', letterSpacing: '0.05em', marginBottom: 16 }}>
      {text}
    </div>
  )

  const renderField = (label, required, error, children, hint) => (
    <div style={{ marginBottom: 16 }}>
      <label style={{ display: 'block', fontSize: 12, fontWeight: 500, color: '#374151', marginBottom: 6 }}>
        {label} {required && <span style={{ color: '#EF4444' }}>*</span>}
      </label>
      {children}
      {error && <div style={{ color: '#EF4444', fontSize: 11, marginTop: 4 }}>{error}</div>}
      {hint && !error && <div style={{ color: '#6B7280', fontSize: 11, marginTop: 4 }}>{hint}</div>}
    </div>
  )

  // Quick fallback for direct apiFetch if not exposed in api-client
  const apiFetch = async (url, options) => {
    const res = await demoFetch(url, { headers: { 'Content-Type': 'application/json' }, ...options })
    const data = await res.json()
    if (!data.success) throw new Error(data.error)
    return data.data
  }

  return (
    <Drawer
      title={<span style={{ fontSize: 16, fontWeight: 600, color: '#111844' }}>Edit Party — {form.name}</span>}
      size="large"
      onClose={onClose}
      open={open}
      destroyOnHidden
      footer={
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Popconfirm title="Are you sure you want to delete this party?" onConfirm={handleDelete}>
            <Button danger loading={deleting}>Delete Party</Button>
          </Popconfirm>
          <div style={{ display: 'flex', gap: 12 }}>
            <Button onClick={onClose}>Cancel</Button>
            <Button type="primary" onClick={handleSave} loading={loading} style={{ background: '#111844' }}>
              Save Changes
            </Button>
          </div>
        </div>
      }
    >
      {fetching ? (
        <div style={{ padding: 40, textAlign: 'center', color: '#6B7280' }}>Loading party details...</div>
      ) : (
        <>
          {/* SECTION 1: PARTY DETAILS */}
          {renderSectionLabel('PARTY DETAILS')}
          
          {renderField('Party Name', true, errors.name, 
            <Input 
              placeholder="Enter person or business name" 
              value={form.name} 
              onChange={e => setForm({...form, name: e.target.value})} 
              status={errors.name ? 'error' : ''}
            />
          )}

          <div style={{ display: 'flex', gap: 16 }}>
            <div style={{ flex: 1 }}>
              {renderField('Phone', true, errors.phone, 
                <Input 
                  addonBefore="+91" 
                  value={form.phone} 
                  readOnly
                  suffix={<Lock size={14} color="#9CA3AF" />}
                  style={{ background: '#F3F4F6' }}
                />,
                'Contact support to change phone number'
              )}
            </div>
            <div style={{ flex: 1 }}>
              {renderField('Type', true, null, 
                <Select 
                  style={{ width: '100%' }} 
                  value={form.type} 
                  onChange={v => setForm({...form, type: v})}
                  options={[
                    { label: 'Customer', value: 'CUSTOMER' },
                    { label: 'Supplier', value: 'SUPPLIER' },
                    { label: 'Both', value: 'BOTH' }
                  ]}
                />
              )}
            </div>
          </div>

          <div style={{ display: 'flex', gap: 16 }}>
            <div style={{ flex: 1 }}>
              {renderField('Email', false, null, 
                <Input 
                  placeholder="Email address" 
                  type="email"
                  value={form.email} 
                  onChange={e => setForm({...form, email: e.target.value})} 
                />
              )}
            </div>
            <div style={{ flex: 1 }}>
              {renderField('Credit Days', false, null, 
                <Input 
                  type="number" 
                  placeholder="30" 
                  value={form.credit_days} 
                  onChange={e => setForm({...form, credit_days: e.target.value})} 
                />,
                'Default credit period for all invoices'
              )}
            </div>
          </div>

          {renderField('Credit Limit', false, null, 
            <Input 
              type="number" 
              prefix="₹" 
              placeholder="0 = No limit" 
              value={form.credit_limit} 
              onChange={e => setForm({...form, credit_limit: e.target.value})} 
            />,
            'Combined limit across all organisations'
          )}

          <div style={{ height: 1, background: '#E5E7EB', margin: '32px 0' }} />

          {/* SECTION 2: ORGANISATIONS */}
          {renderSectionLabel('ORGANISATIONS')}
          <div style={{ fontSize: 12, color: '#6B7280', marginBottom: 16 }}>
            Add one or more legal business entities for this party
          </div>

          {orgs.map((org, idx) => (
            <div key={org.id || org.uid} style={{ border: '1px solid var(--card-border)', borderRadius: 8, padding: 16, marginBottom: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <span style={{ fontSize: 13, fontWeight: 600, color: '#111844' }}>Organisation {idx + 1}</span>
                {orgs.length > 1 && !org.id && ( // Only allow removal if it's a newly added org not yet saved
                  <X 
                    size={16} 
                    color="#9CA3AF" 
                    style={{ cursor: 'pointer' }} 
                    onClick={() => setOrgs(orgs.filter((_, i) => i !== idx))} 
                  />
                )}
              </div>

              {renderField('Legal Name', true, errors[`org_${idx}_name`], 
                <Input 
                  placeholder="e.g. Velkannan Rice Mill" 
                  value={org.legal_name} 
                  onChange={e => updateOrg(idx, 'legal_name', e.target.value)} 
                  status={errors[`org_${idx}_name`] ? 'error' : ''}
                />
              )}

              {renderField('GSTIN', false, errors[`org_${idx}_gstin`], 
                <div>
                  <Input 
                    placeholder="33AABCR5678B1Z3 (optional)" 
                    value={org.gstin}
                    onChange={e => {
                      updateOrg(idx, 'gstin', e.target.value.toUpperCase())
                      updateOrg(idx, 'gstinValid', null)
                    }}
                    onBlur={e => handleVerifyGstin(idx, e.target.value)}
                    status={org.gstinValid === false ? 'error' : ''}
                    suffix={
                      org.gstinValid === true ? <CheckCircle size={16} color="#10B981" /> :
                      org.gstinValid === false ? <AlertCircle size={16} color="#EF4444" /> : null
                    }
                  />
                  {org.gstinValid === true && (
                    <div style={{ color: '#10B981', fontSize: 11, marginTop: 4 }}>
                      Details fetched from GSTIN ✓
                    </div>
                  )}
                </div>
              )}

              {renderField('Address', false, null, 
                <Input.TextArea 
                  rows={2} 
                  placeholder="Full address" 
                  value={org.address} 
                  onChange={e => updateOrg(idx, 'address', e.target.value)} 
                />
              )}

              <div style={{ display: 'flex', gap: 12 }}>
                <div style={{ flex: 1 }}>
                  {renderField('City', false, null, 
                    <Input value={org.city} onChange={e => updateOrg(idx, 'city', e.target.value)} />
                  )}
                </div>
                <div style={{ flex: 1 }}>
                  {renderField('State', false, null, 
                    <Select
                      showSearch
                      style={{ width: '100%' }}
                      value={org.state || undefined}
                      onChange={v => updateOrg(idx, 'state', v)}
                      options={INDIAN_STATES.map(s => ({ label: s.name, value: s.name }))}
                    />
                  )}
                </div>
                <div style={{ flex: 1 }}>
                  {renderField('Pincode', false, null, 
                    <Input value={org.pincode} onChange={e => updateOrg(idx, 'pincode', e.target.value)} />
                  )}
                </div>
              </div>

              <div style={{ display: 'flex', gap: 16 }}>
                <div style={{ flex: 1 }}>
                  {renderField('Credit Limit', false, null, 
                    <Input 
                      type="number" prefix="₹" 
                      value={org.credit_limit} 
                      onChange={e => updateOrg(idx, 'credit_limit', e.target.value)} 
                    />
                  )}
                </div>
                <div style={{ flex: 1 }}>
                  {renderField('Credit Days', false, null, 
                    <Input 
                      type="number" 
                      value={org.credit_days} 
                      onChange={e => updateOrg(idx, 'credit_days', e.target.value)} 
                    />
                  )}
                </div>
              </div>

              {/* Only show opening balance for new orgs. Editing opening balance requires journal entries updates usually, so we restrict it here unless we built logic for it. Prompt doesn't specify, standard accounting hides it. */}
              {!org.id && (
                <div style={{ display: 'flex', gap: 16, alignItems: 'flex-start' }}>
                  <div style={{ flex: 1 }}>
                    {renderField('Opening Balance Amount', false, null, 
                      <Input 
                        type="number" prefix="₹" 
                        value={org.opening_balance} 
                        onChange={e => updateOrg(idx, 'opening_balance', e.target.value)} 
                      />,
                      'Balance at start of financial year'
                    )}
                  </div>
                  <div style={{ flex: 1, paddingTop: 26 }}>
                    <Radio.Group 
                      value={org.opening_type} 
                      onChange={e => updateOrg(idx, 'opening_type', e.target.value)}
                      optionType="button"
                      buttonStyle="solid"
                    >
                      <Radio.Button value="DR">DR (They Owe)</Radio.Button>
                      <Radio.Button value="CR">CR (You Owe)</Radio.Button>
                    </Radio.Group>
                  </div>
                </div>
              )}

            </div>
          ))}

          {orgs.length < 10 && (
            <Button 
              type="dashed" 
              block 
              icon={<Plus size={16} />} 
              onClick={() => setOrgs([...orgs, { ...initialOrgState, uid: Date.now() }])}
              style={{ height: 40, borderColor: '#D1D5DB', color: '#4B5563' }}
            >
              Add Organisation
            </Button>
          )}
        </>
      )}
    </Drawer>
  )
}
