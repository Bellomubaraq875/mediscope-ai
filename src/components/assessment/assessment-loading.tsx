import { LoaderCircle } from 'lucide-react';

export function AssessmentLoading() {
  return (
    <div role="status" aria-live="polite" data-testid="assessment-loading" className="space-y-4 py-2">
      <p className="flex items-center gap-2 text-base font-semibold text-ink"><LoaderCircle aria-hidden className="animate-spin text-brand-600" size={20} />Preparing your assessment…</p>
      <p className="text-sm text-ink-muted">This usually takes a few seconds. Please don’t resubmit.</p>
      <div aria-hidden className="space-y-3 pt-2">
        <div className="h-16 animate-pulse rounded-card bg-canvas" />
        <div className="h-24 animate-pulse rounded-card bg-canvas" />
        <div className="h-24 animate-pulse rounded-card bg-canvas" />
      </div>
    </div>
  );
}
