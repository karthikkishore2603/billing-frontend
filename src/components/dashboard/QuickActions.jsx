'use client';

import { useRouter } from 'next/navigation';
import { Plus, ArrowUpRight } from 'lucide-react';

const ACTIONS = [
  {
    label: 'New Sales Invoice',
    shortcut: 'Alt+N',
    icon: Plus,
    href: '/sales/invoice/new',
    style: 'primary',
  },
  {
    label: 'New Receipt Entry',
    shortcut: 'Ctrl+R',
    icon: Plus,
    href: '/cash/receipt/new',
    style: 'secondary',
  },
  {
    label: 'View Outstanding',
    shortcut: 'Ctrl+O',
    icon: ArrowUpRight,
    href: '/reports/outstanding',
    style: 'ghost',
  },
];

const BTN_STYLES = {
  primary: {
    background: '#111844',
    color: '#ffffff',
    border: '1px solid #111844',
    hoverBg: '#4B5694',
    hoverBorder: '#4B5694',
  },
  secondary: {
    background: 'transparent',
    color: '#111844',
    border: '1px solid #111844',
    hoverBg: 'var(--section-bg, #F7F8FA)',
    hoverBorder: '#111844',
  },
  ghost: {
    background: 'transparent',
    color: 'var(--text-secondary, #6B7280)',
    border: '1px solid var(--card-border, #E8EAED)',
    hoverBg: 'var(--section-bg, #F7F8FA)',
    hoverBorder: 'var(--card-border, #E8EAED)',
  },
};

function ActionButton({ action }) {
  const router = useRouter();
  const Icon = action.icon;
  const s = BTN_STYLES[action.style];

  return (
    <button
      onClick={() => router.push(action.href)}
      style={{
        width: '100%',
        height: 40,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 14px',
        background: s.background,
        color: s.color,
        border: s.border,
        borderRadius: 6,
        cursor: 'pointer',
        fontSize: 13,
        fontWeight: 500,
        transition: 'all 150ms ease',
        gap: 8,
      }}
      onMouseEnter={e => {
        e.currentTarget.style.background = s.hoverBg;
        e.currentTarget.style.borderColor = s.hoverBorder.replace('1px solid ', '');
      }}
      onMouseLeave={e => {
        e.currentTarget.style.background = s.background;
        e.currentTarget.style.borderColor = s.border.replace('1px solid ', '');
      }}
    >
      <span style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
        <Icon size={14} />
        {action.label}
      </span>
      <kbd className="kbd" style={{
        color: action.style === 'primary' ? 'rgba(255,255,255,0.6)' : undefined,
        background: action.style === 'primary' ? 'rgba(255,255,255,0.12)' : undefined,
        border: action.style === 'primary' ? '1px solid rgba(255,255,255,0.2)' : undefined,
      }}>
        {action.shortcut}
      </kbd>
    </button>
  );
}

export default function QuickActions() {
  return (
    <div style={{
      background: 'var(--card-bg, #ffffff)',
      border: '1px solid var(--card-border, #E8EAED)',
      borderRadius: 10,
      padding: 20,
      boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
    }}>
      <div style={{ fontSize: 14, fontWeight: 600, color: '#111844', marginBottom: 14 }}>
        Quick Actions
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {ACTIONS.map(action => <ActionButton key={action.label} action={action} />)}
      </div>
    </div>
  );
}
