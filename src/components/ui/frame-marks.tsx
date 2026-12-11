const corners = ['-left-[4px] -top-[4px]', '-right-[4px] -top-[4px]', '-bottom-[4px] -left-[4px]', '-bottom-[4px] -right-[4px]'];

/** Thin outline with small square handles at the corners, like a selection box. Decorative; place inside a `relative` parent. */
export function FrameMarks({ className = '' }: { className?: string }) {
  return (
    <span aria-hidden className={`pointer-events-none absolute inset-0 border border-ink/25 ${className}`}>
      {corners.map((c) => <span key={c} className={`absolute h-[7px] w-[7px] border border-ink/50 bg-surface ${c}`} />)}
    </span>
  );
}