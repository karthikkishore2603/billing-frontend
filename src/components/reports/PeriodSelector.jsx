'use client';

import { useState, useEffect } from 'react';
import { Modal } from 'antd';
import { todayStr, addDays } from '@/components/invoice/utils'; // Reusing simple date utils if needed or writing locally

export default function PeriodSelector({ open, onClose, value, onChange }) {
  const [mode, setMode] = useState('quick'); // 'quick' | 'custom'
  const [customFrom, setCustomFrom] = useState(value?.from_date || todayStr());
  const [customTo, setCustomTo] = useState(value?.to_date || todayStr());

  // Listen for 1-8 keys to quick select when open
  useEffect(() => {
    if (!open) return;
    const handleKey = (e) => {
      // Don't intercept if typing in inputs
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;

      switch(e.key) {
        case '1': setQuick('TODAY'); break;
        case '2': setQuick('THIS_WEEK'); break;
        case '3': setQuick('THIS_MONTH'); break;
        case '4': setQuick('LAST_MONTH'); break;
        case '5': setQuick('THIS_QUARTER'); break;
        case '6': setQuick('THIS_FY'); break;
        case '7': setQuick('LAST_FY'); break;
        case '8': setMode('custom'); break;
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open]);

  const setQuick = (periodKey) => {
    const today = new Date();
    const t = todayStr();
    let from_date = t, to_date = t;

    if (periodKey === 'TODAY') {
      // already set
    } else if (periodKey === 'THIS_WEEK') {
      const first = today.getDate() - today.getDay(); // Sunday
      from_date = new Date(today.setDate(first)).toISOString().split('T')[0];
      to_date = new Date(today.setDate(first + 6)).toISOString().split('T')[0];
    } else if (periodKey === 'THIS_MONTH') {
      from_date = new Date(today.getFullYear(), today.getMonth(), 1).toISOString().split('T')[0];
      to_date = new Date(today.getFullYear(), today.getMonth() + 1, 0).toISOString().split('T')[0];
    } else if (periodKey === 'LAST_MONTH') {
      from_date = new Date(today.getFullYear(), today.getMonth() - 1, 1).toISOString().split('T')[0];
      to_date = new Date(today.getFullYear(), today.getMonth(), 0).toISOString().split('T')[0];
    } else if (periodKey === 'THIS_QUARTER') {
      const qMonth = Math.floor(today.getMonth() / 3) * 3;
      from_date = new Date(today.getFullYear(), qMonth, 1).toISOString().split('T')[0];
      to_date = new Date(today.getFullYear(), qMonth + 3, 0).toISOString().split('T')[0];
    } else if (periodKey === 'THIS_FY') {
      const fyStartYear = today.getMonth() >= 3 ? today.getFullYear() : today.getFullYear() - 1;
      from_date = new Date(fyStartYear, 3, 1).toISOString().split('T')[0];
      to_date = new Date(fyStartYear + 1, 2, 31).toISOString().split('T')[0];
    } else if (periodKey === 'LAST_FY') {
      const fyStartYear = today.getMonth() >= 3 ? today.getFullYear() - 1 : today.getFullYear() - 2;
      from_date = new Date(fyStartYear, 3, 1).toISOString().split('T')[0];
      to_date = new Date(fyStartYear + 1, 2, 31).toISOString().split('T')[0];
    }

    onChange({ from_date, to_date });
    onClose();
  };

  const handleCustomApply = () => {
    onChange({ from_date: customFrom, to_date: customTo });
    onClose();
  };

  return (
    <Modal
      title="Select Report Period"
      open={open}
      onCancel={onClose}
      footer={null}
      width={400}
      bodyStyle={{ padding: '20px 0' }}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: '0 24px' }}>
        <div style={{ display: 'flex', borderBottom: '1px solid var(--card-border)', marginBottom: 12 }}>
          <div 
            onClick={() => setMode('quick')}
            style={{ padding: '8px 16px', cursor: 'pointer', borderBottom: mode === 'quick' ? '2px solid #111844' : '2px solid transparent', fontWeight: mode === 'quick' ? 600 : 400, color: mode === 'quick' ? '#111844' : '#6B7280' }}
          >Quick</div>
          <div 
            onClick={() => setMode('custom')}
            style={{ padding: '8px 16px', cursor: 'pointer', borderBottom: mode === 'custom' ? '2px solid #111844' : '2px solid transparent', fontWeight: mode === 'custom' ? 600 : 400, color: mode === 'custom' ? '#111844' : '#6B7280' }}
          >Custom [8]</div>
        </div>

        {mode === 'quick' ? (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <Btn num="1" label="Today" onClick={() => setQuick('TODAY')} />
            <Btn num="2" label="This Week" onClick={() => setQuick('THIS_WEEK')} />
            <Btn num="3" label="This Month" onClick={() => setQuick('THIS_MONTH')} />
            <Btn num="4" label="Last Month" onClick={() => setQuick('LAST_MONTH')} />
            <Btn num="5" label="This Quarter" onClick={() => setQuick('THIS_QUARTER')} />
            <Btn num="6" label="This FY" onClick={() => setQuick('THIS_FY')} />
            <Btn num="7" label="Last FY" onClick={() => setQuick('LAST_FY')} />
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div>
              <label style={{ display: 'block', fontSize: 12, color: '#6B7280', marginBottom: 4 }}>From Date</label>
              <input type="date" value={customFrom} onChange={e => setCustomFrom(e.target.value)} style={{ width: '100%', height: 36, padding: '0 12px', border: '1px solid var(--card-border)', borderRadius: 6 }} />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 12, color: '#6B7280', marginBottom: 4 }}>To Date</label>
              <input type="date" value={customTo} onChange={e => setCustomTo(e.target.value)} style={{ width: '100%', height: 36, padding: '0 12px', border: '1px solid var(--card-border)', borderRadius: 6 }} />
            </div>
            <button onClick={handleCustomApply} style={{ marginTop: 8, height: 36, background: '#111844', color: '#fff', border: 'none', borderRadius: 6, cursor: 'pointer', fontWeight: 500 }}>
              Apply Custom Range
            </button>
          </div>
        )}
      </div>
    </Modal>
  );
}

function Btn({ num, label, onClick }) {
  return (
    <button 
      onClick={onClick}
      style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 12px', border: '1px solid var(--card-border)', borderRadius: 6, background: 'var(--card-bg)', cursor: 'pointer', textAlign: 'left' }}
    >
      <span style={{ fontSize: 11, background: '#F3F4F6', color: '#4B5563', padding: '2px 6px', borderRadius: 4, fontFamily: 'monospace' }}>{num}</span>
      <span style={{ fontSize: 13, color: '#111844', fontWeight: 500 }}>{label}</span>
    </button>
  );
}
