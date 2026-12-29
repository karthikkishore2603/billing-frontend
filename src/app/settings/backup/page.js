'use client';

import { demoFetch } from '@/lib/demo/request';

import { useState, useEffect } from 'react';
import { Button, Table, notification, Modal, Switch, Select } from 'antd';
import { DatabaseBackup, Download, RefreshCcw, History, AlertTriangle } from 'lucide-react';
import { useCompany } from '@/context/CompanyContext';

export default function BackupRestorePage() {
  const { company, refreshCompany } = useCompany();
  const [backups, setBackups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  
  // Auto Backup State
  const [autoBackup, setAutoBackup] = useState(false);
  const [autoBackupTime, setAutoBackupTime] = useState('20:00');

  useEffect(() => {
    fetchBackups();
    // Load local auto backup preferences if needed, or from company context
    if (company) {
      setAutoBackup(company.auto_backup_enabled || false);
      setAutoBackupTime(company.auto_backup_time || '20:00');
    }
  }, [company]);

  const fetchBackups = async () => {
    try {
      const res = await demoFetch('/api/backup/list');
      const json = await res.json();
      setBackups(json.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateBackup = async () => {
    setCreating(true);
    try {
      const res = await demoFetch('/api/backup/create', { method: 'POST' });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to create backup');
      
      notification.success({ message: 'Backup created successfully', description: json.data.filename });
      fetchBackups();
    } catch (err) {
      notification.error({ message: err.message });
    } finally {
      setCreating(false);
    }
  };

  const handleRestore = (filename) => {
    Modal.confirm({
      title: 'Restore Database?',
      icon: <AlertTriangle color="#DC2626" />,
      content: (
        <div>
          <p style={{ color: '#DC2626', fontWeight: 600 }}>WARNING: This will replace your current database with the backup.</p>
          <p>Any data entered after this backup was created will be permanently lost.</p>
          <p style={{ marginTop: 8 }}>Backup File: <strong>{filename}</strong></p>
        </div>
      ),
      okText: 'Yes, Restore Now',
      okType: 'danger',
      onOk: async () => {
        try {
          const res = await demoFetch('/api/backup/restore', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ filename })
          });
          const json = await res.json();
          if (!res.ok) throw new Error(json.error || 'Failed to restore backup');
          
          notification.success({ message: 'Database Restored', description: 'The page will now reload.' });
          setTimeout(() => window.location.reload(), 1500);
        } catch (err) {
          notification.error({ message: err.message });
        }
      }
    });
  };

  const handleSaveAutoBackup = async () => {
    if (!company) return;
    try {
      const res = await demoFetch(`/api/companies/${company.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ auto_backup_enabled: autoBackup, auto_backup_time: autoBackupTime })
      });
      if (!res.ok) throw new Error('Failed to save settings');
      notification.success({ message: 'Auto backup settings saved' });
      refreshCompany();
    } catch (err) {
      notification.error({ message: err.message });
    }
  };

  const columns = [
    { title: 'File Name', dataIndex: 'filename', key: 'filename', render: t => <strong style={{ color: '#111844' }}>{t}</strong> },
    { title: 'Size', dataIndex: 'size', key: 'size' },
    { title: 'Created At', dataIndex: 'created_at', key: 'created_at', render: v => new Date(v).toLocaleString() },
    {
      title: 'Actions',
      key: 'actions',
      render: (_, r) => (
        <div style={{ display: 'flex', gap: 8 }}>
          <Button size="small" type="primary" danger ghost onClick={() => handleRestore(r.filename)}>Restore</Button>
          <Button size="small" icon={<Download size={14} />} href={r.url} download={r.filename}>Download</Button>
        </div>
      )
    }
  ];

  return (
    <div style={{ padding: 24, maxWidth: 900, margin: '0 auto' }}>
      <h1 style={{ fontSize: 20, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 24 }}>Backup & Restore</h1>

      <div style={{ display: 'flex', gap: 24, marginBottom: 24 }}>
        {/* Manual Backup Card */}
        <div style={{ flex: 1, background: 'var(--card-bg)', padding: 24, borderRadius: 8, border: '1px solid var(--card-border)', display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
          <div style={{ width: 48, height: 48, background: '#EFF6FF', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#3B82F6', marginBottom: 16 }}>
            <DatabaseBackup size={24} />
          </div>
          <h2 style={{ fontSize: 16, fontWeight: 600, marginBottom: 8 }}>Manual Backup</h2>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 20 }}>Create an instant snapshot of your entire database right now.</p>
          <Button type="primary" size="large" icon={<DatabaseBackup size={16} />} onClick={handleCreateBackup} loading={creating}>
            Create Backup Now
          </Button>
        </div>

        {/* Auto Backup Card */}
        <div style={{ flex: 1, background: 'var(--card-bg)', padding: 24, borderRadius: 8, border: '1px solid var(--card-border)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
            <div style={{ width: 40, height: 40, background: '#ECFDF5', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#10B981' }}>
              <RefreshCcw size={20} />
            </div>
            <div>
              <h2 style={{ fontSize: 16, fontWeight: 600, margin: 0 }}>Auto Backup</h2>
              <p style={{ fontSize: 12, color: 'var(--text-secondary)', margin: 0 }}>Schedule daily backups</p>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
            <span style={{ fontSize: 14, fontWeight: 500 }}>Enable Auto Backup</span>
            <Switch checked={autoBackup} onChange={setAutoBackup} />
          </div>

          {autoBackup && (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
              <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>Backup Time</span>
              <Input type="time" value={autoBackupTime} onChange={e => setAutoBackupTime(e.target.value)} style={{ width: 120 }} />
            </div>
          )}

          <Button type="default" block onClick={handleSaveAutoBackup}>Save Settings</Button>
        </div>
      </div>

      <div style={{ background: 'var(--card-bg)', borderRadius: 8, border: '1px solid var(--card-border)', overflow: 'hidden' }}>
        <div style={{ padding: '16px 24px', borderBottom: '1px solid var(--card-border)', display: 'flex', alignItems: 'center', gap: 8 }}>
          <History size={18} color="var(--text-secondary)" />
          <h2 style={{ fontSize: 16, fontWeight: 600, margin: 0 }}>Backup History</h2>
        </div>
        <Table columns={columns} dataSource={backups} rowKey="filename" pagination={{ pageSize: 10 }} loading={loading} />
      </div>
    </div>
  );
}
