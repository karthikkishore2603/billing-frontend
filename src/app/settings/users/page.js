'use client';

import { demoFetch } from '@/lib/demo/request';

import { useState, useEffect } from 'react';
import { Table, Button, Drawer, Input, Select, Switch, notification, Tag } from 'antd';
import { useCompany } from '@/context/CompanyContext';
import { Plus, Edit } from 'lucide-react';

const ROLE_COLORS = {
  OWNER: 'volcano',
  ACCOUNTANT: 'blue',
  STAFF: 'default'
};

const PERMISSIONS = [
  { module: 'Sales', roles: { OWNER: ['View', 'Create', 'Edit', 'Delete'], ACCOUNTANT: ['View', 'Create', 'Edit'], STAFF: ['View', 'Create'] } },
  { module: 'Purchases', roles: { OWNER: ['View', 'Create', 'Edit', 'Delete'], ACCOUNTANT: ['View', 'Create', 'Edit'], STAFF: ['View'] } },
  { module: 'Stock & Inventory', roles: { OWNER: ['View', 'Create', 'Edit', 'Delete'], ACCOUNTANT: ['View', 'Create'], STAFF: ['View'] } },
  { module: 'Financial Reports', roles: { OWNER: ['View', 'Export'], ACCOUNTANT: ['View', 'Export'], STAFF: ['None'] } },
  { module: 'Settings', roles: { OWNER: ['Full Access'], ACCOUNTANT: ['None'], STAFF: ['None'] } },
];

