import StockSetup from '@/components/stock/StockSetup'

export const metadata = {
  title: 'Opening Stock | KBillings',
}

export default function OpeningStockPage() {
  return <StockSetup initialTab="opening" />
}
