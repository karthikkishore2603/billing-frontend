'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api-client';
import { formatCurrency, formatDate } from '@/lib/format';
import { exportToExcel, printReport } from '@/lib/export-print';
import ReportHeader from '@/components/reports/ReportHeader';
import { todayStr } from '@/components/invoice/utils';

export default function StockSummaryPage() {
  const router = useRouter();
  const [period, setPeriod] = useState({ from_date: todayStr(), to_date: todayStr() });
  const [data, setData] = useState({ items: [], summary: { total_items: 0, total_sale_value: 0, total_purchase_value: 0, low_stock_count: 0 } });
  const [loading, setLoading] = useState(true);
  const [groupWise, setGroupWise] = useState(false);

  useEffect(() => { fetchData(); }, [period]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await api.getStockSummary(period);
      setData(res);
    } catch (err) { console.error(err); } finally { setLoading(false); }
  };

  const groupedData = groupWise 
    ? data.items.reduce((acc, item) => {
        const key = item.group;
        if (!acc[key]) acc[key] = { group: key, value: 0, items: [] };
        acc[key].value += item.value;
        acc[key].items.push(item);
        return acc;
      }, {})
    : null;

  const handleExport = () => {
    const cols = [
      { header: 'Item Name', key: 'name' },
      { header: 'Group', key: 'group' },
      { header: 'Unit', key: 'unit' },
      { header: 'Opening', key: 'opening' },
      { header: 'In', key: 'qty_in' },
      { header: 'Out', key: 'qty_out' },
      { header: 'Closing', key: 'closing' },
      { header: 'Rate', key: 'sale_rate' },
      { header: 'Value', key: 'value' },
      { header: 'Status', key: 'status' }
    ];
    exportToExcel(data.items, cols, `StockSummary_${period.from_date}_${period.to_date}`);
  };

  const handlePrint = () => {
    const html = `
      <h2 class="text-center">Stock Summary</h2>
      <p class="text-center">From ${formatDate(period.from_date)} To ${formatDate(period.to_date)}</p>
      
      <div style="display:flex; justify-content:space-between; margin-bottom: 20px;">
        <div><b>Total Items:</b> ${data.summary.total_items}</div>
        <div><b>Total Sale Value:</b> ${formatCurrency(data.summary.total_sale_value)}</div>
        <div><b>Total Purchase Value:</b> ${formatCurrency(data.summary.total_purchase_value)}</div>
        <div><b>Low Stock Items:</b> <span class="text-red">${data.summary.low_stock_count}</span></div>
      </div>

      <table>
        <thead>
          <tr>
            <th>Item</th>
            <th>Group</th>
            <th class="text-right">Opening</th>
            <th class="text-right text-green">In</th>
            <th class="text-right text-red">Out</th>
            <th class="text-right">Closing</th>
            <th>Unit</th>
            <th class="text-right">Rate</th>
            <th class="text-right">Value</th>
          </tr>
        </thead>
        <tbody>
          ${data.items.map(i => `
            <tr>
              <td>${i.name}</td>
              <td>${i.group}</td>
              <td class="text-right">${i.opening}</td>
              <td class="text-right text-green">${i.qty_in > 0 ? '+' + i.qty_in : '-'}</td>
              <td class="text-right text-red">${i.qty_out > 0 ? '-' + i.qty_out : '-'}</td>
              <td class="text-right font-mono"><b>${i.closing}</b></td>
              <td>${i.unit}</td>
              <td class="text-right">${formatCurrency(i.sale_rate)}</td>
              <td class="text-right">${formatCurrency(i.value)}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
    printReport('Stock Summary', html);
  };

  const filterToggle = (
    <div style={{ display: 'flex', background: '#F3F4F6', padding: 4, borderRadius: 6, marginRight: 16 }}>
      <button onClick={() => setGroupWise(false)} style={{ padding: '4px 12px', border: 'none', background: !groupWise ? '#fff' : 'transparent', borderRadius: 4, fontSize: 12, fontWeight: 500, cursor: 'pointer', boxShadow: !groupWise ? '0 1px 2px rgba(0,0,0,0.05)' : 'none' }}>Item Wise</button>
      <button onClick={() => setGroupWise(true)} style={{ padding: '4px 12px', border: 'none', background: groupWise ? '#fff' : 'transparent', borderRadius: 4, fontSize: 12, fontWeight: 500, cursor: 'pointer', boxShadow: groupWise ? '0 1px 2px rgba(0,0,0,0.05)' : 'none' }}>Group Wise</button>
    </div>
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', background: '#F9FAFB' }}>
      <ReportHeader title="Stock Summary" period={period} onPeriodChange={setPeriod} onExport={handleExport} onPrint={handlePrint} extraFilters={filterToggle} />

      <div style={{ flex: 1, overflow: 'auto', padding: 24 }}>
        
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 20, marginBottom: 24 }}>
          <div style={{ background: 'var(--card-bg)', border: '1px solid var(--card-border)', padding: '16px 20px', borderRadius: 8 }}>
            <div style={{ fontSize: 13, color: '#6B7280', marginBottom: 4 }}>Total Items</div>
            <div style={{ fontSize: 24, fontWeight: 600, color: '#111844', fontFamily: 'monospace' }}>{data.summary.total_items}</div>
          </div>
          <div style={{ background: 'var(--card-bg)', border: '1px solid var(--card-border)', padding: '16px 20px', borderRadius: 8 }}>
            <div style={{ fontSize: 13, color: '#6B7280', marginBottom: 4 }}>Total Sale Value</div>
            <div style={{ fontSize: 24, fontWeight: 600, color: '#111844', fontFamily: 'monospace' }}>{formatCurrency(data.summary.total_sale_value)}</div>
          </div>
          <div style={{ background: 'var(--card-bg)', border: '1px solid var(--card-border)', padding: '16px 20px', borderRadius: 8 }}>
            <div style={{ fontSize: 13, color: '#6B7280', marginBottom: 4 }}>Total Purchase Value</div>
            <div style={{ fontSize: 24, fontWeight: 600, color: '#111844', fontFamily: 'monospace' }}>{formatCurrency(data.summary.total_purchase_value)}</div>
          </div>
          <div style={{ background: 'var(--card-bg)', border: '1px solid var(--card-border)', padding: '16px 20px', borderRadius: 8, borderLeft: '4px solid #F59E0B' }}>
            <div style={{ fontSize: 13, color: '#B45309', fontWeight: 500, marginBottom: 4 }}>Low Stock Items</div>
            <div style={{ fontSize: 24, fontWeight: 600, color: '#D97706', fontFamily: 'monospace' }}>{data.summary.low_stock_count}</div>
          </div>
        </div>

        <div style={{ background: 'var(--card-bg)', border: '1px solid var(--card-border)', borderRadius: 8, overflow: 'hidden', marginBottom: 24 }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr style={{ background: '#F9FAFB', borderBottom: '1px solid var(--card-border)' }}>
                <th style={{ padding: '12px 16px', fontSize: 12, fontWeight: 600, color: '#6B7280' }}>Item Name</th>
                {!groupWise && <th style={{ padding: '12px 16px', fontSize: 12, fontWeight: 600, color: '#6B7280' }}>Group</th>}
                {!groupWise && <th style={{ padding: '12px 16px', fontSize: 12, fontWeight: 600, color: '#6B7280' }}>Unit</th>}
                <th style={{ padding: '12px 16px', fontSize: 12, fontWeight: 600, color: '#6B7280', textAlign: 'right' }}>Opening</th>
                <th style={{ padding: '12px 16px', fontSize: 12, fontWeight: 600, color: '#6B7280', textAlign: 'right' }}>In</th>
                <th style={{ padding: '12px 16px', fontSize: 12, fontWeight: 600, color: '#6B7280', textAlign: 'right' }}>Out</th>
                <th style={{ padding: '12px 16px', fontSize: 12, fontWeight: 600, color: '#111844', textAlign: 'right' }}>Closing</th>
                {!groupWise && <th style={{ padding: '12px 16px', fontSize: 12, fontWeight: 600, color: '#6B7280', textAlign: 'right' }}>Sale Rate</th>}
                <th style={{ padding: '12px 16px', fontSize: 12, fontWeight: 600, color: '#6B7280', textAlign: 'right' }}>Value</th>
                {!groupWise && <th style={{ padding: '12px 16px', fontSize: 12, fontWeight: 600, color: '#6B7280', textAlign: 'center' }}>Status</th>}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={10} style={{ padding: 32, textAlign: 'center', color: '#9CA3AF' }}>Loading stock summary...</td></tr>
              ) : data.items.length === 0 ? (
                <tr><td colSpan={10} style={{ padding: 32, textAlign: 'center', color: '#9CA3AF' }}>No stock items found.</td></tr>
              ) : groupWise ? (
                Object.values(groupedData).map(g => (
                  <tr key={g.group} style={{ borderBottom: '1px solid #F3F4F6' }}>
                    <td style={{ padding: '12px 16px', fontSize: 13, fontWeight: 600, color: '#111844' }}>{g.group} <br/><span style={{ fontSize: 11, color: '#6B7280', fontWeight: 400 }}>{g.items.length} items</span></td>
                    <td style={{ padding: '12px 16px', textAlign: 'right' }}>-</td>
                    <td style={{ padding: '12px 16px', textAlign: 'right' }}>-</td>
                    <td style={{ padding: '12px 16px', textAlign: 'right' }}>-</td>
                    <td style={{ padding: '12px 16px', textAlign: 'right' }}>-</td>
                    <td style={{ padding: '12px 16px', textAlign: 'right', fontSize: 14, fontWeight: 600, fontFamily: 'monospace', color: '#111844' }}>{formatCurrency(g.value)}</td>
                  </tr>
                ))
              ) : (
                data.items.map(i => (
                  <tr key={i.id} onClick={() => router.push(`/reports/stock-movement?item_id=${i.id}`)} style={{ borderBottom: '1px solid #F3F4F6', transition: 'background 0.2s', cursor: 'pointer' }} onMouseEnter={ev => ev.currentTarget.style.background = '#F9FAFB'} onMouseLeave={ev => ev.currentTarget.style.background = 'transparent'}>
                    <td style={{ padding: '12px 16px', fontSize: 13, color: '#111844', fontWeight: 500 }}>{i.name}</td>
                    <td style={{ padding: '12px 16px', fontSize: 12, color: '#6B7280' }}>{i.group}</td>
                    <td style={{ padding: '12px 16px', fontSize: 12, color: '#6B7280' }}>{i.unit}</td>
                    <td style={{ padding: '12px 16px', fontSize: 13, fontFamily: 'monospace', color: '#4B5563', textAlign: 'right' }}>{i.opening}</td>
                    <td style={{ padding: '12px 16px', fontSize: 13, fontFamily: 'monospace', color: '#16A34A', textAlign: 'right' }}>{i.qty_in > 0 ? '+' + i.qty_in : '-'}</td>
                    <td style={{ padding: '12px 16px', fontSize: 13, fontFamily: 'monospace', color: '#DC2626', textAlign: 'right' }}>{i.qty_out > 0 ? '-' + i.qty_out : '-'}</td>
                    <td style={{ padding: '12px 16px', fontSize: 13, fontFamily: 'monospace', color: '#111844', textAlign: 'right', fontWeight: 600 }}>{i.closing}</td>
                    <td style={{ padding: '12px 16px', fontSize: 13, fontFamily: 'monospace', color: '#4B5563', textAlign: 'right' }}>{formatCurrency(i.sale_rate)}</td>
                    <td style={{ padding: '12px 16px', fontSize: 13, fontFamily: 'monospace', color: '#111844', textAlign: 'right', fontWeight: 500 }}>{formatCurrency(i.value)}</td>
                    <td style={{ padding: '12px 16px', textAlign: 'center' }}>
                      <span style={{ fontSize: 10, padding: '2px 6px', borderRadius: 4, fontWeight: 600, backgroundColor: i.status === 'In Stock' ? '#D1FAE5' : i.status === 'Low Stock' ? '#FEF3C7' : '#FEE2E2', color: i.status === 'In Stock' ? '#065F46' : i.status === 'Low Stock' ? '#92400E' : '#991B1B' }}>
                        {i.status}
                      </span>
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
