'use client';

import { demoFetch } from '@/lib/demo/request';

import { useState, useRef, useEffect, useCallback } from 'react';
import { Search, X, AlertCircle, CheckCircle, Loader2 } from 'lucide-react';
import { formatINRInt } from './utils';

const inputStyle = {
  height: 44,
  padding: '0 14px 0 40px',
  border: '1px solid var(--card-border)',
  borderRadius: 8,
  fontSize: 14,
  width: '100%',
  outline: 'none',
  background: 'var(--card-bg, #fff)',
  color: 'var(--text-primary, #0A0A0A)',
  boxSizing: 'border-box',
  transition: 'border 150ms, box-shadow 150ms',
};

/** Map an Organisation record from the API to the shape used by the form */
function mapOrg(org) {
  return {
    id: org.id,                        // organisation_id
    party_id: org.party?.id ?? null,   // party_id
    name: org.legal_name || org.name,
    gstin: org.gstin || '',
    stateCode: org.state_code || '',
    stateName: org.state || '',
    address: org.address || '',
    pincode: org.pincode || '',
    phone: org.party?.phone || '',
    outstanding: Number(org.outstanding) || 0,
    creditLimit: Number(org.credit_limit) || 0,
  };
}

export default function PartySearch({ party, onSelect, onClear, placeholder, onAddNew, autoFocus }) {
  const DEFAULT_PH = 'Search organisation name or GSTIN...';

  const [query, setQuery]       = useState('');
  const [open, setOpen]         = useState(false);
  const [hiIdx, setHiIdx]       = useState(0);
  const [results, setResults]   = useState([]);
  const [loading, setLoading]   = useState(false);
  const inputRef                = useRef(null);
  const containerRef            = useRef(null);
  const debounceRef             = useRef(null);

  // Debounced search
  const search = useCallback((q) => {
    clearTimeout(debounceRef.current);
    if (!q.trim()) { setResults([]); setLoading(false); return; }
    setLoading(true);
    debounceRef.current = setTimeout(async () => {
      try {
        const res = await demoFetch(`/api/parties/search?q=${encodeURIComponent(q)}`);
        const data = await res.json();
        if (data.success) {
          setResults((data.data || []).map(mapOrg));
        } else {
          setResults([]);
        }
      } catch {
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 250);
  }, []);

  useEffect(() => { search(query); }, [query, search]);

  // Close on outside click
  useEffect(() => {
    function onDown(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, []);

  function handleKey(e) {
    const itemCount = results.length + 1; // +1 for "Add New"
    if (e.key === 'ArrowDown') { e.preventDefault(); if (!open) { setOpen(true); return; } setHiIdx(i => Math.min(i + 1, itemCount - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setHiIdx(i => Math.max(i - 1, 0)); }
    else if (e.key === 'Enter' && open) {
      e.preventDefault();
      if (hiIdx < results.length) selectParty(results[hiIdx]);
      else if (hiIdx === results.length && onAddNew) {
        setOpen(false);
        onAddNew();
      }
    }
    else if (e.key === 'Escape') { setOpen(false); }
  }

  function selectParty(p) {
    onSelect(p);
    setOpen(false);
    setQuery('');
    setResults([]);
  }

  if (party) {
    const creditAvail = party.creditLimit - party.outstanding;
    return (
      <div style={{
        background: 'var(--section-bg, #F7F8FA)',
        border: '1px solid var(--card-border, #E8EAED)',
        borderRadius: 8,
        padding: '12px 14px',
        position: 'relative',
      }}>
        <button
          onClick={onClear}
          style={{
            position: 'absolute', top: 10, right: 10,
            background: 'transparent', border: 'none', cursor: 'pointer',
            color: '#9CA3AF', padding: 4, borderRadius: 4,
          }}
          title="Clear selection"
        >
          <X size={14} />
        </button>

        <div style={{ fontSize: 14, fontWeight: 600, color: '#111844', marginBottom: 4 }}>
          {party.name}
        </div>
        <div style={{ fontSize: 12, color: '#6B7280', fontFamily: 'monospace', marginBottom: 2 }}>
          GSTIN: {party.gstin || 'N/A'}
        </div>
        <div style={{ fontSize: 12, color: '#6B7280', marginBottom: 2 }}>
          {party.address}{party.stateName ? `, ${party.stateName}` : ''}{party.pincode ? ` — ${party.pincode}` : ''}
        </div>
        {party.phone && (
          <div style={{ fontSize: 12, color: '#6B7280', marginBottom: 2 }}>
            📞 {party.phone}
          </div>
        )}
        <div style={{ display: 'flex', gap: 20, marginTop: 8 }}>
          <span style={{ fontSize: 12, color: creditAvail >= 0 ? '#16A34A' : '#DC2626' }}>
            Credit: {formatINRInt(creditAvail)} available
          </span>
          <span style={{ fontSize: 12, color: party.outstanding > 0 ? '#D97706' : '#16A34A' }}>
            Outstanding: {formatINRInt(party.outstanding)}
          </span>
        </div>
      </div>
    );
  }

  return (
    <div ref={containerRef} style={{ position: 'relative' }}>
      {/* Search input */}
      <div style={{ position: 'relative' }}>
        {loading ? (
          <Loader2 size={16} style={{
            position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)',
            color: '#9CA3AF', pointerEvents: 'none', animation: 'spin 1s linear infinite',
          }} />
        ) : (
          <Search size={16} style={{
            position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)',
            color: '#9CA3AF', pointerEvents: 'none',
          }} />
        )}
        <input
          ref={inputRef}
          value={query}
          onChange={e => { setQuery(e.target.value); setOpen(true); setHiIdx(0); }}
          onFocus={() => setOpen(Boolean(query.trim()))}
          onClick={() => setOpen(true)}
          onKeyDown={handleKey}
          placeholder={placeholder || DEFAULT_PH}
          style={inputStyle}
          autoFocus={autoFocus}
          onMouseEnter={e => e.currentTarget.style.borderColor = '#D1D5DB'}
          onMouseLeave={e => { if (document.activeElement !== e.currentTarget) e.currentTarget.style.borderColor = '#E8EAED'; }}
        />
      </div>

      {/* Dropdown */}
      {open && (
        <div style={{
          position: 'absolute', top: '100%', left: 0, right: 0, zIndex: 100,
          marginTop: 4, background: 'var(--card-bg, #fff)',
          border: '1px solid var(--card-border, #E8EAED)',
          borderRadius: 8, boxShadow: '0 8px 24px rgba(0,0,0,0.1)',
          overflow: 'hidden',
          maxHeight: 280, overflowY: 'auto',
        }}>
          {!query.trim() && (
            <div style={{ padding: '16px', fontSize: 13, color: '#9CA3AF', textAlign: 'center' }}>
              Type to search for a party…
            </div>
          )}
          {query.trim() && !loading && results.length === 0 && (
            <div style={{ padding: '16px', fontSize: 13, color: '#9CA3AF', textAlign: 'center' }}>
              No parties found for "{query}"
            </div>
          )}
          {results.map((p, idx) => {
            const isHi = idx === hiIdx;
            return (
              <div
                key={p.id}
                onClick={() => selectParty(p)}
                onMouseEnter={() => setHiIdx(idx)}
                style={{
                  padding: '10px 14px',
                  cursor: 'pointer',
                  borderBottom: '1px solid var(--card-border, #E8EAED)',
                  background: isHi ? 'var(--section-bg, #F7F8FA)' : 'transparent',
                  borderLeft: isHi ? '2px solid #111844' : '2px solid transparent',
                }}
              >
                <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-primary, #0A0A0A)', marginBottom: 2 }}>
                  {p.name}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: 11, color: '#6B7280', fontFamily: 'monospace' }}>
                    {p.gstin || 'No GSTIN'} · {p.stateName || 'Unknown state'}
                  </span>
                  <span style={{
                    fontSize: 11, display: 'flex', alignItems: 'center', gap: 3,
                    color: p.outstanding > 0 ? '#D97706' : '#16A34A',
                  }}>
                    {p.outstanding > 0
                      ? <><AlertCircle size={10} /> Outstanding: {formatINRInt(p.outstanding)}</>
                      : <><CheckCircle size={10} /> Clear</>
                    }
                  </span>
                </div>
              </div>
            );
          })}
          {/* Add new */}
          <div
            onClick={() => {
              if (onAddNew) {
                setOpen(false);
                onAddNew();
              }
            }}
            onMouseEnter={() => setHiIdx(results.length)}
            style={{
              padding: '10px 14px',
              cursor: 'pointer',
              background: hiIdx === results.length ? 'var(--section-bg, #F7F8FA)' : 'transparent',
              color: '#4B5694',
              fontSize: 13,
              fontWeight: 500,
              display: 'flex',
              alignItems: 'center',
              gap: 6,
            }}
          >
            + Add New Organisation
          </div>
        </div>
      )}
      <style>{`@keyframes spin { from { transform: translateY(-50%) rotate(0deg); } to { transform: translateY(-50%) rotate(360deg); } }`}</style>
    </div>
  );
}
