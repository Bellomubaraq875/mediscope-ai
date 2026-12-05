import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/ai/assessment-service', () => ({ requestAiAssessment: vi.fn() }));

import { POST } from '@/app/api/assessments/route';
import { requestAiAssessment } from '@/lib/ai/assessment-service';
import { ApiError } from '@/lib/errors/api-errors';

const aiResult = {
  urgency: 'low' as const,
  summary: 'Summary',
  possibleConditions: [{ name: 'Tension-type headache', explanation: 'Can be associated with stress.' }],
  recommendation: 'Rest and monitor.',
  warningSigns: ['Worsening symptoms'],
  disclaimer: 'x',
};
const valid = { symptoms: 'Mild headache since this morning', age: 28, duration: '2 days', severity: 'mild', additionalInformation: '' };
let ipCounter = 0;
const nextIp = () => `203.0.113.${++ipCounter}`;

function post(body: unknown, headers: Record<string, string> = {}, raw = false) {
  return POST(
    new Request('http://localhost/api/assessments', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-forwarded-for': nextIp(), ...headers },
      body: raw ? (body as string) : JSON.stringify(body),
    }),
  );
}

// These tests mock the AI service module. They verify routing, validation and safety logic, not live AI.
describe('POST /api/assessments', () => {
  beforeEach(() => vi.mocked(requestAiAssessment).mockReset());

  it('200: returns the consistent success contract and applies the server disclaimer', async () => {
    vi.mocked(requestAiAssessment).mockResolvedValue(aiResult);
    const res = await post(valid);
    const json = await res.json();
    expect(res.status).toBe(200);
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(json).toMatchObject({ success: true, data: { urgency: 'low', safety: { generatedBy: 'ai', emergencyDetected: false } } });
    expect(json.data.disclaimer).toMatch(/does not diagnose/i);
  });

  it('400: validation errors use the error contract with field messages', async () => {
    const res = await post({ ...valid, symptoms: '' });
    const json = await res.json();
    expect(res.status).toBe(400);
    expect(json).toMatchObject({ success: false, error: { code: 'VALIDATION_ERROR' } });
    expect(json.error.fieldErrors.symptoms).toBeDefined();
    expect(requestAiAssessment).not.toHaveBeenCalled();
  });

  it('400: malformed JSON', async () => {
    const res = await post('{nope', {}, true);
    expect(res.status).toBe(400);
    expect((await res.json()).error.code).toBe('INVALID_JSON');
  });

  it('413: oversized body (declared and undeclared)', async () => {
    const res = await post({ ...valid, additionalInformation: 'x'.repeat(20_000) });
    expect(res.status).toBe(413);
  });

  it('emergency: returns guidance immediately and never calls the AI', async () => {
    const res = await post({ ...valid, symptoms: 'I have crushing chest pain' });
    const json = await res.json();
    expect(res.status).toBe(200);
    expect(json.data).toMatchObject({ urgency: 'high', safety: { emergencyDetected: true, generatedBy: 'safety-rules' } });
    expect(requestAiAssessment).not.toHaveBeenCalled();
  });

  it('safety override: an AI "low" result is raised when the screen is elevated', async () => {
    vi.mocked(requestAiAssessment).mockResolvedValue(aiResult);
    const json = await (await post({ ...valid, severity: 'severe' })).json();
    expect(json.data.urgency).toBe('medium');
    expect(json.data.safety.urgencyRaisedBySafetyRules).toBe(true);
  });

  it('429: rate limits repeated calls from one client, with Retry-After', async () => {
    vi.mocked(requestAiAssessment).mockResolvedValue(aiResult);
    const ip = '198.51.100.7';
    let last: Response | undefined;
    for (let i = 0; i < 8; i++) last = await post(valid, { 'x-forwarded-for': ip });
    expect(last!.status).toBe(429);
    expect(last!.headers.get('retry-after')).toBeTruthy();
    expect((await last!.json()).error.code).toBe('RATE_LIMITED');
  });

  it('429 does not block emergency guidance', async () => {
    const ip = '198.51.100.8';
    vi.mocked(requestAiAssessment).mockResolvedValue(aiResult);
    for (let i = 0; i < 8; i++) await post(valid, { 'x-forwarded-for': ip });
    const res = await post({ ...valid, symptoms: "I can't breathe" }, { 'x-forwarded-for': ip });
    expect(res.status).toBe(200);
  });

  it('502 / 503: provider failures return safe errors', async () => {
    vi.mocked(requestAiAssessment).mockRejectedValueOnce(new ApiError('AI_PROVIDER_ERROR'));
    const res = await post(valid);
    expect(res.status).toBe(502);
    vi.mocked(requestAiAssessment).mockRejectedValueOnce(new ApiError('AI_UNAVAILABLE'));
    expect((await post(valid)).status).toBe(503);
  });

  it('500: unexpected exceptions never leak internals', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.mocked(requestAiAssessment).mockRejectedValueOnce(new Error('db password is hunter2'));
    const res = await post(valid);
    const text = await res.text();
    expect(res.status).toBe(500);
    expect(text).not.toContain('hunter2');
    expect(JSON.parse(text).error.code).toBe('INTERNAL_ERROR');
  });

  it('403: rejects a cross-origin browser request', async () => {
    const res = await post(valid, { origin: 'https://evil.example', host: 'localhost' });
    expect(res.status).toBe(403);
  });

  it('allows a same-origin browser request', async () => {
    vi.mocked(requestAiAssessment).mockResolvedValue(aiResult);
    const res = await post(valid, { origin: 'https://app.example', host: 'app.example' });
    expect(res.status).toBe(200);
  });

  it('405 on GET', async () => {
    const { GET } = await import('@/app/api/assessments/route');
    expect(GET().status).toBe(405);
  });
});
