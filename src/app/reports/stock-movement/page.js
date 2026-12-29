'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { api } from '@/lib/api-client';
import { formatDate } from '@/lib/format';
import { exportToExcel, printReport } from '@/lib/export-print';
import ReportHeader from '@/components/reports/ReportHeader';
import { todayStr } from '@/components/invoice/utils';

function StockMovementContent() {
  const searchParams = useSearchParams();
  const initItemId = searchParams.get('item_id');

  const [period, setPeriod] = useState({ from_date: todayStr(), to_date: todayStr() });
  const [itemId, setItemId] = useState(initItemId || '');
  const [items, setItems] = useState([]);
  const [movements, setMovements] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getStockItems().then(setItems).catch(console.error);
  }, []);

  useEffect(() => { 
    if (itemId) fetchData(); 
    else { setMovements([]); setLoading(false); }
  }, [period, itemId]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await api.getStockMovement({ ...period, item_id: itemId });
      setMovements(res);
    } catch (err) { console.error(err); } finally { setLoading(false); }
  };

  const handleExport = () => {
    const cols = [
      { header: 'Date', key: 'date_str' },
      { header: 'Type', key: 'type' },
      { header: 'Quantity', key: 'quantity' },
      { header: 'Reference', key: 'reference_number' },
      { header: 'Notes', key: 'notes' },
    ];
    const exportData = movements.map(m => ({ ...m, date_str: formatDate(m.created_at) }));
    exportToExcel(exportData, cols, `StockMovement_${period.from_date}_${period.to_date}`);
  };

  const handlePrint = () => {
    const itemName = items.find(i => i.id.toString() === itemId.toString())?.name || 'Item';
    const html = `
      <h2 class="text-center">Stock Movement: ${itemName}</h2>
      <p class="text-center">From ${formatDate(period.from_date)} To ${formatDate(period.to_date)}</p>
      <table>
        <thead>
          <tr>
            <th>Date</th>
            <th>Type</th>
            <th class="text-right">Quantity</th>
            <th>Reference</th>
            <th>Notes</th>
          </tr>
        </thead>
        <tbody>
          ${movements.map(m => `
            <tr>
              <td>${formatDate(m.created_at)}</td>
              <td class="${m.type === 'IN' ? 'text-green' : 'text-red'}"><b>${m.type}</b></td>
              <td class="text-right font-mono">${m.quantity}</td>
              <td class="font-mono">${m.reference_number || '-'}</td>
              <td>${m.notes || '-'}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
    printReport('Stock Movement', html);
  };

  const itemSelector = (
    <select 
      value={itemId} 
      onChange={e => setItemId(e.target.value)}
      style={{ padding: '6px 12px', border: '1px solid var(--card-border)', borderRadius: 6, fontSize: 13, color: '#111844', height: 34, minWidth: 200 }}
    >
      <option value="">-- Select Item --</option>
      {items.map(i => (
        <option key={i.id} value={i.id}>{i.name}</option>
      ))}
    </select>
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', background: '#F9FAFB' }}>
      <ReportHeader title="Stock Movement" period={period} onPeriodChange={setPeriod} onExport={handleExport} onPrint={handlePrint} extraFilters={itemSelector} />

      <div style={{ flex: 1, overflow: 'auto', padding: 24, display: 'flex', justifyContent: 'center' }}>
        <div style={{ background: 'var(--card-bg)', border: '1px solid var(--card-border)', borderRadius: 8, overflow: 'hidden', width: '100%', maxWidth: 900 }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr style={{ background: '#F9FAFB', borderBottom: '1px solid var(--card-border)' }}>
                <th style={{ padding: '12px 16px', fontSize: 12, fontWeight: 600, color: '#6B7280' }}>Date</th>
                <th style={{ padding: '12px 16px', fontSize: 12, fontWeight: 600, color: '#6B7280' }}>Movement Type</th>
                <th style={{ padding: '12px 16px', fontSize: 12, fontWeight: 600, color: '#6B7280', textAlign: 'right' }}>Quantity</th>
                <th style={{ padding: '12px 16px', fontSize: 12, fontWeight: 600, color: '#6B7280' }}>Reference</th>
                <th style={{ padding: '12px 16px', fontSize: 12, fontWeight: 600, color: '#6B7280' }}>Notes</th>
              </tr>
            </thead>
            <tbody>
              {!itemId ? (
                <tr><td colSpan={5} style={{ padding: 48, textAlign: 'center', color: '#9CA3AF' }}>Please select an item from the top right to view its movement history.</td></tr>
              ) : loading ? (
                <tr><td colSpan={5} style={{ padding: 48, textAlign: 'center', color: '#9CA3AF' }}>Loading...</td></tr>
              ) : movements.length === 0 ? (
                <tr><td colSpan={5} style={{ padding: 48, textAlign: 'center', color: '#9CA3AF' }}>No movement recorded for this period.</td></tr>
              ) : (
                movements.map(m => (
                  <tr key={m.id} style={{ borderBottom: '1px solid #F3F4F6' }}>
                    <td style={{ padding: '12px 16px', fontSize: 12, color: '#6B7280' }}>{formatDate(m.created_at)}</td>
                    <td style={{ padding: '12px 16px', fontSize: 12, fontWeight: 600, color: m.type === 'IN' ? '#16A34A' : '#DC2626' }}>{m.type === 'IN' ? 'IN (+)' : 'OUT (-)'}</td>
                    <td style={{ padding: '12px 16px', fontSize: 14, fontFamily: 'monospace', color: '#111844', textAlign: 'right', fontWeight: 600 }}>{m.quantity}</td>
                    <td style={{ padding: '12px 16px', fontSize: 13, fontFamily: 'monospace', color: '#1D4ED8' }}>{m.reference_number || '-'}</td>
                    <td style={{ padding: '12px 16px', fontSize: 12, color: '#6B7280' }}>{m.notes || '-'}</td>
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

export default function StockMovementPage() {
  return (
    <Suspense fallback={<div style={{ padding: 24 }}>Loading...</div>}>
      <StockMovementContent />
    </Suspense>
  );
}
