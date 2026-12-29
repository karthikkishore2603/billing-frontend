import React, { useState, useEffect } from 'react'
import { Input, Divider, Button, message } from 'antd'
import { ArrowLeft, User, Building, Building2 } from 'lucide-react'

export default function AddPartyFlow({ onClose, onSave, saving }) {
  const [step, setStep] = useState(1)
  const [partyType, setPartyType] = useState(null)
  
  const [formData, setFormData] = useState({
    name: '', phone: '', email: '', type: 'CUSTOMER', credit_limit: '', credit_days: '',
    org_legal_name: '', org_gstin: '', org_address: '', org_city: '', org_state: '', org_pincode: ''
  })

  useEffect(() => {
    const handleKey = (e) => {
      if (step === 1) {
        if (e.key === '1') { setPartyType('INDIVIDUAL'); setStep(2) }
        if (e.key === '2') { setPartyType('BUSINESS'); setStep(2) }
        if (e.key === '3') { setPartyType('ORGANISATION'); setStep(2) }
      }
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [step])

  const handleSave = () => {
    if (!formData.phone || (!formData.name && !formData.org_legal_name)) {
      return message.error('Please fill required fields (Name and Phone)')
    }
    const orgs = []
    if (partyType === 'BUSINESS' || partyType === 'ORGANISATION') {
       orgs.push({
         legal_name: formData.org_legal_name || formData.name, gstin: formData.org_gstin,
         address: formData.org_address, city: formData.org_city, state: formData.org_state, pincode: formData.org_pincode
       })
    } else {
       orgs.push({ legal_name: formData.name })
    }
    onSave({
      name: formData.name || formData.org_legal_name, phone: formData.phone, email: formData.email,
      type: formData.type, credit_limit: formData.credit_limit, credit_days: formData.credit_days,
      organisations: orgs
    })
  }

  if (step === 1) {
    return (
      <div style={{ padding: 24 }}>
        <h3 style={{ fontSize: 16, fontWeight: 500, marginBottom: 24, color: '#111844' }}>Select Party Type</h3>
        <div style={{ display: 'grid', gap: 16 }}>
          <div onClick={() => { setPartyType('INDIVIDUAL'); setStep(2) }} style={{ border: '1px solid var(--card-border)', borderRadius: 8, padding: 16, cursor: 'pointer', display: 'flex', gap: 16, alignItems: 'center' }}>
            <div style={{ width: 48, height: 48, background: '#F3F4F6', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><User size={24} color="#4B5694" /></div>
            <div>
              <div style={{ fontSize: 15, fontWeight: 600, color: '#111844' }}>Individual <span style={{ fontSize: 11, background: '#F3F4F6', padding: '2px 6px', borderRadius: 4, marginLeft: 8, color: '#6B7280' }}>Press 1</span></div>
              <div style={{ fontSize: 13, color: '#6B7280', marginTop: 4 }}>Walk-in or regular person. No GSTIN.</div>
            </div>
          </div>
          <div onClick={() => { setPartyType('BUSINESS'); setStep(2) }} style={{ border: '1px solid var(--card-border)', borderRadius: 8, padding: 16, cursor: 'pointer', display: 'flex', gap: 16, alignItems: 'center' }}>
            <div style={{ width: 48, height: 48, background: '#F3F4F6', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Building size={24} color="#4B5694" /></div>
            <div>
              <div style={{ fontSize: 15, fontWeight: 600, color: '#111844' }}>Business <span style={{ fontSize: 11, background: '#F3F4F6', padding: '2px 6px', borderRadius: 4, marginLeft: 8, color: '#6B7280' }}>Press 2</span></div>
              <div style={{ fontSize: 13, color: '#6B7280', marginTop: 4 }}>Person with organisation. Has GSTIN.</div>
            </div>
          </div>
          <div onClick={() => { setPartyType('ORGANISATION'); setStep(2) }} style={{ border: '1px solid var(--card-border)', borderRadius: 8, padding: 16, cursor: 'pointer', display: 'flex', gap: 16, alignItems: 'center' }}>
            <div style={{ width: 48, height: 48, background: '#F3F4F6', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Building2 size={24} color="#4B5694" /></div>
            <div>
              <div style={{ fontSize: 15, fontWeight: 600, color: '#111844' }}>Organisation / Govt <span style={{ fontSize: 11, background: '#F3F4F6', padding: '2px 6px', borderRadius: 4, marginLeft: 8, color: '#6B7280' }}>Press 3</span></div>
              <div style={{ fontSize: 13, color: '#6B7280', marginTop: 4 }}>No individual name required.</div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <div style={{ padding: 24, flex: 1, overflowY: 'auto' }}>
        <button onClick={() => setStep(1)} style={{ background: 'none', border: 'none', color: '#6B7280', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4, padding: 0, marginBottom: 20, fontSize: 12 }}><ArrowLeft size={14} /> Back to Type</button>

        <div style={{ marginBottom: 16 }}>
          <label style={{ display: 'block', fontSize: 12, marginBottom: 4 }}>{partyType === 'ORGANISATION' ? 'Organisation Name *' : 'Name *'}</label>
          <Input value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} autoFocus />
        </div>
        <div style={{ display: 'flex', gap: 16, marginBottom: 16 }}>
          <div style={{ flex: 1 }}><label style={{ display: 'block', fontSize: 12, marginBottom: 4 }}>Phone *</label><Input value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value.replace(/\D/g, '').slice(0, 10)})} /></div>
          <div style={{ flex: 1 }}><label style={{ display: 'block', fontSize: 12, marginBottom: 4 }}>Email</label><Input value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} /></div>
        </div>
        <div style={{ marginBottom: 16 }}><label style={{ display: 'block', fontSize: 12, marginBottom: 4 }}>Type</label>
          <select value={formData.type} onChange={e => setFormData({...formData, type: e.target.value})} style={{ width: '100%', height: 32, border: '1px solid #d9d9d9', borderRadius: 6 }}>
            <option value="CUSTOMER">Customer</option><option value="SUPPLIER">Supplier</option><option value="BOTH">Both</option>
          </select>
        </div>

        {(partyType === 'BUSINESS' || partyType === 'ORGANISATION') && (
          <>
            <Divider style={{ margin: '24px 0' }} />
            <h4 style={{ fontSize: 14, fontWeight: 500, marginBottom: 16 }}>Organisation Details</h4>
            {partyType === 'BUSINESS' && (
              <div style={{ marginBottom: 16 }}><label style={{ display: 'block', fontSize: 12, marginBottom: 4 }}>Legal Name *</label><Input value={formData.org_legal_name} onChange={e => setFormData({...formData, org_legal_name: e.target.value})} /></div>
            )}
            <div style={{ marginBottom: 16 }}><label style={{ display: 'block', fontSize: 12, marginBottom: 4 }}>GSTIN</label><Input value={formData.org_gstin} onChange={e => setFormData({...formData, org_gstin: e.target.value})} /></div>
            <div style={{ marginBottom: 16 }}><label style={{ display: 'block', fontSize: 12, marginBottom: 4 }}>Address</label><Input.TextArea rows={2} value={formData.org_address} onChange={e => setFormData({...formData, org_address: e.target.value})} /></div>
            <div style={{ display: 'flex', gap: 12, marginBottom: 16 }}>
              <div style={{ flex: 1 }}><label style={{ display: 'block', fontSize: 12, marginBottom: 4 }}>City</label><Input value={formData.org_city} onChange={e => setFormData({...formData, org_city: e.target.value})} /></div>
              <div style={{ flex: 1 }}><label style={{ display: 'block', fontSize: 12, marginBottom: 4 }}>State</label><Input value={formData.org_state} onChange={e => setFormData({...formData, org_state: e.target.value})} /></div>
            </div>
          </>
        )}
      </div>
      
      <div style={{ padding: '16px 24px', background: 'var(--card-bg)', borderTop: '1px solid var(--card-border)', display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
        <Button onClick={onClose} disabled={saving}>Cancel</Button>
        <Button type="primary" loading={saving} onClick={handleSave} style={{ background: '#111844' }}>Save Party</Button>
      </div>
    </div>
  )
}
