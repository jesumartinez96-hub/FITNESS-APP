import React, { useState } from 'react';
import { getExerciseVisualInfo } from '../../domain/exerciseVisuals';
import type { EquipmentType, MuscleGroup } from '../../domain/models';
import { ExerciseIllustration } from './ExerciseIllustration';
import { MuscleMapSvg } from './MuscleMapSvg';

interface ExerciseVisualCardProps {
  exerciseId: string;
  name: string;
  muscleGroup: MuscleGroup;
  secondaryMuscles?: MuscleGroup[];
  equipment: EquipmentType;
}

export const ExerciseVisualCard: React.FC<ExerciseVisualCardProps> = ({
  exerciseId,
  name,
  muscleGroup,
  secondaryMuscles,
  equipment
}) => {
  const [activeTab, setActiveTab] = useState<'illustration' | 'muscles'>(
    'illustration'
  );

  const visual = getExerciseVisualInfo({
    id: exerciseId,
    muscleGroup,
    equipment
  });

  return (
    <div className="space-y-2.5 rounded-2xl border border-zinc-800 bg-zinc-950/60 p-3">
      {/* Selector segmentado estilo Hevy (>= 44px táctil, respuesta instantánea en WebKit) */}
      <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-zinc-900 p-1">
        <button
          type="button"
          data-testid="visual-tab-illustration"
          onClick={() => setActiveTab('illustration')}
          className={`min-h-11 rounded-lg text-xs font-bold ${
            activeTab === 'illustration'
              ? 'bg-blue-600 text-white shadow-sm'
              : 'text-zinc-400 active:text-zinc-200'
          }`}
        >
          Ilustración
        </button>
        <button
          type="button"
          data-testid="visual-tab-muscles"
          onClick={() => setActiveTab('muscles')}
          className={`min-h-11 rounded-lg text-xs font-bold ${
            activeTab === 'muscles'
              ? 'bg-blue-600 text-white shadow-sm'
              : 'text-zinc-400 active:text-zinc-200'
          }`}
        >
          Mapa muscular
        </button>
      </div>

      {activeTab === 'illustration' ? (
        <ExerciseIllustration
          exercise={{
            id: exerciseId,
            name: name || 'Nuevo ejercicio',
            muscleGroup,
            secondaryMuscles,
            equipment
          }}
          variant="hero"
        />
      ) : (
        <MuscleMapSvg
          primaryMuscle={muscleGroup}
          secondaryMuscles={secondaryMuscles}
        />
      )}

      {/* Consejo técnico breve */}
      <p className="rounded-xl border border-zinc-800/80 bg-zinc-900/70 px-3 py-2 text-xs leading-relaxed text-zinc-300">
        <span className="font-semibold text-red-400">Técnica: </span>
        {visual.cue}
      </p>
    </div>
  );
};
