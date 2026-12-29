import Link from 'next/link';

export default function Page() {
  return <section className="p-8">
    <h1 className="text-xl font-semibold">Bank Reconciliation</h1>
    <p className="my-4">This screen is still under development.</p>
    <Link className="dashboard-sale" href="/">Back to dashboard</Link>
  </section>;
}
