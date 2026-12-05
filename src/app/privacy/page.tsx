import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Privacy notice' };

export default function PrivacyPage() {
  return (
    <article className="mx-auto max-w-3xl px-5 py-14 lg:px-8">
      <h1 className="text-3xl font-semibold tracking-tight text-ink">Privacy notice</h1>
      <p className="mt-3 text-ink-soft">This is a plain-language description of how this MVP handles the information you enter. It is not legal advice and has not had legal review.</p>

      <div className="mt-8 space-y-7 text-sm leading-7 text-ink-soft">
        <section>
          <h2 className="text-lg font-semibold text-ink">What you submit</h2>
          <p>Symptoms, an optional age, how long you have had them, how severe they are, and optional extra information. Please do not enter names, phone numbers, email addresses, home addresses or other identifying details.</p>
        </section>
        <section>
          <h2 className="text-lg font-semibold text-ink">Who processes it</h2>
          <p>Your submission is sent to this app’s server and forwarded to an AI provider’s API (Google Gemini or OpenAI, depending on how the site operator has configured it) to generate the assessment. The provider processes it under its own terms and privacy policy. Providers may log or review requests for a period for safety and abuse monitoring, and some free service tiers may use submitted content to improve their products; we cannot control or guarantee a provider’s retention practices. Nobody else receives it.</p>
        </section>
        <section>
          <h2 className="text-lg font-semibold text-ink">What we keep</h2>
          <p>This app has no database, no accounts and no analytics that receive what you type. Assessments are not saved on the server or in your browser, and are gone when you leave or start a new one. Our server logs record technical error types only, never symptom text. Our hosting provider may keep standard request metadata, such as IP addresses, for security and rate limiting.</p>
        </section>
        <section>
          <h2 className="text-lg font-semibold text-ink">What this is not</h2>
          <p>MediScope AI is not HIPAA-compliant, not a regulated medical device, and has no clinical certification. Do not use it for emergencies, and do not rely on it as medical advice.</p>
        </section>
      </div>
    </article>
  );
}
