'use client';

import { demoFetch } from '@/lib/demo/request';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { ChevronRight, CreditCard, AlertCircle } from 'lucide-react';
import { Switch } from 'antd';

import PartySearch       from './PartySearch';
import ItemsTable        from './ItemsTable';
import LedgerLines       from './LedgerLines';
import TotalsPanel       from './TotalsPanel';
import { api }           from '@/lib/api-client';
import { useFormNavigation } from '@/hooks/useFormNavigation';

import { INDIAN_STATES, SELLER_STATE_CODE }  from './data/states';
import { todayStr, addDays, calcInvoice }    from './utils';

/* ── Blank item factory ── */
const mkItem = (overrides) => ({
  id: Math.random(),
  productId: null, productName: '',
  hsn: '', qty: '', unit: '', rate: '', discPct: '0', gstPct: 0, gst_rate_id: null,
  ...overrides,
});

/* ── Shared styles ── */
const fieldStyle = {
  height: 36, padding: '0 12px',
  border: '1px solid var(--card-border, #E8EAED)',
  borderRadius: 6, fontSize: 13, outline: 'none',
  background: 'var(--card-bg, #fff)',
  color: 'var(--text-primary, #0A0A0A)',
  width: '100%', boxSizing: 'border-box',
  transition: 'border 150ms, box-shadow 150ms',
};

const SectionLabel = ({ children }) => (
  <div style={{ fontSize: 13, fontWeight: 600, letterSpacing: '0.01em', color: 'var(--text-secondary)', marginBottom: 6 }}>
    {children}
  </div>
);

const Card = ({ children, style, className }) => (
  <div className={className} style={{
    background: 'var(--card-bg, #fff)',
    border: '1px solid var(--card-border, #E8EAED)',
    borderRadius: 10, padding: 20,
    boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
    ...style,
  }}>
    {children}
  </div>
);

