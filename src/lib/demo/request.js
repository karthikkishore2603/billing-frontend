import { seed } from './seed'
import { move, report, saveInvoice } from './sales'

// No HTTP transport. State is kept in this tab only, separate from the desktop app.
const key = 'kbillings-preview-v1'
const ok = (data, extra={}) => Response.json({success:true,data,...extra})
const fail = error => Response.json({success:false,error},{status:400})
const nextId = rows => Math.max(0,...rows.map(r=>r.id))+1

function load() {
  const saved = sessionStorage.getItem(key)
  return saved ? JSON.parse(saved) : seed()
}

function handle(db, url, method, body) {
  const q=Object.fromEntries(url.searchParams)
  const [, , resource, id, action] = url.pathname.split('/')
  const companyId = Number(localStorage.getItem('kbillings_company_id') || 1)
  const company = db.companies.find(c=>c.id===companyId) || db.companies[0]
  const session = db.users[0]
  const allCompanies = db.companies.map(c=>({...c,financial_years:db['financial-years'].filter(f=>f.company_id===c.id)}))
  if (resource==='setup') {
    if (method==='GET') return ok(null,{setupRequired:location.pathname==='/setup',dbPath:'Browser demo'})
    if (body.company) Object.assign(company,body.company)
    return ok({session})
  }
  if (resource==='auth') return body.username==='demo' && body.password==='demo' ? ok(session) : fail('Use demo for both fields.')
  if (resource==='company') {
    if (method!=='GET') Object.assign(company,body)
    return ok(allCompanies.find(c=>c.id===company.id))
  }
  if (resource==='companies' && method==='GET') return ok(id?allCompanies.find(c=>c.id===Number(id)):allCompanies)
  if (resource==='dashboard' || resource==='reports') return ok(report(db,id||resource,q))
  if (resource==='gstin-verify') return fail('Live verification is unavailable in the demo.')
  if (resource==='backup') {
    if (id==='list') return ok([])
    return fail('File backups and restore are available only in the desktop app.')
  }
  if (resource==='invoices' && method==='POST' && !id) return ok(saveInvoice(db,body))
  if (resource==='invoices' && id==='outstanding') return ok(db.invoices.filter(i=>i.balance_due>0 && (!q.type||i.type===q.type) &&
    (!q.party_id||[i.party_id,i.organisation_id].includes(Number(q.party_id)))))
  if (resource==='parties' && id==='search') {
    return ok(db.organisations.map(o=>({...o,party:db.parties.find(p=>p.id===o.party_id)}))
      .filter(o=>[o.name,o.legal_name,o.gstin,o.party?.name,o.party?.phone].join(' ').toLowerCase().includes((q.q||'').toLowerCase())))
  }
  const name = resource==='journal' ? 'journal/'+id : resource
  const rows=db[name]
  if (!Array.isArray(rows)) return fail('Unknown preview screen')
  const row=rows.find(r=>r.id===Number(id))
  if (action==='statement') return ok({party:row,organisation:row,ledger:row,transactions:[],entries:[],opening_balance:0,closing_balance:0,total_dr:0,total_cr:0})
  if (action==='movements') return ok(db.movements.filter(m=>m.item_id===Number(id)))
  if (action==='adjust' && row) {
    row.current_stock=Number(row.current_stock)+Number(body.qty||body.quantity||0)*(body.type==='OUT'?-1:1)
    return ok(row)
  }
  if (action==='payments' && row) {
    if (method==='GET') return ok(db.payments.filter(p=>p.invoice_id===row.id))
    row.paid_amount+=Number(body.amount)
    row.balance_due=Math.max(0,row.total_amount-row.paid_amount)
    row.status=row.balance_due?'PARTIAL':'PAID'
    const payment={...body,id:nextId(db.payments),invoice_id:row.id}
    db.payments.push(payment)
    return ok(payment)
  }
  if (method==='GET') {
    let data=rows.map(r=>{
      if (resource==='parties') return {...r,organisations:db.organisations.filter(o=>o.party_id===r.id)}
      if (resource==='stock-items') return {...r,unit:db.units.find(u=>u.id===Number(r.unit_id)),
        group:db['stock-groups'].find(g=>g.id===Number(r.group_id)),gst_rate:db['gst-rates'].find(g=>g.id===Number(r.gst_rate_id))}
      if (resource==='ledgers') return {...r,account_group:db['account-groups'].find(g=>g.id===Number(r.group_id))}
      return r
    })
    if (id && resource!=='journal') return ok(data.find(r=>r.id===Number(id)))
    if (q.search) data=data.filter(r=>[r.name,r.phone,r.alias,r.hsn_code,r.invoice_number,r.party_name].join(' ').toLowerCase().includes(q.search.toLowerCase()))
    if (q.type && q.type!=='ALL') data=data.filter(r=>q.type.split(',').includes(r.type) || (resource==='parties'&&r.type==='BOTH'))
    if (q.group_id) data=data.filter(r=>Number(r.group_id)===Number(q.group_id))
    if (q.low_stock==='true') data=data.filter(r=>r.current_stock<=r.reorder_level)
    if (q.out_of_stock==='true') data=data.filter(r=>r.current_stock<=0)
    const total=data.length
    return ok(q.limit?data.slice(0,Number(q.limit)):data,{total,pagination:{total,page:1,pages:1}})
  }
  if (method==='DELETE') {
    if (!row) return fail('Record not found')
    if (resource==='invoices') {
      if (row.status!=='CANCELLED') move(db,row,-1)
      row.status='CANCELLED'
    } else rows.splice(rows.indexOf(row),1)
    return ok(row)
  }
  // Never save credentials entered on a demo screen.
  delete body.password
  delete body.confirm_password
  if (row) {
    Object.assign(row,body)
    if (resource==='financial-years' && row.is_active) rows.filter(f=>f.company_id===row.company_id).forEach(f=>{f.is_active=f.id===row.id})
    return ok(row)
  }
  const record={company_id:company.id,is_active:true,created_at:new Date().toISOString(),...body,id:nextId(rows)}
  if (resource==='stock-items') record.current_stock=Number(body.opening_stock||0)
  if (resource==='parties') {
    const orgs=body.organisations?.length?body.organisations:[{legal_name:body.name,state_code:'33'}]
    for (const org of orgs) db.organisations.push({...org,id:nextId(db.organisations),party_id:record.id})
  }
  if (resource==='payments') record.payment_number='DEMO-'+record.id
  rows.push(record)
  return ok(record)
}

export async function demoFetch(path, options={}) {
  try {
    const db=load()
    const method=options.method || 'GET'
    const result=handle(db,new URL(path,location.origin),method,options.body?JSON.parse(options.body):{})
    if (method!=='GET' && result.ok && !path.startsWith('/api/setup/data-path') && !path.startsWith('/api/auth')) sessionStorage.setItem(key,JSON.stringify(db))
    return result
  } catch (error) {
    return fail(error.message)
  }
}
