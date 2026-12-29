import StockSetup from '@/components/stock/StockSetup'

export const metadata = {
  title: 'Price List | KBillings',
}

export default function PriceListPage() {
  return <StockSetup initialTab="pricelist" />
}
