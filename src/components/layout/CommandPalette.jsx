'use client';

import { useEffect, useState, useRef, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { Search, Zap, Compass } from 'lucide-react';
import { NAV_SECTIONS, ALL_NAV_ITEMS } from '@/lib/navigation';

/* ── Static default groups shown when no query ── */
const QUICK_ACTIONS = [
  { label: 'New Sales Invoice',     href: '/sales/invoice/new',    shortcut: 'Alt+N' },
  { label: 'New Purchase Invoice',  href: '/purchase/invoice/new', shortcut: 'Ctrl+P' },
  { label: 'New Receipt Entry',     href: '/cash/receipt/new',     shortcut: 'Ctrl+R' },
  { label: 'New Payment Entry',     href: '/cash/payment/new',     shortcut: 'Ctrl+M' },
  { label: 'Day Book',              href: '/reports/daybook',      shortcut: 'Ctrl+D' },
  { label: 'Outstanding Report',    href: '/reports/outstanding',  shortcut: 'Ctrl+O' },
];

const NAVIGATE_SECTIONS = NAV_SECTIONS.map(s => ({
  label: s.label,
  href: s.href || `/${s.id}`,
  shortcut: s.shortcut,
}));

const DEFAULT_GROUPS = [
  { key: 'quick', title: 'Quick Actions', icon: Zap,     items: QUICK_ACTIONS },
  { key: 'nav',   title: 'Navigate',      icon: Compass, items: NAVIGATE_SECTIONS },
];

const ALL_DEFAULT_ITEMS = DEFAULT_GROUPS.flatMap(g => g.items);

/* ── Search across all nav items + default items ── */
function buildSearchResults(query) {
  const q = query.toLowerCase();
  // Deduplicate by href
  const seen = new Set();
  const results = [];

  // Search section-level
  NAV_SECTIONS.forEach(s => {
    if (s.label.toLowerCase().includes(q) && !seen.has(s.id)) {
      seen.add(s.id);
      results.push({ label: s.label, href: s.href || `/${s.id}`, shortcut: s.shortcut });
    }
  });

  // Search submenu items
  ALL_NAV_ITEMS.forEach(item => {
    if (item.label.toLowerCase().includes(q) && !seen.has(item.href)) {
      seen.add(item.href);
      results.push({ label: item.label, href: item.href, shortcut: item.shortcut, section: item.sectionLabel });
    }
  });

  return results;
}

/* ── Kbd pill ── */
function KbdPill({ label }) {
  if (!label) return null;
  return (
    <kbd style={{
      fontSize: 10,
      fontFamily: 'monospace',
      background: 'var(--palette-hover, #F7F8FA)',
      border: '1px solid var(--palette-border, #E8EAED)',
      borderRadius: 4,
      padding: '1px 6px',
      color: '#6B7280',
      flexShrink: 0,
      whiteSpace: 'nowrap',
    }}>
      {label}
    </kbd>
  );
}

/* ── Main component ── */
export default function CommandPalette({ open, onClose }) {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [highlightedIdx, setHighlightedIdx] = useState(0);
  const inputRef = useRef(null);

  /* Focus and reset on open */
  useEffect(() => {
    if (open) {
      setQuery('');
      setHighlightedIdx(0);
      setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [open]);

  /* Close on Escape */
  useEffect(() => {
    if (!open) return;
    function onKey(e) { if (e.key === 'Escape') onClose(); }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  /* Build result groups */
  const isSearching = query.trim().length > 0;
  const searchResults = useMemo(() =>
    isSearching ? buildSearchResults(query) : [],
  [query, isSearching]);

  const groups = isSearching
    ? [{ key: 'search', title: `Results for "${query}"`, items: searchResults }]
    : DEFAULT_GROUPS;

  const flatItems = groups.flatMap(g => g.items);
  const totalItems = flatItems.length;

  /* Arrow key + Enter navigation */
  useEffect(() => {
    if (!open) return;
    function onKey(e) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setHighlightedIdx(i => Math.min(i + 1, totalItems - 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setHighlightedIdx(i => Math.max(i - 1, 0));
      } else if (e.key === 'Enter') {
        e.preventDefault();
        const item = flatItems[highlightedIdx];
        if (item) navigate(item.href);
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, highlightedIdx, flatItems, totalItems]);

  /* Reset highlight when results change */
  useEffect(() => setHighlightedIdx(0), [isSearching, query]);

  function navigate(href) {
    router.push(href);
    onClose();
  }

  if (!open) return null;

  let globalIdx = 0;

  return (
    <>
      {/* Overlay */}
      <div
        className="fixed inset-0 z-50"
        style={{ background: 'rgba(0,0,0,0.42)' }}
        onClick={onClose}
      />

      {/* Modal */}
      <div
        className="fixed z-50 left-1/2 -translate-x-1/2"
        style={{
          top: '12vh',
          width: 580,
          maxWidth: 'calc(100vw - 32px)',
          maxHeight: '70vh',
          background: 'var(--palette-bg, #ffffff)',
          borderRadius: 12,
          boxShadow: '0 20px 60px rgba(0,0,0,0.18)',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
        }}
        onClick={e => e.stopPropagation()}
      >
        {/* Search row */}
        <div
          className="flex items-center gap-3 px-5"
          style={{
            height: 54,
            borderBottom: '1px solid var(--palette-border, #E8EAED)',
            flexShrink: 0,
          }}
        >
          <Search size={16} style={{ color: '#9CA3AF', flexShrink: 0 }} />
          <input
            ref={inputRef}
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Search anything… Sales, Parties, Reports, Settings"
            className="flex-1 bg-transparent outline-none"
            style={{ fontSize: 14, color: 'var(--palette-text, #0A0A0A)', border: 'none' }}
          />
          <kbd className="kbd flex-shrink-0">Esc</kbd>
        </div>

        {/* Results */}
        <div className="overflow-y-auto flex-1">
          {groups.map(group => {
            const Icon = group.icon;
            return (
              <div key={group.key} className="py-2">
                {/* Group header */}
                <div
                  className="flex items-center gap-2 px-5 py-1.5"
                  style={{ fontSize: 10, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.09em', color: '#9CA3AF' }}
                >
                  {Icon && <Icon size={11} />}
                  {group.title}
                </div>

                {/* Items */}
                {group.items.map(item => {
                  const idx = globalIdx++;
                  const isHighlighted = idx === highlightedIdx;
                  return (
                    <button
                      key={item.href + item.label}
                      onClick={() => navigate(item.href)}
                      onMouseEnter={() => setHighlightedIdx(idx)}
                      className="w-full text-left flex items-center justify-between transition-colors duration-75"
                      style={{
                        padding: '9px 20px',
                        background: isHighlighted ? 'var(--palette-hover, #F7F8FA)' : 'transparent',
                        color: 'var(--palette-text, #0A0A0A)',
                        border: 'none',
                        cursor: 'pointer',
                        gap: 8,
                      }}
                    >
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 1, flex: 1, minWidth: 0 }}>
                        <span style={{ fontSize: 13, fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {item.label}
                        </span>
                        {item.section && (
                          <span style={{ fontSize: 11, color: '#9CA3AF' }}>{item.section}</span>
                        )}
                      </div>
                      <KbdPill label={item.shortcut} />
                    </button>
                  );
                })}

                {/* Empty search result */}
                {isSearching && group.items.length === 0 && (
                  <div className="px-5 py-6 text-center" style={{ color: '#9CA3AF', fontSize: 13 }}>
                    No results for &quot;{query}&quot;
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div
          className="flex items-center justify-between px-5 py-2"
          style={{ borderTop: '1px solid var(--palette-border, #E8EAED)', flexShrink: 0 }}
        >
          <div className="flex items-center gap-3" style={{ fontSize: 11, color: '#9CA3AF' }}>
            <span><kbd className="kbd">↑↓</kbd> Navigate</span>
            <span><kbd className="kbd">↵</kbd> Open</span>
            <span><kbd className="kbd">Esc</kbd> Close</span>
          </div>
          <span style={{ fontSize: 11, color: '#9CA3AF' }}>
            {totalItems} result{totalItems !== 1 ? 's' : ''}
          </span>
        </div>
      </div>
    </>
  );
}
