'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api-client';
import { formatINR } from '@/components/invoice/utils';
import { PlusCircle, ArrowDownLeft, ArrowUpRight, ArrowRightLeft, Building2, Wallet } from 'lucide-react';

export default function CashBankPage() {
  const [ledgers, setLedgers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getLedgers({ type: 'CASH,BANK' })
      .then(setLedgers)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const cashAccounts = ledgers.filter(l => l.type === 'CASH');
  const bankAccounts = ledgers.filter(l => l.type === 'BANK');

  const ActionCard = ({ href, icon, title, desc, color }) => (
    <Link href={href} style={{ textDecoration: 'none' }}>
      <div style={{
        background: 'var(--card-bg)', border: '1px solid var(--card-border)', borderRadius: 12, padding: 20,
        display: 'flex', flexDirection: 'column', gap: 12, cursor: 'pointer',
        boxShadow: '0 1px 3px rgba(0,0,0,0.05)', transition: 'all 200ms'
      }} onMouseEnter={e => e.currentTarget.style.borderColor = color} onMouseLeave={e => e.currentTarget.style.borderColor = '#E8EAED'}>
        <div style={{ width: 40, height: 40, borderRadius: 8, background: `${color}15`, color, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          {icon}
        </div>
        <div>
          <div style={{ fontSize: 15, fontWeight: 600, color: '#111844', marginBottom: 4 }}>{title}</div>
          <div style={{ fontSize: 13, color: '#6B7280' }}>{desc}</div>
        </div>
      </div>
    </Link>
  );

  return (
    <div style={{ padding: '24px', maxWidth: '1200px', margin: '0 auto' }}>
      <div style={{ marginBottom: 32 }}>
        <h1 style={{ fontSize: 24, fontWeight: 600, color: '#111844', margin: 0 }}>Cash &amp; Bank</h1>
        <p style={{ color: '#6B7280', margin: '4px 0 0 0', fontSize: 14 }}>Manage your receipts, payments, and account balances.</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: 20, marginBottom: 40 }}>
        <ActionCard href="/cash/receipt/new" icon={<ArrowDownLeft size={20} />} title="Receipt Entry" desc="Record money received" color="#16A34A" />
        <ActionCard href="/cash/payment/new" icon={<ArrowUpRight size={20} />} title="Payment Entry" desc="Record money paid" color="#DC2626" />
        <ActionCard href="/cash/contra/new" icon={<ArrowRightLeft size={20} />} title="Contra Entry" desc="Cash to Bank transfers" color="#2563EB" />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 32 }}>
        {/* Cash Accounts */}
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
            <Wallet size={18} color="#111844" />
            <h2 style={{ fontSize: 16, fontWeight: 600, color: '#111844', margin: 0 }}>Cash Accounts</h2>
          </div>
          <div style={{ background: 'var(--card-bg)', border: '1px solid var(--card-border)', borderRadius: 12, overflow: 'hidden' }}>
            {loading ? <div style={{ padding: 24, textAlign: 'center', color: '#6B7280' }}>Loading...</div> :
             cashAccounts.length === 0 ? <div style={{ padding: 24, textAlign: 'center', color: '#6B7280' }}>No cash accounts found.</div> :
             cashAccounts.map((l, i) => (
              <div key={l.id} style={{ padding: '16px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: i < cashAccounts.length - 1 ? '1px solid #E8EAED' : 'none' }}>
                <span style={{ fontSize: 14, fontWeight: 500, color: '#111844' }}>{l.name}</span>
                <span style={{ fontSize: 15, fontWeight: 600, fontFamily: 'monospace', color: l.balance_type === 'DR' ? '#16A34A' : '#DC2626' }}>
                  {formatINR(l.current_balance)} {l.balance_type}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Bank Accounts */}
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
            <Building2 size={18} color="#111844" />
            <h2 style={{ fontSize: 16, fontWeight: 600, color: '#111844', margin: 0 }}>Bank Accounts</h2>
          </div>
          <div style={{ background: 'var(--card-bg)', border: '1px solid var(--card-border)', borderRadius: 12, overflow: 'hidden' }}>
            {loading ? <div style={{ padding: 24, textAlign: 'center', color: '#6B7280' }}>Loading...</div> :
             bankAccounts.length === 0 ? <div style={{ padding: 24, textAlign: 'center', color: '#6B7280' }}>No bank accounts found.</div> :
             bankAccounts.map((l, i) => (
              <div key={l.id} style={{ padding: '16px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: i < bankAccounts.length - 1 ? '1px solid #E8EAED' : 'none' }}>
                <div>
                  <div style={{ fontSize: 14, fontWeight: 500, color: '#111844' }}>{l.name}</div>
                  {l.account_number && <div style={{ fontSize: 12, color: '#6B7280', marginTop: 2 }}>A/c: {l.account_number}</div>}
                </div>
                <span style={{ fontSize: 15, fontWeight: 600, fontFamily: 'monospace', color: l.balance_type === 'DR' ? '#16A34A' : '#DC2626' }}>
                  {formatINR(l.current_balance)} {l.balance_type}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
