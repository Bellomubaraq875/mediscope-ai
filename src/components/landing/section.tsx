import type { ReactNode } from 'react';

export function Section({ id, title, intro, children, tone = 'plain' }: { id?: string; title: string; intro?: string; children: ReactNode; tone?: 'plain' | 'surface' }) {
  return (
    <section id={id} className={tone === 'surface' ? 'border-y border-line bg-surface' : ''}>
      <div className="mx-auto max-w-6xl px-5 py-16 lg:px-8 lg:py-20">
        <h2 className="max-w-2xl text-3xl font-semibold tracking-tight text-ink">{title}</h2>
        {intro && <p className="mt-3 max-w-2xl text-base leading-7 text-ink-soft">{intro}</p>}
        <div className="mt-10">{children}</div>
      </div>
    </section>
  );
}
