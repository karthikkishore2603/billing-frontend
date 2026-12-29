/**
 * NAV_SECTIONS — single source of truth for sidebar navigation.
 * Used by: Sidebar, CommandPalette, ShellClient (for keyboard shortcuts).
 * Icon names are strings; Sidebar maps them to Lucide components via ICON_MAP.
 */

export const NAV_SECTIONS = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    icon: 'LayoutDashboard',
    shortcut: 'Alt+1',
    altKey: '1',
    href: '/',
    items: [],
  },
  {
    id: 'sales',
    label: 'Sales & Purchase',
    icon: 'FileText',
    shortcut: 'Alt+2',
    altKey: '2',
    items: [
      { label: 'Sales Invoice',     num: 1, href: '/sales/invoice/new',        shortcut: 'Alt+N' },
      { label: 'Purchase Invoice',  num: 2, href: '/purchase/invoice/new',     shortcut: 'Ctrl+P' },
      { label: 'Credit Note',       num: 3, href: '/sales/credit-note/new',    shortcut: 'Alt+Shift+C' },
      { label: 'Debit Note',        num: 4, href: '/purchase/debit-note/new',  shortcut: 'Alt+Shift+D' },
      { label: 'Quotation',         num: 5, href: '/sales/quotation/new',      shortcut: 'Alt+Shift+Q' },
      { label: 'Delivery Challan',  num: 6, href: '/sales/challan/new',        shortcut: 'Alt+Shift+L' },
    ],
  },
  {
    id: 'cash',
    label: 'Cash & Bank',
    icon: 'Wallet',
    shortcut: 'Alt+3',
    altKey: '3',
    items: [
      { label: 'Receipt Entry',       num: 1, href: '/cash/receipt/new',   shortcut: 'Ctrl+R' },
      { label: 'Payment Entry',       num: 2, href: '/cash/payment/new',   shortcut: 'Ctrl+M' },
      { label: 'Contra Entry',        num: 3, href: '/cash/contra/new',    shortcut: 'Alt+Shift+N' },
      { label: 'Bank Reconciliation', num: 4, href: '/cash/reconciliation',shortcut: 'Alt+Shift+R' },
    ],
  },
  {
    id: 'journal',
    label: 'Journal',
    icon: 'BookOpen',
    shortcut: 'Alt+4',
    altKey: '4',
    items: [
      { label: 'Stock Journal',   num: 1, href: '/journal/stock/new',   shortcut: 'Alt+Shift+J' },
      { label: 'Account Journal', num: 2, href: '/journal/account/new', shortcut: 'Alt+Shift+A' },
    ],
  },
  {
    id: 'parties',
    label: 'Parties & Accounts',
    icon: 'Users',
    shortcut: 'Alt+5',
    altKey: '5',
    items: [
      { label: 'Create / Alter Party',  num: 1, href: '/parties',           shortcut: 'Alt+P' },
      { label: 'Party Statement',       num: 2, href: '/parties/statement', shortcut: 'Alt+Shift+S' },
      { label: 'Account Groups',        num: 3, href: '/parties/groups',    shortcut: 'Alt+G' },
      { label: 'Create / Alter Ledger', num: 4, href: '/parties/ledger',    shortcut: 'Alt+Shift+E' },
    ],
  },
  {
    id: 'stock',
    label: 'Stock',
    icon: 'Package',
    shortcut: 'Alt+6',
    altKey: '6',
    items: [
      { label: 'Create / Alter Item', num: 1, href: '/stock/items',     shortcut: 'Alt+I' },
      { label: 'Item Category',       num: 2, href: '/stock/categories',shortcut: 'Alt+C' },
      { label: 'Units of Measure',    num: 3, href: '/stock/units',     shortcut: 'Alt+U' },
      { label: 'Opening Stock',       num: 4, href: '/stock/opening',   shortcut: 'Alt+S' },
      { label: 'Price List',          num: 5, href: '/stock/pricelist', shortcut: 'Alt+L' },
    ],
  },
  {
    id: 'reports',
    label: 'Reports',
    icon: 'BarChart2',
    shortcut: 'Alt+7',
    altKey: '7',
    items: [
      { label: 'Day Book',           num: 1,  href: '/reports/daybook',         shortcut: 'Ctrl+D' },
      { label: 'Cash Book',          num: 2,  href: '/reports/cashbook',        shortcut: 'Alt+Shift+H' },
      { label: 'Bank Book',          num: 3,  href: '/reports/bankbook',        shortcut: 'Alt+Shift+K' },
      { label: 'Ledger Report',      num: 4,  href: '/reports/ledger',          shortcut: 'Alt+Shift+M' },
      { label: 'Sales Register',     num: 5,  href: '/reports/sales',           shortcut: 'Alt+Shift+V' },
      { label: 'Purchase Register',  num: 6,  href: '/reports/purchase',        shortcut: 'Alt+Shift+P' },
      { label: 'Outstanding',        num: 7,  href: '/reports/outstanding',     shortcut: 'Ctrl+O' },
      { label: 'Ageing Report',      num: 8,  href: '/reports/ageing',          shortcut: 'Alt+Shift+Z' },
      { label: 'Party Statement',    num: 9,  href: '/reports/party-statement', shortcut: 'Alt+Shift+S' },
      { label: 'Stock Summary',      num: 10, href: '/reports/stock-summary',   shortcut: 'Alt+Shift+W' },
      { label: 'Stock Movement',     num: 11, href: '/reports/stock-movement',  shortcut: 'Alt+Shift+X' },
      { label: 'GSTR-1',             num: 12, href: '/reports/gstr1',           shortcut: 'Alt+Shift+1' },
      { label: 'GSTR-2',             num: 13, href: '/reports/gstr2',           shortcut: 'Alt+Shift+2' },
      { label: 'GST Summary',        num: 14, href: '/reports/gst-summary',     shortcut: 'Alt+Shift+3' },
      { label: 'Profit & Loss',      num: 15, href: '/reports/pl',              shortcut: 'Alt+Shift+F' },
      { label: 'Trial Balance',      num: 16, href: '/reports/trial-balance',   shortcut: 'Alt+Shift+T' },
    ],
  },
  {
    id: 'settings',
    label: 'Settings',
    icon: 'Settings',
    shortcut: 'Alt+8',
    altKey: '8',
    items: [
      { label: 'Company Profile',   num: 1, href: '/settings/company',        shortcut: 'Ctrl+Alt+C' },
      { label: 'GST Configuration', num: 2, href: '/settings/gst',            shortcut: 'Ctrl+Alt+G' },
      { label: 'Financial Year',    num: 3, href: '/settings/financial-year', shortcut: 'Ctrl+Alt+F' },
      { label: 'Invoice Settings',  num: 4, href: '/settings/invoice',        shortcut: 'Ctrl+Alt+I' },
      { label: 'Users & Roles',     num: 5, href: '/settings/users',          shortcut: 'Ctrl+Alt+U' },
      { label: 'Backup & Restore',  num: 6, href: '/settings/backup',         shortcut: 'Ctrl+Alt+B' },
    ],
  },
];

/** Flat list of all submenu items for searching */
export const ALL_NAV_ITEMS = NAV_SECTIONS.flatMap(s =>
  s.items.map(item => ({ ...item, sectionLabel: s.label, sectionId: s.id }))
);
