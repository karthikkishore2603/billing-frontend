/**
 * SHORTCUTS — single source of truth for all keyboard shortcuts.
 * Each entry: { key, ctrl?, alt?, shift?, allowInInput?, label }
 * allowInInput: if true, shortcut fires even when user is typing in an input/textarea
 */

export const SHORTCUTS = {
  // ── Global ──────────────────────────────────────────────────────────
  TOGGLE_SIDEBAR:   { key: 'b', ctrl: true,  allowInInput: true,  label: 'Ctrl+B' },
  COMMAND_PALETTE:  { key: 'k', ctrl: true,  allowInInput: true,  label: 'Ctrl+K' },
  SHORTCUT_HELP:    { key: '?',              allowInInput: false, label: '?' },

  // ── Quick entry ─────────────────────────────────────────────────────
  NEW_SALES:        { key: 'n', alt: true,   label: 'Alt+N' },
  NEW_PURCHASE:     { key: 'p', ctrl: true,  label: 'Ctrl+P' },
  NEW_RECEIPT:      { key: 'r', ctrl: true,  label: 'Ctrl+R' },
  NEW_PAYMENT:      { key: 'm', ctrl: true,  label: 'Ctrl+M' },
  DAY_BOOK:         { key: 'd', ctrl: true,  label: 'Ctrl+D' },
  OUTSTANDING:      { key: 'o', ctrl: true,  label: 'Ctrl+O' },

  // ── Section navigation ───────────────────────────────────────────────
  GOTO_DASHBOARD:   { key: '1', alt: true,   label: 'Alt+1' },
  GOTO_SALES:       { key: '2', alt: true,   label: 'Alt+2' },
  GOTO_CASH:        { key: '3', alt: true,   label: 'Alt+3' },
  GOTO_JOURNAL:     { key: '4', alt: true,   label: 'Alt+4' },
  GOTO_PARTIES:     { key: '5', alt: true,   label: 'Alt+5' },
  GOTO_STOCK:       { key: '6', alt: true,   label: 'Alt+6' },
  GOTO_REPORTS:     { key: '7', alt: true,   label: 'Alt+7' },
  GOTO_SETTINGS:    { key: '8', alt: true,   label: 'Alt+8' },

  // ── Stock Sub-navigation ────────────────────────────────────────────
  GOTO_STOCK_ITEMS:      { key: 'i', alt: true,   label: 'Alt+I' },
  GOTO_STOCK_CATEGORIES: { key: 'c', alt: true,   label: 'Alt+C' },
  GOTO_STOCK_UNITS:      { key: 'u', alt: true,   label: 'Alt+U' },
  GOTO_STOCK_OPENING:    { key: 's', alt: true,   label: 'Alt+S' },
  GOTO_STOCK_PRICELIST:  { key: 'l', alt: true,   label: 'Alt+L' },

  // ── Sales & Purchase Sub-navigation ─────────────────────────────────
  NEW_CREDIT_NOTE:  { key: 'c', alt: true, shift: true, label: 'Alt+Shift+C' },
  NEW_DEBIT_NOTE:   { key: 'd', alt: true, shift: true, label: 'Alt+Shift+D' },
  NEW_QUOTATION:    { key: 'q', alt: true, shift: true, label: 'Alt+Shift+Q' },
  NEW_CHALLAN:      { key: 'l', alt: true, shift: true, label: 'Alt+Shift+L' },

  // ── Cash & Bank Sub-navigation ──────────────────────────────────────
  NEW_CONTRA:       { key: 'n', alt: true, shift: true, label: 'Alt+Shift+N' },
  BANK_RECON:       { key: 'r', alt: true, shift: true, label: 'Alt+Shift+R' },

  // ── Journal Sub-navigation ──────────────────────────────────────────
  STOCK_JOURNAL:    { key: 'j', alt: true, shift: true, label: 'Alt+Shift+J' },
  ACCOUNT_JOURNAL:  { key: 'a', alt: true, shift: true, label: 'Alt+Shift+A' },

  // ── Parties & Accounts Sub-navigation ───────────────────────────────
  GOTO_PARTIES_LIST: { key: 'p', alt: true, label: 'Alt+P' },
  PARTY_STATEMENT:   { key: 's', alt: true, shift: true, label: 'Alt+Shift+S' },
  ACCOUNT_GROUPS:    { key: 'g', alt: true, label: 'Alt+G' },
  GOTO_LEDGER:       { key: 'e', alt: true, shift: true, label: 'Alt+Shift+E' },

  // ── Reports Sub-navigation ──────────────────────────────────────────
  REPORT_CASHBOOK:   { key: 'h', alt: true, shift: true, label: 'Alt+Shift+H' },
  REPORT_BANKBOOK:   { key: 'k', alt: true, shift: true, label: 'Alt+Shift+K' },
  REPORT_LEDGER:     { key: 'm', alt: true, shift: true, label: 'Alt+Shift+M' },
  REPORT_SALES_REG:  { key: 'v', alt: true, shift: true, label: 'Alt+Shift+V' },
  REPORT_PURCHASE_REG:{ key: 'p', alt: true, shift: true, label: 'Alt+Shift+P' },
  REPORT_AGEING:     { key: 'z', alt: true, shift: true, label: 'Alt+Shift+Z' },
  REPORT_STOCK_SUM:  { key: 'w', alt: true, shift: true, label: 'Alt+Shift+W' },
  REPORT_STOCK_MOV:  { key: 'x', alt: true, shift: true, label: 'Alt+Shift+X' },
  REPORT_GSTR1:      { key: '1', alt: true, shift: true, label: 'Alt+Shift+1' },
  REPORT_GSTR2:      { key: '2', alt: true, shift: true, label: 'Alt+Shift+2' },
  REPORT_GST_SUM:    { key: '3', alt: true, shift: true, label: 'Alt+Shift+3' },
  REPORT_PL:         { key: 'f', alt: true, shift: true, label: 'Alt+Shift+F' },
  REPORT_TRIAL:      { key: 't', alt: true, shift: true, label: 'Alt+Shift+T' },

  // ── Settings Sub-navigation ─────────────────────────────────────────
  SETTING_COMPANY:   { key: 'c', ctrl: true, alt: true, label: 'Ctrl+Alt+C' },
  SETTING_GST:       { key: 'g', ctrl: true, alt: true, label: 'Ctrl+Alt+G' },
  SETTING_FY:        { key: 'f', ctrl: true, alt: true, label: 'Ctrl+Alt+F' },
  SETTING_INVOICE:   { key: 'i', ctrl: true, alt: true, label: 'Ctrl+Alt+I' },
  SETTING_USERS:     { key: 'u', ctrl: true, alt: true, label: 'Ctrl+Alt+U' },
  SETTING_BACKUP:    { key: 'b', ctrl: true, alt: true, label: 'Ctrl+Alt+B' },
}
