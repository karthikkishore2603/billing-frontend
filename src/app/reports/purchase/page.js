'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api-client';
import { formatCurrency, formatDate, getStatusColor } from '@/lib/format';
import { exportToExcel, printReport } from '@/lib/export-print';
import ReportHeader from '@/components/reports/ReportHeader';
import { todayStr } from '@/components/invoice/utils';

export default function PurchaseRegisterPage() {
  const router = useRouter();
  const [period, setPeriod] = useState({ from_date: todayStr(), to_date: todayStr() });
  const [data, setData] = useState({ invoices: [], summary: { total_purchase: 0, total_tax: 0, net_purchase: 0, invoice_count: 0 }, gst_summary: [] });
  const [loading, setLoading] = useState(true);

  useEffect(() => { fetchData(); }, [period]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await api.getPurchaseRegister(period);
      setData(res);
    } catch (err) { console.error(err); } finally { setLoading(false); }
  };

  const handleExport = () => {
    const cols = [
      { header: 'Date', key: 'date_str' },
      { header: 'Invoice No', key: 'invoice_number' },
      { header: 'Supplier', key: 'party_name' },
      { header: 'Taxable', key: 'taxable' },
      { header: 'CGST', key: 'cgst' },
      { header: 'SGST', key: 'sgst' },
      { header: 'IGST', key: 'igst' },
      { header: 'Total', key: 'total' },
      { header: 'Status', key: 'status' }
    ];
    const exportData = data.invoices.map(i => ({ ...i, date_str: formatDate(i.date) }));
    exportToExcel(exportData, cols, `PurchaseRegister_${period.from_date}_${period.to_date}`);
  };

  const handlePrint = () => {
    const html = `
      <h2 class="text-center">Purchase Register</h2>
      <p class="text-center">From ${formatDate(period.from_date)} To ${formatDate(period.to_date)}</p>
      
      <div style="display:flex; justify-content:space-between; margin-bottom: 20px;">
        <div><b>Total Purchase:</b> ${formatCurrency(data.summary.total_purchase)}</div>
        <div><b>Total Input Tax:</b> ${formatCurrency(data.summary.total_tax)}</div>
        <div><b>Net Purchase:</b> ${formatCurrency(data.summary.net_purchase)}</div>
        <div><b>Invoices:</b> ${data.summary.invoice_count}</div>
      </div>

      <table>
        <thead>
          <tr>
            <th>Date</th>
            <th>Invoice No</th>
            <th>Supplier</th>
            <th class="text-right">Taxable</th>
            <th class="text-right">CGST</th>
            <th class="text-right">SGST</th>
            <th class="text-right">IGST</th>
            <th class="text-right">Total</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          ${data.invoices.map(i => `
            <tr>
              <td>${formatDate(i.date)}</td>
              <td class="font-mono">${i.invoice_number}</td>
              <td>${i.party_name}</td>
              <td class="text-right">${formatCurrency(i.taxable)}</td>
              <td class="text-right">${i.cgst > 0 ? formatCurrency(i.cgst) : '-'}</td>
              <td class="text-right">${i.sgst > 0 ? formatCurrency(i.sgst) : '-'}</td>
              <td class="text-right">${i.igst > 0 ? formatCurrency(i.igst) : '-'}</td>
              <td class="text-right font-mono">${formatCurrency(i.total)}</td>
              <td>${i.status}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>

      <h3>GST Input Summary</h3>
      <table>
        <thead>
          <tr>
            <th>Rate</th>
            <th class="text-right">Taxable Amount</th>
            <th class="text-right">CGST</th>
            <th class="text-right">SGST</th>
            <th class="text-right">IGST</th>
            <th class="text-right">Total Tax (ITC)</th>
          </tr>
        </thead>
        <tbody>
          ${data.gst_summary.map(g => `
            <tr>
              <td>${g.rate}%</td>
              <td class="text-right">${formatCurrency(g.taxable)}</td>
              <td class="text-right">${g.cgst > 0 ? formatCurrency(g.cgst) : '-'}</td>
              <td class="text-right">${g.sgst > 0 ? formatCurrency(g.sgst) : '-'}</td>
              <td class="text-right">${g.igst > 0 ? formatCurrency(g.igst) : '-'}</td>
              <td class="text-right">${formatCurrency(g.totalTax)}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
    printReport('Purchase Register', html);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', background: '#F9FAFB' }}>
      <ReportHeader 
        title="Purchase Register"
        period={period}
        onPeriodChange={setPeriod}
        onExport={handleExport}
        onPrint={handlePrint}
      />

      <div style={{ flex: 1, overflow: 'auto', padding: 24 }}>
        
        {/* Summary Cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 20, marginBottom: 24 }}>
          <div style={{ background: 'var(--card-bg)', border: '1px solid var(--card-border)', padding: '16px 20px', borderRadius: 8 }}>
            <div style={{ fontSize: 13, color: '#6B7280', marginBottom: 4 }}>Total Purchase (Incl Tax)</div>
            <div style={{ fontSize: 24, fontWeight: 600, color: '#111844', fontFamily: 'monospace' }}>{formatCurrency(data.summary.total_purchase)}</div>
          </div>
          <div style={{ background: 'var(--card-bg)', border: '1px solid var(--card-border)', padding: '16px 20px', borderRadius: 8 }}>
            <div style={{ fontSize: 13, color: '#6B7280', marginBottom: 4 }}>Net Purchase (Taxable)</div>
            <div style={{ fontSize: 24, fontWeight: 600, color: '#111844', fontFamily: 'monospace' }}>{formatCurrency(data.summary.net_purchase)}</div>
          </div>
          <div style={{ background: 'var(--card-bg)', border: '1px solid var(--card-border)', padding: '16px 20px', borderRadius: 8 }}>
            <div style={{ fontSize: 13, color: '#6B7280', marginBottom: 4 }}>Total Tax (ITC)</div>
            <div style={{ fontSize: 24, fontWeight: 600, color: '#16A34A', fontFamily: 'monospace' }}>{formatCurrency(data.summary.total_tax)}</div>
          </div>
          <div style={{ background: 'var(--card-bg)', border: '1px solid var(--card-border)', padding: '16px 20px', borderRadius: 8 }}>
            <div style={{ fontSize: 13, color: '#6B7280', marginBottom: 4 }}>Invoice Count</div>
            <div style={{ fontSize: 24, fontWeight: 600, color: '#111844', fontFamily: 'monospace' }}>{data.summary.invoice_count}</div>
          </div>
        </div>

        {/* Table */}
        <div style={{ background: 'var(--card-bg)', border: '1px solid var(--card-border)', borderRadius: 8, overflow: 'hidden', marginBottom: 24 }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr style={{ background: '#F9FAFB', borderBottom: '1px solid var(--card-border)' }}>
                <th style={{ padding: '12px 16px', fontSize: 12, fontWeight: 600, color: '#6B7280' }}>Date</th>
                <th style={{ padding: '12px 16px', fontSize: 12, fontWeight: 600, color: '#6B7280' }}>Invoice No</th>
                <th style={{ padding: '12px 16px', fontSize: 12, fontWeight: 600, color: '#6B7280' }}>Supplier</th>
                <th style={{ padding: '12px 16px', fontSize: 12, fontWeight: 600, color: '#6B7280', textAlign: 'right' }}>Taxable</th>
                <th style={{ padding: '12px 16px', fontSize: 12, fontWeight: 600, color: '#6B7280', textAlign: 'right' }}>CGST</th>
                <th style={{ padding: '12px 16px', fontSize: 12, fontWeight: 600, color: '#6B7280', textAlign: 'right' }}>SGST</th>
                <th style={{ padding: '12px 16px', fontSize: 12, fontWeight: 600, color: '#6B7280', textAlign: 'right' }}>IGST</th>
                <th style={{ padding: '12px 16px', fontSize: 12, fontWeight: 600, color: '#111844', textAlign: 'right' }}>Total</th>
                <th style={{ padding: '12px 16px', fontSize: 12, fontWeight: 600, color: '#6B7280', textAlign: 'center' }}>Status</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={9} style={{ padding: 32, textAlign: 'center', color: '#9CA3AF' }}>Loading...</td></tr>
              ) : data.invoices.length === 0 ? (
                <tr><td colSpan={9} style={{ padding: 32, textAlign: 'center', color: '#9CA3AF' }}>No purchase invoices in this period.</td></tr>
              ) : (
                data.invoices.map(i => (
                  <tr key={i.id} onClick={() => router.push(`/purchase/invoice/${i.id}`)} style={{ borderBottom: '1px solid #F3F4F6', transition: 'background 0.2s', cursor: 'pointer' }} onMouseEnter={ev => ev.currentTarget.style.background = '#F9FAFB'} onMouseLeave={ev => ev.currentTarget.style.background = 'transparent'}>
                    <td style={{ padding: '12px 16px', fontSize: 12, color: '#6B7280' }}>{formatDate(i.date)}</td>
                    <td style={{ padding: '12px 16px', fontSize: 13, color: '#1D4ED8', fontFamily: 'monospace' }}>{i.invoice_number}</td>
                    <td style={{ padding: '12px 16px', fontSize: 13, color: '#111844', fontWeight: 500 }}>{i.party_name}</td>
                    <td style={{ padding: '12px 16px', fontSize: 13, fontFamily: 'monospace', color: '#4B5563', textAlign: 'right' }}>{formatCurrency(i.taxable)}</td>
                    <td style={{ padding: '12px 16px', fontSize: 13, fontFamily: 'monospace', color: '#6B7280', textAlign: 'right' }}>{i.cgst > 0 ? formatCurrency(i.cgst) : '-'}</td>
                    <td style={{ padding: '12px 16px', fontSize: 13, fontFamily: 'monospace', color: '#6B7280', textAlign: 'right' }}>{i.sgst > 0 ? formatCurrency(i.sgst) : '-'}</td>
                    <td style={{ padding: '12px 16px', fontSize: 13, fontFamily: 'monospace', color: '#6B7280', textAlign: 'right' }}>{i.igst > 0 ? formatCurrency(i.igst) : '-'}</td>
                    <td style={{ padding: '12px 16px', fontSize: 13, fontFamily: 'monospace', color: '#111844', textAlign: 'right', fontWeight: 600 }}>{formatCurrency(i.total)}</td>
                    <td style={{ padding: '12px 16px', textAlign: 'center' }}>
                      <span style={{ fontSize: 10, padding: '2px 6px', borderRadius: 4, fontWeight: 600, backgroundColor: getStatusColor(i.status) === 'success' ? '#D1FAE5' : getStatusColor(i.status) === 'warning' ? '#FEF3C7' : '#F3F4F6', color: getStatusColor(i.status) === 'success' ? '#065F46' : getStatusColor(i.status) === 'warning' ? '#92400E' : '#4B5563' }}>
                        {i.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* GST Summary */}
        <h3 style={{ fontSize: 16, fontWeight: 600, color: '#111844', marginBottom: 16 }}>GST Input Summary</h3>
        <div style={{ background: 'var(--card-bg)', border: '1px solid var(--card-border)', borderRadius: 8, overflow: 'hidden', width: 'fit-content' }}>
          <table style={{ borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr style={{ background: '#F9FAFB', borderBottom: '1px solid var(--card-border)' }}>
                <th style={{ padding: '10px 16px', fontSize: 12, fontWeight: 600, color: '#6B7280' }}>Rate</th>
                <th style={{ padding: '10px 16px', fontSize: 12, fontWeight: 600, color: '#6B7280', textAlign: 'right' }}>Taxable Amount</th>
                <th style={{ padding: '10px 16px', fontSize: 12, fontWeight: 600, color: '#6B7280', textAlign: 'right' }}>CGST</th>
                <th style={{ padding: '10px 16px', fontSize: 12, fontWeight: 600, color: '#6B7280', textAlign: 'right' }}>SGST</th>
                <th style={{ padding: '10px 16px', fontSize: 12, fontWeight: 600, color: '#6B7280', textAlign: 'right' }}>IGST</th>
                <th style={{ padding: '10px 16px', fontSize: 12, fontWeight: 600, color: '#16A34A', textAlign: 'right' }}>Total Tax (ITC)</th>
              </tr>
            </thead>
            <tbody>
              {data.gst_summary.map(g => (
                <tr key={g.rate} style={{ borderBottom: '1px solid #F3F4F6' }}>
                  <td style={{ padding: '10px 16px', fontSize: 13, color: '#111844', fontWeight: 500 }}>{g.rate}%</td>
                  <td style={{ padding: '10px 16px', fontSize: 13, fontFamily: 'monospace', color: '#4B5563', textAlign: 'right' }}>{formatCurrency(g.taxable)}</td>
                  <td style={{ padding: '10px 16px', fontSize: 13, fontFamily: 'monospace', color: '#6B7280', textAlign: 'right' }}>{g.cgst > 0 ? formatCurrency(g.cgst) : '-'}</td>
                  <td style={{ padding: '10px 16px', fontSize: 13, fontFamily: 'monospace', color: '#6B7280', textAlign: 'right' }}>{g.sgst > 0 ? formatCurrency(g.sgst) : '-'}</td>
                  <td style={{ padding: '10px 16px', fontSize: 13, fontFamily: 'monospace', color: '#6B7280', textAlign: 'right' }}>{g.igst > 0 ? formatCurrency(g.igst) : '-'}</td>
                  <td style={{ padding: '10px 16px', fontSize: 13, fontFamily: 'monospace', color: '#16A34A', textAlign: 'right', fontWeight: 600 }}>{formatCurrency(g.totalTax)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
