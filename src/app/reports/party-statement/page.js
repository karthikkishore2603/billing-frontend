'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { api } from '@/lib/api-client';
import { formatCurrency, formatDate } from '@/lib/format';
import { exportToExcel, printReport } from '@/lib/export-print';
import ReportHeader from '@/components/reports/ReportHeader';
import { todayStr } from '@/components/invoice/utils';

function PartyStatementContent() {
  const searchParams = useSearchParams();
  const initPartyId = searchParams.get('party_id');

  const [period, setPeriod] = useState({ from_date: todayStr(), to_date: todayStr() });
  const [partyId, setPartyId] = useState(initPartyId || '');
  const [data, setData] = useState({ entries: [], parties: [], summary: { opening_balance: 0, opening_type: 'DR', total_debit: 0, total_credit: 0, closing_balance: 0, closing_type: 'DR' } });
  const [loading, setLoading] = useState(true);

  useEffect(() => { 
    if (partyId) fetchData(); 
    else {
      // Just fetch parties initially
      api.getPartyStatement({ from_date: period.from_date, to_date: period.to_date }).then(res => {
        setData(prev => ({ ...prev, parties: res.parties }));
        setLoading(false);
      });
    }
  }, [period, partyId]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await api.getPartyStatement({ ...period, party_id: partyId });
      setData(res);
    } catch (err) { console.error(err); } finally { setLoading(false); }
  };

  const handleExport = () => {
    const cols = [
      { header: 'Date', key: 'date_str' },
      { header: 'Particulars', key: 'particulars' },
      { header: 'Reference', key: 'reference_number' },
      { header: 'Debit', key: 'debit' },
      { header: 'Credit', key: 'credit' },
      { header: 'Balance', key: 'balance' },
      { header: 'Dr/Cr', key: 'balance_type' }
    ];
    const exportData = data.entries.map(e => ({ ...e, date_str: formatDate(e.date) }));
    exportToExcel(exportData, cols, `PartyStatement_${period.from_date}_${period.to_date}`);
  };

  const handlePrint = () => {
    const partyName = data.parties.find(p => p.id.toString() === partyId.toString())?.name || 'Party';
    const html = `
      <h2 class="text-center">Statement of Account: ${partyName}</h2>
      <p class="text-center">From ${formatDate(period.from_date)} To ${formatDate(period.to_date)}</p>
      <table>
        <thead>
          <tr>
            <th>Date</th>
            <th>Particulars</th>
            <th>Reference</th>
            <th class="text-right">Debit</th>
            <th class="text-right">Credit</th>
            <th class="text-right">Balance</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td colspan="3" class="text-right"><b>Opening Balance</b></td>
            <td></td><td></td>
            <td class="text-right"><b>${formatCurrency(data.summary.opening_balance)} ${data.summary.opening_type}</b></td>
          </tr>
          ${data.entries.map(e => `
            <tr>
              <td>${formatDate(e.date)}</td>
              <td>${e.particulars}</td>
              <td class="font-mono">${e.reference_number}</td>
              <td class="text-right">${e.debit > 0 ? formatCurrency(e.debit) : ''}</td>
              <td class="text-right">${e.credit > 0 ? formatCurrency(e.credit) : ''}</td>
              <td class="text-right font-mono">${formatCurrency(e.balance)} ${e.balance_type}</td>
            </tr>
          `).join('')}
        </tbody>
        <tfoot>
          <tr>
            <th colspan="3" class="text-right">Total</th>
            <th class="text-right">${formatCurrency(data.summary.total_debit)}</th>
            <th class="text-right">${formatCurrency(data.summary.total_credit)}</th>
            <th class="text-right">${formatCurrency(data.summary.closing_balance)} ${data.summary.closing_type}</th>
          </tr>
        </tfoot>
      </table>
    `;
    printReport('Party Statement', html);
  };

  const partySelector = (
    <select 
      value={partyId} 
      onChange={e => setPartyId(e.target.value)}
      style={{ padding: '6px 12px', border: '1px solid var(--card-border)', borderRadius: 6, fontSize: 13, color: '#111844', height: 34, minWidth: 200 }}
    >
      <option value="">-- Select Party --</option>
      {data.parties.map(p => (
        <option key={p.id} value={p.id}>{p.name}</option>
      ))}
    </select>
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', background: '#F9FAFB' }}>
      <ReportHeader title="Party Statement" period={period} onPeriodChange={setPeriod} onExport={handleExport} onPrint={handlePrint} extraFilters={partySelector} />

      <div style={{ flex: 1, overflow: 'auto', padding: 24 }}>
        <div style={{ background: 'var(--card-bg)', border: '1px solid var(--card-border)', borderRadius: 8, boxShadow: '0 1px 3px rgba(0,0,0,0.06)', overflow: 'hidden' }}>
          
          {partyId && !loading && (
            <div style={{ padding: '12px 16px', background: '#F3F4F6', borderBottom: '1px solid var(--card-border)', display: 'flex', justifyContent: 'space-between', fontSize: 13, fontWeight: 500, color: '#4B5563' }}>
              <span>Opening Balance as on {formatDate(period.from_date)}</span>
              <span>{formatCurrency(data.summary.opening_balance)} {data.summary.opening_type}</span>
            </div>
          )}

          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr style={{ background: '#F9FAFB', borderBottom: '1px solid var(--card-border)' }}>
                <th style={{ padding: '12px 16px', fontSize: 12, fontWeight: 600, color: '#6B7280' }}>Date</th>
                <th style={{ padding: '12px 16px', fontSize: 12, fontWeight: 600, color: '#6B7280' }}>Particulars</th>
                <th style={{ padding: '12px 16px', fontSize: 12, fontWeight: 600, color: '#6B7280' }}>Reference</th>
                <th style={{ padding: '12px 16px', fontSize: 12, fontWeight: 600, color: '#6B7280', textAlign: 'right' }}>Debit (Dr)</th>
                <th style={{ padding: '12px 16px', fontSize: 12, fontWeight: 600, color: '#6B7280', textAlign: 'right' }}>Credit (Cr)</th>
                <th style={{ padding: '12px 16px', fontSize: 12, fontWeight: 600, color: '#6B7280', textAlign: 'right' }}>Balance</th>
              </tr>
            </thead>
            <tbody>
              {!partyId ? (
                <tr><td colSpan={6} style={{ padding: 48, textAlign: 'center', color: '#9CA3AF' }}>Please select a party from the top right to view their statement.</td></tr>
              ) : loading ? (
                <tr><td colSpan={6} style={{ padding: 48, textAlign: 'center', color: '#9CA3AF' }}>Loading...</td></tr>
              ) : data.entries.length === 0 ? (
                <tr><td colSpan={6} style={{ padding: 48, textAlign: 'center', color: '#9CA3AF' }}>No transactions for this party in the selected period.</td></tr>
              ) : (
                data.entries.map(e => (
                  <tr key={e.id} style={{ borderBottom: '1px solid #F3F4F6', transition: 'background 0.2s' }} onMouseEnter={ev => ev.currentTarget.style.background = '#F9FAFB'} onMouseLeave={ev => ev.currentTarget.style.background = 'transparent'}>
                    <td style={{ padding: '12px 16px', fontSize: 12, color: '#6B7280' }}>{formatDate(e.date)}</td>
                    <td style={{ padding: '12px 16px', fontSize: 13, color: '#111844', fontWeight: 500 }}>{e.particulars}</td>
                    <td style={{ padding: '12px 16px', fontSize: 13, color: '#1D4ED8', fontFamily: 'monospace' }}>{e.reference_number}</td>
                    <td style={{ padding: '12px 16px', fontSize: 13, fontFamily: 'monospace', color: '#4B5563', textAlign: 'right' }}>
                      {e.debit > 0 ? formatCurrency(e.debit) : ''}
                    </td>
                    <td style={{ padding: '12px 16px', fontSize: 13, fontFamily: 'monospace', color: '#4B5563', textAlign: 'right' }}>
                      {e.credit > 0 ? formatCurrency(e.credit) : ''}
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
      
      {partyId && !loading && (
        <div style={{ padding: '16px 24px', background: '#111844', color: '#fff', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ fontSize: 14, fontWeight: 500 }}>Total Period Transactions</div>
          <div style={{ display: 'flex', gap: 48, fontSize: 15, fontFamily: 'monospace', fontWeight: 600 }}>
            <div style={{ display: 'flex', gap: 8 }}><span style={{ color: '#9CA3AF' }}>DR</span> <span>{formatCurrency(data.summary.total_debit)}</span></div>
            <div style={{ display: 'flex', gap: 8 }}><span style={{ color: '#9CA3AF' }}>CR</span> <span>{formatCurrency(data.summary.total_credit)}</span></div>
            <div style={{ display: 'flex', gap: 8, paddingLeft: 24, borderLeft: '1px solid rgba(255,255,255,0.2)' }}><span style={{ color: '#9CA3AF' }}>CLOSING</span> <span>{formatCurrency(data.summary.closing_balance)} {data.summary.closing_type}</span></div>
          </div>
        </div>
      )}

    </div>
  );
}

export default function PartyStatementPage() {
  return (
    <Suspense fallback={<div style={{ padding: 24 }}>Loading...</div>}>
      <PartyStatementContent />
    </Suspense>
  );
}
