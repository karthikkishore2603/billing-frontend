'use client';

import { demoFetch } from '@/lib/demo/request';

import { useState, useEffect } from 'react';

export default function DataPathWidget() {
  const [dbPath, setDbPath] = useState('');
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    demoFetch('/api/setup')
      .then(r => r.json())
      .then(d => { if (d.dbPath) setDbPath(d.dbPath); })
      .catch(() => {});
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!dbPath) return;
    setLoading(true);
    setError('');
    try {
      const res = await demoFetch('/api/setup/data-path', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dbPath })
      });
      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.error || 'Failed');
      }
      setEditing(false);
      window.location.reload(); // Reload to apply the new path everywhere
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (!editing) {
    return (
      <div 
        onClick={() => setEditing(true)}
        style={{ background: 'rgba(255,255,255,0.9)', padding: '6px 12px', borderRadius: 4, fontSize: 12, color: '#4B5563', cursor: 'pointer', border: '1px solid #E5E7EB', display: 'flex', alignItems: 'center', gap: 6, boxShadow: '0 2px 4px rgba(0,0,0,0.05)' }}
        title="Click to change Data Path"
      >
        <span style={{ fontWeight: 600 }}>Directory:</span> 
        <span style={{ fontFamily: 'monospace' }}>{dbPath || 'Loading...'}</span>
      </div>
    );
  }

  return (
    <form onSubmit={handleSave} style={{ background: 'white', padding: '12px', borderRadius: 6, border: '1px solid #D1D5DB', display: 'flex', flexDirection: 'column', gap: 8, boxShadow: '0 4px 6px rgba(0,0,0,0.1)', width: 300 }}>
      <label style={{ fontSize: 12, fontWeight: 600, color: '#374151' }}>Configure Data Path</label>
      <input 
        type="text" 
        value={dbPath} 
        onChange={e => setDbPath(e.target.value)} 
        autoFocus
        style={{ width: '100%', padding: '6px 8px', fontSize: 12, fontFamily: 'monospace', border: '1px solid #D1D5DB', borderRadius: 4, outline: 'none' }}
      />
      {error && <div style={{ color: '#DC2626', fontSize: 11 }}>{error}</div>}
      <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
        <button type="button" onClick={() => setEditing(false)} disabled={loading} style={{ padding: '4px 8px', fontSize: 11, cursor: 'pointer', border: '1px solid #D1D5DB', background: 'white', borderRadius: 4 }}>Cancel</button>
        <button type="submit" disabled={loading} style={{ padding: '4px 12px', fontSize: 11, cursor: 'pointer', border: 'none', background: '#4B5694', color: 'white', borderRadius: 4 }}>{loading ? 'Wait...' : 'Save'}</button>
      </div>
    </form>
  );
}
