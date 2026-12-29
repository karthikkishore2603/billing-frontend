'use client';

import { useState, useEffect } from 'react';

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good Morning';
  if (h < 17) return 'Good Afternoon';
  return 'Good Evening';
}

export default function GreetingBar({ children }) {
  const [now, setNow] = useState(null);

  useEffect(() => {
    setNow(new Date());
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const dateStr = now
    ? now.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
    : '';
  const timeStr = now
    ? now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true }).toUpperCase()
    : '';

  return (
    <div
      style={{
        minHeight: 68, gap: 12, flexWrap: 'wrap',
        background: 'var(--card-bg, #ffffff)',
        borderBottom: '1px solid var(--card-border, #E8EAED)',
        padding: '10px 24px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexShrink: 0,
      }}
    >
      {/* Left */}
      <div>
        <div style={{ fontSize: 18, fontWeight: 600, color: 'var(--text-primary)', lineHeight: 1.2 }}>
          {now ? `${getGreeting()}, Admin` : 'KBillings'}
        </div>
        <div style={{ fontSize: 12, color: 'var(--text-secondary, #6B7280)', marginTop: 1 }}>
          Here&apos;s what&apos;s happening today
        </div>
      </div>

      {/* Right */}
      {now && (
        <div style={{ textAlign: 'right', marginLeft: 'auto' }}>
          <div style={{ fontSize: 13, color: 'var(--text-secondary, #6B7280)' }}>{dateStr}</div>
          <div style={{ fontSize: 13, color: 'var(--text-primary)', fontWeight: 500 }}>{timeStr}</div>
        </div>
      )}
      {children}
    </div>
  );
}
