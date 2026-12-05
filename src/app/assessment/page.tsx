import type { Metadata } from 'next';
import { Siren } from 'lucide-react';
import { AssessmentFlow } from '@/components/assessment/assessment-flow';

export const metadata: Metadata = { title: 'Check your symptoms', description: 'Describe your symptoms to receive general health information and guidance on when to seek care.' };

export default function AssessmentPage() {
  return (
    <div className="mx-auto grid max-w-6xl gap-8 px-5 pb-20 pt-10 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-12 lg:px-8 lg:pt-14">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight text-ink sm:text-4xl">Check your symptoms</h1>
        <p className="mt-3 max-w-xl text-base leading-7 text-ink-soft">Describe what you are experiencing. You will get general information, an urgency level and suggested next steps.</p>
        <div className="mt-8 rounded-panel border border-line bg-surface p-5 shadow-card sm:p-8">
          <AssessmentFlow />
        </div>
      </div>

      <aside aria-label="Emergency information" className="lg:pt-24">
        <div className="rounded-card border border-high-line bg-high-bg p-5 lg:sticky lg:top-24">
          <h2 className="flex items-center gap-2 text-base font-semibold text-high-fg"><Siren aria-hidden size={20} />Need urgent help?</h2>
          <p className="mt-2 text-sm leading-6 text-ink">If you may be having a medical emergency, contact your local emergency number or go to the nearest emergency department now. Do not wait for an online assessment.</p>
          <p className="mt-3 text-xs leading-5 text-ink-soft">MediScope AI does not diagnose conditions or provide emergency services.</p>
        </div>
      </aside>
    </div>
  );
}