/* ────────────────────────────────────────── */
export default function PurchaseInvoiceForm() {
  const router  = useRouter();

  /* ── Form state ── */
  const [party,         setParty]         = useState(null);
  const [phone,         setPhone]         = useState('');
  const [phoneError,    setPhoneError]    = useState(false);
  const [whatsApp,      setWhatsApp]      = useState(false);
  const [invoiceDate,   setInvoiceDate]   = useState(todayStr());
  const [dueDate,       setDueDate]       = useState(addDays(todayStr(), 30));
  const [placeOfSupply, setPlaceOfSupply] = useState(SELLER_STATE_CODE);
  const [items,         setItems]         = useState([mkItem({ id: 1 })]);
  const [ledgerLines,   setLedgerLines]   = useState([]);
  const [availableLedgers, setAvailableLedgers] = useState([]);
  const [notes,         setNotes]         = useState('');
  const [gstRates,      setGstRates]      = useState([]);
  const [saving,        setSaving]        = useState(false);
  const [saveError,     setSaveError]     = useState('');
  const [nextInvNo,     setNextInvNo]     = useState('Auto');

  const phoneRef = useRef(null);
  const formRef = useRef(null);

  useFormNavigation(formRef, () => validateAndSave('Save Invoice'));

  /* ── Derived ── */
  const totals = calcInvoice(items, ledgerLines, placeOfSupply);

  /* ── Load supporting data on mount ── */
  useEffect(() => {
    api.getLedgers({ company_id: 1, type: 'EXPENSE,INCOME' }).then(setAvailableLedgers).catch(console.error);
    api.getGstRates().then(setGstRates).catch(console.error);
    try {
      const saved = localStorage.getItem('kbillings_default_ledger_lines');
      if (saved) setLedgerLines(JSON.parse(saved).map(l => ({ ...l, id: Math.random().toString(36).substring(2) })));
    } catch(e) {}
    demoFetch('/api/invoices?type=PURCHASE&limit=1')
      .then(r => r.json())
      .then(d => {
        if (d.success) {
          const count = d.meta?.total ?? d.total ?? 0;
          setNextInvNo(`PUR-${new Date().getFullYear()}-${String(count + 1).padStart(4, '0')}`);
        }
      }).catch(() => {});
  }, []);

  useEffect(() => {
    if (party?.stateCode) setPlaceOfSupply(party.stateCode);
    if (party?.phone) setPhone(party.phone);
    else if (!party) setPhone('');
  }, [party]);

  function handlePhoneChange(e) {
    const val = e.target.value.replace(/\D/g, '').slice(0, 10);
    setPhone(val);
    setPhoneError(false);
  }

  /* ── Resolve gst_rate_id from gstPct ── */
  function resolveGstRateId(gstPct) {
    const rate = gstRates.find(r => Number(r.rate) === Number(gstPct));
    return rate?.id ?? null;
  }

  /* ── Save ── */
  async function validateAndSave(action) {
    setSaveError('');
    if (action === 'Save as Draft') {
      setSaveError('Draft storage is unavailable. Your bill is still open and has not been posted.');
      return;
    }

    if (phone.length !== 10) {
      setPhoneError(true);
      phoneRef.current?.focus();
      return;
    }

    const filledItems = items.filter(it => it.productId && parseFloat(it.qty) > 0 && parseFloat(it.rate) > 0);
    if (filledItems.length === 0) {
      setSaveError('Please add at least one item with quantity and rate.');
      return;
    }

    const resolvedItems = filledItems.map(it => ({
      item_id: it.productId,
      gst_rate_id: it.gst_rate_id || resolveGstRateId(it.gstPct),
      qty: parseFloat(it.qty),
      rate: parseFloat(it.rate),
      discount_pct: parseFloat(it.discPct) || 0,
      unit: it.unit,
    }));

    const missingGst = resolvedItems.find(it => !it.gst_rate_id);
    if (missingGst) {
      setSaveError('Could not resolve GST rate for one or more items. Please re-select the item.');
      return;
    }

    const payload = {
      type: 'PURCHASE',
      bill_type: 'CREDIT',
      organisation_id: party?.id ?? null,
      party_id: party?.party_id ?? null,
      customer_phone: phone,
      invoice_date: invoiceDate,
      due_date: dueDate,
      place_of_supply: placeOfSupply,
      items: resolvedItems,
      notes,
      ledger_lines: ledgerLines.map(l => ({ ...l })),
      whatsapp_sent: false,
    };

    try {
      setSaving(true);
      await api.createInvoice(payload);
      router.push('/purchase/invoice');
    } catch (err) {
      setSaveError(err.message || 'Failed to save invoice. Please try again.');
    } finally {
      setSaving(false);
    }
  }

  /* ── Item handlers ── */
  const updateItem = useCallback((id, patch) => {
    setItems(prev => prev.map(it => it.id === id ? { ...it, ...patch } : it));
  }, []);

  const deleteItem = useCallback((id) => {
    setItems(prev => prev.length > 1 ? prev.filter(it => it.id !== id) : prev);
  }, []);

  const addItem = useCallback(() => {
    setItems(prev => [...prev, mkItem({ id: Date.now() })]);
  }, []);

  /* ── Global keyboard shortcuts ── */
  useEffect(() => {
    function onKey(e) {
      const tag = e.target.tagName.toLowerCase();
      const inInput = tag === 'input' || tag === 'textarea' || tag === 'select';
      if (inInput) return;
      switch (e.key.toLowerCase()) {
        case 'a':      e.preventDefault(); addItem(); break;
        case 's':      e.preventDefault(); validateAndSave('Save Invoice'); break;
        case 'escape': router.back(); break;
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phone, items, party, ledgerLines, addItem, router]);

  return (
    <div className="invoice-editor" style={{ display: 'flex', flexDirection: 'column', flex: 1, overflowY: 'auto', minHeight: 0 }}>

      {/* ── Page header ── */}
      <div style={{
        minHeight: 46, padding: '0 18px',
        background: 'var(--card-bg, #fff)',
        borderBottom: '1px solid var(--card-border, #E8EAED)',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        flexShrink: 0,
      }}>
        <div style={{ fontSize: 12, color: '#6B7280', display: 'flex', alignItems: 'center', gap: 6 }}>
          <span>Sales &amp; Purchase</span>
          <ChevronRight size={12} style={{ color: '#D1D5DB' }} />
          <span>Purchase Invoice</span>
          <ChevronRight size={12} style={{ color: '#D1D5DB' }} />
          <span style={{ fontWeight: 500, color: '#111844' }}>New</span>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={{
            background: '#F7F8FA', border: '1px solid var(--card-border)',
            borderRadius: 6, padding: '4px 12px',
            fontSize: 12, fontFamily: 'monospace', color: '#111844',
          }}>
            {nextInvNo}
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>Auto generated</div>
        </div>
      </div>

      {/* ── Save error banner ── */}
      {saveError && (
        <div style={{
          display: 'flex', alignItems: 'center', gap: 8,
          background: '#FEF2F2', borderBottom: '1px solid #FECACA',
          padding: '10px 24px', fontSize: 13, color: '#DC2626',
        }}>
          <AlertCircle size={14} />
          {saveError}
          <button onClick={() => setSaveError('')} style={{ marginLeft: 'auto', background: 'none', border: 'none', cursor: 'pointer', color: '#DC2626' }}>✕</button>
        </div>
      )}

      {/* ── Form body ── */}
      <div
        ref={formRef}
        className="invoice-form-grid"
        style={{
          padding: '20px 24px',
          display: 'grid',
          gridTemplateColumns: '65fr 35fr',
          gap: 20, alignItems: 'start', flex: 1,
        }}
      >
        {/* ─── LEFT COLUMN ─── */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

          {/* SECTION A — Party Details */}
          <Card className="sale-details">

            {/* Bill Type Fixed */}
            <div>
              <SectionLabel>Bill Type</SectionLabel>
              <div style={{
                display: 'inline-flex', alignItems: 'center', gap: 6,
                padding: '8px 16px', background: '#111844', color: '#fff',
                borderRadius: 6, fontSize: 13, fontWeight: 500
              }}>
                <CreditCard size={14} /> Supplier Credit
              </div>
            </div>

            {/* Party Search */}
            <div>
              <SectionLabel>Bill From (Supplier) *</SectionLabel>
              <PartySearch
                party={party}
                onSelect={p => setParty(p)}
                onClear={() => { setParty(null); setPhone(''); }}
                placeholder="Search supplier name or GSTIN..."
              />
            </div>

            {/* Phone | WhatsApp row */}
            <div className="sale-contact">

              {/* Phone Number */}
              <div>
                <SectionLabel>Supplier Phone *</SectionLabel>
                <div style={{ display: 'flex' }}>
                  <div style={{
                    height: 40, padding: '0 10px',
                    background: 'var(--section-bg, #F3F4F6)',
                    border: '1px solid var(--card-border, #E8EAED)',
                    borderRight: 'none',
                    borderRadius: '6px 0 0 6px',
                    fontSize: 13, color: '#6B7280',
                    display: 'flex', alignItems: 'center',
                    fontFamily: 'monospace', userSelect: 'none',
                    flexShrink: 0,
                  }}>
                    +91
                  </div>
                  <input
                    ref={phoneRef}
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    value={phone}
                    onChange={handlePhoneChange}
                    placeholder="Enter 10 digit mobile number"
                    style={{
                      height: 40, flex: 1, padding: '0 12px',
                      border: `1px solid ${phoneError ? '#DC2626' : 'var(--card-border, #E8EAED)'}`,
                      borderRadius: '0 6px 6px 0',
                      fontSize: 13, outline: 'none',
                      background: 'var(--card-bg, #fff)',
                      color: 'var(--text-primary, #0A0A0A)',
                      boxSizing: 'border-box',
                      transition: 'border 150ms, box-shadow 150ms',
                    }}
                    onFocus={e => {
                      if (!phoneError) {
                        e.currentTarget.style.borderColor = '#111844';
                        e.currentTarget.style.boxShadow  = '0 0 0 3px rgba(17,24,68,0.08)';
                      }
                    }}
                    onBlur={e => {
                      e.currentTarget.style.borderColor = phoneError ? '#DC2626' : '';
                      e.currentTarget.style.boxShadow  = '';
                      if (phone.length > 0 && phone.length !== 10) setPhoneError(true);
                    }}
                  />
                </div>
                {phoneError && (
                  <div style={{ fontSize: 11, color: '#DC2626', marginTop: 3 }}>
                    Please enter valid 10 digit number
                  </div>
                )}
              </div>

              {/* WhatsApp toggle */}
              <div>
                <SectionLabel>Send invoice on WhatsApp</SectionLabel>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, height: 40 }}>
                  <Switch
                    checked={whatsApp}
                    onChange={setWhatsApp}
                    style={{ background: whatsApp ? '#16A34A' : undefined }}
                  />
                  <span style={{ fontSize: 11, color: whatsApp ? '#16A34A' : 'var(--text-secondary)' }}>
                    {whatsApp ? '✓ Will send invoice on WhatsApp' : 'WhatsApp sharing disabled'}
                  </span>
                </div>
              </div>
            </div>

            {/* Date fields */}
            <div className="sale-dates" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 14 }}>
              <div>
                <SectionLabel>Invoice Date</SectionLabel>
                <input
                  type="date" value={invoiceDate}
                  onChange={e => setInvoiceDate(e.target.value)}
                  style={fieldStyle}
                  onFocus={e => { e.currentTarget.style.borderColor = '#111844'; e.currentTarget.style.boxShadow = '0 0 0 3px rgba(17,24,68,0.08)'; }}
                  onBlur={e => { e.currentTarget.style.borderColor = ''; e.currentTarget.style.boxShadow = ''; }}
                />
              </div>

              <div>
                <SectionLabel>Due Date *</SectionLabel>
                <input
                  type="date" value={dueDate}
                  onChange={e => setDueDate(e.target.value)}
                  style={fieldStyle}
                  onFocus={e => { e.currentTarget.style.borderColor = '#111844'; e.currentTarget.style.boxShadow = '0 0 0 3px rgba(17,24,68,0.08)'; }}
                  onBlur={e => { e.currentTarget.style.borderColor = ''; e.currentTarget.style.boxShadow = ''; }}
                />
                <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 3 }}>30 days credit</div>
              </div>

              <div>
                <SectionLabel>Place of Supply</SectionLabel>
                <select
                  value={placeOfSupply}
                  onChange={e => setPlaceOfSupply(e.target.value)}
                  style={{ ...fieldStyle, paddingRight: 28 }}
                  onFocus={e => e.currentTarget.style.borderColor = '#111844'}
                  onBlur={e => e.currentTarget.style.borderColor = ''}
                >
                  {INDIAN_STATES.map(s => (
                    <option key={s.code} value={s.code}>{s.code} — {s.name}</option>
                  ))}
                </select>
                <div style={{ fontSize: 12, color: placeOfSupply !== SELLER_STATE_CODE ? '#D97706' : 'var(--text-secondary)', marginTop: 3 }}>
                  {placeOfSupply !== SELLER_STATE_CODE ? 'Inter-state → IGST applies' : 'Intra-state → CGST + SGST'}
                </div>
              </div>
            </div>
          </Card>

          {/* SECTION B: Items */}
          <ItemsTable
            items={items}
            placeOfSupply={placeOfSupply}
            type="PURCHASE"
            onUpdate={updateItem}
            onDelete={deleteItem}
            onAdd={addItem}
          />

          {/* SECTION C: Ledger Lines */}
          <LedgerLines
            items={items}
            placeOfSupply={placeOfSupply}
            ledgerLines={ledgerLines}
            onChange={setLedgerLines}
            availableLedgers={availableLedgers}
          />

          {/* SECTION D: Notes */}
          <Card>
            <SectionLabel>Notes / Terms</SectionLabel>
            <textarea
              value={notes}
              onChange={e => setNotes(e.target.value)}
              rows={3}
              placeholder="Payment terms, delivery notes..."
              style={{
                ...fieldStyle,
                height: 'auto', padding: '10px 12px',
                resize: 'vertical', fontFamily: 'inherit', lineHeight: 1.5,
              }}
              onFocus={e => { e.currentTarget.style.borderColor = '#111844'; e.currentTarget.style.boxShadow = '0 0 0 3px rgba(17,24,68,0.08)'; }}
              onBlur={e => { e.currentTarget.style.borderColor = ''; e.currentTarget.style.boxShadow = ''; }}
            />
          </Card>
        </div>

        {/* ─── RIGHT COLUMN: Totals (sticky) ─── */}
        <TotalsPanel
          totals={totals}
          billType={'credit'}
          dueDate={dueDate}
          type="PURCHASE"
          ledgerLines={ledgerLines}
          saving={saving}
          onSave={validateAndSave}
        />
      </div>

      <style>{`
        @media (max-width: 900px) {
          .invoice-form-grid { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </div>
  );
}
