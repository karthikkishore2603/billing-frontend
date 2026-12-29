'use client';

import { useRouter } from 'next/navigation';
import { MessageCircle, Printer, FileText, X } from 'lucide-react';
import { formatINR, numberToWords, fmtDate } from './utils';

const ROW = ({ label, value, labelStyle, valueStyle }) => (
  <div style={{
    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
    padding: '5px 0',
  }}>
    <span style={{ fontSize: 14, color: 'var(--text-secondary, #6B7280)', ...labelStyle }}>{label}</span>
    <span style={{ fontSize: 14, fontFamily: 'monospace', color: 'var(--text-primary, #0A0A0A)', ...valueStyle }}>{value}</span>
  </div>
);

const Divider = ({ margin = '8px 0' }) => (
  <div style={{ height: 1, background: 'var(--card-border, #E8EAED)', margin }} />
);

const BTN = ({ children, onClick, style, title }) => (
  <button
    onClick={onClick}
    title={title}
    style={{
      width: '100%', height: 40,
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      padding: '0 14px', borderRadius: 6, cursor: 'pointer',
      fontSize: 14, fontWeight: 500, gap: 8,
      transition: 'all 150ms ease',
      ...style,
    }}
  >
    {children}
  </button>
);

export default function TotalsPanel({
  totals,
  billType,
  dueDate,
  type = 'SALES',
  retail = false,
  ledgerLines = [],
  saving = false,
  onSave,
}) {
  const router = useRouter();
  const {
    subtotal, totalDiscount, grandTotal, auto_lines
  } = totals;

  const isCredit = billType === 'credit';
  const isCash   = billType === 'cash';

  return (
    <div style={{
      position: 'sticky', top: 20,
      background: 'var(--card-bg, #ffffff)',
      border: '1px solid var(--card-border, #E8EAED)',
      borderRadius: 10, padding: 16,
      boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
      display: 'flex', flexDirection: 'column',
    }}>
      <div style={{ fontSize: 14, fontWeight: 600, color: '#111844', marginBottom: 14 }}>
        Invoice Summary
      </div>

      {/* Subtotal */}
      <ROW label="Subtotal" value={formatINR(subtotal)} />

      {/* Discount */}
      {totalDiscount > 0 && (
        <ROW label="Discount" value={'— ' + formatINR(totalDiscount)} valueStyle={{ color: '#DC2626' }} />
      )}

      {/* User Ledger Lines */}
      {ledgerLines.length > 0 && (
        <div style={{ marginTop: 8 }}>
          {ledgerLines.map(line => (
            <ROW 
              key={line.id} 
              label={line.ledger_name} 
              value={(line.is_debit ? '' : '— ') + formatINR(line.amount)} 
              valueStyle={!line.is_debit ? { color: '#DC2626' } : {}}
            />
          ))}
        </div>
      )}

      {ledgerLines.length > 0 && <Divider />}

      {/* Auto Lines */}
      {auto_lines && auto_lines.length > 0 && (
        <div>
          {auto_lines.map(line => (
            <ROW 
              key={line.id} 
              label={line.ledger_name} 
              value={(line.amount < 0 ? '-' : '') + formatINR(Math.abs(line.amount))} 
              labelStyle={{ color: '#6B7280', fontSize: 12 }} 
              valueStyle={{ fontSize: 12 }} 
            />
          ))}
        </div>
      )}

      {(!auto_lines || auto_lines.length === 0) && (
        <div style={{ fontSize: 12, color: 'var(--text-secondary)', padding: '4px 0' }}>No taxes applicable</div>
      )}

      <Divider margin="10px 0" />

      {/* Grand Total */}
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', padding: '4px 0' }}>
        <span style={{ fontSize: 14, fontWeight: 600, color: '#111844' }}>
          {type === 'PURCHASE' ? 'Payable Amount' : 'Total Amount'}
        </span>
        <span style={{ fontSize: 22, fontWeight: 700, fontFamily: 'monospace', color: '#111844' }}>
          {formatINR(grandTotal)}
        </span>
      </div>

      {/* ── Bill type footer ── */}
      {isCredit && (
        <div style={{
          display: 'flex', alignItems: 'center', gap: 6,
          background: '#FFFBEB', border: '1px solid #FDE68A',
          borderRadius: 6, padding: '6px 10px', marginTop: 8,
          fontSize: 12, color: '#D97706', fontWeight: 500,
        }}>
          <span>💳</span>
          <span>Credit — Due {fmtDate(dueDate)}</span>
        </div>
      )}

      {isCash && (
        <div style={{
          display: 'flex', alignItems: 'center', gap: 6,
          background: '#F0FFF4', border: '1px solid #BBF7D0',
          borderRadius: 6, padding: '6px 10px', marginTop: 8,
          fontSize: 12, color: '#16A34A', fontWeight: 500,
        }}>
          <span>💵</span>
          <span>Cash payment</span>
        </div>
      )}

      {/* Amount in words */}
      <div style={{ fontSize: 12, fontStyle: 'italic', color: 'var(--text-secondary)', marginTop: 8, marginBottom: 16, lineHeight: 1.5 }}>
        {numberToWords(Math.round(grandTotal))}
      </div>

      <Divider margin="0 0 14px" />

      {/* ── Action buttons ── */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <BTN
          onClick={() => onSave?.('Save Invoice')}
          style={{
            background: saving ? '#374151' : '#111844',
            color: '#fff', border: '1px solid #111844',
            opacity: saving ? 0.8 : 1, cursor: saving ? 'not-allowed' : 'pointer',
          }}
          title="Save invoice (S)"
        >
          <span style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            <Printer size={14} />
            {saving ? 'Saving…' : (type === 'PURCHASE' ? 'Accept Invoice' : (isCredit ? 'Save Invoice' : 'Save cash sale'))}
          </span>
          <kbd style={{ fontSize: 12, fontFamily: 'monospace', background: 'rgba(255,255,255,0.15)', border: '1px solid rgba(255,255,255,0.2)', borderRadius: 3, padding: '1px 5px', color: 'rgba(255,255,255,0.7)' }}>S</kbd>
        </BTN>

        {retail && <p className="cash-hint">Ctrl + Enter to save. Print the receipt after saving.</p>}
        <BTN
          onClick={() => onSave?.('Save & WhatsApp')}
          style={{ background: 'transparent', color: '#111844', border: '1px solid #111844' }}
          title="Save and share on WhatsApp (W)"
        >
          <span style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            <MessageCircle size={14} /> {type === 'PURCHASE' ? 'Accept & Share WhatsApp' : 'Save & Share WhatsApp'}
          </span>
          <kbd className="kbd">W</kbd>
        </BTN>

        {!retail && (<BTN
          onClick={() => onSave?.('Save as Draft')}
          style={{ background: 'transparent', color: 'var(--text-secondary, #6B7280)', border: '1px solid var(--card-border, #E8EAED)' }}
          title="Save as draft (D)"
        >
          <span style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            <FileText size={14} /> Save as Draft
          </span>
          <kbd className="kbd">D</kbd>
        </BTN>)}

        <BTN
          onClick={() => router.back()}
          style={{ background: 'transparent', color: '#DC2626', border: 'none', height: 32 }}
          title="Cancel and go back (Esc)"
        >
          <span style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            <X size={14} /> Cancel
          </span>
          <kbd className="kbd">Esc</kbd>
        </BTN>
      </div>
    </div>
  );
}
