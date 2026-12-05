import { assessmentApiSuccessSchema, type AssessmentResult } from '@/lib/validation/response-schema';
import type { AssessmentRequest } from '@/lib/validation/assessment-schema';
import type { ApiErrorBody } from '@/lib/errors/api-errors';

export class AssessmentClientError extends Error {
  constructor(message: string, readonly code: string, readonly retryable: boolean) {
    super(message);
    this.name = 'AssessmentClientError';
  }
}

/** Browser-side call to POST /api/assessments. Validates the response shape before the UI trusts it. */
export async function submitAssessment(request: AssessmentRequest, signal?: AbortSignal): Promise<AssessmentResult> {
  let response: Response;
  try {
    response = await fetch('/api/assessments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
      cache: 'no-store',
      signal,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error;
    throw new AssessmentClientError('We could not reach the server. Check your connection and try again.', 'NETWORK_ERROR', true);
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new AssessmentClientError('We received an unexpected response. Please try again.', 'BAD_RESPONSE', true);
  }

  if (!response.ok) {
    const body = payload as Partial<ApiErrorBody>;
    const code = body.error?.code ?? 'UNKNOWN';
    const message = body.error?.message ?? 'Something went wrong. Please try again.';
    throw new AssessmentClientError(message, code, code !== 'VALIDATION_ERROR' && code !== 'PAYLOAD_TOO_LARGE');
  }

  const parsed = assessmentApiSuccessSchema.safeParse(payload);
  if (!parsed.success) throw new AssessmentClientError('We received an unexpected response. Please try again.', 'BAD_RESPONSE', true);
  return parsed.data.data;
}
