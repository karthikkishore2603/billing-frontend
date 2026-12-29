'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api-client';
import PartySearch from '@/components/invoice/PartySearch';
import { formatINR, todayStr } from '@/components/invoice/utils';
import { useFormNavigation } from '@/hooks/useFormNavigation';
import { CheckSquare, Square, ChevronRight } from 'lucide-react';

const fieldStyle = {
  height: 38, padding: '0 12px',
  border: '1px solid var(--card-border, #E8EAED)',
  borderRadius: 6, fontSize: 13, outline: 'none',
  background: 'var(--card-bg, #fff)', color: 'var(--text-primary, #0A0A0A)',
  width: '100%', boxSizing: 'border-box'
};

const SectionLabel = ({ children }) => (
  <div style={{ fontSize: 11, fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.06em', color: '#9CA3AF', marginBottom: 6 }}>
    {children}
  </div>
);

export default function PaymentForm() {
  const router = useRouter();

  const [date, setDate] = useState(todayStr());
  const [party, setParty] = useState(null);
  const [outstandingInvoices, setOutstandingInvoices] = useState([]);
  const [selectedInvoiceIds, setSelectedInvoiceIds] = useState([]);
  const [amount, setAmount] = useState('');
  const [mode, setMode] = useState('CASH'); // CASH, BANK, UPI, CHEQUE
  const [ledgerId, setLedgerId] = useState('');
  const [reference, setReference] = useState('');
  const [narration, setNarration] = useState('');
  
  const [ledgers, setLedgers] = useState([]);
  const [loading, setLoading] = useState(false);
  const formRef = useRef(null);
  useFormNavigation(formRef, () => handleSave());

  // Fetch ledgers
  useEffect(() => {
    api.getLedgers({ type: 'CASH,BANK' }).then(setLedgers).catch(console.error);
  }, []);

  // Set default ledger based on mode
  useEffect(() => {
    if (ledgers.length === 0) return;
    if (mode === 'CASH') {
      const cashL = ledgers.find(l => l.type === 'CASH');
      if (cashL) setLedgerId(cashL.id);
    } else {
      const bankL = ledgers.find(l => l.type === 'BANK');
      if (bankL) setLedgerId(bankL.id);
    }
  }, [mode, ledgers]);

  // Fetch outstanding purchase invoices when party changes
  useEffect(() => {
    if (party) {
      setNarration(`Payment to ${party.name}`);
      setLoading(true);
      api.getOutstandingInvoices({ party_id: party.id, type: 'PURCHASE' })
        .then(data => {
          setOutstandingInvoices(data);
          setSelectedInvoiceIds([]);
          setAmount('');
        })
        .catch(console.error)
        .finally(() => setLoading(false));
    } else {
      setOutstandingInvoices([]);
      setSelectedInvoiceIds([]);
      setAmount('');
      setNarration('');
    }
  }, [party]);

  const toggleInvoice = (invId, bal) => {
    let newIds;
    if (selectedInvoiceIds.includes(invId)) {
      newIds = selectedInvoiceIds.filter(id => id !== invId);
    } else {
      newIds = [...selectedInvoiceIds, invId];
    }
    setSelectedInvoiceIds(newIds);

    // Auto sum amount
    const sum = newIds.reduce((acc, id) => {
      const inv = outstandingInvoices.find(i => i.id === id);
      return acc + (inv ? parseFloat(inv.balance_due) : 0);
    }, 0);
    setAmount(sum || '');
  };

  const handleSave = async () => {
    if (!party) return alert('Please select a supplier');
    if (!amount || parseFloat(amount) <= 0) return alert('Enter a valid amount');
    if (!ledgerId) return alert('Select an account');

    try {
      await api.createPayment({
        type: 'PAYMENT',
        party_id: party.id,
        invoice_ids: selectedInvoiceIds,
        ledger_id: ledgerId,
        amount: parseFloat(amount),
        mode,
        reference,
        date,
        notes: narration
      });
      alert('Payment Accepted!');
      router.push('/cash/payment');
    } catch (err) {
      alert(err.message || 'Error saving payment');
    }
  };

  // Keyboard shortcut Ctrl+Enter to save
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        handleSave();
      }
      if (e.key === 'Escape') {
        router.back();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleSave, router]);

  const getPillStyle = (m) => {
    const active = mode === m;
    let bg = active ? '#111844' : 'var(--card-bg, #fff)';
    if (active && m === 'CASH') bg = '#16A34A';
    return {
      flex: 1, height: 38, borderRadius: 6, display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontSize: 13, fontWeight: 500, cursor: 'pointer',
      background: bg, color: active ? '#fff' : '#6B7280',
      border: `1px solid ${active ? bg : '#E8EAED'}`,
      transition: 'all 150ms'
    };
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, overflowY: 'auto', minHeight: 0, background: '#F7F8FA' }}>
      <div style={{ height: 48, padding: '0 24px', background: 'var(--card-bg)', borderBottom: '1px solid var(--card-border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
        <div style={{ fontSize: 12, color: '#6B7280', display: 'flex', alignItems: 'center', gap: 6 }}>
          <span>Cash &amp; Bank</span>
          <ChevronRight size={12} style={{ color: '#D1D5DB' }} />
          <span>Payment Entry</span>
          <ChevronRight size={12} style={{ color: '#D1D5DB' }} />
          <span style={{ fontWeight: 500, color: '#111844' }}>New</span>
        </div>
        <div style={{ fontSize: 12, fontFamily: 'monospace', color: '#111844', background: '#F7F8FA', border: '1px solid var(--card-border)', padding: '4px 12px', borderRadius: 6 }}>PAY-AUTO</div>
      </div>

      <div ref={formRef} style={{ padding: '24px', display: 'grid', gridTemplateColumns: '6fr 4fr', gap: 24, flex: 1, alignItems: 'start' }}>
        
        {/* LEFT COLUMN - FORM */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ background: 'var(--card-bg)', border: '1px solid var(--card-border)', borderRadius: 10, padding: 20 }}>
            
            <div style={{ marginBottom: 16 }}>
              <SectionLabel>Payment Date *</SectionLabel>
              <input type="date" value={date} onChange={e => setDate(e.target.value)} style={fieldStyle} />
            </div>

            <div style={{ marginBottom: 16 }}>
              <SectionLabel>Paid To (Supplier) *</SectionLabel>
              <PartySearch party={party} onSelect={setParty} onClear={() => setParty(null)} placeholder="Search suppliers..." />
            </div>

            {party && (
              <div style={{ marginBottom: 16, background: '#F9FAFB', border: '1px solid var(--card-border)', borderRadius: 8, padding: 16 }}>
                <SectionLabel>Outstanding Purchase Invoices</SectionLabel>
                {loading ? <div style={{ fontSize: 13, color: '#6B7280' }}>Loading...</div> : 
                 outstandingInvoices.length === 0 ? <div style={{ fontSize: 13, color: '#6B7280' }}>No outstanding invoices found.</div> :
                 <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                   {outstandingInvoices.map(inv => {
                     const sel = selectedInvoiceIds.includes(inv.id);
                     return (
                       <div key={inv.id} onClick={() => toggleInvoice(inv.id)} style={{
                         display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                         padding: '10px 12px', background: sel ? '#EFF6FF' : '#fff', border: `1px solid ${sel ? '#BFDBFE' : '#E5E7EB'}`, borderRadius: 6, cursor: 'pointer'
                       }}>
                         <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                           {sel ? <CheckSquare size={16} color="#2563EB" /> : <Square size={16} color="#9CA3AF" />}
                           <span style={{ fontSize: 13, fontWeight: 500, color: '#111844' }}>{inv.invoice_number}</span>
                         </div>
                         <div style={{ display: 'flex', gap: 16, fontSize: 13 }}>
                           <span style={{ color: '#6B7280' }}>Bal:</span>
                           <span style={{ fontWeight: 600, color: '#D97706', width: 80, textAlign: 'right' }}>{formatINR(inv.balance_due)}</span>
                         </div>
                       </div>
                     );
                   })}
                 </div>
                }
              </div>
            )}

            <div style={{ marginBottom: 16 }}>
              <SectionLabel>Amount Paid *</SectionLabel>
              <input type="number" min="0" step="0.01" value={amount} onChange={e => setAmount(e.target.value)} placeholder="₹ 0.00" style={{ ...fieldStyle, fontSize: 16, fontWeight: 600 }} />
            </div>

            <div style={{ marginBottom: 16 }}>
              <SectionLabel>Payment Mode</SectionLabel>
              <div style={{ display: 'flex', gap: 8 }}>
                {['CASH', 'BANK', 'UPI', 'CHEQUE'].map(m => (
                  <button key={m} onClick={() => setMode(m)} style={getPillStyle(m)}>{m}</button>
                ))}
              </div>
            </div>

            {mode !== 'CASH' && (
              <div style={{ display: 'flex', gap: 16, marginBottom: 16 }}>
                <div style={{ flex: 1 }}>
                  <SectionLabel>From Account *</SectionLabel>
                  <select value={ledgerId} onChange={e => setLedgerId(e.target.value)} style={fieldStyle}>
                    <option value="">Select Bank Account...</option>
                    {ledgers.filter(l => l.type === 'BANK').map(l => (
                      <option key={l.id} value={l.id}>{l.name}</option>
                    ))}
                  </select>
                </div>
                <div style={{ flex: 1 }}>
                  <SectionLabel>Reference / UTR / Cheque No</SectionLabel>
                  <input type="text" value={reference} onChange={e => setReference(e.target.value)} placeholder="Transaction ref" style={fieldStyle} />
                </div>
              </div>
            )}

            <div>
              <SectionLabel>Narration</SectionLabel>
              <textarea value={narration} onChange={e => setNarration(e.target.value)} rows={2} style={{ ...fieldStyle, height: 'auto', padding: '8px 12px', resize: 'none' }} />
            </div>

          </div>
        </div>

        {/* RIGHT COLUMN - SUMMARY */}
        <div style={{ position: 'sticky', top: 24, background: 'var(--card-bg)', border: '1px solid var(--card-border)', borderRadius: 10, padding: 24 }}>
          <h3 style={{ margin: '0 0 16px 0', fontSize: 15, color: '#111844' }}>Payment Summary</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 24 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
              <span style={{ color: '#6B7280' }}>Paid To:</span>
              <span style={{ fontWeight: 500, color: '#111844' }}>{party?.name || '—'}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
              <span style={{ color: '#6B7280' }}>Against Invoices:</span>
              <span style={{ fontWeight: 500, color: '#111844' }}>{selectedInvoiceIds.length} selected</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
              <span style={{ color: '#6B7280' }}>Mode:</span>
              <span style={{ fontWeight: 500, color: '#111844' }}>{mode}</span>
            </div>
            <div style={{ height: 1, background: '#E8EAED', margin: '8px 0' }} />
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
              <span style={{ fontSize: 14, fontWeight: 600, color: '#111844' }}>Amount</span>
              <span style={{ fontSize: 24, fontWeight: 700, fontFamily: 'monospace', color: '#DC2626' }}>
                {amount ? formatINR(amount) : '₹ 0.00'}
              </span>
            </div>
          </div>
          
          <button onClick={handleSave} style={{ width: '100%', height: 44, background: '#111844', color: '#fff', border: 'none', borderRadius: 6, fontSize: 14, fontWeight: 500, cursor: 'pointer', marginBottom: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
            Accept <kbd style={{ fontSize: 10, fontFamily: 'monospace', background: 'rgba(255,255,255,0.2)', padding: '2px 6px', borderRadius: 4 }}>Ctrl+Enter</kbd>
          </button>
          <button onClick={() => router.back()} style={{ width: '100%', height: 44, background: 'transparent', color: '#6B7280', border: '1px solid var(--card-border)', borderRadius: 6, fontSize: 14, fontWeight: 500, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
            Cancel <kbd style={{ fontSize: 10, fontFamily: 'monospace', background: '#F3F4F6', padding: '2px 6px', borderRadius: 4 }}>Esc</kbd>
          </button>
        </div>

      </div>
    </div>
  );
}
