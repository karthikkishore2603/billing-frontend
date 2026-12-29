
import { demoFetch } from '@/lib/demo/request';
const BASE_URL = ''

async function apiFetch(url, options = {}) {
  try {
    const res = await demoFetch(`${BASE_URL}${url}`, {
      headers: { 'Content-Type': 'application/json' },
      ...options,
    })
    const data = await res.json()
    if (!data.success) {
      const error = new Error(data.error || 'API error')
      error.data = data
      throw error
    }
    return data.data
  } catch (err) {
    console.error('API Error:', url, err.message)
    throw err
  }
}

export const api = {
  // ── Companies (multi-company) ──────────────────────────────────────────────
  getAllCompanies: () => apiFetch('/api/companies'),
  getCompanyById: (id) => apiFetch(`/api/companies/${id}`),
  createCompany: (data) => apiFetch('/api/companies', { method: 'POST', body: JSON.stringify(data) }),
  updateCompany: (id, data) => apiFetch(`/api/companies/${id}`, { method: 'PUT', body: JSON.stringify(data) }),

  // Financial Years
  createFinancialYear: (data) => apiFetch('/api/financial-years', { method: 'POST', body: JSON.stringify(data) }),

  // ── Account Groups ────────────────────────────────────────────────────────
  getAccountGroups: (params = {}) => {
    const q = new URLSearchParams(params).toString()
    return apiFetch(`/api/account-groups${q ? '?' + q : ''}`)
  },
  getAccountGroup: (id) => apiFetch(`/api/account-groups/${id}`),
  createAccountGroup: (data) => apiFetch('/api/account-groups', {
    method: 'POST', body: JSON.stringify(data)
  }),
  updateAccountGroup: (id, data) => apiFetch(`/api/account-groups/${id}`, {
    method: 'PUT', body: JSON.stringify(data)
  }),
  deleteAccountGroup: (id) => apiFetch(`/api/account-groups/${id}`, { method: 'DELETE' }),

  // ── Ledgers ───────────────────────────────────────────────────────────────
  getLedgers: (params = {}) => {
    const q = new URLSearchParams(params).toString()
    return apiFetch(`/api/ledgers${q ? '?' + q : ''}`)
  },
  getLedger: (id) => apiFetch(`/api/ledgers/${id}`),
  createLedger: (data) => apiFetch('/api/ledgers', {
    method: 'POST', body: JSON.stringify(data)
  }),
  updateLedger: (id, data) => apiFetch(`/api/ledgers/${id}`, {
    method: 'PUT', body: JSON.stringify(data)
  }),
  deleteLedger: (id) => apiFetch(`/api/ledgers/${id}`, { method: 'DELETE' }),
  getLedgerStatement: (id, params = {}) => {
    const q = new URLSearchParams(params).toString()
    return apiFetch(`/api/ledgers/${id}/statement${q ? '?' + q : ''}`)
  },

  // ── Party Statement ───────────────────────────────────────────────────────
  getPartyStatement: (partyId, params = {}) => {
    if (typeof partyId === 'object') {
      return apiFetch('/api/reports/party-statement?' + new URLSearchParams(partyId))
    }
    const q = new URLSearchParams(params).toString()
    return apiFetch(`/api/parties/${partyId}/statement${q ? '?' + q : ''}`)
  },

  // ── Legacy single-company endpoint (kept for compatibility) ────────────────
  getCompany: () => apiFetch('/api/company'),

  // ── Dashboard ─────────────────────────────────────────────────────────────
  getDashboard: (params = {}) => {
    const q = new URLSearchParams(params).toString()
    return apiFetch(`/api/dashboard${q ? '?' + q : ''}`)
  },

  // ── GST Rates ─────────────────────────────────────────────────────────────
  getGstRates: (params = {}) => {
    const q = new URLSearchParams(params).toString()
    return apiFetch(`/api/gst-rates${q ? '?' + q : ''}`)
  },

  // ── Units ─────────────────────────────────────────────────────────────────
  getUnits: (params = {}) => {
    const q = new URLSearchParams(params).toString()
    return apiFetch(`/api/units${q ? '?' + q : ''}`)
  },
  createUnit: (data) => apiFetch('/api/units', { method: 'POST', body: JSON.stringify(data) }),
  updateUnit: (id, data) => apiFetch(`/api/units/${id}`, { method: 'PUT', body: JSON.stringify(data) }),

  // ── Stock Groups ────────────────────────────────────────────────────────
  getStockGroups: (params = {}) => {
    const q = new URLSearchParams(params).toString()
    return apiFetch(`/api/stock-groups${q ? '?' + q : ''}`)
  },
  createStockGroup: (data) => apiFetch('/api/stock-groups', {
    method: 'POST', body: JSON.stringify(data)
  }),
  updateStockGroup: (id, data) => apiFetch(`/api/stock-groups/${id}`, {
    method: 'PUT', body: JSON.stringify(data)
  }),

  // ── Stock Items ───────────────────────────────────────────────────────────
  getStockItems: (params = {}) => {
    const q = new URLSearchParams(params).toString()
    return apiFetch(`/api/stock-items${q ? '?' + q : ''}`)
  },
  getStockItem: (id) => apiFetch(`/api/stock-items/${id}`),
  createStockItem: (data) =>
    apiFetch('/api/stock-items', { method: 'POST', body: JSON.stringify(data) }),
  updateStockItem: (id, data) =>
    apiFetch(`/api/stock-items/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  adjustStock: (id, data) => apiFetch(
    `/api/stock-items/${id}/adjust`,
    { method: 'POST', body: JSON.stringify(data) }
  ),
  getStockMovements: (id, params = {}) => {
    const q = new URLSearchParams(params).toString()
    return apiFetch(`/api/stock-items/${id}/movements${q ? '?' + q : ''}`)
  },

  // ── Parties ───────────────────────────────────────────────────────────────
  getParties: (params = {}) => {
    const q = new URLSearchParams(params).toString()
    return apiFetch(`/api/parties${q ? '?' + q : ''}`)
  },
  searchParties: (q) => apiFetch(`/api/parties/search?q=${encodeURIComponent(q)}`),
  createParty: (data) =>
    apiFetch('/api/parties', { method: 'POST', body: JSON.stringify(data) }),
  getParty: (id, company_id) => apiFetch(`/api/parties/${id}?company_id=${company_id}`),
  updateParty: (id, data) =>
    apiFetch(`/api/parties/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  verifyGstin: (gstin) => apiFetch(`/api/gstin-verify?gstin=${encodeURIComponent(gstin)}`),

  // ── Organisations ─────────────────────────────────────────────────────────
  createOrganisation: (data) =>
    apiFetch('/api/organisations', { method: 'POST', body: JSON.stringify(data) }),
  updateOrganisation: (id, data) =>
    apiFetch(`/api/organisations/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  getOrgStatement: (id, params = {}) => {
    const q = new URLSearchParams(params).toString()
    return apiFetch(`/api/organisations/${id}/statement${q ? '?' + q : ''}`)
  },

  // ── Invoices ──────────────────────────────────────────────────────────────
  getInvoices: (params = {}) => {
    const q = new URLSearchParams(params).toString()
    return apiFetch(`/api/invoices${q ? '?' + q : ''}`)
  },
  createInvoice: (data) =>
    apiFetch('/api/invoices', { method: 'POST', body: JSON.stringify(data) }),
  getInvoice: (id) => apiFetch(`/api/invoices/${id}`),
  cancelInvoice: (id) => apiFetch(`/api/invoices/${id}`, { method: 'DELETE' }),
  addPaymentToInvoice: (id, data) =>
    apiFetch(`/api/invoices/${id}/payments`, { method: 'POST', body: JSON.stringify(data) }),
  getOutstandingInvoices: (params = {}) => {
    const q = new URLSearchParams(params).toString()
    return apiFetch(`/api/invoices/outstanding${q ? '?' + q : ''}`)
  },

  // ── Payments ──────────────────────────────────────────────────────────────
  getPayments: (params = {}) => {
    const q = new URLSearchParams(params).toString()
    return apiFetch(`/api/payments${q ? '?' + q : ''}`)
  },
  createPayment: (data) =>
    apiFetch('/api/payments', { method: 'POST', body: JSON.stringify(data) }),

  // ── Reports ───────────────────────────────────────────────────────────────
  getDaybook: (params = {}) => {
    const q = new URLSearchParams(params).toString()
    return apiFetch(`/api/reports/daybook${q ? '?' + q : ''}`)
  },
  getCashbook: (params = {}) => {
    const q = new URLSearchParams(params).toString()
    return apiFetch(`/api/reports/cashbook${q ? '?' + q : ''}`)
  },
  getBankbook: (params = {}) => {
    const q = new URLSearchParams(params).toString()
    return apiFetch(`/api/reports/bankbook${q ? '?' + q : ''}`)
  },
  getOutstanding: (params = {}) => {
    const q = new URLSearchParams(params).toString()
    return apiFetch(`/api/reports/outstanding${q ? '?' + q : ''}`)
  },
  getSalesRegister: (params = {}) => {
    const q = new URLSearchParams(params).toString()
    return apiFetch(`/api/reports/sales-register${q ? '?' + q : ''}`)
  },
  getPurchaseRegister: (params = {}) => {
    const q = new URLSearchParams(params).toString()
    return apiFetch(`/api/reports/purchase-register${q ? '?' + q : ''}`)
  },
  getGstr1: (params = {}) => {
    const q = new URLSearchParams(params).toString()
    return apiFetch(`/api/reports/gstr1${q ? '?' + q : ''}`)
  },
  getGstr2: (params = {}) => {
    const q = new URLSearchParams(params).toString()
    return apiFetch(`/api/reports/gstr2${q ? '?' + q : ''}`)
  },
  getGstSummary: (params = {}) => {
    const q = new URLSearchParams(params).toString()
    return apiFetch(`/api/reports/gst-summary${q ? '?' + q : ''}`)
  },
  getStockSummary: (params = {}) => {
    const q = new URLSearchParams(params).toString()
    return apiFetch(`/api/reports/stock-summary${q ? '?' + q : ''}`)
  },
  getStockMovement: (params = {}) => {
    const q = new URLSearchParams(params).toString()
    return apiFetch(`/api/reports/stock-movement${q ? '?' + q : ''}`)
  },
  getProfitLoss: (params) => api.getPL(params),
  getPL: (params = {}) => {
    const q = new URLSearchParams(params).toString()
    return apiFetch(`/api/reports/pl${q ? '?' + q : ''}`)
  },
  getTrialBalance: (params = {}) => {
    const q = new URLSearchParams(params).toString()
    return apiFetch(`/api/reports/trial-balance${q ? '?' + q : ''}`)
  },
}
