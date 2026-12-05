import { describe, expect, it } from 'vitest';
import { applySafetyOverrides, buildEmergencyAssessment, screenForEmergency, STANDARD_DISCLAIMER } from '@/lib/security/safety-screening';
import type { AiAssessment } from '@/lib/validation/response-schema';

const screen = (symptoms: string, extra: Partial<Parameters<typeof screenForEmergency>[0]> = {}) => screenForEmergency({ symptoms, ...extra });

const lowAi: AiAssessment = {
  urgency: 'low',
  summary: 'Summary',
  possibleConditions: [{ name: 'Tension-type headache', explanation: 'Can be associated with stress.' }],
  recommendation: 'Rest and monitor.',
  warningSigns: ['Worsening symptoms'],
  disclaimer: 'Model-written disclaimer that must be replaced.',
};

describe('emergency screening', () => {
  it.each([
    ['I have chest pain and it hurts'],
    ['crushing pressure in my chest spreading to my left arm'],
    ["I can't breathe properly"],
    ['I cant catch my breath at all'],
    ['trouble breathing since this morning'],
    ['my face is drooping on one side'],
    ['his speech is slurred and he is suddenly weak on one side'],
    ['my throat is swelling after eating peanuts'],
    ['I fainted and passed out in the kitchen'],
    ['he is unresponsive'],
    ['I had a seizure just now'],
    ['bleeding that will not stop'],
    ['I am coughing up blood'],
    ['sudden severe confusion in my grandfather'],
    ['I feel like ending my life'],
    ['I want to kill myself'],
    ['I think I took too many pills'],
    ['stiff neck with a fever and headache'],
  ])('flags emergency: %s', (text) => {
    const result = screen(text);
    expect(result.level).toBe('emergency');
    expect(result.guidance).toMatch(/emergency/i);
  });

  it('also screens the additional-information field', () => {
    expect(screen('mild headache', { additionalInformation: 'I also have chest pain' }).level).toBe('emergency');
  });

  it('adds crisis-line guidance for self-harm', () => {
    expect(screen('I want to end my life').guidance).toMatch(/crisis line/i);
  });

  it('handles curly apostrophes and punctuation', () => {
    expect(screen('I can’t breathe!!!').level).toBe('emergency');
  });

  it('does not treat ordinary symptoms as emergencies', () => {
    for (const text of ['mild headache since yesterday', 'sore throat and runny nose', 'itchy rash on my arm for a week']) {
      expect(screen(text).level).toBe('none');
    }
  });

  it('marks breathlessness, severe self-reported severity and infant fever as elevated', () => {
    expect(screen('some shortness of breath when climbing stairs').level).toBe('elevated');
    expect(screen('headache', { severity: 'severe' }).level).toBe('elevated');
    expect(screen('my baby has a fever', { age: 0 }).level).toBe('elevated');
  });

  it('is deliberately over-cautious about negated phrases (documented limitation)', () => {
    expect(screen('no chest pain today but a cough').level).toBe('emergency');
  });

  it('stays fast on adversarial input', () => {
    const start = performance.now();
    screen(`sudden ${'weak '.repeat(300)} ${'a'.repeat(1500)}`);
    expect(performance.now() - start).toBeLessThan(200);
  });
});

describe('deterministic safety overrides', () => {
  it('raises an AI "low" result to "medium" when the screen is elevated', () => {
    const result = applySafetyOverrides(lowAi, screen('headache', { severity: 'severe' }));
    expect(result.urgency).toBe('medium');
    expect(result.safety.urgencyRaisedBySafetyRules).toBe(true);
  });

  it('forces "high" and prepends guidance when the screen is an emergency', () => {
    const screening = screen('chest pain');
    const result = applySafetyOverrides(lowAi, screening);
    expect(result.urgency).toBe('high');
    expect(result.recommendation.startsWith(screening.guidance!)).toBe(true);
    expect(result.safety.emergencyDetected).toBe(true);
  });

  it('never lowers an AI "high" result', () => {
    expect(applySafetyOverrides({ ...lowAi, urgency: 'high' }, screen('mild cough')).urgency).toBe('high');
  });

  it('leaves a low AI result alone when nothing matched, but always uses the server disclaimer', () => {
    const result = applySafetyOverrides(lowAi, screen('mild cough'));
    expect(result.urgency).toBe('low');
    expect(result.safety.urgencyRaisedBySafetyRules).toBe(false);
    expect(result.disclaimer).toBe(STANDARD_DISCLAIMER);
  });

  it('builds a complete emergency result without any AI input', () => {
    const result = buildEmergencyAssessment(screen('I cannot breathe'));
    expect(result).toMatchObject({ urgency: 'high', possibleConditions: [], safety: { emergencyDetected: true, generatedBy: 'safety-rules' } });
  });
});
