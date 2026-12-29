'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { 
  FileText, ShoppingCart, ArrowDownLeft, ArrowUpRight, 
  RotateCcw, RotateCw, BookOpen, ArrowLeftRight 
} from 'lucide-react';

import { api } from '@/lib/api-client';
import { formatCurrency, formatDate } from '@/lib/format';
import { exportToExcel, printReport } from '@/lib/export-print';
import ReportHeader from '@/components/reports/ReportHeader';
import { todayStr } from '@/components/invoice/utils';

export default function DayBookPage() {
  const router = useRouter();
  const [period, setPeriod] = useState({ from_date: todayStr(), to_date: todayStr() });
  const [data, setData] = useState({ entries: [], total_dr: 0, total_cr: 0, opening_balance: 0, opening_type: 'DR' });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, [period]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await api.getDaybook(period);
      setData(res);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleExport = () => {
    const cols = [
      { header: 'Date', key: 'date_str' },
      { header: 'Voucher Type', key: 'type_label' },
      { header: 'Reference', key: 'reference_number' },
      { header: 'Party/Ledger', key: 'party_ledger' },
      { header: 'Debit', key: 'dr_amount' },
      { header: 'Credit', key: 'cr_amount' },
      { header: 'Narration', key: 'narration' },
    ];
    const exportData = data.entries.map(e => ({
      ...e,
      date_str: formatDate(e.date)
    }));
    exportToExcel(exportData, cols, `DayBook_${period.from_date}_${period.to_date}`);
  };

  const handlePrint = () => {
    const html = `
      <h2 class="text-center">Day Book</h2>
      <p class="text-center">From ${formatDate(period.from_date)} To ${formatDate(period.to_date)}</p>
      <table>
        <thead>
          <tr>
            <th>Date</th>
            <th>Type</th>
            <th>Reference</th>
            <th>Party/Ledger</th>
            <th class="text-right">Debit</th>
            <th class="text-right">Credit</th>
          </tr>
        </thead>
        <tbody>
          ${data.entries.map(e => `
            <tr>
              <td>${formatDate(e.date)}</td>
              <td>${e.type_label}</td>
              <td class="font-mono">${e.reference_number}</td>
              <td>${e.party_ledger}</td>
              <td class="text-right ${e.dr_amount > 0 ? 'text-red' : ''}">${e.dr_amount > 0 ? formatCurrency(e.dr_amount) : ''}</td>
              <td class="text-right ${e.cr_amount > 0 ? 'text-green' : ''}">${e.cr_amount > 0 ? formatCurrency(e.cr_amount) : ''}</td>
            </tr>
          `).join('')}
        </tbody>
        <tfoot>
          <tr>
            <th colspan="4" class="text-right">Total</th>
            <th class="text-right text-red">${formatCurrency(data.total_dr)}</th>
            <th class="text-right text-green">${formatCurrency(data.total_cr)}</th>
          </tr>
        </tfoot>
      </table>
    `;
    printReport('Day Book', html);
  };

  const getTypeIcon = (type) => {
    switch(type) {
      case 'Sales Invoice': return <FileText size={14} color="#3B82F6" />;
      case 'Purchase Invoice': return <ShoppingCart size={14} color="#F59E0B" />;
      case 'Receipt': return <ArrowDownLeft size={14} color="#16A34A" />;
      case 'Payment': return <ArrowUpRight size={14} color="#DC2626" />;
      case 'Credit Note': return <RotateCcw size={14} color="#8B5CF6" />;
      case 'Debit Note': return <RotateCw size={14} color="#F97316" />;
      case 'Contra': return <ArrowLeftRight size={14} color="#111844" />;
      default: return <BookOpen size={14} color="#9CA3AF" />;
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', background: '#F9FAFB' }}>
      <ReportHeader 
        title="Day Book"
        period={period}
        onPeriodChange={setPeriod}
        onExport={handleExport}
        onPrint={handlePrint}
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
                <th style={{ padding: '12px 16px', fontSize: 12, fontWeight: 600, color: '#6B7280' }}>Type</th>
                <th style={{ padding: '12px 16px', fontSize: 12, fontWeight: 600, color: '#6B7280' }}>Reference</th>
                <th style={{ padding: '12px 16px', fontSize: 12, fontWeight: 600, color: '#6B7280' }}>Party / Ledger</th>
                <th style={{ padding: '12px 16px', fontSize: 12, fontWeight: 600, color: '#6B7280' }}>Narration</th>
                <th style={{ padding: '12px 16px', fontSize: 12, fontWeight: 600, color: '#6B7280', textAlign: 'right' }}>Debit</th>
                <th style={{ padding: '12px 16px', fontSize: 12, fontWeight: 600, color: '#6B7280', textAlign: 'right' }}>Credit</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={7} style={{ padding: 32, textAlign: 'center', color: '#9CA3AF' }}>Loading...</td></tr>
              ) : data.entries.length === 0 ? (
                <tr><td colSpan={7} style={{ padding: 32, textAlign: 'center', color: '#9CA3AF' }}>No transactions found in this period.</td></tr>
              ) : (
                data.entries.map(e => (
                  <tr key={e.id} style={{ borderBottom: '1px solid #F3F4F6', transition: 'background 0.2s', cursor: 'pointer' }} onMouseEnter={ev => ev.currentTarget.style.background = '#F9FAFB'} onMouseLeave={ev => ev.currentTarget.style.background = 'transparent'}>
                    <td style={{ padding: '12px 16px', fontSize: 12, color: '#6B7280' }}>{formatDate(e.date)}</td>
                    <td style={{ padding: '12px 16px', fontSize: 13, color: '#111844' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        {getTypeIcon(e.type_label)}
                        {e.type_label}
                      </div>
                    </td>
                    <td style={{ padding: '12px 16px', fontSize: 13, color: '#1D4ED8', fontFamily: 'monospace' }}>{e.reference_number}</td>
                    <td style={{ padding: '12px 16px', fontSize: 13, color: '#111844', fontWeight: 500 }}>{e.party_ledger}</td>
                    <td style={{ padding: '12px 16px', fontSize: 12, color: '#6B7280', maxWidth: 200, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{e.narration}</td>
                    <td style={{ padding: '12px 16px', fontSize: 13, fontFamily: 'monospace', color: '#DC2626', textAlign: 'right' }}>
                      {e.dr_amount > 0 ? formatCurrency(e.dr_amount) : ''}
                    </td>
                    <td style={{ padding: '12px 16px', fontSize: 13, fontFamily: 'monospace', color: '#16A34A', textAlign: 'right' }}>
                      {e.cr_amount > 0 ? formatCurrency(e.cr_amount) : ''}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div style={{ padding: '16px 24px', background: '#111844', color: '#fff', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ fontSize: 14, fontWeight: 500 }}>Total for Period</div>
        <div style={{ display: 'flex', gap: 48, fontSize: 15, fontFamily: 'monospace', fontWeight: 600 }}>
          <div style={{ display: 'flex', gap: 8 }}><span style={{ color: '#9CA3AF' }}>DR</span> <span style={{ color: '#FECACA' }}>{formatCurrency(data.total_dr)}</span></div>
          <div style={{ display: 'flex', gap: 8 }}><span style={{ color: '#9CA3AF' }}>CR</span> <span style={{ color: '#BBF7D0' }}>{formatCurrency(data.total_cr)}</span></div>
        </div>
      </div>
    </div>
  );
}
