import OpenAI from 'openai';
import { ApiError } from '@/lib/errors/api-errors';
import { AI_JSON_SCHEMA } from '@/lib/validation/response-schema';
import type { TextProvider } from './provider';

/** Request timeout. Must stay well under the route's maxDuration (30s). */
export const OPENAI_TIMEOUT_MS = 20_000;
export const DEFAULT_MODEL = 'gpt-4.1-mini';

export type ResponsesClient = Pick<OpenAI, 'responses'>;

export function getModel(env: Record<string, string | undefined> = process.env): string {
  return env.OPENAI_MODEL?.trim() || DEFAULT_MODEL;
}

/**
 * Server-only client factory. The key is read from OPENAI_API_KEY on the server and is never exposed to the browser.
 * maxRetries is 0 on purpose: the SDK's automatic retries would multiply cost and latency; the user can retry explicitly.
 */
export function createOpenAIClient(env: Record<string, string | undefined> = process.env): ResponsesClient {
  const apiKey = env.OPENAI_API_KEY?.trim();
  if (!apiKey) throw new ApiError('AI_UNAVAILABLE');
  return new OpenAI({ apiKey, timeout: OPENAI_TIMEOUT_MS, maxRetries: 0 });
}

/** Adapts the OpenAI Responses API (Structured Outputs, store disabled) to the provider interface. */
export function createOpenAIProvider(client: ResponsesClient, model: string): TextProvider {
  return {
    async generate({ instructions, input }) {
      const response = await client.responses.create({
        model,
        store: false, // ask the provider not to retain this request
        instructions,
        input,
        max_output_tokens: 1500,
        text: { format: { type: 'json_schema', name: 'symptom_assessment', strict: true, schema: AI_JSON_SCHEMA as unknown as Record<string, unknown> } },
      });
      if (response.status && response.status !== 'completed') throw new ApiError('AI_INVALID_RESPONSE');
      return response.output_text;
    },
  };
}
