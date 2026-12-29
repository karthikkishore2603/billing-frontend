'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { ChevronRight, CreditCard, RefreshCw, AlertCircle } from 'lucide-react';
import { Switch } from 'antd';

import PartySearch       from './PartySearch';
import ItemsTable        from './ItemsTable';
import LedgerLines       from './LedgerLines';
import TotalsPanel       from './TotalsPanel';
import { api }           from '@/lib/api-client';

import { INDIAN_STATES, SELLER_STATE_CODE }  from './data/states';
import { todayStr, calcInvoice }    from './utils';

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
  <div style={{ fontSize: 11, fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.06em', color: '#9CA3AF', marginBottom: 6 }}>
    {children}
  </div>
);

const Card = ({ children, style }) => (
  <div style={{
    background: 'var(--card-bg, #fff)',
    border: '1px solid var(--card-border, #E8EAED)',
    borderRadius: 10, padding: 20,
    boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
    ...style,
  }}>
    {children}
  </div>
);

export default function DebitNoteForm() {
  const router  = useRouter();

  /* ── Form state ── */
  const [party,         setParty]         = useState(null);
  const [phone,         setPhone]         = useState('');
  const [whatsApp,      setWhatsApp]      = useState(true);
  const [invoiceDate,   setInvoiceDate]   = useState(todayStr());
  const [placeOfSupply, setPlaceOfSupply] = useState(SELLER_STATE_CODE);
  const [items,         setItems]         = useState([]);
  const [ledgerLines,   setLedgerLines]   = useState([]);
  const [availableLedgers, setAvailableLedgers] = useState([]);
  const [notes,         setNotes]         = useState('');
  
  const [gstRates,      setGstRates]      = useState([]);
  const [saving,        setSaving]        = useState(false);
  const [saveError,     setSaveError]     = useState('');

  const [againstInvoiceId, setAgainstInvoiceId] = useState('');
  const [partyInvoices, setPartyInvoices] = useState([]);

  /* ── Derived ── */
  const totals = calcInvoice(items, ledgerLines, placeOfSupply);

  useEffect(() => {
    api.getLedgers({ type: 'EXPENSE,INCOME' }).then(setAvailableLedgers).catch(console.error);
    api.getGstRates().then(setGstRates).catch(console.error);
    try {
      const saved = localStorage.getItem('kbillings_default_ledger_lines');
      if (saved) setLedgerLines(JSON.parse(saved).map(l => ({ ...l, id: Math.random().toString(36).substring(2) })));
    } catch(e) {}
  }, []);

  /* ── Auto-set place of supply from party ── */
  useEffect(() => {
    if (party?.stateCode) setPlaceOfSupply(party.stateCode);
    if (party?.phone) setPhone(party.phone);
    else setPhone('');
    
    // Fetch invoices for this party to populate "Against Invoice" dropdown
    if (party?.id) {
      api.getInvoices({ party_id: party.id, type: 'PURCHASE' })
        .then(res => setPartyInvoices(res))
        .catch(console.error);
    } else {
      setPartyInvoices([]);
      setAgainstInvoiceId('');
    }
  }, [party]);
  
  // When against invoice is selected, populate items
  useEffect(() => {
    if (againstInvoiceId) {
      const inv = partyInvoices.find(i => i.id === parseInt(againstInvoiceId));
      if (inv) {
        setItems(inv.items.map(it => ({
          id: Math.random(),
          productId: it.item_id,
          productName: it.stock_item?.name || '',
          hsn: it.stock_item?.hsn_code || '',
          qty: it.qty,
          unit: it.stock_item?.unit?.short_name || '',
          rate: it.rate,
          discPct: 0,
          gstPct: it.gst_rate || 0,
        })));
        if (inv.ledger_lines) {
          try {
            setLedgerLines(JSON.parse(inv.ledger_lines).map(l => ({...l, id: Math.random().toString(36).substring(2)})));
          } catch(e){}
        }
      }
    }
  }, [againstInvoiceId]);

  /* ── Resolve gst_rate_id from gstPct ── */
  function resolveGstRateId(gstPct) {
    const rate = gstRates.find(r => Number(r.rate) === Number(gstPct));
    return rate?.id ?? null;
  }

  /* ── Validation ── */
  async function validateAndSave(action) {
    setSaveError('');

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
      setSaveError('Could not resolve GST rate for one or more items.');
      return;
    }

    const payload = {
      type: 'DEBIT_NOTE',
      bill_type: 'CREDIT',
      organisation_id: party?.id ?? null,
      party_id: party?.party_id ?? null,
      customer_phone: phone || '0000000000',
      invoice_date: invoiceDate,
      place_of_supply: placeOfSupply,
      items: resolvedItems,
      notes,
      ledger_lines: ledgerLines.map(l => ({ ...l })),
      against_invoice_id: againstInvoiceId ? parseInt(againstInvoiceId) : null,
      whatsapp_sent: false,
    };

    try {
      setSaving(true);
      await api.createInvoice(payload);
      router.push('/purchase/debit-note');
    } catch (err) {
      setSaveError(err.message || 'Failed to save debit note. Please try again.');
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
    setItems(prev => [...prev, { id: Date.now(), productId: null, productName: '', hsn: '', qty: '', unit: '', rate: '', discPct: '0', gstPct: 0 }]);
  }, []);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100%' }}>

      {/* ── Page header ── */}
      <div style={{
        height: 48, padding: '0 24px',
        background: 'var(--card-bg, #fff)',
        borderBottom: '1px solid var(--card-border, #E8EAED)',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        flexShrink: 0,
      }}>
        <div style={{ fontSize: 12, color: '#6B7280', display: 'flex', alignItems: 'center', gap: 6 }}>
          <span>Sales &amp; Purchase</span>
          <ChevronRight size={12} style={{ color: '#D1D5DB' }} />
          <span>Debit Note</span>
          <ChevronRight size={12} style={{ color: '#D1D5DB' }} />
          <span style={{ fontWeight: 500, color: '#111844' }}>New</span>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={{
            background: '#F7F8FA', border: '1px solid var(--card-border)',
            borderRadius: 6, padding: '4px 12px',
            fontSize: 12, fontFamily: 'monospace', color: '#111844',
          }}>
            DN-2026-0001
          </div>
          <div style={{ fontSize: 10, color: '#9CA3AF', marginTop: 2 }}>Auto generated</div>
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
          <Card>
            <div style={{ fontSize: 14, fontWeight: 600, color: '#111844', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
              <RefreshCw size={18} color="#16A34A" /> Debit Note (Purchase Return)
            </div>

            {/* 2. Party Search */}
            <div style={{ marginBottom: 12 }}>
              <SectionLabel>Supplier *</SectionLabel>
              <PartySearch
                party={party}
                onSelect={p => setParty(p)}
                onClear={() => { setParty(null); setPhone(''); }}
                placeholder="Search supplier name or GSTIN..."
              />
            </div>
            
            {/* Against Invoice */}
            {party && (
              <div style={{ marginBottom: 16 }}>
                <SectionLabel>Against Purchase Invoice (Optional)</SectionLabel>
                <select value={againstInvoiceId} onChange={e => setAgainstInvoiceId(e.target.value)} style={fieldStyle}>
                  <option value="">-- Select Original Purchase Invoice --</option>
                  {partyInvoices.map(inv => (
                    <option key={inv.id} value={inv.id}>{inv.invoice_number} (₹{inv.total_amount})</option>
                  ))}
                </select>
                <div style={{ fontSize: 10, color: '#9CA3AF', marginTop: 4 }}>Select to auto-fill items from the original purchase invoice</div>
              </div>
            )}

            {/* 3. Phone | WhatsApp row */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
              <div>
                <SectionLabel>Supplier Phone</SectionLabel>
                <input
                  type="tel"
                  maxLength={10}
                  value={phone}
                  onChange={e => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  style={fieldStyle}
                />
              </div>

              {/* WhatsApp toggle */}
              <div>
                <SectionLabel>Send on WhatsApp</SectionLabel>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, height: 40 }}>
                  <Switch checked={whatsApp} onChange={setWhatsApp} style={{ background: whatsApp ? '#16A34A' : undefined }} />
                  <span style={{ fontSize: 11, color: whatsApp ? '#16A34A' : '#9CA3AF' }}>{whatsApp ? '✓ Will send on WhatsApp' : 'WhatsApp sharing disabled'}</span>
                </div>
              </div>
            </div>

            {/* 4. Date fields */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
              <div>
                <SectionLabel>Debit Note Date</SectionLabel>
                <input type="date" value={invoiceDate} onChange={e => setInvoiceDate(e.target.value)} style={fieldStyle} />
              </div>

              <div>
                <SectionLabel>Place of Supply</SectionLabel>
                <select value={placeOfSupply} onChange={e => setPlaceOfSupply(e.target.value)} style={fieldStyle}>
                  {INDIAN_STATES.map(s => <option key={s.code} value={s.code}>{s.code} — {s.name}</option>)}
                </select>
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
            <SectionLabel>Reason for Return / Notes</SectionLabel>
            <textarea value={notes} onChange={e => setNotes(e.target.value)} rows={2} style={{...fieldStyle, height: 'auto', padding: '10px 12px'}} />
          </Card>
        </div>

        {/* ─── RIGHT COLUMN: Totals (sticky) ─── */}
        <TotalsPanel
          totals={totals}
          billType={'credit'}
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
