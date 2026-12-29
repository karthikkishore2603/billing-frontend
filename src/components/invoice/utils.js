import { SELLER_STATE_CODE } from './data/states';

/* ── Indian number format ── */
export const formatINR = (n) => {
  if (n === null || n === undefined || isNaN(n)) return '₹0';
  return '₹' + Number(n).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
};

export const formatINRInt = (n) => {
  if (!n) return '₹0';
  return '₹' + Number(n).toLocaleString('en-IN', { maximumFractionDigits: 0 });
};

/* ── Amount in words (Indian system) ── */
const ONES = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
  'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen',
  'Seventeen', 'Eighteen', 'Nineteen'];
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

function toW(n) {
  if (n === 0) return '';
  if (n < 20) return ONES[n];
  if (n < 100) return TENS[Math.floor(n / 10)] + (n % 10 ? ' ' + ONES[n % 10] : '');
  if (n < 1000) return ONES[Math.floor(n / 100)] + ' Hundred' + (n % 100 ? ' ' + toW(n % 100) : '');
  if (n < 100000) return toW(Math.floor(n / 1000)) + ' Thousand' + (n % 1000 ? ' ' + toW(n % 1000) : '');
  if (n < 10000000) return toW(Math.floor(n / 100000)) + ' Lakh' + (n % 100000 ? ' ' + toW(n % 100000) : '');
  return toW(Math.floor(n / 10000000)) + ' Crore' + (n % 10000000 ? ' ' + toW(n % 10000000) : '');
}

export function numberToWords(amount) {
  if (!amount || amount === 0) return 'Zero Rupees Only';
  const intPart = Math.floor(amount);
  const decPart = Math.round((amount - intPart) * 100);
  let result = toW(intPart) + ' Rupees';
  if (decPart > 0) result += ' and ' + toW(decPart) + ' Paise';
  return result + ' Only';
}

/* ── Per-item GST calculation ── */
export function calcItem(item, placeOfSupply) {
  const qty    = parseFloat(item.qty)     || 0;
  const rate   = parseFloat(item.rate)    || 0;
  const discPct = parseFloat(item.discPct) || 0;
  const gstPct = parseFloat(item.gstPct)  || 0;

  const gross    = qty * rate;
  const discAmt  = gross * discPct / 100;
  const taxable  = gross - discAmt;

  const isInterState = placeOfSupply && placeOfSupply !== SELLER_STATE_CODE;
  const cgst = isInterState ? 0 : taxable * gstPct / 2 / 100;
  const sgst = isInterState ? 0 : taxable * gstPct / 2 / 100;
  const igst = isInterState ? taxable * gstPct / 100 : 0;

  return { gross, discAmt, taxable, cgst, sgst, igst, lineTotal: taxable + cgst + sgst + igst };
}

