import type { TemplateId } from "@/lib/config";

/** The divider under the invitation heading: one drawn motif per template, in the template's accent color. */
export function Ornament({ template, className }: { template: TemplateId; className?: string }) {
  const motif = {
    // Fleuron between two rules.
    classic: <path d="M20 12c0-4 3-7 6-7-1 3-1 5 1 7-2 2-2 4-1 7-3 0-6-3-6-7Zm-2 0c0-4-3-7-6-7 1 3 1 5-1 7 2 2 2 4 1 7 3 0 6-3 6-7Z" fill="currentColor" />,
    // Grape cluster with a vine leaf: the supra table.
    georgian: (
      <g fill="currentColor">
        {[[16, 9], [21, 9], [26, 9], [18.5, 13.5], [23.5, 13.5], [21, 18]].map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="2.4" />)}
        <path d="M21 6.5c1-2.5 3.5-4 6-3.5-1 2.3-3.4 3.6-6 3.5Z" />
      </g>
    ),
    // Five-petal blossom.
    floral: (
      <g fill="currentColor">
        {[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cx="21" cy="7.5" rx="2.6" ry="4.2" transform={`rotate(${a} 21 12)`} opacity="0.85" />)}
        <circle cx="21" cy="12" r="2" />
      </g>
    ),
    // Three balloons on strings.
    kids: (
      <g fill="currentColor">
        <ellipse cx="14" cy="9" rx="3.6" ry="4.4" opacity="0.7" />
        <ellipse cx="21" cy="7" rx="3.8" ry="4.6" />
        <ellipse cx="28" cy="9" rx="3.6" ry="4.4" opacity="0.7" />
        <path d="M14 13.5q1 5 7 9M21 11.5v11M28 13.5q-1 5-7 9" fill="none" stroke="currentColor" strokeWidth="0.8" />
      </g>
    ),
  }[template];
  return (
    <div aria-hidden className={`flex items-center justify-center gap-3 tpl-accent ${className ?? ""}`}>
      <span className="h-px w-10 bg-current opacity-50" />
      <svg viewBox="0 0 42 24" className="h-6 w-11">{motif}</svg>
      <span className="h-px w-10 bg-current opacity-50" />
    </div>
  );
}
