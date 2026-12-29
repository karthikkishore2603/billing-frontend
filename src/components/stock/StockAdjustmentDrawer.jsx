import { useState, useEffect } from 'react'
import { Drawer, Form, Input, InputNumber, DatePicker, Select, Button, message } from 'antd'
import dayjs from 'dayjs'
import { api } from '@/lib/api-client'
import { useCompany } from '@/context/CompanyContext'

const COLORS = {
  navy: '#111844',
  amber: '#D97706',
  red: '#DC2626',
  green: '#16A34A',
  cream: '#EAE0CF'
}

export default function StockAdjustmentDrawer({ open, onClose, item, onSuccess }) {
  const { activeCompanyId, activeFyId } = useCompany()
  const [form] = Form.useForm()
  const [adjType, setAdjType] = useState('Receipt') // Receipt or Issue
  const [qty, setQty] = useState(0)
  const [rate, setRate] = useState(0)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (open && item) {
      form.resetFields()
      const initialRate = item.purchase_rate || 0
      form.setFieldsValue({
        date: dayjs(),
        qty: 0,
        rate: initialRate,
        reason: undefined,
        narration: ''
      })
      setAdjType('Receipt')
      setQty(0)
      setRate(initialRate)
    }
  }, [open, item, form])

  const handleTypeChange = (type) => {
    setAdjType(type)
    const newRate = type === 'Receipt' ? (item?.purchase_rate || 0) : (item?.sale_rate || 0)
    form.setFieldsValue({ rate: newRate, reason: undefined })
    setRate(newRate)
  }

  const onFinish = async (values) => {
    setSubmitting(true)
    try {
      await api.adjustStock(item.id, {
        company_id: activeCompanyId,
        fy_id: activeFyId,
        type: adjType === 'Receipt' ? 'IN' : 'OUT',
        qty: values.qty,
        rate: values.rate,
        reason: values.reason,
        narration: values.narration,
        date: values.date.toISOString(),
      })
      message.success('Stock adjusted successfully')
      onSuccess()
      onClose()
    } catch (err) {
      message.error(err.message || 'Failed to adjust stock')
    } finally {
      setSubmitting(false)
    }
  }

  if (!item) return null

  const currentStock = Number(item.current_stock) || 0
  const afterStock = adjType === 'Receipt' ? currentStock + qty : currentStock - qty
  const value = qty * rate

  const formatQty = (q) => Number(q).toFixed(item.decimal_places)

  return (
    <Drawer
      title={`Stock Journal — ${item.name}`}
      size="default"
      onClose={onClose}
      open={open}
      destroyOnHidden
      footer={
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
          <Button onClick={onClose}>Cancel</Button>
          <Button type="primary" onClick={() => form.submit()} loading={submitting} style={{ background: COLORS.navy }}>Accept</Button>
        </div>
      }
    >
      <div style={{ background: '#F7F8FA', padding: 16, borderRadius: 8, marginBottom: 24, textAlign: 'center', border: '1px solid var(--card-border)' }}>
        <div style={{ fontSize: 13, color: '#6B7280', marginBottom: 4 }}>Current Stock</div>
        <div style={{ fontSize: 24, fontWeight: 600, color: currentStock <= 0 ? COLORS.red : currentStock <= item.reorder_level ? COLORS.amber : COLORS.navy }}>
          {formatQty(currentStock)} <span style={{ fontSize: 14, color: '#6B7280', fontWeight: 400 }}>{item.unit?.symbol || ''}</span>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 24 }}>
        <div
          onClick={() => handleTypeChange('Receipt')}
          style={{
            padding: '12px', textAlign: 'center', borderRadius: 8, cursor: 'pointer',
            border: `2px solid ${adjType === 'Receipt' ? COLORS.green : '#E5E7EB'}`,
            background: adjType === 'Receipt' ? '#F0FDF4' : '#fff',
            color: adjType === 'Receipt' ? COLORS.green : '#6B7280',
            fontWeight: 600, fontSize: 15
          }}
        >
          📈 Receipt
        </div>
        <div
          onClick={() => handleTypeChange('Issue')}
          style={{
            padding: '12px', textAlign: 'center', borderRadius: 8, cursor: 'pointer',
            border: `2px solid ${adjType === 'Issue' ? COLORS.red : '#E5E7EB'}`,
            background: adjType === 'Issue' ? '#FEF2F2' : '#fff',
            color: adjType === 'Issue' ? COLORS.red : '#6B7280',
            fontWeight: 600, fontSize: 15
          }}
        >
          📉 Issue
        </div>
      </div>

      <Form
        form={form}
        layout="vertical"
        onFinish={onFinish}
        onValuesChange={(changed, _) => {
          if ('qty' in changed) setQty(Number(changed.qty) || 0)
          if ('rate' in changed) setRate(Number(changed.rate) || 0)
        }}
      >
        <Form.Item name="date" label="Date" rules={[{ required: true }]}>
          <DatePicker style={{ width: '100%' }} format="DD MMM YYYY" />
        </Form.Item>

        <div style={{ display: 'flex', gap: 16 }}>
          <div style={{ flex: 1 }}>
            <Form.Item name="qty" label="Quantity" rules={[{ required: true, type: 'number', min: 0.001, message: 'Please enter a valid quantity' }]}>
              <InputNumber style={{ width: '100%' }} suffix={item.unit?.symbol || ''} autoFocus />
            </Form.Item>
            <div style={{ fontSize: 12, color: '#6B7280', marginTop: -16, marginBottom: 24 }}>
              After: {formatQty(currentStock)} {adjType === 'Receipt' ? '+' : '-'} {formatQty(qty)} = <span style={{ fontWeight: 600, color: COLORS.navy }}>{formatQty(afterStock)}</span> {item.unit?.symbol || ''}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 16 }}>
          <Form.Item name="rate" label="Rate" style={{ flex: 1 }} rules={[{ required: true }]}>
            <InputNumber style={{ width: '100%' }} prefix="₹" suffix={item.unit ? `/ ${item.unit.symbol}` : ''} />
          </Form.Item>

          <div style={{ flex: 1 }}>
            <div style={{ marginBottom: 8, fontSize: 14 }}>Value</div>
            <Input disabled value={`₹${value.toFixed(2)}`} style={{ color: '#6B7280', background: '#F3F4F6' }} />
          </div>
        </div>

        <Form.Item name="reason" label="Reason" rules={[{ required: true }]}>
          <Select placeholder="Select Reason">
            {adjType === 'Receipt' ? (
              <>
                <Select.Option value="Purchase">Purchase</Select.Option>
                <Select.Option value="Opening Entry">Opening Entry</Select.Option>
                <Select.Option value="Found Extra">Found Extra</Select.Option>
                <Select.Option value="Transfer In">Transfer In</Select.Option>
                <Select.Option value="Other">Other</Select.Option>
              </>
            ) : (
              <>
                <Select.Option value="Damaged">Damaged</Select.Option>
                <Select.Option value="Expired">Expired</Select.Option>
                <Select.Option value="Lost">Lost</Select.Option>
                <Select.Option value="Transfer Out">Transfer Out</Select.Option>
                <Select.Option value="Other">Other</Select.Option>
              </>
            )}
          </Select>
        </Form.Item>

        <Form.Item name="narration" label="Narration">
          <Input.TextArea rows={3} placeholder="Narration" />
        </Form.Item>
      </Form>
    </Drawer>
  )
}
