'use client';

import { demoFetch } from '@/lib/demo/request';

import { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { setSession, getSession } from '@/lib/auth';
import DataPathWidget from '@/components/layout/DataPathWidget';

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const pwdRef = useRef(null);
  const userRef = useRef(null);

  useEffect(() => {
    if (getSession()) {
      router.replace('/');
    } else {
      userRef.current?.focus();
    }
  }, [router]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!username || !password) return;
    
    setLoading(true);
    setError('');
    
    try {
      const res = await demoFetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });
      const data = await res.json();
      
      if (!res.ok) {
        throw new Error(data.error || 'Invalid credentials');
      }
      
      setSession(data.data);
      window.location.href = '/';
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: `
        .login-container {
          display: flex;
          min-height: 100vh;
        }
        .login-brand {
          flex: 1.2;
          background: linear-gradient(135deg, #111844 0%, #2A3675 100%);
          color: white;
          display: flex;
          flex-direction: column;
          justify-content: center;
          padding: 80px;
          position: relative;
          overflow: hidden;
        }
        .login-brand::before {
          content: "";
          position: absolute;
          top: -20%;
          right: -10%;
          width: 500px;
          height: 500px;
          background: radial-gradient(circle, rgba(234, 224, 207, 0.1) 0%, transparent 70%);
          border-radius: 50%;
        }
        .login-brand::after {
          content: "";
          position: absolute;
          bottom: -10%;
          left: -10%;
          width: 600px;
          height: 600px;
          background: radial-gradient(circle, rgba(75, 86, 148, 0.2) 0%, transparent 70%);
          border-radius: 50%;
        }
        .login-form-side {
          flex: 1;
          display: flex;
          align-items: center;
          justify-content: center;
          background: #ffffff;
          padding: 40px;
        }
        .login-form-box {
          width: 100%;
          max-width: 380px;
        }
        @media (max-width: 900px) {
          .login-brand {
            display: none;
          }
        }
      ` }} />
      <div className="login-container">
        
        {/* Data Path Widget (Top Right) */}
        <div style={{ position: 'absolute', top: 20, right: 20, zIndex: 10 }}>
          <DataPathWidget />
        </div>
        
        {/* Left Side - Brand */}
        <div className="login-brand">
          <div style={{ position: 'relative', zIndex: 1 }}>
            <div style={{ width: 64, height: 64, background: '#EAE0CF', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#111844', fontWeight: 800, fontSize: 24, marginBottom: 24, boxShadow: '0 8px 16px rgba(0,0,0,0.1)' }}>
              KB
            </div>
            <h1 style={{ fontSize: 56, fontWeight: 700, margin: '0 0 16px 0', letterSpacing: '-1px' }}>
              KBillings
            </h1>
            <p style={{ fontSize: 20, color: '#EAE0CF', maxWidth: 480, lineHeight: 1.6, margin: 0, opacity: 0.9 }}>
              The smart, offline-first billing & accounting solution designed for modern businesses.
            </p>
          </div>
        </div>

        {/* Right Side - Form */}
        <div className="login-form-side">
          <div className="login-form-box">
            
            <div style={{ marginBottom: 40 }}>
              <h2 style={{ fontSize: 28, fontWeight: 600, color: '#111844', margin: '0 0 8px 0' }}>Welcome back</h2>
              <p style={{ fontSize: 14, color: '#6B7280', margin: 0 }}>Demo only. Use demo for both fields. Do not enter real credentials.</p>
            </div>

            {error && (
              <div style={{ padding: '12px 16px', background: '#FEF2F2', color: '#B91C1C', borderRadius: 8, fontSize: 13, marginBottom: 24, border: '1px solid #FCA5A5' }}>
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
              <div>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: '#4B5563', marginBottom: 6 }}>Username</label>
                <input 
                  ref={userRef}
                  type="text"
                  value={username}
                  onChange={e => setUsername(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      pwdRef.current?.focus();
                    }
                  }}
                  style={{ width: '100%', padding: '12px 16px', border: '1px solid #D1D5DB', borderRadius: 8, fontSize: 14, outline: 'none', transition: 'border-color 0.2s' }}
                  onFocus={e => e.target.style.borderColor = '#4B5694'}
                  onBlur={e => e.target.style.borderColor = '#D1D5DB'}
                  placeholder="admin"
                  autoComplete="username"
                />
              </div>
              
              <div>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: '#4B5563', marginBottom: 6 }}>Password</label>
                <input 
                  ref={pwdRef}
                  type="password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  style={{ width: '100%', padding: '12px 16px', border: '1px solid #D1D5DB', borderRadius: 8, fontSize: 14, outline: 'none', transition: 'border-color 0.2s' }}
                  onFocus={e => e.target.style.borderColor = '#4B5694'}
                  onBlur={e => e.target.style.borderColor = '#D1D5DB'}
                  placeholder="••••••••"
                  autoComplete="current-password"
                />
              </div>

              <button 
                type="submit"
                disabled={loading || !username || !password}
                style={{ 
                  width: '100%', 
                  padding: '14px', 
                  background: loading || !username || !password ? '#7288AE' : '#4B5694', 
                  color: '#fff', 
                  border: 'none', 
                  borderRadius: 8, 
                  fontSize: 15, 
                  fontWeight: 600, 
                  cursor: loading || !username || !password ? 'not-allowed' : 'pointer',
                  marginTop: 12,
                  transition: 'background 0.2s, transform 0.1s'
                }}
                onMouseDown={e => !loading && username && password && (e.currentTarget.style.transform = 'scale(0.98)')}
                onMouseUp={e => e.currentTarget.style.transform = 'scale(1)'}
                onMouseLeave={e => e.currentTarget.style.transform = 'scale(1)'}
              >
                {loading ? 'Signing in...' : 'Sign In'}
              </button>
            </form>

            <div style={{ textAlign: 'center', marginTop: 40, fontSize: 12, color: '#9CA3AF' }}>
              v1.0.0 &middot; Local Desktop
            </div>
          </div>
        </div>

      </div>
    </>
  );
}
