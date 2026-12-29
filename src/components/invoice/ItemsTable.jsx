'use client';

import { demoFetch } from '@/lib/demo/request';

import { useState, useRef, useEffect, useCallback } from 'react';
import { Trash2, Plus } from 'lucide-react';
import { calcItem, formatINR } from './utils';

const COL_WIDTHS = ['26px', 'minmax(128px, 1fr)', '62px', '54px', '44px', '80px', '52px', '48px', '84px', '32px'];
const COL_LABELS_SALES = ['#', 'Product', 'HSN', 'Qty', 'Unit', 'Rate (₹)', 'Disc%', 'GST%', 'Amount', ''];
const COL_LABELS_PURCHASE = ['#', 'Product', 'HSN', 'Qty', 'Unit', 'Purchase Rate (₹)', 'Disc%', 'GST%', 'Amount', ''];

const numInput = {
  width: '100%', padding: '0 6px', height: 32, textAlign: 'right',
  border: '1px solid transparent', borderRadius: 4, fontSize: 14,
  fontFamily: 'inherit', background: 'transparent', outline: 'none',
  transition: 'border 100ms',
};

/* ── Map API stock item → shape used by the form ── */
function mapStockItem(item) {
  const effectiveGstRate = item.gst_rate || item.group?.gst_rate || {};
  return {
    id: item.id,
    name: item.name,
    hsn: item.hsn_code || '',
    unit: item.unit?.symbol || item.unit?.short_name || '',
    rate: Number(item.sale_rate) || 0,
    purchase_rate: Number(item.purchase_rate) || 0,
    gstPct: Number(effectiveGstRate.rate) || 0,
    gst_rate_id: item.gst_rate_id || effectiveGstRate.id || null,
    stock: Number(item.current_stock) || 0,
  };
}

