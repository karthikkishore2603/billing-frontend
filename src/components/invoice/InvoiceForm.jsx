'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { ChevronRight, CreditCard, Banknote, AlertCircle } from 'lucide-react';
import { Switch } from 'antd';

import PartySearch       from './PartySearch';
import ItemsTable        from './ItemsTable';
import LedgerLines       from './LedgerLines';
import TotalsPanel       from './TotalsPanel';
import { api }           from '@/lib/api-client';
import { useFormNavigation } from '@/hooks/useFormNavigation';
import AddPartyDrawer    from '@/components/parties/AddPartyDrawer';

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

/* ── Bill Type toggle ── */
function BillTypeSelector({ billType, onChange }) {
  const btn = (type, icon, label, selBg, selBorder) => {
    const sel = billType === type;
    return (
      <button
        aria-pressed={sel} onClick={() => onChange(type)}
        style={{
          flex: 1, height: 40,
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
          borderRadius: 6, fontSize: 13, fontWeight: 500, cursor: 'pointer',
          border: `1px solid ${sel ? selBorder : 'var(--card-border, #E8EAED)'}`,
          background: sel ? selBg : 'var(--card-bg, #fff)',
          color: sel ? '#fff' : 'var(--text-secondary, #6B7280)',
          transition: 'all 200ms ease',
        }}
      >
        {icon}{label}<kbd style={{ fontSize: 11, opacity: 0.85 }}>{type === 'credit' ? 'R' : 'C'}</kbd>
      </button>
    );
  };
  return (
    <div>
      <SectionLabel>Bill Type</SectionLabel>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
        {btn('credit', <CreditCard size={14} />, 'Credit', '#111844', '#111844')}
        {btn('cash',   <Banknote   size={14} />, 'Cash',   '#16A34A', '#16A34A')}

      </div>
    </div>
  );
}

