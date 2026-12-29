'use client';

import { useState, useEffect } from 'react';
import { Calendar, Printer, Download, ChevronDown } from 'lucide-react';
import PeriodSelector from './PeriodSelector';
import { formatFYDateRange } from '@/lib/format';

export default function ReportHeader({ 
  title, 
  period, 
  onPeriodChange, 
  onPrint, 
  onExport, 
  extraFilters 
}) {
  const [selectorOpen, setSelectorOpen] = useState(false);

  // Global keyboard shortcuts for reports
  useEffect(() => {
    const handleKey = (e) => {
      // Don't intercept if typing in inputs
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;

      if (e.key.toLowerCase() === 'p' && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        setSelectorOpen(true);
      }
      
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'p') {
        e.preventDefault();
        if (onPrint) onPrint();
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'e') {
        e.preventDefault();
        if (onExport) onExport();
      }
    };
    
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onPrint, onExport]);

  const displayPeriod = period ? formatFYDateRange(period.from_date, period.to_date) : 'All Time';

  return (
    <>
      <div style={{
        display: 'flex', flexDirection: 'column', gap: 16,
        padding: '20px 24px', background: 'var(--card-bg)', borderBottom: '1px solid var(--card-border)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <h1 style={{ fontSize: 20, fontWeight: 600, color: '#111844', margin: 0 }}>{title}</h1>
            
            <button 
              onClick={() => setSelectorOpen(true)}
              style={{
                display: 'flex', alignItems: 'center', gap: 8, padding: '6px 12px',
                background: '#F9FAFB', border: '1px solid var(--card-border)', borderRadius: 6,
                cursor: 'pointer', color: '#4B5563', fontSize: 13, fontWeight: 500,
                transition: 'all 0.2s'
              }}
              onMouseEnter={e => Object.assign(e.currentTarget.style, { borderColor: '#D1D5DB', background: '#F3F4F6' })}
              onMouseLeave={e => Object.assign(e.currentTarget.style, { borderColor: '#E8EAED', background: '#F9FAFB' })}
            >
              <Calendar size={14} color="#6B7280" />
              {displayPeriod}
              <ChevronDown size={14} color="#9CA3AF" />
              <div style={{ display: 'flex', alignItems: 'center', gap: 2, marginLeft: 4 }}>
                <span style={{ fontSize: 10, background: '#E5E7EB', padding: '1px 4px', borderRadius: 3, fontFamily: 'monospace' }}>P</span>
              </div>
            </button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {extraFilters}

            <button 
              onClick={onPrint}
              style={{
                display: 'flex', alignItems: 'center', gap: 6, padding: '8px 12px',
                background: 'var(--card-bg)', border: '1px solid var(--card-border)', borderRadius: 6,
                cursor: 'pointer', color: '#111844', fontSize: 13, fontWeight: 500
              }}
            >
              <Printer size={16} />
              <span>Print</span>
              <span style={{ fontSize: 10, color: '#9CA3AF', fontFamily: 'monospace', marginLeft: 4 }}>Ctrl+P</span>
            </button>

            <button 
              onClick={onExport}
              style={{
                display: 'flex', alignItems: 'center', gap: 6, padding: '8px 12px',
                background: '#16A34A', border: '1px solid #15803D', borderRadius: 6,
                cursor: 'pointer', color: '#fff', fontSize: 13, fontWeight: 500
              }}
            >
              <Download size={16} />
              <span>Export</span>
              <span style={{ fontSize: 10, color: '#bbf7d0', fontFamily: 'monospace', marginLeft: 4 }}>Ctrl+E</span>
            </button>
          </div>
        </div>
      </div>

      <PeriodSelector 
        open={selectorOpen} 
        onClose={() => setSelectorOpen(false)} 
        value={period} 
        onChange={onPeriodChange} 
      />
    </>
  );
}
