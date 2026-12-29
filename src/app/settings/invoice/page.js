'use client';

import { demoFetch } from '@/lib/demo/request';

import { useState, useEffect } from 'react';
import { Button, Input, Switch, Select, notification, Divider } from 'antd';
import { useCompany } from '@/context/CompanyContext';
import { Save, Plus, Trash2 } from 'lucide-react';
import { api } from '@/lib/api-client';

export default function InvoiceSettingsPage() {
  const { company, refreshCompany } = useCompany();
  const [saving, setSaving] = useState(false);
  
  const [formData, setFormData] = useState({});
  const [availableLedgers, setAvailableLedgers] = useState([]);
  const [defaultLines, setDefaultLines] = useState([]);

  useEffect(() => {
    if (company) {
      setFormData({
        invoice_prefix: company.invoice_prefix || 'INV',
        purchase_prefix: company.purchase_prefix || 'PUR',
        receipt_prefix: company.receipt_prefix || 'REC',
        payment_prefix: company.payment_prefix || 'PAY',
        credit_note_prefix: company.credit_note_prefix || 'CN',
        debit_note_prefix: company.debit_note_prefix || 'DN',
        default_credit_days: company.default_credit_days ?? 30,
        default_place_of_supply: company.default_place_of_supply || 'Tamil Nadu',
        round_off: company.round_off ?? true,
        round_off_method: company.round_off_method || 'Nearest',
        print_show_logo: company.print_show_logo ?? true,
        print_show_gstin: company.print_show_gstin ?? true,
        print_show_bank: company.print_show_bank ?? true,
        print_show_signature: company.print_show_signature ?? true,
        print_terms: company.print_terms || '',
      });
      
      try {
        if (company.default_ledger_lines) {
          setDefaultLines(JSON.parse(company.default_ledger_lines));
        }
      } catch(e) {}
    }
  }, [company]);

  useEffect(() => {
    api.getLedgers({ type: 'EXPENSE,INCOME' }).then(setAvailableLedgers).catch(console.error);
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      const payload = {
        ...formData,
        default_ledger_lines: JSON.stringify(defaultLines),
      };
      const res = await demoFetch(`/api/companies/${company.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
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

  const addLine = () => {
    setDefaultLines([...defaultLines, { id: Math.random().toString(), ledger_id: '', ledger_name: '', amount: '', is_debit: true }]);
  };

  const updateLine = (id, key, val) => {
    setDefaultLines(defaultLines.map(l => {
      if (l.id !== id) return l;
      const updated = { ...l, [key]: val };
      if (key === 'ledger_id') {
        const ledger = availableLedgers.find(led => led.id.toString() === val.toString());
        if (ledger) updated.ledger_name = ledger.name;
      }
      return updated;
    }));
  };

  if (!company) return null;

  return (
    <div style={{ padding: 24, maxWidth: 900, margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <h1 style={{ fontSize: 20, fontWeight: 600, color: 'var(--text-primary)', margin: 0 }}>Invoice Settings</h1>
        <Button type="primary" icon={<Save size={16}/>} onClick={handleSave} loading={saving}>Save Settings</Button>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
        
        {/* Section 1: Number Formats */}
        <div style={{ background: 'var(--card-bg)', padding: 24, borderRadius: 8, border: '1px solid var(--card-border)' }}>
          <h2 style={{ fontSize: 16, fontWeight: 600, marginBottom: 16 }}>Number Formats</h2>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            {[
              { key: 'invoice_prefix', label: 'Sales Prefix' },
              { key: 'purchase_prefix', label: 'Purchase Prefix' },
              { key: 'receipt_prefix', label: 'Receipt Prefix' },
              { key: 'payment_prefix', label: 'Payment Prefix' },
              { key: 'credit_note_prefix', label: 'Credit Note Prefix' },
              { key: 'debit_note_prefix', label: 'Debit Note Prefix' },
            ].map(f => (
              <div key={f.key}>
                <label style={{ display: 'block', marginBottom: 6, fontSize: 13, color: 'var(--text-secondary)' }}>{f.label}</label>
                <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                  <Input 
                    value={formData[f.key]} 
                    onChange={e => setFormData({ ...formData, [f.key]: e.target.value.toUpperCase() })} 
                    style={{ width: 120 }}
                  />
                  <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Preview: {formData[f.key] || 'X'}-2026-0001</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Section 2: Defaults */}
        <div style={{ background: 'var(--card-bg)', padding: 24, borderRadius: 8, border: '1px solid var(--card-border)' }}>
          <h2 style={{ fontSize: 16, fontWeight: 600, marginBottom: 16 }}>Defaults</h2>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
            <div>
              <label style={{ display: 'block', marginBottom: 6, fontSize: 13, color: 'var(--text-secondary)' }}>Default Credit Days</label>
              <Input 
                type="number"
                value={formData.default_credit_days} 
                onChange={e => setFormData({ ...formData, default_credit_days: Number(e.target.value) })} 
              />
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: 6, fontSize: 13, color: 'var(--text-secondary)' }}>Default Place of Supply</label>
              <Input 
                value={formData.default_place_of_supply} 
                onChange={e => setFormData({ ...formData, default_place_of_supply: e.target.value })} 
              />
            </div>
          </div>
          <Divider />
          <div style={{ display: 'flex', alignItems: 'center', gap: 48 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <Switch checked={formData.round_off} onChange={v => setFormData({ ...formData, round_off: v })} />
              <span>Enable Round Off</span>
            </div>
            {formData.round_off && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>Method:</span>
                <Select 
                  value={formData.round_off_method}
                  onChange={v => setFormData({ ...formData, round_off_method: v })}
                  options={[{label: 'Nearest', value: 'Nearest'}, {label: 'Floor', value: 'Floor'}, {label: 'Ceil', value: 'Ceil'}]}
                  style={{ width: 120 }}
                />
              </div>
            )}
          </div>
        </div>

        {/* Section 3: Default Ledger Lines */}
        <div style={{ background: 'var(--card-bg)', padding: 24, borderRadius: 8, border: '1px solid var(--card-border)' }}>
          <h2 style={{ fontSize: 16, fontWeight: 600, marginBottom: 8 }}>Default Ledger Lines in Vouchers</h2>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 16 }}>These ledgers will automatically appear at the bottom of every new invoice.</p>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {defaultLines.map((line) => (
              <div key={line.id} style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                <select
                  value={line.ledger_id}
                  onChange={(e) => updateLine(line.id, 'ledger_id', e.target.value)}
                  style={{ flex: 1, height: 32, padding: '0 12px', border: '1px solid var(--card-border)', borderRadius: 6, fontSize: 13 }}
                >
                  <option value="">-- Select Ledger --</option>
                  {availableLedgers.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
                </select>
                <select
                  value={line.is_debit ? 'DR' : 'CR'}
                  onChange={(e) => updateLine(line.id, 'is_debit', e.target.value === 'DR')}
                  style={{ width: 120, height: 32, padding: '0 12px', border: '1px solid var(--card-border)', borderRadius: 6, fontSize: 13 }}
                >
                  <option value="DR">Add (+) </option>
                  <option value="CR">Less (-)</option>
                </select>
                <Button danger icon={<Trash2 size={14}/>} onClick={() => setDefaultLines(defaultLines.filter(l => l.id !== line.id))} />
              </div>
            ))}
            <Button type="dashed" icon={<Plus size={14} />} onClick={addLine} style={{ width: 'fit-content' }}>
              Add Ledger
            </Button>
          </div>
        </div>

        {/* Section 4: Print Template */}
        <div style={{ background: 'var(--card-bg)', padding: 24, borderRadius: 8, border: '1px solid var(--card-border)' }}>
          <h2 style={{ fontSize: 16, fontWeight: 600, marginBottom: 16 }}>Print Template</h2>
          <div style={{ display: 'flex', gap: 32, marginBottom: 24 }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
              <input type="checkbox" checked={formData.print_show_logo} onChange={e => setFormData({...formData, print_show_logo: e.target.checked})} />
              <span style={{ fontSize: 14 }}>Show Logo</span>
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
              <input type="checkbox" checked={formData.print_show_gstin} onChange={e => setFormData({...formData, print_show_gstin: e.target.checked})} />
              <span style={{ fontSize: 14 }}>Show GSTIN</span>
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
              <input type="checkbox" checked={formData.print_show_bank} onChange={e => setFormData({...formData, print_show_bank: e.target.checked})} />
              <span style={{ fontSize: 14 }}>Show Bank Details</span>
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
              <input type="checkbox" checked={formData.print_show_signature} onChange={e => setFormData({...formData, print_show_signature: e.target.checked})} />
              <span style={{ fontSize: 14 }}>Show Signature Line</span>
            </label>
          </div>
          <div>
            <label style={{ display: 'block', marginBottom: 6, fontSize: 13, color: 'var(--text-secondary)' }}>Terms & Conditions</label>
            <Input.TextArea 
              rows={4} 
              value={formData.print_terms} 
              onChange={e => setFormData({...formData, print_terms: e.target.value})} 
              placeholder="e.g. 1. Goods once sold will not be taken back."
            />
          </div>
        </div>

      </div>
    </div>
  );
}
