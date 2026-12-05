import { z } from 'zod';

export const URGENCY_LEVELS = ['low', 'medium', 'high'] as const;
export type Urgency = (typeof URGENCY_LEVELS)[number];

/**
 * What the model must return. Limits are deliberately generous: they stop runaway output
 * but should not turn a verbose-yet-valid answer into a user-facing failure.
 * Keep in sync with AI_JSON_SCHEMA below (a unit test enforces this).
 */
export const aiAssessmentSchema = z.object({
  urgency: z.enum(URGENCY_LEVELS),
  summary: z.string().trim().min(1).max(1200),
  possibleConditions: z
    .array(z.object({ name: z.string().trim().min(1).max(150), explanation: z.string().trim().min(1).max(600) }))
    .max(5),
  recommendation: z.string().trim().min(1).max(1200),
  warningSigns: z.array(z.string().trim().min(1).max(300)).min(1).max(10),
  disclaimer: z.string().trim().min(1).max(500),
});

export type AiAssessment = z.infer<typeof aiAssessmentSchema>;
export type PossibleCondition = AiAssessment['possibleConditions'][number];

/** JSON Schema sent to OpenAI Structured Outputs (strict mode: every key required, no extras). */
export const AI_JSON_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['urgency', 'summary', 'possibleConditions', 'recommendation', 'warningSigns', 'disclaimer'],
  properties: {
    urgency: { type: 'string', enum: [...URGENCY_LEVELS] },
    summary: { type: 'string' },
    possibleConditions: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['name', 'explanation'],
        properties: { name: { type: 'string' }, explanation: { type: 'string' } },
      },
    },
    recommendation: { type: 'string' },
    warningSigns: { type: 'array', items: { type: 'string' } },
    disclaimer: { type: 'string' },
  },
} as const;

/** Safety metadata computed by deterministic server rules, never by the model. */
export const safetyMetaSchema = z.object({
  emergencyDetected: z.boolean(),
  urgencyRaisedBySafetyRules: z.boolean(),
  guidance: z.string().nullable(),
  categories: z.array(z.string()),
  generatedBy: z.enum(['ai', 'safety-rules']),
});
export type SafetyMeta = z.infer<typeof safetyMetaSchema>;

/** Final payload returned to the client (and re-validated by the client before rendering). */
export const assessmentResultSchema = aiAssessmentSchema.extend({ safety: safetyMetaSchema });
export type AssessmentResult = z.infer<typeof assessmentResultSchema>;

export const assessmentApiSuccessSchema = z.object({ success: z.literal(true), data: assessmentResultSchema });
export type AssessmentApiSuccess = z.infer<typeof assessmentApiSuccessSchema>;
