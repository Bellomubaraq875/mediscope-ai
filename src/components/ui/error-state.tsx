import { TriangleAlert } from 'lucide-react';
import { Button } from './button';

interface ErrorStateProps {
  title: string;
  message: string;
  onRetry?: () => void;
  onEdit?: () => void;
}

export function ErrorState({ title, message, onRetry, onEdit }: ErrorStateProps) {
  return (
    <div role="alert" className="rounded-card border border-line bg-surface p-6 shadow-card">
      <div className="flex items-start gap-3">
        <TriangleAlert aria-hidden className="mt-0.5 shrink-0 text-medium-fg" size={22} />
        <div>
          <h2 className="text-lg font-semibold text-ink">{title}</h2>
          <p className="mt-1 text-sm leading-6 text-ink-soft">{message}</p>
        </div>
      </div>
      {(onRetry || onEdit) && (
        <div className="mt-5 flex flex-wrap gap-3">
          {onRetry && <Button onClick={onRetry}>Try again</Button>}
          {onEdit && <Button variant="secondary" onClick={onEdit}>Edit my answers</Button>}
        </div>
      )}
    </div>
  );
}
