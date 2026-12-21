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
    // Rose sprig: burgundy rose, blush buds, emerald leaves (fixed bouquet colors, readable in both modes).
    floral: (
      <g>
        <path d="M6 15q7-6 15-3M36 15q-7-6-15-3" fill="none" stroke="#2f6b5a" strokeWidth="1.1" />
        <path d="M9 13q2-5 7-5-1 5-7 5ZM33 13q-2-5-7-5 1 5 7 5Z" fill="#2f6b5a" />
        <circle cx="8" cy="15.5" r="2.3" fill="#d89a9e" />
        <circle cx="34" cy="15.5" r="2.3" fill="#d89a9e" />
        <circle cx="21" cy="12" r="6" fill="#6e2438" />
        <path d="M17.5 12a3.5 3.5 0 1 1 3.5 3.5M19.5 11.5a1.6 1.6 0 1 1 1.6 1.6" fill="none" stroke="#e2b4b6" strokeWidth="1" strokeLinecap="round" />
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
    <div aria-hidden className={`flex items-center justify-center gap-3 tpl-line ${className ?? ""}`}>
      <span className="h-px w-10 bg-current opacity-50" />
      <svg viewBox="0 0 42 24" className="h-6 w-11">{motif}</svg>
      <span className="h-px w-10 bg-current opacity-50" />
    </div>
  );
}
