'use client'

import { useState, useEffect } from 'react'
import { Modal, Form, Input, DatePicker, message as antMessage } from 'antd'
import dayjs from 'dayjs'
import { api } from '@/lib/api-client'
import { useCompany } from '@/context/CompanyContext'
import { formatFYName } from '@/lib/format'

/* Compute next Indian FY dates */
function nextFYDefaults() {
  const now  = new Date()
  const cur  = now.getMonth() >= 3 ? now.getFullYear() : now.getFullYear() - 1
  const year = cur + 1 // next FY starts next April
  const from = new Date(`${year}-04-01`)
  const to   = new Date(`${year + 1}-03-31`)
  return {
    name:     formatFYName(from, to),
    fromDate: dayjs(from),
    toDate:   dayjs(to),
  }
}

export default function CreateFYModal({ open, onClose }) {
  const [form]            = Form.useForm()
  const [loading, setLoading] = useState(false)
  const { activeCompanyId, switchFY } = useCompany()

  useEffect(() => {
    if (open) {
      const def = nextFYDefaults()
      form.setFieldsValue({
        fy_name:   def.name,
        from_date: def.fromDate,
        to_date:   def.toDate,
      })
    }
  }, [open, form])

  async function handleSubmit() {
    const vals = await form.validateFields()
    setLoading(true)
    try {
      const fy = await api.createFinancialYear({
        company_id: activeCompanyId,
        name:       vals.fy_name,
        from_date:  vals.from_date.toISOString(),
        to_date:    vals.to_date.toISOString(),
      })
      antMessage.success(`${vals.fy_name} created. Opening balances will carry forward.`)
      switchFY(fy.id)
      handleClose()
    } catch (err) {
      antMessage.error(err.message || 'Failed to create financial year')
    } finally {
      setLoading(false)
    }
  }

  function handleClose() {
    form.resetFields()
    onClose()
  }

  return (
    <Modal
      open={open}
      onCancel={handleClose}
      width={480}
      title={
        <div style={{ fontWeight: 600, fontSize: 16, color: '#111844' }}>
          New Financial Year
        </div>
      }
      footer={
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
          <button
            onClick={handleClose}
            style={{
              padding: '6px 16px', fontSize: 13, cursor: 'pointer',
              background: 'transparent', border: '1px solid var(--card-border)',
              borderRadius: 6, color: '#6B7280',
            }}
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={loading}
            style={{
              padding: '6px 20px', fontSize: 13, fontWeight: 500,
              cursor: loading ? 'not-allowed' : 'pointer',
              background: loading ? '#9CA3AF' : '#111844',
              color: '#fff', border: 'none', borderRadius: 6,
            }}
          >
            {loading ? 'Creating…' : 'Create Financial Year'}
          </button>
        </div>
      }
    >
      {/* Warning */}
      <div style={{
        padding: '10px 14px', marginBottom: 20,
        background: '#FFFBEB', border: '1px solid #FDE68A',
        borderRadius: 8, fontSize: 12, color: '#92400E',
      }}>
        ⚠️ Creating a new FY will not affect existing data. All transactions remain in their respective FYs.
      </div>

      <Form form={form} layout="vertical" requiredMark={false}>
        <Form.Item
          name="fy_name"
          label={<span style={{ fontSize: 12, fontWeight: 500 }}>FY Name *</span>}
          rules={[{ required: true, message: 'FY name is required' }]}
        >
          <Input placeholder="FY 2026-27" />
        </Form.Item>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <Form.Item
            name="from_date"
            label={<span style={{ fontSize: 12, fontWeight: 500 }}>From Date *</span>}
            rules={[{ required: true, message: 'From date is required' }]}
          >
            <DatePicker style={{ width: '100%' }} format="DD MMM YYYY" />
          </Form.Item>
          <Form.Item
            name="to_date"
            label={<span style={{ fontSize: 12, fontWeight: 500 }}>To Date *</span>}
            rules={[{ required: true, message: 'To date is required' }]}
          >
            <DatePicker style={{ width: '100%' }} format="DD MMM YYYY" />
          </Form.Item>
        </div>
      </Form>
    </Modal>
  )
}