/* ── Product dropdown for a single row ── */
function ProductCell({ type, onEdit, value, onSelect, cellRef, onKeyDown }) {
  const [query, setQuery]     = useState(value || '');
  const [open, setOpen]       = useState(false);
  const [hiIdx, setHiIdx]     = useState(0);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const wrapRef               = useRef(null);
  const [failed, setFailed] = useState(false);
  const searchId = useRef(0);
  const debounceRef           = useRef(null);

  // Sync when item product changes externally
  useEffect(() => { if (value) setQuery(value); }, [value]);

  // Close on outside click
  useEffect(() => {
    function onDown(e) {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, []);

  // Debounced search
  function doSearch(q) {
    const id = ++searchId.current;
    setResults([]);
    setFailed(false);
    clearTimeout(debounceRef.current);
    if (!q.trim()) { setResults([]); setLoading(false); return; }
    setLoading(true);
    debounceRef.current = setTimeout(async () => {
      try {
        const res = await demoFetch(`/api/stock-items?company_id=1&search=${encodeURIComponent(q)}`);
        const data = await res.json();
        if (id !== searchId.current) return;
        if (!data.success) throw Error('Search failed');
        if (data.success) setResults((data.data || []).map(mapStockItem));
        else setResults([]);
      } catch { if (id === searchId.current) setFailed(true); }
      finally { if (id === searchId.current) setLoading(false); }
    }, 200);
  }

  function pick(prod) {
    setQuery(prod.name);
    setOpen(false);
    onSelect(prod);
  }

  function handleKey(e) {
    if (e.key === 'ArrowDown') { e.preventDefault(); e.stopPropagation(); setHiIdx(i => Math.min(i + 1, Math.max(0, results.length - 1))); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); e.stopPropagation(); setHiIdx(i => Math.max(i - 1, 0)); }
    else if (e.key === 'Enter' && open) { e.preventDefault(); if (results[hiIdx]) pick(results[hiIdx]); }
    else if (e.key === 'Escape') { setOpen(false); }
    else { onKeyDown && onKeyDown(e); }
  }

  return (
    <div ref={wrapRef} style={{ position: 'relative', width: '100%' }}>
      <input
        ref={cellRef}
        data-product=""
        aria-label="Search product"
        aria-expanded={open && Boolean(query.trim()) && query !== value}
        value={query}
        onChange={e => { setQuery(e.target.value); onEdit?.(e.target.value); doSearch(e.target.value); setOpen(true); setHiIdx(0); }}
        onKeyDown={handleKey}
        placeholder="Search product..."
        style={{ ...numInput, textAlign: 'left', padding: '0 8px', width: '100%', border: '1px solid transparent' }}
        onFocus={e => { e.currentTarget.style.border = '1px solid #111844'; setOpen(query !== value); }}
        onBlur={e => { e.currentTarget.style.border = '1px solid transparent'; }}
      />
      {open && query.trim() && query !== value && (
        <div style={{
          position: 'absolute', top: '100%', left: 0, minWidth: 260, zIndex: 200,
          background: 'var(--card-bg, #fff)', border: '1px solid var(--card-border, #E8EAED)',
          borderRadius: 8, boxShadow: '0 8px 24px rgba(0,0,0,0.12)',
          maxHeight: 220, overflowY: 'auto',
        }}>
          {!loading && !results.length && (
            <div role="status" style={{ padding: 12, fontSize: 14 }}>
              {failed ? 'Search unavailable. Try again.' : 'No match. Try a product name, alias or HSN.'}
            </div>
          )}
          {loading && (
            <div style={{ padding: '10px 12px', fontSize: 12, color: 'var(--text-secondary)' }}>Searching…</div>
          )}
          {!loading && results.map((p, i) => (
            <div key={p.id} onClick={() => pick(p)} onMouseEnter={() => setHiIdx(i)}
              style={{
                padding: '8px 12px', cursor: 'pointer', fontSize: 12,
                background: i === hiIdx ? 'var(--section-bg, #F7F8FA)' : 'transparent',
                borderLeft: i === hiIdx ? '2px solid #111844' : '2px solid transparent',
              }}>
              <div style={{ fontWeight: 500, color: 'var(--text-primary, #0A0A0A)' }}>{p.name}</div>
              <div style={{ color: 'var(--text-secondary)', fontFamily: 'monospace', marginTop: 1 }}>
                HSN: {p.hsn || '—'} · ₹{type === 'PURCHASE' ? (p.purchase_rate || p.rate) : p.rate}/{p.unit} · GST {p.gstPct}% · Stock: {p.stock} {p.unit}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ── Single item row ── */
function ItemRow({ retail, item, rowIdx, placeOfSupply, type, onUpdate, onDelete, registerRef, onCellKey }) {
  const calc = calcItem(item, placeOfSupply);
  const [hovered, setHovered] = useState(false);

  function set(field, val) {
    onUpdate(item.id, { [field]: val });
  }

  const numProps = (field) => ({
    'aria-label': ({ qty: 'Quantity', rate: 'Rate', discPct: 'Discount percent' })[field] + ' row ' + (rowIdx + 1),
    value: item[field],
    onChange: e => set(field, e.target.value),
    style: {
      ...numInput,
      background: 'transparent',
      color: 'var(--text-primary, #0A0A0A)',
    },
    onFocus: e => { e.currentTarget.style.border = '1px solid #111844'; e.currentTarget.style.background = 'var(--card-bg, #fff)'; },
    onBlur:  e => { e.currentTarget.style.border = '1px solid transparent'; e.currentTarget.style.background = 'transparent'; },
    onKeyDown: e => onCellKey(e, rowIdx, { qty: 1, rate: 2, discPct: 3 }[field]),
  });

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        display: 'grid',
        gridTemplateColumns: COL_WIDTHS.join(' '),
        alignItems: 'center',
        borderBottom: '1px solid var(--card-border, #E8EAED)',
        minHeight: 48,
        borderLeft: '2px solid transparent',
        transition: 'background 100ms',
        background: hovered ? 'rgba(0,0,0,0.01)' : 'transparent',
      }}
    >
      {/* # */}
      <div style={{ fontSize: 11, color: 'var(--text-secondary)', textAlign: 'center', padding: '0 4px' }}>
        {rowIdx + 1}
      </div>

      {/* Product */}
      <div style={{ padding: '4px 4px' }}>
        <ProductCell
          value={item.productName}
          type={type}
          onEdit={retail ? text => onUpdate(item.id, {
            productId: null, productName: '', searchText: text, rate: '', hsn: '', unit: '', gstPct: 0, gst_rate_id: null,
          }) : undefined}
          cellRef={el => registerRef(rowIdx, 0, el)}
          onSelect={prod => onUpdate(item.id, {
            ...(retail ? { qty: item.qty || '1', searchText: '' } : {}),
            productId: prod.id, productName: prod.name,
            hsn: prod.hsn, unit: prod.unit,
            rate: type === 'PURCHASE' ? (prod.purchase_rate || prod.rate) : prod.rate,
            gstPct: prod.gstPct, gst_rate_id: prod.gst_rate_id,
          })}
          onKeyDown={e => onCellKey(e, rowIdx, 0)}
        />
      </div>

      {/* HSN */}
      <div style={{ padding: '0 6px', fontSize: 12, color: 'var(--text-secondary)', fontFamily: 'monospace' }}>
        {item.hsn || '—'}
      </div>

      {/* Qty */}
      <div style={{ padding: '0 2px' }}>
        <input
          ref={el => registerRef(rowIdx, 1, el)}
          type="number" min="0" step="0.001"
          {...numProps('qty')}
        />
      </div>

      {/* Unit */}
      <div style={{ fontSize: 11, color: 'var(--text-secondary)', textAlign: 'center' }}>
        {item.unit || '—'}
      </div>

      {/* Rate */}
      <div style={{ padding: '0 2px' }}>
        <input
          ref={el => registerRef(rowIdx, 2, el)}
          type="number" min="0" step="0.01"
          {...numProps('rate')}
        />
      </div>

      {/* Disc % */}
      <div style={{ padding: '0 2px' }}>
        <input
          ref={el => registerRef(rowIdx, 3, el)}
          type="number" min="0" max="100" step="0.01"
          {...numProps('discPct')}
          placeholder="0"
        />
      </div>

      {/* GST % */}
      <div style={{ fontSize: 11, color: 'var(--text-secondary)', textAlign: 'right', paddingRight: 6 }}>
        {item.gstPct ? `${item.gstPct}%` : '—'}
      </div>

      {/* Amount */}
      <div style={{
        textAlign: 'right', fontSize: 13, fontFamily: 'monospace',
        fontWeight: 600, color: '#111844', paddingRight: 8,
      }}>
        {item.qty && item.rate ? formatINR(calc.lineTotal) : '—'}
      </div>

      {/* Delete */}
      <div style={{ textAlign: 'center' }}>
        <button
          onClick={() => onDelete(item.id)}
          tabIndex={0}
          style={{
            opacity: hovered ? 1 : 0,
            transition: 'opacity 150ms',
            background: 'transparent', border: 'none', cursor: 'pointer',
            color: '#DC2626', padding: 4, borderRadius: 4,
          }}
          title="Delete row (press Delete)"
        >
          <Trash2 size={13} />
        </button>
      </div>
    </div>
  );
}

/* ── Main Items Table ── */
export default function ItemsTable({ retail = false, items, placeOfSupply, type = 'SALES', onUpdate, onDelete, onAdd }) {
  const cellRefs = useRef({});

  function registerRef(rowIdx, colIdx, el) {
    cellRefs.current[`${rowIdx}-${colIdx}`] = el;
  }

  function focusCell(rowIdx, colIdx) {
    cellRefs.current[`${rowIdx}-${colIdx}`]?.focus();
  }

  // Custom Tab navigation within the table
  function onCellKey(e, rowIdx, colIdx) {
    const COLS = 4; // 0:product, 1:qty, 2:rate, 3:discPct
    if (e.key === 'Tab') {
      e.preventDefault();
      if (!e.shiftKey) {
        if (colIdx < COLS - 1) {
          focusCell(rowIdx, colIdx + 1);
        } else if (rowIdx < items.length - 1) {
          focusCell(rowIdx + 1, 0);
        } else {
          onAdd();
          setTimeout(() => focusCell(items.length, 0), 50);
        }
      } else {
        if (colIdx > 0) {
          focusCell(rowIdx, colIdx - 1);
        } else if (rowIdx > 0) {
          focusCell(rowIdx - 1, COLS - 1);
        }
      }
    } else if (e.key === 'ArrowDown' && colIdx > 0) {
      e.preventDefault();
      if (rowIdx < items.length - 1) focusCell(rowIdx + 1, colIdx);
    } else if (e.key === 'ArrowUp' && colIdx > 0) {
      e.preventDefault();
      if (rowIdx > 0) focusCell(rowIdx - 1, colIdx);
    }
  }

  return (
    <div className="invoice-items" style={{
      background: 'var(--card-bg, #ffffff)',
      border: '1px solid var(--card-border, #E8EAED)',
      borderRadius: 10,
      overflow: 'visible',
      boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
    }}>
      {/* Card header */}
      <div style={{
        padding: '11px 16px',
        borderBottom: '1px solid var(--card-border, #E8EAED)',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      }}>
        <span style={{ fontSize: 14, fontWeight: 600, color: '#111844' }}>{retail ? 'What are you selling?' : 'Items'}</span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'var(--text-secondary)' }}>
          Press <kbd className="kbd">A</kbd> to add item
        </div>
      </div>

      {/* Column headers */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: COL_WIDTHS.join(' '),
        background: 'var(--section-bg, #F7F8FA)',
        borderBottom: '1px solid var(--card-border, #E8EAED)',
        padding: '0 0',
      }}>
        {(type === 'PURCHASE' ? COL_LABELS_PURCHASE : COL_LABELS_SALES).map((label, i) => (
          <div key={i} style={{
            padding: '8px 4px', fontSize: 11, fontWeight: 600,
            textTransform: 'uppercase', letterSpacing: '0.01em',
            color: 'var(--text-secondary)',
            textAlign: i >= 3 && i !== 1 ? 'right' : 'left',
          }}>
            {i === 0 ? <span style={{ textAlign: 'center', display: 'block' }}>#</span> : label}
          </div>
        ))}
      </div>

      {/* Rows */}
      {items.map((item, rowIdx) => (
        <ItemRow
          key={item.id}
          retail={retail}
          item={item}
          rowIdx={rowIdx}
          placeOfSupply={placeOfSupply}
          type={type}
          onUpdate={onUpdate}
          onDelete={onDelete}
          registerRef={registerRef}
          onCellKey={onCellKey}
        />
      ))}

      {/* Add item row */}
      <button
        onClick={() => {
          onAdd();
          requestAnimationFrame(() => focusCell(items.length, 0));
        }}
        style={{
          width: '100%', height: 42,
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
          border: 'none', borderTop: '1px dashed var(--card-border, #E8EAED)',
          background: 'transparent', cursor: 'pointer',
          color: 'var(--text-secondary)', fontSize: 13, fontWeight: 500,
          transition: 'background 150ms',
        }}
        onMouseEnter={e => e.currentTarget.style.background = 'var(--section-bg, #F7F8FA)'}
        onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
      >
        <Plus size={14} />
        Add Item
        <kbd className="kbd" style={{ fontSize: 10 }}>A</kbd>
      </button>
    </div>
  );
}
