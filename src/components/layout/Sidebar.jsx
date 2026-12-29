'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useState, useRef, useEffect } from 'react';
import {
  LayoutDashboard, FileText, Wallet, BookOpen,
  Users, Package, BarChart2, Settings, HelpCircle,
  ChevronRight, ChevronLeft, ChevronDown,
} from 'lucide-react';
import { NAV_SECTIONS } from '@/lib/navigation';

/* ── Icon map: string → Lucide component ── */
const ICON_MAP = {
  LayoutDashboard,
  FileText,
  Wallet,
  BookOpen,
  Users,
  Package,
  BarChart2,
  Settings,
};

const BOTTOM_ITEM = { id: 'help', label: 'Help', icon: HelpCircle, href: '/help' };

/* ─────────────────────────────────────────────
   TOOLTIP (collapsed state only)
───────────────────────────────────────────── */
function Tooltip({ label, shortcut, top }) {
  return (
    <div
      style={{
        position: 'fixed',
        left: 76,
        top,
        zIndex: 200,
        background: 'var(--card-bg)',
        color: '#111844',
        fontSize: 13,
        fontWeight: 600,
        padding: '6px 12px',
        borderRadius: 8,
        boxShadow: '0 4px 16px rgba(0,0,0,0.1)',
        whiteSpace: 'nowrap',
        pointerEvents: 'none',
        border: '1px solid var(--card-border)',
        display: 'flex',
        alignItems: 'center',
        gap: 8,
      }}
    >
      {label}
      <kbd style={{
        fontSize: 11,
        fontFamily: 'monospace',
        background: '#F7F8FA',
        border: '1px solid var(--card-border)',
        borderRadius: 4,
        padding: '2px 6px',
        color: '#6B7280',
      }}>
        {shortcut}
      </kbd>
    </div>
  );
}

