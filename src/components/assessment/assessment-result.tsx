'use client';

import { useEffect, useRef } from 'react';
import { ArrowLeft, Stethoscope } from 'lucide-react';
import type { AssessmentResult as Result } from '@/lib/validation/response-schema';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { EmergencyBanner } from './emergency-banner';
import { UrgencyIndicator } from './urgency-indicator';
import { ConditionCard, MedicalDisclaimer, RecommendationCard, WarningSigns } from './result-parts';

export function AssessmentResult({ result, onReset }: { result: Result; onReset: () => void }) {
  const heading = useRef<HTMLHeadingElement>(null);
  // Move focus to the results so keyboard and screen-reader users land on the new content.
  useEffect(() => { heading.current?.focus(); }, []);

  return (
    <div className="space-y-6" data-testid="assessment-result">
      {result.safety.emergencyDetected && result.safety.guidance && <EmergencyBanner guidance={result.safety.guidance} source="server" />}

      <div>
        <h2 ref={heading} tabIndex={-1} className="text-2xl font-semibold tracking-tight text-ink outline-none">Your assessment</h2>
        <p className="mt-1 text-sm text-ink-muted">General information only. Not a diagnosis.</p>
      </div>

      <UrgencyIndicator urgency={result.urgency} />
      {result.safety.urgencyRaisedBySafetyRules && !result.safety.emergencyDetected && (
        <p className="-mt-2 text-xs leading-5 text-ink-muted">Our safety rules raised this urgency level based on what you described.</p>
      )}

      {!result.safety.emergencyDetected && (
        <section aria-labelledby="summary-heading">
          <h3 id="summary-heading" className="text-base font-semibold text-ink">Summary</h3>
          <p className="mt-1.5 text-sm leading-7 text-ink-soft">{result.summary}</p>
        </section>
      )}

      <section aria-labelledby="conditions-heading">
        <h3 id="conditions-heading" className="mb-3 text-base font-semibold text-ink">Possible explanations</h3>
        {result.possibleConditions.length > 0 ? (
          <ul className="space-y-3">{result.possibleConditions.map((c) => <ConditionCard key={c.name} condition={c} />)}</ul>
        ) : (
          <EmptyState icon={Stethoscope} title="No explanations listed" description="When a possible emergency is detected, getting urgent care matters more than working out the cause." />
        )}
      </section>

      <RecommendationCard recommendation={result.recommendation} />
      <WarningSigns signs={result.warningSigns} />
      <MedicalDisclaimer text={result.disclaimer} />

      <Button variant="secondary" onClick={onReset}><ArrowLeft aria-hidden size={16} />Start another assessment</Button>
    </div>
  );
}
