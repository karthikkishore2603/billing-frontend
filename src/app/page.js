'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import Link from 'next/link'
import { Plus, RefreshCw, Banknote, Package, ArrowRight, X } from 'lucide-react'
import { api } from '@/lib/api-client'

import GreetingBar      from '@/components/dashboard/GreetingBar'
import MetricCards      from '@/components/dashboard/MetricCards'
import SalesChart       from '@/components/dashboard/SalesChart'
import OutstandingTable from '@/components/dashboard/OutstandingTable'
import CollectToday     from '@/components/dashboard/CollectToday'
import PayToday         from '@/components/dashboard/PayToday'
import QuickActions     from '@/components/dashboard/QuickActions'
import FYProgress       from '@/components/dashboard/FYProgress'

const AUTO_REFRESH_MS = 5 * 60 * 1000 // 5 minutes

export default function DashboardPage() {
  const [dashData,    setDashData]    = useState(null)
  const [company,     setCompany]     = useState(null)
  const [loading,     setLoading]     = useState(true)
  const [error,       setError]       = useState(null)
  const [refreshing,  setRefreshing]  = useState(false)
  const [guide, setGuide] = useState(false)
  useEffect(() => {
    try { setGuide(localStorage.getItem('kb-guide-hidden') !== 'yes') }
    catch { setGuide(true) }
  }, [])
  function toggleGuide() {
    try { localStorage.setItem('kb-guide-hidden', guide ? 'yes' : 'no') } catch {}
    setGuide(!guide)
  }
  const timerRef = useRef(null)

  const fetchAll = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true)
    else           setLoading(true)
    setError(null)

    try {
      const [dash, co] = await Promise.all([
        api.getDashboard(),
        api.getCompany(),
      ])
      setDashData(dash)
      setCompany(co)
    } catch (err) {
      setError(err.message || 'Failed to load dashboard data')
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  // Initial load + auto-refresh
  useEffect(() => {
    fetchAll()
    timerRef.current = setInterval(() => fetchAll(true), AUTO_REFRESH_MS)
    return () => clearInterval(timerRef.current)
  }, [fetchAll])

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: 0, overflowY: 'auto', flex: 1 }}>

      {/* ── SECTION 1: Greeting bar + refresh button ── */}
      <GreetingBar>
        <Link className="dashboard-sale quick-sale" href="/sales/invoice/new?mode=cash">
          <Banknote size={18} /> Cash sale
        </Link>
        <Link className="dashboard-sale" href="/sales/invoice/new">
          <Plus size={17} aria-hidden /> New invoice <kbd>Alt+N</kbd>
        </Link>
        <button
          id="dashboard-refresh-btn"
          onClick={() => fetchAll(true)}
          disabled={loading || refreshing}
          title="Refresh dashboard"
          style={{
            minHeight: 36,
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            padding: '5px 10px',
            fontSize: 12,
            fontWeight: 500,
            color: 'var(--text-secondary)',
            background: 'transparent',
            border: '1px solid var(--card-border, #E8EAED)',
            borderRadius: 6,
            cursor: loading || refreshing ? 'not-allowed' : 'pointer',
            opacity: loading || refreshing ? 0.6 : 1,
            transition: 'all 150ms ease',
          }}
          onMouseEnter={e => { if (!loading && !refreshing) { e.currentTarget.style.color = '#111844'; e.currentTarget.style.borderColor = '#111844' } }}
          onMouseLeave={e => { e.currentTarget.style.color = 'var(--text-secondary)'; e.currentTarget.style.borderColor = 'var(--card-border, #E8EAED)' }}
        >
          <RefreshCw
            size={13}
            style={{
              animation: refreshing ? 'spin 0.8s linear infinite' : 'none',
            }}
          />
          {refreshing ? 'Refreshing…' : 'Refresh'}
        </button>
      </GreetingBar>

      {/* ── ERROR BANNER ── */}
      {error && (
        <div style={{
          margin: '12px 24px 0',
          padding: '12px 16px',
          background: '#FEF2F2',
          border: '1px solid #FECACA',
          borderRadius: 8,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
        }}>
          <span style={{ fontSize: 13, color: '#DC2626' }}>
            ⚠️ {error}
          </span>
          <button
            onClick={() => fetchAll()}
            style={{
              padding: '4px 12px',
              fontSize: 12,
              fontWeight: 500,
              color: '#DC2626',
              background: 'transparent',
              border: '1px solid #FECACA',
              borderRadius: 6,
              cursor: 'pointer',
              flexShrink: 0,
            }}
            onMouseEnter={e => { e.currentTarget.style.background = '#FEE2E2' }}
            onMouseLeave={e => { e.currentTarget.style.background = 'transparent' }}
          >
            Retry
          </button>
        </div>
      )}

      {guide ? (
        <section className="start-guide" aria-label="Getting started">
          <div><strong>Make your first sale</strong>
            <p>Add a product once. For a walk-in sale, search by name and confirm the quantity.</p>
          </div>
          <Link href="/stock/items"><Package size={17} /> Add a product</Link>
          <Link href="/sales/invoice/new?mode=cash">Start cash sale <ArrowRight size={16} /></Link>
          <button onClick={toggleGuide} aria-label="Hide getting started guide"><X size={18} /></button>
        </section>
      ) : <button className="show-guide" onClick={toggleGuide}>Show getting started guide</button>}

      {/* ── SECTION 2: Metric cards ── */}
      <div style={{ padding: '20px 24px', background: 'var(--content-bg, #F7F8FA)' }}>
        <MetricCards dashData={dashData} loading={loading} error={error} />
      </div>

      {/* ── SECTION 3: Main 60/40 grid ── */}
      <div
        className="dashboard-main-grid"
        style={{
          padding: '0 24px 24px',
          display: 'grid',
          gridTemplateColumns: '3fr 2fr',
          gap: 16,
          alignItems: 'start',
        }}
      >
        {/* Left column */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <SalesChart      dashData={dashData} loading={loading} />
          <OutstandingTable dashData={dashData} loading={loading} />
        </div>

        {/* Right column */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <CollectToday dashData={dashData} loading={loading} />
          <PayToday     dashData={dashData} loading={loading} />
          <QuickActions />
        </div>
      </div>

      {/* ── SECTION 4: FY Progress ── */}
      <div style={{ padding: '0 24px 24px' }}>
        <FYProgress dashData={dashData} loading={loading} company={company} />
      </div>

      {/* Responsive + spin keyframes */}
      <style>{`
        @media (max-width: 1024px) {
          .dashboard-main-grid {
            grid-template-columns: 1fr !important;
          }
        }
        @keyframes spin {
          from { transform: rotate(0deg); }
          to   { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  )
}
