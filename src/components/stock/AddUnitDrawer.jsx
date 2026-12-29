import { useState, useEffect } from 'react'
import { Drawer, Table, Button, Form, Input, Select, Radio, message } from 'antd'
import { api } from '@/lib/api-client'
import { useCompany } from '@/context/CompanyContext'

const COLORS = {
  navy: '#111844',
  amber: '#D97706',
  red: '#DC2626',
  green: '#16A34A',
}

const UQC_LIST = [
  'BAG', 'BAL', 'BDL', 'BKL', 'BOU', 'BOX', 'BTL', 'BUN', 'CAN', 'CBM',
  'CCM', 'CMS', 'CTN', 'DOZ', 'DRM', 'GGK', 'GMS', 'GRS', 'GYD', 'KGS',
  'KLR', 'KME', 'LTR', 'MLS', 'MLT', 'MTR', 'MTS', 'NOS', 'OTH', 'PAC',
  'PCE', 'PCS', 'PRS', 'QTL', 'ROL', 'SET', 'SQF', 'SQM', 'SQY', 'TBS',
  'TGM', 'THD', 'TON', 'TUB', 'UGS', 'UNT', 'YDS'
]

export default function AddUnitDrawer({ open, onClose, defaultIsCreating = false }) {
  const { activeCompanyId } = useCompany()
  const [form] = Form.useForm()
  const [isCreating, setIsCreating] = useState(defaultIsCreating)
  const [units, setUnits] = useState([])
  const [loading, setLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [editingId, setEditingId] = useState(null)

  useEffect(() => {
    if (open && activeCompanyId) {
      fetchUnits()
    }
  }, [open, activeCompanyId])

  useEffect(() => {
    if (open) {
      if (defaultIsCreating) {
        setIsCreating(true)
        form.resetFields()
        form.setFieldsValue({ type: 'Simple', decimal_places: 0 })
        setEditingId(null)
      } else {
        setIsCreating(false)
      }
    }
  }, [open, defaultIsCreating, form])

  const fetchUnits = async () => {
    setLoading(true)
    try {
      const data = await api.getUnits({ company_id: activeCompanyId })
      setUnits(data || [])
    } catch (err) {
      message.error('Failed to load units')
    } finally {
      setLoading(false)
    }
  }

  const columns = [
    { title: 'Symbol', dataIndex: 'symbol', width: 100, render: v => <span style={{ fontWeight: 600, color: COLORS.navy }}>{v}</span> },
    { title: 'Formal Name', dataIndex: 'name', width: 150 },
    { title: 'Type', dataIndex: 'type', width: 100 },
    { title: 'UQC', dataIndex: 'uqc', width: 100, render: v => <span style={{ fontFamily: 'monospace' }}>{v}</span> },
    { title: 'Decimals', dataIndex: 'decimal_places', width: 100 },
    {
      title: 'Actions', width: 80, align: 'center',
      render: (_, r) => (
        <span style={{ color: COLORS.navy, cursor: 'pointer', fontSize: 13 }} onClick={() => handleEdit(r)}>Alter</span>
      )
    }
  ]

  const handleEdit = (unit) => {
    setEditingId(unit.id)
    form.setFieldsValue({
      type: unit.type,
      symbol: unit.symbol,
      name: unit.name,
      uqc: unit.uqc,
      decimal_places: unit.decimal_places
    })
    setIsCreating(true)
  }

  const handleCreateNew = () => {
    setEditingId(null)
    form.resetFields()
    form.setFieldsValue({ type: 'Simple', decimal_places: 0 })
    setIsCreating(true)
  }

  const handleAccept = () => {
    form.submit()
  }

  const onFinish = async (values) => {
    setSubmitting(true)
    try {
      const payload = {
        company_id: activeCompanyId,
        ...values
      }

      if (editingId) {
        await api.updateUnit(editingId, payload)
        message.success('Unit updated')
      } else {
        await api.createUnit(payload)
        message.success('Unit created')
      }
      setIsCreating(false)
      fetchUnits()
    } catch (err) {
      message.error(err.message || 'Failed to save unit')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Drawer
      title={isCreating ? (editingId ? "Alter Unit of Measure" : "Create Unit of Measure") : "Units of Measure"}
      size="large"
      open={open}
      onClose={() => isCreating ? setIsCreating(false) : onClose()}
      destroyOnHidden
      footer={
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            {!isCreating && <Button type="dashed" onClick={handleCreateNew}>+ Create Unit</Button>}
          </div>
          <div style={{ display: 'flex', gap: 12 }}>
            <Button onClick={() => isCreating ? setIsCreating(false) : onClose()}>{isCreating ? 'Cancel' : 'Close'}</Button>
            {isCreating && <Button type="primary" onClick={handleAccept} loading={submitting} style={{ background: COLORS.navy }}>Accept</Button>}
          </div>
        </div>
      }
    >
      <div style={{ borderTop: '1px solid var(--card-border)', paddingTop: 16 }}>
        {!isCreating ? (
          <Table
            dataSource={units}
            columns={columns}
            rowKey="id"
            pagination={false}
            size="small"
            loading={loading}
          />
        ) : (
          <Form form={form} layout="vertical" onFinish={onFinish}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
              <Form.Item name="type" label="Type" rules={[{ required: true }]}>
                <Radio.Group>
                  <Radio value="Simple">Simple</Radio>
                  <Radio value="Compound">Compound</Radio>
                </Radio.Group>
              </Form.Item>
              <div />

              <Form.Item name="symbol" label="Symbol" rules={[{ required: true }]}>
                <Input placeholder="e.g. kg, pcs" autoFocus />
              </Form.Item>

              <Form.Item name="name" label="Formal Name" rules={[{ required: true }]}>
                <Input placeholder="e.g. Kilogram, Pieces" />
              </Form.Item>

              <Form.Item name="uqc" label="Unit Quantity Code (UQC)">
                <Select showSearch placeholder="Select UQC">
                  {UQC_LIST.map(u => (
                    <Select.Option key={u} value={u}>{u}</Select.Option>
                  ))}
                </Select>
              </Form.Item>

              <Form.Item name="decimal_places" label="Number of Decimal Places">
                <Radio.Group>
                  <Radio value={0}>0</Radio>
                  <Radio value={2}>2</Radio>
                  <Radio value={3}>3</Radio>
                  <Radio value={4}>4</Radio>
                </Radio.Group>
              </Form.Item>
            </div>
          </Form>
        )}
      </div>
    </Drawer>
  )
}
