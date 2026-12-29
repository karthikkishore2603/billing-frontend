'use client';

import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import InvoiceForm from '@/components/invoice/InvoiceForm';

function SalesEntry() {
  const mode = useSearchParams().get('mode');
  return <InvoiceForm key={mode || 'standard'} quick={mode === 'cash'} />;
}

export default function NewInvoicePage() {
  return <Suspense fallback={null}><SalesEntry /></Suspense>;
}
