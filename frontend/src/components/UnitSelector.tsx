import { CheckSquare, Square, Sparkles } from 'lucide-react';
import type { Chapter, MarkType, Question } from '../types';

interface UnitSelectorProps {
  chapters: Chapter[];
  questions: Question[];
  markType: MarkType;
  selectedUnits: string[];
  masteredSet: Set<string>;
  onChange: (nextSelected: string[]) => void;
  onStart?: () => void;
  startLabel?: string;
}

export function UnitSelector({
  chapters,
  questions,
  markType,
  selectedUnits,
  masteredSet,
  onChange,
  onStart,
  startLabel = 'பயிற்சியைத் தொடங்கு',
}: UnitSelectorProps) {
  const selectedSet = new Set(selectedUnits);

  const selectedQuestionCount = questions.filter(
    (q) => q.mark_type === markType && selectedSet.has(q.chapter_id)
  ).length;

  function toggleUnit(id: string) {
    if (selectedSet.has(id)) {
      onChange(selectedUnits.filter((u) => u !== id));
    } else {
      onChange([...selectedUnits, id]);
    }
  }

  function selectAll() {
    onChange(chapters.map((c) => c.id));
  }

  function clearAll() {
    onChange([]);
  }

  return (
    <div className="card-surface space-y-5 p-5 sm:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-bold text-heading">
            1. பாடங்களைத் தேர்வு செய் (Unit Selection)
          </h2>
          <p className="mt-0.5 text-xs text-subtle">
            நீ படிக்க விரும்பும் ஒன்று அல்லது அதற்கு மேற்பட்ட பாடங்களைத் தேர்ந்தெடு.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={selectAll}
            className="press-feedback inline-flex items-center gap-1.5 rounded-xl border border-brand-border bg-brand-soft px-3 py-2 text-xs font-semibold text-brand-dark hover:bg-brand hover:text-white"
          >
            <CheckSquare className="h-3.5 w-3.5" />
            Select All
          </button>
          <button
            type="button"
            onClick={clearAll}
            className="press-feedback inline-flex items-center gap-1.5 rounded-xl border border-line bg-white px-3 py-2 text-xs font-semibold text-subtle hover:border-danger-border hover:text-danger-dark"
          >
            <Square className="h-3.5 w-3.5" />
            Clear All
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
        {chapters.map((ch) => {
          const checked = selectedSet.has(ch.id);
          const unitQs = questions.filter(
            (q) => q.chapter_id === ch.id && q.mark_type === markType
          );
          const unitDone = unitQs.filter((q) => masteredSet.has(q.id)).length;
          const impCount = unitQs.filter((q) => q.is_important).length;

          return (
            <label
              key={ch.id}
              className={`press-feedback flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition-all ${
                checked
                  ? 'border-brand bg-brand-soft/60 shadow-sm'
                  : 'border-line bg-slate-50/60 hover:border-brand-border hover:bg-white'
              }`}
            >
              <input
                type="checkbox"
                checked={checked}
                onChange={() => toggleUnit(ch.id)}
                className="mt-1 h-4 w-4 shrink-0 accent-[#0C1B48]"
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-brand">
                    பாடம் {String(ch.chapter_no).padStart(2, '0')}
                  </span>
                  <span className="text-[11px] font-semibold text-subtle">
                    {unitDone}/{unitQs.length}
                  </span>
                </div>
                <p className="mt-0.5 line-clamp-2 text-[13px] font-semibold leading-snug text-heading">
                  {ch.title_ta}
                </p>
                {impCount > 0 && (
                  <span className="mt-1.5 inline-flex items-center gap-1 text-[10px] font-semibold text-warning-dark">
                    <Sparkles className="h-2.5 w-2.5" />
                    முக்கியம்: {impCount}
                  </span>
                )}
              </div>
            </label>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
        <p className="text-xs font-medium text-subtle">
          தேர்ந்தெடுத்த பாடங்கள்:{' '}
          <strong className="text-heading">{selectedUnits.length}</strong> · மொத்த
          வினாக்கள்:{' '}
          <strong className="text-brand">{selectedQuestionCount}</strong>
          {selectedQuestionCount > 0 && (
            <span>
              {' '}
              ({Math.ceil(selectedQuestionCount / 5)} தொகுதிகள் · தலா 5 வினாக்கள்)
            </span>
          )}
        </p>

        {onStart && (
          <button
            type="button"
            disabled={selectedQuestionCount === 0}
            onClick={onStart}
            className="btn-primary tap-target rounded-xl px-6 text-sm font-semibold disabled:opacity-50"
          >
            {startLabel}
          </button>
        )}
      </div>
    </div>
  );
}
