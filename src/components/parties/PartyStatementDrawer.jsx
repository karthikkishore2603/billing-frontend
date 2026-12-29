'use client'
import React, { useState, useEffect } from 'react'
import { Drawer, Select, DatePicker, Button, Table, Tag, App } from 'antd'
import { FileText, Download } from 'lucide-react'
import { useCompany } from '@/context/CompanyContext'
import { api } from '@/lib/api-client'
import dayjs from 'dayjs'

const { RangePicker } = DatePicker

export default function PartyStatementDrawer({ open, onClose, party }) {
  const { message } = App.useApp()
  const { activeCompanyId, activeFyId } = useCompany()

  const [loading, setLoading] = useState(false)
  const [transactions, setTransactions] = useState([])
  const [selectedOrgId, setSelectedOrgId] = useState('ALL')
  const [dateRange, setDateRange] = useState(null)

  useEffect(() => {
    if (open && party) {
      fetchStatement()
    }
  }, [open, party, selectedOrgId, dateRange])

  const fetchStatement = async () => {
    if (!party || !party.organisations) return
    setLoading(true)
    try {
      const orgIdsToFetch = selectedOrgId === 'ALL' 
        ? party.organisations.map(o => o.id)
        : [selectedOrgId]

      let allTx = []
      
      const fetchPromises = orgIdsToFetch.map(id => 
        api.getOrgStatement(id, { company_id: activeCompanyId, fy_id: activeFyId })
      )
      
      const results = await Promise.all(fetchPromises)
      
      // Combine all transactions
      results.forEach(res => {
        allTx = [...allTx, ...res.transactions]
      })

      // Sort by date chronologically
      allTx.sort((a, b) => new Date(a.date) - new Date(b.date))

      // Re-calculate running balance (DR is positive, CR is negative)
      let runningBal = 0
      const recomputedTx = allTx.map(t => {
        runningBal += Number(t.debit) || 0
        runningBal -= Number(t.credit) || 0
        return { ...t, balance: runningBal }
      })

      // Filter by date if selected
      let finalTx = recomputedTx
      if (dateRange && dateRange[0] && dateRange[1]) {
        const start = dateRange[0].startOf('day').valueOf()
        const end = dateRange[1].endOf('day').valueOf()
        finalTx = recomputedTx.filter(t => {
          const tTime = new Date(t.date).getTime()
          return tTime >= start && tTime <= end
        })
      }

      setTransactions(finalTx)
    } catch (e) {
      message.error('Failed to load statement')
    } finally {
      setLoading(false)
    }
  }

  const handleExportPDF = () => {
    message.info('PDF export will be implemented soon')
    // In a real implementation, you'd generate a PDF from the transactions array
  }

  const columns = [
    {
      title: 'Date',
      dataIndex: 'date',
      key: 'date',
      render: (text) => dayjs(text).format('DD MMM YYYY')
    },
    {
      title: 'Type',
      dataIndex: 'type',
      key: 'type',
      render: (text) => {
        let color = 'default'
        if (text === 'Invoice') color = 'blue'
        if (text === 'Receipt') color = 'green'
        if (text === 'Payment') color = 'orange'
        if (text === 'Opening Balance') color = 'purple'
        return <Tag color={color}>{text}</Tag>
      }
    },
    {
      title: 'Reference',
      dataIndex: 'reference',
      key: 'reference',
      render: (text) => <span style={{ fontWeight: 500 }}>{text}</span>
    },
    {
      title: 'Description',
      dataIndex: 'description',
      key: 'description',
    },
    {
      title: 'Debit',
      dataIndex: 'debit',
      key: 'debit',
      align: 'right',
      render: (val) => val > 0 ? <span style={{ color: '#DC2626' }}>₹{Number(val).toFixed(2)}</span> : '—'
    },
    {
      title: 'Credit',
      dataIndex: 'credit',
      key: 'credit',
      align: 'right',
      render: (val) => val > 0 ? <span style={{ color: '#16A34A' }}>₹{Number(val).toFixed(2)}</span> : '—'
    },
    {
      title: 'Balance',
      dataIndex: 'balance',
      key: 'balance',
      align: 'right',
      render: (val) => {
        const num = Number(val)
        if (num === 0) return <span style={{ color: '#9CA3AF' }}>Nil</span>
        const suffix = num > 0 ? ' DR' : ' CR'
        return <span style={{ fontWeight: 600 }}>₹{Math.abs(num).toFixed(2)} <span style={{ fontSize: 10 }}>{suffix}</span></span>
      }
    }
  ]

  const totalDebit = transactions.reduce((sum, t) => sum + (t.debit || 0), 0)
  const totalCredit = transactions.reduce((sum, t) => sum + (t.credit || 0), 0)
  const closingBal = transactions.length > 0 ? transactions[transactions.length - 1].balance : 0

  return (
    <Drawer
      title={
        party ? (
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 16, fontWeight: 600, color: '#111844' }}>{party.name}</span>
              <Tag color={party.type === 'CUSTOMER' ? 'blue' : party.type === 'SUPPLIER' ? 'orange' : 'purple'}>
                {party.type}
              </Tag>
            </div>
            <span style={{ fontSize: 12, color: '#6B7280', fontWeight: 400 }}>+91 {party.phone}</span>
          </div>
        ) : 'Statement'
      }
      size="large"
      onClose={onClose}
      open={open}
      destroyOnHidden
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24, padding: '16px', background: '#F8FAFC', borderRadius: 8, border: '1px solid #E2E8F0' }}>
        <div>
          <div style={{ fontSize: 12, color: '#6B7280', marginBottom: 4 }}>Total Outstanding</div>
          <div style={{ fontSize: 24, fontWeight: 600, color: (party?.total_outstanding || 0) > 0 ? '#DC2626' : '#10B981' }}>
            ₹{Number(party?.total_outstanding || 0).toFixed(2)}
          </div>
        </div>
        
        <div style={{ display: 'flex', gap: 12 }}>
          <Select 
            value={selectedOrgId} 
            onChange={setSelectedOrgId} 
            style={{ width: 200 }}
            options={[
              { label: 'All Organisations', value: 'ALL' },
              ...(party?.organisations?.map(o => ({ label: o.legal_name, value: o.id })) || [])
            ]}
          />
          <RangePicker onChange={setDateRange} style={{ width: 260 }} />
          <Button icon={<Download size={16} />} onClick={handleExportPDF}>Export PDF</Button>
        </div>
      </div>

      <Table 
        columns={columns} 
        dataSource={transactions} 
        rowKey="id"
        loading={loading}
        pagination={false}
        size="small"
        scroll={{ y: 'calc(100vh - 350px)' }}
        rowClassName={(record) => record.type === 'Opening Balance' ? 'bg-gray-50' : ''}
        summary={() => (
          <Table.Summary fixed>
            <Table.Summary.Row style={{ background: '#F8FAFC', fontWeight: 600 }}>
              <Table.Summary.Cell index={0} colSpan={4}>Total Summary (As of {dayjs().format('DD MMM YYYY')})</Table.Summary.Cell>
              <Table.Summary.Cell index={1} align="right">
                <span style={{ color: '#DC2626' }}>₹{totalDebit.toFixed(2)}</span>
              </Table.Summary.Cell>
              <Table.Summary.Cell index={2} align="right">
                <span style={{ color: '#16A34A' }}>₹{totalCredit.toFixed(2)}</span>
              </Table.Summary.Cell>
              <Table.Summary.Cell index={3} align="right">
                {closingBal === 0 ? <span style={{ color: '#9CA3AF' }}>Nil</span> : (
                  <span>₹{Math.abs(closingBal).toFixed(2)} <span style={{ fontSize: 10 }}>{closingBal > 0 ? 'DR' : 'CR'}</span></span>
                )}
              </Table.Summary.Cell>
            </Table.Summary.Row>
          </Table.Summary>
        )}
      />
    </Drawer>
  )
}
