'use client';

import { useState, useEffect } from 'react';
import { api } from '@/lib/api-client';
import { formatCurrency, formatDate } from '@/lib/format';
import { exportToExcel, printReport } from '@/lib/export-print';
import ReportHeader from '@/components/reports/ReportHeader';
import { todayStr } from '@/components/invoice/utils';

export default function ProfitLossPage() {
  const [period, setPeriod] = useState({ from_date: todayStr(), to_date: todayStr() });
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => { fetchData(); }, [period]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await api.getProfitLoss(period);
      setData(res);
    } catch (err) { console.error(err); } finally { setLoading(false); }
  };

  const handleExport = () => {
    if (!data) return;
    const cols = [
      { header: 'Particulars', key: 'particulars' },
      { header: 'Amount', key: 'amount' }
    ];
    const exportData = [
      { particulars: 'TRADING ACCOUNT', amount: '' },
      { particulars: 'Opening Stock', amount: data.trading.opening_stock },
      { particulars: 'Purchases', amount: data.trading.purchases },
      { particulars: 'Direct Expenses', amount: data.trading.direct_expenses },
      { particulars: 'Sales', amount: data.trading.sales },
      { particulars: 'Closing Stock', amount: data.trading.closing_stock },
      { particulars: 'Gross Profit', amount: data.trading.gross_profit },
      { particulars: '', amount: '' },
      { particulars: 'PROFIT & LOSS ACCOUNT', amount: '' },
      { particulars: 'Indirect Incomes', amount: data.pl.indirect_incomes },
      { particulars: 'Indirect Expenses', amount: data.pl.indirect_expenses },
      { particulars: 'Net Profit', amount: data.pl.net_profit }
    ];
    exportToExcel(exportData, cols, `ProfitLoss_${period.from_date}_${period.to_date}`);
  };

  const handlePrint = () => {
    if (!data) return;
    const html = `
      <h2 class="text-center">Profit & Loss Statement</h2>
      <p class="text-center">From ${formatDate(period.from_date)} To ${formatDate(period.to_date)}</p>
      
      <h3>Trading Account</h3>
      <table>
        <thead>
          <tr>
            <th>Particulars (Dr)</th><th class="text-right">Amount</th>
            <th>Particulars (Cr)</th><th class="text-right">Amount</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Opening Stock</td><td class="text-right">${formatCurrency(data.trading.opening_stock)}</td>
            <td>Sales Accounts</td><td class="text-right">${formatCurrency(data.trading.sales)}</td>
          </tr>
          <tr>
            <td>Purchase Accounts</td><td class="text-right">${formatCurrency(data.trading.purchases)}</td>
            <td>Closing Stock</td><td class="text-right">${formatCurrency(data.trading.closing_stock)}</td>
          </tr>
          <tr>
            <td>Direct Expenses</td><td class="text-right">${formatCurrency(data.trading.direct_expenses)}</td>
            <td></td><td></td>
          </tr>
          <tr style="font-weight:bold; background:#f9fafb;">
            <td>Gross Profit c/o</td><td class="text-right">${formatCurrency(data.trading.gross_profit)}</td>
            <td></td><td></td>
          </tr>
        </tbody>
      </table>

      <h3>Profit & Loss Account</h3>
      <table>
        <thead>
          <tr>
            <th>Particulars (Dr)</th><th class="text-right">Amount</th>
            <th>Particulars (Cr)</th><th class="text-right">Amount</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Indirect Expenses</td><td class="text-right">${formatCurrency(data.pl.indirect_expenses)}</td>
            <td>Gross Profit b/f</td><td class="text-right">${formatCurrency(data.pl.gross_profit_bd)}</td>
          </tr>
          <tr>
            <td></td><td></td>
            <td>Indirect Incomes</td><td class="text-right">${formatCurrency(data.pl.indirect_incomes)}</td>
          </tr>
          <tr style="font-weight:bold; background:#f9fafb; color:#16A34A;">
            <td>Net Profit</td><td class="text-right">${formatCurrency(data.pl.net_profit)}</td>
            <td></td><td></td>
          </tr>
        </tbody>
      </table>
    `;
    printReport('Profit and Loss Statement', html);
  };

  if (!data && !loading) return null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', background: '#F9FAFB' }}>
      <ReportHeader title="Profit & Loss" period={period} onPeriodChange={setPeriod} onExport={handleExport} onPrint={handlePrint} />

      <div style={{ flex: 1, overflow: 'auto', padding: '40px 24px', display: 'flex', justifyContent: 'center' }}>
        {loading ? (
          <div style={{ textAlign: 'center', padding: 48, color: '#9CA3AF' }}>Loading statement...</div>
        ) : (
          <div style={{ background: 'var(--card-bg)', border: '1px solid var(--card-border)', borderRadius: 12, overflow: 'hidden', width: '100%', maxWidth: 1000, boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.05)' }}>
            
            <div style={{ padding: '24px 32px', borderBottom: '1px solid var(--card-border)', textAlign: 'center' }}>
              <h2 style={{ fontSize: 20, fontWeight: 700, color: '#111844', margin: 0 }}>Profit & Loss Account</h2>
              <p style={{ fontSize: 14, color: '#6B7280', margin: '4px 0 0 0' }}>For the period {formatDate(period.from_date)} to {formatDate(period.to_date)}</p>
            </div>

            {/* Trading Account */}
            <div style={{ display: 'flex', borderBottom: '1px solid var(--card-border)' }}>
              {/* Left Side (Expenses) */}
              <div style={{ flex: 1, borderRight: '1px solid var(--card-border)' }}>
                <div style={{ padding: '12px 24px', background: '#F9FAFB', borderBottom: '1px solid var(--card-border)', fontWeight: 600, fontSize: 13, color: '#4B5563', display: 'flex', justifyContent: 'space-between' }}>
                  <span>Particulars</span><span>Amount</span>
                </div>
                <div style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14 }}>
                    <span style={{ color: '#111844' }}>Opening Stock</span>
                    <span style={{ fontFamily: 'monospace', color: '#4B5563' }}>{formatCurrency(data.trading.opening_stock)}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14 }}>
                    <span style={{ color: '#111844' }}>Purchase Accounts</span>
                    <span style={{ fontFamily: 'monospace', color: '#4B5563' }}>{formatCurrency(data.trading.purchases)}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14 }}>
                    <span style={{ color: '#111844' }}>Direct Expenses</span>
                    <span style={{ fontFamily: 'monospace', color: '#4B5563' }}>{formatCurrency(data.trading.direct_expenses)}</span>
                  </div>
                  <div style={{ marginTop: 'auto', paddingTop: 16, borderTop: '1px dashed #E8EAED', display: 'flex', justifyContent: 'space-between', fontSize: 15, fontWeight: 600 }}>
                    <span style={{ color: '#111844' }}>Gross Profit c/o</span>
                    <span style={{ fontFamily: 'monospace', color: '#111844' }}>{formatCurrency(data.trading.gross_profit)}</span>
                  </div>
                </div>
              </div>
              
              {/* Right Side (Incomes) */}
              <div style={{ flex: 1 }}>
                <div style={{ padding: '12px 24px', background: '#F9FAFB', borderBottom: '1px solid var(--card-border)', fontWeight: 600, fontSize: 13, color: '#4B5563', display: 'flex', justifyContent: 'space-between' }}>
                  <span>Particulars</span><span>Amount</span>
                </div>
                <div style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 16, height: '100%' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14 }}>
                    <span style={{ color: '#111844' }}>Sales Accounts</span>
                    <span style={{ fontFamily: 'monospace', color: '#4B5563' }}>{formatCurrency(data.trading.sales)}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14 }}>
                    <span style={{ color: '#111844' }}>Closing Stock</span>
                    <span style={{ fontFamily: 'monospace', color: '#4B5563' }}>{formatCurrency(data.trading.closing_stock)}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* P&L Account */}
            <div style={{ display: 'flex' }}>
              {/* Left Side (Expenses) */}
              <div style={{ flex: 1, borderRight: '1px solid var(--card-border)' }}>
                <div style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14 }}>
                    <span style={{ color: '#111844' }}>Indirect Expenses</span>
                    <span style={{ fontFamily: 'monospace', color: '#4B5563' }}>{formatCurrency(data.pl.indirect_expenses)}</span>
                  </div>
                  
                  <div style={{ marginTop: 'auto', paddingTop: 24, display: 'flex', justifyContent: 'space-between', fontSize: 18, fontWeight: 700, color: '#16A34A' }}>
                    <span>Net Profit</span>
                    <span style={{ fontFamily: 'monospace' }}>{formatCurrency(data.pl.net_profit)}</span>
                  </div>
                </div>
              </div>
              
              {/* Right Side (Incomes) */}
              <div style={{ flex: 1 }}>
                <div style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 15, fontWeight: 600 }}>
                    <span style={{ color: '#111844' }}>Gross Profit b/f</span>
                    <span style={{ fontFamily: 'monospace', color: '#111844' }}>{formatCurrency(data.pl.gross_profit_bd)}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14 }}>
                    <span style={{ color: '#111844' }}>Indirect Incomes</span>
                    <span style={{ fontFamily: 'monospace', color: '#4B5563' }}>{formatCurrency(data.pl.indirect_incomes)}</span>
                  </div>
                </div>
              </div>
            </div>

          </div>
        )}
      </div>
    </div>
  );
}
