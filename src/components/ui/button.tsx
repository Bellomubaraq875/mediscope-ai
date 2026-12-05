import type { ButtonHTMLAttributes } from 'react';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';
type Size = 'md' | 'lg';

const base = 'inline-flex items-center justify-center gap-2 rounded-control font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60';
const variants: Record<Variant, string> = {
  primary: 'bg-brand-600 text-white hover:bg-brand-700 active:bg-brand-800 shadow-card',
  secondary: 'border border-line-strong bg-surface text-ink hover:border-ink-muted hover:bg-canvas',
  ghost: 'text-brand-700 hover:bg-brand-50',
  danger: 'bg-high-fg text-white hover:opacity-90',
};
const sizes: Record<Size, string> = { md: 'px-4 py-2.5 text-sm', lg: 'px-6 py-3.5 text-base' };

/** Class helper so <Link>, <a> and <button> share one visual system. */
export function buttonStyles({ variant = 'primary', size = 'md', className = '' }: { variant?: Variant; size?: Size; className?: string } = {}): string {
  return `${base} ${variants[variant]} ${sizes[size]} ${className}`.trim();
}

export function Button({ variant, size, className, type = 'button', ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size }) {
  return <button type={type} className={buttonStyles({ variant, size, className })} {...props} />;
}
