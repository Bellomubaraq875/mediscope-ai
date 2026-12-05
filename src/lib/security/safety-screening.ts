/**
 * Deterministic safety screening. Runs BEFORE (and independently of) any AI call, and also in the
 * browser so emergency guidance can appear instantly. This module is pure: no I/O, no server-only imports.
 *
 * LIMITATIONS (also documented in SECURITY.md):
 *  - It is a conservative phrase/pattern screen, NOT a validated triage protocol.
 *  - It cannot understand context. It is deliberately biased towards over-warning, so a negated phrase
 *    ("no chest pain") may still trigger guidance. A missed match is NEVER evidence that no emergency exists.
 *  - English only. Misspellings, slang and other languages can be missed.
 *  - The rule set has not been reviewed by a clinician. It should be, before any real-world use.
 */
import type { AiAssessment, AssessmentResult, Urgency } from '@/lib/validation/response-schema';

export type SafetyLevel = 'none' | 'elevated' | 'emergency';

export interface SafetyCategory {
  id: string;
  label: string;
  level: Exclude<SafetyLevel, 'none'>;
}

export interface SafetyScreeningResult {
  level: SafetyLevel;
  categories: SafetyCategory[];
  /** Plain-language emergency guidance when level === 'emergency'; otherwise null. */
  guidance: string | null;
}

export interface ScreeningInput {
  symptoms: string;
  additionalInformation?: string;
  age?: number;
  severity?: 'mild' | 'moderate' | 'severe';
}

export const EMERGENCY_GUIDANCE =
  'Your description includes a symptom that can be a sign of a medical emergency. Do not wait for an online assessment. Contact your local emergency number or go to the nearest emergency department now. If you can, ask someone nearby to stay with you or help you get there.';

export const SELF_HARM_GUIDANCE =
  'If you are thinking about harming yourself or ending your life, please contact your local emergency number now, or reach a crisis line in your country (findahelpline.com lists services worldwide). If you can, stay with another person and tell them how you feel. You do not have to handle this alone.';

export const STANDARD_DISCLAIMER =
  'MediScope AI provides general health information only. It does not diagnose conditions, replace a healthcare professional or provide emergency services. A low urgency result does not mean there is no risk; if you are worried or your symptoms change, seek professional care.';

interface Rule {
  id: string;
  label: string;
  level: SafetyCategory['level'];
  patterns: RegExp[];
}

