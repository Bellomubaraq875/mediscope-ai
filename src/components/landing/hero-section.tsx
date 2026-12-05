import Link from 'next/link';
import { ShieldCheck } from 'lucide-react';
import { buttonStyles } from '@/components/ui/button';

const sections = [
  { title: 'Urgency level', body: 'Low, medium or high, never lower than our safety rules allow.' },
  { title: 'Possible explanations', body: 'General, cautious context, not a diagnosis.' },
  { title: 'Recommended next step', body: 'Who to talk to, and how soon.' },
  { title: 'Warning signs', body: 'Symptoms that mean you should not wait.' },
];

export function HeroSection() {
  return (
    <section className="mx-auto grid max-w-6xl items-center gap-12 px-5 pb-16 pt-12 lg:grid-cols-[1.1fr_0.9fr] lg:gap-16 lg:px-8 lg:pb-24 lg:pt-20">
      <div>
        <h1 className="max-w-2xl text-4xl font-semibold leading-[1.1] tracking-tight text-ink sm:text-5xl lg:text-[3.4rem]">
          Understand Your Symptoms. Take the Right Next Step.
        </h1>
        <p className="mt-6 max-w-xl text-lg leading-8 text-ink-soft">
          Get helpful health information through an AI-assisted symptom assessment designed to help you understand possible explanations and when to seek professional care.
        </p>
        <div className="mt-9 flex flex-col gap-3 sm:flex-row">
          <Link href="/assessment" className={buttonStyles({ size: 'lg' })}>Check Your Symptoms</Link>
          <Link href="#how-it-works" className={buttonStyles({ variant: 'secondary', size: 'lg' })}>How It Works</Link>
        </div>
        <p className="mt-6 flex max-w-xl items-start gap-2 text-sm leading-6 text-ink-muted">
          <ShieldCheck aria-hidden className="mt-0.5 shrink-0 text-accent-600" size={18} />
          MediScope AI does not provide medical diagnoses. It cannot replace a healthcare professional or rule out an emergency. In an emergency, call your local emergency number.
        </p>
      </div>

      {/* A labelled schematic of the result layout. Deliberately contains no sample medical content. */}
      <figure aria-label="Layout of an assessment result" className="rounded-panel border border-line bg-surface p-5 shadow-raised sm:p-6">
        <figcaption className="flex items-center justify-between text-sm">
          <span className="font-semibold text-ink">What you will see</span>
          <span className="rounded-full bg-canvas px-3 py-1 text-xs font-medium text-ink-muted">Layout preview</span>
        </figcaption>
        <ul className="mt-5 space-y-3">
          {sections.map((s, i) => (
            <li key={s.title} className="flex gap-4 rounded-card border border-line bg-canvas p-4">
              <span aria-hidden className={`mt-1 h-10 w-1.5 shrink-0 rounded-full ${i === 0 ? 'bg-medium-line' : i === 3 ? 'bg-high-line' : 'bg-brand-100'}`} />
              <div>
                <p className="text-sm font-semibold text-ink">{s.title}</p>
                <p className="mt-0.5 text-sm leading-6 text-ink-muted">{s.body}</p>
              </div>
            </li>
          ))}
        </ul>
      </figure>
    </section>
  );
}
