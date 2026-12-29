'use client'

import { useState } from 'react'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip,
  ResponsiveContainer,
} from 'recharts'
import { formatCurrency } from '@/lib/format'

const LABELS      = { week: 'This Week', month: 'This Month', year: 'This Year' }
const PREV_LABELS = { week: 'Last Week', month: 'Last Month', year: 'Last Year' }

/* ── Y-axis tick formatter ── */
const yFmt = (v) => {
  if (v === 0) return '₹0'
  if (v >= 100000) return `₹${(v / 100000).toFixed(1)}L`
  if (v >= 1000)   return `₹${(v / 1000).toFixed(0)}k`
  return `₹${v}`
}

/* ── Shimmer skeleton ── */
function Skeleton({ width = '100%', height = 200, style = {} }) {
  return (
    <div style={{
      width, height, borderRadius: 6,
      background: 'linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%)',
      backgroundSize: '200% 100%',
      animation: 'shimmer 1.5s infinite',
      ...style,
    }}>
      <style>{`@keyframes shimmer { 0%{background-position:200% 0} 100%{background-position:-200% 0} }`}</style>
    </div>
  )
}

/* ── Custom tooltip ── */
function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  return (
    <div style={{
      background: 'var(--card-bg, #fff)',
      border: '1px solid var(--card-border, #E8EAED)',
      borderRadius: 8,
      padding: '10px 14px',
      boxShadow: '0 4px 16px rgba(0,0,0,0.1)',
      fontSize: 12,
    }}>
      <p style={{ fontWeight: 600, color: '#111844', marginBottom: 6 }}>{label}</p>
      {payload.map(entry => (
        <p key={entry.dataKey} style={{ color: entry.fill === '#D0C7B4' ? '#4B5694' : entry.fill, marginBottom: 2 }}>
          <span style={{ display: 'inline-block', width: 10, height: 10, borderRadius: 2, background: entry.fill, marginRight: 6, verticalAlign: 'middle' }} />
          {entry.name}: {formatCurrency(entry.value)}
        </p>
      ))}
    </div>
  )
}

/* ── Period toggle button ── */
function PeriodBtn({ active, label, onClick }) {
  return (
    <button
      onClick={onClick}
      style={{
        padding: '4px 10px',
        fontSize: 12,
        fontWeight: active ? 500 : 400,
        background: active ? '#111844' : 'transparent',
        color: active ? '#ffffff' : 'var(--text-secondary, #6B7280)',
        border: '1px solid ' + (active ? '#111844' : 'var(--card-border, #E8EAED)'),
        borderRadius: 6,
        cursor: 'pointer',
        transition: 'all 150ms ease',
      }}
    >
      {label}
    </button>
  )
}

/* ── Day name from date string ── */
function getDayLabel(dateStr) {
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
  return days[new Date(dateStr).getDay()]
}

export default function SalesChart({ dashData, loading }) {
  const [period, setPeriod] = useState('week')
  const currentLabel = LABELS[period]
  const prevLabel    = PREV_LABELS[period]

  /* Build chart data from weekly_sales API data */
  const weeklyRaw = dashData?.weekly_sales || []
  const weekData  = weeklyRaw.map(d => ({
    label:   getDayLabel(d.date),
    current: d.total || 0,
    prev:    0,   // API returns current week only; prev week could be added later
  }))

  /* For month/year we show zeros since API only provides weekly_sales */
  const emptyMonth = ['Wk 1', 'Wk 2', 'Wk 3', 'Wk 4'].map(label => ({ label, current: 0, prev: 0 }))

  const chartData = period === 'week' ? (weekData.length ? weekData : []) : emptyMonth
  const hasData   = chartData.some(d => d.current > 0)

  const cardStyle = {
    background: 'var(--card-bg, #ffffff)',
    border: '1px solid var(--card-border, #E8EAED)',
    borderRadius: 10,
    padding: '20px 20px 16px',
    boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
  }

  return (
    <div style={cardStyle}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
        <span style={{ fontSize: 14, fontWeight: 600, color: '#111844' }}>Sales Overview</span>
        <div style={{ display: 'flex', gap: 6 }}>
          {['week', 'month', 'year'].map(p => (
            <PeriodBtn key={p} active={period === p} label={LABELS[p]} onClick={() => setPeriod(p)} />
          ))}
        </div>
      </div>

      {loading ? (
        <Skeleton height={200} />
      ) : !hasData ? (
        /* Empty state */
        <div style={{
          height: 200, display: 'flex', flexDirection: 'column',
          alignItems: 'center', justifyContent: 'center', gap: 8,
          color: 'var(--text-muted, #9CA3AF)',
        }}>
          <div style={{ fontSize: 32 }}>📊</div>
          <div style={{ fontSize: 13, fontWeight: 500 }}>No sales yet</div>
          <div style={{ fontSize: 12 }}>Sales data will appear here once invoices are created</div>
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={chartData} barCategoryGap="30%" barGap={3}>
            <XAxis
              dataKey="label"
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 11, fill: 'var(--text-secondary, #6B7280)' }}
            />
            <YAxis
              tickFormatter={yFmt}
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 11, fill: 'var(--text-secondary, #6B7280)' }}
              width={52}
            />
            <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(0,0,0,0.03)' }} />
            <Bar dataKey="current" name={currentLabel} fill="#111844" radius={[4, 4, 0, 0]} />
            <Bar dataKey="prev"    name={prevLabel}    fill="#D0C7B4" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      )}

      {/* Legend */}
      <div style={{ display: 'flex', justifyContent: 'center', gap: 20, marginTop: 12 }}>
        {[
          { color: '#111844', label: currentLabel },
          { color: '#D0C7B4', label: prevLabel },
        ].map(item => (
          <div key={item.label} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <div style={{ width: 10, height: 10, borderRadius: 2, background: item.color, flexShrink: 0 }} />
            <span style={{ fontSize: 11, color: 'var(--text-secondary, #6B7280)' }}>{item.label}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
