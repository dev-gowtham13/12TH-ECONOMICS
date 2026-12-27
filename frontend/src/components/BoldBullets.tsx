import type { ReactNode } from 'react';

function renderBoldInline(text: string): ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong
          key={idx}
          className="rounded-md bg-brand-soft px-1.5 py-0.5 font-semibold text-brand-dark"
        >
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

interface BoldBulletsProps {
  text: string;
  singleAsPlain?: boolean;
  numbered?: boolean;
}

export function BoldBullets({
  text,
  singleAsPlain = false,
  numbered = true,
}: BoldBulletsProps) {
  const lines = text
    .split('\n')
    .map((line) => line.replace(/^\s*[-•*]\s+/, '').trim())
    .filter(Boolean);

  if (lines.length === 0) {
    return <p className="text-subtle">விடை இல்லை.</p>;
  }

  if (singleAsPlain && lines.length === 1) {
    return (
      <p className="study-text-body text-heading">
        {renderBoldInline(lines[0])}
      </p>
    );
  }

  return (
    <ol className="space-y-3.5">
      {lines.map((line, index) => (
        <li
          key={index}
          className="study-text-body flex items-start gap-3.5 text-[#1E293B]"
        >
          {numbered ? (
            <span
              aria-hidden="true"
              className="mt-1 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-brand to-accent text-[12px] font-bold text-white shadow-sm"
            >
              {index + 1}
            </span>
          ) : (
            <span
              aria-hidden="true"
              className="mt-3 h-2 w-2 shrink-0 rounded-full bg-brand"
            />
          )}
          <span className="flex-1">{renderBoldInline(line)}</span>
        </li>
      ))}
    </ol>
  );
}
