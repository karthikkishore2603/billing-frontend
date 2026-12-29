import PaymentForm from '@/components/cash/PaymentForm';

export const metadata = {
  title: 'Payment Entry — KBillings',
  description: 'Record money paid to suppliers',
};

export default function NewPaymentPage() {
  return <PaymentForm />;
}
