import { ApiError } from '@/lib/errors/api-errors';
import { AI_JSON_SCHEMA } from '@/lib/validation/response-schema';
import { ProviderHttpError, type TextProvider } from './provider';

export const GEMINI_TIMEOUT_MS = 20_000;
export const DEFAULT_GEMINI_MODEL = 'gemini-3.6-flash';
const BASE_URL = 'https://generativelanguage.googleapis.com/v1beta';

interface GeminiResponse {
  candidates?: { finishReason?: string; content?: { parts?: { text?: string; thought?: boolean }[] } }[];
  promptFeedback?: { blockReason?: string };
  error?: { message?: string };
}

export function getGeminiModel(env: Record<string, string | undefined> = process.env): string {
  return (env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL).replace(/^models\//, '');
}

/**
 * Gemini via the REST API with plain fetch (no extra dependency). The key is sent in the x-goog-api-key header,
 * not the URL, so it cannot end up in URL logs. Structured output uses responseMimeType + responseJsonSchema.
 */
export function createGeminiProvider(env: Record<string, string | undefined> = process.env, fetchImpl: typeof fetch = fetch): TextProvider {
  const apiKey = env.GEMINI_API_KEY?.trim();
  if (!apiKey) throw new ApiError('AI_UNAVAILABLE');
  const model = getGeminiModel(env);

  return {
    async generate({ instructions, input }) {
      const response = await fetchImpl(`${BASE_URL}/models/${encodeURIComponent(model)}:generateContent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: instructions }] },
          contents: [{ role: 'user', parts: [{ text: input }] }],
          generationConfig: {
            responseMimeType: 'application/json',
            responseJsonSchema: AI_JSON_SCHEMA,
            temperature: 0.2,
            // Generous: "thinking" models spend part of this budget before writing the answer.
            maxOutputTokens: 4096,
          },
        }),
        signal: AbortSignal.timeout(GEMINI_TIMEOUT_MS),
      });

      const body = (await response.json().catch(() => ({}))) as GeminiResponse;
      if (!response.ok) throw new ProviderHttpError(response.status, body.error?.message);

      if (body.promptFeedback?.blockReason) throw new ApiError('AI_INVALID_RESPONSE');
      const candidate = body.candidates?.[0];
      if (!candidate || (candidate.finishReason && candidate.finishReason !== 'STOP')) throw new ApiError('AI_INVALID_RESPONSE');
      return (candidate.content?.parts ?? []).filter((p) => !p.thought).map((p) => p.text ?? '').join('');
    },
  };
}
