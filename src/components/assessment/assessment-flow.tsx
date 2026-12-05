'use client';

import { useRef, useState } from 'react';
import type { AssessmentRequest } from '@/lib/validation/assessment-schema';
import type { AssessmentFormValues } from '@/lib/validation/assessment-schema';
import type { AssessmentResult as Result } from '@/lib/validation/response-schema';
import { screenForEmergency, type SafetyScreeningResult } from '@/lib/security/safety-screening';
import { AssessmentClientError, submitAssessment } from '@/lib/client/assessment-client';
import { ErrorState } from '@/components/ui/error-state';
import { AssessmentLoading } from './assessment-loading';
import { AssessmentResult } from './assessment-result';
import { EmergencyBanner } from './emergency-banner';
import { FORM_DEFAULTS, SymptomForm } from './symptom-form';

type View =
  | { name: 'form' }
  | { name: 'loading' }
  | { name: 'result'; result: Result }
  | { name: 'error'; message: string; retryable: boolean };

function toFormValues(r: AssessmentRequest): AssessmentFormValues {
  return { symptoms: r.symptoms, age: r.age === undefined ? '' : String(r.age), duration: (r.duration as AssessmentFormValues['duration']) ?? 'Not sure', severity: r.severity, additionalInformation: r.additionalInformation ?? '' };
}

/**
 * Holds the whole flow in memory only (no localStorage / sessionStorage / URL), so a symptom description
 * is gone when the user leaves or starts over.
 */
export function AssessmentFlow() {
  const [view, setView] = useState<View>({ name: 'form' });
  const [lastRequest, setLastRequest] = useState<AssessmentRequest | null>(null);
  const [screening, setScreening] = useState<SafetyScreeningResult | null>(null);
  const inFlight = useRef(false); // synchronous guard: state updates are async, a fast double-click is not
  const abort = useRef<AbortController | null>(null);

  async function run(request: AssessmentRequest) {
    if (inFlight.current) return;
    inFlight.current = true;
    setLastRequest(request);
    // Instant, local emergency guidance: shown while we wait, and kept if the network or AI call fails.
    setScreening(screenForEmergency(request));
    setView({ name: 'loading' });
    abort.current = new AbortController();
    try {
      const result = await submitAssessment(request, abort.current.signal);
      setView({ name: 'result', result });
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return;
      const known = error instanceof AssessmentClientError;
      setView({ name: 'error', message: known ? error.message : 'Something went wrong. Please try again.', retryable: known ? error.retryable : true });
    } finally {
      inFlight.current = false;
    }
  }

  function reset() {
    setView({ name: 'form' });
    setLastRequest(null);
    setScreening(null);
  }

  const emergency = screening?.level === 'emergency' && screening.guidance ? screening.guidance : null;

  return (
    <div className="space-y-6">
      {view.name === 'form' && <SymptomForm onSubmit={run} defaultValues={lastRequest ? toFormValues(lastRequest) : FORM_DEFAULTS} />}

      {view.name === 'loading' && (
        <>
          {emergency && <EmergencyBanner guidance={emergency} source="browser" />}
          <AssessmentLoading />
        </>
      )}

      {view.name === 'error' && (
        <>
          {emergency && <EmergencyBanner guidance={emergency} source="browser" />}
          <ErrorState
            title="We couldn’t complete your assessment"
            message={view.message}
            onRetry={view.retryable && lastRequest ? () => void run(lastRequest) : undefined}
            onEdit={() => setView({ name: 'form' })}
          />
        </>
      )}

      {view.name === 'result' && <AssessmentResult result={view.result} onReset={reset} />}
    </div>
  );
}
