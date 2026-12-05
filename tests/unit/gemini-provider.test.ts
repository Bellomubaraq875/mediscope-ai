import { describe, expect, it, vi } from 'vitest';
import { createGeminiProvider, getGeminiModel } from '@/lib/ai/gemini';
import { selectProvider, ProviderHttpError } from '@/lib/ai/provider';
import { requestAiAssessment } from '@/lib/ai/assessment-service';

// Fake fetch: verifies our request shape and failure handling, NOT that Google's live API accepts it.
const good = { urgency: 'medium', summary: 's', possibleConditions: [], recommendation: 'r', warningSigns: ['w'], disclaimer: 'd' };
const geminiBody = (text: string, finishReason = 'STOP') => ({ candidates: [{ finishReason, content: { parts: [{ text }] } }] });
const reply = (body: unknown, status = 200) => vi.fn().mockResolvedValue(new Response(JSON.stringify(body), { status }));
const input = { symptoms: 'Headache and fever', duration: '2 days', severity: 'moderate' as const, additionalInformation: '' };
const env = { GEMINI_API_KEY: 'test-key', GEMINI_MODEL: 'models/gemini-test' };

describe('Gemini provider', () => {
  it('sends the key in a header (not the URL) and requests structured JSON', async () => {
    const fetchImpl = reply(geminiBody(JSON.stringify(good)));
    const text = await createGeminiProvider(env, fetchImpl as unknown as typeof fetch).generate({ instructions: 'sys', input: '{}' });
    expect(JSON.parse(text).urgency).toBe('medium');
    const [url, init] = fetchImpl.mock.calls[0];
    expect(url).toBe('https://generativelanguage.googleapis.com/v1beta/models/gemini-test:generateContent');
    expect(String(url)).not.toContain('test-key');
    expect(init.headers['x-goog-api-key']).toBe('test-key');
    const body = JSON.parse(init.body);
    expect(body.generationConfig).toMatchObject({ responseMimeType: 'application/json' });
    expect(body.generationConfig.responseJsonSchema.required).toContain('urgency');
    expect(body.systemInstruction.parts[0].text).toBe('sys');
  });

  it('works end to end through the service', async () => {
    const provider = createGeminiProvider(env, reply(geminiBody(JSON.stringify(good))) as unknown as typeof fetch);
    expect((await requestAiAssessment(input, { provider })).urgency).toBe('medium');
  });

  it('maps HTTP failures to AI_PROVIDER_ERROR and never logs symptom text', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const provider = createGeminiProvider(env, reply({ error: { message: 'model not found' } }, 404) as unknown as typeof fetch);
    await expect(requestAiAssessment(input, { provider })).rejects.toMatchObject({ code: 'AI_PROVIDER_ERROR', status: 502 });
    expect(JSON.stringify(spy.mock.calls)).toContain('404');
    expect(JSON.stringify(spy.mock.calls)).not.toContain('Headache');
  });

  it('maps blocked, truncated and malformed output to AI_INVALID_RESPONSE', async () => {
    for (const body of [{ promptFeedback: { blockReason: 'SAFETY' } }, geminiBody('{}', 'MAX_TOKENS'), geminiBody('not json'), { candidates: [] }]) {
      const provider = createGeminiProvider(env, reply(body) as unknown as typeof fetch);
      await expect(requestAiAssessment(input, { provider })).rejects.toMatchObject({ code: 'AI_INVALID_RESPONSE' });
    }
  });

  it('exposes ProviderHttpError status', () => {
    expect(new ProviderHttpError(429).status).toBe(429);
  });
});

describe('provider selection', () => {
  it('uses Gemini when only a Gemini key is set, and honours AI_PROVIDER', () => {
    expect(() => selectProvider({ GEMINI_API_KEY: 'k' })).not.toThrow();
    expect(() => selectProvider({ AI_PROVIDER: 'openai', OPENAI_API_KEY: 'k' })).not.toThrow();
  });
  it('reports AI_UNAVAILABLE when nothing is configured or the forced provider has no key', () => {
    expect(() => selectProvider({})).toThrowError(expect.objectContaining({ code: 'AI_UNAVAILABLE' }));
    expect(() => selectProvider({ AI_PROVIDER: 'gemini', OPENAI_API_KEY: 'k' })).toThrowError(expect.objectContaining({ code: 'AI_UNAVAILABLE' }));
  });
  it('defaults the Gemini model and strips a models/ prefix', () => {
    expect(getGeminiModel({})).toMatch(/^gemini-/);
    expect(getGeminiModel({ GEMINI_MODEL: 'models/x' })).toBe('x');
  });
});
