import { ApiError } from '@/lib/errors/api-errors';
import { aiAssessmentSchema, type AiAssessment } from '@/lib/validation/response-schema';
import type { AssessmentRequest } from '@/lib/validation/assessment-schema';
import { createOpenAIProvider, getModel, type ResponsesClient } from './openai';
import { selectProvider, type TextProvider } from './provider';
import { SYSTEM_INSTRUCTIONS, buildUserInput } from './prompts';

export interface AssessmentServiceDeps {
  /** Test seam: inject any provider. */
  provider?: TextProvider;
  /** Test seam (kept for compatibility): inject an OpenAI-shaped client. */
  client?: ResponsesClient;
  model?: string;
}

function resolveProvider(deps: AssessmentServiceDeps): TextProvider {
  if (deps.provider) return deps.provider;
  if (deps.client) return createOpenAIProvider(deps.client, deps.model ?? getModel());
  return selectProvider();
}

/**
 * Calls the configured AI provider (Gemini or OpenAI) for structured JSON and validates it with Zod.
 * Throws ApiError only; nothing here fabricates an assessment if the provider fails. Symptom text is never logged.
 */
export async function requestAiAssessment(input: AssessmentRequest, deps: AssessmentServiceDeps = {}): Promise<AiAssessment> {
  const provider = resolveProvider(deps);

  let outputText: string;
  try {
    outputText = await provider.generate({ instructions: SYSTEM_INSTRUCTIONS, input: buildUserInput(input) });
  } catch (error) {
    if (error instanceof ApiError) throw error;
    // Provider/network/timeout failure. Log the class and HTTP status only, never request content.
    const status = (error as { status?: number } | null)?.status;
    const detail = (error as { detail?: string } | null)?.detail;
    console.error('[assessment] provider error', {
      name: error instanceof Error ? error.name : 'unknown',
      status,
      // The provider's own error message (e.g. "model not found") helps setup; shown outside production only.
      ...(process.env.NODE_ENV !== 'production' && detail ? { detail: detail.slice(0, 300) } : {}),
    });
    throw new ApiError('AI_PROVIDER_ERROR', { cause: error });
  }

  if (!outputText) throw new ApiError('AI_INVALID_RESPONSE');
  let parsed: unknown;
  try {
    parsed = JSON.parse(outputText);
  } catch (error) {
    throw new ApiError('AI_INVALID_RESPONSE', { cause: error });
  }
  const validated = aiAssessmentSchema.safeParse(parsed);
  if (!validated.success) {
    console.error('[assessment] model output failed schema validation', { issues: validated.error.issues.map((i) => i.path.join('.')) });
    throw new ApiError('AI_INVALID_RESPONSE');
  }
  return validated.data;
}
