'use client';

import { useEffect } from 'react';
import { X } from 'lucide-react';

const HELP_SECTIONS = [
  {
    title: 'Global',
    rows: [
      { key: 'Ctrl+K', action: 'Open command palette' },
      { key: 'Ctrl+B', action: 'Toggle sidebar expand / collapse' },
      { key: '?',      action: 'Show this help' },
    ],
  },
  {
    title: 'Quick Actions',
    rows: [
      { key: 'Alt+N', action: 'New Sales Invoice' },
      { key: 'Ctrl+P', action: 'New Purchase Invoice' },
      { key: 'Ctrl+R', action: 'New Receipt Entry' },
      { key: 'Ctrl+M', action: 'New Payment Entry' },
      { key: 'Ctrl+D', action: 'Day Book' },
      { key: 'Ctrl+O', action: 'Outstanding Report' },
    ],
  },
  {
    title: 'Navigate to Section',
    rows: [
      { key: 'Alt+1', action: 'Dashboard' },
      { key: 'Alt+2', action: 'Sales & Purchase' },
      { key: 'Alt+3', action: 'Cash & Bank' },
      { key: 'Alt+4', action: 'Journal' },
      { key: 'Alt+5', action: 'Parties & Accounts' },
      { key: 'Alt+6', action: 'Stock' },
      { key: 'Alt+7', action: 'Reports' },
      { key: 'Alt+8', action: 'Settings' },
    ],
  },
  {
    title: 'Inside Section (when open)',
    rows: [
      { key: '1 – 9', action: 'Jump to item by number' },
      { key: '↑  ↓',  action: 'Navigate items' },
      { key: 'Enter', action: 'Open selected item' },
      { key: '→',     action: 'Expand current section' },
      { key: '←',     action: 'Collapse current section' },
      { key: 'Esc',   action: 'Close section / Go back' },
    ],
  },
];

export default function ShortcutHelp({ open, onClose }) {
  // Close on Escape
  useEffect(() => {
    if (!open) return;
    function onKey(e) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <>
      {/* Overlay */}
      <div
        className="fixed inset-0 z-50"
        style={{ background: 'rgba(0,0,0,0.45)' }}
        onClick={onClose}
      />

      {/* Modal */}
      <div
        className="fixed z-50 left-1/2 -translate-x-1/2"
        style={{
          top: '10vh',
          width: 560,
          maxWidth: 'calc(100vw - 32px)',
          maxHeight: '80vh',
          background: 'var(--palette-bg, #ffffff)',
          borderRadius: 12,
          boxShadow: '0 20px 48px rgba(0,0,0,0.18)',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
        }}
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className="flex items-center justify-between px-6 py-4"
          style={{ borderBottom: '1px solid var(--palette-border, #E8EAED)', flexShrink: 0 }}
        >
          <div>
            <div style={{ fontSize: 15, fontWeight: 600, color: 'var(--palette-text, #0A0A0A)' }}>
              Keyboard Shortcuts
            </div>
            <div style={{ fontSize: 12, color: '#9CA3AF', marginTop: 2 }}>
              All shortcuts work from anywhere in the app
            </div>
          </div>
          <button
            onClick={onClose}
            className="flex items-center justify-center rounded-[6px] transition-colors"
            style={{
              width: 32, height: 32,
              color: '#9CA3AF',
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
            }}
            onMouseEnter={e => e.currentTarget.style.background = 'var(--palette-hover, #F7F8FA)'}
            onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
          >
            <X size={16} />
          </button>
        </div>

        {/* Body */}
        <div className="overflow-y-auto flex-1 p-6" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
          {HELP_SECTIONS.map(section => (
            <div key={section.title}>
              {/* Section label */}
              <div
                style={{
                  fontSize: 10,
                  fontWeight: 600,
                  textTransform: 'uppercase',
                  letterSpacing: '0.1em',
                  color: '#9CA3AF',
                  marginBottom: 10,
                }}
              >
                {section.title}
              </div>

              {/* Rows */}
              <div className="flex flex-col gap-2">
                {section.rows.map(row => (
                  <div
                    key={row.key}
                    className="flex items-center justify-between gap-4"
                  >
                    <span style={{ fontSize: 12, color: 'var(--palette-text, #0A0A0A)' }}>
                      {row.action}
                    </span>
                    <kbd className="kbd flex-shrink-0">{row.key}</kbd>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div
          className="px-6 py-3 flex items-center justify-between"
          style={{
            borderTop: '1px solid var(--palette-border, #E8EAED)',
            flexShrink: 0,
          }}
        >
          <span style={{ fontSize: 11, color: '#9CA3AF' }}>
            Press <kbd className="kbd">?</kbd> anywhere to open this panel
          </span>
          <button
            onClick={onClose}
            style={{
              fontSize: 12,
              color: '#111844',
              fontWeight: 500,
              background: 'none',
              border: 'none',
              cursor: 'pointer',
            }}
          >
            Close
          </button>
        </div>
      </div>
    </>
  );
}