/* ─────────────────────────────────────────────
   SECTION ROW + ACCORDION (expanded state)
───────────────────────────────────────────── */
function SectionRow({
  section, sectionIdx, isActive, isOpen, isFocused,
  focusedSubIdx, sectionRef, subRefFn, isFlashing,
  onSectionClick, onSubClick, onSectionFocus, onSubFocus,
  pathname,
}) {
  const Icon = ICON_MAP[section.icon] || LayoutDashboard;
  const hasSubmenu = section.items.length > 0;

  return (
    <div>
      <button
        ref={sectionRef}
        onClick={onSectionClick}
        onFocus={onSectionFocus}
        className="flex items-center gap-1.5 w-full group transition-all"
        style={{
          minHeight: 42,
          padding: '5px 8px',
          color: isActive ? 'var(--sidebar-active-text)' : 'var(--sidebar-text)',
          background: isFlashing ? 'var(--sidebar-active-bg)' : isActive ? 'var(--sidebar-active-bg)' : 'transparent',
          border: 'none',
          borderRadius: 8,
          cursor: 'pointer',
          fontSize: 14,
          fontWeight: isActive ? 600 : 500,
          outline: isFocused ? '2px solid var(--color-muted)' : 'none',
          outlineOffset: 2,
          margin: '2px 8px',
          width: 'calc(100% - 16px)',
        }}
        onMouseEnter={e => {
          if (!isActive) {
            e.currentTarget.style.background = 'var(--sidebar-hover-bg)';
            e.currentTarget.style.color = 'var(--sidebar-text-hover)';
          }
        }}
        onMouseLeave={e => {
          if (!isActive) {
            e.currentTarget.style.background = isFlashing ? 'var(--sidebar-active-bg)' : 'transparent';
            e.currentTarget.style.color = 'var(--sidebar-text)';
          }
        }}
      >
        <Icon size={18} style={{ flexShrink: 0, color: isActive ? 'var(--sidebar-active-text)' : 'var(--sidebar-text)' }} />
        <span style={{ flex: 1, textAlign: 'left', whiteSpace: 'normal', lineHeight: 1.25 }}>
          {section.label}
        </span>
        {/* Shortcut pill */}
        <span style={{
          fontSize: 11,
          fontFamily: 'monospace',
          color: 'var(--text-secondary)',
          flexShrink: 0,
          marginRight: hasSubmenu ? 4 : 0,
          opacity: 1,
        }}>
          {section.shortcut}
        </span>
        {hasSubmenu && (
          <ChevronDown
            size={14}
            style={{
              color: 'var(--text-muted)',
              flexShrink: 0,
              transition: 'transform 280ms ease',
              transform: isOpen ? 'rotate(0deg)' : 'rotate(-90deg)',
            }}
          />
        )}
      </button>

      {/* Accordion — grid-template-rows animation */}
      {hasSubmenu && (
        <div style={{
          display: 'grid',
          gridTemplateRows: isOpen ? '1fr' : '0fr',
          transition: 'grid-template-rows 280ms cubic-bezier(0.4, 0, 0.2, 1)',
        }}>
          <div style={{ minHeight: 0, overflow: 'hidden' }}>
            {section.items.map((item, subIdx) => {
              const isSubActive = pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href));
              const isSubFocused = focusedSubIdx === subIdx;
              return (
                <button
                  key={item.href}
                  ref={el => subRefFn(subIdx, el)}
                  onClick={() => onSubClick(item.href)}
                  onFocus={() => onSubFocus(subIdx)}
                  className="flex items-center justify-between w-full"
                  style={{
                    minHeight: 36,
                    padding: '4px 8px 4px 32px', gap: 4,
                    color: isSubActive ? 'var(--sidebar-active-text)' : 'var(--sidebar-text)',
                    fontWeight: isSubActive ? 600 : 500,
                    background: isSubActive ? 'var(--sidebar-active-bg)' : 'transparent',
                    border: 'none',
                    borderRadius: 8,
                    cursor: 'pointer',
                    fontSize: 13,
                    textAlign: 'left',
                    outline: isSubFocused ? '2px solid var(--color-muted)' : 'none',
                    outlineOffset: 2,
                    margin: '2px 8px',
                    width: 'calc(100% - 16px)',
                    transition: 'background 150ms ease, color 150ms ease',
                  }}
                  onMouseEnter={e => {
                    if (!isSubActive) {
                      e.currentTarget.style.color = 'var(--sidebar-text-hover)';
                      e.currentTarget.style.background = 'var(--sidebar-hover-bg)';
                    }
                  }}
                  onMouseLeave={e => {
                    if (!isSubActive) {
                      e.currentTarget.style.color = 'var(--sidebar-text)';
                      e.currentTarget.style.background = 'transparent';
                    }
                  }}
                >
                  <span style={{ whiteSpace: 'normal', lineHeight: 1.25, flex: 1 }}>
                    {item.label}
                  </span>
                  {/* Shortcut or number hint */}
                  {item.shortcut ? (
                    <kbd style={{
                      fontSize: 11,
                      fontFamily: 'monospace',
                      background: 'var(--sidebar-border)',
                      borderRadius: 4,
                      padding: '2px 6px',
                      color: 'var(--sidebar-text)',
                      flexShrink: 0,
                    }}>
                      {item.shortcut}
                    </kbd>
                  ) : (
                    <span style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'monospace', flexShrink: 0 }}>
                      {item.num}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

/* ─────────────────────────────────────────────
   MOBILE BOTTOM NAV
───────────────────────────────────────────── */
function MobileNav({ pathname, router }) {
  return (
    <nav
      className="md:hidden fixed bottom-0 left-0 right-0 z-50 flex items-center justify-around px-2"
      style={{
        height: 64,
        background: 'var(--sidebar-bg)',
        borderTop: '1px solid var(--sidebar-border)',
        boxShadow: '0 -4px 16px rgba(0,0,0,0.02)'
      }}
    >
      {NAV_SECTIONS.slice(0, 5).map(section => {
        const Icon = ICON_MAP[section.icon] || LayoutDashboard;
        const active = section.href === '/'
          ? pathname === '/'
          : pathname.startsWith(section.href || `/${section.id}`);
        return (
          <button
            key={section.id}
            onClick={() => router.push(section.href || `/${section.id}`)}
            style={{
              color: active ? 'var(--sidebar-active-text)' : 'var(--sidebar-text)',
              background: 'transparent', border: 'none', cursor: 'pointer'
            }}
            className="flex flex-col items-center gap-1 py-2"
          >
            <Icon size={22} style={{ color: active ? 'var(--sidebar-active-text)' : 'var(--sidebar-text)' }} />
            <span style={{ fontSize: 11, fontWeight: active ? 600 : 500 }}>{section.label.split(' ')[0]}</span>
          </button>
        );
      })}
    </nav>
  );
}

/* ─────────────────────────────────────────────
   MAIN SIDEBAR
───────────────────────────────────────────── */
export default function Sidebar({
  expanded,
  onToggle,
  openSection,
  onOpenSection,
  flashSectionId,
}) {
  const pathname = usePathname();
  const router = useRouter();

  /* Keyboard focus tracking */
  const [focused, setFocused] = useState(null); // { sectionIdx, subIdx }
  const [tooltip, setTooltip] = useState(null); // { label, shortcut, top }
  const tooltipTimer = useRef(null);

  /* Refs for DOM focus management */
  const sectionRefs = useRef({});
  const subRefs = useRef({}); // key: `${sectionIdx}-${subIdx}`

  /* Auto-expand section matching current pathname */
  useEffect(() => {
    if (!expanded) return;
    const match = NAV_SECTIONS.find(s =>
      s.items.length > 0 && s.items.some(item => pathname.startsWith(item.href))
    );
    if (match && openSection !== match.id) {
      onOpenSection(match.id);
    }
  }, [pathname, expanded]);

  /* Reset focus when sidebar collapses */
  useEffect(() => {
    if (!expanded) setFocused(null);
  }, [expanded]);

  /* Sync DOM focus to keyboard focus state */
  useEffect(() => {
    if (focused === null) return;
    const { sectionIdx, subIdx } = focused;
    if (subIdx === null) {
      sectionRefs.current[sectionIdx]?.focus();
    } else {
      subRefs.current[`${sectionIdx}-${subIdx}`]?.focus();
    }
  }, [focused]);

  /* Tooltip helpers */
  function showTooltip(section, e) {
    clearTimeout(tooltipTimer.current);
    const rect = e.currentTarget.getBoundingClientRect();
    tooltipTimer.current = setTimeout(() => {
      setTooltip({ label: section.label, shortcut: section.shortcut, top: rect.top + rect.height / 2 - 14 });
    }, 300);
  }
  function hideTooltip() {
    clearTimeout(tooltipTimer.current);
    setTooltip(null);
  }

  /* Helpers */
  function isSectionActive(section) {
    if (section.href === '/') return pathname === '/';
    return section.items.some(item => pathname.startsWith(item.href)) || pathname.startsWith(`/${section.id}`);
  }

  /* ── Keyboard navigation (sidebar local — arrow keys, Enter, Esc) ── */
  function handleKeyDown(e) {
    if (!expanded) return;

    const total = NAV_SECTIONS.length + 1; // +1 for Help

    if (focused === null) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        setFocused({ sectionIdx: 0, subIdx: null });
      }
      return;
    }

    const { sectionIdx, subIdx } = focused;
    const allItems = NAV_SECTIONS; // ignore help for main nav
    const currentSection = sectionIdx < NAV_SECTIONS.length ? NAV_SECTIONS[sectionIdx] : null;
    const isOnSectionRow = subIdx === null;
    const currentIsOpen = currentSection && openSection === currentSection.id;
    const submenuLen = currentSection?.items?.length ?? 0;

    switch (e.key) {
      case 'ArrowDown': {
        e.preventDefault();
        if (isOnSectionRow && currentIsOpen && submenuLen > 0) {
          setFocused({ sectionIdx, subIdx: 0 });
        } else {
          const next = Math.min(sectionIdx + 1, total - 1);
          setFocused({ sectionIdx: next, subIdx: null });
        }
        break;
      }
      case 'ArrowUp': {
        e.preventDefault();
        if (!isOnSectionRow) {
          if (subIdx === 0) {
            setFocused({ sectionIdx, subIdx: null });
          } else {
            setFocused({ sectionIdx, subIdx: subIdx - 1 });
          }
        } else {
          const prev = Math.max(sectionIdx - 1, 0);
          const prevSection = prev < NAV_SECTIONS.length ? NAV_SECTIONS[prev] : null;
          if (prevSection && openSection === prevSection.id && prevSection.items.length > 0) {
            setFocused({ sectionIdx: prev, subIdx: prevSection.items.length - 1 });
          } else {
            setFocused({ sectionIdx: prev, subIdx: null });
          }
        }
        break;
      }
      case 'ArrowRight': {
        e.preventDefault();
        if (isOnSectionRow && currentSection?.items.length > 0) {
          onOpenSection(currentSection.id);
        }
        break;
      }
      case 'ArrowLeft': {
        e.preventDefault();
        if (!isOnSectionRow) {
          setFocused({ sectionIdx, subIdx: null });
        } else {
          onOpenSection(null);
        }
        break;
      }
      case 'Enter': {
        e.preventDefault();
        if (isOnSectionRow) {
          if (!currentSection || currentSection.items.length === 0) {
            router.push(currentSection?.href || '/');
          } else {
            onOpenSection(currentIsOpen ? null : currentSection.id);
          }
        } else if (currentSection) {
          router.push(currentSection.items[subIdx].href);
        }
        break;
      }
      case 'Escape': {
        e.preventDefault();
        onOpenSection(null);
        setFocused({ sectionIdx, subIdx: null });
        break;
      }
      default:
        break;
    }
  }

  /* ──────────────────────────────────────────────
     COLLAPSED RENDER
  ────────────────────────────────────────────── */
  if (!expanded) {
    return (
      <>
        <nav
          className="z-40 flex-col items-center py-4 md:flex hidden h-full shrink-0"
          style={{
            width: 'var(--sidebar-width)',
            background: 'var(--sidebar-bg)',
            borderRight: '1px solid var(--sidebar-border)',
            transition: 'width 250ms cubic-bezier(0.4, 0, 0.2, 1)',
          }}
          onKeyDown={handleKeyDown}
        >
          {/* Toggle */}
          <button
            onClick={onToggle}
            style={{
              width: 44, height: 44, borderRadius: 12, border: 'none',
              background: 'transparent', color: 'var(--sidebar-text)', cursor: 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              marginBottom: 12, flexShrink: 0,
              transition: 'all 200ms ease',
            }}
            onMouseEnter={e => { e.currentTarget.style.color = 'var(--sidebar-text-hover)'; e.currentTarget.style.background = 'var(--sidebar-hover-bg)'; }}
            onMouseLeave={e => { e.currentTarget.style.color = 'var(--sidebar-text)'; e.currentTarget.style.background = 'transparent'; }}
            title="Expand sidebar (Ctrl+B)"
          >
            <ChevronRight size={18} />
          </button>

          <div style={{ width: 28, height: 1, background: 'var(--sidebar-border)', marginBottom: 12 }} />

          {/* Nav icons */}
          <div className="flex flex-col items-center gap-2 flex-1 w-full px-2">
            {NAV_SECTIONS.map((section, si) => {
              const Icon = ICON_MAP[section.icon] || LayoutDashboard;
              const active = isSectionActive(section);
              const isFlash = flashSectionId === section.id;
              return (
                <button
                  key={section.id}
                  ref={el => sectionRefs.current[si] = el}
                  onClick={() => {
                    if (section.items.length === 0) {
                      router.push(section.href || `/${section.id}`);
                    } else {
                      onToggle(); // expand to show submenu
                    }
                  }}
                  onMouseEnter={e => {
                    showTooltip(section, e);
                    e.currentTarget.style.color = 'var(--sidebar-text-hover)';
                    e.currentTarget.style.background = 'var(--sidebar-hover-bg)';
                  }}
                  onMouseLeave={e => {
                    hideTooltip();
                    e.currentTarget.style.color = active ? 'var(--sidebar-active-text)' : 'var(--sidebar-text)';
                    e.currentTarget.style.background = active ? 'var(--sidebar-active-bg)' : 'transparent';
                  }}
                  style={{
                    width: '100%', height: 44, borderRadius: 12, border: 'none', cursor: 'pointer',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    color: active ? 'var(--sidebar-active-text)' : 'var(--sidebar-text)',
                    background: isFlash ? 'var(--sidebar-active-bg)' : active ? 'var(--sidebar-active-bg)' : 'transparent',
                    outline: focused?.sectionIdx === si ? '2px solid var(--color-muted)' : 'none',
                    outlineOffset: 2,
                    transition: 'background 150ms ease, color 150ms ease',
                  }}
                  tabIndex={0}
                  onFocus={() => setFocused({ sectionIdx: si, subIdx: null })}
                >
                  <Icon size={20} />
                </button>
              );
            })}
          </div>

          {/* Help */}
          <div className="pb-4 px-2 w-full">
            <button
              onClick={() => router.push('/help')}
              onMouseEnter={e => { e.currentTarget.style.color = 'var(--sidebar-text-hover)'; e.currentTarget.style.background = 'var(--sidebar-hover-bg)'; }}
              onMouseLeave={e => { e.currentTarget.style.color = 'var(--sidebar-text)'; e.currentTarget.style.background = 'transparent'; }}
              style={{
                width: '100%', height: 44, borderRadius: 12, border: 'none', cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                color: 'var(--sidebar-text)', background: 'transparent',
                transition: 'background 150ms ease, color 150ms ease',
              }}
              title="Help"
            >
              <HelpCircle size={20} />
            </button>
          </div>
        </nav>

        {tooltip && <Tooltip label={tooltip.label} shortcut={tooltip.shortcut} top={tooltip.top} />}
        <MobileNav pathname={pathname} router={router} />
      </>
    );
  }

  /* ──────────────────────────────────────────────
     EXPANDED RENDER (240px)
  ────────────────────────────────────────────── */
  return (
    <>
      <nav
        className="z-40 flex-col md:flex hidden h-full shrink-0"
        style={{
          width: 'var(--sidebar-expanded-width)',
          background: 'var(--sidebar-bg)',
          borderRight: '1px solid var(--sidebar-border)',
          overflowY: 'auto', overflowX: 'hidden',
          transition: 'width 250ms cubic-bezier(0.4, 0, 0.2, 1)',
        }}
        onKeyDown={handleKeyDown}
        tabIndex={-1}
      >
        {/* Toggle row */}
        <div className="flex items-center justify-between py-4 px-4 shrink-0">
          <div className="flex items-center gap-2">
            <div className="flex items-center justify-center rounded-lg w-7 h-7 font-bold text-[11px]"
                 style={{ background: 'var(--sidebar-active-bg)', color: 'var(--sidebar-active-text)' }}>
              KB
            </div>
            <span className="text-[15px] font-bold tracking-tight" style={{ color: 'var(--sidebar-active-text)' }}>KBillings</span>
          </div>
          <button
            onClick={onToggle}
            className="flex items-center justify-center w-8 h-8 rounded-full transition-colors"
            style={{
              background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--sidebar-text)',
            }}
            onMouseEnter={e => { e.currentTarget.style.color = 'var(--sidebar-text-hover)'; e.currentTarget.style.background = 'var(--sidebar-hover-bg)'; }}
            onMouseLeave={e => { e.currentTarget.style.color = 'var(--sidebar-text)'; e.currentTarget.style.background = 'transparent'; }}
            title="Collapse sidebar (Ctrl+B)"
          >
            <ChevronLeft size={18} />
          </button>
        </div>

        <div style={{ height: 1, background: 'var(--sidebar-border)', margin: '0 16px 12px' }} />

        {/* Nav sections */}
        <div className="flex flex-col flex-1" style={{ paddingBottom: 16 }}>
          {NAV_SECTIONS.map((section, si) => (
            <SectionRow
              key={section.id}
              section={section}
              sectionIdx={si}
              isActive={isSectionActive(section)}
              isOpen={openSection === section.id}
              isFocused={focused?.sectionIdx === si && focused?.subIdx === null}
              focusedSubIdx={focused?.sectionIdx === si ? focused.subIdx : null}
              isFlashing={flashSectionId === section.id}
              pathname={pathname}
              sectionRef={el => sectionRefs.current[si] = el}
              subRefFn={(subIdx, el) => { subRefs.current[`${si}-${subIdx}`] = el; }}
              onSectionClick={() => {
                setFocused({ sectionIdx: si, subIdx: null });
                if (section.items.length === 0) {
                  router.push(section.href || '/');
                } else {
                  onOpenSection(openSection === section.id ? null : section.id);
                }
              }}
              onSubClick={href => router.push(href)}
              onSectionFocus={() => setFocused({ sectionIdx: si, subIdx: null })}
              onSubFocus={subIdx => setFocused({ sectionIdx: si, subIdx })}
            />

          ))}
        </div>

        {/* Help */}
        <div style={{ borderTop: '1px solid var(--sidebar-border)', padding: '12px 8px' }}>
          <button
            onClick={() => router.push('/help')}
            className="flex items-center gap-3 w-full transition-all"
            style={{
              height: 40, padding: '0 12px', background: 'transparent', borderRadius: 8,
              border: 'none', cursor: 'pointer', color: 'var(--sidebar-text)', fontSize: 14, fontWeight: 500,
            }}
            onMouseEnter={e => { e.currentTarget.style.color = 'var(--sidebar-text-hover)'; e.currentTarget.style.background = 'var(--sidebar-hover-bg)'; }}
            onMouseLeave={e => { e.currentTarget.style.color = 'var(--sidebar-text)'; e.currentTarget.style.background = 'transparent'; }}
          >
            <HelpCircle size={18} />
            <span>Help</span>
          </button>
        </div>
      </nav>

      <MobileNav pathname={pathname} router={router} />
    </>
  );
}
