import { describe, expect, it, vi } from 'vitest';
import { requestAiAssessment } from '@/lib/ai/assessment-service';
import { createOpenAIClient } from '@/lib/ai/openai';
import { ApiError } from '@/lib/errors/api-errors';
import type { ResponsesClient } from '@/lib/ai/openai';

// NOTE: these use a fake provider client. They prove our handling of provider behaviour,
// NOT that the live OpenAI integration works.
const input = { symptoms: 'Headache and fever', age: 28, duration: '2 days', severity: 'moderate' as const, additionalInformation: '' };
const goodOutput = {
  urgency: 'medium',
  summary: 'You reported a headache and fever.',
  possibleConditions: [{ name: 'Possible viral illness', explanation: 'Can be associated with viral infections.' }],
  recommendation: 'Consider contacting a healthcare professional.',
  warningSigns: ['Difficulty breathing', 'Confusion'],
  disclaimer: 'Not a diagnosis.',
};
const fakeClient = (create: (...args: unknown[]) => unknown) => ({ responses: { create } }) as unknown as ResponsesClient;

describe('requestAiAssessment', () => {
  it('returns validated output and requests strict structured output with store disabled', async () => {
    const create = vi.fn().mockResolvedValue({ status: 'completed', output_text: JSON.stringify(goodOutput) });
    const result = await requestAiAssessment(input, { client: fakeClient(create), model: 'test-model' });
    expect(result.urgency).toBe('medium');
    const params = create.mock.calls[0][0];
    expect(params).toMatchObject({ model: 'test-model', store: false, text: { format: { type: 'json_schema', strict: true } } });
  });

  it('maps malformed JSON to AI_INVALID_RESPONSE (502)', async () => {
    const create = vi.fn().mockResolvedValue({ status: 'completed', output_text: 'not json' });
    await expect(requestAiAssessment(input, { client: fakeClient(create) })).rejects.toMatchObject({ code: 'AI_INVALID_RESPONSE', status: 502 });
  });

  it('maps schema-invalid output to AI_INVALID_RESPONSE', async () => {
    const create = vi.fn().mockResolvedValue({ status: 'completed', output_text: JSON.stringify({ ...goodOutput, urgency: 'catastrophic' }) });
    await expect(requestAiAssessment(input, { client: fakeClient(create) })).rejects.toMatchObject({ code: 'AI_INVALID_RESPONSE' });
  });

  it('maps empty and incomplete responses to AI_INVALID_RESPONSE', async () => {
    await expect(requestAiAssessment(input, { client: fakeClient(vi.fn().mockResolvedValue({ status: 'completed', output_text: '' })) })).rejects.toMatchObject({ code: 'AI_INVALID_RESPONSE' });
    await expect(requestAiAssessment(input, { client: fakeClient(vi.fn().mockResolvedValue({ status: 'incomplete', output_text: '{}' })) })).rejects.toMatchObject({ code: 'AI_INVALID_RESPONSE' });
  });

  it('maps provider failures to AI_PROVIDER_ERROR (502) without leaking details or symptom text', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const create = vi.fn().mockRejectedValue(Object.assign(new Error('secret upstream detail'), { status: 500 }));
    const error = await requestAiAssessment(input, { client: fakeClient(create) }).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(JSON.stringify((error as ApiError).toBody())).not.toContain('secret');
    expect(JSON.stringify(spy.mock.calls)).not.toContain('Headache');
  });

  it('reports a missing API key as AI_UNAVAILABLE (503)', () => {
    expect(() => createOpenAIClient({})).toThrowError(expect.objectContaining({ code: 'AI_UNAVAILABLE', status: 503 }));
  });
});
