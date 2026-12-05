import Link from 'next/link';
import { ClipboardList, Gauge, HeartPulse, Lock, Siren, Sparkles, Stethoscope, ListChecks, ShieldAlert } from 'lucide-react';
import { Section } from './section';
import { FeatureCard } from './feature-card';
import { buttonStyles } from '@/components/ui/button';

export function ProductIntro() {
  return (
    <section className="border-y border-line bg-surface">
      <div className="mx-auto grid max-w-6xl gap-8 px-5 py-14 lg:grid-cols-2 lg:gap-16 lg:px-8">
        <div>
          <h2 className="text-3xl font-semibold tracking-tight text-ink">A calmer way to prepare for a health conversation</h2>
          <p className="mt-4 text-base leading-7 text-ink-soft">
            Searching symptoms online often leaves people more worried and no clearer. MediScope AI turns what you describe into a short, structured overview: how urgent it may be, what could be behind it, and what to do next.
          </p>
        </div>
        <div className="rounded-card border border-line bg-canvas p-6">
          <h3 className="text-base font-semibold text-ink">What it is, and what it is not</h3>
          <ul className="mt-3 space-y-2 text-sm leading-6 text-ink-soft">
            <li>It is general health information to help you prepare questions and decide how soon to seek care.</li>
            <li>It is not a diagnosis, a clinical tool, or a substitute for a doctor, nurse or pharmacist.</li>
            <li>It has not been clinically validated and makes no claim about diagnostic accuracy.</li>
          </ul>
        </div>
      </div>
    </section>
  );
}

const steps = [
  { icon: ClipboardList, title: 'Describe your symptoms', body: 'Tell us what you feel, for how long, and how severe it is. No name, email or phone number is needed.' },
  { icon: Sparkles, title: 'Receive an overview', body: 'An AI model drafts possible explanations, while built-in safety rules check for warning signs independently.' },
  { icon: Stethoscope, title: 'Choose your next step', body: 'See how urgent it may be, what to do next, and which warning signs mean you should not wait.' },
];

export function HowItWorks() {
  return (
    <Section id="how-it-works" title="How it works" intro="Three steps, usually under three minutes.">
      <ol className="grid gap-5 md:grid-cols-3">
        {steps.map((s, i) => (
          <li key={s.title} className="rounded-card border border-line bg-surface p-6 shadow-card">
            <div className="flex items-center gap-3">
              <span aria-hidden className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-600 text-sm font-semibold text-white">{i + 1}</span>
              <s.icon aria-hidden className="text-accent-600" size={22} />
            </div>
            <h3 className="mt-4 text-base font-semibold text-ink">{s.title}</h3>
            <p className="mt-2 text-sm leading-6 text-ink-soft">{s.body}</p>
          </li>
        ))}
      </ol>
      <div className="mt-8"><Link href="/assessment" className={buttonStyles({ size: 'lg' })}>Check Your Symptoms</Link></div>
    </Section>
  );
}

export function Features() {
  return (
    <Section id="features" tone="surface" title="Built to inform, not to alarm or reassure falsely">
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        <FeatureCard icon={Gauge} title="Clear urgency level" description="Every result is labelled low, medium or high, with plain-language meaning for each." />
        <FeatureCard icon={HeartPulse} title="Possible explanations" description="Up to a handful of general explanations with the reasoning in simple words. Never a diagnosis." />
        <FeatureCard icon={ListChecks} title="Practical next steps" description="Guidance on who to speak to and how soon, so you can act with confidence." />
        <FeatureCard icon={ShieldAlert} title="Warning signs" description="A short list of symptoms that mean you should seek care urgently." />
        <FeatureCard icon={Siren} title="Independent emergency checks" description="Rule-based safety checks run before and alongside the AI, and can only ever raise urgency." />
        <FeatureCard icon={Lock} title="Minimal data" description="No accounts, no names, no stored assessments, and no analytics on what you type." />
      </div>
    </Section>
  );
}

export function SafetyPrivacy() {
  return (
    <Section id="safety" title="Safety and privacy" intro="Health information is sensitive. Here is exactly how this app treats it.">
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="rounded-card border border-high-line bg-high-bg p-6">
          <h3 className="flex items-center gap-2 text-base font-semibold text-high-fg"><Siren aria-hidden size={20} /> In an emergency</h3>
          <p className="mt-2 text-sm leading-6 text-ink">
            If you have chest pain, severe difficulty breathing, signs of a stroke, a severe allergic reaction, uncontrolled bleeding, a seizure, loss of consciousness, or thoughts of harming yourself, contact your local emergency number or go to the nearest emergency department now. Do not wait for an online assessment.
          </p>
          <p className="mt-3 text-sm leading-6 text-ink-soft">Our safety rules are a conservative screen. They cannot detect every emergency, and a result without a warning is never proof that you are safe.</p>
        </div>
        <div className="rounded-card border border-line bg-surface p-6 shadow-card">
          <h3 className="flex items-center gap-2 text-base font-semibold text-ink"><Lock aria-hidden size={20} className="text-accent-600" /> Your information</h3>
          <ul className="mt-3 space-y-2 text-sm leading-6 text-ink-soft">
            <li>What you submit is sent to our server and then to our AI provider (Google Gemini or OpenAI, depending on how this site is configured) to generate your assessment. It is not sent anywhere else.</li>
            <li>We do not ask for your name, email, phone number or location, and we ask you not to include them.</li>
            <li>This app has no database and does not store your assessments, and your browser does not keep them either.</li>
            <li>MediScope AI is not HIPAA-compliant, not a medical device, and not clinically certified. <Link href="/privacy" className="font-medium text-brand-700 underline underline-offset-2">Read the full privacy notice</Link>.</li>
          </ul>
        </div>
      </div>
    </Section>
  );
}

const faqs = [
  { q: 'Does MediScope AI diagnose me?', a: 'No. It offers general information about what could be associated with your symptoms and when to seek care. Only a qualified healthcare professional can diagnose a condition.' },
  { q: 'How accurate is it?', a: 'We make no claim about accuracy. The AI output follows a fixed structure, but that does not make its content medically correct. It has not been clinically validated.' },
  { q: 'What if my result says low urgency?', a: 'A low urgency result does not mean there is no risk. If you are worried, your symptoms get worse, or something feels wrong, seek professional care.' },
  { q: 'Is my information stored?', a: 'We do not store your assessments and do not use analytics on them. Your text is processed by our AI provider to produce the result; see the privacy notice for details and limits.' },
  { q: 'Can it tell me which medicine to take or how much?', a: 'No. It does not recommend prescription medicines or doses. Ask a pharmacist or clinician about treatment.' },
  { q: 'What should I do in an emergency?', a: 'Contact your local emergency number or go to the nearest emergency department immediately. Do not use this app to decide whether to seek emergency help.' },
];

export function Faq() {
  return (
    <Section id="faq" tone="surface" title="Frequently asked questions">
      <div className="max-w-3xl divide-y divide-line rounded-card border border-line bg-surface">
        {faqs.map((f) => (
          <details key={f.q} className="group px-5 py-4">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-base font-medium text-ink [&::-webkit-details-marker]:hidden">
              {f.q}
              <span aria-hidden className="text-xl leading-none text-ink-muted transition-transform group-open:rotate-45">+</span>
            </summary>
            <p className="mt-3 text-sm leading-6 text-ink-soft">{f.a}</p>
          </details>
        ))}
      </div>
    </Section>
  );
}
