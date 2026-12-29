'use client'

import { useState } from 'react'
import { Modal, Form, Input, Select, DatePicker, Steps, message as antMessage } from 'antd'
import { useRouter } from 'next/navigation'
import dayjs from 'dayjs'
import { api } from '@/lib/api-client'
import { INDIAN_STATES } from '@/lib/states'
import { useCompany } from '@/context/CompanyContext'
import { formatFYName } from '@/lib/format'



/* GSTIN format regex */
const GSTIN_RE = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/

/* Compute current Indian FY */
function currentFYDefaults() {
  const now  = new Date()
  const year = now.getMonth() >= 3 ? now.getFullYear() : now.getFullYear() - 1
  const from = new Date(`${year}-04-01`)
  const to   = new Date(`${year + 1}-03-31`)
  return {
    name:     formatFYName(from, to),
    fromDate: dayjs(from),
    toDate:   dayjs(to),
  }
}

export default function CreateCompanyModal({ open, onClose }) {
  const [step,    setStep]    = useState(0)
  const [loading, setLoading] = useState(false)
  const [form1]               = Form.useForm()
  const [form2]               = Form.useForm()
  const { switchCompany }     = useCompany()
  const router                = useRouter()
  const fyDef                 = currentFYDefaults()

  function handleStateChange(stateName) {
    const found = INDIAN_STATES.find(s => s.name === stateName)
    if (found) form1.setFieldValue('state_code', found.code)
  }

  function validateGstin(_, value) {
    if (!value) return Promise.resolve()
    const v = value.toUpperCase()
    if (!GSTIN_RE.test(v)) return Promise.reject('Invalid GSTIN format')
    return Promise.resolve()
  }

  async function handleNext() {
    await form1.validateFields()
    setStep(1)
    // Pre-fill FY fields with defaults
    if (!form2.getFieldValue('fy_name')) {
      form2.setFieldsValue({
        fy_name:   fyDef.name,
        from_date: fyDef.fromDate,
        to_date:   fyDef.toDate,
      })
    }
  }

  async function handleSubmit() {
    const vals1 = form1.getFieldsValue()
    const vals2 = await form2.validateFields()
    setLoading(true)
    try {
      const payload = {
        ...vals1,
        gstin:    vals1.gstin ? vals1.gstin.toUpperCase() : undefined,
        fy_name:  vals2.fy_name,
        fy_from:  vals2.from_date ? vals2.from_date.toISOString() : undefined,
        fy_to:    vals2.to_date   ? vals2.to_date.toISOString()   : undefined,
      }
      const newCompany = await api.createCompany(payload)
      antMessage.success('Company created and switched!')
      switchCompany(newCompany.id, newCompany.financial_years?.[0]?.id)
      handleClose()
      router.push('/settings/company')
    } catch (err) {
      antMessage.error(err.message || 'Failed to create company')
    } finally {
      setLoading(false)
    }
  }

  function handleClose() {
    form1.resetFields()
    form2.resetFields()
    setStep(0)
    onClose()
  }

  return (
    <Modal
      open={open}
      onCancel={handleClose}
      width={560}
      title={
        <div style={{ fontWeight: 600, fontSize: 16, color: '#111844' }}>
          Create New Company
        </div>
      }
      footer={
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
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
          <div style={{ display: 'flex', gap: 8 }}>
            {step === 1 && (
              <button
                onClick={() => setStep(0)}
                style={{
                  padding: '6px 16px', fontSize: 13, cursor: 'pointer',
                  background: 'transparent', border: '1px solid var(--card-border)',
                  borderRadius: 6, color: '#4B5694',
                }}
              >
                ← Back
              </button>
            )}
            {step === 0 ? (
              <button
                onClick={handleNext}
                style={{
                  padding: '6px 20px', fontSize: 13, fontWeight: 500,
                  cursor: 'pointer', background: '#111844', color: '#fff',
                  border: 'none', borderRadius: 6,
                }}
              >
                Next →
              </button>
            ) : (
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
                {loading ? 'Creating…' : 'Create Company'}
              </button>
            )}
          </div>
        </div>
      }
    >
      {/* Steps indicator */}
      <Steps 
        current={step} 
        size="small" 
        style={{ marginBottom: 24 }}
        items={[
          { title: 'Basic Info' },
          { title: 'Financial Year' }
        ]}
      />

      {/* Step 1: Basic Info */}
      <div style={{ display: step === 0 ? 'block' : 'none' }}>
        <Form form={form1} layout="vertical" requiredMark={false}>
          <Form.Item
            name="name"
            label={<span style={{ fontSize: 12, fontWeight: 500 }}>Business Name *</span>}
            rules={[{ required: true, message: 'Business name is required' }]}
          >
            <Input placeholder="Enter legal business name" size="large" />
          </Form.Item>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <Form.Item
              name="state"
              label={<span style={{ fontSize: 12, fontWeight: 500 }}>State *</span>}
              rules={[{ required: true, message: 'State is required' }]}
            >
              <Select
                showSearch
                placeholder="Select state"
                onChange={handleStateChange}
                options={INDIAN_STATES.map(s => ({ value: s.name, label: s.name }))}
                filterOption={(input, opt) =>
                  (opt?.label ?? '').toLowerCase().includes(input.toLowerCase())
                }
              />
            </Form.Item>
            <Form.Item
              name="state_code"
              label={<span style={{ fontSize: 12, fontWeight: 500 }}>State Code</span>}
            >
              <Input placeholder="Auto-filled" readOnly />
            </Form.Item>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <Form.Item
              name="gstin"
              label={<span style={{ fontSize: 12, fontWeight: 500 }}>GSTIN</span>}
              rules={[{ validator: validateGstin }]}
              normalize={v => v?.toUpperCase()}
            >
              <Input placeholder="22AAAAA0000A1Z5" maxLength={15} />
            </Form.Item>
            <Form.Item
              name="phone"
              label={<span style={{ fontSize: 12, fontWeight: 500 }}>Phone</span>}
            >
              <Input placeholder="9876543210" />
            </Form.Item>
          </div>
        </Form>
      </div>

      {/* Step 2: Financial Year */}
      <div style={{ display: step === 1 ? 'block' : 'none' }}>
        <div style={{
          padding: '10px 14px', marginBottom: 20,
          background: '#F0F9FF', border: '1px solid #BAE6FD',
          borderRadius: 8, fontSize: 12, color: '#0369A1',
        }}>
          ℹ️ The financial year determines which period's data is active. You can add more FYs later.
        </div>
        <Form form={form2} layout="vertical" requiredMark={false}>
          <Form.Item
            name="fy_name"
            label={<span style={{ fontSize: 12, fontWeight: 500 }}>FY Name *</span>}
            rules={[{ required: true, message: 'FY name is required' }]}
          >
            <Input placeholder="FY 2025-26" />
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
      </div>
    </Modal>
  )
}
