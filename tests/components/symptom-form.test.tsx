// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SymptomForm } from '@/components/assessment/symptom-form';

describe('SymptomForm', () => {
  it('renders labelled fields and a submit button', () => {
    render(<SymptomForm onSubmit={vi.fn()} />);
    expect(screen.getByLabelText(/what symptoms are you experiencing/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/how long has this lasted/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/age in years/i)).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: /mild/i })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: /moderate/i })).toBeChecked();
    expect(screen.getByRole('button', { name: /get my assessment/i })).toBeEnabled();
  });

  it('does not collect personal identifiers', () => {
    render(<SymptomForm onSubmit={vi.fn()} />);
    expect(screen.queryByLabelText(/name|email|phone|address/i)).toBeNull();
  });

  it('shows validation errors and does not submit empty symptoms', async () => {
    const onSubmit = vi.fn();
    render(<SymptomForm onSubmit={onSubmit} />);
    await userEvent.click(screen.getByRole('button', { name: /get my assessment/i }));
    expect(await screen.findByText(/describe your symptoms in a little more detail/i)).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('rejects a non-numeric age', async () => {
    const onSubmit = vi.fn();
    render(<SymptomForm onSubmit={onSubmit} />);
    await userEvent.type(screen.getByLabelText(/what symptoms/i), 'Sore throat for two days');
    await userEvent.type(screen.getByLabelText(/age in years/i), 'abc');
    await userEvent.click(screen.getByRole('button', { name: /get my assessment/i }));
    expect(await screen.findByText(/whole number/i)).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('submits a typed request with the age converted to a number', async () => {
    const onSubmit = vi.fn();
    render(<SymptomForm onSubmit={onSubmit} />);
    await userEvent.type(screen.getByLabelText(/what symptoms/i), 'Headache and fever');
    await userEvent.type(screen.getByLabelText(/age in years/i), '28');
    await userEvent.click(screen.getByRole('radio', { name: /mild/i }));
    await userEvent.click(screen.getByRole('button', { name: /get my assessment/i }));
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit).toHaveBeenCalledWith({ symptoms: 'Headache and fever', age: 28, duration: 'Not sure', severity: 'mild', additionalInformation: '' });
  });

  it('disables the button while submitting', () => {
    render(<SymptomForm onSubmit={vi.fn()} submitting />);
    expect(screen.getByRole('button', { name: /preparing your assessment/i })).toBeDisabled();
  });
});
