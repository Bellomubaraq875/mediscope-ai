import { expect, test } from '@playwright/test';

// The success-path AI response is INTERCEPTED here. That proves the UI flow, not the live OpenAI integration.
// Verify the live integration manually with a real key (see DEPLOYMENT.md, "Post-deployment checks").
const mockedResult = {
  success: true,
  data: {
    urgency: 'medium',
    summary: 'You reported a headache and a mild fever.',
    possibleConditions: [{ name: 'Possible viral illness', explanation: 'Can be associated with viral infections.' }],
    recommendation: 'Consider contacting a healthcare professional within a day or two.',
    warningSigns: ['Difficulty breathing', 'Confusion', 'Severe worsening symptoms'],
    disclaimer: 'This information is not a medical diagnosis.',
    safety: { emergencyDetected: false, urgencyRaisedBySafetyRules: false, guidance: null, categories: [], generatedBy: 'ai' },
  },
};

test('landing page shows the product and navigates to the assessment', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Understand Your Symptoms. Take the Right Next Step.');
  await expect(page.getByText(/does not provide medical diagnoses/i).first()).toBeVisible();
  await page.getByRole('link', { name: 'Check Your Symptoms' }).first().click();
  await expect(page).toHaveURL(/\/assessment$/);
  await expect(page.getByRole('heading', { name: 'Check your symptoms' })).toBeVisible();
});

test('"How It Works" scrolls to the section', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'How It Works' }).first().click();
  await expect(page.getByRole('heading', { name: 'How it works' })).toBeInViewport();
});

test('valid submission renders the structured result (mocked AI)', async ({ page }) => {
  await page.route('**/api/assessments', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(mockedResult) }));
  await page.goto('/assessment');
  await page.getByLabel(/what symptoms/i).fill('A headache and mild fever since yesterday');
  await page.getByLabel(/age in years/i).fill('28');
  await page.getByRole('radio', { name: /mild/i }).check({ force: true });
  await page.getByRole('button', { name: /get my assessment/i }).click();

  await expect(page.getByTestId('assessment-result')).toBeVisible();
  await expect(page.getByTestId('urgency-indicator')).toHaveAttribute('data-urgency', 'medium');
  await expect(page.getByText('Possible viral illness')).toBeVisible();
  await expect(page.getByText('Severe worsening symptoms')).toBeVisible();

  await page.getByRole('button', { name: /start another assessment/i }).click();
  await expect(page.getByLabel(/what symptoms/i)).toHaveValue('');
});

test('invalid input shows validation errors and sends no request', async ({ page }) => {
  let calls = 0;
  await page.route('**/api/assessments', (route) => { calls += 1; return route.abort(); });
  await page.goto('/assessment');
  await page.getByRole('button', { name: /get my assessment/i }).click();
  await expect(page.getByText(/describe your symptoms in a little more detail/i)).toBeVisible();
  expect(calls).toBe(0);
});

test('emergency scenario: real route returns immediate emergency guidance (no AI involved)', async ({ page }) => {
  await page.goto('/assessment');
  await page.getByLabel(/what symptoms/i).fill('I have crushing chest pain and it spreads to my arm');
  await page.getByRole('button', { name: /get my assessment/i }).click();
  const banner = page.getByTestId('emergency-banner');
  await expect(banner).toBeVisible();
  await expect(banner).toContainText(/emergency number/i);
  await expect(page.getByTestId('urgency-indicator')).toHaveAttribute('data-urgency', 'high');
});

test('emergency guidance stays visible when the server is unreachable', async ({ page }) => {
  await page.route('**/api/assessments', (route) => route.abort('failed'));
  await page.goto('/assessment');
  await page.getByLabel(/what symptoms/i).fill("I can't breathe");
  await page.getByRole('button', { name: /get my assessment/i }).click();
  await expect(page.getByText(/could not reach the server/i)).toBeVisible();
  await expect(page.getByTestId('emergency-banner')).toBeVisible();
});