// All patterns run on text normalised by normalizeForScreening(): lowercase, punctuation → spaces, apostrophes kept.
// Every unbounded gap is bounded ({0,n}) to keep matching linear-time on adversarial input.
const RULES: Rule[] = [
  {
    id: 'breathing',
    label: 'Severe difficulty breathing',
    level: 'emergency',
    patterns: [
      /\b(can'?t|cannot|can not|unable to|couldn'?t|not able to)\s+(?:\w+\s+){0,3}breath/,
      /\b(difficulty|trouble|hard to|struggl\w*|problems?)\s+(?:to\s+|with\s+|in\s+)?breath/,
      /\bgasping\b|\bchoking\b/,
      /\b(severe|extreme|serious)\s+short(ness)?\s+of\s+breath\b/,
      /\b(blue|grey|gray)\s+(lips|face|skin|fingertips)\b|\blips\s+(are\s+)?(turning\s+)?blue\b/,
    ],
  },
  {
    id: 'chest',
    label: 'Chest pain or pressure',
    level: 'emergency',
    patterns: [
      /\bchest\s+(pain|pains|pressure|tightness|discomfort|heaviness)\b/,
      /\b(pain|pressure|tightness|squeezing|crushing|heaviness)\s+(in|on|across|around)\s+(my\s+|the\s+|his\s+|her\s+)?chest\b/,
      /\b(crushing|squeezing)\b.{0,20}\bchest\b/,
      /\bheart attack\b/,
    ],
  },
  {
    id: 'stroke',
    label: 'Possible stroke signs',
    level: 'emergency',
    patterns: [
      /\bface\s+(is\s+)?(droop\w*|sagging|numb)\b|\bdroop\w*\s+(face|mouth|eyelid|smile)\b|\bone\s+side\s+of\s+(my\s+|his\s+|her\s+)?(face|mouth)\b/,
      /\bslurr\w*\b/,
      /\bsudden(ly)?\b.{0,30}\b(weak\w*|numb\w*|paraly\w*)\b/,
      /\b(weak\w*|numb\w*)\b.{0,30}\b(one side|left side|right side|one arm|one leg)\b/,
      /\bsudden(ly)?\b.{0,30}\b(trouble|difficulty)\s+(speaking|talking|seeing|walking|understanding)\b/,
      /\bsudden(ly)?\b.{0,20}\b(blind|vision loss|lost\s+(my\s+)?(vision|sight)|loss of (vision|sight))\b/,
      /\bworst headache of my life\b|\bthunderclap\b|\bstroke\b/,
    ],
  },
  {
    id: 'allergic-reaction',
    label: 'Severe allergic reaction signs',
    level: 'emergency',
    patterns: [
      /\banaphyla\w*/,
      /\b(throat|tongue)\b.{0,25}\b(swell\w*|swollen|closing|tight)\b|\b(swell\w*|swollen|closing|tight)\b.{0,15}\b(throat|tongue)\b/,
      /\b(swollen|swelling)\s+(lips|lip)\b|\blips?\s+(are\s+|is\s+|have\s+|has\s+)?(swelling|swollen)\b/,
      /\bhives\b.{0,60}\b(swell\w*|breath\w*|throat|dizz\w*|faint\w*)\b|\b(swell\w*|breath\w*|throat|dizz\w*|faint\w*)\b.{0,60}\bhives\b/,
    ],
  },
  {
    id: 'consciousness',
    label: 'Loss of consciousness',
    level: 'emergency',
    patterns: [
      /\b(pass\w*\s+out|passed\s+out|fainted|blacked\s+out|black\w*\s+out|collaps\w*|unconscious|unresponsive|knocked\s+out)\b/,
      /\bnot\s+respons\w*\b|\b(won'?t|wont|will\s+not|not)\s+wak\w*(\s+up)?\b|\bnot\s+waking\b/,
      /\b(lost|loss of)\s+consciousness\b/,
    ],
  },
  {
    id: 'bleeding',
    label: 'Severe or uncontrolled bleeding',
    level: 'emergency',
    patterns: [
      /\b(severe|heavy|massive|profuse|uncontrol\w*|excessive)\s+bleed\w*/,
      /\bbleed\w*\s+(heavily|profusely|badly|a\s+lot|uncontrol\w*)\b/,
      /\bbleed\w*\b.{0,30}\b(won'?t|wont|will\s+not|can'?t|cannot|doesn'?t|does\s+not|not)\s+(stop|clot)\b/,
      /\b(vomit\w*|cough\w*|spit\w*|throw\w*\s+up)\s+(up\s+)?(a\s+lot\s+of\s+)?blood\b/,
      /\bblood\s+loss\b/,
    ],
  },
  {
    id: 'seizure',
    label: 'Seizure',
    level: 'emergency',
    patterns: [/\b(seizure|seizures|convulsion|convulsions|convulsing|having a fit)\b/],
  },
  {
    id: 'confusion',
    label: 'Sudden severe confusion',
    level: 'emergency',
    patterns: [
      /\bsudden(ly)?\b.{0,25}\b(confus\w*|disorient\w*)\b|\b(confus\w*|disorient\w*)\b.{0,25}\bsudden\w*/,
      /\b(very|severely|extremely|acutely)\s+(confus\w*|disorient\w*)\b/,
      /\b(don'?t|doesn'?t|do not|does not)\s+know\s+where\s+(i|he|she|they)\s+(am|is|are)\b/,
    ],
  },
  {
    id: 'meningitis-signs',
    label: 'Stiff neck with fever, rash or severe headache',
    level: 'emergency',
    patterns: [
      /\bstiff\s+neck\b.{0,80}\b(fever|high temperature|rash|headache|sensitive to light|light hurts)\b/,
      /\b(fever|high temperature|rash|headache|sensitive to light|light hurts)\b.{0,80}\bstiff\s+neck\b/,
    ],
  },
  {
    id: 'self-harm',
    label: 'Thoughts of suicide or self-harm',
    level: 'emergency',
    patterns: [
      /\bsuicid\w*/,
      /\bkill\w*\s+(my\s*self|him\s*self|her\s*self|them\s*selves)\b/,
      /\b(end|ending|take|taking)\s+(my|his|her|their)\s+(own\s+)?(life|lives)\b/,
      /\bwant\s+to\s+die\b|\bwish\s+i\s+(was|were)\s+dead\b|\bbetter\s+off\s+dead\b|\b(don'?t|do not)\s+want\s+to\s+(live|be\s+alive)\b/,
      /\b(hurt|harm|cut)\w*\s+(my\s*self|him\s*self|her\s*self)\b/,
      /\bself\s?harm\w*\b/,
    ],
  },
  {
    id: 'overdose-poisoning',
    label: 'Possible overdose or poisoning',
    level: 'emergency',
    patterns: [
      /\boverdos\w*\b|\bpoison\w*\b/,
      /\b(took|taken|swallowed)\s+too\s+many\s+(pills|tablets|capsules)\b/,
      /\bswallowed\s+(bleach|batter(y|ies)|chemicals?|detergent)\b/,
    ],
  },
  // ---- Elevated: not an emergency on their own, but the final urgency may never be "low". ----
  {
    id: 'breathlessness',
    label: 'Shortness of breath',
    level: 'elevated',
    patterns: [/\bshort(ness)?\s+of\s+breath\b|\bbreathless\w*|\bwheez\w*\b/],
  },
  {
    id: 'severe-pain',
    label: 'Severe headache or abdominal pain',
    level: 'elevated',
    patterns: [
      /\b(severe|intense|unbearable|worst)\s+(headache|abdominal pain|stomach pain|belly pain|tummy pain)\b/,
      /\b(abdominal|stomach|belly|tummy)\s+pain\b.{0,20}\b(severe|unbearable|intense)\b/,
    ],
  },
  {
    id: 'blood-in-output',
    label: 'Blood in stool, urine or vomit',
    level: 'elevated',
    patterns: [
      /\bblood\s+in\s+(my\s+|the\s+|his\s+|her\s+)?(stool|poo|poop|urine|pee|vomit)\b/,
      /\b(black|tarry|bloody)\s+(stool|stools|poo|poop|diarrh\w+)\b/,
      /\bsoaking\s+through\b.{0,30}\b(pad|pads|tampon|tampons)\b/,
    ],
  },
  {
    id: 'dehydration',
    label: 'Unable to keep fluids down or passing little urine',
    level: 'elevated',
    patterns: [
      /\b(can'?t|cannot|unable to)\s+keep\s+(any\s+)?(fluids|water|food|anything)\s+down\b/,
      /\b(not|barely)\s+(urinat\w*|peeing)\b/,
    ],
  },
  {
    id: 'high-fever',
    label: 'High fever',
    level: 'elevated',
    patterns: [/\b(very\s+)?high\s+(fever|temperature)\b/],
  },
  {
    id: 'pregnancy-symptoms',
    label: 'Bleeding or severe pain during pregnancy',
    level: 'elevated',
    patterns: [/\bpregnan\w*\b.{0,60}\b(bleed\w*|severe\s+pain|cramp\w*)\b/, /\b(bleed\w*|severe\s+pain|cramp\w*)\b.{0,60}\bpregnan\w*\b/],
  },
  {
    id: 'face-swelling',
    label: 'Facial swelling',
    level: 'elevated',
    patterns: [/\b(swollen|swelling)\s+face\b|\bface\s+(is\s+)?(swollen|swelling)\b/],
  },
  {
    id: 'feeling-faint',
    label: 'Feeling faint',
    level: 'elevated',
    patterns: [/\bfeel\w*\s+(very\s+)?faint\b/],
  },
];

const FEVER_PATTERN = /\bfever\w*|\bhigh temperature\b|\bburning up\b/;

/** Lowercase, unify apostrophes, turn other punctuation into spaces, collapse whitespace. */
export function normalizeForScreening(text: string): string {
  return text
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[’‘`´]/g, "'")
    .replace(/[^a-z0-9'\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function screenForEmergency(input: ScreeningInput): SafetyScreeningResult {
  const text = normalizeForScreening(`${input.symptoms} ${input.additionalInformation ?? ''}`);
  const categories: SafetyCategory[] = [];

  for (const rule of RULES) {
    if (rule.patterns.some((pattern) => pattern.test(text))) categories.push({ id: rule.id, label: rule.label, level: rule.level });
  }
  if (input.age !== undefined && input.age <= 1 && FEVER_PATTERN.test(text)) {
    categories.push({ id: 'infant-fever', label: 'Fever in an infant', level: 'elevated' });
  }
  if (input.severity === 'severe') {
    categories.push({ id: 'self-reported-severe', label: 'Severity reported as severe', level: 'elevated' });
  }

  const level: SafetyLevel = categories.some((c) => c.level === 'emergency') ? 'emergency' : categories.length > 0 ? 'elevated' : 'none';
  const selfHarm = categories.some((c) => c.id === 'self-harm');
  const guidance = level === 'emergency' ? (selfHarm ? `${EMERGENCY_GUIDANCE} ${SELF_HARM_GUIDANCE}` : EMERGENCY_GUIDANCE) : null;
  return { level, categories, guidance };
}

const URGENCY_RANK: Record<Urgency, number> = { low: 0, medium: 1, high: 2 };

/** Result returned immediately when an emergency pattern matches. No AI call is made or waited on. */
export function buildEmergencyAssessment(screening: SafetyScreeningResult): AssessmentResult {
  const guidance = screening.guidance ?? EMERGENCY_GUIDANCE;
  return {
    urgency: 'high',
    summary: guidance,
    possibleConditions: [],
    recommendation: guidance,
    warningSigns: ['Do not delay: seek emergency care even if symptoms seem to improve.', 'Tell the emergency service or clinician exactly what you described here.'],
    disclaimer: STANDARD_DISCLAIMER,
    safety: { emergencyDetected: true, urgencyRaisedBySafetyRules: true, guidance, categories: screening.categories.map((c) => c.label), generatedBy: 'safety-rules' },
  };
}

/**
 * Deterministic override layer applied to every AI result:
 *  - the AI may never lower urgency below what the safety rules require;
 *  - an emergency screen forces "high" and puts the guidance first;
 *  - the disclaimer is always the server-controlled text, not model output.
 */
export function applySafetyOverrides(ai: AiAssessment, screening: SafetyScreeningResult): AssessmentResult {
  const floor: Urgency = screening.level === 'emergency' ? 'high' : screening.level === 'elevated' ? 'medium' : 'low';
  const raised = URGENCY_RANK[ai.urgency] < URGENCY_RANK[floor];
  const urgency = raised ? floor : ai.urgency;
  const emergency = screening.level === 'emergency';
  return {
    ...ai,
    urgency,
    recommendation: emergency && screening.guidance ? `${screening.guidance} ${ai.recommendation}` : ai.recommendation,
    disclaimer: STANDARD_DISCLAIMER,
    safety: {
      emergencyDetected: emergency,
      urgencyRaisedBySafetyRules: raised,
      guidance: screening.guidance,
      categories: screening.categories.map((c) => c.label),
      generatedBy: 'ai',
    },
  };
}
