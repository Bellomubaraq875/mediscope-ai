# Implementation audit (Phase 1)

Audit of the original `mediscope-ai-mvp.zip`, performed before any change. Evidence: every file read, plus `tsc`, `eslint`, `next build`, and a probe of the original safety screen.

## Existing functionality (kept or evolved)
- Next.js 15 / React 19 / Tailwind 4 / Zod skeleton; `POST /api/assessments` route.
- Real OpenAI Responses API call with strict JSON schema and `store: false`; Zod validation of the output.
- Origin allow-list, in-memory rate limit, generic provider errors, `.env.example`, `poweredByHeader: false`.

## Missing
- Landing page (the home page was the form), separate assessment flow, privacy notice, FAQ, footer content.
- Modular backend (logic lived in `route.ts`, `lib/assessment.ts`, `lib/validation.ts`, `lib/safety.ts`).
- Spec response contract (`success` envelope, `recommendation`, error `code`s), 413 handling, body-size limit.
- Tests of any kind; docs beyond a short README; SECURITY / API / DEPLOYMENT docs; security headers.
- React Hook Form usage (installed, unused), reusable components, design tokens.

## Broken
- **`npm run lint` failed, so `next build` failed** (`<a href="/">` in `layout.tsx`, rule `no-html-link-for-pages`). The project could not be deployed as shipped.
- ESLint scanned `.next/` output (thousands of bogus problems) and warned on anonymous default exports.
- 400 responses leaked raw Zod field-error structures; `age` rejected 0 (infants).

## Security / safety weaknesses
- **The safety screen missed 12 of 15 probe phrases**, including "I can't breathe", "I feel like ending my life", "my face is drooping", "I fainted", "I had a seizure", "bleeding that won't stop", and plain "chest pain". A miss fell through to the AI, which could return `low`.
- No deterministic override: the AI could lower urgency and also wrote the disclaimer.
- Emergency path sat behind the rate limiter (a throttled user in an emergency got a 429 and no guidance), and the browser showed nothing until the server replied.
- Origin check only worked if `APP_ORIGIN` was set; no body-size cap beyond Zod; no security headers or CSP.
- The missing-key error text revealed configuration details to clients.

## Architecture / quality
- No separation between route, orchestration, AI service, safety and rate limiting; one 12 KB client component with hand-rolled state.
- Output schema duplicated by hand (JSON Schema vs Zod) with no drift guard.

## Deployment blockers
- Lint/build failure (above). In-memory rate limiter is per-instance on serverless (now documented, with an optional shared limiter).

## Not verifiable in the audit environment
- Live OpenAI calls, Playwright runs, visual/mobile rendering, an actual Vercel deployment.
