'use client';

import { demoFetch } from '@/lib/demo/request';

import { useState } from 'react';
import { Table, Button, Tag, notification, Modal } from 'antd';
import { useCompany } from '@/context/CompanyContext';
import { formatDate } from '@/lib/format';
import { Plus, Lock, CheckCircle } from 'lucide-react';
import CreateFYModal from '@/components/company/CreateFYModal';

export default function FinancialYearSettings() {
  const { company, refreshCompany } = useCompany();
  const [createOpen, setCreateOpen] = useState(false);

  const handleSetActive = async (fyId) => {
    try {
      const res = await demoFetch(`/api/financial-years/${fyId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_active: true, company_id: company.id })
      });
      if (!res.ok) throw new Error('Failed to set active FY');
      notification.success({ message: 'Active Financial Year updated' });
      refreshCompany();
    } catch (err) {
      notification.error({ message: err.message });
    }
  };

  const handleLock = (fyId) => {
    Modal.confirm({
      title: 'Lock Financial Year?',
      content: 'Once locked, you cannot create, edit, or delete any vouchers in this financial year. This action cannot be undone.',
      okText: 'Yes, Lock it',
      okType: 'danger',
      onOk: async () => {
        try {
          const res = await demoFetch(`/api/financial-years/${fyId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ is_locked: true })
          });
          if (!res.ok) throw new Error('Failed to lock FY');
          notification.success({ message: 'Financial Year Locked' });
          refreshCompany();
        } catch (err) {
          notification.error({ message: err.message });
        }
      }
    });
  };

  const columns = [
    { title: 'Name', dataIndex: 'name', key: 'name', render: (t) => <strong style={{ color: '#111844' }}>{t}</strong> },
    { title: 'From', dataIndex: 'from_date', key: 'from', render: d => formatDate(d) },
    { title: 'To', dataIndex: 'to_date', key: 'to', render: d => formatDate(d) },
    { 
      title: 'Status', 
      key: 'status',
      render: (_, r) => {
        if (r.is_locked) return <Tag color="error">Locked</Tag>;
        if (r.is_active) return <Tag color="success">Active</Tag>;
        return <Tag color="blue">Past / Future</Tag>;
      }
    },
    {
      title: 'Actions',
      key: 'actions',
      render: (_, r) => (
        <div style={{ display: 'flex', gap: 8 }}>
          {!r.is_active && !r.is_locked && (
            <Button size="small" type="primary" ghost onClick={() => handleSetActive(r.id)} icon={<CheckCircle size={14}/>}>
              Set Active
            </Button>
          )}
          {!r.is_locked && (
            <Button size="small" danger onClick={() => handleLock(r.id)} icon={<Lock size={14}/>}>
              Lock
            </Button>
          )}
        </div>
      )
    }
  ];

  if (!company) return null;

  return (
    <div style={{ padding: 24, maxWidth: 900, margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <h1 style={{ fontSize: 20, fontWeight: 600, color: 'var(--text-primary)', margin: 0 }}>Financial Years</h1>
        <Button type="primary" icon={<Plus size={16}/>} onClick={() => setCreateOpen(true)}>
          New Financial Year
        </Button>
      </div>

      <div style={{ background: 'var(--card-bg)', borderRadius: 8, border: '1px solid var(--card-border)', overflow: 'hidden' }}>
        <Table 
          columns={columns} 
          dataSource={company.financial_years || []} 
          rowKey="id" 
          pagination={false}
          size="middle"
        />
      </div>

      <CreateFYModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        companyId={company?.id}
        onSuccess={() => { setCreateOpen(false); refreshCompany(); }}
      />
    </div>
  );
}
