'use client';

import { useState, useEffect } from 'react';
import { Modal, App } from 'antd';
import { Building2, X, Plus, CheckCircle2 } from 'lucide-react';
import { api } from '@/lib/api-client';
import { useCompany } from '@/context/CompanyContext';
import { formatFYName, formatFYDateRange } from '@/lib/format';

export default function CompanySwitcherModal({ open, onClose, onCreateCompany, onCreateFY }) {
  const { activeCompanyId, activeFyId, switchCompany } = useCompany();
  const { message } = App.useApp();

  const [companies, setCompanies] = useState([]);
  const [selectedCompanyId, setSelectedCompanyId] = useState(activeCompanyId);
  const [selectedFyId, setSelectedFyId] = useState(activeFyId);
  const [loading, setLoading] = useState(false);
  const [switching, setSwitching] = useState(false);

  // Load companies fresh when opened
  useEffect(() => {
    if (open) {
      setLoading(true);
      api.getAllCompanies()
        .then(data => {
          // Format FY names and dates
          const formattedData = data.map(co => ({
            ...co,
            financial_years: (co.financial_years || []).map(fy => ({
              ...fy,
              formattedName: formatFYName(fy.from_date, fy.to_date),
              formattedRange: formatFYDateRange(fy.from_date, fy.to_date),
            }))
          }));
          setCompanies(formattedData);
          setSelectedCompanyId(activeCompanyId);
          setSelectedFyId(activeFyId);
        })
        .catch(err => {
          console.error(err);
          message.error('Failed to load companies');
        })
        .finally(() => setLoading(false));
    }
  }, [open, activeCompanyId, activeFyId, message]);

  // Derived state
  const selectedCompany = companies.find(c => c.id === selectedCompanyId);
  const fys = selectedCompany?.financial_years || [];

  // Keyboard navigation
  useEffect(() => {
    if (!open) return;
    function onKeyDown(e) {
      if (e.key === 'Escape') {
        handleCancel();
      } else if (e.key === 'Enter') {
        if (selectedCompanyId !== activeCompanyId || selectedFyId !== activeFyId) {
          handleApply();
        } else {
          handleCancel();
        }
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        const currentIndex = companies.findIndex(c => c.id === selectedCompanyId);
        if (currentIndex < companies.length - 1) {
          handleCompanySelect(companies[currentIndex + 1]);
        }
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        const currentIndex = companies.findIndex(c => c.id === selectedCompanyId);
        if (currentIndex > 0) {
          handleCompanySelect(companies[currentIndex - 1]);
        }
      }
    }
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, selectedCompanyId, selectedFyId, activeCompanyId, activeFyId, companies]);

  function handleCompanySelect(co) {
    setSelectedCompanyId(co.id);
    const activeFy = co.financial_years?.find(f => f.is_active) || co.financial_years?.[0];
    setSelectedFyId(activeFy?.id || null);
  }

  function handleCancel() {
    setSelectedCompanyId(activeCompanyId);
    setSelectedFyId(activeFyId);
    onClose();
  }

  async function handleApply() {
    if (selectedCompanyId === activeCompanyId && selectedFyId === activeFyId) {
      handleCancel();
      return;
    }

    setSwitching(true);
    try {
      await switchCompany(selectedCompanyId, selectedFyId);
      const co = companies.find(c => c.id === selectedCompanyId);
      const fy = co?.financial_years?.find(f => f.id === selectedFyId);
      message.success(`Switched to ${co?.name} — ${fy?.formattedName}`);
      onClose();
    } catch (err) {
      message.error('Failed to switch company');
    } finally {
      setSwitching(false);
    }
  }

  const isChanged = selectedCompanyId !== activeCompanyId || selectedFyId !== activeFyId;

  return (
    <Modal
      open={open}
      onCancel={handleCancel}
      width={520}
      centered
      closable={false}
      footer={null}
      destroyOnHidden
      styles={{
        content: {
          padding: 0,
          borderRadius: 12,
          overflow: 'hidden',
        }
      }}
    >
      {/* ── HEADER ── */}
      <div style={{
        background: '#111844',
        padding: '16px 20px',
        display: 'flex', justifyContent: 'space-between', alignItems: 'center'
      }}>
        <div style={{ fontSize: 15, fontWeight: 500, color: '#ffffff' }}>
          Select Company & Financial Year
        </div>
        <button
          onClick={handleCancel}
          style={{
            background: 'transparent', border: 'none', cursor: 'pointer',
            color: '#7288AE', display: 'flex', alignItems: 'center', justifyContent: 'center'
          }}
          onMouseEnter={e => e.currentTarget.style.color = '#ffffff'}
          onMouseLeave={e => e.currentTarget.style.color = '#7288AE'}
        >
          <X size={18} />
        </button>
      </div>

      {/* ── BODY ── */}
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        
        {/* SECTION A — COMPANIES */}
        <div style={{ background: 'var(--card-bg)', padding: '16px 20px' }}>
          <div style={{ fontSize: 10, textTransform: 'uppercase', color: '#9CA3AF', marginBottom: 10, letterSpacing: '0.05em', fontWeight: 600 }}>
            Companies
          </div>
          
          <div style={{
            display: 'flex', flexDirection: 'column', gap: 8,
            maxHeight: 200, overflowY: 'auto', marginBottom: 16,
            paddingRight: 4, // for scrollbar
          }}>
            {loading ? (
              <div style={{ fontSize: 13, color: '#9CA3AF', padding: 12 }}>Loading companies...</div>
            ) : companies.map(co => {
              const isSelected = co.id === selectedCompanyId;
              const isCurrentActive = co.id === activeCompanyId;
              
              return (
                <div
                  key={co.id}
                  onClick={() => handleCompanySelect(co)}
                  style={{
                    border: isSelected ? '1px solid #111844' : '1px solid #E8EAED',
                    borderLeft: isSelected ? '3px solid #111844' : '1px solid #E8EAED',
                    borderRadius: 8,
                    padding: '12px 14px',
                    display: 'flex', alignItems: 'center', gap: 12,
                    cursor: 'pointer',
                    background: isSelected ? 'rgba(234, 224, 207, 0.12)' : '#ffffff',
                    transition: 'all 0.15s',
                  }}
                  onMouseEnter={e => {
                    if (!isSelected) {
                      e.currentTarget.style.background = '#F7F8FA';
                      e.currentTarget.style.borderColor = '#D1D5DB';
                      e.currentTarget.style.borderLeftColor = '#D1D5DB';
                    }
                  }}
                  onMouseLeave={e => {
                    if (!isSelected) {
                      e.currentTarget.style.background = '#ffffff';
                      e.currentTarget.style.borderColor = '#E8EAED';
                      e.currentTarget.style.borderLeftColor = '#E8EAED';
                    }
                  }}
                >
                  <div style={{
                    width: 36, height: 36, borderRadius: 8,
                    background: isCurrentActive || isSelected ? '#111844' : '#6B7280',
                    color: '#ffffff', fontSize: 14, fontWeight: 600,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    flexShrink: 0,
                  }}>
                    {(co.name || 'C').slice(0, 2).toUpperCase()}
                  </div>
                  
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 13, fontWeight: 500, color: '#0A0A0A', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {co.name}
                    </div>
                    <div style={{ fontSize: 11, color: '#6B7280', fontFamily: 'monospace', marginTop: 2 }}>
                      {co.gstin || 'GSTIN not set'}
                    </div>
                  </div>
                  
                  <div style={{ flexShrink: 0 }}>
                    {isCurrentActive ? (
                      <div style={{
                        background: '#F0FDF4', color: '#16A34A', border: '1px solid #BBF7D0',
                        borderRadius: 4, fontSize: 11, fontWeight: 500, padding: '2px 8px'
                      }}>
                        Active
                      </div>
                    ) : isSelected ? (
                      <CheckCircle2 size={18} color="#111844" />
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>

          <button
            onClick={() => { onClose(); onCreateCompany(); }}
            style={{
              width: '100%', height: 36,
              background: 'transparent', border: '1px dashed #4B5694',
              borderRadius: 8, color: '#4B5694', fontSize: 13,
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
              cursor: 'pointer', transition: 'all 0.15s'
            }}
            onMouseEnter={e => e.currentTarget.style.background = 'rgba(75, 86, 148, 0.05)'}
            onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
          >
            <Plus size={14} /> Create New Company
          </button>
        </div>

        {/* DIVIDER */}
        <div style={{ height: 1, background: '#E8EAED', width: '100%' }} />

        {/* SECTION B — FINANCIAL YEARS */}
        <div style={{ background: '#F7F8FA', padding: '16px 20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <div style={{ fontSize: 10, textTransform: 'uppercase', color: '#9CA3AF', letterSpacing: '0.05em', fontWeight: 600 }}>
              Financial Years
            </div>
            {selectedCompany && (
              <div style={{ fontSize: 11, color: '#6B7280' }}>
                for {selectedCompany.name}
              </div>
            )}
          </div>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginBottom: 16 }}>
            {fys.length === 0 ? (
              <div style={{ fontSize: 12, color: '#9CA3AF', padding: '8px 0' }}>No financial years found</div>
            ) : fys.map(fy => {
              const isSelected = fy.id === selectedFyId;
              const isCurrentActive = fy.id === activeFyId && selectedCompanyId === activeCompanyId;
              
              return (
                <div
                  key={fy.id}
                  onClick={() => setSelectedFyId(fy.id)}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 10,
                    padding: '10px 12px', borderRadius: 6, cursor: 'pointer',
                    background: isSelected ? '#ffffff' : 'transparent',
                    border: isSelected ? '1px solid #E8EAED' : '1px solid transparent',
                    boxShadow: isSelected ? '0 1px 3px rgba(0,0,0,0.06)' : 'none',
                    transition: 'all 0.1s',
                  }}
                  onMouseEnter={e => {
                    if (!isSelected) e.currentTarget.style.background = '#ffffff';
                  }}
                  onMouseLeave={e => {
                    if (!isSelected) e.currentTarget.style.background = 'transparent';
                  }}
                >
                  <div style={{
                    width: 16, height: 16, borderRadius: '50%', flexShrink: 0,
                    border: isSelected ? '5px solid #111844' : '2px solid #D1D5DB',
                    background: isSelected ? '#ffffff' : 'transparent',
                    boxSizing: 'border-box'
                  }} />
                  
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 13, fontWeight: 500, color: '#0A0A0A' }}>
                      {fy.formattedName}
                    </div>
                    <div style={{ fontSize: 11, color: '#6B7280' }}>
                      {fy.formattedRange}
                    </div>
                  </div>
                  
                  {isCurrentActive && (
                    <div style={{
                      background: '#EFF6FF', color: '#2563EB', border: '1px solid #BFDBFE',
                      borderRadius: 4, fontSize: 10, fontWeight: 500, padding: '2px 6px'
                    }}>
                      Current
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <button
            onClick={() => { onClose(); onCreateFY(); }}
            style={{
              width: '100%', height: 36,
              background: 'transparent', border: '1px dashed #4B5694',
              borderRadius: 8, color: '#4B5694', fontSize: 13,
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
              cursor: 'pointer', transition: 'all 0.15s'
            }}
            onMouseEnter={e => e.currentTarget.style.background = 'rgba(75, 86, 148, 0.05)'}
            onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
          >
            <Plus size={14} /> New Financial Year
          </button>
        </div>

      </div>

      {/* ── FOOTER ── */}
      <div style={{
        background: 'var(--card-bg)',
        borderTop: '1px solid var(--card-border)',
        borderRadius: '0 0 12px 12px',
        padding: '14px 20px',
        display: 'flex', justifyContent: 'space-between', alignItems: 'center'
      }}>
        <div style={{ fontSize: 11, color: '#9CA3AF' }}>
          Changes apply to entire session
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            onClick={handleCancel}
            style={{
              background: 'transparent', border: '1px solid transparent',
              color: '#6B7280', fontSize: 13, fontWeight: 500,
              padding: '6px 16px', borderRadius: 6, cursor: 'pointer',
            }}
            onMouseEnter={e => e.currentTarget.style.background = '#F7F8FA'}
            onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
          >
            Cancel
          </button>
          
          <button
            onClick={handleApply}
            disabled={!isChanged || switching}
            style={{
              background: isChanged ? '#111844' : '#E8EAED',
              color: isChanged ? '#ffffff' : '#9CA3AF',
              border: 'none', borderRadius: 6, fontSize: 13, fontWeight: 500,
              padding: '6px 16px', cursor: isChanged ? 'pointer' : 'default',
              transition: 'all 0.15s',
            }}
          >
            {switching ? 'Applying...' : isChanged ? 'Switch & Apply' : 'Close'}
          </button>
        </div>
      </div>
    </Modal>
  );
}
