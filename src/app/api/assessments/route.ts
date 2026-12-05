import { handleAssessmentRequest } from '@/lib/assessments/handle-assessment';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 30;

export async function POST(request: Request): Promise<Response> {
  return handleAssessmentRequest(request);
}

/** Only POST is supported. */
export function GET(): Response {
  return Response.json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Use POST /api/assessments.' } }, { status: 405, headers: { Allow: 'POST' } });
}
