import ReceiptForm from '@/components/cash/ReceiptForm';

export const metadata = {
  title: 'Receipt Entry — KBillings',
  description: 'Record money received from customers',
};

export default function NewReceiptPage() {
  return <ReceiptForm />;
}
