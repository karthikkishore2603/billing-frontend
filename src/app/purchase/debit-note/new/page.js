import DebitNoteForm from '@/components/invoice/DebitNoteForm';

export const metadata = {
  title: 'New Debit Note — KBillings',
  description: 'Create a new debit note for purchase return',
};

export default function NewDebitNotePage() {
  return <DebitNoteForm />;
}
