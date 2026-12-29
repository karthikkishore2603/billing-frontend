'use client';

import { useState, useEffect } from 'react';
import { api } from '@/lib/api-client';
import { formatCurrency, formatDate } from '@/lib/format';
import { exportToExcel, printReport } from '@/lib/export-print';
import ReportHeader from '@/components/reports/ReportHeader';
import { todayStr } from '@/components/invoice/utils';

export default function TrialBalancePage() {
  const [period, setPeriod] = useState({ from_date: todayStr(), to_date: todayStr() });
  const [data, setData] = useState({ ledgers: [], summary: { total_debit: 0, total_credit: 0, difference: 0 } });
  const [loading, setLoading] = useState(true);

  useEffect(() => { fetchData(); }, [period]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await api.getTrialBalance(period);
      setData(res);
    } catch (err) { console.error(err); } finally { setLoading(false); }
  };

  const handleExport = () => {
    const cols = [
      { header: 'Particulars', key: 'name' },
      { header: 'Debit', key: 'debit' },
      { header: 'Credit', key: 'credit' }
    ];
    exportToExcel(data.ledgers, cols, `TrialBalance_${period.from_date}_${period.to_date}`);
  };

  const handlePrint = () => {
    const html = `
      <h2 class="text-center">Trial Balance</h2>
      <p class="text-center">As on ${formatDate(period.to_date)}</p>
      
      <table>
        <thead>
          <tr>
            <th>Particulars</th>
            <th class="text-right">Debit Balance</th>
            <th class="text-right">Credit Balance</th>
          </tr>
        </thead>
        <tbody>
          ${data.ledgers.map(l => `
            <tr>
              <td>${l.name}<br/><small style="color:#6B7280">${l.group}</small></td>
              <td class="text-right font-mono">${l.debit > 0 ? formatCurrency(l.debit) : ''}</td>
              <td class="text-right font-mono">${l.credit > 0 ? formatCurrency(l.credit) : ''}</td>
            </tr>
          `).join('')}
        </tbody>
        <tfoot>
          <tr>
            <th class="text-right">Grand Total</th>
            <th class="text-right font-mono">${formatCurrency(data.summary.total_debit)}</th>
            <th class="text-right font-mono">${formatCurrency(data.summary.total_credit)}</th>
          </tr>
          ${data.summary.difference > 0 ? `
          <tr>
            <th class="text-right text-red">Difference in Opening Balances</th>
            <th colspan="2" class="text-right text-red font-mono">${formatCurrency(data.summary.difference)}</th>
          </tr>` : ''}
        </tfoot>
      </table>
    `;
    printReport('Trial Balance', html);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', background: '#F9FAFB' }}>
      <ReportHeader title="Trial Balance" period={period} onPeriodChange={setPeriod} onExport={handleExport} onPrint={handlePrint} />

      <div style={{ flex: 1, overflow: 'auto', padding: '40px 24px', display: 'flex', justifyContent: 'center' }}>
        <div style={{ background: 'var(--card-bg)', border: '1px solid var(--card-border)', borderRadius: 12, overflow: 'hidden', width: '100%', maxWidth: 900, boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.05)' }}>
          
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr style={{ background: '#F9FAFB', borderBottom: '1px solid var(--card-border)' }}>
                <th style={{ padding: '16px 24px', fontSize: 13, fontWeight: 600, color: '#6B7280' }}>Particulars</th>
                <th style={{ padding: '16px 24px', fontSize: 13, fontWeight: 600, color: '#6B7280', textAlign: 'right' }}>Debit Balance</th>
                <th style={{ padding: '16px 24px', fontSize: 13, fontWeight: 600, color: '#6B7280', textAlign: 'right' }}>Credit Balance</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={3} style={{ padding: 48, textAlign: 'center', color: '#9CA3AF' }}>Loading...</td></tr>
              ) : data.ledgers.length === 0 ? (
                <tr><td colSpan={3} style={{ padding: 48, textAlign: 'center', color: '#9CA3AF' }}>No balances found.</td></tr>
              ) : (
                data.ledgers.map(l => (
                  <tr key={l.id} style={{ borderBottom: '1px solid #F3F4F6' }}>
                    <td style={{ padding: '16px 24px' }}>
                      <div style={{ fontSize: 14, fontWeight: 600, color: '#111844' }}>{l.name}</div>
                      <div style={{ fontSize: 12, color: '#6B7280', marginTop: 4 }}>{l.group}</div>
                    </td>
                    <td style={{ padding: '16px 24px', fontSize: 15, fontFamily: 'monospace', color: '#111844', textAlign: 'right' }}>
                      {l.debit > 0 ? formatCurrency(l.debit) : ''}
                    </td>
                    <td style={{ padding: '16px 24px', fontSize: 15, fontFamily: 'monospace', color: '#111844', textAlign: 'right' }}>
                      {l.credit > 0 ? formatCurrency(l.credit) : ''}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
            {!loading && data.ledgers.length > 0 && (
              <tfoot>
                <tr style={{ background: '#111844', color: '#fff' }}>
                  <td style={{ padding: '20px 24px', fontSize: 15, fontWeight: 600, textAlign: 'right' }}>Grand Total</td>
                  <td style={{ padding: '20px 24px', fontSize: 16, fontFamily: 'monospace', fontWeight: 600, textAlign: 'right' }}>{formatCurrency(data.summary.total_debit)}</td>
                  <td style={{ padding: '20px 24px', fontSize: 16, fontFamily: 'monospace', fontWeight: 600, textAlign: 'right' }}>{formatCurrency(data.summary.total_credit)}</td>
                </tr>
                {data.summary.difference > 0 && (
                  <tr style={{ background: '#FEF2F2', color: '#DC2626' }}>
                    <td style={{ padding: '16px 24px', fontSize: 14, fontWeight: 600, textAlign: 'right' }}>Difference in Opening Balances</td>
                    <td colSpan={2} style={{ padding: '16px 24px', fontSize: 15, fontFamily: 'monospace', fontWeight: 600, textAlign: 'right' }}>{formatCurrency(data.summary.difference)}</td>
                  </tr>
                )}
              </tfoot>
            )}
          </table>

        </div>
      </div>
    </div>
  );
}
