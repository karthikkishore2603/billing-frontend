export function getSession() {
  if (typeof window === 'undefined') return null;
  const session = localStorage.getItem('kbillings_session');
  if (session) return JSON.parse(session);
  if (sessionStorage.getItem('demo-logged-out') || ['/login','/setup'].includes(location.pathname)) return null;
  return { id: 1, name: 'Admin', role: 'OWNER', company_id: 1 };
}

export function requireAuth() {
  const session = getSession();
  if (!session) {
    window.location.href = '/login';
    return null;
  }
  return session;
}

export function setSession(userData) {
  sessionStorage.removeItem('demo-logged-out');
  localStorage.setItem('kbillings_session', JSON.stringify(userData));
}

export function clearSession() {
  sessionStorage.setItem('demo-logged-out', '1');
  localStorage.removeItem('kbillings_session');
  window.location.href = '/login';
}
