import { z } from 'zod';

export const SEVERITIES = ['mild', 'moderate', 'severe'] as const;
export const SYMPTOMS_MAX = 1500;
export const SYMPTOMS_MIN = 5;
export const ADDITIONAL_INFO_MAX = 1000;
export const DURATION_MAX = 100;

/** Duration choices offered in the UI. "Not sure" is the explicit "unknown" option. */
export const DURATION_OPTIONS = ['Less than a day', '1–2 days', '3–7 days', '1–2 weeks', 'More than 2 weeks', 'Comes and goes', 'Not sure'] as const;

/** Server-side contract for POST /api/assessments. Strict: unknown keys are rejected. */
export const assessmentRequestSchema = z
  .object({
    symptoms: z.string().trim().min(SYMPTOMS_MIN, 'Please describe your symptoms in a little more detail.').max(SYMPTOMS_MAX, `Please keep this under ${SYMPTOMS_MAX} characters.`),
    age: z.number().int('Age must be a whole number.').min(0, 'Age cannot be negative.').max(120, 'Please enter an age of 120 or under.').optional(),
    duration: z.string().trim().min(1, 'Please say how long this has lasted, or choose "Not sure".').max(DURATION_MAX),
    severity: z.enum(SEVERITIES, { error: 'Please choose mild, moderate or severe.' }),
    additionalInformation: z.string().trim().max(ADDITIONAL_INFO_MAX, `Please keep this under ${ADDITIONAL_INFO_MAX} characters.`).optional().default(''),
  })
  .strict();

export type AssessmentRequest = z.infer<typeof assessmentRequestSchema>;

/** Browser form values: everything is a string until it is converted to an API request. */
export const assessmentFormSchema = z.object({
  symptoms: assessmentRequestSchema.shape.symptoms,
  age: z
    .string()
    .trim()
    .refine((v) => v === '' || /^\d{1,3}$/.test(v), 'Enter your age as a whole number.')
    .refine((v) => v === '' || Number(v) <= 120, 'Please enter an age of 120 or under.'),
  duration: z.enum(DURATION_OPTIONS, { error: 'Please choose how long this has lasted.' }),
  severity: z.enum(SEVERITIES, { error: 'Please choose a severity.' }),
  additionalInformation: z.string().trim().max(ADDITIONAL_INFO_MAX, `Please keep this under ${ADDITIONAL_INFO_MAX} characters.`),
});

export type AssessmentFormValues = z.input<typeof assessmentFormSchema>;

export function toAssessmentRequest(values: AssessmentFormValues): AssessmentRequest {
  const age = (values.age ?? '').trim();
  return {
    symptoms: values.symptoms.trim(),
    ...(age ? { age: Number(age) } : {}),
    duration: values.duration,
    severity: values.severity,
    additionalInformation: (values.additionalInformation ?? '').trim(),
  };
}
