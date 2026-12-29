import CreditNoteForm from '@/components/invoice/CreditNoteForm';

export const metadata = {
  title: 'New Credit Note — KBillings',
  description: 'Create a new credit note for sales return',
};

export default function NewCreditNotePage() {
  return <CreditNoteForm />;
}
