import { CircleAlert, CircleCheck, Clock } from 'lucide-react';
import type { Urgency } from '@/lib/validation/response-schema';

const config = {
  low: { label: 'Low urgency', icon: CircleCheck, box: 'border-low-line bg-low-bg text-low-fg', body: 'No immediate warning was identified by this tool. That is not proof that you are safe: keep monitoring, and seek care if things change or you are worried.' },
  medium: { label: 'Medium urgency', icon: Clock, box: 'border-medium-line bg-medium-bg text-medium-fg', body: 'Timely evaluation by a healthcare professional is recommended.' },
  high: { label: 'High urgency', icon: CircleAlert, box: 'border-high-line bg-high-bg text-high-fg', body: 'Seek urgent medical evaluation. Do not wait for symptoms to settle on their own.' },
} as const;

export function UrgencyIndicator({ urgency }: { urgency: Urgency }) {
  const c = config[urgency];
  const Icon = c.icon;
  return (
    <div data-testid="urgency-indicator" data-urgency={urgency} className={`flex items-start gap-3 rounded-card border p-4 ${c.box}`}>
      <Icon aria-hidden className="mt-0.5 shrink-0" size={22} />
      <div>
        <p className="text-base font-bold">{c.label}</p>
        <p className="mt-1 text-sm leading-6 text-ink">{c.body}</p>
      </div>
    </div>
  );
}
