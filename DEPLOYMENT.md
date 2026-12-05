# Deployment (Vercel)

> Status: **not deployed.** Nothing here has been run against Vercel or a live OpenAI key. Follow the checks below to verify.

## 1. Preflight (local)
```bash
npm ci && npm run typecheck && npm run lint && npm test && npm run build
```

## 2. GitHub
Create a repository, then from the project folder run the Git commands yourself (this project does not run Git for you):
```bash
git init && git add . && git commit -m "chore: initialize MediScope AI"
git remote add origin <your-repo-url> && git push -u origin main
```
`.env*` (except `.env.example`) is git-ignored. Confirm no key is committed.

## 3. Vercel
1. Import the repo (Framework: Next.js, auto-detected; no custom build settings needed).
2. Project → Settings → Environment Variables (Production, and Preview if wanted):
   - `AI_PROVIDER=gemini`, `GEMINI_API_KEY` (required), `GEMINI_MODEL` (confirm the model is available to your key and supports structured JSON output). For OpenAI use `OPENAI_API_KEY` / `OPENAI_MODEL` instead.
   - `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` (recommended; shared rate limiting)
   - `APP_ORIGIN` only if another domain's frontend calls the API.
3. Deploy. The API route runs on the Node.js runtime with `maxDuration = 30` (check your plan's limit). No filesystem or durable in-memory state is used.

## 4. Post-deployment checks
1. `/`, `/assessment`, `/privacy` load; test at ~375 px, tablet and desktop widths.
2. Submit a benign symptom: confirm a real AI result renders (this is the only check that proves the live integration).
3. Submit "crushing chest pain": emergency banner appears, `generatedBy` is `safety-rules`.
4. Submit invalid input (empty symptoms): inline errors. `curl` with a 20 KB body returns 413.
5. Temporarily remove `OPENAI_API_KEY` in a preview deployment: expect a friendly 503 message, never a fake result.
6. Hit the endpoint 7+ times in a minute: expect 429 (reliable only with Upstash configured).
7. Response headers include CSP/HSTS etc. (browser dev tools or `curl -I`). Search page source/network tab for the key: it must not appear.
8. Check Vercel function logs contain no symptom text.
