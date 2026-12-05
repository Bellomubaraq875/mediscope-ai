import { ApiError } from '@/lib/errors/api-errors';
import { createGeminiProvider } from './gemini';
import { createOpenAIClient, createOpenAIProvider, getModel } from './openai';

/** A provider turns (instructions, JSON-as-text input) into the model's raw JSON text. Validation happens in the service. */
export interface TextProvider {
  generate(request: { instructions: string; input: string }): Promise<string>;
}

/** Carries the HTTP status of a failed provider call so the service can log it (never the request content). */
export class ProviderHttpError extends Error {
  constructor(readonly status: number, readonly detail?: string) {
    super(`provider responded ${status}`);
    this.name = 'ProviderHttpError';
  }
}

/**
 * Picks the provider from the environment:
 *  AI_PROVIDER=gemini|openai forces one. Otherwise Gemini is used when GEMINI_API_KEY is set, then OpenAI when OPENAI_API_KEY is set.
 */
export function selectProvider(env: Record<string, string | undefined> = process.env): TextProvider {
  const forced = env.AI_PROVIDER?.trim().toLowerCase();
  const useGemini = forced === 'gemini' || (!forced && !!env.GEMINI_API_KEY?.trim());
  if (useGemini) return createGeminiProvider(env);
  if (forced === 'openai' || env.OPENAI_API_KEY?.trim()) return createOpenAIProvider(createOpenAIClient(env), getModel(env));
  throw new ApiError('AI_UNAVAILABLE');
}
