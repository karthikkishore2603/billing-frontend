'use client'
import React, { useState } from 'react'
import { Drawer, App } from 'antd'
import { useCompany } from '@/context/CompanyContext'
import { api } from '@/lib/api-client'
import AddPartyFlow from './AddPartyFlow'

export default function AddPartyDrawer({ open, onClose, onSuccess }) {
  const { message } = App.useApp()
  const { activeCompanyId, activeFyId } = useCompany()
  const [loading, setLoading] = useState(false)

  const handleSave = async (formData) => {
    setLoading(true)
    try {
      const payload = {
        company_id: activeCompanyId,
        fy_id: activeFyId,
        name: formData.name,
        phone: formData.phone,
        email: formData.email,
        type: formData.type,
        credit_limit: parseFloat(formData.credit_limit) || 0,
        credit_days: parseInt(formData.credit_days) || 30,
        organisations: formData.organisations.map(org => ({
          ...org,
          credit_limit: parseFloat(org.credit_limit) || 0,
          credit_days: parseInt(org.credit_days) || 30,
          opening_balance: parseFloat(org.opening_balance) || 0,
          opening_type: org.opening_type || 'DR',
        }))
      }

      await api.createParty(payload)
      message.success('Party added successfully')
      if (onSuccess) onSuccess()
      onClose()
    } catch (e) {
      message.error(e.message || 'Failed to save party')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Drawer
      title={<span style={{ fontSize: 16, fontWeight: 600, color: '#111844' }}>Add New Party</span>}
      size="default"
      onClose={onClose}
      open={open}
      destroyOnHidden
      styles={{ body: { padding: 0 } }}
    >
      <AddPartyFlow 
        onClose={onClose}
        onSave={handleSave}
        saving={loading}
      />
    </Drawer>
  )
}
