'use client';

import { useState } from 'react';
import { ChevronDown } from 'lucide-react';

const fieldStyle = {
  height: 36, padding: '0 12px',
  border: '1px solid var(--card-border, #E8EAED)',
  borderRadius: 6, fontSize: 13,
  background: 'var(--card-bg, #fff)',
  color: 'var(--text-primary, #0A0A0A)',
  width: '100%', outline: 'none',
  transition: 'border 150ms',
};

export default function AdditionalCharges({ charges, onChange }) {
  const [open, setOpen] = useState(false);

  const fields = [
    { key: 'parcel',    label: 'Parcel Charges' },
    { key: 'transport', label: 'Transport Charges' },
    { key: 'other',     label: 'Other Charges' },
  ];

  return (
    <div style={{
      background: 'var(--card-bg, #fff)',
      border: '1px solid var(--card-border, #E8EAED)',
      borderRadius: 10,
      overflow: 'hidden',
      boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
    }}>
      {/* Collapse header */}
      <button
        onClick={() => setOpen(v => !v)}
        style={{
          width: '100%', padding: '14px 20px',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          background: 'transparent', border: 'none', cursor: 'pointer',
          borderBottom: open ? '1px solid var(--card-border, #E8EAED)' : 'none',
        }}
      >
        <span style={{ fontSize: 14, fontWeight: 500, color: '#111844' }}>
          Additional Charges
        </span>
        <ChevronDown
          size={16}
          style={{ color: '#9CA3AF', transition: 'transform 250ms', transform: open ? 'rotate(0deg)' : 'rotate(-90deg)' }}
        />
      </button>

      {/* Expandable body */}
      <div style={{
        display: 'grid',
        gridTemplateRows: open ? '1fr' : '0fr',
        transition: 'grid-template-rows 250ms ease',
      }}>
        <div style={{ minHeight: 0, overflow: 'hidden' }}>
          <div style={{
            padding: '16px 20px',
            display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16,
          }}>
            {fields.map(f => (
              <div key={f.key}>
                <label style={{ fontSize: 11, fontWeight: 500, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '0.06em', display: 'block', marginBottom: 6 }}>
                  {f.label}
                </label>
                <input
                  type="number" min="0" step="0.01"
                  value={charges[f.key]}
                  onChange={e => onChange({ ...charges, [f.key]: e.target.value })}
                  placeholder="0"
                  style={fieldStyle}
                  onFocus={e => e.currentTarget.style.borderColor = '#111844'}
                  onBlur={e => e.currentTarget.style.borderColor = 'var(--card-border, #E8EAED)'}
                />
              </div>
            ))}
          </div>
          <div style={{ padding: '0 20px 12px', fontSize: 11, color: '#9CA3AF' }}>
            Additional charges are not subject to GST.
          </div>
        </div>
      </div>
    </div>
  );
}
