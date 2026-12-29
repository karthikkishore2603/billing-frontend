import { useState, useEffect, useRef } from 'react'
import { Drawer, Form, Input, Select, Radio, TreeSelect, Button, InputNumber, message } from 'antd'
import { api } from '@/lib/api-client'
import { useCompany } from '@/context/CompanyContext'

const COLORS = {
  navy: '#111844',
  amber: '#D97706',
  red: '#DC2626',
  green: '#16A34A',
}

export default function StockItemDrawer({ open, onClose, item, onSuccess, onAddGroup, onAddUnit, groups, groupTree, units, gstRates }) {
  const { activeCompanyId, activeFyId } = useCompany()
  const [form] = Form.useForm()
  const [hsnSource, setHsnSource] = useState('As per Company/Stock Group')
  const [gstSource, setGstSource] = useState('As per Company/Stock Group')
  const [gstApplicability, setGstApplicability] = useState('Applicable')
  const [taxability, setTaxability] = useState('Taxable')
  const [gstRate, setGstRate] = useState(0)
  const [saleRate, setSaleRate] = useState(0)
  const [purchaseRate, setPurchaseRate] = useState(0)
  const [openingQty, setOpeningQty] = useState(0)
  const [openingRate, setOpeningRate] = useState(0)
  const [selectedUnit, setSelectedUnit] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  
  const formRef = useRef(null)

  useEffect(() => {
    if (open) {
      if (item) {
        form.setFieldsValue({
          name: item.name,
          alias: item.alias,
          group_id: item.group_id,
          type_of_supply: item.type_of_supply,
          unit_id: item.unit_id,
          decimal_places: item.decimal_places,
          gst_applicability: item.gst_applicability,
          hsn_source: item.hsn_source === 'Item Level' ? 'Item Level' : 'As per Company/Stock Group',
          hsn_code: item.hsn_code,
          hsn_description: item.hsn_description,
          gst_source: item.gst_source === 'Item Level' ? 'Item Level' : 'As per Company/Stock Group',
          taxability: item.taxability,
          gst_rate: item.gst_rate_id ? (gstRates.find(r => r.id === item.gst_rate_id)?.rate || 0) : 0,
          sale_rate: item.sale_rate,
          purchase_rate: item.purchase_rate,
          opening_qty: item.opening_stock,
          opening_rate: item.opening_rate,
          reorder_level: item.reorder_level
        })
        setHsnSource(item.hsn_source === 'Item Level' ? 'Item Level' : 'As per Company/Stock Group')
        setGstSource(item.gst_source === 'Item Level' ? 'Item Level' : 'As per Company/Stock Group')
        setGstApplicability(item.gst_applicability)
        setTaxability(item.taxability)
        setGstRate(item.gst_rate_id ? (gstRates.find(r => r.id === item.gst_rate_id)?.rate || 0) : 0)
        setSaleRate(item.sale_rate)
        setPurchaseRate(item.purchase_rate)
        setOpeningQty(item.opening_stock)
        setOpeningRate(item.opening_rate)
        setSelectedUnit(units.find(u => u.id === item.unit_id))
      } else {
        form.resetFields()
        form.setFieldsValue({
          group_id: groups[0]?.id, // Default to first available group
          type_of_supply: 'Goods',
          gst_applicability: 'Applicable',
          hsn_source: 'As per Company/Stock Group',
          gst_source: 'As per Company/Stock Group',
          taxability: 'Taxable',
          decimal_places: 0,
          opening_qty: 0,
          opening_rate: 0,
          sale_rate: 0,
          purchase_rate: 0,
          reorder_level: 0
        })
        setHsnSource('As per Company/Stock Group')
        setGstSource('As per Company/Stock Group')
        setGstApplicability('Applicable')
        setTaxability('Taxable')
        setGstRate(0)
        setSaleRate(0)
        setPurchaseRate(0)
        setOpeningQty(0)
        setOpeningRate(0)
        setSelectedUnit(null)
      }
    }
  }, [open, item, form, groups, units, gstRates])

  const handleUnitChange = (val) => {
    const unit = units.find(u => u.id === val)
    setSelectedUnit(unit)
    if (unit) {
      form.setFieldsValue({ decimal_places: unit.decimal_places })
    }
  }

  const handleGroupChange = (val) => {
    const group = groups.find(g => g.id === val)
    if (group && group.parent_id !== null) {
      if (group.hsn_code) {
        setHsnSource('As per Company/Stock Group')
        form.setFieldsValue({ hsn_source: 'As per Company/Stock Group' })
      }
      if (group.gst_rate_id) {
        setGstSource('As per Company/Stock Group')
        form.setFieldsValue({ gst_source: 'As per Company/Stock Group' })
      }
    }
  }

  const marginAmt = saleRate - purchaseRate
  const marginPct = purchaseRate > 0 ? (marginAmt / purchaseRate) * 100 : 0

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && e.ctrlKey) {
      e.preventDefault()
      form.submit()
    } else if (e.key === 'Enter' && !['TEXTAREA', 'BUTTON'].includes(e.target.tagName)) {
      e.preventDefault()
      const formElements = Array.from(formRef.current.querySelectorAll('input, select, textarea, [tabindex]:not([tabindex="-1"])')).filter(el => !el.disabled)
      const index = formElements.indexOf(e.target)
      if (index > -1 && index < formElements.length - 1) {
        formElements[index + 1].focus()
      }
    }
  }

  const onFinish = async (values) => {
    setSubmitting(true)
    try {
      const gstRateObj = gstRates.find(r => Number(r.rate) === Number(values.gst_rate)) || gstRates.find(r => Number(r.rate) === 0)
      const payload = {
        company_id: activeCompanyId,
        fy_id: activeFyId,
        name: values.name,
        alias: values.alias,
        group_id: values.group_id,
        type_of_supply: values.type_of_supply,
        unit_id: values.unit_id,
        decimal_places: values.decimal_places,
        gst_applicability: values.gst_applicability,
        hsn_source: values.hsn_source,
        hsn_code: values.hsn_source === 'Item Level' ? values.hsn_code : null,
        hsn_description: values.hsn_source === 'Item Level' ? values.hsn_description : null,
        gst_source: values.gst_source,
        taxability: values.gst_source === 'Item Level' ? values.taxability : null,
        gst_rate_id: values.gst_source === 'Item Level' ? gstRateObj?.id : null,
        sale_rate: values.sale_rate,
        purchase_rate: values.purchase_rate,
        opening_stock: values.opening_qty,
        opening_rate: values.opening_rate,
        reorder_level: values.reorder_level
      }

      if (item) {
        await api.updateStockItem(item.id, payload)
        message.success('Stock item updated')
      } else {
        await api.createStockItem(payload)
        message.success('Stock item created')
      }
      onSuccess()
    } catch (err) {
      if (err.data?.missingFields?.length > 0) {
        const fieldMapping = {
          'name': 'name',
          'group_id': 'group_id',
          'unit_id': 'unit_id',
          'gst_rate_id': 'gst_rate'
        }
        
        const errors = err.data.missingFields
          .filter(f => fieldMapping[f])
          .map(f => ({ name: fieldMapping[f], errors: [`This field is required`] }))
        
        if (errors.length > 0) {
          form.setFields(errors)
        }
      }
      message.error(err.message || 'Failed to save item')
    } finally {
      setSubmitting(false)
    }
  }

  const selectedGstRateObj = gstRates.find(r => Number(r.rate) === Number(gstRate)) || { cgst: 0, sgst: 0, igst: 0 }

  return (
    <Drawer
      title={item ? "Alter Stock Item" : "Create Stock Item"}
      size="large"
      onClose={onClose}
      open={open}
      destroyOnClose={false}
      footer={
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            {item && <Button danger type="text">Delete</Button>}
          </div>
          <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
            <span style={{ fontSize: 11, color: '#9CA3AF' }}>Press Ctrl+Enter to accept</span>
            <Button onClick={onClose}>Cancel</Button>
            <Button type="primary" onClick={() => form.submit()} loading={submitting} style={{ background: COLORS.navy }}>Accept</Button>
          </div>
        </div>
      }
    >
      <Form
        form={form}
        layout="vertical"
        onFinish={onFinish}
        onValuesChange={(changedValues, allValues) => {
          if ('sale_rate' in changedValues) setSaleRate(Number(changedValues.sale_rate))
          if ('purchase_rate' in changedValues) setPurchaseRate(Number(changedValues.purchase_rate))
          if ('opening_qty' in changedValues) setOpeningQty(Number(changedValues.opening_qty))
          if ('opening_rate' in changedValues) setOpeningRate(Number(changedValues.opening_rate))
          if ('gst_rate' in changedValues) setGstRate(Number(changedValues.gst_rate))
          if ('hsn_source' in changedValues) setHsnSource(changedValues.hsn_source)
          if ('gst_source' in changedValues) setGstSource(changedValues.gst_source)
          if ('gst_applicability' in changedValues) setGstApplicability(changedValues.gst_applicability)
          if ('taxability' in changedValues) setTaxability(changedValues.taxability)
        }}
      >
        <div ref={formRef} onKeyDown={handleKeyDown} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 32 }}>
          
          {/* LEFT COLUMN - Basic Info */}
          <div>
            <Form.Item name="name" label="Name" rules={[{ required: true }]}>
              <Input placeholder="Stock item name" autoFocus />
            </Form.Item>
            <Form.Item name="alias" label="Alias">
              <Input placeholder="(alias)" />
            </Form.Item>
            <Form.Item label="Under (Stock Group)" required style={{ marginBottom: 24 }}>
              <div style={{ display: 'flex', gap: 8 }}>
                <Form.Item name="group_id" rules={[{ required: true }]} style={{ flex: 1, marginBottom: 0 }}>
                  <TreeSelect
                    treeData={groupTree}
                    placeholder="Select group"
                    treeDefaultExpandAll
                    onChange={handleGroupChange}
                  />
                </Form.Item>
                <Button onClick={onAddGroup}>+</Button>
              </div>
            </Form.Item>
            <Form.Item name="type_of_supply" label="Type of Supply" rules={[{ required: true }]}>
              <Radio.Group>
                <Radio value="Goods">Goods</Radio>
                <Radio value="Services">Services</Radio>
              </Radio.Group>
            </Form.Item>
            <Form.Item label="Units" required style={{ marginBottom: 24 }}>
              <div style={{ display: 'flex', gap: 8 }}>
                <Form.Item name="unit_id" rules={[{ required: true }]} style={{ flex: 1, marginBottom: 0 }}>
                  <Select placeholder="Select unit" onChange={handleUnitChange}>
                    {(units || []).map(u => (
                      <Select.Option key={u.id} value={u.id}>{u.name} ({u.symbol}) — {u.uqc}</Select.Option>
                    ))}
                  </Select>
                </Form.Item>
                <Button onClick={onAddUnit}>+</Button>
              </div>
            </Form.Item>
            <Form.Item name="decimal_places" label="Decimal Places">
              <Select>
                <Select.Option value={0}>0 (e.g. 1)</Select.Option>
                <Select.Option value={2}>2 (e.g. 1.00)</Select.Option>
                <Select.Option value={3}>3 (e.g. 1.000)</Select.Option>
                <Select.Option value={4}>4 (e.g. 1.0000)</Select.Option>
              </Select>
            </Form.Item>
          </div>

          {/* RIGHT COLUMN - Statutory Details */}
          <div>
            <div style={{ fontSize: 12, fontWeight: 600, color: COLORS.navy, borderBottom: '1px solid var(--card-border)', paddingBottom: 8, marginBottom: 16 }}>
              Statutory Details
            </div>
            
            <Form.Item name="gst_applicability" label="GST Applicability" rules={[{ required: true }]}>
              <Select>
                <Select.Option value="Applicable">Applicable</Select.Option>
                <Select.Option value="Not Applicable">Not Applicable</Select.Option>
                <Select.Option value="Unknown">Unknown</Select.Option>
              </Select>
            </Form.Item>

            {gstApplicability === 'Applicable' && (
              <>
                <div style={{ fontSize: 11, fontWeight: 600, color: '#6B7280', marginBottom: 12 }}>
                  HSN/SAC & Related Details
                </div>
                <Form.Item name="hsn_source" label="HSN/SAC Details">
                  <Select>
                    <Select.Option value="As per Company/Stock Group">As per Company/Stock Group</Select.Option>
                    <Select.Option value="Item Level">Item Level</Select.Option>
                  </Select>
                </Form.Item>
                {hsnSource === 'Item Level' && (
                  <>
                    <Form.Item name="hsn_code" label="HSN/SAC Code">
                      <Input placeholder="4-8 digit HSN code" maxLength={8} />
                    </Form.Item>
                    <Form.Item name="hsn_description" label="HSN Description">
                      <Input />
                    </Form.Item>
                  </>
                )}

                <div style={{ fontSize: 11, fontWeight: 600, color: '#6B7280', marginBottom: 12, marginTop: 16 }}>
                  GST Rate & Related Details
                </div>
                <Form.Item name="gst_source" label="GST Rate Details">
                  <Select>
                    <Select.Option value="As per Company/Stock Group">As per Company/Stock Group</Select.Option>
                    <Select.Option value="Item Level">Item Level</Select.Option>
                  </Select>
                </Form.Item>
                {gstSource === 'Item Level' && (
                  <>
                    <Form.Item name="taxability" label="Taxability Type">
                      <Select>
                        <Select.Option value="Taxable">Taxable</Select.Option>
                        <Select.Option value="Nil Rated">Nil Rated</Select.Option>
                        <Select.Option value="Exempt">Exempt</Select.Option>
                      </Select>
                    </Form.Item>
                    {taxability === 'Taxable' && (
                      <Form.Item name="gst_rate" label="GST Rate">
                        <Select>
                          <Select.Option value={0}>0%</Select.Option>
                          <Select.Option value={5}>5%</Select.Option>
                          <Select.Option value={12}>12%</Select.Option>
                          <Select.Option value={18}>18%</Select.Option>
                          <Select.Option value={28}>28%</Select.Option>
                        </Select>
                      </Form.Item>
                    )}
                    {taxability === 'Taxable' && (
                      <div style={{ fontSize: 10, color: '#6B7280', marginTop: -12, marginBottom: 16 }}>
                        CGST: {selectedGstRateObj.cgst}% | SGST: {selectedGstRateObj.sgst}% | IGST: {selectedGstRateObj.igst}%
                      </div>
                    )}
                  </>
                )}
              </>
            )}
          </div>
        </div>

        {/* BOTTOM SECTION - Pricing & Opening Balance & Reorder */}
        <div style={{ marginTop: 24, paddingTop: 24, borderTop: '1px solid var(--card-border)' }}>
          
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 32 }}>
            <div>
              <div style={{ fontSize: 12, fontWeight: 600, color: COLORS.navy, marginBottom: 16 }}>Pricing</div>
              <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
                <Form.Item name="sale_rate" label="Sale Rate" style={{ flex: 1, marginBottom: 0 }}>
                  <InputNumber style={{ width: '100%' }} prefix="₹" suffix={selectedUnit ? `/ ${selectedUnit.symbol}` : ''} />
                </Form.Item>
                <div style={{ fontSize: 12, color: marginPct > 0 ? COLORS.green : '#6B7280', marginTop: 24 }}>
                  Margin: {marginPct.toFixed(2)}%
                </div>
              </div>
              <Form.Item name="purchase_rate" label="Purchase Rate" style={{ marginTop: 16 }}>
                <InputNumber style={{ width: '100%' }} prefix="₹" suffix={selectedUnit ? `/ ${selectedUnit.symbol}` : ''} />
              </Form.Item>
            </div>
            
            <div>
              <div style={{ fontSize: 12, fontWeight: 600, color: COLORS.navy, marginBottom: 16 }}>Reorder Level</div>
              <Form.Item name="reorder_level" label="Alert when stock falls below this quantity">
                <InputNumber style={{ width: '100%' }} suffix={selectedUnit ? selectedUnit.symbol : ''} />
              </Form.Item>
            </div>
          </div>

          <div style={{ marginTop: 24 }}>
            <div style={{ fontSize: 12, fontWeight: 600, color: COLORS.navy, marginBottom: 16 }}>Opening Balance</div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16 }}>
              <Form.Item name="opening_qty" label="Quantity">
                <InputNumber style={{ width: '100%' }} suffix={selectedUnit ? selectedUnit.symbol : ''} />
              </Form.Item>
              <Form.Item name="opening_rate" label="Rate per unit">
                <InputNumber style={{ width: '100%' }} prefix="₹" suffix={selectedUnit ? `/ ${selectedUnit.symbol}` : ''} />
              </Form.Item>
              <div>
                <div style={{ marginBottom: 8, fontSize: 14 }}>Value</div>
                <Input disabled value={`₹${(openingQty * openingRate).toFixed(2)}`} style={{ color: '#6B7280', background: '#F3F4F6' }} />
              </div>
            </div>
            <div style={{ fontSize: 11, color: '#9CA3AF', marginTop: -8 }}>Opening balance as on 01 Apr 2025</div>
          </div>

        </div>
      </Form>
    </Drawer>
  )
}
