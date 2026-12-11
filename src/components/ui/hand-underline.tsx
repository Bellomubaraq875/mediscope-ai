import type { ReactNode } from 'react';

/** Small dot-label that introduces a section. */
export function SectionBadge({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-2 rounded-md bg-brand-700 px-2.5 py-1 text-[11px] font-medium text-white">
      <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-white" />
      {children}
    </span>
  );
}