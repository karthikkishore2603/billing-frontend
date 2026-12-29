'use client';

import { demoFetch } from '@/lib/demo/request';

import { useState, useEffect } from 'react';
import { Table, Button, Input, Switch, Select, notification, Modal } from 'antd';
import { useCompany } from '@/context/CompanyContext';

export default function GSTSettingsPage() {
  const { company, refreshCompany } = useCompany();
  const [rates, setRates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  
  // Company Form state
  const [formData, setFormData] = useState({});
  const [addRateOpen, setAddRateOpen] = useState(false);
  const [newRate, setNewRate] = useState({ name: '', rate: '', cgst: '', sgst: '', igst: '' });

  useEffect(() => {
    if (company) {
      setFormData({
        gstin: company.gstin || '',
        registration_type: company.registration_type || 'Regular',
        composition_rate: company.composition_rate || 0,
        e_invoice: company.e_invoice || false,
        e_way_bill: company.e_way_bill || false,
      });
      fetchRates();
    }
  }, [company]);

  const fetchRates = async () => {
    try {
      const res = await demoFetch(`/api/gst-rates?company_id=${company.id}`);
      const json = await res.json();
      setRates(json.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveCompany = async () => {
    setSaving(true);
    try {
      const res = await demoFetch(`/api/companies/${company.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });
      if (!res.ok) throw new Error('Failed to save settings');
      notification.success({ message: 'Settings saved successfully' });
      refreshCompany();
    } catch (err) {
      notification.error({ message: err.message });
    } finally {
      setSaving(false);
    }
  };

  const handleAddRate = async () => {
    if (!newRate.name || newRate.rate === '') return;
    try {
      const res = await demoFetch('/api/gst-rates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...newRate, company_id: company.id }),
      });
      if (!res.ok) throw new Error('Failed to add rate');
      notification.success({ message: 'GST Rate added' });
      setAddRateOpen(false);
      setNewRate({ name: '', rate: '', cgst: '', sgst: '', igst: '' });
      fetchRates();
    } catch (err) {
      notification.error({ message: err.message });
    }
  };

  const columns = [
    { title: 'Tax Name', dataIndex: 'name', key: 'name' },
    { title: 'Rate %', dataIndex: 'rate', key: 'rate', render: v => `${v}%` },
    { title: 'CGST %', dataIndex: 'cgst', key: 'cgst' },
    { title: 'SGST %', dataIndex: 'sgst', key: 'sgst' },
    { title: 'IGST %', dataIndex: 'igst', key: 'igst' },
    { 
      title: 'Type', 
      key: 'type', 
      render: (_, r) => r.is_exempt ? 'Exempt' : 'Taxable'
    },
  ];

  if (!company) return null;

  return (
    <div style={{ padding: 24, maxWidth: 900, margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <h1 style={{ fontSize: 20, fontWeight: 600, color: 'var(--text-primary)', margin: 0 }}>GST Configuration</h1>
        <Button type="primary" onClick={handleSaveCompany} loading={saving}>Save Settings</Button>
      </div>

      <div style={{ background: 'var(--card-bg)', padding: 24, borderRadius: 8, border: '1px solid var(--card-border)', marginBottom: 24 }}>
        <h2 style={{ fontSize: 16, fontWeight: 600, marginBottom: 16 }}>Company GST Details</h2>
        
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
          <div>
            <label style={{ display: 'block', marginBottom: 6, fontSize: 13, color: 'var(--text-secondary)' }}>GSTIN</label>
            <Input 
              value={formData.gstin} 
              onChange={e => setFormData({ ...formData, gstin: e.target.value.toUpperCase() })} 
              maxLength={15}
            />
          </div>
          
          <div>
            <label style={{ display: 'block', marginBottom: 6, fontSize: 13, color: 'var(--text-secondary)' }}>Registration Type</label>
            <Select 
              value={formData.registration_type} 
              onChange={v => setFormData({ ...formData, registration_type: v })} 
              style={{ width: '100%' }}
              options={[
                { label: 'Regular', value: 'Regular' },
                { label: 'Composition', value: 'Composition' },
                { label: 'Unregistered', value: 'Unregistered' },
              ]}
            />
          </div>
        </div>

        {formData.registration_type === 'Composition' && (
          <div style={{ marginTop: 24 }}>
            <label style={{ display: 'block', marginBottom: 6, fontSize: 13, color: 'var(--text-secondary)' }}>Composition Rate (%)</label>
            <Input 
              type="number"
              value={formData.composition_rate} 
              onChange={e => setFormData({ ...formData, composition_rate: e.target.value })} 
              style={{ width: 200 }}
            />
          </div>
        )}

        <div style={{ display: 'flex', gap: 48, marginTop: 24, paddingTop: 24, borderTop: '1px solid var(--card-border)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <Switch checked={formData.e_invoice} onChange={v => setFormData({ ...formData, e_invoice: v })} />
            <span style={{ fontSize: 14 }}>Enable E-Invoicing</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <Switch checked={formData.e_way_bill} onChange={v => setFormData({ ...formData, e_way_bill: v })} />
            <span style={{ fontSize: 14 }}>Enable E-Way Bill</span>
          </div>
        </div>
      </div>

      <div style={{ background: 'var(--card-bg)', padding: 24, borderRadius: 8, border: '1px solid var(--card-border)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <h2 style={{ fontSize: 16, fontWeight: 600, margin: 0 }}>GST Rates</h2>
          <Button onClick={() => setAddRateOpen(true)}>+ Add GST Rate</Button>
        </div>
        
        <Table 
          columns={columns} 
          dataSource={rates} 
          rowKey="id" 
          pagination={false} 
          loading={loading}
          size="small"
        />
      </div>

      <Modal
        title="Add GST Rate"
        open={addRateOpen}
        onCancel={() => setAddRateOpen(false)}
        onOk={handleAddRate}
        okText="Add Rate"
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16, marginTop: 16 }}>
          <div>
            <label style={{ display: 'block', fontSize: 12, marginBottom: 4 }}>Name</label>
            <Input value={newRate.name} onChange={e => setNewRate({...newRate, name: e.target.value})} placeholder="e.g. GST @ 12%" />
          </div>
          <div style={{ display: 'flex', gap: 12 }}>
            <div style={{ flex: 1 }}>
              <label style={{ display: 'block', fontSize: 12, marginBottom: 4 }}>Rate (%)</label>
              <Input type="number" value={newRate.rate} onChange={e => setNewRate({...newRate, rate: e.target.value})} />
            </div>
            <div style={{ flex: 1 }}>
              <label style={{ display: 'block', fontSize: 12, marginBottom: 4 }}>IGST (%)</label>
              <Input type="number" value={newRate.igst} onChange={e => setNewRate({...newRate, igst: e.target.value})} />
            </div>
          </div>
          <div style={{ display: 'flex', gap: 12 }}>
            <div style={{ flex: 1 }}>
              <label style={{ display: 'block', fontSize: 12, marginBottom: 4 }}>CGST (%)</label>
              <Input type="number" value={newRate.cgst} onChange={e => setNewRate({...newRate, cgst: e.target.value})} />
            </div>
            <div style={{ flex: 1 }}>
              <label style={{ display: 'block', fontSize: 12, marginBottom: 4 }}>SGST (%)</label>
              <Input type="number" value={newRate.sgst} onChange={e => setNewRate({...newRate, sgst: e.target.value})} />
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
}
