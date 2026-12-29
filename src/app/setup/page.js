'use client';

import { demoFetch } from '@/lib/demo/request';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useFormNavigation } from '@/hooks/useFormNavigation';
import { setSession } from '@/lib/auth';

export default function SetupPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [isCheckingSetup, setIsCheckingSetup] = useState(true);

  useEffect(() => {
    demoFetch('/api/setup')
      .then(res => res.json())
      .then(data => {
        if (data.setupRequired === false) {
          router.replace('/login');
        } else {
          setIsCheckingSetup(false);
        }
      })
      .catch(err => {
        console.error('Setup check error:', err);
        setIsCheckingSetup(false);
      });
  }, [router]);

  const [company, setCompany] = useState({
    name: '',
    state: 'Tamil Nadu',
    gstin: '',
    phone: '',
  });

  const [user, setUser] = useState({
    name: '',
    username: '',
    password: '',
    confirm_password: '',
  });

  const handleNext = () => setStep(s => s + 1);
  const handleBack = () => setStep(s => s - 1);

  const step2Ref = useRef(null);
  useFormNavigation(step2Ref, () => {
    if (step === 2 && company.name && company.state) handleNext();
  });

  const step3Ref = useRef(null);
  useFormNavigation(step3Ref, () => {
    if (step === 3 && !loading && user.name && user.username && user.password && user.confirm_password) handleSubmit();
  });

  const handleSubmit = async () => {
    if (user.password !== user.confirm_password) {
      setError('Passwords do not match');
      return;
    }
    setError('');
    setLoading(true);

    try {
      const res = await demoFetch('/api/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ company, user }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to setup');

      // Setup successful, set session and redirect
      setSession(data.data.session);
      window.location.href = '/';
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  };

  const renderStep1 = () => (
    <div style={{ textAlign: 'center' }}>
      <div style={{ width: 64, height: 64, background: '#111844', borderRadius: '50%', margin: '0 auto 24px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#EAE0CF', fontWeight: 800, fontSize: 24 }}>
        KB
      </div>
      <h2 style={{ fontSize: 24, fontWeight: 600, color: '#111844', marginBottom: 8 }}>Welcome to KBillings</h2>
      <p style={{ color: '#6B7280', marginBottom: 32 }}>Let's set up your business in 3 easy steps</p>
      <button 
        onClick={handleNext}
        style={{ width: '100%', padding: '12px', background: '#4B5694', color: '#fff', border: 'none', borderRadius: 6, fontWeight: 600, cursor: 'pointer' }}
      >
        Get Started
      </button>
    </div>
  );

  const renderStep2 = () => (
    <div ref={step2Ref}>
      <h2 style={{ fontSize: 20, fontWeight: 600, color: '#111844', marginBottom: 24 }}>Company Details</h2>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div>
          <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: '#4B5563', marginBottom: 6 }}>Business Name *</label>
          <input 
            type="text" value={company.name} onChange={e => setCompany({...company, name: e.target.value})}
            style={{ width: '100%', padding: '10px 12px', border: '1px solid #D1D5DB', borderRadius: 6, outline: 'none' }}
          />
        </div>
        <div>
          <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: '#4B5563', marginBottom: 6 }}>State *</label>
          <input 
            type="text" value={company.state} onChange={e => setCompany({...company, state: e.target.value})}
            style={{ width: '100%', padding: '10px 12px', border: '1px solid #D1D5DB', borderRadius: 6, outline: 'none' }}
          />
        </div>
        <div>
          <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: '#4B5563', marginBottom: 6 }}>GSTIN (Optional)</label>
          <input 
            type="text" value={company.gstin} onChange={e => setCompany({...company, gstin: e.target.value.toUpperCase()})} maxLength={15}
            style={{ width: '100%', padding: '10px 12px', border: '1px solid #D1D5DB', borderRadius: 6, outline: 'none', textTransform: 'uppercase' }}
          />
        </div>
        <div>
          <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: '#4B5563', marginBottom: 6 }}>Phone</label>
          <input 
            type="text" value={company.phone} onChange={e => setCompany({...company, phone: e.target.value})}
            style={{ width: '100%', padding: '10px 12px', border: '1px solid #D1D5DB', borderRadius: 6, outline: 'none' }}
          />
        </div>
      </div>
      <div style={{ display: 'flex', gap: 12, marginTop: 32 }}>
        <button onClick={handleBack} style={{ flex: 1, padding: '12px', background: '#F3F4F6', color: '#4B5563', border: 'none', borderRadius: 6, fontWeight: 600, cursor: 'pointer' }}>Back</button>
        <button 
          onClick={handleNext} disabled={!company.name || !company.state}
          style={{ flex: 2, padding: '12px', background: !company.name || !company.state ? '#9CA3AF' : '#4B5694', color: '#fff', border: 'none', borderRadius: 6, fontWeight: 600, cursor: !company.name || !company.state ? 'not-allowed' : 'pointer' }}
        >
          Next
        </button>
      </div>
    </div>
  );

  const renderStep3 = () => (
    <div ref={step3Ref}>
      <h2 style={{ fontSize: 20, fontWeight: 600, color: '#111844', marginBottom: 24 }}>Admin User</h2>
      {error && <div style={{ padding: 12, background: '#FEF2F2', color: '#B91C1C', borderRadius: 6, fontSize: 13, marginBottom: 16 }}>{error}</div>}
      
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div>
          <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: '#4B5563', marginBottom: 6 }}>Your Name *</label>
          <input 
            type="text" value={user.name} onChange={e => setUser({...user, name: e.target.value})}
            style={{ width: '100%', padding: '10px 12px', border: '1px solid #D1D5DB', borderRadius: 6, outline: 'none' }}
          />
        </div>
        <div>
          <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: '#4B5563', marginBottom: 6 }}>Username *</label>
          <input 
            type="text" value={user.username} onChange={e => setUser({...user, username: e.target.value.toLowerCase()})}
            style={{ width: '100%', padding: '10px 12px', border: '1px solid #D1D5DB', borderRadius: 6, outline: 'none' }}
          />
        </div>
        <div>
          <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: '#4B5563', marginBottom: 6 }}>Password *</label>
          <input 
            type="password" value={user.password} onChange={e => setUser({...user, password: e.target.value})}
            style={{ width: '100%', padding: '10px 12px', border: '1px solid #D1D5DB', borderRadius: 6, outline: 'none' }}
          />
        </div>
        <div>
          <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: '#4B5563', marginBottom: 6 }}>Confirm Password *</label>
          <input 
            type="password" value={user.confirm_password} onChange={e => setUser({...user, confirm_password: e.target.value})}
            style={{ width: '100%', padding: '10px 12px', border: '1px solid #D1D5DB', borderRadius: 6, outline: 'none' }}
          />
        </div>
      </div>
      <div style={{ display: 'flex', gap: 12, marginTop: 32 }}>
        <button onClick={handleBack} disabled={loading} style={{ flex: 1, padding: '12px', background: '#F3F4F6', color: '#4B5563', border: 'none', borderRadius: 6, fontWeight: 600, cursor: loading ? 'not-allowed' : 'pointer' }}>Back</button>
        <button 
          onClick={handleSubmit} 
          disabled={loading || !user.name || !user.username || !user.password || !user.confirm_password}
          style={{ flex: 2, padding: '12px', background: loading || !user.name || !user.username || !user.password || !user.confirm_password ? '#9CA3AF' : '#4B5694', color: '#fff', border: 'none', borderRadius: 6, fontWeight: 600, cursor: loading ? 'not-allowed' : 'pointer' }}
        >
          {loading ? 'Creating...' : 'Create & Start'}
        </button>
      </div>
    </div>
  );

  if (isCheckingSetup) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#F3F4F6' }}>
        <div style={{ color: '#4B5694', fontWeight: 600 }}>Checking system status...</div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#F3F4F6', padding: 24 }}>
      <div style={{ width: '100%', maxWidth: 480, background: 'var(--card-bg)', borderRadius: 12, padding: 32, boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1), 0 2px 4px -1px rgba(0,0,0,0.06)' }}>
        
        <div style={{ display: 'flex', gap: 8, marginBottom: 32, justifyContent: 'center' }}>
          {[1, 2, 3].map(i => (
            <div key={i} style={{ width: 32, height: 4, borderRadius: 2, background: i <= step ? '#4B5694' : '#E5E7EB' }} />
          ))}
        </div>

        {step === 1 && renderStep1()}
        {step === 2 && renderStep2()}
        {step === 3 && renderStep3()}
        
      </div>
    </div>
  );
}
