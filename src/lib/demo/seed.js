export function seed() {
  const date = new Date()
  const y = date.getFullYear() - Number(date.getMonth() < 3)
  const years = [y, y - 1].map((year, i) => ({
    id: i + 1, company_id: 1, is_active: !i, is_locked: false,
    name: 'FY ' + year + '-' + String(year + 1).slice(-2),
    from_date: year + '-04-01', to_date: (year + 1) + '-03-31',
  }))
  const company = {
    id: 1, name: 'Demo Stores', state: 'Tamil Nadu', state_code: '33',
    address: 'Market Road', city: 'Chennai', pincode: '600001', gstin: '',
    phone: '', email: '', financial_years: years, is_active: true,
  }
  const rates = [0, 5, 12, 18, 28].map((rate, i) => ({
    id: i + 1, name: rate + '%', rate, cgst: rate/2, sgst: rate/2,
    igst: rate, is_exempt: !rate, is_active: true, company_id: 1,
  }))
  const units = [['Kilogram','kg'],['Piece','pc'],['Box','box'],['Litre','L']].map(([name,symbol],i) => ({
    id:i+1, name, symbol, formal_name:name, short_name:symbol, decimal_places:i ? 0 : 3, is_active:true,
  }))
  const groups = ['Grocery','Stationery'].map((name,i) => ({
    id:i+1, name, gst_rate_id:i+2, gst_rate:rates[i+1], is_active:true, company_id:1,
  }))
  const stock = [
    ['Rice',100,5,68,1,'1006'], ['Tea',220,5,32,3,'0902'], ['Coffee',310,5,8,3,'0901'],
    ['Notebook',60,12,47,2,'4820'], ['Pen',20,18,6,2,'9608'], ['Sugar',48,5,110,1,'1701'],
  ].map(([name,sale_rate,t,current_stock,u,hsn_code],i) => {
    const group = groups[i === 3 || i === 4 ? 1 : 0]
    const gst_rate = rates.find(r => r.rate === t)
    return { id:i+1, name, sale_rate, purchase_rate:sale_rate*0.8, current_stock, opening_stock:current_stock,
      opening_rate:sale_rate*0.8, unit:units[u-1], unit_id:u, group, group_id:group.id, hsn_code, gst_rate,
      gst_rate_id:gst_rate.id, reorder_level:10, is_active:true, company_id:1, gst_source:'Item Level' }
  })
  const parties = ['Lotus Stores','Green Market','Hilltop Foods'].map((name,i) => ({
    id:i+1, name, phone:'900000000'+i, type:i===2?'SUPPLIER':'CUSTOMER', is_active:true,
    company_id:1, opening_balance:0, current_balance:0, outstanding:0, created_at:date.toISOString(),
  }))
  const organisations = parties.map(p => ({
    id:p.id, name:p.name, legal_name:p.name, party_id:p.id, state:'Tamil Nadu', state_code:'33',
    phone:p.phone, is_active:true, credit_limit:50000, outstanding:0, opening_balance:0, gstin:'',
  }))
  const accountGroups = [
    ['Cash in Hand','ASSET','CASH','Cash'], ['Bank Accounts','ASSET','BANK','Bank'],
    ['Sales Accounts','INCOME','INCOME','Sales'], ['Purchase Accounts','EXPENSE','EXPENSE','Purchase'],
    ['Direct Expenses','EXPENSE','EXPENSE','Freight'], ['Sundry Debtors','ASSET','DEBTOR','Lotus Stores'],
    ['Sundry Creditors','LIABILITY','CREDITOR','Hilltop Foods'], ['Indirect Incomes','INCOME','INCOME','Delivery'],
  ].map(([name,type,kind,label],i)=>({id:i+1,name,type,kind,label,is_default:true,is_active:true}))
  const ledgers = accountGroups.map(g => ({
    id:g.id, group_id:g.id, account_group:g, name:g.label, type:g.kind, is_active:true, company_id:1,
    fy_id:1, opening_type:'DR', opening_balance:0, current_balance:0, balance_type:'DR', is_default:true,
  }))
  return {
    companies:[company], 'financial-years':years, 'gst-rates':rates, units, 'stock-groups':groups,
    'stock-items':stock, parties, organisations, 'account-groups':accountGroups, ledgers,
    users:[{id:1, name:'Admin', username:'demo', role:'OWNER', company_id:1, is_active:true}],
    invoices:[], payments:[], movements:[], 'journal/account':[], 'journal/stock':[],
  }
}
