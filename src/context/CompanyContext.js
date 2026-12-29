'use client'
import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { api } from '@/lib/api-client'

const CompanyContext = createContext(null)

export function CompanyProvider({ children }) {
  const [activeCompanyId, setActiveCompanyId] = useState(null)
  const [activeFyId,      setActiveFyId]      = useState(null)
  const [company,         setCompany]          = useState(null)
  const [fy,              setFy]               = useState(null)
  const [loading,         setLoading]          = useState(true)

  const loadCompany = useCallback(async (companyId, fyId) => {
    setLoading(true)
    try {
      const data = await api.getCompanyById(companyId)
      setCompany(data)
      setActiveCompanyId(companyId)

      const activeFy =
        (fyId && data.financial_years?.find(f => f.id === fyId)) ||
        data.financial_years?.find(f => f.is_active) ||
        data.financial_years?.[0]

      setFy(activeFy || null)
      setActiveFyId(activeFy?.id || null)

      if (typeof window !== 'undefined') {
        localStorage.setItem('kbillings_company_id', String(companyId))
        if (activeFy?.id) localStorage.setItem('kbillings_fy_id', String(activeFy.id))
      }
    } catch (e) {
      console.error('CompanyContext: failed to load company', e)
    } finally {
      setLoading(false)
    }
  }, [])

  // Initial load — fetch all companies first to validate the saved ID.
  // This avoids a 404 when the database was reset and localStorage still
  // holds a stale company ID (e.g. 2 that no longer exists).
  useEffect(() => {
    async function init() {
      const savedCompanyId = localStorage.getItem('kbillings_company_id')
      const savedFyId      = localStorage.getItem('kbillings_fy_id')
      const savedId        = savedCompanyId ? parseInt(savedCompanyId, 10) : null
      const savedFy        = savedFyId      ? parseInt(savedFyId,      10) : null

      try {
        const companies = await api.getAllCompanies()
        if (!companies || companies.length === 0) {
          setLoading(false)
          return
        }

        // Use saved ID only if it actually exists in the DB
        const matched = savedId && companies.find(c => c.id === savedId)
        const target  = matched || companies[0]

        // Fix stale localStorage so future refreshes don't hit the same problem
        if (!matched) {
          localStorage.setItem('kbillings_company_id', String(target.id))
          localStorage.removeItem('kbillings_fy_id')
        }

        await loadCompany(target.id, matched ? savedFy : null)
      } catch (e) {
        console.error('CompanyContext: failed during init', e)
        setLoading(false)
      }
    }

    init()
  }, [loadCompany])

  /** Switch to a different company (and optional FY) */
  const switchCompany = useCallback((companyId, fyId = null) => {
    loadCompany(companyId, fyId)
  }, [loadCompany])

  /** Switch FY within the same company */
  const switchFY = useCallback((fyId) => {
    if (activeCompanyId) loadCompany(activeCompanyId, fyId)
  }, [activeCompanyId, loadCompany])

  /** Re-fetch current company (useful after profile saves) */
  const refreshCompany = useCallback(() => {
    if (activeCompanyId) loadCompany(activeCompanyId, activeFyId)
  }, [activeCompanyId, activeFyId, loadCompany])

  return (
    <CompanyContext.Provider value={{
      currentCompany: company, currentFY: fy, user: { id: 1, name: "Admin" },
      activeCompanyId,
      activeFyId,
      company,
      fy,
      loading,
      switchCompany,
      switchFY,
      refreshCompany,
    }}>
      {children}
    </CompanyContext.Provider>
  )
}

export function useCompany() {
  const ctx = useContext(CompanyContext)
  if (!ctx) throw new Error('useCompany must be used inside <CompanyProvider>')
  return ctx
}
