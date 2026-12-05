# Security, privacy and safety notes

## Controls implemented
| Area | Control |
|---|---|
| Secrets | `OPENAI_API_KEY` read only on the server; no `NEXT_PUBLIC_` vars; verified absent from the client bundle (`grep` of `.next/static`). |
| Input | Strict Zod schema (unknown keys rejected), length limits, 8 KB streamed body cap (checked even without `Content-Length`). |
| Abuse | Rate limit 6 req / 60 s per client IP; optional shared Upstash limiter (falls back to in-memory on store failure). |
| CSRF / origin | Browser requests with a mismatching `Origin` are rejected (403). `APP_ORIGIN` extends the allow-list. |
| Headers | CSP (`connect-src 'self'`, `frame-ancestors 'none'`), `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy: no-referrer`, `Permissions-Policy`, HSTS. |
| Errors | Single `ApiError` model; stack traces, provider messages and config details never reach clients. |
| Logging | Only error class / HTTP status / schema paths. **Symptom text is never logged.** |
| Storage | No DB, no cookies, no `localStorage`/`sessionStorage`, no analytics. Provider calls use `store: false`. |
| Prompt injection | User text is passed as a JSON data object; system prompt instructs the model to ignore embedded instructions; output must pass a strict schema; deterministic code can only raise urgency. |

## Healthcare-safety design
Emergency screening (`src/lib/security/safety-screening.ts`) is deterministic, runs before any AI call, and runs in the browser for instant feedback. It covers: breathing difficulty, chest pain/pressure, stroke signs, severe allergic reaction, loss of consciousness, severe bleeding, seizure, sudden confusion, stiff neck with fever/rash/headache, suicidal intent/self-harm, overdose/poisoning. An "elevated" tier (e.g. shortness of breath, severe self-reported severity, infant fever) floors urgency at medium.

### Known limitations (read before relying on it)
- It is a conservative **pattern match, not validated triage**, and has **not been reviewed by a clinician**.
- English only; misspellings, slang, indirect phrasing and other languages can be missed. A missed match is never evidence of safety.
- Over-warns by design: negated phrases ("no chest pain") can still trigger guidance.
- Model output is schema-valid, not medically verified. There is no output filter that catches an unsafe sentence inside a valid field.
- Self-harm guidance is generic (local emergency number, findahelpline.com); it is not localized.

## Privacy limitations
- Submitted symptoms are sent to the configured AI provider (Gemini or OpenAI). Retention and abuse-monitoring are governed by that provider's terms and your account/tier settings. OpenAI calls set `store: false`, which is a request, not a guarantee. **Gemini's free tier may use submitted content to improve Google products and allow human review**; use a paid tier for anything beyond a demo, and check the current terms (they also restrict clinical and medical-advice use).
- Hosting-platform logs may include IP addresses and request metadata.
- Not HIPAA-compliant (no BAA, no audit controls, no access controls), not GDPR-reviewed, not a regulated medical device. Obtain legal and clinical review before real-world use.

## Other limitations
- The default in-memory limiter is per serverless instance and gives weak protection on Vercel; configure Upstash (or a WAF) for real protection. The Upstash path is unit-tested against a fake `fetch` only.
- CSP allows `'unsafe-inline'` scripts (Next.js hydration); nonce-based CSP is a hardening step.
- `x-forwarded-for` is trusted for rate-limit keys; this is correct on Vercel (platform-set) but spoofable elsewhere.
- No CAPTCHA/bot protection.
