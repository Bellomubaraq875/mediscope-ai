// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AssessmentFlow } from '@/components/assessment/assessment-flow';

// fetch is stubbed: these tests verify UI behaviour against a pretend API, not the live backend or AI.
const result = (overrides: Record<string, unknown> = {}) => ({
  success: true,
  data: {
    urgency: 'medium',
    summary: 'You reported a headache and fever.',
    possibleConditions: [{ name: 'Possible viral illness', explanation: 'Can be associated with viral infections.' }],
    recommendation: 'Consider contacting a healthcare professional.',
    warningSigns: ['Difficulty breathing', 'Confusion'],
    disclaimer: 'This information is not a medical diagnosis.',
    safety: { emergencyDetected: false, urgencyRaisedBySafetyRules: false, guidance: null, categories: [], generatedBy: 'ai' },
    ...overrides,
  },
});
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

async function fillAndSubmit(text: string) {
  await userEvent.type(screen.getByLabelText(/what symptoms/i), text);
  await userEvent.click(screen.getByRole('button', { name: /get my assessment/i }));
}

afterEach(() => vi.unstubAllGlobals());

describe('AssessmentFlow', () => {
  it('shows loading, then renders the structured result', async () => {
    let release!: (r: Response) => void;
    vi.stubGlobal('fetch', vi.fn(() => new Promise<Response>((resolve) => (release = resolve))));
    render(<AssessmentFlow />);
    await fillAndSubmit('Headache and fever since yesterday');
    expect(await screen.findByTestId('assessment-loading')).toBeInTheDocument();

    release(json(result()));
    expect(await screen.findByTestId('assessment-result')).toBeInTheDocument();
    expect(screen.getByTestId('urgency-indicator')).toHaveAttribute('data-urgency', 'medium');
    expect(screen.getByText('Possible viral illness')).toBeInTheDocument();
    expect(screen.getByText(/consider contacting a healthcare professional/i)).toBeInTheDocument();
    expect(screen.getByText('Difficulty breathing')).toBeInTheDocument();
    expect(screen.getByLabelText(/medical disclaimer/i)).toBeInTheDocument();
    expect(screen.queryByTestId('emergency-banner')).toBeNull();
  });

  it('sends exactly one request even if submitted twice quickly', async () => {
    const fetchMock = vi.fn(() => new Promise<Response>(() => undefined));
    vi.stubGlobal('fetch', fetchMock);
    render(<AssessmentFlow />);
    await userEvent.type(screen.getByLabelText(/what symptoms/i), 'Headache and fever');
    const button = screen.getByRole('button', { name: /get my assessment/i });
    await userEvent.dblClick(button);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('shows a retryable error on API failure and recovers on retry', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(json({ success: false, error: { code: 'AI_PROVIDER_ERROR', message: 'We could not complete the assessment right now. Please try again.' } }, 502))
      .mockResolvedValueOnce(json(result()));
    vi.stubGlobal('fetch', fetchMock);
    render(<AssessmentFlow />);
    await fillAndSubmit('Sore throat for three days');
    expect(await screen.findByRole('alert')).toHaveTextContent(/could not complete the assessment/i);
    await userEvent.click(screen.getByRole('button', { name: /try again/i }));
    expect(await screen.findByTestId('assessment-result')).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('handles a network failure', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    render(<AssessmentFlow />);
    await fillAndSubmit('Sore throat for three days');
    expect(await screen.findByText(/could not reach the server/i)).toBeInTheDocument();
  });

  it('rejects a malformed API payload instead of rendering it', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(json({ success: true, data: { urgency: 'low' } })));
    render(<AssessmentFlow />);
    await fillAndSubmit('Sore throat for three days');
    expect(await screen.findByText(/unexpected response/i)).toBeInTheDocument();
    expect(screen.queryByTestId('assessment-result')).toBeNull();
  });

  it('shows emergency guidance immediately, before the server answers', async () => {
    vi.stubGlobal('fetch', vi.fn(() => new Promise<Response>(() => undefined)));
    render(<AssessmentFlow />);
    await fillAndSubmit('I have crushing chest pain');
    expect(await screen.findByTestId('emergency-banner')).toHaveTextContent(/emergency number/i);
    expect(screen.getByTestId('assessment-loading')).toBeInTheDocument();
  });

  it('keeps emergency guidance visible when the AI/network call fails', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    render(<AssessmentFlow />);
    await fillAndSubmit("I can't breathe");
    await waitFor(() => expect(screen.getByText(/could not reach the server/i)).toBeInTheDocument());
    expect(screen.getByTestId('emergency-banner')).toBeInTheDocument();
  });

  it('renders a server-detected emergency result prominently with no explanations', async () => {
    const emergency = result({
      urgency: 'high',
      possibleConditions: [],
      summary: 'Emergency guidance.',
      safety: { emergencyDetected: true, urgencyRaisedBySafetyRules: true, guidance: 'Contact your local emergency number now.', categories: ['Chest pain or pressure'], generatedBy: 'safety-rules' },
    });
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(json(emergency)));
    render(<AssessmentFlow />);
    await fillAndSubmit('crushing chest pain');
    expect(await screen.findByTestId('emergency-banner')).toHaveTextContent(/emergency number now/i);
    expect(screen.getByTestId('urgency-indicator')).toHaveAttribute('data-urgency', 'high');
    expect(screen.getByText(/no explanations listed/i)).toBeInTheDocument();
  });

  it('low urgency never claims safety', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(json(result({ urgency: 'low' }))));
    render(<AssessmentFlow />);
    await fillAndSubmit('mild itchy rash on my arm');
    expect(await screen.findByText(/not proof that you are safe/i)).toBeInTheDocument();
  });

  it('starts another assessment with a clean form', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(json(result())));
    render(<AssessmentFlow />);
    await fillAndSubmit('Headache and fever since yesterday');
    await userEvent.click(await screen.findByRole('button', { name: /start another assessment/i }));
    expect(screen.getByLabelText(/what symptoms/i)).toHaveValue('');
  });

  it('never writes symptoms to browser storage', async () => {
    const setItem = vi.spyOn(Storage.prototype, 'setItem');
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(json(result())));
    render(<AssessmentFlow />);
    await fillAndSubmit('Headache and fever since yesterday');
    await screen.findByTestId('assessment-result');
    expect(setItem).not.toHaveBeenCalled();
  });
});
