'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Plus, Search } from 'lucide-react';
import { api } from '@/lib/api-client';
import { formatINR, fmtDate } from '@/components/invoice/utils';
import { useListNavigation } from '@/hooks/useListNavigation';

export default function ReceiptListPage() {
  const [receipts, setReceipts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getPayments({ type: 'RECEIPT' })
      .then(setReceipts)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const { focusedIndex, setFocusedIndex } = useListNavigation(receipts);

  return (
    <div style={{ padding: '24px', maxWidth: '1200px', margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 600, color: '#111844', margin: 0 }}>Receipts</h1>
          <p style={{ color: '#6B7280', margin: '4px 0 0 0', fontSize: 14 }}>Money received from customers</p>
        </div>
        <Link href="/cash/receipt/new" style={{
          display: 'flex', alignItems: 'center', gap: 8,
          background: '#111844', color: '#fff', padding: '10px 16px',
          borderRadius: 8, textDecoration: 'none', fontSize: 14, fontWeight: 500
        }}>
          <Plus size={16} /> New Receipt
        </Link>
      </div>

      <div style={{
        background: 'var(--card-bg)', border: '1px solid var(--card-border)',
        borderRadius: 12, overflow: 'hidden', boxShadow: '0 1px 3px rgba(0,0,0,0.05)'
      }}>
        <div style={{ padding: '16px', borderBottom: '1px solid var(--card-border)', display: 'flex', gap: 12 }}>
          <div style={{ position: 'relative', width: 300 }}>
            <Search size={16} style={{ position: 'absolute', left: 12, top: 10, color: '#9CA3AF' }} />
            <input 
              placeholder="Search receipts..."
              style={{
                width: '100%', height: 36, padding: '0 12px 0 36px',
                border: '1px solid var(--card-border)', borderRadius: 6, fontSize: 13,
                outline: 'none'
              }}
            />
          </div>
        </div>

        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
          <thead>
            <tr style={{ background: '#F7F8FA', borderBottom: '1px solid var(--card-border)' }}>
              <th style={{ padding: '12px 16px', fontSize: 12, fontWeight: 500, color: '#6B7280' }}>Date</th>
              <th style={{ padding: '12px 16px', fontSize: 12, fontWeight: 500, color: '#6B7280' }}>Receipt No</th>
              <th style={{ padding: '12px 16px', fontSize: 12, fontWeight: 500, color: '#6B7280' }}>Received From</th>
              <th style={{ padding: '12px 16px', fontSize: 12, fontWeight: 500, color: '#6B7280' }}>Mode</th>
              <th style={{ padding: '12px 16px', fontSize: 12, fontWeight: 500, color: '#6B7280', textAlign: 'right' }}>Amount</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan="5" style={{ padding: 24, textAlign: 'center', color: '#6B7280' }}>Loading...</td></tr>
            ) : receipts.length === 0 ? (
              <tr><td colSpan="5" style={{ padding: 48, textAlign: 'center', color: '#6B7280' }}>No receipts found.</td></tr>
            ) : receipts.map((r, idx) => (
              <tr 
                key={r.id} 
                onClick={() => setFocusedIndex(idx)}
                style={{ 
                  borderBottom: '1px solid var(--card-border)',
                  background: focusedIndex === idx ? '#EAE0CF15' : 'transparent',
                  borderLeft: focusedIndex === idx ? '2px solid #111844' : '2px solid transparent',
                  cursor: 'pointer'
                }}
              >
                <td style={{ padding: '12px 16px', fontSize: 13 }}>{fmtDate(r.date)}</td>
                <td style={{ padding: '12px 16px', fontSize: 13, fontWeight: 500, color: '#111844' }}>{r.payment_number}</td>
                <td style={{ padding: '12px 16px', fontSize: 13 }}>{r.party?.name || r.organisation?.legal_name || '—'}</td>
                <td style={{ padding: '12px 16px', fontSize: 13 }}>
                  <span style={{ padding: '2px 6px', background: '#F3F4F6', borderRadius: 4, fontSize: 11 }}>{r.mode}</span>
                </td>
                <td style={{ padding: '12px 16px', fontSize: 13, fontWeight: 600, textAlign: 'right', color: '#16A34A' }}>
                  {formatINR(r.amount)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
