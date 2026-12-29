'use client';

import { useState, useEffect } from 'react';
import { api } from '@/lib/api-client';
import { formatCurrency, formatDate } from '@/lib/format';
import { exportToExcel, printReport } from '@/lib/export-print';
import ReportHeader from '@/components/reports/ReportHeader';
import { todayStr } from '@/components/invoice/utils';

export default function GSTR1Page() {
  const [period, setPeriod] = useState({ from_date: todayStr(), to_date: todayStr() });
  const [data, setData] = useState({ b2b: [], b2cl: [], b2cs: [], cdnr: [], summary: { total_b2b: 0, total_b2c: 0, total_cdnr: 0, net_tax: 0 } });
  const [loading, setLoading] = useState(true);

  useEffect(() => { fetchData(); }, [period]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await api.getGstr1(period);
      setData(res);
    } catch (err) { console.error(err); } finally { setLoading(false); }
  };

  const handleExport = () => {
    const cols = [
      { header: 'GSTIN', key: 'gstin' },
      { header: 'Legal Name', key: 'legal_name' },
      { header: 'Invoice No', key: 'invoice_number' },
      { header: 'Date', key: 'date_str' },
      { header: 'State', key: 'state' },
      { header: 'Taxable', key: 'taxable' },
      { header: 'Rate (%)', key: 'tax_rate' },
      { header: 'CGST', key: 'cgst' },
      { header: 'SGST', key: 'sgst' },
      { header: 'IGST', key: 'igst' },
      { header: 'Total', key: 'total' }
    ];
    // We export B2B for now, or combine them with a Type column
    const exportData = [
      ...data.b2b.map(i => ({ ...i, type: 'B2B', date_str: formatDate(i.date) })),
      ...data.b2cl.map(i => ({ ...i, type: 'B2C Large', date_str: formatDate(i.date) })),
      ...data.b2cs.map(i => ({ ...i, type: 'B2C Small', date_str: formatDate(i.date) })),
      ...data.cdnr.map(i => ({ ...i, type: 'CDNR', date_str: formatDate(i.date) }))
    ];
    exportToExcel(exportData, [{ header: 'Type', key: 'type' }, ...cols], `GSTR1_${period.from_date}_${period.to_date}`);
  };

  const handlePrint = () => {
    const renderTableRows = (arr) => arr.map(i => `
      <tr>
        <td>${i.gstin || '-'}</td>
        <td>${i.legal_name}</td>
        <td class="font-mono">${i.invoice_number}</td>
        <td>${formatDate(i.date)}</td>
        <td class="text-right">${formatCurrency(i.taxable)}</td>
        <td class="text-right">${i.tax_rate}%</td>
        <td class="text-right">${i.igst > 0 ? formatCurrency(i.igst) : '-'}</td>
        <td class="text-right">${i.cgst > 0 ? formatCurrency(i.cgst) : '-'}</td>
        <td class="text-right">${i.sgst > 0 ? formatCurrency(i.sgst) : '-'}</td>
        <td class="text-right font-mono">${formatCurrency(i.total)}</td>
      </tr>
    `).join('');

    const html = `
      <h2 class="text-center">GSTR-1 (Outward Supplies)</h2>
      <p class="text-center">From ${formatDate(period.from_date)} To ${formatDate(period.to_date)}</p>
      
      <div style="display:flex; justify-content:space-between; margin-bottom: 20px;">
        <div><b>Total B2B Tax:</b> ${formatCurrency(data.summary.total_b2b)}</div>
        <div><b>Total B2C Tax:</b> ${formatCurrency(data.summary.total_b2c)}</div>
        <div><b>Total CDNR (Returns):</b> ${formatCurrency(data.summary.total_cdnr)}</div>
        <div><b>Net Tax Liability:</b> ${formatCurrency(data.summary.net_tax)}</div>
      </div>

      <h3>B2B Supplies</h3>
      <table>
        <thead>
          <tr>
            <th>GSTIN</th><th>Legal Name</th><th>Invoice No</th><th>Date</th><th class="text-right">Taxable</th><th class="text-right">Rate</th><th class="text-right">IGST</th><th class="text-right">CGST</th><th class="text-right">SGST</th><th class="text-right">Total</th>
          </tr>
        </thead>
        <tbody>${renderTableRows(data.b2b)}</tbody>
      </table>

      <h3>B2C Large (Inter-state > 2.5L)</h3>
      <table>
        <thead>
          <tr>
            <th>GSTIN</th><th>Legal Name</th><th>Invoice No</th><th>Date</th><th class="text-right">Taxable</th><th class="text-right">Rate</th><th class="text-right">IGST</th><th class="text-right">CGST</th><th class="text-right">SGST</th><th class="text-right">Total</th>
          </tr>
        </thead>
        <tbody>${renderTableRows(data.b2cl)}</tbody>
      </table>

      <h3>B2C Small</h3>
      <table>
        <thead>
          <tr>
            <th>GSTIN</th><th>Legal Name</th><th>Invoice No</th><th>Date</th><th class="text-right">Taxable</th><th class="text-right">Rate</th><th class="text-right">IGST</th><th class="text-right">CGST</th><th class="text-right">SGST</th><th class="text-right">Total</th>
          </tr>
        </thead>
        <tbody>${renderTableRows(data.b2cs)}</tbody>
      </table>

      <h3>Credit/Debit Notes (Registered)</h3>
      <table>
        <thead>
          <tr>
            <th>GSTIN</th><th>Legal Name</th><th>Note No</th><th>Date</th><th class="text-right">Taxable</th><th class="text-right">Rate</th><th class="text-right">IGST</th><th class="text-right">CGST</th><th class="text-right">SGST</th><th class="text-right">Total</th>
          </tr>
        </thead>
        <tbody>${renderTableRows(data.cdnr)}</tbody>
      </table>
    `;
    printReport('GSTR-1', html);
  };

  const TableBlock = ({ title, arr }) => (
    <div style={{ marginBottom: 32 }}>
      <h3 style={{ fontSize: 16, fontWeight: 600, color: '#111844', marginBottom: 12 }}>{title} <span style={{ fontSize: 12, fontWeight: 400, color: '#6B7280', marginLeft: 8 }}>({arr.length} records)</span></h3>
      <div style={{ background: 'var(--card-bg)', border: '1px solid var(--card-border)', borderRadius: 8, overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
          <thead>
            <tr style={{ background: '#F9FAFB', borderBottom: '1px solid var(--card-border)' }}>
              <th style={{ padding: '10px 16px', fontSize: 12, fontWeight: 600, color: '#6B7280' }}>GSTIN</th>
              <th style={{ padding: '10px 16px', fontSize: 12, fontWeight: 600, color: '#6B7280' }}>Legal Name</th>
              <th style={{ padding: '10px 16px', fontSize: 12, fontWeight: 600, color: '#6B7280' }}>Invoice/Note</th>
              <th style={{ padding: '10px 16px', fontSize: 12, fontWeight: 600, color: '#6B7280' }}>Date</th>
              <th style={{ padding: '10px 16px', fontSize: 12, fontWeight: 600, color: '#6B7280', textAlign: 'right' }}>Taxable</th>
              <th style={{ padding: '10px 16px', fontSize: 12, fontWeight: 600, color: '#6B7280', textAlign: 'right' }}>Rate</th>
              <th style={{ padding: '10px 16px', fontSize: 12, fontWeight: 600, color: '#6B7280', textAlign: 'right' }}>IGST</th>
              <th style={{ padding: '10px 16px', fontSize: 12, fontWeight: 600, color: '#6B7280', textAlign: 'right' }}>CGST</th>
              <th style={{ padding: '10px 16px', fontSize: 12, fontWeight: 600, color: '#6B7280', textAlign: 'right' }}>SGST</th>
              <th style={{ padding: '10px 16px', fontSize: 12, fontWeight: 600, color: '#111844', textAlign: 'right' }}>Total</th>
            </tr>
          </thead>
          <tbody>
            {arr.length === 0 ? (
              <tr><td colSpan={10} style={{ padding: 24, textAlign: 'center', color: '#9CA3AF' }}>No data for this section.</td></tr>
            ) : arr.map(i => (
              <tr key={i.id} style={{ borderBottom: '1px solid #F3F4F6' }}>
                <td style={{ padding: '10px 16px', fontSize: 12, color: '#4B5563', fontFamily: 'monospace' }}>{i.gstin || '-'}</td>
                <td style={{ padding: '10px 16px', fontSize: 13, color: '#111844', fontWeight: 500 }}>{i.legal_name}</td>
                <td style={{ padding: '10px 16px', fontSize: 13, color: '#1D4ED8', fontFamily: 'monospace' }}>{i.invoice_number}</td>
                <td style={{ padding: '10px 16px', fontSize: 12, color: '#6B7280' }}>{formatDate(i.date)}</td>
                <td style={{ padding: '10px 16px', fontSize: 13, fontFamily: 'monospace', color: '#4B5563', textAlign: 'right' }}>{formatCurrency(i.taxable)}</td>
                <td style={{ padding: '10px 16px', fontSize: 12, color: '#6B7280', textAlign: 'right' }}>{i.tax_rate}%</td>
                <td style={{ padding: '10px 16px', fontSize: 13, fontFamily: 'monospace', color: '#6B7280', textAlign: 'right' }}>{i.igst > 0 ? formatCurrency(i.igst) : '-'}</td>
                <td style={{ padding: '10px 16px', fontSize: 13, fontFamily: 'monospace', color: '#6B7280', textAlign: 'right' }}>{i.cgst > 0 ? formatCurrency(i.cgst) : '-'}</td>
                <td style={{ padding: '10px 16px', fontSize: 13, fontFamily: 'monospace', color: '#6B7280', textAlign: 'right' }}>{i.sgst > 0 ? formatCurrency(i.sgst) : '-'}</td>
                <td style={{ padding: '10px 16px', fontSize: 13, fontFamily: 'monospace', color: '#111844', textAlign: 'right', fontWeight: 600 }}>{formatCurrency(i.total)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', background: '#F9FAFB' }}>
      <ReportHeader title="GSTR-1 (Outward)" period={period} onPeriodChange={setPeriod} onExport={handleExport} onPrint={handlePrint} />

      <div style={{ flex: 1, overflow: 'auto', padding: 24 }}>
        
        {/* Summary Cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 20, marginBottom: 32 }}>
          <div style={{ background: 'var(--card-bg)', border: '1px solid var(--card-border)', padding: '16px 20px', borderRadius: 8 }}>
            <div style={{ fontSize: 13, color: '#6B7280', marginBottom: 4 }}>Total B2B Tax</div>
            <div style={{ fontSize: 24, fontWeight: 600, color: '#111844', fontFamily: 'monospace' }}>{formatCurrency(data.summary.total_b2b)}</div>
          </div>
          <div style={{ background: 'var(--card-bg)', border: '1px solid var(--card-border)', padding: '16px 20px', borderRadius: 8 }}>
            <div style={{ fontSize: 13, color: '#6B7280', marginBottom: 4 }}>Total B2C Tax</div>
            <div style={{ fontSize: 24, fontWeight: 600, color: '#111844', fontFamily: 'monospace' }}>{formatCurrency(data.summary.total_b2c)}</div>
          </div>
          <div style={{ background: 'var(--card-bg)', border: '1px solid var(--card-border)', padding: '16px 20px', borderRadius: 8 }}>
            <div style={{ fontSize: 13, color: '#6B7280', marginBottom: 4 }}>CDNR (Returns) Tax</div>
            <div style={{ fontSize: 24, fontWeight: 600, color: '#DC2626', fontFamily: 'monospace' }}>{formatCurrency(data.summary.total_cdnr)}</div>
          </div>
          <div style={{ background: 'var(--card-bg)', border: '1px solid #16A34A', padding: '16px 20px', borderRadius: 8, boxShadow: '0 4px 6px rgba(22,163,74,0.1)' }}>
            <div style={{ fontSize: 13, color: '#15803D', fontWeight: 500, marginBottom: 4 }}>Net Tax Liability</div>
            <div style={{ fontSize: 28, fontWeight: 700, color: '#16A34A', fontFamily: 'monospace' }}>{formatCurrency(data.summary.net_tax)}</div>
          </div>
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', padding: 40, color: '#6B7280' }}>Loading GSTR-1 data...</div>
        ) : (
          <>
            <TableBlock title="B2B Invoices (4A, 4B, 4C, 6B, 6C)" arr={data.b2b} />
            <TableBlock title="B2C Large Invoices (5A, 5B)" arr={data.b2cl} />
            <TableBlock title="B2C Small Invoices (7)" arr={data.b2cs} />
            <TableBlock title="Credit/Debit Notes Registered (9B)" arr={data.cdnr} />
          </>
        )}

      </div>
    </div>
  );
}
