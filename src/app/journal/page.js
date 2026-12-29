'use client'

import { useRouter } from 'next/navigation'
import { BookOpen, Package, Plus, ChevronRight, Calculator, ArrowLeftRight, Activity } from 'lucide-react'

const N = '#111844'
const M = '#4B5694'

export default function JournalLandingPage() {
  const router = useRouter()

  return (
    <div style={{ display:'flex', flexDirection:'column', height:'100%', background:'var(--section-bg)' }}>
      {/* Header */}
      <div style={{ padding:'24px 32px', background:'var(--card-bg)', borderBottom:'1px solid var(--card-border)', display:'flex', alignItems:'center', gap:12, flexShrink:0 }}>
        <div style={{ width:40, height:40, borderRadius:10, background:N, display:'flex', alignItems:'center', justifyContent:'center' }}>
          <Activity size={20} color="#fff"/>
        </div>
        <div>
          <h1 style={{ fontSize:20, fontWeight:800, color:N, margin:0, letterSpacing:'-0.02em' }}>Journals & Adjustments</h1>
          <p style={{ color:'#9CA3AF', margin:0, fontSize:12.5, marginTop:2 }}>Record manual adjustments for accounts and inventory</p>
        </div>
      </div>

      {/* Content */}
      <div style={{ flex:1, padding:'32px', overflowY:'auto' }}>
        <div style={{ maxWidth:1000, margin:'0 auto', display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(400px, 1fr))', gap:24 }}>
          
          {/* Account Journal */}
          <div style={{ 
            background:'var(--card-bg)', border:'1px solid var(--card-border)', borderRadius:12, overflow:'hidden',
            display:'flex', flexDirection:'column', transition:'all 150ms', cursor:'pointer', boxShadow:'0 2px 8px rgba(0,0,0,0.02)'
          }}
          onMouseEnter={e => { e.currentTarget.style.borderColor=M; e.currentTarget.style.transform='translateY(-2px)'; e.currentTarget.style.boxShadow=`0 8px 24px ${M}15` }}
          onMouseLeave={e => { e.currentTarget.style.borderColor='var(--card-border)'; e.currentTarget.style.transform='none'; e.currentTarget.style.boxShadow='0 2px 8px rgba(0,0,0,0.02)' }}>
            <div style={{ padding:28, flex:1 }} onClick={() => router.push('/journal/account')}>
              <div style={{ width:46, height:46, borderRadius:12, background:'#DBEAFE', border:'2px solid #BFDBFE', display:'flex', alignItems:'center', justifyContent:'center', marginBottom:20 }}>
                <BookOpen size={20} style={{ color:'#1D4ED8' }}/>
              </div>
              <h2 style={{ fontSize:18, fontWeight:800, color:N, margin:'0 0 10px 0', letterSpacing:'-0.01em' }}>Account Journal</h2>
              <p style={{ color:'#6B7280', fontSize:13, lineHeight:1.6, margin:'0 0 24px 0' }}>
                Make manual double-entry accounting adjustments. Use this for bank charges, recording expenses, depreciation, or opening balances.
              </p>
              <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
                <div style={{ display:'flex', alignItems:'center', gap:8, fontSize:12.5, color:'#9CA3AF', fontWeight:500 }}><Calculator size={14} style={{ color:M }}/> Ensures Debit = Credit</div>
                <div style={{ display:'flex', alignItems:'center', gap:8, fontSize:12.5, color:'#9CA3AF', fontWeight:500 }}><ArrowLeftRight size={14} style={{ color:M }}/> Multiple ledger selection</div>
              </div>
            </div>
            <div style={{ padding:'16px 28px', background:'var(--section-bg)', borderTop:'1px solid var(--card-border)', display:'flex', gap:12 }}>
              <button onClick={(e) => { e.stopPropagation(); router.push('/journal/account/new') }}
                style={{ flex:1, padding:'10px 0', background:N, color:'#fff', border:'none', borderRadius:7, fontWeight:700, fontSize:13, cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', gap:8, transition:'all 100ms' }}
                onMouseEnter={e=>e.currentTarget.style.opacity=0.9} onMouseLeave={e=>e.currentTarget.style.opacity=1}>
                <Plus size={15}/> New Entry
              </button>
              <button onClick={(e) => { e.stopPropagation(); router.push('/journal/account') }}
                style={{ flex:1, padding:'10px 0', background:'var(--card-bg)', color:'var(--text-primary)', border:'1.5px solid var(--card-border)', borderRadius:7, fontWeight:600, fontSize:13, cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', gap:8, transition:'all 100ms' }}
                onMouseEnter={e=>e.currentTarget.style.borderColor=M} onMouseLeave={e=>e.currentTarget.style.borderColor='var(--card-border)'}>
                View History <ChevronRight size={15}/>
              </button>
            </div>
          </div>

          {/* Stock Journal */}
          <div style={{ 
            background:'var(--card-bg)', border:'1px solid var(--card-border)', borderRadius:12, overflow:'hidden',
            display:'flex', flexDirection:'column', transition:'all 150ms', cursor:'pointer', boxShadow:'0 2px 8px rgba(0,0,0,0.02)'
          }}
          onMouseEnter={e => { e.currentTarget.style.borderColor=M; e.currentTarget.style.transform='translateY(-2px)'; e.currentTarget.style.boxShadow=`0 8px 24px ${M}15` }}
          onMouseLeave={e => { e.currentTarget.style.borderColor='var(--card-border)'; e.currentTarget.style.transform='none'; e.currentTarget.style.boxShadow='0 2px 8px rgba(0,0,0,0.02)' }}>
            <div style={{ padding:28, flex:1 }} onClick={() => router.push('/journal/stock')}>
              <div style={{ width:46, height:46, borderRadius:12, background:'#FEF3C7', border:'2px solid #FDE68A', display:'flex', alignItems:'center', justifyContent:'center', marginBottom:20 }}>
                <Package size={20} style={{ color:'#D97706' }}/>
              </div>
              <h2 style={{ fontSize:18, fontWeight:800, color:N, margin:'0 0 10px 0', letterSpacing:'-0.01em' }}>Stock Journal</h2>
              <p style={{ color:'#6B7280', fontSize:13, lineHeight:1.6, margin:'0 0 24px 0' }}>
                Adjust inventory quantities without financial invoices. Use this for recording damages, found extra stock, or manual count corrections.
              </p>
              <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
                <div style={{ display:'flex', alignItems:'center', gap:8, fontSize:12.5, color:'#9CA3AF', fontWeight:500 }}><Package size={14} style={{ color:M }}/> Guided adjustment situations</div>
                <div style={{ display:'flex', alignItems:'center', gap:8, fontSize:12.5, color:'#9CA3AF', fontWeight:500 }}><ArrowLeftRight size={14} style={{ color:M }}/> Automatic stock recount</div>
              </div>
            </div>
            <div style={{ padding:'16px 28px', background:'var(--section-bg)', borderTop:'1px solid var(--card-border)', display:'flex', gap:12 }}>
              <button onClick={(e) => { e.stopPropagation(); router.push('/journal/stock/new') }}
                style={{ flex:1, padding:'10px 0', background:N, color:'#fff', border:'none', borderRadius:7, fontWeight:700, fontSize:13, cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', gap:8, transition:'all 100ms' }}
                onMouseEnter={e=>e.currentTarget.style.opacity=0.9} onMouseLeave={e=>e.currentTarget.style.opacity=1}>
                <Plus size={15}/> New Entry
              </button>
              <button onClick={(e) => { e.stopPropagation(); router.push('/journal/stock') }}
                style={{ flex:1, padding:'10px 0', background:'var(--card-bg)', color:'var(--text-primary)', border:'1.5px solid var(--card-border)', borderRadius:7, fontWeight:600, fontSize:13, cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', gap:8, transition:'all 100ms' }}
                onMouseEnter={e=>e.currentTarget.style.borderColor=M} onMouseLeave={e=>e.currentTarget.style.borderColor='var(--card-border)'}>
                View History <ChevronRight size={15}/>
              </button>
            </div>
          </div>

        </div>
      </div>
    </div>
  )
}
