import { Trash2, X } from 'lucide-react';
import React from 'react';
import {
  SET_TYPES,
  SET_TYPE_METADATA,
  type SetType
} from '../../domain/models';

export function getSetBadgeAppearance(
  type: SetType,
  normalNumber: number
): { label: string; className: string } {
  switch (type) {
    case 'warmup':
      return {
        label: 'C',
        className: 'border-amber-500/40 bg-amber-500/20 text-amber-300'
      };
    case 'failure':
      return {
        label: 'F',
        className: 'border-rose-500/40 bg-rose-500/20 text-rose-300'
      };
    case 'dropset':
      return {
        label: 'D',
        className: 'border-sky-500/40 bg-sky-500/20 text-sky-300'
      };
    case 'rest_pause':
      return {
        label: 'RP',
        className: 'border-violet-500/40 bg-violet-500/20 text-violet-300 text-xs'
      };
    case 'myo_reps':
      return {
        label: 'MYO',
        className: 'border-emerald-500/40 bg-emerald-500/20 text-emerald-300 text-[11px]'
      };
    case 'normal':
    default:
      return {
        label: String(normalNumber),
        className: 'border-zinc-700 bg-zinc-800/90 text-zinc-200'
      };
  }
}

interface SetTypePickerSheetProps {
  isOpen: boolean;
  currentType: SetType;
  canDelete: boolean;
  onSelectType: (type: SetType) => void;
  onDeleteSet: () => void;
  onClose: () => void;
}

export const SetTypePickerSheet: React.FC<SetTypePickerSheetProps> = ({
  isOpen,
  currentType,
  canDelete,
  onSelectType,
  onDeleteSet,
  onClose
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 backdrop-blur-xs sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-label="Seleccionar tipo de serie"
    >
      <div className="max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-zinc-800 bg-zinc-900 px-4 pt-4 pb-safe shadow-2xl sm:rounded-3xl sm:pb-6">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold text-zinc-100">Tipo de serie</h3>
            <p className="text-xs text-zinc-400">
              Las series de calentamiento (C) no cuentan para PRs ni volumen
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar tipos de serie"
            className="flex h-11 w-11 items-center justify-center rounded-full bg-zinc-800 text-zinc-300"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-2 pb-3">
          {SET_TYPES.map((type) => {
            const meta = SET_TYPE_METADATA[type];
            const badge = getSetBadgeAppearance(type, 1);
            const isSelected = currentType === type;

            return (
              <button
                key={type}
                type="button"
                data-testid={`select-set-type-${type}`}
                onClick={() => {
                  onSelectType(type);
                  onClose();
                }}
                className={`flex min-h-[56px] w-full items-center gap-3 rounded-2xl border px-3.5 py-2.5 text-left ${
                  isSelected
                    ? 'border-blue-500 bg-blue-600/15'
                    : 'border-zinc-800 bg-zinc-950/80 active:bg-zinc-800'
                }`}
              >
                <span
                  className={`flex h-10 w-11 shrink-0 items-center justify-center rounded-xl border font-bold ${badge.className}`}
                >
                  {type === 'normal' ? '1' : badge.label}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-bold text-zinc-100">
                    {meta.fullName}
                  </div>
                  <div className="text-xs text-zinc-400">{meta.description}</div>
                </div>
              </button>
            );
          })}

          {canDelete && (
            <button
              type="button"
              data-testid="delete-set-btn"
              onClick={() => {
                onDeleteSet();
                onClose();
              }}
              className="mt-3 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 text-sm font-semibold text-rose-300 active:bg-rose-500/20"
            >
              <Trash2 className="h-4 w-4" />
              <span>Eliminar esta serie</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
