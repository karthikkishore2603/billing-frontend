'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { message as antMessage, Switch } from 'antd'
import { useRouter } from 'next/navigation'
import { Save, Upload, X, Building2, Phone, FileText, Image } from 'lucide-react'
import { api } from '@/lib/api-client'
import { useCompany } from '@/context/CompanyContext'
import { INDIAN_STATES, STATE_CODE_MAP } from '@/lib/states'
import CreateCompanyModal from '@/components/company/CreateCompanyModal'
import CreateFYModal from '@/components/company/CreateFYModal'
import CompanySwitcherModal from '@/components/company/CompanySwitcherModal'

/* ── GSTIN regex ─────────────────────────────────────────────────────────────── */
const GSTIN_RE = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/

/* ── Helper components ───────────────────────────────────────────────────────── */
function Field({ label, children, style }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 4, ...style }}>
      <label style={{ fontSize: 11, fontWeight: 500, color: '#6B7280', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
        {label}
      </label>
      {children}
    </div>
  )
}

function TextInput({ value, onChange, placeholder, maxLength, style, readOnly }) {
  return (
    <input
      value={value || ''}
      onChange={e => onChange(e.target.value)}
      placeholder={placeholder}
      maxLength={maxLength}
      readOnly={readOnly}
      style={{
        width: '100%', padding: '8px 10px', fontSize: 13,
        border: '1px solid var(--card-border)', borderRadius: 6, outline: 'none',
        background: readOnly ? '#F7F8FA' : 'var(--card-bg,#fff)',
        color: 'var(--text-primary, #0A0A0A)',
        boxSizing: 'border-box', transition: 'border-color 150ms',
        ...style,
      }}
      onFocus={e => { if (!readOnly) e.target.style.borderColor = '#4B5694'; }}
      onBlur={e => e.target.style.borderColor = '#E8EAED'}
    />
  )
}

function Card({ title, icon: Icon, children }) {
  return (
    <div style={{
      background: 'var(--card-bg,#fff)',
      border: '1px solid var(--card-border,#E8EAED)',
      borderRadius: 10,
      overflow: 'hidden',
      boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
    }}>
      <div style={{
        padding: '14px 20px',
        borderBottom: '1px solid var(--card-border,#E8EAED)',
        display: 'flex', alignItems: 'center', gap: 8,
        background: 'var(--section-bg,#F7F8FA)',
      }}>
        {Icon && <Icon size={14} style={{ color: '#4B5694' }} />}
        <span style={{ fontSize: 13, fontWeight: 600, color: '#111844' }}>{title}</span>
      </div>
      <div style={{ padding: 20 }}>{children}</div>
    </div>
  )
}

