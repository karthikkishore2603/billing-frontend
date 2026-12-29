import React, { useState, useEffect, useRef } from 'react'
import { Modal, DatePicker, Skeleton, Result, message } from 'antd'
import {
  ChevronLeft, Building2, MessageCircle, CalendarDays,
  ArrowRight, Printer, Download, Edit,
  FileText, ShoppingCart, ArrowDownLeft, ArrowUpRight, RotateCcw, RotateCw, BookOpen
} from 'lucide-react'
import dayjs from 'dayjs'
import { useCompany } from '@/context/CompanyContext'
import { api } from '@/lib/api-client'

// Brand Colors
const COLORS = {
  navy: '#111844',
  medium: '#4B5694',
  muted: '#7288AE',
  cream: '#EAE0CF',
}

const formatCurrency = (amount) => {
  if (amount === undefined || amount === null) return ''
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount)
}

const formatDate = (dateString, showYear = true) => {
  if (!dateString) return ''
  const date = new Date(dateString)
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: showYear ? 'numeric' : undefined
  }).format(date)
}

const TYPE_ICONS = {
  'SALES': { icon: FileText, color: '#2563EB', label: 'Sales Invoice' },
  'PURCHASE': { icon: ShoppingCart, color: '#D97706', label: 'Purchase' },
  'RECEIPT': { icon: ArrowDownLeft, color: '#16A34A', label: 'Receipt' },
  'PAYMENT': { icon: ArrowUpRight, color: '#DC2626', label: 'Payment' },
  'CREDIT_NOTE': { icon: RotateCcw, color: '#7C3AED', label: 'Credit Note' },
  'DEBIT_NOTE': { icon: RotateCw, color: '#EA580C', label: 'Debit Note' },
  'JOURNAL': { icon: BookOpen, color: '#6B7280', label: 'Journal' },
}

