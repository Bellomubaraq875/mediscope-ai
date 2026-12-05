import { ApiError } from '@/lib/errors/api-errors';

/** Hard cap on the request body. Max legitimate payload is ~2.6 KB of text; 8 KB leaves room for JSON overhead and Unicode. */
export const MAX_BODY_BYTES = 8 * 1024;

/**
 * Same-origin check for browser requests. Browsers always send Origin on cross-site POSTs, so a mismatch
 * means another website is trying to use this endpoint on a visitor's behalf. Non-browser clients (curl,
 * server-to-server) send no Origin and are allowed; they are still rate limited and validated.
 * APP_ORIGIN may list extra allowed origins (comma-separated), e.g. a separate frontend domain.
 */
export function assertAllowedOrigin(request: Request, env: Record<string, string | undefined> = process.env): void {
  const origin = request.headers.get('origin');
  if (!origin) return;
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host');
  const allowed = new Set<string>();
  for (const value of (env.APP_ORIGIN ?? '').split(',')) {
    try {
      if (value.trim()) allowed.add(new URL(value.trim()).origin);
    } catch {
      /* ignore malformed entries */
    }
  }
  try {
    const originUrl = new URL(origin);
    if (allowed.has(originUrl.origin) || (host && originUrl.host === host)) return;
  } catch {
    /* fall through to rejection */
  }
  throw new ApiError('FORBIDDEN_ORIGIN');
}

/** Identify the caller for rate limiting. On Vercel, x-forwarded-for is set by the platform. */
export function getClientKey(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  return forwarded || request.headers.get('x-real-ip') || 'unknown';
}

/** Read and parse a JSON body while enforcing a byte limit even when Content-Length is absent or wrong. */
export async function readLimitedJson(request: Request, maxBytes: number = MAX_BODY_BYTES): Promise<unknown> {
  const declared = Number(request.headers.get('content-length'));
  if (Number.isFinite(declared) && declared > maxBytes) throw new ApiError('PAYLOAD_TOO_LARGE');

  const reader = request.body?.getReader();
  if (!reader) throw new ApiError('INVALID_JSON');
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel().catch(() => undefined);
      throw new ApiError('PAYLOAD_TOO_LARGE');
    }
    chunks.push(value);
  }
  const text = new TextDecoder().decode(Buffer.concat(chunks));
  try {
    return JSON.parse(text);
  } catch {
    throw new ApiError('INVALID_JSON');
  }
}
