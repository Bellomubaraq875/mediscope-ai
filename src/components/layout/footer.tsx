import Link from 'next/link';

export function Footer() {
  return (
    <footer className="border-t border-line bg-surface">
      <div className="mx-auto grid max-w-6xl gap-6 px-5 py-10 text-sm text-ink-muted md:grid-cols-[1.4fr_1fr] lg:px-8">
        <div>
          <p className="font-semibold text-ink">MediScope AI</p>
          <p className="mt-1">Understand your symptoms. Know your next step.</p>
          <p className="mt-4 max-w-xl leading-6">
            MediScope AI provides general health information only. It does not diagnose conditions, replace a healthcare professional or provide emergency services. If you think you may be having a medical emergency, contact your local emergency number now.
          </p>
        </div>
        <ul className="flex flex-col gap-2 md:items-end">
          <li><Link href="/assessment" className="hover:text-ink">Check your symptoms</Link></li>
          <li><Link href="/privacy" className="hover:text-ink">Privacy notice</Link></li>
          <li><Link href="/#safety" className="hover:text-ink">Safety information</Link></li>
          <li className="pt-2">© {new Date().getFullYear()} MediScope AI</li>
        </ul>
      </div>
    </footer>
  );
}
