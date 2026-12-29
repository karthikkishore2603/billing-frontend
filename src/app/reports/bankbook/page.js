'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api-client';
import { formatCurrency, formatDate } from '@/lib/format';
import { exportToExcel, printReport } from '@/lib/export-print';
import ReportHeader from '@/components/reports/ReportHeader';
import { todayStr } from '@/components/invoice/utils';

export default function BankBookPage() {
  const router = useRouter();
  const [period, setPeriod] = useState({ from_date: todayStr(), to_date: todayStr() });
  const [bankId, setBankId] = useState('');
  const [data, setData] = useState({ entries: [], banks: [], opening_balance: 0, opening_type: 'DR', total_receipts: 0, total_payments: 0, closing_balance: 0, closing_type: 'DR' });
  const [loading, setLoading] = useState(true);

  useEffect(() => { fetchData(); }, [period, bankId]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await api.getBankbook({ ...period, ...(bankId ? { ledger_id: bankId } : {}) });
      setData(res);
    } catch (err) { console.error(err); } finally { setLoading(false); }
  };

  const handleExport = () => {
    const cols = [
      { header: 'Date', key: 'date_str' },
      { header: 'Reference', key: 'reference_number' },
      { header: 'Party / Narration', key: 'party' },
      { header: 'Receipts', key: 'receipt' },
      { header: 'Payments', key: 'payment' },
      { header: 'Balance', key: 'balance' },
      { header: 'Dr/Cr', key: 'balance_type' }
    ];
    const exportData = data.entries.map(e => ({ ...e, date_str: formatDate(e.date) }));
    exportToExcel(exportData, cols, `BankBook_${period.from_date}_${period.to_date}`);
  };

  const handlePrint = () => {
    const html = `
      <h2 class="text-center">Bank Book</h2>
      <p class="text-center">From ${formatDate(period.from_date)} To ${formatDate(period.to_date)}</p>
      <table>
        <thead>
          <tr>
            <th>Date</th>
            <th>Reference</th>
            <th>Party / Narration</th>
            <th class="text-right">Receipts</th>
            <th class="text-right">Payments</th>
            <th class="text-right">Balance</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td colspan="3" class="text-right"><b>Opening Balance</b></td>
            <td></td><td></td>
            <td class="text-right"><b>${formatCurrency(data.opening_balance)} ${data.opening_type}</b></td>
          </tr>
          ${data.entries.map(e => `
            <tr>
              <td>${formatDate(e.date)}</td>
              <td class="font-mono">${e.reference_number}</td>
              <td>${e.party}</td>
              <td class="text-right ${e.receipt > 0 ? 'text-green' : ''}">${e.receipt > 0 ? formatCurrency(e.receipt) : ''}</td>
              <td class="text-right ${e.payment > 0 ? 'text-red' : ''}">${e.payment > 0 ? formatCurrency(e.payment) : ''}</td>
              <td class="text-right font-mono">${formatCurrency(e.balance)} ${e.balance_type}</td>
            </tr>
          `).join('')}
        </tbody>
        <tfoot>
          <tr>
            <th colspan="3" class="text-right">Total</th>
            <th class="text-right text-green">${formatCurrency(data.total_receipts)}</th>
            <th class="text-right text-red">${formatCurrency(data.total_payments)}</th>
            <th class="text-right">${formatCurrency(data.closing_balance)} ${data.closing_type}</th>
          </tr>
        </tfoot>
      </table>
    `;
    printReport('Bank Book', html);
  };

  const bankSelector = (
    <select 
      value={bankId} 
      onChange={e => setBankId(e.target.value)}
      style={{ padding: '6px 12px', border: '1px solid var(--card-border)', borderRadius: 6, fontSize: 13, color: '#111844', height: 34 }}
    >
      <option value="">All Bank Accounts</option>
      {data.banks?.map(b => (
        <option key={b.id} value={b.id}>{b.name}</option>
      ))}
    </select>
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', background: '#F9FAFB' }}>
      <ReportHeader 
        title="Bank Book"
        period={period}
        onPeriodChange={setPeriod}
        onExport={handleExport}
        onPrint={handlePrint}
        extraFilters={bankSelector}
      />

      <div style={{ flex: 1, overflow: 'auto', padding: 24 }}>
        <div style={{ background: 'var(--card-bg)', border: '1px solid var(--card-border)', borderRadius: 8, boxShadow: '0 1px 3px rgba(0,0,0,0.06)', overflow: 'hidden' }}>
          
          <div style={{ padding: '12px 16px', background: '#F3F4F6', borderBottom: '1px solid var(--card-border)', display: 'flex', justifyContent: 'space-between', fontSize: 13, fontWeight: 500, color: '#4B5563' }}>
            <span>Opening Balance as on {formatDate(period.from_date)}</span>
            <span>{formatCurrency(data.opening_balance)} {data.opening_type}</span>
          </div>

          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr style={{ background: '#F9FAFB', borderBottom: '1px solid var(--card-border)' }}>
                <th style={{ padding: '12px 16px', fontSize: 12, fontWeight: 600, color: '#6B7280' }}>Date</th>
                <th style={{ padding: '12px 16px', fontSize: 12, fontWeight: 600, color: '#6B7280' }}>Reference</th>
                <th style={{ padding: '12px 16px', fontSize: 12, fontWeight: 600, color: '#6B7280' }}>Party / Narration</th>
                <th style={{ padding: '12px 16px', fontSize: 12, fontWeight: 600, color: '#6B7280', textAlign: 'right' }}>Receipts (Dr)</th>
                <th style={{ padding: '12px 16px', fontSize: 12, fontWeight: 600, color: '#6B7280', textAlign: 'right' }}>Payments (Cr)</th>
                <th style={{ padding: '12px 16px', fontSize: 12, fontWeight: 600, color: '#6B7280', textAlign: 'right' }}>Balance</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={6} style={{ padding: 32, textAlign: 'center', color: '#9CA3AF' }}>Loading...</td></tr>
              ) : data.entries.length === 0 ? (
                <tr><td colSpan={6} style={{ padding: 32, textAlign: 'center', color: '#9CA3AF' }}>No bank transactions in this period.</td></tr>
              ) : (
                data.entries.map(e => (
                  <tr key={e.id} style={{ borderBottom: '1px solid #F3F4F6', transition: 'background 0.2s' }} onMouseEnter={ev => ev.currentTarget.style.background = '#F9FAFB'} onMouseLeave={ev => ev.currentTarget.style.background = 'transparent'}>
                    <td style={{ padding: '12px 16px', fontSize: 12, color: '#6B7280' }}>{formatDate(e.date)}</td>
                    <td style={{ padding: '12px 16px', fontSize: 13, color: '#1D4ED8', fontFamily: 'monospace' }}>{e.reference_number}</td>
                    <td style={{ padding: '12px 16px', fontSize: 13, color: '#111844', fontWeight: 500 }}>{e.party}</td>
                    <td style={{ padding: '12px 16px', fontSize: 13, fontFamily: 'monospace', color: '#16A34A', textAlign: 'right' }}>
                      {e.receipt > 0 ? formatCurrency(e.receipt) : ''}
                    </td>
                    <td style={{ padding: '12px 16px', fontSize: 13, fontFamily: 'monospace', color: '#DC2626', textAlign: 'right' }}>
                      {e.payment > 0 ? formatCurrency(e.payment) : ''}
                    </td>
                    <td style={{ padding: '12px 16px', fontSize: 13, fontFamily: 'monospace', color: '#111844', textAlign: 'right', fontWeight: 600 }}>
                      {formatCurrency(e.balance)} <span style={{ fontSize: 10, color: '#9CA3AF' }}>{e.balance_type}</span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div style={{ padding: '16px 24px', background: '#111844', color: '#fff', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ fontSize: 14, fontWeight: 500 }}>Total Receipts / Payments</div>
        <div style={{ display: 'flex', gap: 48, fontSize: 15, fontFamily: 'monospace', fontWeight: 600 }}>
          <div style={{ display: 'flex', gap: 8 }}><span style={{ color: '#9CA3AF' }}>IN</span> <span style={{ color: '#BBF7D0' }}>{formatCurrency(data.total_receipts)}</span></div>
          <div style={{ display: 'flex', gap: 8 }}><span style={{ color: '#9CA3AF' }}>OUT</span> <span style={{ color: '#FECACA' }}>{formatCurrency(data.total_payments)}</span></div>
          <div style={{ display: 'flex', gap: 8, paddingLeft: 24, borderLeft: '1px solid rgba(255,255,255,0.2)' }}><span style={{ color: '#9CA3AF' }}>CLOSE</span> <span>{formatCurrency(data.closing_balance)} {data.closing_type}</span></div>
        </div>
      </div>
    </div>
  );
}
