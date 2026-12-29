'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { MessageCircle, DollarSign, Download, Printer } from 'lucide-react';
import { api } from '@/lib/api-client';
import { formatCurrency, formatDate } from '@/lib/format';
import { exportToExcel, printReport } from '@/lib/export-print';
import ReportHeader from '@/components/reports/ReportHeader';

export default function OutstandingPage() {
  const router = useRouter();
  const [tab, setTab] = useState('RECEIVABLE');
  const [data, setData] = useState({ invoices: [], summary: { total_outstanding: 0, total_overdue: 0, due_this_month: 0 } });
  const [loading, setLoading] = useState(true);
  const [groupByParty, setGroupByParty] = useState(false);

  useEffect(() => { fetchData(); }, [tab]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await api.getOutstanding({ type: tab });
      setData(res);
    } catch (err) { console.error(err); } finally { setLoading(false); }
  };

  const groupedData = groupByParty 
    ? data.invoices.reduce((acc, inv) => {
        const key = inv.party_name;
        if (!acc[key]) acc[key] = { party: key, phone: inv.party_phone, balance: 0, invoices: [] };
        acc[key].balance += inv.balance;
        acc[key].invoices.push(inv);
        return acc;
      }, {})
    : null;

  const handleExport = () => {
    const cols = [
      { header: 'Party', key: 'party_name' },
      { header: 'Organisation', key: 'org_name' },
      { header: 'Invoice No', key: 'invoice_number' },
      { header: 'Date', key: 'date_str' },
      { header: 'Due Date', key: 'due_date_str' },
      { header: 'Amount', key: 'amount' },
      { header: '0-30', key: 'bucket_0_30' },
      { header: '31-60', key: 'bucket_31_60' },
      { header: '61-90', key: 'bucket_61_90' },
      { header: '90+', key: 'bucket_90_plus' },
      { header: 'Balance', key: 'balance' }
    ];
    const exportData = data.invoices.map(i => ({ ...i, date_str: formatDate(i.date), due_date_str: formatDate(i.due_date) }));
    exportToExcel(exportData, cols, `Outstanding_${tab}`);
  };

  const handlePrint = () => {
    const title = tab === 'RECEIVABLE' ? 'Receivables Statement' : 'Payables Statement';
    const html = `
      <h2 class="text-center">${title}</h2>
      <table>
        <thead>
          <tr>
            <th>Party</th>
            <th>Invoice No</th>
            <th>Date</th>
            <th>Due Date</th>
            <th class="text-right">Balance</th>
            <th class="text-right">0-30</th>
            <th class="text-right">31-60</th>
            <th class="text-right">61-90</th>
            <th class="text-right">90+</th>
          </tr>
        </thead>
        <tbody>
          ${data.invoices.map(i => `
            <tr>
              <td>${i.party_name}</td>
              <td class="font-mono">${i.invoice_number}</td>
              <td>${formatDate(i.date)}</td>
              <td class="${i.days_overdue > 0 ? 'text-red' : ''}">${formatDate(i.due_date)}</td>
              <td class="text-right font-mono">${formatCurrency(i.balance)}</td>
              <td class="text-right">${i.bucket_0_30 > 0 ? formatCurrency(i.bucket_0_30) : '-'}</td>
              <td class="text-right" style="color:#D97706">${i.bucket_31_60 > 0 ? formatCurrency(i.bucket_31_60) : '-'}</td>
              <td class="text-right" style="color:#EA580C">${i.bucket_61_90 > 0 ? formatCurrency(i.bucket_61_90) : '-'}</td>
              <td class="text-right text-red">${i.bucket_90_plus > 0 ? formatCurrency(i.bucket_90_plus) : '-'}</td>
            </tr>
          `).join('')}
        </tbody>
        <tfoot>
          <tr>
            <th colspan="4" class="text-right">Total Outstanding</th>
            <th class="text-right">${formatCurrency(data.summary.total_outstanding)}</th>
            <th colspan="4"></th>
          </tr>
        </tfoot>
      </table>
    `;
    printReport(title, html);
  };

  const sendWhatsApp = (inv) => {
    if (!inv.party_phone) { alert('No phone number for this party'); return; }
    const type = tab === 'RECEIVABLE' ? 'payment' : 'receipt';
    const msg = `Dear ${inv.party_name},\n\nThis is a gentle reminder that your invoice ${inv.invoice_number} dated ${formatDate(inv.date)} for ${formatCurrency(inv.balance)} is ${inv.days_overdue > 0 ? `overdue by ${inv.days_overdue} days.` : 'due.'}\n\nPlease ignore if already paid.`;
    window.alert('Demo only. No message was sent.');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', background: '#F9FAFB' }}>
      
      {/* Custom Header for Outstanding (doesn't use PeriodSelector) */}
      <div style={{ padding: '20px 24px', background: 'var(--card-bg)', borderBottom: '1px solid var(--card-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: 20, fontWeight: 600, color: '#111844', margin: '0 0 12px 0' }}>Outstanding Report</h1>
          <div style={{ display: 'flex', gap: 8, background: '#F3F4F6', padding: 4, borderRadius: 8, width: 'fit-content' }}>
            <button 
              onClick={() => setTab('RECEIVABLE')}
              style={{ padding: '6px 16px', borderRadius: 6, border: 'none', background: tab === 'RECEIVABLE' ? '#fff' : 'transparent', color: tab === 'RECEIVABLE' ? '#111844' : '#6B7280', fontWeight: tab === 'RECEIVABLE' ? 600 : 500, fontSize: 13, boxShadow: tab === 'RECEIVABLE' ? '0 1px 2px rgba(0,0,0,0.05)' : 'none', cursor: 'pointer' }}
            >
              Receivables (You will get)
            </button>
            <button 
              onClick={() => setTab('PAYABLE')}
              style={{ padding: '6px 16px', borderRadius: 6, border: 'none', background: tab === 'PAYABLE' ? '#fff' : 'transparent', color: tab === 'PAYABLE' ? '#111844' : '#6B7280', fontWeight: tab === 'PAYABLE' ? 600 : 500, fontSize: 13, boxShadow: tab === 'PAYABLE' ? '0 1px 2px rgba(0,0,0,0.05)' : 'none', cursor: 'pointer' }}
            >
              Payables (You will pay)
            </button>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ display: 'flex', background: '#F3F4F6', padding: 4, borderRadius: 6, marginRight: 16 }}>
            <button onClick={() => setGroupByParty(false)} style={{ padding: '4px 12px', border: 'none', background: !groupByParty ? '#fff' : 'transparent', borderRadius: 4, fontSize: 12, fontWeight: 500, cursor: 'pointer', boxShadow: !groupByParty ? '0 1px 2px rgba(0,0,0,0.05)' : 'none' }}>Invoice Wise</button>
            <button onClick={() => setGroupByParty(true)} style={{ padding: '4px 12px', border: 'none', background: groupByParty ? '#fff' : 'transparent', borderRadius: 4, fontSize: 12, fontWeight: 500, cursor: 'pointer', boxShadow: groupByParty ? '0 1px 2px rgba(0,0,0,0.05)' : 'none' }}>Party Wise</button>
          </div>
          <button onClick={handlePrint} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 12px', background: 'var(--card-bg)', border: '1px solid var(--card-border)', borderRadius: 6, cursor: 'pointer', color: '#111844', fontSize: 13, fontWeight: 500 }}><Printer size={16} /> Print</button>
          <button onClick={handleExport} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 12px', background: '#16A34A', border: '1px solid #15803D', borderRadius: 6, cursor: 'pointer', color: '#fff', fontSize: 13, fontWeight: 500 }}><Download size={16} /> Export</button>
        </div>
      </div>

      <div style={{ flex: 1, overflow: 'auto', padding: 24 }}>
        
        {/* Summary Cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 20, marginBottom: 24 }}>
          <div style={{ background: 'var(--card-bg)', border: '1px solid var(--card-border)', padding: 20, borderRadius: 8, borderLeft: `4px solid ${tab === 'RECEIVABLE' ? '#3B82F6' : '#F59E0B'}` }}>
            <div style={{ fontSize: 13, color: '#6B7280', marginBottom: 4 }}>Total {tab === 'RECEIVABLE' ? 'Receivable' : 'Payable'}</div>
            <div style={{ fontSize: 24, fontWeight: 600, color: '#111844', fontFamily: 'monospace' }}>{formatCurrency(data.summary.total_outstanding)}</div>
          </div>
          <div style={{ background: 'var(--card-bg)', border: '1px solid var(--card-border)', padding: 20, borderRadius: 8, borderLeft: '4px solid #DC2626' }}>
            <div style={{ fontSize: 13, color: '#6B7280', marginBottom: 4 }}>Overdue Balance</div>
            <div style={{ fontSize: 24, fontWeight: 600, color: '#DC2626', fontFamily: 'monospace' }}>{formatCurrency(data.summary.total_overdue)}</div>
          </div>
          <div style={{ background: 'var(--card-bg)', border: '1px solid var(--card-border)', padding: 20, borderRadius: 8, borderLeft: '4px solid #10B981' }}>
            <div style={{ fontSize: 13, color: '#6B7280', marginBottom: 4 }}>Due This Month</div>
            <div style={{ fontSize: 24, fontWeight: 600, color: '#111844', fontFamily: 'monospace' }}>{formatCurrency(data.summary.due_this_month)}</div>
          </div>
        </div>

        {/* Table */}
        <div style={{ background: 'var(--card-bg)', border: '1px solid var(--card-border)', borderRadius: 8, overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr style={{ background: '#F9FAFB', borderBottom: '1px solid var(--card-border)' }}>
                <th style={{ padding: '12px 16px', fontSize: 12, fontWeight: 600, color: '#6B7280' }}>Party</th>
                {!groupByParty && <th style={{ padding: '12px 16px', fontSize: 12, fontWeight: 600, color: '#6B7280' }}>Invoice</th>}
                {!groupByParty && <th style={{ padding: '12px 16px', fontSize: 12, fontWeight: 600, color: '#6B7280' }}>Date</th>}
                {!groupByParty && <th style={{ padding: '12px 16px', fontSize: 12, fontWeight: 600, color: '#6B7280' }}>Due Date</th>}
                <th style={{ padding: '12px 16px', fontSize: 12, fontWeight: 600, color: '#6B7280', textAlign: 'right' }}>Amount</th>
                <th style={{ padding: '12px 16px', fontSize: 12, fontWeight: 600, color: '#6B7280', textAlign: 'right' }}>0-30</th>
                <th style={{ padding: '12px 16px', fontSize: 12, fontWeight: 600, color: '#6B7280', textAlign: 'right' }}>31-60</th>
                <th style={{ padding: '12px 16px', fontSize: 12, fontWeight: 600, color: '#6B7280', textAlign: 'right' }}>61-90</th>
                <th style={{ padding: '12px 16px', fontSize: 12, fontWeight: 600, color: '#6B7280', textAlign: 'right' }}>90+</th>
                <th style={{ padding: '12px 16px', fontSize: 12, fontWeight: 600, color: '#6B7280', textAlign: 'right' }}>Balance</th>
                {!groupByParty && <th style={{ padding: '12px 16px', fontSize: 12, fontWeight: 600, color: '#6B7280', textAlign: 'right' }}>Action</th>}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={11} style={{ padding: 32, textAlign: 'center', color: '#9CA3AF' }}>Loading...</td></tr>
              ) : data.invoices.length === 0 ? (
                <tr><td colSpan={11} style={{ padding: 32, textAlign: 'center', color: '#9CA3AF' }}>No outstanding {tab.toLowerCase()}s.</td></tr>
              ) : groupByParty ? (
                Object.values(groupedData).map(group => (
                  <tr key={group.party} style={{ borderBottom: '1px solid #F3F4F6' }}>
                    <td style={{ padding: '12px 16px', fontSize: 13, fontWeight: 600, color: '#111844' }}>{group.party} <br/><span style={{ fontSize: 11, color: '#6B7280', fontWeight: 400 }}>{group.invoices.length} invoices</span></td>
                    <td style={{ padding: '12px 16px', textAlign: 'right' }}>-</td>
                    <td style={{ padding: '12px 16px', textAlign: 'right' }}>-</td>
                    <td style={{ padding: '12px 16px', textAlign: 'right' }}>-</td>
                    <td style={{ padding: '12px 16px', textAlign: 'right' }}>-</td>
                    <td style={{ padding: '12px 16px', textAlign: 'right' }}>-</td>
                    <td style={{ padding: '12px 16px', textAlign: 'right', fontSize: 14, fontWeight: 600, fontFamily: 'monospace', color: '#111844' }}>{formatCurrency(group.balance)}</td>
                  </tr>
                ))
              ) : (
                data.invoices.map(i => (
                  <tr key={i.id} style={{ borderBottom: '1px solid #F3F4F6', transition: 'background 0.2s' }} onMouseEnter={ev => ev.currentTarget.style.background = '#F9FAFB'} onMouseLeave={ev => ev.currentTarget.style.background = 'transparent'}>
                    <td style={{ padding: '12px 16px', fontSize: 13, color: '#111844', fontWeight: 500 }}>{i.party_name}</td>
                    <td style={{ padding: '12px 16px', fontSize: 13, color: '#1D4ED8', fontFamily: 'monospace' }} onClick={() => router.push(`/${tab === 'RECEIVABLE' ? 'sales' : 'purchase'}/invoice/${i.id}`)} style={{ cursor: 'pointer', textDecoration: 'underline' }}>{i.invoice_number}</td>
                    <td style={{ padding: '12px 16px', fontSize: 12, color: '#6B7280' }}>{formatDate(i.date)}</td>
                    <td style={{ padding: '12px 16px', fontSize: 12, color: i.days_overdue > 0 ? '#DC2626' : '#6B7280', fontWeight: i.days_overdue > 0 ? 600 : 400 }}>
                      {formatDate(i.due_date)} {i.days_overdue > 0 && <span style={{ fontSize: 10, background: '#FEE2E2', padding: '2px 4px', borderRadius: 4, marginLeft: 4 }}>OVERDUE</span>}
                    </td>
                    <td style={{ padding: '12px 16px', fontSize: 13, fontFamily: 'monospace', color: '#4B5563', textAlign: 'right' }}>{formatCurrency(i.amount)}</td>
                    <td style={{ padding: '12px 16px', fontSize: 13, fontFamily: 'monospace', color: '#4B5563', textAlign: 'right' }}>{i.bucket_0_30 > 0 ? formatCurrency(i.bucket_0_30) : '-'}</td>
                    <td style={{ padding: '12px 16px', fontSize: 13, fontFamily: 'monospace', color: '#D97706', textAlign: 'right' }}>{i.bucket_31_60 > 0 ? formatCurrency(i.bucket_31_60) : '-'}</td>
                    <td style={{ padding: '12px 16px', fontSize: 13, fontFamily: 'monospace', color: '#EA580C', textAlign: 'right' }}>{i.bucket_61_90 > 0 ? formatCurrency(i.bucket_61_90) : '-'}</td>
                    <td style={{ padding: '12px 16px', fontSize: 13, fontFamily: 'monospace', color: '#DC2626', textAlign: 'right', fontWeight: 600 }}>{i.bucket_90_plus > 0 ? formatCurrency(i.bucket_90_plus) : '-'}</td>
                    <td style={{ padding: '12px 16px', fontSize: 13, fontFamily: 'monospace', color: '#111844', textAlign: 'right', fontWeight: 600 }}>{formatCurrency(i.balance)}</td>
                    <td style={{ padding: '12px 16px', textAlign: 'right' }}>
                      <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                        {tab === 'RECEIVABLE' && (
                          <button onClick={() => sendWhatsApp(i)} style={{ padding: 6, background: '#D1FAE5', color: '#059669', border: 'none', borderRadius: 6, cursor: 'pointer' }} title="WhatsApp Reminder"><MessageCircle size={14} /></button>
                        )}
                        <button onClick={() => router.push(`/${tab === 'RECEIVABLE' ? 'sales' : 'purchase'}/receipt/new?invoice_id=${i.id}`)} style={{ padding: 6, background: '#F3F4F6', color: '#4B5563', border: 'none', borderRadius: 6, cursor: 'pointer' }} title="Record Payment"><DollarSign size={14} /></button>
                      </div>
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
