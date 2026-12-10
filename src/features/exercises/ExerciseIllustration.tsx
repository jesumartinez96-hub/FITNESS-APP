import React, { useEffect, useState } from 'react';
import {
  getExerciseVisualInfo,
  resolveExerciseImageUrl
} from '../../domain/exerciseVisuals';
import type { Exercise } from '../../domain/models';
import { MuscleMapSvg } from './MuscleMapSvg';

interface ExerciseIllustrationProps {
  exercise: Pick<
    Exercise,
    'id' | 'name' | 'muscleGroup' | 'secondaryMuscles' | 'equipment'
  >;
  variant?: 'hero' | 'thumb';
  className?: string;
}

export const ExerciseIllustration: React.FC<ExerciseIllustrationProps> = ({
  exercise,
  variant = 'thumb',
  className = ''
}) => {
  const visual = getExerciseVisualInfo(exercise);
  const imageUrl = resolveExerciseImageUrl(visual.imageFile);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [imageUrl]);

  if (variant === 'thumb') {
    return (
      <div
        className={`flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-zinc-700/70 bg-white p-0.5 ${className}`}
        aria-hidden="true"
      >
        {!imgFailed ? (
          <img
            src={imageUrl}
            alt=""
            loading="lazy"
            decoding="async"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-contain"
          />
        ) : (
          <span className="text-[10px] font-bold text-red-600">
            {exercise.muscleGroup.slice(0, 3).toUpperCase()}
          </span>
        )}
      </div>
    );
  }

  if (imgFailed) {
    return (
      <MuscleMapSvg
        primaryMuscle={exercise.muscleGroup}
        secondaryMuscles={exercise.secondaryMuscles}
      />
    );
  }

  return (
    <div
      data-testid="exercise-illustration-hero"
      className={`overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950 ${className}`}
    >
      {/* Tarjeta blanca limpia estilo Hevy para máximo contraste del cuerpo gris y músculos rojos */}
      <div className="flex h-52 w-full items-center justify-center bg-white p-3">
        <img
          data-testid="exercise-illustration-img"
          src={imageUrl}
          alt={`Ilustración anatómica de ${exercise.name} (${exercise.muscleGroup})`}
          decoding="async"
          onError={() => setImgFailed(true)}
          className="h-full max-h-48 w-auto object-contain"
        />
      </div>

      <div className="flex items-center justify-between gap-2 border-t border-zinc-800/80 bg-zinc-950/95 px-3 py-2 text-[11px]">
        <span className="inline-flex items-center gap-1.5 font-semibold text-zinc-100">
          <span className="h-2 w-2 rounded-full bg-red-600" />
          <span>{visual.movementLabel}</span>
        </span>
        <span className="shrink-0 text-zinc-400">{exercise.equipment}</span>
      </div>
    </div>
  );
};
