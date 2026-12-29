import PurchaseInvoiceForm from '@/components/invoice/PurchaseInvoiceForm';

export const metadata = {
  title: 'New Purchase Invoice — KBillings',
  description: 'Record a new purchase invoice',
};

export default function NewPurchaseInvoicePage() {
  return <PurchaseInvoiceForm />;
}
