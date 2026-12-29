import { useState, useEffect } from 'react'
import { Drawer, Form, Input, Radio, TreeSelect, Tree, Button, Select, message } from 'antd'
import { api } from '@/lib/api-client'
import { useCompany } from '@/context/CompanyContext'

const COLORS = {
  navy: '#111844',
  amber: '#D97706',
  red: '#DC2626',
  green: '#16A34A',
}

export default function StockGroupDrawer({ open, onClose }) {
  const { activeCompanyId } = useCompany()
  const [form] = Form.useForm()
  const [selectedGroup, setSelectedGroup] = useState(null)
  const [groups, setGroups] = useState([])
  const [treeData, setTreeData] = useState([])
  const [submitting, setSubmitting] = useState(false)
  const [gstRates, setGstRates] = useState([])
  
  useEffect(() => {
    if (open && activeCompanyId) {
      fetchGroups()
      fetchGstRates()
    }
  }, [open, activeCompanyId])

  const fetchGroups = async () => {
    try {
      const data = await api.getStockGroups({ company_id: activeCompanyId })
      setGroups(data || [])
      setTreeData(buildTree(data || [], null))
    } catch (err) {
      message.error('Failed to load stock groups')
    }
  }

  const fetchGstRates = async () => {
    try {
      const data = await api.getGstRates({ company_id: activeCompanyId })
      setGstRates(data || [])
    } catch (err) {
      // ignore
    }
  }

  const buildTree = (list, parentId = null) => {
    return list.filter(g => g.parent_id === parentId).map(g => ({
      title: g.name,
      key: g.id,
      value: g.id,
      children: buildTree(list, g.id)
    }))
  }

  useEffect(() => {
    if (open) {
      if (selectedGroup) {
        form.setFieldsValue({
          name: selectedGroup.name,
          alias: selectedGroup.alias || '',
          parent_id: selectedGroup.parent_id,
          add_quantities: selectedGroup.should_add_qty ? 'Yes' : 'No',
          hsn_source: selectedGroup.hsn_code ? 'Specify Details Here' : 'Not Defined',
          hsn_code: selectedGroup.hsn_code || '',
          gst_source: selectedGroup.gst_rate_id ? 'Specify Details Here' : 'Not Defined',
          gst_rate: selectedGroup.gst_rate_id ? (gstRates.find(r => r.id === selectedGroup.gst_rate_id)?.rate || 0) : 0,
          taxability: 'Taxable'
        })
      } else {
        form.resetFields()
        form.setFieldsValue({
          add_quantities: 'Yes',
          hsn_source: 'Not Defined',
          gst_source: 'Not Defined'
        })
      }
    }
  }, [open, selectedGroup, form, gstRates])

  const onSelect = (selectedKeys) => {
    if (selectedKeys.length > 0) {
      const id = Number(selectedKeys[0])
      const group = groups.find(g => g.id === id)
      setSelectedGroup(group)
    } else {
      setSelectedGroup(null)
    }
  }

  const handleAccept = () => {
    form.submit()
  }

  const onFinish = async (values) => {
    setSubmitting(true)
    try {
      const gstRateObj = gstRates.find(r => r.rate === values.gst_rate) || gstRates.find(r => r.rate === 0)
      const payload = {
        company_id: activeCompanyId,
        name: values.name,
        alias: values.alias,
        parent_id: values.parent_id || null,
        should_add_qty: values.add_quantities === 'Yes',
        hsn_code: values.hsn_source === 'Specify Details Here' ? values.hsn_code : null,
        gst_rate_id: values.gst_source === 'Specify Details Here' ? gstRateObj?.id : null,
      }

      if (selectedGroup) {
        await api.updateStockGroup(selectedGroup.id, payload)
        message.success('Stock Group updated')
      } else {
        await api.createStockGroup(payload)
        message.success('Stock Group created')
      }
      setSelectedGroup(null)
      fetchGroups()
      onClose()
    } catch (err) {
      message.error(err.message || 'Failed to save group')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Drawer
      title="Stock Groups"
      size="large"
      onClose={onClose}
      open={open}
      destroyOnHidden
      footer={
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <Button type="dashed" onClick={() => setSelectedGroup(null)}>+ Create Group</Button>
          </div>
          <div style={{ display: 'flex', gap: 12 }}>
            <Button onClick={onClose}>Cancel</Button>
            <Button type="primary" onClick={handleAccept} loading={submitting} style={{ background: COLORS.navy }}>Accept</Button>
          </div>
        </div>
      }
    >
      <div style={{ display: 'flex', borderTop: '1px solid var(--card-border)', paddingTop: 16 }}>
        
        {/* LEFT PANEL */}
        <div style={{ width: '40%', borderRight: '1px solid #E5E7EB', paddingRight: 16 }}>
          <Tree
            defaultExpandAll
            treeData={treeData}
            onSelect={onSelect}
            selectedKeys={selectedGroup ? [selectedGroup.id] : []}
          />
        </div>

        {/* RIGHT PANEL */}
        <div style={{ width: '60%', paddingLeft: 16 }}>
          <div style={{ fontSize: 14, fontWeight: 600, color: COLORS.navy, marginBottom: 16 }}>
            {selectedGroup ? 'Alter Group' : 'Create New Group'}
          </div>
          <Form form={form} layout="vertical" onFinish={onFinish}>
            <Form.Item name="name" label="Name" rules={[{ required: true }]}>
              <Input placeholder="Group Name" />
            </Form.Item>
            <Form.Item name="alias" label="Alias">
              <Input placeholder="(alias)" />
            </Form.Item>
            <Form.Item name="parent_id" label="Under">
              <TreeSelect
                treeData={treeData}
                placeholder="Primary"
                treeDefaultExpandAll
                allowClear
              />
            </Form.Item>
            <Form.Item name="add_quantities" label="Should quantities of items be added">
              <Radio.Group>
                <Radio value="Yes">Yes</Radio>
                <Radio value="No">No</Radio>
              </Radio.Group>
            </Form.Item>

            <div style={{ fontSize: 12, fontWeight: 600, color: COLORS.navy, borderBottom: '1px solid var(--card-border)', paddingBottom: 8, marginBottom: 16, marginTop: 24 }}>
              Statutory Details
            </div>
            
            <Form.Item name="hsn_source" label="HSN/SAC Details">
              <Select>
                <Select.Option value="Not Defined">Not Defined</Select.Option>
                <Select.Option value="Specify Details Here">Specify Details Here</Select.Option>
              </Select>
            </Form.Item>
            <Form.Item noStyle shouldUpdate={(prev, cur) => prev.hsn_source !== cur.hsn_source}>
              {({ getFieldValue }) => getFieldValue('hsn_source') === 'Specify Details Here' && (
                <Form.Item name="hsn_code" label="HSN Code">
                  <Input placeholder="4-8 digit HSN code" />
                </Form.Item>
              )}
            </Form.Item>

            <Form.Item name="gst_source" label="GST Rate Details">
              <Select>
                <Select.Option value="Not Defined">Not Defined</Select.Option>
                <Select.Option value="Specify Details Here">Specify Details Here</Select.Option>
              </Select>
            </Form.Item>
            <Form.Item noStyle shouldUpdate={(prev, cur) => prev.gst_source !== cur.gst_source}>
              {({ getFieldValue }) => getFieldValue('gst_source') === 'Specify Details Here' && (
                <>
                  <Form.Item name="taxability" label="Taxability Type">
                    <Select>
                      <Select.Option value="Taxable">Taxable</Select.Option>
                      <Select.Option value="Nil Rated">Nil Rated</Select.Option>
                      <Select.Option value="Exempt">Exempt</Select.Option>
                    </Select>
                  </Form.Item>
                  <Form.Item name="gst_rate" label="GST Rate">
                    <Select>
                      <Select.Option value={0}>0%</Select.Option>
                      <Select.Option value={5}>5%</Select.Option>
                      <Select.Option value={12}>12%</Select.Option>
                      <Select.Option value={18}>18%</Select.Option>
                      <Select.Option value={28}>28%</Select.Option>
                    </Select>
                  </Form.Item>
                </>
              )}
            </Form.Item>
          </Form>
        </div>

      </div>
    </Drawer>
  )
}
