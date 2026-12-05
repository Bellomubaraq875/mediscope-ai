import type { LucideIcon } from 'lucide-react';

export function FeatureCard({ icon: Icon, title, description }: { icon: LucideIcon; title: string; description: string }) {
  return (
    <div className="rounded-card border border-line bg-surface p-6 shadow-card">
      <span aria-hidden className="flex h-11 w-11 items-center justify-center rounded-control bg-brand-50 text-brand-700"><Icon size={22} /></span>
      <h3 className="mt-4 text-base font-semibold text-ink">{title}</h3>
      <p className="mt-2 text-sm leading-6 text-ink-soft">{description}</p>
    </div>
  );
}
