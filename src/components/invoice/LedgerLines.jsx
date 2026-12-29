import React, { useState, useRef, useEffect } from 'react';
import { Plus, X, Search } from 'lucide-react';
import { calcInvoice } from './utils';

// Helper to generate a simple UUID
const uuid = () => Math.random().toString(36).substring(2, 11);

export default function LedgerLines({ items, placeOfSupply, ledgerLines, onChange, availableLedgers }) {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [highlightIdx, setHighlightIdx] = useState(0);

  const containerRef = useRef(null);
  const searchInputRef = useRef(null);
  const amountInputsRef = useRef({});

  // Auto lines from utils calculation
  const totals = calcInvoice(items || [], ledgerLines || [], placeOfSupply);
  const autoLines = totals.auto_lines || [];

  const filteredLedgers = availableLedgers.filter(l => 
    l.name.toLowerCase().includes(query.toLowerCase())
  );

  // Close dropdown on outside click
  useEffect(() => {
    function onDown(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, []);

  // Keyboard shortcut for + Add Ledger
  useEffect(() => {
    const handleGlobalKey = (e) => {
      // Don't intercept if user is typing in an input/textarea unless they hit '+' while not focused on text
      const tag = document.activeElement?.tagName?.toLowerCase();
      if ((tag !== 'input' && tag !== 'textarea') || document.activeElement?.type === 'checkbox') {
        if (e.key === '+') {
          e.preventDefault();
          setDropdownOpen(true);
          setQuery('');
          setTimeout(() => searchInputRef.current?.focus(), 50);
        }
      }
    };
    window.addEventListener('keydown', handleGlobalKey);
    return () => window.removeEventListener('keydown', handleGlobalKey);
  }, []);

  // Keyboard nav in dropdown
  const handleSearchKey = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightIdx(i => Math.min(i + 1, filteredLedgers.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightIdx(i => Math.max(i - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (filteredLedgers[highlightIdx]) {
        addLedger(filteredLedgers[highlightIdx]);
      }
    } else if (e.key === 'Escape') {
      setDropdownOpen(false);
    }
  };

  const addLedger = (ledger) => {
    const newLine = {
      id: uuid(),
      ledger_id: ledger.id,
      ledger_name: ledger.name,
      type: 'USER',
      amount: '', // start empty for focus
      gst_applicable: false,
      gst_rate: 0,
      is_debit: ledger.type === 'EXPENSE',
      sort_order: ledgerLines.length + 1
    };
    const newLines = [...ledgerLines, newLine];
    onChange(newLines);
    setDropdownOpen(false);
    setQuery('');
    
    // Focus amount input
    setTimeout(() => {
      amountInputsRef.current[newLine.id]?.focus();
    }, 50);
  };

  const updateLine = (id, field, value) => {
    onChange(ledgerLines.map(l => l.id === id ? { ...l, [field]: value } : l));
  };

  const removeLine = (id) => {
    onChange(ledgerLines.filter(l => l.id !== id));
  };

  const handleAmountKey = (e, id, index) => {
    if (e.key === 'Delete' || (e.key === 'Backspace' && ledgerLines[index].amount === '')) {
      e.preventDefault();
      removeLine(id);
    }
    // Enter moves to next line or adds ledger if last
    if (e.key === 'Enter') {
      e.preventDefault();
      const nextLine = ledgerLines[index + 1];
      if (nextLine) {
        amountInputsRef.current[nextLine.id]?.focus();
      } else {
        setDropdownOpen(true);
        setTimeout(() => searchInputRef.current?.focus(), 50);
      }
    }
  };

  return (
    <div style={{ marginTop: 24, border: '1px solid var(--card-border)', borderRadius: 10, background: 'var(--card-bg)', overflow: 'visible' }}>
      
      {/* Header */}
      <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--card-border)', background: '#F7F8FA', borderRadius: '10px 10px 0 0' }}>
        <span style={{ fontSize: 13, fontWeight: 600, color: '#111844', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          Ledger Lines (Charges / Discounts)
        </span>
      </div>

      {/* Lines Table */}
      <div style={{ padding: '8px 0' }}>
        
        {/* User Lines */}
        {ledgerLines.map((line, index) => (
          <div key={line.id} style={{ display: 'flex', alignItems: 'center', padding: '6px 16px', position: 'relative' }} className="ledger-line-user">
            
            {/* Name */}
            <div style={{ flex: 1, fontSize: 13, fontWeight: 500, color: '#111844' }}>
              {line.ledger_name}
              {!line.is_debit && <span style={{ color: '#16A34A', fontSize: 11, marginLeft: 8, background: '#F0FFF4', padding: '2px 6px', borderRadius: 4 }}>Discount</span>}
            </div>

            {/* GST Applicable Toggle & Rate */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginRight: 24 }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: '#6B7280', cursor: 'pointer' }}>
                <input 
                  type="checkbox" 
                  checked={line.gst_applicable} 
                  onChange={(e) => {
                    updateLine(line.id, 'gst_applicable', e.target.checked);
                    if (!e.target.checked) updateLine(line.id, 'gst_rate', 0);
                  }}
                  style={{ cursor: 'pointer' }}
                />
                Apply GST?
              </label>
              
              {line.gst_applicable && (
                <select 
                  value={line.gst_rate} 
                  onChange={(e) => updateLine(line.id, 'gst_rate', parseFloat(e.target.value))}
                  style={{ height: 26, fontSize: 12, padding: '0 4px', border: '1px solid var(--card-border)', borderRadius: 4, background: '#F7F8FA' }}
                >
                  <option value={0}>0%</option>
                  <option value={5}>5%</option>
                  <option value={12}>12%</option>
                  <option value={18}>18%</option>
                  <option value={28}>28%</option>
                </select>
              )}
            </div>

            {/* Amount */}
            <div style={{ width: 120, position: 'relative' }}>
              <span style={{ position: 'absolute', left: 10, top: 6, color: '#9CA3AF', fontSize: 13 }}>₹</span>
              <input
                ref={el => amountInputsRef.current[line.id] = el}
                type="number"
                min="0"
                step="0.01"
                value={line.amount}
                onChange={(e) => updateLine(line.id, 'amount', e.target.value)}
                onKeyDown={(e) => handleAmountKey(e, line.id, index)}
                placeholder="0.00"
                style={{
                  width: '100%', height: 32, padding: '0 8px 0 24px',
                  border: '1px solid var(--card-border)', borderRadius: 6, fontSize: 13,
                  fontWeight: 600, textAlign: 'right', outline: 'none', boxSizing: 'border-box'
                }}
                onFocus={e => e.target.select()}
              />
            </div>

            {/* Delete button (positioned to the right) */}
            <button 
              onClick={() => removeLine(line.id)}
              style={{
                position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)',
                background: 'transparent', border: 'none', color: '#EF4444', cursor: 'pointer',
                padding: 4, borderRadius: 4, display: 'flex', opacity: 0.5
              }}
              title="Remove Line (Del)"
              onMouseEnter={e => e.currentTarget.style.opacity = 1}
              onMouseLeave={e => e.currentTarget.style.opacity = 0.5}
            >
              <X size={14} />
            </button>
          </div>
        ))}

        {/* Add Ledger Button & Dropdown */}
        <div style={{ padding: '6px 16px', position: 'relative' }} ref={containerRef}>
          <button
            onClick={() => {
              setDropdownOpen(true);
              setQuery('');
              setTimeout(() => searchInputRef.current?.focus(), 50);
            }}
            style={{
              background: 'transparent', border: 'none', color: '#4B5694', fontSize: 13,
              fontWeight: 500, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, padding: '4px 0'
            }}
          >
            <Plus size={14} /> Add Ledger <kbd style={{ fontSize: 10, padding: '1px 5px', background: '#F3F4F6', borderRadius: 4, marginLeft: 6, border: '1px solid var(--card-border)' }}>+</kbd>
          </button>

          {dropdownOpen && (
            <div style={{
              position: 'absolute', left: 16, top: 32, zIndex: 100, width: 300,
              background: 'var(--card-bg)', border: '1px solid var(--card-border)', borderRadius: 8,
              boxShadow: '0 8px 24px rgba(0,0,0,0.1)', overflow: 'hidden'
            }}>
              <div style={{ padding: '8px', borderBottom: '1px solid var(--card-border)', position: 'relative' }}>
                <Search size={14} style={{ position: 'absolute', left: 16, top: 15, color: '#9CA3AF' }} />
                <input
                  ref={searchInputRef}
                  value={query}
                  onChange={(e) => { setQuery(e.target.value); setHighlightIdx(0); }}
                  onKeyDown={handleSearchKey}
                  placeholder="Search ledger..."
                  style={{ width: '100%', height: 28, padding: '0 8px 0 28px', border: 'none', outline: 'none', fontSize: 13, boxSizing: 'border-box' }}
                />
              </div>
              <div style={{ maxHeight: 200, overflowY: 'auto' }}>
                {filteredLedgers.length === 0 ? (
                  <div style={{ padding: 12, fontSize: 12, color: '#6B7280', textAlign: 'center' }}>No ledgers found</div>
                ) : (
                  filteredLedgers.map((l, i) => (
                    <div
                      key={l.id}
                      onClick={() => addLedger(l)}
                      onMouseEnter={() => setHighlightIdx(i)}
                      style={{
                        padding: '8px 12px', fontSize: 13, cursor: 'pointer',
                        background: highlightIdx === i ? '#F3F4F6' : '#fff',
                        display: 'flex', justifyContent: 'space-between'
                      }}
                    >
                      <span style={{ fontWeight: 500, color: '#111844' }}>{l.name}</span>
                      <span style={{ fontSize: 11, color: l.type === 'INCOME' ? '#16A34A' : '#6B7280' }}>
                        {l.type === 'INCOME' ? 'Income' : 'Expense'}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Divider if we have user lines and auto lines */}
        {(ledgerLines.length > 0 && autoLines.length > 0) && (
          <div style={{ margin: '8px 16px', height: 1, background: '#E8EAED' }} />
        )}

        {/* Auto Lines */}
        {autoLines.map(line => (
          <div key={line.id} style={{ display: 'flex', alignItems: 'center', padding: '6px 16px', background: '#F9FAFB' }}>
            <div style={{ flex: 1, fontSize: 13, fontWeight: 500, color: '#6B7280' }}>
              {line.ledger_name}
              <span style={{ marginLeft: 8, fontSize: 10, background: '#E5E7EB', padding: '2px 6px', borderRadius: 4 }}>Auto</span>
            </div>
            <div style={{ width: 120, textAlign: 'right', fontSize: 13, fontWeight: 600, color: '#4B5694', paddingRight: 8 }}>
              {line.amount < 0 ? '-' : ''}₹{Math.abs(line.amount).toFixed(2)}
            </div>
          </div>
        ))}

      </div>
    </div>
  );
}
