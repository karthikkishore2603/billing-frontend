'use client';

export default function SettingsLayout({ children }) {
  return (
    <div style={{ height: '100%', overflow: 'auto', background: 'var(--card-bg)' }}>
      {children}
    </div>
  );
}