/* ── Full invoice totals ── */
export function calcInvoice(items, ledgerLines = [], placeOfSupply) {
  const companyStateCode = SELLER_STATE_CODE;
  const isIntra = placeOfSupply === companyStateCode;

  // 1. Items calculations
  const rows = items.map(item => ({ ...item, ...calcItem(item, placeOfSupply) }));
  
  const subtotal = rows.reduce((s, r) => s + r.gross, 0);
  const discount = rows.reduce((s, r) => s + r.discAmt, 0);
  const itemsTaxable = rows.reduce((s, r) => s + r.taxable, 0);

  // 2. User ledger lines total (charges)
  const userLinesTotal = ledgerLines
    .filter(l => l.type === 'USER' && l.is_debit)
    .reduce((s, l) => s + (parseFloat(l.amount) || 0), 0);

  const userLinesDiscount = ledgerLines
    .filter(l => l.type === 'USER' && !l.is_debit)
    .reduce((s, l) => s + (parseFloat(l.amount) || 0), 0);

  // 3. Total taxable = items taxable + charges
  const totalTaxable = itemsTaxable + userLinesTotal - userLinesDiscount;

  // 4. GST on items
  const gstGroups = {};
  rows.forEach(r => {
    const rate = parseFloat(r.gstPct) || 0;
    if (!gstGroups[rate]) gstGroups[rate] = 0;
    gstGroups[rate] += r.taxable || 0;
  });

  // GST on additional charges (user lines with GST)
  ledgerLines
    .filter(l => l.type === 'USER' && l.gst_applicable && l.gst_rate > 0)
    .forEach(l => {
      const rate = parseFloat(l.gst_rate);
      if (!gstGroups[rate]) gstGroups[rate] = 0;
      gstGroups[rate] += parseFloat(l.amount) || 0;
    });

  // Calculate GST amounts per rate
  const gstBreakupArr = Object.entries(gstGroups).map(([rateStr, taxable]) => {
    const r = parseFloat(rateStr);
    if (isIntra) {
      return { rate: r, taxable, cgst: taxable * (r / 2 / 100), sgst: taxable * (r / 2 / 100), igst: 0 };
    } else {
      return { rate: r, taxable, cgst: 0, sgst: 0, igst: taxable * (r / 100) };
    }
  });

  const cgst = gstBreakupArr.reduce((s, g) => s + g.cgst, 0);
  const sgst = gstBreakupArr.reduce((s, g) => s + g.sgst, 0);
  const igst = gstBreakupArr.reduce((s, g) => s + g.igst, 0);

  // Maintain gstBreakup as object for backward compatibility if needed by TotalsPanel
  const gstBreakup = {};
  gstBreakupArr.forEach(g => {
    gstBreakup[g.rate] = { taxable: g.taxable, cgst: g.cgst, sgst: g.sgst, igst: g.igst };
  });

  // 5. Total before round off
  const totalBeforeRound = totalTaxable + cgst + sgst + igst;

  // 6. Round off
  const rounded = Math.round(totalBeforeRound);
  const roundOff = rounded - totalBeforeRound;

  // 7. Final total
  const grandTotal = rounded;

  // 8. Build AUTO ledger lines
  const autoLines = [];
  gstBreakupArr.forEach(g => {
    if (g.cgst > 0) autoLines.push({ id: `cgst-${g.rate}`, ledger_name: `CGST @ ${g.rate / 2}%`, type: 'AUTO', amount: g.cgst, sort_order: 100 });
    if (g.sgst > 0) autoLines.push({ id: `sgst-${g.rate}`, ledger_name: `SGST @ ${g.rate / 2}%`, type: 'AUTO', amount: g.sgst, sort_order: 101 });
    if (g.igst > 0) autoLines.push({ id: `igst-${g.rate}`, ledger_name: `IGST @ ${g.rate}%`, type: 'AUTO', amount: g.igst, sort_order: 102 });
  });
  if (Math.abs(roundOff) > 0.001) {
    autoLines.push({ id: 'roundoff', ledger_name: 'Round Off', type: 'AUTO', amount: roundOff, sort_order: 200 });
  }

  return {
    rows,
    subtotal,
    discount,
    items_taxable: itemsTaxable,
    user_lines_total: userLinesTotal,
    total_taxable: totalTaxable,
    cgst_amount: cgst,
    sgst_amount: sgst,
    igst_amount: igst,
    round_off: roundOff,
    grand_total: grandTotal,
    gst_breakup: gstBreakupArr, // return array for new logic
    gstBreakup: gstBreakup,     // return object for old logic
    auto_lines: autoLines,
    grandTotal,                 // return for old logic
    isInterState: !isIntra,     // return for old logic
  };
}

/* ── Today's date as YYYY-MM-DD ── */
export function todayStr() {
  return new Date().toISOString().split('T')[0];
}

export function addDays(dateStr, days) {
  const d = new Date(dateStr);
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
}

export function fmtDate(str) {
  if (!str) return '';
  const d = new Date(str);
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}
