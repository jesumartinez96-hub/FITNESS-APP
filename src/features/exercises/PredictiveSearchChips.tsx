import { Sparkles } from 'lucide-react';
import React from 'react';
import { normalizeSearchText } from '../../services/numberParser';

interface PredictiveSearchChipsProps {
  suggestions: string[];
  onSelectSuggestion: (suggestion: string) => void;
  className?: string;
}

export const PredictiveSearchChips: React.FC<PredictiveSearchChipsProps> = ({
  suggestions,
  onSelectSuggestion,
  className = ''
}) => {
  if (suggestions.length === 0) return null;

  return (
    <div
      aria-label="Sugerencias predictivas"
      data-testid="predictive-chips-bar"
      className={`no-scrollbar -mx-4 flex shrink-0 items-center gap-1.5 overflow-x-auto px-4 ${className}`}
    >
      <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold text-blue-400">
        <Sparkles className="h-3.5 w-3.5" />
      </span>
      {suggestions.map((word) => (
        <button
          key={word}
          type="button"
          data-testid={`predictive-chip-${normalizeSearchText(word)}`}
          onClick={() => onSelectSuggestion(word)}
          className="min-h-11 shrink-0 rounded-xl border border-blue-500/35 bg-blue-500/12 px-3 text-xs font-semibold text-blue-200 active:bg-blue-500/25"
        >
          + {word}
        </button>
      ))}
    </div>
  );
};
