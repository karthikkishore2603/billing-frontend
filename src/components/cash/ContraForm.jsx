'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api-client';
import { todayStr } from '@/components/invoice/utils';
import { ChevronRight } from 'lucide-react';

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

export default function ContraForm() {
  const router = useRouter();

  const [date, setDate] = useState(todayStr());
  const [contraType, setContraType] = useState('CASH_TO_BANK'); // CASH_TO_BANK, BANK_TO_CASH
  const [fromLedgerId, setFromLedgerId] = useState('');
  const [toLedgerId, setToLedgerId] = useState('');
  const [amount, setAmount] = useState('');
  const [narration, setNarration] = useState('Cash deposited to bank');
  
  const [ledgers, setLedgers] = useState([]);

  useEffect(() => {
    api.getLedgers({ type: 'CASH,BANK' }).then(setLedgers).catch(console.error);
  }, []);

  useEffect(() => {
    if (ledgers.length === 0) return;
    const cashL = ledgers.find(l => l.type === 'CASH');
    const bankL = ledgers.find(l => l.type === 'BANK');
    
    if (contraType === 'CASH_TO_BANK') {
      if (cashL) setFromLedgerId(cashL.id);
      if (bankL) setToLedgerId(bankL.id);
      setNarration('Cash deposited to bank');
    } else {
      if (bankL) setFromLedgerId(bankL.id);
      if (cashL) setToLedgerId(cashL.id);
      setNarration('Cash withdrawn from bank');
    }
  }, [contraType, ledgers]);

  const handleSave = async () => {
    if (!amount || parseFloat(amount) <= 0) return alert('Enter a valid amount');
    if (!fromLedgerId || !toLedgerId) return alert('Select both accounts');
    if (fromLedgerId === toLedgerId) return alert('From and To accounts cannot be the same');

    try {
      await api.createPayment({
        type: 'CONTRA',
        ledger_id: toLedgerId,        // Destination account (DR)
        from_ledger_id: fromLedgerId, // Source account (CR)
        amount: parseFloat(amount),
        date,
        notes: narration
      });
      alert('Contra Entry Accepted!');
      router.push('/cash');
    } catch (err) {
      alert(err.message || 'Error saving contra entry');
    }
  };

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

  const getPillStyle = (type) => {
    const active = contraType === type;
    return {
      flex: 1, height: 44, borderRadius: 6, display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontSize: 14, fontWeight: 500, cursor: 'pointer',
      background: active ? '#111844' : '#fff', color: active ? '#fff' : '#6B7280',
      border: `1px solid ${active ? '#111844' : '#E8EAED'}`,
      transition: 'all 150ms'
    };
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, overflowY: 'auto', minHeight: 0, background: '#F7F8FA' }}>
      <div style={{ height: 48, padding: '0 24px', background: 'var(--card-bg)', borderBottom: '1px solid var(--card-border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
        <div style={{ fontSize: 12, color: '#6B7280', display: 'flex', alignItems: 'center', gap: 6 }}>
          <span>Cash &amp; Bank</span>
          <ChevronRight size={12} style={{ color: '#D1D5DB' }} />
          <span>Contra Entry</span>
          <ChevronRight size={12} style={{ color: '#D1D5DB' }} />
          <span style={{ fontWeight: 500, color: '#111844' }}>New</span>
        </div>
        <div style={{ fontSize: 12, fontFamily: 'monospace', color: '#111844', background: '#F7F8FA', border: '1px solid var(--card-border)', padding: '4px 12px', borderRadius: 6 }}>CON-AUTO</div>
      </div>

      <div style={{ padding: '24px', maxWidth: '600px', margin: '0 auto', width: '100%' }}>
        <div style={{ background: 'var(--card-bg)', border: '1px solid var(--card-border)', borderRadius: 10, padding: 24, display: 'flex', flexDirection: 'column', gap: 20 }}>
          
          <div style={{ display: 'flex', gap: 12 }}>
            <button onClick={() => setContraType('CASH_TO_BANK')} style={getPillStyle('CASH_TO_BANK')}>💰 → 🏦 Cash to Bank</button>
            <button onClick={() => setContraType('BANK_TO_CASH')} style={getPillStyle('BANK_TO_CASH')}>🏦 → 💰 Bank to Cash</button>
          </div>

          <div>
            <SectionLabel>Date *</SectionLabel>
            <input type="date" value={date} onChange={e => setDate(e.target.value)} style={fieldStyle} />
          </div>

          <div style={{ display: 'flex', gap: 16 }}>
            <div style={{ flex: 1 }}>
              <SectionLabel>From Account *</SectionLabel>
              <select value={fromLedgerId} onChange={e => setFromLedgerId(e.target.value)} style={fieldStyle}>
                {ledgers.map(l => <option key={l.id} value={l.id}>{l.name} ({l.type})</option>)}
              </select>
            </div>
            <div style={{ flex: 1 }}>
              <SectionLabel>To Account *</SectionLabel>
              <select value={toLedgerId} onChange={e => setToLedgerId(e.target.value)} style={fieldStyle}>
                {ledgers.map(l => <option key={l.id} value={l.id}>{l.name} ({l.type})</option>)}
              </select>
            </div>
          </div>

          <div>
            <SectionLabel>Amount *</SectionLabel>
            <input type="number" min="0" step="0.01" value={amount} onChange={e => setAmount(e.target.value)} placeholder="₹ 0.00" style={{ ...fieldStyle, fontSize: 16, fontWeight: 600 }} />
          </div>

          <div>
            <SectionLabel>Narration</SectionLabel>
            <textarea value={narration} onChange={e => setNarration(e.target.value)} rows={2} style={{ ...fieldStyle, height: 'auto', padding: '8px 12px', resize: 'none' }} />
          </div>

          <div style={{ display: 'flex', gap: 12, marginTop: 8 }}>
            <button onClick={handleSave} style={{ flex: 1, height: 44, background: '#111844', color: '#fff', border: 'none', borderRadius: 6, fontSize: 14, fontWeight: 500, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
              Accept <kbd style={{ fontSize: 10, fontFamily: 'monospace', background: 'rgba(255,255,255,0.2)', padding: '2px 6px', borderRadius: 4 }}>Ctrl+Enter</kbd>
            </button>
            <button onClick={() => router.back()} style={{ width: 100, height: 44, background: 'transparent', color: '#6B7280', border: '1px solid var(--card-border)', borderRadius: 6, fontSize: 14, fontWeight: 500, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
              Cancel
            </button>
          </div>

        </div>
      </div>
    </div>
  );
}
