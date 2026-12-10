import React from 'react';
import type { MuscleGroup } from '../../domain/models';

interface MuscleMapSvgProps {
  primaryMuscle: MuscleGroup;
  secondaryMuscles?: MuscleGroup[];
}

const PRIMARY_FILL = '#3b82f6';
const SECONDARY_FILL = '#38bdf8';
const INACTIVE_FILL = '#1e293b';
const SILHOUETTE_STROKE = '#475569';

export const MuscleMapSvg: React.FC<MuscleMapSvgProps> = ({
  primaryMuscle,
  secondaryMuscles = []
}) => {
  const secondarySet = new Set<MuscleGroup>(secondaryMuscles);

  const getMuscleColor = (group: MuscleGroup): { fill: string; opacity: number } => {
    if (primaryMuscle === group) {
      return { fill: PRIMARY_FILL, opacity: 0.95 };
    }
    if (secondarySet.has(group)) {
      return { fill: SECONDARY_FILL, opacity: 0.55 };
    }
    return { fill: INACTIVE_FILL, opacity: 0.7 };
  };

  const chest = getMuscleColor('Pecho');
  const shoulders = getMuscleColor('Hombros');
  const biceps = getMuscleColor('Bíceps');
  const forearms = getMuscleColor('Antebrazo');
  const abs = getMuscleColor('Abdomen');
  const quads = getMuscleColor('Cuádriceps');
  const back = getMuscleColor('Espalda');
  const triceps = getMuscleColor('Tríceps');
  const hamGlutes = getMuscleColor('Isquios y Glúteo');
  const calves = getMuscleColor('Gemelos');

  return (
    <div
      data-testid="exercise-muscle-map"
      className="overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950"
    >
      <svg
        viewBox="0 0 320 180"
        role="img"
        aria-label={`Mapa muscular: principal ${primaryMuscle}`}
        className="h-44 w-full"
      >
        {/* Etiquetas Frontal / Posterior */}
        <text
          x="86"
          y="16"
          textAnchor="middle"
          fill="#94a3b8"
          fontSize="10"
          fontWeight="700"
        >
          FRONTAL
        </text>
        <text
          x="234"
          y="16"
          textAnchor="middle"
          fill="#94a3b8"
          fontSize="10"
          fontWeight="700"
        >
          POSTERIOR
        </text>

        {/* === VISTA FRONTAL (centro x = 86) === */}
        <circle cx="86" cy="34" r="10" fill="#0f172a" stroke={SILHOUETTE_STROKE} strokeWidth="1.5" />
        {/* Hombros frontales */}
        <ellipse cx="64" cy="54" rx="7" ry="6" fill={shoulders.fill} fillOpacity={shoulders.opacity} />
        <ellipse cx="108" cy="54" rx="7" ry="6" fill={shoulders.fill} fillOpacity={shoulders.opacity} />
        {/* Pecho */}
        <path d="M70 48 L102 48 L100 66 L86 64 L72 66 Z" fill={chest.fill} fillOpacity={chest.opacity} />
        {/* Bíceps */}
        <rect x="57" y="61" width="8" height="17" rx="4" fill={biceps.fill} fillOpacity={biceps.opacity} />
        <rect x="107" y="61" width="8" height="17" rx="4" fill={biceps.fill} fillOpacity={biceps.opacity} />
        {/* Antebrazo */}
        <rect x="55" y="80" width="7" height="19" rx="3.5" fill={forearms.fill} fillOpacity={forearms.opacity} />
        <rect x="110" y="80" width="7" height="19" rx="3.5" fill={forearms.fill} fillOpacity={forearms.opacity} />
        {/* Abdomen */}
        <rect x="75" y="68" width="22" height="28" rx="4" fill={abs.fill} fillOpacity={abs.opacity} />
        {/* Cuádriceps */}
        <path d="M71 100 L84 100 L82 136 L72 136 Z" fill={quads.fill} fillOpacity={quads.opacity} />
        <path d="M88 100 L101 100 L100 136 L90 136 Z" fill={quads.fill} fillOpacity={quads.opacity} />
        {/* Gemelos frontales (baja intensidad) */}
        <rect x="73" y="139" width="8" height="24" rx="4" fill={calves.fill} fillOpacity={calves.opacity * 0.7} />
        <rect x="91" y="139" width="8" height="24" rx="4" fill={calves.fill} fillOpacity={calves.opacity * 0.7} />

        {/* Separador central */}
        <line x1="160" y1="24" x2="160" y2="165" stroke="#1e293b" strokeWidth="1" strokeDasharray="3 4" />

        {/* === VISTA POSTERIOR (centro x = 234) === */}
        <circle cx="234" cy="34" r="10" fill="#0f172a" stroke={SILHOUETTE_STROKE} strokeWidth="1.5" />
        {/* Hombros posteriores */}
        <ellipse cx="212" cy="54" rx="7" ry="6" fill={shoulders.fill} fillOpacity={shoulders.opacity} />
        <ellipse cx="256" cy="54" rx="7" ry="6" fill={shoulders.fill} fillOpacity={shoulders.opacity} />
        {/* Espalda (dorsales y trapecio) */}
        <path d="M218 47 L250 47 L246 92 L222 92 Z" fill={back.fill} fillOpacity={back.opacity} />
        {/* Tríceps */}
        <rect x="205" y="61" width="8" height="17" rx="4" fill={triceps.fill} fillOpacity={triceps.opacity} />
        <rect x="255" y="61" width="8" height="17" rx="4" fill={triceps.fill} fillOpacity={triceps.opacity} />
        {/* Antebrazo posterior */}
        <rect x="203" y="80" width="7" height="19" rx="3.5" fill={forearms.fill} fillOpacity={forearms.opacity} />
        <rect x="258" y="80" width="7" height="19" rx="3.5" fill={forearms.fill} fillOpacity={forearms.opacity} />
        {/* Glúteos + Isquios */}
        <path d="M220 96 L248 96 L250 114 L218 114 Z" fill={hamGlutes.fill} fillOpacity={hamGlutes.opacity} />
        <rect x="220" y="116" width="12" height="21" rx="4" fill={hamGlutes.fill} fillOpacity={hamGlutes.opacity} />
        <rect x="236" y="116" width="12" height="21" rx="4" fill={hamGlutes.fill} fillOpacity={hamGlutes.opacity} />
        {/* Gemelos */}
        <rect x="221" y="139" width="9" height="25" rx="4.5" fill={calves.fill} fillOpacity={calves.opacity} />
        <rect x="238" y="139" width="9" height="25" rx="4.5" fill={calves.fill} fillOpacity={calves.opacity} />
      </svg>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-800/80 bg-zinc-950/90 px-3 py-1.5 text-[11px]">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5 text-zinc-200">
            <span className="h-2.5 w-2.5 rounded-full bg-blue-500" />
            Principal: {primaryMuscle}
          </span>
          {secondaryMuscles.length > 0 && (
            <span className="inline-flex items-center gap-1.5 text-zinc-400">
              <span className="h-2.5 w-2.5 rounded-full bg-sky-400/70" />
              Sec.: {secondaryMuscles.join(', ')}
            </span>
          )}
        </div>
      </div>
    </div>
  );
};
