'use client';

import { Sun, Moon, Building2, ChevronsUpDown } from 'lucide-react';
import { useTheme } from 'next-themes';
import { useEffect, useState } from 'react';
import { useCompany } from '@/context/CompanyContext';
import { formatFYName } from '@/lib/format';
import { Dropdown } from 'antd';
import { getSession, clearSession } from '@/lib/auth';

export default function TopBar({ onOpenSwitcher }) {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const { company, fy, loading: companyLoading } = useCompany();
  const [user, setUser] = useState(null);

  useEffect(() => {
    setMounted(true);
    setUser(getSession());
  }, []);

  const companyName = company?.name || '';
  const fyLabel = fy ? formatFYName(fy.from_date, fy.to_date) : '';

  return (
    <header
      className="flex items-center px-4 shrink-0"
      style={{
        height: 'var(--topbar-height)',
        background: 'var(--panel-bg)',
        backdropFilter: 'var(--panel-blur)',
        WebkitBackdropFilter: 'var(--panel-blur)',
        borderBottom: '1px solid var(--panel-border)',
        zIndex: 40,
        position: 'sticky',
        top: 0,
      }}
    >
      {/* ── Left: Logo or Breadcrumbs space ── */}
      <div className="flex-1 flex items-center gap-3">
        {/* We can place global breadcrumbs here later */}
      </div>

      {/* ── Center: Company switcher trigger (Pill) ── */}
      <div className="flex items-center justify-center">
        <button
          onClick={onOpenSwitcher}
          className="flex items-center gap-2 px-3 py-1.5 rounded-full transition-all"
          style={{
            background: 'var(--card-bg)',
            border: '1px solid var(--panel-border)',
            boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
            cursor: 'pointer',
          }}
          onMouseEnter={e => {
            e.currentTarget.style.background = 'var(--panel-hover)';
            e.currentTarget.style.transform = 'translateY(-1px)';
          }}
          onMouseLeave={e => {
            e.currentTarget.style.background = 'var(--card-bg)';
            e.currentTarget.style.transform = 'none';
          }}
        >
          <div
            className="flex items-center justify-center rounded-full"
            style={{ width: 24, height: 24, background: 'rgba(75,86,148,0.1)', color: '#4B5694' }}
          >
            <Building2 size={12} />
          </div>
          
          <div className="flex flex-col items-start text-left">
            <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', lineHeight: 1.1 }}>
              {companyLoading ? 'Loading…' : (companyName || 'KBillings')}
            </span>
            {fyLabel && (
              <span style={{ fontSize: 10, color: 'var(--text-secondary)', fontWeight: 500, lineHeight: 1.1 }}>
                {fyLabel}
              </span>
            )}
          </div>

          <ChevronsUpDown size={14} style={{ color: 'var(--text-muted)', marginLeft: 4 }} />
        </button>
      </div>

      {/* ── Right: Theme toggle + User ── */}
      <div className="flex-1 flex items-center justify-end gap-3">
        {mounted && (
          <button
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            className="flex items-center justify-center rounded-full transition-colors"
            style={{ width: 32, height: 32, color: 'var(--text-secondary)', background: 'transparent' }}
            onMouseEnter={e => e.currentTarget.style.background = 'var(--panel-hover)'}
            onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
            title={theme === 'dark' ? 'Switch to light' : 'Switch to dark'}
          >
            {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
          </button>
        )}
        <div style={{ width: 1, height: 16, background: 'var(--panel-border)' }} />
        
        <Dropdown
          menu={{
            items: [
              { key: 'profile', label: 'Profile' },
              { key: 'password', label: 'Change Password' },
              { type: 'divider' },
              { key: 'logout', label: 'Sign Out', danger: true, onClick: clearSession },
            ],
          }}
          trigger={['click']}
          placement="bottomRight"
        >
          <div
            className="flex items-center gap-2 cursor-pointer rounded-full transition-colors"
            style={{ padding: '4px 8px 4px 4px' }}
            onMouseEnter={e => e.currentTarget.style.background = 'var(--panel-hover)'}
            onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
          >
            <div
              className="flex items-center justify-center rounded-full shadow-sm"
              style={{ width: 28, height: 28, background: '#111844', color: '#ffffff', fontSize: 11, fontWeight: 600 }}
            >
              {user?.name ? user.name.substring(0, 2).toUpperCase() : 'AD'}
            </div>
            <span style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-primary)' }}>{user?.name || 'Admin'}</span>
          </div>
        </Dropdown>
      </div>
    </header>
  );
}
