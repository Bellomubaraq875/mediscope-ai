import { describe, expect, it } from 'vitest';
import { assessmentRequestSchema, assessmentFormSchema, toAssessmentRequest, SYMPTOMS_MAX } from '@/lib/validation/assessment-schema';
import { aiAssessmentSchema, AI_JSON_SCHEMA } from '@/lib/validation/response-schema';

const valid = { symptoms: 'Headache and fever', age: 28, duration: '2 days', severity: 'moderate' as const, additionalInformation: '' };

describe('assessmentRequestSchema', () => {
  it('accepts valid input and defaults additionalInformation', () => {
    const { additionalInformation: _omit, ...rest } = valid;
    void _omit;
    expect(assessmentRequestSchema.parse(rest).additionalInformation).toBe('');
  });
  it('rejects missing or too-short symptoms', () => {
    expect(assessmentRequestSchema.safeParse({ ...valid, symptoms: '' }).success).toBe(false);
    expect(assessmentRequestSchema.safeParse({ ...valid, symptoms: 'ab' }).success).toBe(false);
    expect(assessmentRequestSchema.safeParse({ ...valid, symptoms: undefined }).success).toBe(false);
  });
  it('rejects invalid severity', () => {
    expect(assessmentRequestSchema.safeParse({ ...valid, severity: 'catastrophic' }).success).toBe(false);
  });
  it.each([-1, 121, 3.5, '28'])('rejects invalid age %s', (age) => {
    expect(assessmentRequestSchema.safeParse({ ...valid, age }).success).toBe(false);
  });
  it('allows age to be omitted and age 0', () => {
    const { age: _age, ...rest } = valid;
    void _age;
    expect(assessmentRequestSchema.safeParse(rest).success).toBe(true);
    expect(assessmentRequestSchema.safeParse({ ...valid, age: 0 }).success).toBe(true);
  });
  it('rejects excessive input and unknown keys (no extra PII fields)', () => {
    expect(assessmentRequestSchema.safeParse({ ...valid, symptoms: 'x'.repeat(SYMPTOMS_MAX + 1) }).success).toBe(false);
    expect(assessmentRequestSchema.safeParse({ ...valid, email: 'a@b.co' }).success).toBe(false);
  });
});

describe('form schema', () => {
  const form = { symptoms: 'Sore throat for days', age: '', duration: 'Not sure' as const, severity: 'mild' as const, additionalInformation: '' };
  it('accepts an empty age and converts to a request without age', () => {
    expect(assessmentFormSchema.safeParse(form).success).toBe(true);
    expect(toAssessmentRequest(form)).not.toHaveProperty('age');
  });
  it('converts age to a number and rejects non-numeric ages', () => {
    expect(toAssessmentRequest({ ...form, age: '34' }).age).toBe(34);
    expect(assessmentFormSchema.safeParse({ ...form, age: 'abc' }).success).toBe(false);
    expect(assessmentFormSchema.safeParse({ ...form, age: '200' }).success).toBe(false);
  });
});

describe('AI output schema', () => {
  it('keeps the strict JSON Schema in sync with the Zod schema', () => {
    const zodKeys = Object.keys(aiAssessmentSchema.shape).sort();
    expect([...AI_JSON_SCHEMA.required].sort()).toEqual(zodKeys);
    expect(Object.keys(AI_JSON_SCHEMA.properties).sort()).toEqual(zodKeys);
  });
  it('rejects malformed AI output', () => {
    expect(aiAssessmentSchema.safeParse({ urgency: 'critical' }).success).toBe(false);
    expect(aiAssessmentSchema.safeParse({}).success).toBe(false);
  });
});
