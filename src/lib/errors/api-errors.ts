/**
 * Central error model for the API. Every failure that reaches a client is an ApiError,
 * so the response shape and status codes stay predictable and never leak internals.
 */
export type ApiErrorCode =
  | 'VALIDATION_ERROR'
  | 'INVALID_JSON'
  | 'PAYLOAD_TOO_LARGE'
  | 'FORBIDDEN_ORIGIN'
  | 'RATE_LIMITED'
  | 'AI_UNAVAILABLE'
  | 'AI_PROVIDER_ERROR'
  | 'AI_INVALID_RESPONSE'
  | 'INTERNAL_ERROR';

export interface ApiErrorBody {
  success: false;
  error: { code: ApiErrorCode; message: string; fieldErrors?: Record<string, string[]> };
}

const STATUS_BY_CODE: Record<ApiErrorCode, number> = {
  VALIDATION_ERROR: 400,
  INVALID_JSON: 400,
  PAYLOAD_TOO_LARGE: 413,
  FORBIDDEN_ORIGIN: 403,
  RATE_LIMITED: 429,
  AI_UNAVAILABLE: 503, // key/model not configured: deliberate addition to the 502 "provider failure" case
  AI_PROVIDER_ERROR: 502,
  AI_INVALID_RESPONSE: 502,
  INTERNAL_ERROR: 500,
};

/** Safe, user-facing messages. Internal detail goes to the server log only (never symptom text). */
const MESSAGE_BY_CODE: Record<ApiErrorCode, string> = {
  VALIDATION_ERROR: 'Please review your submitted information.',
  INVALID_JSON: 'The request could not be read. Please try again.',
  PAYLOAD_TOO_LARGE: 'Your submission is too large. Please shorten it and try again.',
  FORBIDDEN_ORIGIN: 'This request is not allowed.',
  RATE_LIMITED: 'Too many requests. Please wait a minute and try again.',
  AI_UNAVAILABLE: 'The assessment service is temporarily unavailable. Please try again later.',
  AI_PROVIDER_ERROR: 'We could not complete the assessment right now. Please try again.',
  AI_INVALID_RESPONSE: 'We could not complete the assessment right now. Please try again.',
  INTERNAL_ERROR: 'Something went wrong on our side. Please try again.',
};

export class ApiError extends Error {
  readonly code: ApiErrorCode;
  readonly status: number;
  readonly fieldErrors?: Record<string, string[]>;
  readonly retryAfterSeconds?: number;

  constructor(code: ApiErrorCode, options: { fieldErrors?: Record<string, string[]>; retryAfterSeconds?: number; cause?: unknown } = {}) {
    super(code, { cause: options.cause });
    this.name = 'ApiError';
    this.code = code;
    this.status = STATUS_BY_CODE[code];
    this.fieldErrors = options.fieldErrors;
    this.retryAfterSeconds = options.retryAfterSeconds;
  }

  toBody(): ApiErrorBody {
    return {
      success: false,
      error: { code: this.code, message: MESSAGE_BY_CODE[this.code], ...(this.fieldErrors ? { fieldErrors: this.fieldErrors } : {}) },
    };
  }
}

export function toApiError(error: unknown): ApiError {
  return error instanceof ApiError ? error : new ApiError('INTERNAL_ERROR', { cause: error });
}
