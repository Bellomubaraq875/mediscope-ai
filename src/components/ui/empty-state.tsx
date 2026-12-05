import type { LucideIcon } from 'lucide-react';

export function EmptyState({ icon: Icon, title, description }: { icon: LucideIcon; title: string; description: string }) {
  return (
    <div className="rounded-card border border-dashed border-line-strong bg-canvas p-5 text-center">
      <Icon aria-hidden className="mx-auto text-ink-muted" size={22} />
      <p className="mt-2 text-sm font-semibold text-ink">{title}</p>
      <p className="mx-auto mt-1 max-w-sm text-sm leading-6 text-ink-muted">{description}</p>
    </div>
  );
}
