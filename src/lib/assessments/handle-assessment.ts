import { ApiError, toApiError } from '@/lib/errors/api-errors';
import { requestAiAssessment } from '@/lib/ai/assessment-service';
import { assessmentRequestSchema } from '@/lib/validation/assessment-schema';
import type { AssessmentApiSuccess } from '@/lib/validation/response-schema';
import { getRateLimiter } from '@/lib/security/rate-limit';
import { assertAllowedOrigin, getClientKey, readLimitedJson } from '@/lib/security/request-guards';
import { applySafetyOverrides, buildEmergencyAssessment, screenForEmergency } from '@/lib/security/safety-screening';

const NO_STORE = { 'Cache-Control': 'no-store' } as const;

function errorResponse(error: unknown): Response {
  const apiError = toApiError(error);
  if (apiError.code === 'INTERNAL_ERROR') console.error('[assessment] unexpected error', { name: apiError.cause instanceof Error ? apiError.cause.name : 'unknown' });
  const headers: Record<string, string> = { ...NO_STORE };
  if (apiError.retryAfterSeconds) headers['Retry-After'] = String(apiError.retryAfterSeconds);
  return Response.json(apiError.toBody(), { status: apiError.status, headers });
}

/**
 * Orchestrates one assessment request. Order matters:
 *  1. origin + body-size + JSON + Zod validation
 *  2. deterministic safety screen. An emergency match returns guidance immediately, before the rate limiter
 *     and with no AI call: people in an emergency must never be blocked by a throttle or kept waiting on a model.
 *  3. rate limit (protects the paid AI call)
 *  4. AI call, schema validation, deterministic safety overrides
 */
export async function handleAssessmentRequest(request: Request): Promise<Response> {
  try {
    assertAllowedOrigin(request);
    const body = await readLimitedJson(request);

    const parsed = assessmentRequestSchema.safeParse(body);
    if (!parsed.success) {
      const fieldErrors: Record<string, string[]> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? 'form');
        (fieldErrors[key] ??= []).push(issue.message);
      }
      throw new ApiError('VALIDATION_ERROR', { fieldErrors });
    }
    const input = parsed.data;

    const screening = screenForEmergency(input);
    if (screening.level === 'emergency') {
      const payload: AssessmentApiSuccess = { success: true, data: buildEmergencyAssessment(screening) };
      return Response.json(payload, { status: 200, headers: NO_STORE });
    }

    const limit = await getRateLimiter().check(getClientKey(request));
    if (limit.limited) throw new ApiError('RATE_LIMITED', { retryAfterSeconds: limit.retryAfterSeconds });

    const ai = await requestAiAssessment(input);
    const payload: AssessmentApiSuccess = { success: true, data: applySafetyOverrides(ai, screening) };
    return Response.json(payload, { status: 200, headers: NO_STORE });
  } catch (error) {
    return errorResponse(error);
  }
}
