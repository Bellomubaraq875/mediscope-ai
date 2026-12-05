'use client';

import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowRight, LoaderCircle, ShieldCheck } from 'lucide-react';
import { ADDITIONAL_INFO_MAX, assessmentFormSchema, DURATION_OPTIONS, SYMPTOMS_MAX, toAssessmentRequest, type AssessmentFormValues, type AssessmentRequest } from '@/lib/validation/assessment-schema';
import { SeveritySelector } from './severity-selector';

export const FORM_DEFAULTS: AssessmentFormValues = { symptoms: '', age: '', duration: 'Not sure', severity: 'moderate', additionalInformation: '' };

interface SymptomFormProps {
  onSubmit: (request: AssessmentRequest) => void;
  submitting?: boolean;
  defaultValues?: AssessmentFormValues;
}

function FieldError({ id, message }: { id: string; message?: string }) {
  return message ? <p id={id} role="alert" className="mt-1.5 text-sm text-high-fg">{message}</p> : null;
}

export function SymptomForm({ onSubmit, submitting = false, defaultValues = FORM_DEFAULTS }: SymptomFormProps) {
  const { register, handleSubmit, watch, formState: { errors } } = useForm<AssessmentFormValues>({
    resolver: zodResolver(assessmentFormSchema),
    defaultValues,
    mode: 'onTouched',
  });
  const symptomsLength = watch('symptoms')?.length ?? 0;
  const extraLength = watch('additionalInformation')?.length ?? 0;

  return (
    <form noValidate onSubmit={handleSubmit((values) => onSubmit(toAssessmentRequest(values)))} aria-busy={submitting} className="space-y-6">
      <div>
        <label htmlFor="symptoms" className="mb-1.5 block text-sm font-semibold text-ink">What symptoms are you experiencing? <span className="font-normal text-ink-muted">(required)</span></label>
        <textarea id="symptoms" rows={5} maxLength={SYMPTOMS_MAX} className="control resize-y" placeholder="For example: a headache and mild fever since yesterday, worse in the evening" aria-invalid={!!errors.symptoms} aria-describedby={`symptoms-hint${errors.symptoms ? ' symptoms-error' : ''}`} {...register('symptoms')} />
        <div className="mt-1.5 flex justify-between gap-4 text-xs text-ink-muted">
          <span id="symptoms-hint">Please don’t include names, phone numbers or addresses.</span>
          <span aria-hidden>{symptomsLength}/{SYMPTOMS_MAX}</span>
        </div>
        <FieldError id="symptoms-error" message={errors.symptoms?.message} />
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="duration" className="mb-1.5 block text-sm font-semibold text-ink">How long has this lasted?</label>
          <select id="duration" className="control" aria-invalid={!!errors.duration} aria-describedby={errors.duration ? 'duration-error' : undefined} {...register('duration')}>
            {DURATION_OPTIONS.map((o) => <option key={o} value={o}>{o}</option>)}
          </select>
          <FieldError id="duration-error" message={errors.duration?.message} />
        </div>
        <div>
          <label htmlFor="age" className="mb-1.5 block text-sm font-semibold text-ink">Age in years <span className="font-normal text-ink-muted">(optional)</span></label>
          <input id="age" type="text" inputMode="numeric" autoComplete="off" maxLength={3} className="control" placeholder="e.g. 34" aria-invalid={!!errors.age} aria-describedby={errors.age ? 'age-error' : undefined} {...register('age')} />
          <FieldError id="age-error" message={errors.age?.message} />
        </div>
      </div>

      <SeveritySelector register={register('severity')} error={errors.severity?.message} />

      <div>
        <label htmlFor="additionalInformation" className="mb-1.5 block text-sm font-semibold text-ink">Anything else that may be relevant? <span className="font-normal text-ink-muted">(optional)</span></label>
        <textarea id="additionalInformation" rows={3} maxLength={ADDITIONAL_INFO_MAX} className="control resize-y" placeholder="Existing conditions, recent travel, what you have already tried…" aria-invalid={!!errors.additionalInformation} aria-describedby={errors.additionalInformation ? 'additional-error' : undefined} {...register('additionalInformation')} />
        <div className="mt-1.5 text-right text-xs text-ink-muted" aria-hidden>{extraLength}/{ADDITIONAL_INFO_MAX}</div>
        <FieldError id="additional-error" message={errors.additionalInformation?.message} />
      </div>

      <button type="submit" disabled={submitting} className="flex w-full items-center justify-center gap-2 rounded-control bg-brand-600 px-5 py-4 text-base font-semibold text-white shadow-card transition-colors hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-70">
        {submitting ? <><LoaderCircle aria-hidden className="animate-spin" size={18} /> Preparing your assessment…</> : <>Get my assessment <ArrowRight aria-hidden size={18} /></>}
      </button>

      <p className="flex items-start gap-2 text-xs leading-5 text-ink-muted">
        <ShieldCheck aria-hidden className="mt-0.5 shrink-0 text-accent-600" size={15} />
        <span>What you enter is sent to our server and to our AI provider to create your assessment. It is not saved by this app. <Link href="/privacy" className="font-medium text-brand-700 underline underline-offset-2">Privacy notice</Link>.</span>
      </p>
    </form>
  );
}