/* ────────────────────────────────────────── */
export default function InvoiceForm({ quick = false }) {
  const router  = useRouter();

  /* ── Form state ── */
  const [billType,      setBillType]      = useState(quick ? 'cash' : 'credit');
  const [party,         setParty]         = useState(null);
  const [phone,         setPhone]         = useState('');
  const [phoneError,    setPhoneError]    = useState(false);
  const [whatsApp,      setWhatsApp]      = useState(!quick);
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
  const [business, setBusiness] = useState('');
  const [isAddPartyOpen, setIsAddPartyOpen] = useState(false);

  const [detailsOpen, setDetailsOpen] = useState(!quick);
  const [receipt, setReceipt] = useState(null);
  const pending = useRef(false);
  const phoneRef = useRef(null);
  const formRef = useRef(null);

  useFormNavigation(formRef, () => validateAndSave('Save Invoice'));

  /* ── Derived ── */
  const totals    = calcInvoice(items, ledgerLines, placeOfSupply);
  const isCredit  = billType === 'credit';


  /* ── Load supporting data on mount ── */
  useEffect(() => {
    api.getLedgers({ company_id: 1, type: 'EXPENSE,INCOME' }).then(setAvailableLedgers).catch(console.error);
    api.getGstRates().then(setGstRates).catch(console.error);
    try {
      const saved = localStorage.getItem('kbillings_default_ledger_lines');
      if (saved) setLedgerLines(JSON.parse(saved).map(l => ({ ...l, id: Math.random().toString(36).substring(2) })));
    } catch(e) {}
    api.getCompany().then(co => setBusiness(co?.name || '')).catch(() => {});
    if (quick) formRef.current?.querySelector('[data-product]')?.focus();
  }, [quick]);

  useEffect(() => {
    if (party?.stateCode) setPlaceOfSupply(party.stateCode);
  }, [party]);

  useEffect(() => {
    if (party?.phone) setPhone(party.phone);
    else if (!party && isCredit) setPhone('');
  }, [party]);

  /* ── Switch bill type ── */
  function switchBillType(type) {
    if (type === billType) return;
    setBillType(type);
    setDetailsOpen(true);
    setWhatsApp(type === 'credit');
    setParty(null);
    setPhone('');
    setPhoneError(false);
    if (type === 'cash') requestAnimationFrame(() => formRef.current?.querySelector('[data-product]')?.focus());
  }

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

    if (pending.current || receipt) return;
    if (action === 'Save as Draft') {
      setSaveError('Draft storage is unavailable. Your bill is still open and has not been posted.');
      return;
    }
    if (action === 'Save & WhatsApp' && !whatsApp) {
      setDetailsOpen(true);
      setSaveError('Enable WhatsApp in customer details before sharing, or use the main save button.');
      return;
    }
    if (isCredit && !party?.id) {
      setSaveError('Choose a customer for credit, or select Cash for a walk-in sale.');
      return;
    }
    if ((isCredit || phone || whatsApp || action === 'Save & WhatsApp') && !/^\d{10}$/.test(phone)) {
      setDetailsOpen(true);
      setPhoneError(true);
      requestAnimationFrame(() => phoneRef.current?.focus());
      return;
    }

    // Validate items
    const filledItems = items.filter(it => it.productId && parseFloat(it.qty) > 0 && parseFloat(it.rate) > 0);
    const invalid = items.findIndex(it => (it.productId || it.productName || it.searchText || it.qty || it.rate) &&
      (!it.productId || !(Number(it.qty) > 0) || !(Number(it.rate) > 0)));
    if (invalid >= 0) {
      setSaveError('Row ' + (invalid + 1) + ' needs a product, quantity and price. Complete or remove this row.');
      return;
    }
    if (filledItems.length === 0) {
      setSaveError('Please add at least one item with quantity and rate.');
      return;
    }

    // Resolve gst_rate_id for each item (use stored one or look up by pct)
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
      type: 'SALES',
      bill_type: billType.toUpperCase(),
      organisation_id: isCredit ? party?.id : null,
      party_id: party?.party_id ?? null,
      customer_phone: phone,
      invoice_date: invoiceDate,
      due_date: isCredit ? dueDate : null,
      place_of_supply: placeOfSupply,
      items: resolvedItems,
      notes,
      ledger_lines: ledgerLines.map(l => ({ ...l })),
      whatsapp_sent: action === 'Save & WhatsApp' && whatsApp,
    };

    try {
      pending.current = true;
      setSaving(true);
      const result = await api.createInvoice(payload);
      if (result?.credit_warning) {
        // Show warning but still navigate
        console.warn('Credit warning:', result.credit_warning);
      }
      if (!isCredit && action === 'Save Invoice') setReceipt(result);
      else router.push('/sales/invoice');
    } catch (err) {
      setSaveError(err.message || 'Failed to save invoice. Please try again.');
    } finally {
      pending.current = false;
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
      if (inInput || receipt || e.ctrlKey || e.altKey || e.metaKey) return;
      switch (e.key.toLowerCase()) {
        case 'c':      e.preventDefault(); switchBillType('cash');   break;
        case 'r':      e.preventDefault(); switchBillType('credit'); break;
        case 'a':      e.preventDefault(); addItem(); break;
        case 's':      e.preventDefault(); validateAndSave('Save Invoice'); break;
        case 'w':      e.preventDefault(); validateAndSave('Save & WhatsApp'); break;
        case 'd':      e.preventDefault(); validateAndSave('Save as Draft'); break;
        case 'escape': router.back(); break;
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [billType, phone, items, party, ledgerLines, addItem, router, receipt, whatsApp, invoiceDate, dueDate, notes, placeOfSupply, gstRates]);

  if (receipt) {
    const money = value => '₹' + Number(value).toFixed(2);
    return <div className="receipt-wrap">
      <section className="cash-receipt" role="status">
        <h2>{business}</h2>
        <p>Cash sale saved · {receipt.invoice_number}</p>
        <p>{new Date(receipt.invoice_date).toLocaleDateString('en-IN')}</p>
        {receipt.items.map(line => <div key={line.id}><span>{line.item_name} × {Number(line.qty)} {line.unit}</span><b>{money(line.total_amount)}</b></div>)}
        {Number(receipt.additional_charges) !== 0 && <div>Adjustments <b>{money(receipt.additional_charges)}</b></div>}
        <div>GST included <b>{money(Number(receipt.cgst_amount)+Number(receipt.sgst_amount)+Number(receipt.igst_amount))}</b></div>
        <div className="receipt-paid">Paid in cash <b>{money(receipt.total_amount)}</b></div>
        <footer>
          <button autoFocus className="dashboard-sale quick-sale" onClick={() => window.location.replace('/sales/invoice/new?mode=cash')}>Next sale</button>
          <button onClick={() => window.print()}>Print receipt</button>
          <button onClick={() => router.push('/sales/invoice')}>View invoices</button>
        </footer>
      </section>
    </div>;
  }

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
          <span>Sales Invoice</span>
          <ChevronRight size={12} style={{ color: '#D1D5DB' }} />
          <span style={{ fontWeight: 500, color: '#111844' }}>New</span>
        </div>
        <strong style={{ fontSize: 14 }}>{isCredit ? 'Credit invoice' : 'Cash sale'}</strong>
      </div>

      {/* ── Save error banner ── */}
      {saveError && (
        <div role="alert" style={{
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
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>

          {/* SECTION A — Party Details */}
          {!isCredit && <div className="cash-strip">
            <div><strong>{party?.name || 'Walk-in customer'}</strong>
              <p>{whatsApp ? 'Phone required for WhatsApp' : 'Phone optional'} · {invoiceDate.split('-').reverse().join('/')}</p>
            </div>
            <button aria-expanded={detailsOpen} onClick={() => setDetailsOpen(!detailsOpen)}>
              {detailsOpen ? 'Hide details' : 'Customer & tax details'}
            </button>
            <button onClick={() => switchBillType('credit')}>Use credit</button>
          </div>}
          <Card className="sale-details" style={{ display: detailsOpen || isCredit ? 'grid' : 'none' }}>

            {/* 1. Bill Type */}
            <BillTypeSelector billType={billType} onChange={switchBillType} />

            {/* 2. Party Search */}
            <div>
              <SectionLabel>{isCredit ? 'Bill To *' : 'Bill To (Optional)'}</SectionLabel>
              <PartySearch
                party={party}
                onSelect={p => setParty(p)}
                onClear={() => { setParty(null); setPhone(''); }}
                placeholder={
                  isCredit
                    ? 'Search organisation name or GSTIN...'
                    : 'Search organisation or leave blank for walk-in'
                }
                autoFocus={!quick}
                onAddNew={() => setIsAddPartyOpen(true)}
              />

            </div>

            {/* 3. Phone | WhatsApp row */}
            <div className="sale-contact">

              {/* Phone Number */}
              <div>
                <SectionLabel>{isCredit || whatsApp ? 'Customer phone *' : 'Phone (optional)'}</SectionLabel>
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
                    ref={phoneRef} aria-label="Customer phone" aria-required={isCredit || whatsApp} aria-invalid={phoneError}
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
                    Enter a 10-digit phone number.
                  </div>
                )}
              </div>

              {/* WhatsApp toggle */}
              <div>
                <SectionLabel>Send invoice on WhatsApp</SectionLabel>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, height: 40 }}>
                  <Switch
                    aria-label="Send invoice on WhatsApp" checked={whatsApp}
                    onChange={enabled => { setWhatsApp(enabled); setPhoneError(false); }}
                    style={{ background: whatsApp ? '#15803D' : undefined }}
                  />
                  <span style={{ fontSize: 12, color: whatsApp ? '#16A34A' : 'var(--text-secondary)' }}>
                    {whatsApp ? 'WhatsApp sharing enabled' : 'WhatsApp sharing disabled'}
                  </span>
                </div>
              </div>
            </div>

            {/* 4. Date fields */}
            <div className="sale-dates" style={{
              display: 'grid',
              gridTemplateColumns: isCredit ? '1fr 1fr 1fr' : '1fr 1fr',
              gap: 14,
            }}>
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

              {isCredit && (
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
              )}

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
            retail={!isCredit}
            items={items}
            placeOfSupply={placeOfSupply}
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
          retail={!isCredit}
          totals={totals}
          billType={billType}
          dueDate={dueDate}
          ledgerLines={ledgerLines}
          saving={saving}
          onSave={validateAndSave}
        />
      </div>

      <AddPartyDrawer
        open={isAddPartyOpen}
        onClose={() => setIsAddPartyOpen(false)}
        onSuccess={() => setIsAddPartyOpen(false)}
      />

      <style>{`
        @media (max-width: 900px) {
          .invoice-form-grid { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </div>
  );
}
