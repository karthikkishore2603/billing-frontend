'use client';

import { HelpCircle } from 'lucide-react';

const HINTS = [
  { key: 'Ctrl+K',   action: 'Search' },
  { key: 'Alt+1-8',  action: 'Navigate' },
  { key: 'Alt+N',   action: 'New Invoice' },
  { key: 'Ctrl+B',   action: 'Sidebar' },
  { key: 'Esc',      action: 'Back' },
];

export default function StatusBar({ sidebarWidth = 52, onHelpOpen }) {
  return (
    <div
      className="fixed bottom-0 right-0 z-40 items-center gap-3 px-4 md:flex hidden"
      style={{
        left: sidebarWidth,
        height: 32,
        background: 'var(--card-bg)',
        overflowX: 'auto', whiteSpace: 'nowrap',
        borderTop: '1px solid var(--card-border)',
        transition: 'left 250ms cubic-bezier(0.4, 0, 0.2, 1)',
      }}
    >
      {/* Shortcut hints */}
      {HINTS.map((hint, i) => (
        <span key={hint.key} className="flex items-center gap-1.5">
          {i > 0 && (
            <span
              className="flex-shrink-0"
              style={{ width: 1, height: 12, background: 'var(--statusbar-border, #E8EAED)', marginRight: 6 }}
            />
          )}
          <kbd className="kbd">{hint.key}</kbd>
          <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{hint.action}</span>
        </span>
      ))}

      {/* Spacer */}
      <div className="flex-1" />

      {/* ? Help button */}
      <button
        onClick={onHelpOpen}
        className="flex items-center gap-1.5 rounded transition-colors duration-150"
        style={{
          padding: '0 6px',
          height: 22,
          border: '1px solid var(--statusbar-border, #E8EAED)',
          background: 'transparent',
          color: 'var(--text-secondary)',
          fontSize: 12,
          cursor: 'pointer',
          borderRadius: 4,
        }}
        onMouseEnter={e => {
          e.currentTarget.style.background = 'var(--statusbar-border, #E8EAED)';
          e.currentTarget.style.color = '#111844';
        }}
        onMouseLeave={e => {
          e.currentTarget.style.background = 'transparent';
          e.currentTarget.style.color = 'var(--text-secondary)';
        }}
        title="Keyboard shortcuts (?)"
      >
        <HelpCircle size={11} />
        <span>Shortcuts</span>
      </button>
    </div>
  );
}
