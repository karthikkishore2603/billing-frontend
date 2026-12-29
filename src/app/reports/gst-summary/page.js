'use client';

import { useState, useEffect } from 'react';
import { api } from '@/lib/api-client';
import { formatCurrency, formatDate } from '@/lib/format';
import { exportToExcel, printReport } from '@/lib/export-print';
import ReportHeader from '@/components/reports/ReportHeader';
import { todayStr } from '@/components/invoice/utils';

export default function GSTSummaryPage() {
  const [period, setPeriod] = useState({ from_date: todayStr(), to_date: todayStr() });
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { fetchData(); }, [period]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await api.getGstSummary(period);
      setData(res.summary || []);
    } catch (err) { console.error(err); } finally { setLoading(false); }
  };

  const handleExport = () => {
    const cols = [
      { header: 'Tax Type', key: 'tax_type' },
      { header: 'Output Tax (Sales)', key: 'output' },
      { header: 'Input Credit (Purchase)', key: 'input' },
      { header: 'Net Payable', key: 'net' }
    ];
    exportToExcel(data, cols, `GSTSummary_${period.from_date}_${period.to_date}`);
  };

  const handlePrint = () => {
    const html = `
      <h2 class="text-center">GST Summary</h2>
      <p class="text-center">From ${formatDate(period.from_date)} To ${formatDate(period.to_date)}</p>
      <table>
        <thead>
          <tr>
            <th>Tax Type</th>
            <th class="text-right">Output Tax (Sales)</th>
            <th class="text-right">Input Credit (Purchase)</th>
            <th class="text-right">Net Payable</th>
          </tr>
        </thead>
        <tbody>
          ${data.map(r => `
            <tr style="${r.tax_type === 'Total' ? 'font-weight: bold; background: #f9fafb;' : ''}">
              <td>${r.tax_type}</td>
              <td class="text-right">${formatCurrency(r.output)}</td>
              <td class="text-right">${formatCurrency(r.input)}</td>
              <td class="text-right ${r.net > 0 ? 'text-red' : r.net < 0 ? 'text-green' : ''}">${formatCurrency(r.net)}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
    printReport('GST Summary', html);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', background: '#F9FAFB' }}>
      <ReportHeader title="GST Summary" period={period} onPeriodChange={setPeriod} onExport={handleExport} onPrint={handlePrint} />

      <div style={{ flex: 1, overflow: 'auto', padding: '40px 24px', display: 'flex', justifyContent: 'center' }}>
        
        <div style={{ background: 'var(--card-bg)', border: '1px solid var(--card-border)', borderRadius: 12, overflow: 'hidden', width: '100%', maxWidth: 800, boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.05)' }}>
          
          <div style={{ padding: '24px 32px', borderBottom: '1px solid var(--card-border)' }}>
            <h2 style={{ fontSize: 18, fontWeight: 600, color: '#111844', margin: 0 }}>GST Liability & ITC Summary</h2>
            <p style={{ fontSize: 14, color: '#6B7280', margin: '4px 0 0 0' }}>Overview of tax to pay versus credit available.</p>
          </div>

          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr style={{ background: '#F9FAFB', borderBottom: '1px solid var(--card-border)' }}>
                <th style={{ padding: '16px 32px', fontSize: 13, fontWeight: 600, color: '#6B7280' }}>Tax Type</th>
                <th style={{ padding: '16px 32px', fontSize: 13, fontWeight: 600, color: '#6B7280', textAlign: 'right' }}>Output Tax (Sales)</th>
                <th style={{ padding: '16px 32px', fontSize: 13, fontWeight: 600, color: '#6B7280', textAlign: 'right' }}>Input Credit (Purchase)</th>
                <th style={{ padding: '16px 32px', fontSize: 13, fontWeight: 600, color: '#6B7280', textAlign: 'right' }}>Net Payable</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={4} style={{ padding: 48, textAlign: 'center', color: '#9CA3AF' }}>Loading summary...</td></tr>
              ) : data.length === 0 ? (
                <tr><td colSpan={4} style={{ padding: 48, textAlign: 'center', color: '#9CA3AF' }}>No tax data for this period.</td></tr>
              ) : (
                data.map(row => (
                  <tr key={row.tax_type} style={{ borderBottom: '1px solid #F3F4F6', background: row.tax_type === 'Total' ? '#F9FAFB' : '#fff' }}>
                    <td style={{ padding: '16px 32px', fontSize: row.tax_type === 'Total' ? 15 : 14, color: '#111844', fontWeight: row.tax_type === 'Total' ? 700 : 500 }}>
                      {row.tax_type}
                    </td>
                    <td style={{ padding: '16px 32px', fontSize: 14, fontFamily: 'monospace', color: '#4B5563', textAlign: 'right', fontWeight: row.tax_type === 'Total' ? 600 : 400 }}>
                      {formatCurrency(row.output)}
                    </td>
                    <td style={{ padding: '16px 32px', fontSize: 14, fontFamily: 'monospace', color: '#16A34A', textAlign: 'right', fontWeight: row.tax_type === 'Total' ? 600 : 400 }}>
                      {formatCurrency(row.input)}
                    </td>
                    <td style={{ padding: '16px 32px', fontSize: row.tax_type === 'Total' ? 16 : 14, fontFamily: 'monospace', color: row.net > 0 ? '#DC2626' : row.net < 0 ? '#16A34A' : '#111844', textAlign: 'right', fontWeight: row.tax_type === 'Total' ? 700 : 600 }}>
                      {formatCurrency(row.net)} {row.net < 0 && <span style={{ fontSize: 11, color: '#16A34A', fontWeight: 400, marginLeft: 4 }}>(Refund)</span>}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
