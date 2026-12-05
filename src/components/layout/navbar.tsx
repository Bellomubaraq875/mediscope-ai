import Link from 'next/link';
import { Activity, Menu } from 'lucide-react';
import { buttonStyles } from '@/components/ui/button';

const links = [
  { href: '/#how-it-works', label: 'How it works' },
  { href: '/#features', label: 'Features' },
  { href: '/#safety', label: 'Safety & privacy' },
  { href: '/#faq', label: 'FAQ' },
];

export function Navbar() {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-surface/90 backdrop-blur">
      <nav aria-label="Main" className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3.5 lg:px-8">
        <Link href="/" className="flex items-center gap-2.5 font-semibold tracking-tight text-ink">
          <span aria-hidden className="flex h-9 w-9 items-center justify-center rounded-control bg-brand-600 text-white"><Activity size={19} /></span>
          MediScope AI
        </Link>

        <ul className="hidden items-center gap-1 md:flex">
          {links.map((l) => (
            <li key={l.href}><Link href={l.href} className="rounded-control px-3 py-2 text-sm font-medium text-ink-soft hover:bg-canvas hover:text-ink">{l.label}</Link></li>
          ))}
          <li className="ml-2"><Link href="/assessment" className={buttonStyles()}>Check your symptoms</Link></li>
        </ul>

        {/* No-JS mobile menu: native <details> keeps this a server component and is keyboard accessible. */}
        <details className="group relative md:hidden">
          <summary className="flex h-11 w-11 cursor-pointer list-none items-center justify-center rounded-control border border-line-strong text-ink [&::-webkit-details-marker]:hidden" aria-label="Open menu">
            <Menu aria-hidden size={20} />
          </summary>
          <ul className="absolute right-0 mt-2 w-64 rounded-card border border-line bg-surface p-2 shadow-raised">
            {links.map((l) => (
              <li key={l.href}><Link href={l.href} className="block rounded-control px-3 py-3 text-sm font-medium text-ink hover:bg-canvas">{l.label}</Link></li>
            ))}
            <li className="p-1"><Link href="/assessment" className={buttonStyles({ className: 'w-full' })}>Check your symptoms</Link></li>
          </ul>
        </details>
      </nav>
    </header>
  );
}
