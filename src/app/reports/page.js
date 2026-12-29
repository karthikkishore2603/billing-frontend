'use client';

import { useRouter } from 'next/navigation';
import { 
  BookOpen, Coins, Landmark, FileText, 
  ShoppingCart, AlertCircle, Clock, Users,
  PackageSearch, ArrowLeftRight, FileSpreadsheet,
  Calculator, PieChart, Activity
} from 'lucide-react';

export default function ReportsPage() {
  const router = useRouter();

  const sections = [
    {
      title: 'Books of Accounts',
      reports: [
        { name: 'Day Book', desc: 'All transactions for a day/period', icon: BookOpen, shortcut: 'Ctrl+D', path: '/reports/daybook' },
        { name: 'Cash Book', desc: 'Cash receipts and payments', icon: Coins, path: '/reports/cashbook' },
        { name: 'Bank Book', desc: 'Bank receipts and payments', icon: Landmark, path: '/reports/bankbook' },
        { name: 'Ledger Report', desc: 'Account ledger statement', icon: FileText, path: '/reports/ledger' },
      ]
    },
    {
      title: 'Sales & Purchase',
      reports: [
        { name: 'Sales Register', desc: 'All sales invoices in a period', icon: ShoppingCart, path: '/reports/sales' },
        { name: 'Purchase Register', desc: 'All purchase invoices', icon: ShoppingCart, path: '/reports/purchase' },
        { name: 'Outstanding', desc: 'Receivables and Payables', icon: AlertCircle, shortcut: 'Ctrl+O', path: '/reports/outstanding' },
        { name: 'Ageing Report', desc: 'Overdue invoices by bucket', icon: Clock, path: '/reports/ageing' },
        { name: 'Party Statement', desc: 'Customer/Supplier statement', icon: Users, path: '/reports/party-statement' },
      ]
    },
    {
      title: 'Stock',
      reports: [
        { name: 'Stock Summary', desc: 'Current stock position', icon: PackageSearch, path: '/reports/stock-summary' },
        { name: 'Stock Movement', desc: 'Item-wise IN/OUT history', icon: ArrowLeftRight, path: '/reports/stock-movement' },
      ]
    },
    {
      title: 'GST',
      reports: [
        { name: 'GSTR-1', desc: 'Outward supplies (Sales)', icon: FileSpreadsheet, path: '/reports/gstr1' },
        { name: 'GSTR-2', desc: 'Inward supplies (Purchase)', icon: FileSpreadsheet, path: '/reports/gstr2' },
        { name: 'GST Summary', desc: 'Output vs Input Tax', icon: Calculator, path: '/reports/gst-summary' },
      ]
    },
    {
      title: 'Financial',
      reports: [
        { name: 'Profit & Loss', desc: 'Income vs Expense', icon: PieChart, path: '/reports/pl' },
        { name: 'Trial Balance', desc: 'Ledger closing balances', icon: Activity, path: '/reports/trial-balance' },
      ]
    }
  ];

  return (
    <div style={{ padding: '32px 40px', maxWidth: 1200, margin: '0 auto' }}>
      <h1 style={{ fontSize: 24, fontWeight: 600, color: '#111844', marginBottom: 32 }}>Reports & Analytics</h1>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 40 }}>
        {sections.map(section => (
          <div key={section.title}>
            <h2 style={{ fontSize: 13, fontWeight: 600, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 16 }}>
              {section.title}
            </h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 20 }}>
              {section.reports.map(report => (
                <div 
                  key={report.name}
                  onClick={() => router.push(report.path)}
                  style={{
                    background: 'var(--card-bg)', border: '1px solid var(--card-border)', borderRadius: 12, padding: 20,
                    cursor: 'pointer', transition: 'all 0.2s', display: 'flex', flexDirection: 'column',
                    boxShadow: '0 1px 2px rgba(0,0,0,0.02)'
                  }}
                  onMouseEnter={e => {
                    e.currentTarget.style.borderColor = '#111844';
                    e.currentTarget.style.boxShadow = '0 4px 12px rgba(17,24,68,0.08)';
                    e.currentTarget.style.transform = 'translateY(-2px)';
                  }}
                  onMouseLeave={e => {
                    e.currentTarget.style.borderColor = '#E8EAED';
                    e.currentTarget.style.boxShadow = '0 1px 2px rgba(0,0,0,0.02)';
                    e.currentTarget.style.transform = 'translateY(0)';
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                    <div style={{ width: 40, height: 40, borderRadius: 8, background: '#F3F4F6', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <report.icon size={20} color="#4B5694" />
                    </div>
                    {report.shortcut && (
                      <div style={{ fontSize: 10, color: '#9CA3AF', background: '#F9FAFB', border: '1px solid var(--card-border)', padding: '2px 6px', borderRadius: 4, fontFamily: 'monospace' }}>
                        {report.shortcut}
                      </div>
                    )}
                  </div>
                  <h3 style={{ fontSize: 15, fontWeight: 600, color: '#111844', margin: '0 0 4px 0' }}>{report.name}</h3>
                  <p style={{ fontSize: 12, color: '#6B7280', margin: 0, lineHeight: 1.4 }}>{report.desc}</p>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