/* ── Main page ───────────────────────────────────────────────────────────────── */
export default function CompanyProfilePage() {
  const { activeCompanyId, company: ctxCompany, refreshCompany, switchCompany } = useCompany()
  const router = useRouter()
  const [form, setForm]       = useState(null)   // current editable form state
  const [original, setOriginal] = useState(null) // saved snapshot for dirty detection
  const [saving, setSaving]   = useState(false)
  const [allCompanies, setAllCompanies] = useState([])
  const [createOpen, setCreateOpen]     = useState(false)
  const [createFYOpen, setCreateFYOpen] = useState(false)
  const [switcherOpen, setSwitcherOpen] = useState(false)
  const [gstinStatus, setGstinStatus]   = useState(null)  // 'valid' | 'invalid' | null
  const logoInputRef = useRef(null)

  /* Load company data */
  useEffect(() => {
    if (!activeCompanyId) return
    api.getCompanyById(activeCompanyId).then(co => {
      setForm(co)
      setOriginal(JSON.stringify(co))
    }).catch(() => antMessage.error('Failed to load company data'))

    api.getAllCompanies().then(setAllCompanies).catch(() => {})
  }, [activeCompanyId])

  const isDirty = form && original && JSON.stringify(form) !== original

  function set(key, val) {
    setForm(prev => ({ ...prev, [key]: val }))
  }

  function handleStateChange(stateName) {
    const code = STATE_CODE_MAP[stateName]
    setForm(prev => ({ ...prev, state: stateName, state_code: code || prev.state_code }))
  }

  function handleGstinChange(val) {
    const v = val.toUpperCase()
    set('gstin', v)
    if (!v) { setGstinStatus(null); return }
    setGstinStatus(GSTIN_RE.test(v) ? 'valid' : 'invalid')
  }

  /* Logo upload: convert to base64 */
  function handleLogoUpload(e) {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > 2 * 1024 * 1024) {
      antMessage.error('Logo must be under 2MB')
      return
    }
    const reader = new FileReader()
    reader.onload = ev => set('logo_url', ev.target.result)
    reader.readAsDataURL(file)
  }

  async function handleSave() {
    if (!form) return
    setSaving(true)
    try {
      await api.updateCompany(activeCompanyId, form)
      setOriginal(JSON.stringify(form))
      refreshCompany()
      antMessage.success('Company details saved')
    } catch (err) {
      antMessage.error(err.message || 'Failed to save')
    } finally {
      setSaving(false)
    }
  }

  if (!form) {
    return (
      <div style={{ padding: 24, display: 'flex', alignItems: 'center', justifyContent: 'center', height: 300 }}>
        <div style={{ fontSize: 13, color: '#9CA3AF' }}>Loading company profile…</div>
      </div>
    )
  }

  /* Live invoice preview values */
  const previewPrefix = form.invoice_prefix || 'INV'
  const previewNumber = `${previewPrefix}-2026-0001`

  return (
    <div style={{ minHeight: '100%' }}>
      {/* ── Page header ── */}
      <div style={{
        padding: '16px 24px',
        background: 'var(--card-bg,#fff)',
        borderBottom: '1px solid var(--card-border,#E8EAED)',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      }}>
        <div>
          <div style={{ fontSize: 16, fontWeight: 600, color: '#111844' }}>Company Profile</div>
          <div style={{ fontSize: 12, color: '#6B7280', marginTop: 2 }}>Manage your business details</div>
        </div>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          <button
            onClick={() => setSwitcherOpen(true)}
            style={{
              display: 'flex', alignItems: 'center', gap: 6,
              padding: '7px 16px', fontSize: 13, fontWeight: 500,
              borderRadius: 6, border: '1px solid var(--card-border)', cursor: 'pointer',
              background: 'var(--card-bg)', color: '#111844',
              transition: 'all 150ms ease',
            }}
            onMouseEnter={e => e.currentTarget.style.background = '#F7F8FA'}
            onMouseLeave={e => e.currentTarget.style.background = '#fff'}
          >
            <Building2 size={14} />
            Switch Company / Financial Year
          </button>
          
          <button
            onClick={handleSave}
            disabled={!isDirty || saving}
            style={{
              display: 'flex', alignItems: 'center', gap: 6,
              padding: '7px 16px', fontSize: 13, fontWeight: 500,
              borderRadius: 6, border: 'none', cursor: isDirty && !saving ? 'pointer' : 'not-allowed',
              background: isDirty ? '#111844' : '#E8EAED',
              color: isDirty ? '#fff' : '#9CA3AF',
              transition: 'all 150ms ease',
            }}
          >
            <Save size={14} />
            {saving ? 'Saving…' : 'Save Changes'}
          </button>
        </div>
      </div>

      {/* ── Two-column layout ── */}
      <div style={{ padding: 24, display: 'grid', gridTemplateColumns: '3fr 2fr', gap: 20, alignItems: 'start' }}>

        {/* ── LEFT COLUMN ── */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

          {/* Card 1: Business Identity */}
          <Card title="Business Identity" icon={Building2}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <Field label="Business Name *">
                <TextInput value={form.name} onChange={v => set('name', v)} placeholder="Enter legal business name" />
              </Field>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <Field label="GSTIN">
                  <div style={{ position: 'relative' }}>
                    <TextInput
                      value={form.gstin}
                      onChange={handleGstinChange}
                      placeholder="22AAAAA0000A1Z5"
                      maxLength={15}
                    />
                    {gstinStatus && (
                      <span style={{
                        position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)',
                        fontSize: 14,
                      }}>
                        {gstinStatus === 'valid' ? '✅' : '❌'}
                      </span>
                    )}
                  </div>
                  {gstinStatus === 'invalid' && (
                    <div style={{ fontSize: 11, color: '#DC2626', marginTop: 2 }}>Invalid GSTIN format</div>
                  )}
                  {gstinStatus === 'valid' && (
                    <div style={{ fontSize: 11, color: '#16A34A', marginTop: 2 }}>Valid GSTIN format</div>
                  )}
                </Field>
                <Field label="PAN">
                  <TextInput
                    value={form.pan}
                    onChange={v => set('pan', v.toUpperCase())}
                    placeholder="AAAAA0000A"
                    maxLength={10}
                  />
                </Field>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <Field label="State *">
                  <select
                    value={form.state || ''}
                    onChange={e => handleStateChange(e.target.value)}
                    style={{
                      width: '100%', padding: '8px 10px', fontSize: 13,
                      border: '1px solid var(--card-border)', borderRadius: 6, outline: 'none',
                      background: 'var(--card-bg,#fff)', color: 'var(--text-primary,#0A0A0A)',
                      cursor: 'pointer',
                    }}
                  >
                    <option value="">Select state</option>
                    {INDIAN_STATES.map(s => (
                      <option key={s.code} value={s.name}>{s.name}</option>
                    ))}
                  </select>
                </Field>
                <Field label="State Code">
                  <TextInput value={form.state_code} onChange={() => {}} readOnly placeholder="Auto-filled" />
                </Field>
              </div>
            </div>
          </Card>

          {/* Card 2: Contact Details */}
          <Card title="Contact Details" icon={Phone}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <Field label="Phone">
                  <TextInput value={form.phone} onChange={v => set('phone', v)} placeholder="9876543210" />
                </Field>
                <Field label="Email">
                  <TextInput value={form.email} onChange={v => set('email', v)} placeholder="billing@business.com" />
                </Field>
              </div>
              <Field label="Address">
                <textarea
                  value={form.address || ''}
                  onChange={e => set('address', e.target.value)}
                  placeholder="Door No, Street Name"
                  rows={2}
                  style={{
                    width: '100%', padding: '8px 10px', fontSize: 13, resize: 'vertical',
                    border: '1px solid var(--card-border)', borderRadius: 6, outline: 'none',
                    background: 'var(--card-bg,#fff)', color: 'var(--text-primary,#0A0A0A)',
                    boxSizing: 'border-box', fontFamily: 'inherit',
                  }}
                  onFocus={e => e.target.style.borderColor = '#4B5694'}
                  onBlur={e => e.target.style.borderColor = '#E8EAED'}
                />
              </Field>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
                <Field label="City">
                  <TextInput value={form.city} onChange={v => set('city', v)} placeholder="Chennai" />
                </Field>
                <Field label="Pincode">
                  <TextInput value={form.pincode} onChange={v => set('pincode', v)} placeholder="600001" maxLength={6} />
                </Field>
                <div />
              </div>
            </div>
          </Card>

          {/* Card 3: Invoice Settings */}
          <Card title="Invoice Settings" icon={FileText}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
                {[
                  { key: 'invoice_prefix',  label: 'Invoice Prefix'  },
                  { key: 'purchase_prefix', label: 'Purchase Prefix' },
                  { key: 'receipt_prefix',  label: 'Receipt Prefix'  },
                  { key: 'payment_prefix',  label: 'Payment Prefix'  },
                ].map(({ key, label }) => (
                  <Field key={key} label={label}>
                    <TextInput
                      value={form[key]}
                      onChange={v => set(key, v.toUpperCase())}
                      placeholder={label.split(' ')[0].slice(0, 3).toUpperCase()}
                      maxLength={6}
                    />
                    <div style={{ fontSize: 10, color: '#9CA3AF', marginTop: 3 }}>
                      e.g. {form[key] || '???'}-2026-0001
                    </div>
                  </Field>
                ))}
              </div>

              {/* Composition scheme toggle */}
              <div style={{
                display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between',
                padding: 14, borderRadius: 8, border: '1px solid var(--card-border)', gap: 12,
              }}>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 500, color: '#111844' }}>
                    Composition Scheme
                  </div>
                  <div style={{ fontSize: 12, color: '#6B7280', marginTop: 2 }}>
                    Registered under Composition Scheme
                  </div>
                  {form.is_composition && (
                    <div style={{
                      marginTop: 6, padding: '4px 8px', fontSize: 11,
                      background: '#FFFBEB', border: '1px solid #FDE68A', borderRadius: 4,
                      color: '#92400E',
                    }}>
                      ⚠️ GST will not be charged on invoices
                    </div>
                  )}
                </div>
                <Switch
                  checked={!!form.is_composition}
                  onChange={v => set('is_composition', v)}
                />
              </div>
            </div>
          </Card>

          {/* Card 4: Company Logo */}
          <Card title="Company Logo" icon={Image}>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 20 }}>
              {/* Upload area */}
              <div
                onClick={() => logoInputRef.current?.click()}
                style={{
                  width: 120, height: 120, border: '2px dashed #E8EAED', borderRadius: 10,
                  display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                  cursor: 'pointer', background: '#F7F8FA', flexShrink: 0, position: 'relative',
                  overflow: 'hidden', transition: 'border-color 150ms',
                }}
                onMouseEnter={e => e.currentTarget.style.borderColor = '#4B5694'}
                onMouseLeave={e => e.currentTarget.style.borderColor = '#E8EAED'}
              >
                {form.logo_url ? (
                  <>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={form.logo_url} alt="Logo" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                    <div
                      onClick={e => { e.stopPropagation(); set('logo_url', null) }}
                      style={{
                        position: 'absolute', top: 4, right: 4,
                        background: '#DC2626', color: '#fff', borderRadius: '50%',
                        width: 18, height: 18, display: 'flex', alignItems: 'center', justifyContent: 'center',
                        cursor: 'pointer', fontSize: 10,
                      }}
                    >
                      <X size={10} />
                    </div>
                  </>
                ) : (
                  <>
                    <Upload size={20} style={{ color: '#9CA3AF', marginBottom: 6 }} />
                    <div style={{ fontSize: 11, color: '#9CA3AF', textAlign: 'center', padding: '0 8px' }}>
                      Click to upload logo
                    </div>
                  </>
                )}
              </div>
              <input
                ref={logoInputRef}
                type="file"
                accept="image/png,image/jpeg,image/svg+xml"
                style={{ display: 'none' }}
                onChange={handleLogoUpload}
              />
              <div style={{ fontSize: 12, color: '#6B7280', lineHeight: 1.6 }}>
                <div style={{ fontWeight: 500, marginBottom: 4, color: '#111844' }}>Accepted formats</div>
                PNG, JPG, SVG<br />
                Max size: 2MB<br />
                Recommended: 200×200px or square<br />
                <br />
                The logo appears on all printed invoices.
              </div>
            </div>
          </Card>
        </div>

        {/* ── RIGHT COLUMN ── */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

          {/* Invoice Preview */}
          <div style={{
            background: 'var(--card-bg,#fff)',
            border: '1px solid var(--card-border,#E8EAED)',
            borderRadius: 10, overflow: 'hidden',
            boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
          }}>
            <div style={{
              padding: '14px 20px', borderBottom: '1px solid var(--card-border)',
              background: '#F7F8FA',
            }}>
              <span style={{ fontSize: 13, fontWeight: 600, color: '#111844' }}>Invoice Preview</span>
            </div>
            <div style={{ padding: 16 }}>
              {/* Mini invoice header */}
              <div style={{
                border: '1px solid var(--card-border)', borderRadius: 8, padding: '14px 16px',
                background: 'var(--card-bg)',
              }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12, marginBottom: 12 }}>
                  {form.logo_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={form.logo_url} alt="Logo" style={{ width: 40, height: 40, objectFit: 'contain', flexShrink: 0 }} />
                  ) : (
                    <div style={{
                      width: 40, height: 40, borderRadius: 6, background: '#111844',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      color: '#EAE0CF', fontSize: 11, fontWeight: 700, flexShrink: 0,
                    }}>
                      {(form.name || 'B').slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 14, fontWeight: 700, color: '#111844' }}>{form.name || 'Business Name'}</div>
                    {form.gstin && <div style={{ fontSize: 10, color: '#6B7280', marginTop: 1 }}>GSTIN: {form.gstin}</div>}
                    {form.address && <div style={{ fontSize: 10, color: '#6B7280', marginTop: 1 }}>{form.address}{form.city ? `, ${form.city}` : ''}</div>}
                    {form.phone && <div style={{ fontSize: 10, color: '#6B7280', marginTop: 1 }}>📞 {form.phone}</div>}
                  </div>
                </div>
                <div style={{ borderTop: '1px solid var(--card-border)', paddingTop: 8, display: 'flex', justifyContent: 'space-between' }}>
                  <div style={{ fontSize: 11, fontWeight: 600, color: '#111844' }}>TAX INVOICE</div>
                  <div style={{ fontSize: 10, color: '#6B7280' }}>{previewNumber}</div>
                </div>
              </div>
            </div>
          </div>

          {/* All Companies */}
          <div style={{
            background: 'var(--card-bg,#fff)',
            border: '1px solid var(--card-border,#E8EAED)',
            borderRadius: 10, overflow: 'hidden',
            boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
          }}>
            <div style={{
              padding: '14px 20px', borderBottom: '1px solid var(--card-border)',
              background: '#F7F8FA', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            }}>
              <span style={{ fontSize: 13, fontWeight: 600, color: '#111844' }}>All Companies</span>
              <span style={{ fontSize: 11, color: '#9CA3AF' }}>{allCompanies.length} total</span>
            </div>
            <div>
              {allCompanies.map((co, i) => {
                const isActive = co.id === activeCompanyId
                const activeFy = co.financial_years?.find(f => f.is_active) || co.financial_years?.[0]
                return (
                  <div
                    key={co.id}
                    onClick={() => setSwitcherOpen(true)}
                    style={{
                      padding: '11px 20px',
                      borderBottom: i < allCompanies.length - 1 ? '1px solid #E8EAED' : 'none',
                      display: 'flex', alignItems: 'center', gap: 10,
                      background: isActive ? 'rgba(234,224,207,0.12)' : 'transparent',
                      cursor: 'pointer',
                      transition: 'background 100ms',
                    }}
                    onMouseEnter={e => { if (!isActive) e.currentTarget.style.background = '#F7F8FA'; }}
                    onMouseLeave={e => { if (!isActive) e.currentTarget.style.background = 'transparent'; }}
                  >
                    <div style={{
                      width: 30, height: 30, borderRadius: 6, background: isActive ? '#111844' : '#E8EAED',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      color: isActive ? '#EAE0CF' : '#6B7280', fontSize: 10, fontWeight: 700, flexShrink: 0,
                    }}>
                      {(co.name || 'C').slice(0, 2).toUpperCase()}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 13, fontWeight: 500, color: '#111844', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {co.name}
                      </div>
                      <div style={{ fontSize: 11, color: '#9CA3AF' }}>{activeFy?.name || '—'}</div>
                    </div>
                    {isActive && <span style={{ fontSize: 11, color: '#16A34A', fontWeight: 500 }}>Active</span>}
                  </div>
                )
              })}
            </div>
            <div style={{ padding: 12, borderTop: '1px solid var(--card-border)' }}>
              <button
                onClick={() => setCreateOpen(true)}
                style={{
                  width: '100%', padding: '8px 0', fontSize: 12, fontWeight: 500,
                  cursor: 'pointer', background: 'transparent', border: '1px dashed #E8EAED',
                  borderRadius: 6, color: '#4B5694', transition: 'all 150ms',
                }}
                onMouseEnter={e => { e.currentTarget.style.borderColor = '#111844'; e.currentTarget.style.color = '#111844'; }}
                onMouseLeave={e => { e.currentTarget.style.borderColor = '#E8EAED'; e.currentTarget.style.color = '#4B5694'; }}
              >
                + Create New Company
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Responsive */}
      <style>{`
        @media (max-width: 1024px) {
          .settings-grid { grid-template-columns: 1fr !important; }
        }
      `}</style>

      <CreateCompanyModal open={createOpen} onClose={() => { setCreateOpen(false); api.getAllCompanies().then(setAllCompanies).catch(() => {}) }} />
      <CreateFYModal open={createFYOpen} onClose={() => setCreateFYOpen(false)} />
      <CompanySwitcherModal 
        open={switcherOpen} 
        onClose={() => setSwitcherOpen(false)} 
        onCreateCompany={() => setCreateOpen(true)}
        onCreateFY={() => setCreateFYOpen(true)}
      />
    </div>
  )
}
