# MediScope AI

**Understand your symptoms. Know your next step.**

An AI-assisted health-information web app. A user describes their symptoms and receives an informational overview: an urgency level, possible explanations, recommended next steps and warning signs. Deterministic safety rules run independently of the AI.

> **Not a medical device.** MediScope AI does not diagnose, is not clinically validated, is not HIPAA-compliant and does not provide emergency services. See [Healthcare disclaimers](#healthcare-disclaimers) and [SECURITY.md](SECURITY.md).

## Features
- Landing page (hero, intro, how it works, features, safety & privacy, FAQ) and a separate `/assessment` flow, plus a `/privacy` notice.
- Assessment form: React Hook Form + Zod, character limits, accessible labels, keyboard support, duplicate-submit protection, loading/error/retry states.
- `POST /api/assessments`: origin check, body-size limit, Zod validation, safety screen, rate limit, OpenAI Responses API (Structured Outputs), output validation, deterministic safety overrides, consistent JSON contract.
- **Independent emergency screening**, in the server and the browser. Matches return emergency guidance immediately, with no AI call and no rate limit in the way.
- No database, accounts, analytics, or browser storage of assessments.

## Stack
Next.js 15 (App Router) · React 19 · TypeScript (strict) · Tailwind CSS 4 · React Hook Form · Zod 4 · Lucide · Google Gemini REST API (plain `fetch`) or OpenAI SDK (Responses API) · Vitest + React Testing Library · Playwright.

## Architecture
```
Browser ── SymptomForm (RHF + Zod) ── AssessmentFlow ──┐  (browser-side safety screen → instant emergency banner)
                                                       ▼
POST /api/assessments  (route.ts is a thin wrapper)
  └─ lib/assessments/handle-assessment.ts
       1. security/request-guards   origin check · 8 KB body cap · JSON parse
       2. validation/assessment-schema   Zod (strict; unknown keys rejected)
       3. security/safety-screening      EMERGENCY → return guidance now (no AI, no rate limit)
       4. security/rate-limit            in-memory, or Upstash if configured
       5. ai/assessment-service          OpenAI Responses API, strict json_schema, 20 s timeout, no retries
       6. validation/response-schema     Zod re-validation of model output
       7. safety-screening.applySafetyOverrides   urgency floor, server-owned disclaimer
       8. errors/api-errors              every failure → { success:false, error:{code,message} }
```
Design decisions: the AI can only **raise** or confirm urgency, never lower what the rules require; the disclaimer is server text; the browser re-validates responses before rendering; the API key never reaches the client.

## Folder structure
```
src/
  app/                  page.tsx (landing) · assessment/ · privacy/ · api/assessments/route.ts · globals.css (design tokens)
  components/
    layout/ landing/ assessment/ ui/
  lib/
    ai/ (openai.ts, prompts.ts, assessment-service.ts)
    assessments/handle-assessment.ts
    validation/ (assessment-schema.ts, response-schema.ts)
    security/ (rate-limit.ts, safety-screening.ts, request-guards.ts)
    errors/api-errors.ts · client/assessment-client.ts
  types/assessment.ts
tests/  unit/ · components/ · e2e/
```

## Prerequisites
Node.js 20.9+ (22 LTS recommended), npm, and an OpenAI API key for live assessments.

## Install & run
```bash
npm install
cp .env.example .env.local     # then add OPENAI_API_KEY (and optionally OPENAI_MODEL)
npm run dev                    # http://localhost:3000
```
### Gemini setup
1. Create a key in Google AI Studio and put `GEMINI_API_KEY=...` and `AI_PROVIDER=gemini` in `.env.local`.
2. List usable models (PowerShell): `Invoke-RestMethod "https://generativelanguage.googleapis.com/v1beta/models" -Headers @{"x-goog-api-key"=$k} | % models | % name`, then set `GEMINI_MODEL`.
3. **Data handling:** on Google's free (unpaid) tier, prompts may be used to improve Google products and reviewed by humans, and Google's terms say not to submit personal or sensitive information there. Enable Cloud Billing (paid tier) before real use, and re-read the current Gemini API terms: they also restrict use in clinical practice and for providing medical advice, and require the paid tier for users in the EEA/UK.

Without a key the app still runs: emergency guidance and validation work, and assessments return `503 AI_UNAVAILABLE`. No fake AI output is ever produced.

## Environment variables
| Variable | Required | Purpose |
|---|---|---|
| `AI_PROVIDER` | no | `gemini` or `openai`. If unset: Gemini when `GEMINI_API_KEY` is set, else OpenAI. |
| `GEMINI_API_KEY` | yes (Gemini) | Server-only. Never use a `NEXT_PUBLIC_` prefix. |
| `GEMINI_MODEL` | no | Defaults to `gemini-3.6-flash`. Must support structured JSON output; list the models your key can use (see below). |
| `OPENAI_API_KEY` / `OPENAI_MODEL` | alternative | OpenAI path (default model `gpt-4.1-mini`). |
| `APP_ORIGIN` | no | Extra allowed browser origins (comma-separated). |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | no | Enables a shared rate limiter. |

## Scripts
`npm run dev` · `build` · `start` · `lint` · `typecheck` · `test` (Vitest) · `test:e2e` (Playwright; first run `npx playwright install chromium`).

## API
See [API_DOCUMENTATION.md](API_DOCUMENTATION.md). Quick example:
```bash
curl -X POST http://localhost:3000/api/assessments -H 'content-type: application/json' \
  -d '{"symptoms":"Headache and fever","age":28,"duration":"2 days","severity":"moderate"}'
```

## Testing
- `npm test`: unit tests (validation, safety rules, overrides, AI-service failure modes, rate limiter, route handler) and component tests (form, flow, results, emergency visibility).
- `npm run test:e2e`: Playwright (desktop + mobile viewport). The success path **intercepts** the AI call; emergency and validation paths hit the real route.
- **Mocked tests do not prove the live OpenAI integration.** Verify that manually with a real key (see DEPLOYMENT.md).

## Deployment
See [DEPLOYMENT.md](DEPLOYMENT.md).

## Security & privacy
See [SECURITY.md](SECURITY.md) and `/privacy`. Summary: server-side key, strict validation, body cap, same-origin check, rate limiting, CSP and security headers, no symptom logging, no storage, `store: false` on provider requests. Symptom text **is** sent to OpenAI to generate the result.

## Healthcare disclaimers
General information only. No diagnosis, no treatment advice, no medication or dosing guidance, no emergency service. A low-urgency result is never proof of safety. The emergency screen is a conservative pattern check, not validated triage, and cannot rule an emergency in or out. Clinician review is required before any real-world use.

## Future improvements
Clinician-reviewed safety rules and multilingual support · shared rate limiter by default · CSP nonces · accessibility audit (axe, screen-reader pass) · observability that excludes health data · red-team tests for prompt injection and unsafe outputs · legal/privacy review.
