'use client';

import { demoFetch } from '@/lib/demo/request';

import { useEffect, useState, useCallback, useRef } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { requireAuth } from '@/lib/auth';
import TopBar from './TopBar';
import Sidebar from './Sidebar';
import StatusBar from './StatusBar';
import CommandPalette from './CommandPalette';
import ShortcutHelp from './ShortcutHelp';
import { useKeyboard } from '@/hooks/useKeyboard';
import { NAV_SECTIONS } from '@/lib/navigation';
import CreateCompanyModal from '@/components/company/CreateCompanyModal';
import CreateFYModal from '@/components/company/CreateFYModal';
import CompanySwitcherModal from '@/components/company/CompanySwitcherModal';

/* ── localStorage helper ── */
function getStoredExpanded() {
  if (typeof window === 'undefined') return false;
  try { const saved = localStorage.getItem('sidebar-expanded');
    return saved === null ? window.innerWidth >= 1280 : saved === 'true'; } catch { return false; }
}

export default function ShellClient({ children }) {
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    async function checkSetupAndAuth() {
      // First, check if system needs setup (this handles stale sessions when DB is wiped)
      try {
        const res = await demoFetch('/api/setup');
        if (res.ok) {
          const data = await res.json();
          if (data.setupRequired) {
            if (pathname !== '/setup') router.replace('/setup');
            return;
          } else if (pathname === '/setup') {
            router.replace('/login');
            return;
          }
        }
      } catch (err) {}

      // If setup is complete, enforce authentication for non-public pages
      if (pathname !== '/login' && pathname !== '/setup') {
        requireAuth();
      }
    }
    
    checkSetupAndAuth();
  }, [pathname, router]);

  /* ── UI state ── */
  const [paletteOpen, setPaletteOpen]   = useState(false);
  const [helpOpen, setHelpOpen]         = useState(false);
  const [sidebarExpanded, setSidebarExpanded] = useState(false); // SSR-safe default
  const [openSection, setOpenSection]   = useState(null); // section.id or null
  const [flashSectionId, setFlashSectionId] = useState(null); // brief visual flash
  const [mounted, setMounted]           = useState(false);
  const [createCompanyOpen, setCreateCompanyOpen] = useState(false);
  const [createFYOpen,      setCreateFYOpen]      = useState(false);
  const [switcherOpen,      setSwitcherOpen]      = useState(false);

  /* Sync from localStorage after hydration */
  useEffect(() => {
    setSidebarExpanded(getStoredExpanded());
    setMounted(true);
  }, []);

  /* ── Sidebar toggle ── */
  const toggleSidebar = useCallback(() => {
    setSidebarExpanded(prev => {
      const next = !prev;
      try { localStorage.setItem('sidebar-expanded', String(next)); } catch {}
      return next;
    });
  }, []);

  /* ── Flash helper: briefly highlights a sidebar section (400ms) ── */
  const flashSection = useCallback((id) => {
    setFlashSectionId(id);
    setTimeout(() => setFlashSectionId(null), 400);
  }, []);

  /* ── Navigate to a section by index (Alt+1-8) ── */
  const gotoSection = useCallback((sectionId) => {
    const section = NAV_SECTIONS.find(s => s.id === sectionId);
    if (!section) return;

    // Expand sidebar if collapsed
    setSidebarExpanded(prev => {
      if (!prev) {
        try { localStorage.setItem('sidebar-expanded', 'true'); } catch {}
        return true;
      }
      return prev;
    });

    // Open the accordion section
    if (section.items.length > 0) {
      setOpenSection(sectionId);
    } else {
      router.push(section.href || '/');
    }

    flashSection(sectionId);
  }, [router, flashSection]);

  /* ── Number key handler (1-9): navigate to item N in open section ── */
  const openSectionRef = useRef(openSection);
  const sidebarExpandedRef = useRef(sidebarExpanded);

  useEffect(() => {
    openSectionRef.current = openSection;
    sidebarExpandedRef.current = sidebarExpanded;
  }, [openSection, sidebarExpanded]);

  useEffect(() => {
    function onNumberKey(e) {
      // Only when not in an input
      const tag = e.target?.tagName?.toLowerCase() || '';
      if (tag === 'input' || tag === 'textarea' || e.target?.contentEditable === 'true') return;
      // Only digit keys 1-9, no modifiers
      if (e.ctrlKey || e.altKey || e.metaKey || e.shiftKey) return;
      if (!/^[1-9]$/.test(e.key)) return;

      const currentOpenSection = openSectionRef.current;
      if (!sidebarExpandedRef.current || !currentOpenSection) return;

      const section = NAV_SECTIONS.find(s => s.id === currentOpenSection);
      if (!section) return;

      const itemIdx = parseInt(e.key, 10) - 1;
      if (itemIdx < section.items.length) {
        e.preventDefault();
        router.push(section.items[itemIdx].href);
      }
    }
    window.addEventListener('keydown', onNumberKey);
    return () => window.removeEventListener('keydown', onNumberKey);
  }, [router]);

  /* ── ? key: show shortcut help (not in inputs) ── */
  useEffect(() => {
    function onHelp(e) {
      const tag = e.target.tagName.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || e.target.contentEditable === 'true') return;
      if (e.key === '?' && !e.ctrlKey && !e.altKey && !e.metaKey) {
        e.preventDefault();
        setHelpOpen(prev => !prev);
      }
    }
    window.addEventListener('keydown', onHelp);
    return () => window.removeEventListener('keydown', onHelp);
  }, []);

  /* ── useKeyboard: all SHORTCUTS-mapped global shortcuts ── */
  useKeyboard({
    // Global (allowInInput in SHORTCUTS definition)
    TOGGLE_SIDEBAR:   toggleSidebar,
    COMMAND_PALETTE:  () => { setPaletteOpen(true); },

    // Quick entry shortcuts
    NEW_SALES:        () => router.push('/sales/invoice/new'),
    NEW_PURCHASE:     () => router.push('/purchase/invoice/new'),
    NEW_RECEIPT:      () => router.push('/cash/receipt/new'),
    NEW_PAYMENT:      () => router.push('/cash/payment/new'),
    DAY_BOOK:         () => router.push('/reports/daybook'),
    OUTSTANDING:      () => router.push('/reports/outstanding'),

    // Section navigation
    GOTO_DASHBOARD:   () => gotoSection('dashboard'),
    GOTO_SALES:       () => gotoSection('sales'),
    GOTO_CASH:        () => gotoSection('cash'),
    GOTO_JOURNAL:     () => gotoSection('journal'),
    GOTO_PARTIES:     () => gotoSection('parties'),
    GOTO_STOCK:       () => gotoSection('stock'),
    GOTO_REPORTS:     () => gotoSection('reports'),
    GOTO_SETTINGS:    () => gotoSection('settings'),

    // Sales & Purchase
    NEW_CREDIT_NOTE:  () => router.push('/sales/credit-note/new'),
    NEW_DEBIT_NOTE:   () => router.push('/purchase/debit-note/new'),
    NEW_QUOTATION:    () => router.push('/sales/quotation/new'),
    NEW_CHALLAN:      () => router.push('/sales/challan/new'),

    // Cash & Bank
    NEW_CONTRA:       () => router.push('/cash/contra/new'),
    BANK_RECON:       () => router.push('/cash/reconciliation'),

    // Journal
    STOCK_JOURNAL:    () => router.push('/journal/stock/new'),
    ACCOUNT_JOURNAL:  () => router.push('/journal/account/new'),

    // Parties & Accounts
    GOTO_PARTIES_LIST: () => router.push('/parties'),
    PARTY_STATEMENT:   () => router.push('/parties/statement'),
    ACCOUNT_GROUPS:    () => router.push('/parties/groups'),
    GOTO_LEDGER:       () => router.push('/parties/ledger'),

    // Stock sub-navigation
    GOTO_STOCK_ITEMS:      () => router.push('/stock/items'),
    GOTO_STOCK_CATEGORIES: () => router.push('/stock/categories'),
    GOTO_STOCK_UNITS:      () => router.push('/stock/units'),
    GOTO_STOCK_OPENING:    () => router.push('/stock/opening'),
    GOTO_STOCK_PRICELIST:  () => router.push('/stock/pricelist'),

    // Reports
    REPORT_CASHBOOK:   () => router.push('/reports/cashbook'),
    REPORT_BANKBOOK:   () => router.push('/reports/bankbook'),
    REPORT_LEDGER:     () => router.push('/reports/ledger'),
    REPORT_SALES_REG:  () => router.push('/reports/sales'),
    REPORT_PURCHASE_REG:() => router.push('/reports/purchase'),
    REPORT_AGEING:     () => router.push('/reports/ageing'),
    REPORT_STOCK_SUM:  () => router.push('/reports/stock-summary'),
    REPORT_STOCK_MOV:  () => router.push('/reports/stock-movement'),
    REPORT_GSTR1:      () => router.push('/reports/gstr1'),
    REPORT_GSTR2:      () => router.push('/reports/gstr2'),
    REPORT_GST_SUM:    () => router.push('/reports/gst-summary'),
    REPORT_PL:         () => router.push('/reports/pl'),
    REPORT_TRIAL:      () => router.push('/reports/trial-balance'),

    // Settings
    SETTING_COMPANY:   () => router.push('/settings/company'),
    SETTING_GST:       () => router.push('/settings/gst'),
    SETTING_FY:        () => router.push('/settings/financial-year'),
    SETTING_INVOICE:   () => router.push('/settings/invoice'),
    SETTING_USERS:     () => router.push('/settings/users'),
    SETTING_BACKUP:    () => router.push('/settings/backup'),
  });

  const sidebarWidth = sidebarExpanded ? 240 : 64;

  const isAuthPage = pathname === '/login' || pathname === '/setup';

  if (isAuthPage) {
    return <>{children}</>;
  }

  return (
    <div style={{ display: 'flex', height: '100vh', background: 'var(--content-bg)', overflow: 'hidden' }}>
      <Sidebar
        expanded={sidebarExpanded}
        onToggle={toggleSidebar}
        openSection={openSection}
        onOpenSection={setOpenSection}
        flashSectionId={flashSectionId}
      />

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0, position: 'relative' }}>
        <TopBar onOpenSwitcher={() => setSwitcherOpen(true)} />

        <main className="billing-workspace"
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            minHeight: 0,
          }}
        >
          {children}
        </main>
      </div>

      <StatusBar
        sidebarWidth={mounted ? sidebarWidth : 52}
        onHelpOpen={() => setHelpOpen(true)}
      />

      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
      />

      <ShortcutHelp
        open={helpOpen}
        onClose={() => setHelpOpen(false)}
      />

      <CreateCompanyModal
        open={createCompanyOpen}
        onClose={() => setCreateCompanyOpen(false)}
      />

      <CreateFYModal
        open={createFYOpen}
        onClose={() => setCreateFYOpen(false)}
      />

      <CompanySwitcherModal
        open={switcherOpen}
        onClose={() => setSwitcherOpen(false)}
        onCreateCompany={() => setCreateCompanyOpen(true)}
        onCreateFY={() => setCreateFYOpen(true)}
      />
    </div>
  );
}
