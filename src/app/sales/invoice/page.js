'use client';

import { demoFetch } from '@/lib/demo/request';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Plus, Search } from 'lucide-react';
import { formatINR, fmtDate } from '@/components/invoice/utils';
import { useListNavigation } from '@/hooks/useListNavigation';

export default function SalesInvoiceListPage() {
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    setLoading(true);
    const q = search ? `&search=${encodeURIComponent(search)}` : '';
    demoFetch(`/api/invoices?type=SALES${q}`)
      .then(r => r.json())
      .then(data => {
        if (data.success) setInvoices(data.data || []);
      })
      .finally(() => setLoading(false));
  }, [search]);

  const { focusedIndex, setFocusedIndex } = useListNavigation(invoices);

  return (
    <div style={{ padding: '24px', maxWidth: '1200px', margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 600, color: '#111844', margin: 0 }}>Sales Invoices</h1>
          <p style={{ color: '#6B7280', margin: '4px 0 0 0', fontSize: 14 }}>Manage your sales and customer bills</p>
        </div>
        <Link href="/sales/invoice/new" style={{
          display: 'flex', alignItems: 'center', gap: 8,
          background: '#111844', color: '#fff', padding: '10px 16px',
          borderRadius: 8, textDecoration: 'none', fontSize: 14, fontWeight: 500
        }}>
          <Plus size={16} /> New Sales Invoice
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
              placeholder="Search by invoice # or customer..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              style={{
                width: '100%', height: 36, padding: '0 12px 0 36px',
                border: '1px solid var(--card-border)', borderRadius: 6, fontSize: 13,
                outline: 'none', boxSizing: 'border-box',
              }}
            />
          </div>
        </div>

        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
          <thead>
            <tr style={{ background: '#F7F8FA', borderBottom: '1px solid var(--card-border)' }}>
              <th style={{ padding: '12px 16px', fontSize: 12, fontWeight: 500, color: '#6B7280' }}>Date</th>
              <th style={{ padding: '12px 16px', fontSize: 12, fontWeight: 500, color: '#6B7280' }}>Invoice #</th>
              <th style={{ padding: '12px 16px', fontSize: 12, fontWeight: 500, color: '#6B7280' }}>Customer</th>
              <th style={{ padding: '12px 16px', fontSize: 12, fontWeight: 500, color: '#6B7280', textAlign: 'right' }}>Amount</th>
              <th style={{ padding: '12px 16px', fontSize: 12, fontWeight: 500, color: '#6B7280' }}>Status</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan="5" style={{ padding: 24, textAlign: 'center', color: '#6B7280' }}>Loading...</td></tr>
            ) : invoices.length === 0 ? (
              <tr><td colSpan="5" style={{ padding: 48, textAlign: 'center', color: '#6B7280' }}>No sales invoices found.</td></tr>
            ) : invoices.map((inv, idx) => (
              <tr 
                key={inv.id} 
                onClick={() => setFocusedIndex(idx)}
                style={{ 
                  borderBottom: '1px solid var(--card-border)',
                  background: focusedIndex === idx ? '#EAE0CF15' : 'transparent',
                  borderLeft: focusedIndex === idx ? '2px solid #111844' : '2px solid transparent',
                  cursor: 'pointer'
                }}
              >
                <td style={{ padding: '12px 16px', fontSize: 13 }}>{fmtDate(inv.invoice_date)}</td>
                <td style={{ padding: '12px 16px', fontSize: 13, fontWeight: 500, color: '#111844' }}>{inv.invoice_number}</td>
                <td style={{ padding: '12px 16px', fontSize: 13 }}>{inv.organisation?.legal_name || inv.party?.name || 'Walk-in'}</td>
                <td style={{ padding: '12px 16px', fontSize: 13, fontWeight: 600, textAlign: 'right' }}>{formatINR(inv.total_amount)}</td>
                <td style={{ padding: '12px 16px', fontSize: 13 }}>
                  <span style={{
                    padding: '4px 8px', borderRadius: 4, fontSize: 11, fontWeight: 600,
                    background: inv.status === 'PAID' ? '#F0FFF4' : '#FFFBEB',
                    color: inv.status === 'PAID' ? '#16A34A' : '#D97706'
                  }}>
                    {inv.status === 'PAID' ? 'PAID' : 'UNPAID'}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