export default function OrgLedger({ orgData, onBack }) {
  const { activeCompanyId, activeFyId } = useCompany()
  
  const [loading, setLoading] = useState(true)
  const [ledgerData, setLedgerData] = useState(null)
  
  const [periodModalOpen, setPeriodModalOpen] = useState(false)
  const [activePeriod, setActivePeriod] = useState(4) // 4 = This FY
  const [customRange, setCustomRange] = useState([dayjs().startOf('month'), dayjs().endOf('month')])
  
  const [focusedRow, setFocusedRow] = useState(0)
  const [detailModalOpen, setDetailModalOpen] = useState(false)

  // Fetch Ledger Data
  const fetchLedgerData = async () => {
    if (!activeCompanyId || !orgData?.id) return
    setLoading(true)
    try {
      let fromDate, toDate
      const now = dayjs()
      if (activePeriod === 1) { fromDate = now.startOf('month'); toDate = now.endOf('month') }
      else if (activePeriod === 2) { fromDate = now.subtract(1, 'month').startOf('month'); toDate = now.subtract(1, 'month').endOf('month') }
      else if (activePeriod === 3) { fromDate = now.startOf('quarter'); toDate = now.endOf('quarter') }
      else if (activePeriod === 4) { fromDate = undefined; toDate = undefined } // Server uses activeFyId if undefined
      else if (activePeriod === 5) { fromDate = undefined; toDate = undefined } // Last FY not easily handled without FY list, maybe skip or use dates
      else if (activePeriod === 6) { fromDate = customRange[0]; toDate = customRange[1] }
      
      const data = await api.getOrgStatement(orgData.id, {
        company_id: activeCompanyId,
        fy_id: activeFyId,
        from_date: fromDate ? fromDate.format('YYYY-MM-DD') : undefined,
        to_date: toDate ? toDate.format('YYYY-MM-DD') : undefined
      })
      setLedgerData(data)
    } catch (err) {
      message.error(err.message || 'Failed to load ledger')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchLedgerData()
  }, [activeCompanyId, activeFyId, orgData?.id, activePeriod, customRange])

  const transactions = ledgerData?.transactions || []

  const handleKeyDown = (e) => {
    const isInput = e.target.tagName === 'INPUT' || e.target.closest('.ant-picker')
    if (periodModalOpen) {
      if (e.key >= '1' && e.key <= '6') setActivePeriod(parseInt(e.key))
      else if (e.key === 'Enter') setPeriodModalOpen(false)
      else if (e.key === 'Escape') setPeriodModalOpen(false)
      return
    }
    if (detailModalOpen) {
      if (e.key === 'Escape') setDetailModalOpen(false)
      return
    }
    if (!isInput) {
      if (e.key === 'Escape') onBack()
      else if (e.key === 'ArrowDown') { e.preventDefault(); setFocusedRow(prev => Math.min(prev + 1, transactions.length - 1)) }
      else if (e.key === 'ArrowUp') { e.preventDefault(); setFocusedRow(prev => Math.max(prev - 1, 0)) }
      else if (e.key === 'Enter') { if (transactions[focusedRow]) setDetailModalOpen(true) }
      else if (e.key.toLowerCase() === 'p' && !e.ctrlKey) setPeriodModalOpen(true)
      else if (e.key >= '1' && e.key <= '5') setActivePeriod(parseInt(e.key))
    }
  }

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [focusedRow, periodModalOpen, detailModalOpen, transactions.length])

  const rowRefs = useRef([])
  useEffect(() => {
    if (rowRefs.current[focusedRow]) rowRefs.current[focusedRow].scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [focusedRow])

  const PeriodButton = ({ id, label }) => (
    <button onClick={() => setActivePeriod(id)} style={{ background: activePeriod === id ? COLORS.navy : 'transparent', color: activePeriod === id ? '#fff' : '#6B7280', border: 'none', borderRadius: 6, padding: '4px 12px', fontSize: 12, cursor: 'pointer', fontWeight: activePeriod === id ? 500 : 400 }}>
      [{id}] {label}
    </button>
  )

  const selectedTransaction = transactions[focusedRow]

  const org = ledgerData?.org || orgData
  const outstandingAmt = ledgerData?.closing_balance || 0
  const closingType = ledgerData?.closing_type || 'DR'

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column', backgroundColor: 'var(--card-bg)', position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 10 }}>
      {/* PAGE HEADER */}
      <div style={{ height: 48, minHeight: 48, background: 'var(--card-bg)', borderBottom: '1px solid var(--card-border)', padding: '0 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button onClick={onBack} style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4, color: '#6B7280', fontSize: 13 }}>
            <ChevronLeft size={16} /> Parties
          </button>
          <span style={{ color: '#D1D5DB' }}>›</span>
          <span style={{ fontSize: 14, fontWeight: 500, color: COLORS.navy }}>{org.legal_name}</span>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: '#4B5563', padding: '6px 12px', borderRadius: 6 }}>
            <Printer size={14}/> Print
          </button>
          <button style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: '#4B5563', padding: '6px 12px', borderRadius: 6 }}>
            <Download size={14}/> Export
          </button>
        </div>
      </div>

      {/* ORG INFO BAR */}
      <div style={{ height: 56, minHeight: 56, background: '#F7F8FA', borderBottom: '1px solid var(--card-border)', padding: '0 24px', display: 'flex', alignItems: 'center', gap: 24 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 500, color: COLORS.navy }}>
          <Building2 size={16} color={COLORS.medium} /> {org.legal_name}
        </div>
        <div style={{ width: 1, height: 24, background: '#E5E7EB' }}></div>
        <div style={{ fontSize: 12, fontFamily: 'monospace', color: '#6B7280' }}>GSTIN: {org.gstin || 'N/A'}</div>
        <div style={{ width: 1, height: 24, background: '#E5E7EB' }}></div>
        <div style={{ fontSize: 12, color: '#6B7280' }}>{org.city || 'N/A'}</div>
        <div style={{ width: 1, height: 24, background: '#E5E7EB' }}></div>
        <div style={{ fontSize: 13, fontWeight: 500, color: outstandingAmt === 0 ? '#16A34A' : '#D97706' }}>
          Outstanding: {formatCurrency(outstandingAmt)} {outstandingAmt > 0 ? closingType : ''}
        </div>
        <div style={{ fontSize: 12, color: '#6B7280' }}>
          Credit: {formatCurrency(org.credit_limit || 0)} ({formatCurrency(Math.max(0, (org.credit_limit || 0) - outstandingAmt))} available)
        </div>
      </div>

      {/* PERIOD BAR */}
      <div style={{ height: 52, minHeight: 52, background: 'var(--card-bg)', borderBottom: '1px solid var(--card-border)', padding: '0 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <CalendarDays size={16} color={COLORS.muted} />
          <button onClick={() => setPeriodModalOpen(true)} style={{ background: 'none', border: '1px solid var(--card-border)', borderRadius: 4, padding: '4px 12px', fontSize: 12, color: '#4B5563', cursor: 'pointer' }}>
            [P] Select Period
          </button>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          <PeriodButton id={1} label="This Month" />
          <PeriodButton id={2} label="Last Month" />
          <PeriodButton id={3} label="This Quarter" />
          <PeriodButton id={4} label="This FY" />
          <PeriodButton id={6} label="Custom" />
          <span style={{ fontSize: 11, color: '#9CA3AF', marginLeft: 16 }}>Showing {transactions.length} transactions</span>
        </div>
      </div>

      {/* TABLE HEADER */}
      <div style={{ height: 40, minHeight: 40, background: '#F7F8FA', borderBottom: '1px solid var(--card-border)', padding: '0 24px', display: 'flex', alignItems: 'center', fontSize: 10, textTransform: 'uppercase', color: '#9CA3AF', fontWeight: 500 }}>
        <div style={{ width: 80 }}>Date</div>
        <div style={{ width: 120 }}>Type</div>
        <div style={{ width: 140 }}>Reference</div>
        <div style={{ flex: 1 }}>Narration</div>
        <div style={{ width: 110, textAlign: 'right' }}>Debit</div>
        <div style={{ width: 110, textAlign: 'right' }}>Credit</div>
        <div style={{ width: 120, textAlign: 'right' }}>Balance</div>
      </div>

      {loading ? (
        <div style={{ padding: 24, flex: 1 }}>
          <Skeleton active paragraph={{ rows: 6 }} />
        </div>
      ) : !ledgerData ? (
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Result status="warning" title="No Ledger Data" subTitle="Could not load ledger data for this organisation." />
        </div>
      ) : (
        <>
          {/* OPENING BALANCE ROW */}
          <div style={{ height: 40, minHeight: 40, background: '#F0F9FF', borderBottom: '1px solid var(--card-border)', padding: '0 24px', display: 'flex', alignItems: 'center' }}>
            <div style={{ width: 80, fontSize: 12, color: '#6B7280' }}>—</div>
            <div style={{ width: 120 }}>
              <span style={{ background: '#EFF6FF', color: '#1D4ED8', padding: '2px 8px', borderRadius: 4, fontSize: 11, fontWeight: 500 }}>Opening Balance</span>
            </div>
            <div style={{ width: 140, color: '#9CA3AF' }}>—</div>
            <div style={{ flex: 1, fontSize: 12, color: '#6B7280' }}>Balance brought forward</div>
            <div style={{ width: 110, textAlign: 'right', fontSize: 13, fontFamily: 'monospace', color: '#DC2626' }}>
              {ledgerData.opening_type === 'DR' ? formatCurrency(ledgerData.opening_balance) : ''}
            </div>
            <div style={{ width: 110, textAlign: 'right', fontSize: 13, fontFamily: 'monospace', color: '#16A34A' }}>
              {ledgerData.opening_type === 'CR' ? formatCurrency(ledgerData.opening_balance) : ''}
            </div>
            <div style={{ width: 120, textAlign: 'right', fontSize: 13, fontFamily: 'monospace', color: COLORS.navy }}>
              {formatCurrency(ledgerData.opening_balance)} {ledgerData.opening_type}
            </div>
          </div>

          {/* TRANSACTION ROWS */}
          <div style={{ flex: 1, overflowY: 'auto' }}>
            {transactions.map((t, idx) => {
              const isFocused = idx === focusedRow
              const Icon = TYPE_ICONS[t.type]?.icon || FileText
              const iconColor = TYPE_ICONS[t.type]?.color || '#6B7280'
              const typeLabel = TYPE_ICONS[t.type]?.label || t.type

              return (
                <div 
                  key={t.id} ref={el => rowRefs.current[idx] = el}
                  onClick={() => { setFocusedRow(idx); setDetailModalOpen(true); }} onMouseEnter={() => setFocusedRow(idx)}
                  style={{ 
                    height: 44, padding: '0 24px', display: 'flex', alignItems: 'center', cursor: 'pointer',
                    borderBottom: '0.5px solid #F3F4F6', background: isFocused ? `${COLORS.cream}15` : (idx % 2 === 0 ? '#fff' : '#FAFAFA'),
                    borderLeft: isFocused ? `2px solid ${COLORS.navy}` : '2px solid transparent', paddingLeft: isFocused ? 22 : 24
                  }}
                >
                  <div style={{ width: 80, fontSize: 12, color: '#6B7280' }}>{formatDate(t.date, false)}</div>
                  <div style={{ width: 120, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Icon size={14} color={iconColor} />
                    <span style={{ fontSize: 12, color: '#0A0A0A' }}>{typeLabel}</span>
                  </div>
                  <div style={{ width: 140, display: 'flex', alignItems: 'center', gap: 6 }}>
                    {t.status === 'UNPAID' && <div style={{ width: 6, height: 6, borderRadius: '50%', background: '#D97706' }} />}
                    {t.status === 'OVERDUE' && <div style={{ width: 6, height: 6, borderRadius: '50%', background: '#DC2626' }} />}
                    <span style={{ fontSize: 12, fontFamily: 'monospace', color: COLORS.navy, textDecoration: isFocused ? 'underline' : 'none' }}>{t.ref}</span>
                  </div>
                  <div style={{ flex: 1, fontSize: 12, color: '#6B7280', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', paddingRight: 16 }}>
                    {t.narration}
                  </div>
                  <div style={{ width: 110, textAlign: 'right', fontSize: 13, fontFamily: 'monospace', color: '#DC2626' }}>{t.debit > 0 ? formatCurrency(t.debit) : ''}</div>
                  <div style={{ width: 110, textAlign: 'right', fontSize: 13, fontFamily: 'monospace', color: '#16A34A' }}>{t.credit > 0 ? formatCurrency(t.credit) : ''}</div>
                  <div style={{ width: 120, textAlign: 'right', fontSize: 13, fontFamily: 'monospace', color: t.balance === 0 ? '#9CA3AF' : (t.balance_type === 'DR' ? COLORS.navy : COLORS.medium) }}>
                    {t.balance === 0 ? 'Nil' : `${formatCurrency(t.balance)} ${t.balance_type}`}
                  </div>
                </div>
              )
            })}
          </div>

          {/* CLOSING BALANCE ROW */}
          <div style={{ height: 44, minHeight: 44, background: COLORS.navy, padding: '0 24px', display: 'flex', alignItems: 'center' }}>
            <div style={{ width: 80 }}></div><div style={{ width: 120 }}></div><div style={{ width: 140 }}></div>
            <div style={{ flex: 1, fontSize: 13, fontWeight: 500, color: '#fff' }}>Closing Balance</div>
            <div style={{ width: 110, textAlign: 'right', fontSize: 13, fontFamily: 'monospace', color: '#fff' }}>{formatCurrency(ledgerData.total_debit || 0)}</div>
            <div style={{ width: 110, textAlign: 'right', fontSize: 13, fontFamily: 'monospace', color: '#fff' }}>{formatCurrency(ledgerData.total_credit || 0)}</div>
            <div style={{ width: 120, textAlign: 'right', fontSize: 15, fontWeight: 600, fontFamily: 'monospace', color: COLORS.cream }}>
              {formatCurrency(outstandingAmt)} {closingType}
            </div>
          </div>
        </>
      )}

      {/* STATUS BAR */}
      <div style={{ height: 32, minHeight: 32, background: COLORS.navy, color: '#9CA3AF', display: 'flex', alignItems: 'center', padding: '0 16px', fontSize: 11, fontWeight: 500, borderTop: `1px solid ${COLORS.navy}` }}>
        <div style={{ display: 'flex', gap: 24 }}>
          <span><span style={{ color: '#fff' }}>[P]</span> Period</span>
          <span><span style={{ color: '#fff' }}>[1-6]</span> Quick period</span>
          <span><span style={{ color: '#fff' }}>[↑↓]</span> Navigate</span>
          <span><span style={{ color: '#fff' }}>[Enter]</span> Open</span>
          <span><span style={{ color: '#fff' }}>[Esc]</span> Back</span>
        </div>
      </div>

      <Modal
        title={<div style={{ color: '#fff', fontSize: 15, fontWeight: 500 }}>Select Period</div>} open={periodModalOpen} onCancel={() => setPeriodModalOpen(false)}
        footer={
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, padding: 12 }}>
            <button onClick={() => setPeriodModalOpen(false)} style={{ background: 'none', border: '1px solid var(--card-border)', padding: '6px 16px', borderRadius: 6, cursor: 'pointer' }}>Cancel</button>
            <button onClick={() => setPeriodModalOpen(false)} style={{ background: COLORS.navy, color: '#fff', border: 'none', padding: '6px 16px', borderRadius: 6, cursor: 'pointer' }}>Apply Period</button>
          </div>
        } closable={true} width={400} styles={{ header: { background: COLORS.navy, margin: -24, padding: '16px 24px', marginBottom: 24 }, body: { paddingTop: 16 } }} closeIcon={<span style={{ color: '#fff' }}>X</span>}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          {[
            { id: 1, label: 'This Month', desc: '' },
            { id: 2, label: 'Last Month', desc: '' },
            { id: 3, label: 'This Quarter', desc: '' },
            { id: 4, label: 'This FY', desc: '' },
            { id: 6, label: 'Custom Range', desc: '' },
          ].map(opt => (
            <div key={opt.id} onClick={() => setActivePeriod(opt.id)} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 12px', borderRadius: 6, cursor: 'pointer', background: activePeriod === opt.id ? `${COLORS.cream}20` : 'transparent', borderLeft: activePeriod === opt.id ? `2px solid ${COLORS.navy}` : '2px solid transparent' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <span style={{ background: '#F3F4F6', color: '#6B7280', fontFamily: 'monospace', padding: '2px 6px', borderRadius: 4, fontSize: 11 }}>{opt.id}</span>
                <span style={{ fontSize: 13, color: '#0A0A0A' }}>{opt.label}</span>
              </div>
            </div>
          ))}
          {activePeriod === 6 && (
            <div style={{ display: 'flex', gap: 12, marginTop: 12, padding: '12px 0', borderTop: '1px solid var(--card-border)' }}>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 11, color: '#6B7280', marginBottom: 4 }}>From</div>
                <DatePicker value={customRange[0]} onChange={(d) => setCustomRange([d, customRange[1]])} style={{ width: '100%' }} format="DD MMM YYYY" />
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 11, color: '#6B7280', marginBottom: 4 }}>To</div>
                <DatePicker value={customRange[1]} onChange={(d) => setCustomRange([customRange[0], d])} style={{ width: '100%' }} format="DD MMM YYYY" />
              </div>
            </div>
          )}
        </div>
      </Modal>

      <Modal
        title={`${selectedTransaction?.ref} — ${TYPE_ICONS[selectedTransaction?.type]?.label}`} open={detailModalOpen} onCancel={() => setDetailModalOpen(false)}
        footer={null} width={480}
      >
        {selectedTransaction && (
          <div style={{ padding: '16px 0' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
              <div><div style={{ fontSize: 12, color: '#6B7280' }}>Date</div><div style={{ fontSize: 14, fontWeight: 500 }}>{formatDate(selectedTransaction.date)}</div></div>
              <div style={{ textAlign: 'right' }}><div style={{ fontSize: 12, color: '#6B7280' }}>Amount</div><div style={{ fontSize: 16, fontWeight: 600, fontFamily: 'monospace', color: selectedTransaction.debit ? '#DC2626' : '#16A34A' }}>{formatCurrency(selectedTransaction.debit || selectedTransaction.credit)}</div></div>
            </div>
            <div style={{ background: '#F7F8FA', padding: 12, borderRadius: 6, fontSize: 13, color: '#4B5563', marginBottom: 16 }}>{selectedTransaction.narration}</div>
          </div>
        )}
      </Modal>
    </div>
  )
}