export default function UsersSettingsPage() {
  const { company } = useCompany();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({ name: '', username: '', password: '', confirm_password: '', role: 'STAFF', is_active: true });

  useEffect(() => {
    if (company) fetchUsers();
  }, [company]);

  const fetchUsers = async () => {
    try {
      const res = await demoFetch(`/api/users?company_id=${company.id}`);
      const json = await res.json();
      setUsers(json.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenDrawer = (user = null) => {
    if (user) {
      setEditingUser(user);
      setFormData({ name: user.name, username: user.username, password: '', confirm_password: '', role: user.role, is_active: user.is_active });
    } else {
      setEditingUser(null);
      setFormData({ name: '', username: '', password: '', confirm_password: '', role: 'STAFF', is_active: true });
    }
    setDrawerOpen(true);
  };

  const handleSave = async () => {
    if (!formData.name || !formData.username) return notification.error({ message: 'Name and Username are required' });
    if (!editingUser && !formData.password) return notification.error({ message: 'Password is required for new users' });
    if (formData.password && formData.password !== formData.confirm_password) return notification.error({ message: 'Passwords do not match' });

    setSaving(true);
    try {
      const method = editingUser ? 'PUT' : 'POST';
      const payload = { ...formData, company_id: company.id };
      if (editingUser) payload.id = editingUser.id;
      if (!formData.password) delete payload.password;

      const res = await demoFetch('/api/users', {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to save user');
      
      notification.success({ message: `User ${editingUser ? 'updated' : 'added'} successfully` });
      setDrawerOpen(false);
      fetchUsers();
    } catch (err) {
      notification.error({ message: err.message });
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    { title: 'Name', dataIndex: 'name', key: 'name', render: t => <strong style={{ color: '#111844' }}>{t}</strong> },
    { title: 'Username', dataIndex: 'username', key: 'username', render: t => <span style={{ fontFamily: 'monospace' }}>{t}</span> },
    { title: 'Role', dataIndex: 'role', key: 'role', render: t => <Tag color={ROLE_COLORS[t] || 'default'}>{t}</Tag> },
    { title: 'Status', dataIndex: 'is_active', key: 'status', render: v => v ? <Tag color="success">Active</Tag> : <Tag color="error">Inactive</Tag> },
    { title: 'Last Login', dataIndex: 'last_login', key: 'last_login', render: v => v ? new Date(v).toLocaleString() : '-' },
    {
      title: 'Actions',
      key: 'actions',
      render: (_, r) => (
        <Button size="small" type="text" icon={<Edit size={14} />} onClick={() => handleOpenDrawer(r)}>Edit</Button>
      )
    }
  ];

  if (!company) return null;

  return (
    <div style={{ padding: 24, maxWidth: 1000, margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <h1 style={{ fontSize: 20, fontWeight: 600, color: 'var(--text-primary)', margin: 0 }}>Users & Roles</h1>
        <Button type="primary" icon={<Plus size={16}/>} onClick={() => handleOpenDrawer()}>Add User</Button>
      </div>

      <div style={{ background: 'var(--card-bg)', borderRadius: 8, border: '1px solid var(--card-border)', overflow: 'hidden' }}>
        <Table columns={columns} dataSource={users} rowKey="id" pagination={false} loading={loading} />
      </div>

      <Drawer
        title={editingUser ? 'Edit User' : 'Add User'}
        width={480}
        onClose={() => setDrawerOpen(false)}
        open={drawerOpen}
        extra={<Button type="primary" onClick={handleSave} loading={saving}>Save User</Button>}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div>
            <label style={{ display: 'block', marginBottom: 6, fontSize: 13, color: 'var(--text-secondary)' }}>Full Name *</label>
            <Input value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} />
          </div>
          <div>
            <label style={{ display: 'block', marginBottom: 6, fontSize: 13, color: 'var(--text-secondary)' }}>Username * (Unique, lowercase)</label>
            <Input value={formData.username} onChange={e => setFormData({...formData, username: e.target.value.toLowerCase()})} disabled={!!editingUser} />
          </div>
          <div>
            <label style={{ display: 'block', marginBottom: 6, fontSize: 13, color: 'var(--text-secondary)' }}>
              {editingUser ? 'Reset Password (leave blank to keep current)' : 'Password *'}
            </label>
            <Input.Password value={formData.password} onChange={e => setFormData({...formData, password: e.target.value})} />
          </div>
          <div>
            <label style={{ display: 'block', marginBottom: 6, fontSize: 13, color: 'var(--text-secondary)' }}>Confirm Password *</label>
            <Input.Password value={formData.confirm_password} onChange={e => setFormData({...formData, confirm_password: e.target.value})} />
          </div>
          <div>
            <label style={{ display: 'block', marginBottom: 6, fontSize: 13, color: 'var(--text-secondary)' }}>Role</label>
            <Select 
              value={formData.role} 
              onChange={v => setFormData({...formData, role: v})} 
              style={{ width: '100%' }}
              options={[
                { label: 'Owner (Full Access)', value: 'OWNER' },
                { label: 'Accountant (Manage Vouchers)', value: 'ACCOUNTANT' },
                { label: 'Staff (View Only)', value: 'STAFF' }
              ]}
            />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 8 }}>
            <Switch checked={formData.is_active} onChange={v => setFormData({...formData, is_active: v})} />
            <span>User is Active</span>
          </div>
        </div>

        <div style={{ marginTop: 32, paddingTop: 24, borderTop: '1px solid var(--card-border)' }}>
          <h3 style={{ fontSize: 14, fontWeight: 600, marginBottom: 12 }}>Permissions Preview ({formData.role})</h3>
          <div style={{ border: '1px solid var(--card-border)', borderRadius: 6, overflow: 'hidden' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
              <thead style={{ background: 'var(--panel-bg)', textAlign: 'left' }}>
                <tr>
                  <th style={{ padding: '8px 12px', borderBottom: '1px solid var(--card-border)' }}>Module</th>
                  <th style={{ padding: '8px 12px', borderBottom: '1px solid var(--card-border)' }}>Access</th>
                </tr>
              </thead>
              <tbody>
                {PERMISSIONS.map(p => (
                  <tr key={p.module}>
                    <td style={{ padding: '8px 12px', borderBottom: '1px solid var(--card-border)' }}>{p.module}</td>
                    <td style={{ padding: '8px 12px', borderBottom: '1px solid var(--card-border)', color: 'var(--text-secondary)' }}>
                      {p.roles[formData.role].join(', ')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </Drawer>
    </div>
  );
}
