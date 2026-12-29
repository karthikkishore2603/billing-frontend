import { calcInvoice } from '@/components/invoice/utils'

const sum = (rows, key) => rows.reduce((n,r) => n + Number(r[key] || 0), 0)
const day = offset => new Date(Date.now()-offset*86400000).toISOString().slice(0,10)

export function saveInvoice(db, body) {
  const lines = body.items.map(line => {
    const product = db['stock-items'].find(p => p.id === Number(line.item_id))
    if (!product) throw Error('Select a demo product')
    const rate = db['gst-rates'].find(r=>r.id === Number(line.gst_rate_id))
    return { ...line, productId:product.id, item_name:product.name, unit:line.unit || product.unit.symbol,
      gstPct:Number(rate?.rate || 0), discPct:Number(line.discount_pct || 0) }
  })
  const t = calcInvoice(lines, body.ledger_lines || [], body.place_of_supply)
  const id = db.invoices.length + 1
  const cash = body.bill_type === 'CASH'
  const org = db.organisations.find(o=>o.id === Number(body.organisation_id))
  const party = db.parties.find(p=>p.id === Number(body.party_id || org?.party_id))
  const invoice = {
    ...body, id, invoice_number:'DEMO-'+String(id).padStart(4,'0'), organisation:org, party,
    party_name:org?.legal_name || party?.name || 'Walk-in customer', date:body.invoice_date,
    subtotal:t.subtotal, taxable_amount:t.total_taxable, total_amount:t.grandTotal,
    cgst_amount:t.cgst_amount, sgst_amount:t.sgst_amount, igst_amount:t.igst_amount,
    total_tax:t.cgst_amount+t.sgst_amount+t.igst_amount, additional_charges:t.user_lines_total,
    paid_amount:cash?t.grandTotal:0, balance_due:cash?0:t.grandTotal, status:cash?'PAID':'UNPAID',
    items:t.rows.map((row,i)=>({...row,id:i+1,total_amount:row.lineTotal})),
  }
  db.invoices.unshift(invoice)
  move(db,invoice,1)
  return invoice
}

export function move(db,invoice,direction) {
  const sign = direction * (['SALES','DEBIT_NOTE'].includes(invoice.type)?-1:1)
  for (const line of invoice.items) {
    const product = db['stock-items'].find(p=>p.id===line.productId)
    if (!product) continue
    product.current_stock = Number(product.current_stock) + sign * Number(line.qty)
    db.movements.unshift({ ...line, id:db.movements.length+1, date:invoice.invoice_date,
      movement_type:sign>0?'IN':'OUT', balance_qty:product.current_stock, ref_id:invoice.id,
      ref_type:invoice.type, item_id:product.id, invoice_number:invoice.invoice_number })
  }
}

export function report(db, name, q) {
  const all = db.invoices.filter(i=>i.status!=='CANCELLED' &&
    (!q.from_date || i.date>=q.from_date) && (!q.to_date || i.date<=q.to_date))
  const sales = all.filter(i=>i.type==='SALES')
  const purchases = all.filter(i=>i.type==='PURCHASE')
  const outstanding = all.filter(i=>i.balance_due>0)
  const items = db['stock-items'].map(i=>({...i,item_name:i.name,group_name:i.group?.name,unit_name:i.unit?.symbol,
    sale_value:i.current_stock*i.sale_rate,purchase_value:i.current_stock*i.purchase_rate}))
  const low = items.filter(i=>i.current_stock>0 && i.current_stock<=i.reorder_level).length
  const total = rows => sum(rows,'total_amount')
  const cash = sum(sales,'paid_amount') - sum(purchases,'paid_amount')
  const today = sales.filter(i=>i.date===day(0))
  if (name==='dashboard') return {
    today_sales:total(today),today_invoice_count:today.length,cash_in_hand:cash,bank_balance:0,
    low_stock_count:low,out_of_stock_count:items.filter(i=>i.current_stock<=0).length,
    outstanding_receivable:sum(sales,'balance_due'),outstanding_payable:sum(purchases,'balance_due'),
    due_today_receivable:outstanding.filter(i=>i.type==='SALES' && i.due_date===day(0)),
    due_today_payable:outstanding.filter(i=>i.type==='PURCHASE' && i.due_date===day(0)),
    top_outstanding:outstanding.map(i=>({...i,outstanding:i.balance_due,oldest_invoice_date:i.date})),
    fy_sales_total:total(sales),fy_purchase_total:total(purchases),
    weekly_sales:Array.from({length:7},(_,i)=>({date:day(6-i),total:total(sales.filter(s=>s.date===day(6-i)))})),
  }
  switch(name) {
    case 'stock-movement': return db.movements.filter(m=>m.item_id===Number(q.item_id))
    case 'stock-summary': return {items,summary:{total_items:items.length,low_stock_count:low,
      total_sale_value:sum(items,'sale_value'),total_purchase_value:sum(items,'purchase_value')}}
    case 'sales-register':
    case 'purchase-register': {
      const invoices = name==='sales-register'?sales:purchases
      const value=total(invoices), tax=sum(invoices,'total_tax')
      return { invoices, gst_summary:[], summary:{invoice_count:invoices.length,total_sales:value,
        total_purchase:value,net_sales:value-tax,net_purchase:value-tax,total_tax:tax} }
    }
    case 'outstanding': return {invoices:outstanding,summary:{total_outstanding:sum(outstanding,'balance_due'),total_overdue:0,due_this_month:0}}
    case 'trial-balance': return {ledgers:[],summary:{total_debit:0,total_credit:0,difference:0}}
    case 'gstr1':
    case 'gstr2': return {b2b:[],b2cl:[],b2cs:[],cdnr:[],summary:{total_b2b:0,total_b2c:0,total_cdnr:0,net_tax:0}}
    case 'gst-summary': return {summary:[]}
    case 'pl':
    case 'profit-loss': return {trading:{sales:total(sales),purchases:total(purchases),gross_profit:0,opening_stock:0,closing_stock:0,direct_expenses:0},
      pl:{gross_profit_bd:0,indirect_incomes:0,indirect_expenses:0,net_profit:0}}
    default: return {entries:[],parties:db.parties,banks:db.ledgers.filter(l=>l.type==='BANK'),total_dr:0,total_cr:0,
      opening_balance:0,closing_balance:0,total_receipts:0,total_payments:0,opening_type:'DR',closing_type:'DR',
      summary:{opening_balance:0,closing_balance:0,total_debit:0,total_credit:0}}
  }
}
