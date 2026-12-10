import React from 'react';
import {
  getExerciseVisualInfo,
  type ExerciseIllustrationKind
} from '../../domain/exerciseVisuals';
import type { Exercise } from '../../domain/models';

interface ExerciseIllustrationProps {
  exercise: Pick<Exercise, 'id' | 'name' | 'muscleGroup' | 'equipment'>;
  variant?: 'hero' | 'thumb';
  className?: string;
}

const MUSCLE = '#3b82f6';
const MUSCLE_GLOW = '#60a5fa';
const BODY = '#94a3b8';
const BODY_DIM = '#475569';
const EQUIP = '#e2e8f0';
const EQUIP_ACCENT = '#64748b';
const ARROW = '#38bdf8';

function renderScene(kind: ExerciseIllustrationKind): React.ReactNode {
  switch (kind) {
    case 'bench_barbell':
      return (
        <g>
          {/* Banco plano */}
          <rect x="82" y="122" width="156" height="12" rx="4" fill={BODY_DIM} />
          <rect x="102" y="134" width="10" height="26" rx="3" fill={EQUIP_ACCENT} />
          <rect x="208" y="134" width="10" height="26" rx="3" fill={EQUIP_ACCENT} />
          {/* Cuerpo tumbado */}
          <circle cx="105" cy="108" r="12" fill={BODY} />
          <path d="M116 112 L182 112 L212 146 L224 146" stroke={BODY} strokeWidth="13" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          {/* Zona pectoral iluminada */}
          <ellipse cx="142" cy="110" rx="16" ry="8" fill={MUSCLE} />
          {/* Brazos empujando arriba */}
          <path d="M142 108 L142 62" stroke={BODY} strokeWidth="10" strokeLinecap="round" fill="none" />
          {/* Barra y discos */}
          <line x1="78" y1="60" x2="208" y2="60" stroke={EQUIP} strokeWidth="5" strokeLinecap="round" />
          <rect x="86" y="42" width="10" height="36" rx="3" fill={MUSCLE_GLOW} />
          <rect x="190" y="42" width="10" height="36" rx="3" fill={MUSCLE_GLOW} />
          {/* Flecha de empuje */}
          <path d="M242 84 L242 48 M235 55 L242 46 L249 55" stroke={ARROW} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </g>
      );

    case 'bench_dumbbell':
      return (
        <g>
          <rect x="82" y="122" width="156" height="12" rx="4" fill={BODY_DIM} />
          <rect x="102" y="134" width="10" height="26" rx="3" fill={EQUIP_ACCENT} />
          <rect x="208" y="134" width="10" height="26" rx="3" fill={EQUIP_ACCENT} />
          <circle cx="105" cy="108" r="12" fill={BODY} />
          <path d="M116 112 L182 112 L212 146 L224 146" stroke={BODY} strokeWidth="13" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <ellipse cx="142" cy="110" rx="16" ry="8" fill={MUSCLE} />
          <path d="M136 106 L124 68 M148 106 L160 68" stroke={BODY} strokeWidth="9" strokeLinecap="round" fill="none" />
          {/* Mancuernas */}
          <rect x="112" y="58" width="24" height="10" rx="3" fill={MUSCLE_GLOW} />
          <rect x="148" y="58" width="24" height="10" rx="3" fill={MUSCLE_GLOW} />
          <path d="M242 86 L242 50 M235 57 L242 48 L249 57" stroke={ARROW} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </g>
      );

    case 'incline_barbell':
      return (
        <g>
          {/* Banco inclinado */}
          <path d="M88 86 L154 128 L206 128" stroke={BODY_DIM} strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <rect x="148" y="132" width="10" height="28" rx="3" fill={EQUIP_ACCENT} />
          <rect x="194" y="132" width="10" height="28" rx="3" fill={EQUIP_ACCENT} />
          {/* Atleta inclinado */}
          <circle cx="102" cy="70" r="12" fill={BODY} />
          <path d="M110 82 L152 118 L194 118 L212 152" stroke={BODY} strokeWidth="13" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <ellipse cx="128" cy="94" rx="14" ry="8" transform="rotate(36 128 94)" fill={MUSCLE} />
          <path d="M130 92 L138 46" stroke={BODY} strokeWidth="9" strokeLinecap="round" fill="none" />
          <line x1="88" y1="44" x2="190" y2="44" stroke={EQUIP} strokeWidth="5" strokeLinecap="round" />
          <rect x="94" y="28" width="10" height="32" rx="3" fill={MUSCLE_GLOW} />
          <rect x="174" y="28" width="10" height="32" rx="3" fill={MUSCLE_GLOW} />
          <path d="M236 80 L236 44 M229 51 L236 42 L243 51" stroke={ARROW} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </g>
      );

    case 'chest_machine':
      return (
        <g>
          {/* Estructura máquina */}
          <rect x="96" y="34" width="14" height="126" rx="4" fill={BODY_DIM} />
          <rect x="86" y="152" width="140" height="8" rx="4" fill={EQUIP_ACCENT} />
          <rect x="116" y="114" width="44" height="10" rx="4" fill={BODY_DIM} />
          {/* Persona sentada */}
          <circle cx="136" cy="54" r="12" fill={BODY} />
          <path d="M132 68 L132 114 L172 114 L178 152" stroke={BODY} strokeWidth="13" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <ellipse cx="144" cy="84" rx="12" ry="10" fill={MUSCLE} />
          {/* Brazos y palanca */}
          <path d="M142 78 L194 78" stroke={BODY} strokeWidth="9" strokeLinecap="round" fill="none" />
          <path d="M194 52 L194 102" stroke={EQUIP} strokeWidth="6" strokeLinecap="round" fill="none" />
          <circle cx="194" cy="78" r="7" fill={MUSCLE_GLOW} />
          <path d="M210 78 L244 78 M236 71 L245 78 L236 85" stroke={ARROW} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </g>
      );

    case 'cable_fly':
      return (
        <g>
          {/* Torres de poleas */}
          <rect x="52" y="24" width="12" height="136" rx="3" fill={BODY_DIM} />
          <rect x="256" y="24" width="12" height="136" rx="3" fill={BODY_DIM} />
          <line x1="64" y1="42" x2="120" y2="90" stroke={EQUIP_ACCENT} strokeWidth="2.5" strokeDasharray="4 3" />
          <line x1="256" y1="42" x2="200" y2="90" stroke={EQUIP_ACCENT} strokeWidth="2.5" strokeDasharray="4 3" />
          {/* Atleta centro */}
          <circle cx="160" cy="48" r="12" fill={BODY} />
          <path d="M160 62 L160 112 M160 112 L144 156 M160 112 L176 156" stroke={BODY} strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <rect x="144" y="68" width="32" height="18" rx="6" fill={MUSCLE} />
          <path d="M146 72 L120 90 M174 72 L200 90" stroke={BODY} strokeWidth="8" strokeLinecap="round" fill="none" />
          <circle cx="120" cy="90" r="5" fill={MUSCLE_GLOW} />
          <circle cx="200" cy="90" r="5" fill={MUSCLE_GLOW} />
          <path d="M118 108 Q160 124 202 108" stroke={ARROW} strokeWidth="3" strokeLinecap="round" fill="none" />
        </g>
      );

    case 'dumbbell_fly':
      return (
        <g>
          <rect x="82" y="124" width="156" height="12" rx="4" fill={BODY_DIM} />
          <rect x="102" y="136" width="10" height="24" rx="3" fill={EQUIP_ACCENT} />
          <rect x="208" y="136" width="10" height="24" rx="3" fill={EQUIP_ACCENT} />
          <circle cx="105" cy="110" r="12" fill={BODY} />
          <path d="M116 114 L182 114 L212 146" stroke={BODY} strokeWidth="13" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <ellipse cx="142" cy="112" rx="16" ry="8" fill={MUSCLE} />
          {/* Brazos abiertos en arco */}
          <path d="M142 108 Q118 76 106 58 M142 108 Q168 76 180 58" stroke={BODY} strokeWidth="8" strokeLinecap="round" fill="none" />
          <rect x="96" y="48" width="20" height="10" rx="3" fill={MUSCLE_GLOW} />
          <rect x="170" y="48" width="20" height="10" rx="3" fill={MUSCLE_GLOW} />
          <path d="M116 44 Q143 32 170 44" stroke={ARROW} strokeWidth="3" strokeLinecap="round" fill="none" />
        </g>
      );

    case 'dip_bars':
      return (
        <g>
          <path d="M104 160 L104 82 L134 82 M216 160 L216 82 L186 82" stroke={BODY_DIM} strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <circle cx="160" cy="44" r="12" fill={BODY} />
          <path d="M160 58 L160 110 L152 146" stroke={BODY} strokeWidth="13" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <rect x="148" y="66" width="24" height="18" rx="6" fill={MUSCLE} />
          <path d="M148 68 L130 82 M172 68 L190 82" stroke={BODY} strokeWidth="8" strokeLinecap="round" fill="none" />
          <path d="M236 62 L236 98 M229 90 L236 99 L243 90" stroke={ARROW} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </g>
      );

    case 'pushup':
      return (
        <g>
          <line x1="56" y1="146" x2="264" y2="146" stroke={BODY_DIM} strokeWidth="4" strokeLinecap="round" />
          <circle cx="224" cy="96" r="11" fill={BODY} />
          <path d="M74 140 L212 104" stroke={BODY} strokeWidth="13" strokeLinecap="round" fill="none" />
          <ellipse cx="192" cy="112" rx="14" ry="8" transform="rotate(-14 192 112)" fill={MUSCLE} />
          <path d="M202 108 L202 144" stroke={BODY} strokeWidth="9" strokeLinecap="round" fill="none" />
          <path d="M244 128 L244 92 M237 99 L244 90 L251 99" stroke={ARROW} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </g>
      );

    case 'pullup':
      return (
        <g>
          {/* Barra superior */}
          <line x1="74" y1="28" x2="246" y2="28" stroke={EQUIP} strokeWidth="6" strokeLinecap="round" />
          <circle cx="160" cy="64" r="12" fill={BODY} />
          <path d="M160 78 L160 128 L154 156" stroke={BODY} strokeWidth="13" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          {/* Dorsales iluminados */}
          <path d="M144 82 L176 82 L168 112 L152 112 Z" fill={MUSCLE} />
          {/* Brazos agarrando barra */}
          <path d="M146 82 L122 30 M174 82 L198 30" stroke={BODY} strokeWidth="8" strokeLinecap="round" fill="none" />
          <path d="M236 96 L236 58 M229 65 L236 56 L243 65" stroke={ARROW} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </g>
      );

    case 'lat_pulldown':
      return (
        <g>
          {/* Estructura polea */}
          <path d="M96 160 L96 24 L204 24" stroke={BODY_DIM} strokeWidth="8" strokeLinecap="round" fill="none" />
          <line x1="172" y1="26" x2="172" y2="54" stroke={EQUIP_ACCENT} strokeWidth="2.5" />
          <line x1="130" y1="54" x2="214" y2="54" stroke={EQUIP} strokeWidth="5" strokeLinecap="round" />
          {/* Asiento y atleta */}
          <rect x="148" y="120" width="44" height="10" rx="4" fill={BODY_DIM} />
          <circle cx="172" cy="76" r="11" fill={BODY} />
          <path d="M172 90 L172 122 L144 122 L140 156" stroke={BODY} strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <path d="M158 92 L186 92 L180 116 L164 116 Z" fill={MUSCLE} />
          <path d="M158 92 L138 56 M186 92 L206 56" stroke={BODY} strokeWidth="7.5" strokeLinecap="round" fill="none" />
          <path d="M238 54 L238 92 M231 85 L238 94 L245 85" stroke={ARROW} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </g>
      );

    case 'barbell_row':
      return (
        <g>
          {/* Atleta inclinado ~45° */}
          <circle cx="206" cy="64" r="12" fill={BODY} />
          <path d="M196 74 L138 100 L124 156" stroke={BODY} strokeWidth="13" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <path d="M156 156 L142 104" stroke={BODY} strokeWidth="12" strokeLinecap="round" fill="none" />
          {/* Espalda iluminada */}
          <ellipse cx="168" cy="84" rx="22" ry="9" transform="rotate(-24 168 84)" fill={MUSCLE} />
          {/* Brazos y barra */}
          <path d="M180 82 L180 128" stroke={BODY} strokeWidth="8.5" strokeLinecap="round" fill="none" />
          <line x1="126" y1="128" x2="236" y2="128" stroke={EQUIP} strokeWidth="5" strokeLinecap="round" />
          <circle cx="134" cy="128" r="16" fill={MUSCLE_GLOW} opacity="0.9" />
          <circle cx="228" cy="128" r="16" fill={MUSCLE_GLOW} opacity="0.9" />
          <path d="M254 124 L254 88 M247 95 L254 86 L261 95" stroke={ARROW} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </g>
      );

    case 'dumbbell_row':
      return (
        <g>
          {/* Banco */}
          <rect x="88" y="114" width="128" height="12" rx="4" fill={BODY_DIM} />
          <rect x="102" y="126" width="10" height="32" rx="3" fill={EQUIP_ACCENT} />
          <rect x="192" y="126" width="10" height="32" rx="3" fill={EQUIP_ACCENT} />
          {/* Persona apoyada */}
          <circle cx="204" cy="66" r="11" fill={BODY} />
          <path d="M194 74 L126 94 L118 114" stroke={BODY} strokeWidth="13" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <path d="M188 78 L188 114" stroke={BODY} strokeWidth="8" strokeLinecap="round" fill="none" />
          <path d="M126 96 L102 156" stroke={BODY} strokeWidth="11" strokeLinecap="round" fill="none" />
          <ellipse cx="164" cy="82" rx="20" ry="8" transform="rotate(-16 164 82)" fill={MUSCLE} />
          <path d="M168 86 L168 138" stroke={BODY} strokeWidth="8.5" strokeLinecap="round" fill="none" />
          <rect x="152" y="136" width="32" height="12" rx="4" fill={MUSCLE_GLOW} />
          <path d="M236 132 L236 96 M229 103 L236 94 L243 103" stroke={ARROW} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </g>
      );

    case 'seated_row':
      return (
        <g>
          <rect x="64" y="34" width="14" height="126" rx="4" fill={BODY_DIM} />
          <rect x="148" y="124" width="64" height="10" rx="4" fill={BODY_DIM} />
          <line x1="78" y1="92" x2="146" y2="92" stroke={EQUIP_ACCENT} strokeWidth="3" />
          {/* Persona sentada */}
          <circle cx="176" cy="54" r="12" fill={BODY} />
          <path d="M176 68 L176 122 L118 134" stroke={BODY} strokeWidth="13" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <rect x="164" y="72" width="22" height="28" rx="6" fill={MUSCLE} />
          <path d="M170 84 L132 92" stroke={BODY} strokeWidth="9" strokeLinecap="round" fill="none" />
          <rect x="124" y="84" width="12" height="18" rx="3" fill={MUSCLE_GLOW} />
          <path d="M128 66 L164 66 M156 59 L165 66 L156 73" stroke={ARROW} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </g>
      );

    case 'deadlift':
      return (
        <g>
          <circle cx="196" cy="58" r="12" fill={BODY} />
          <path d="M188 70 L142 104 L138 156" stroke={BODY} strokeWidth="13" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          {/* Barra pesada en el suelo/espinillas */}
          <path d="M180 78 L180 132" stroke={BODY} strokeWidth="8.5" strokeLinecap="round" fill="none" />
          <ellipse cx="164" cy="88" rx="22" ry="9" transform="rotate(-35 164 88)" fill={MUSCLE} />
          <ellipse cx="140" cy="124" rx="8" ry="18" fill={MUSCLE} />
          <line x1="112" y1="134" x2="236" y2="134" stroke={EQUIP} strokeWidth="5" strokeLinecap="round" />
          <circle cx="122" cy="134" r="20" fill={MUSCLE_GLOW} opacity="0.9" />
          <circle cx="226" cy="134" r="20" fill={MUSCLE_GLOW} opacity="0.9" />
          <path d="M254 118 L254 74 M247 81 L254 72 L261 81" stroke={ARROW} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </g>
      );

    case 'overhead_press':
      return (
        <g>
          <circle cx="160" cy="64" r="12" fill={BODY} />
          <path d="M160 78 L160 124 M160 124 L146 158 M160 124 L174 158" stroke={BODY} strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          {/* Hombros iluminados */}
          <circle cx="144" cy="82" r="9" fill={MUSCLE} />
          <circle cx="176" cy="82" r="9" fill={MUSCLE} />
          <path d="M144 82 L134 36 M176 82 L186 36" stroke={BODY} strokeWidth="8" strokeLinecap="round" fill="none" />
          <line x1="94" y1="36" x2="226" y2="36" stroke={EQUIP} strokeWidth="5" strokeLinecap="round" />
          <rect x="100" y="22" width="10" height="28" rx="3" fill={MUSCLE_GLOW} />
          <rect x="210" y="22" width="10" height="28" rx="3" fill={MUSCLE_GLOW} />
          <path d="M244 86 L244 46 M237 53 L244 44 L251 53" stroke={ARROW} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </g>
      );

    case 'lateral_raise':
      return (
        <g>
          <circle cx="160" cy="48" r="12" fill={BODY} />
          <path d="M160 62 L160 116 M160 116 L146 158 M160 116 L174 158" stroke={BODY} strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <circle cx="144" cy="68" r="9" fill={MUSCLE} />
          <circle cx="176" cy="68" r="9" fill={MUSCLE} />
          <path d="M144 68 L94 74 M176 68 L226 74" stroke={BODY} strokeWidth="8" strokeLinecap="round" fill="none" />
          <rect x="82" y="68" width="18" height="12" rx="3" fill={MUSCLE_GLOW} />
          <rect x="220" y="68" width="18" height="12" rx="3" fill={MUSCLE_GLOW} />
          <path d="M98 106 Q86 88 94 60" stroke={ARROW} strokeWidth="3" strokeLinecap="round" fill="none" />
          <path d="M222 106 Q234 88 226 60" stroke={ARROW} strokeWidth="3" strokeLinecap="round" fill="none" />
        </g>
      );

    case 'rear_delt':
      return (
        <g>
          <circle cx="196" cy="66" r="12" fill={BODY} />
          <path d="M188 78 L138 106 L132 156" stroke={BODY} strokeWidth="13" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <circle cx="174" cy="80" r="10" fill={MUSCLE} />
          <path d="M174 82 L214 54 M174 82 L134 54" stroke={BODY} strokeWidth="8" strokeLinecap="round" fill="none" />
          <rect x="206" y="46" width="18" height="10" rx="3" fill={MUSCLE_GLOW} />
          <rect x="124" y="46" width="18" height="10" rx="3" fill={MUSCLE_GLOW} />
          <path d="M174 40 L216 40" stroke={ARROW} strokeWidth="3" strokeLinecap="round" fill="none" />
        </g>
      );

    case 'squat':
      return (
        <g>
          {/* Rack / Barra sobre espalda */}
          <circle cx="164" cy="48" r="12" fill={BODY} />
          <line x1="88" y1="62" x2="232" y2="62" stroke={EQUIP} strokeWidth="5" strokeLinecap="round" />
          <rect x="94" y="44" width="12" height="36" rx="3" fill={MUSCLE_GLOW} />
          <rect x="214" y="44" width="12" height="36" rx="3" fill={MUSCLE_GLOW} />
          {/* Piernas en flexión de sentadilla */}
          <path d="M162 62 L144 106 L184 122 L166 158" stroke={BODY} strokeWidth="13" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          {/* Cuádriceps iluminado */}
          <ellipse cx="164" cy="114" rx="18" ry="8" transform="rotate(20 164 114)" fill={MUSCLE} />
          <path d="M248 76 L248 118 M241 110 L248 119 L255 110" stroke={ARROW} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </g>
      );

    case 'leg_press':
      return (
        <g>
          {/* Respaldo y plataforma inclinada */}
          <path d="M74 96 L112 134 L154 134" stroke={BODY_DIM} strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <line x1="210" y1="40" x2="246" y2="86" stroke={EQUIP} strokeWidth="8" strokeLinecap="round" />
          <circle cx="96" cy="76" r="12" fill={BODY} />
          <path d="M106 88 L134 122 L180 88 L224 64" stroke={BODY} strokeWidth="13" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <ellipse cx="160" cy="102" rx="20" ry="9" transform="rotate(-36 160 102)" fill={MUSCLE} />
          <rect x="228" y="34" width="18" height="22" rx="4" fill={MUSCLE_GLOW} />
          <path d="M174 62 L206 40 M197 38 L207 39 L204 49" stroke={ARROW} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </g>
      );

    case 'lunge_split':
      return (
        <g>
          <circle cx="156" cy="44" r="12" fill={BODY} />
          <path d="M156 58 L156 96" stroke={BODY} strokeWidth="13" strokeLinecap="round" fill="none" />
          {/* Pierna adelantada + pierna trasera */}
          <path d="M156 96 L196 112 L196 156" stroke={BODY} strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <path d="M156 96 L116 128 L104 148" stroke={BODY} strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <ellipse cx="176" cy="104" rx="16" ry="7" transform="rotate(22 176 104)" fill={MUSCLE} />
          {/* Mancuernas laterales */}
          <path d="M148 64 L138 102 M164 64 L174 102" stroke={BODY} strokeWidth="7.5" strokeLinecap="round" fill="none" />
          <rect x="128" y="100" width="20" height="9" rx="3" fill={MUSCLE_GLOW} />
          <rect x="164" y="100" width="20" height="9" rx="3" fill={MUSCLE_GLOW} />
          <path d="M236 74 L236 114 M229 107 L236 116 L243 107" stroke={ARROW} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </g>
      );

    case 'leg_extension':
      return (
        <g>
          <rect x="92" y="64" width="12" height="68" rx="4" fill={BODY_DIM} />
          <rect x="92" y="120" width="58" height="12" rx="4" fill={BODY_DIM} />
          <circle cx="116" cy="54" r="11" fill={BODY} />
          <path d="M114 68 L114 114 L162 114 L204 88" stroke={BODY} strokeWidth="13" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <ellipse cx="140" cy="112" rx="18" ry="8" fill={MUSCLE} />
          <circle cx="204" cy="96" r="8" fill={MUSCLE_GLOW} />
          <path d="M188 134 Q212 116 218 88 M210 94 L218 86 L224 96" stroke={ARROW} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </g>
      );

    case 'leg_curl':
      return (
        <g>
          <rect x="76" y="114" width="154" height="12" rx="4" fill={BODY_DIM} />
          <rect x="92" y="126" width="10" height="32" rx="3" fill={EQUIP_ACCENT} />
          <rect x="198" y="126" width="10" height="32" rx="3" fill={EQUIP_ACCENT} />
          <circle cx="96" cy="98" r="11" fill={BODY} />
          <path d="M108 104 L182 104 L168 62" stroke={BODY} strokeWidth="13" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <ellipse cx="152" cy="102" rx="20" ry="7.5" fill={MUSCLE} />
          <circle cx="164" cy="64" r="8" fill={MUSCLE_GLOW} />
          <path d="M214 102 Q208 72 184 58 M192 54 L182 58 L188 67" stroke={ARROW} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </g>
      );

    case 'hip_thrust':
      return (
        <g>
          {/* Banco apoyo escapular */}
          <rect x="68" y="106" width="44" height="52" rx="6" fill={BODY_DIM} />
          <circle cx="102" cy="78" r="11" fill={BODY} />
          <path d="M110 88 L158 88 L194 114 L194 156" stroke={BODY} strokeWidth="13" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          {/* Glúteo iluminado */}
          <ellipse cx="152" cy="94" rx="18" ry="11" fill={MUSCLE} />
          {/* Barra sobre cadera */}
          <line x1="156" y1="68" x2="156" y2="112" stroke={EQUIP} strokeWidth="5" strokeLinecap="round" />
          <circle cx="156" cy="116" r="16" fill={MUSCLE_GLOW} opacity="0.9" />
          <path d="M158 58 L158 34 M151 41 L158 32 L165 41" stroke={ARROW} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </g>
      );

    case 'bicep_curl':
      return (
        <g>
          <circle cx="160" cy="48" r="12" fill={BODY} />
          <path d="M160 62 L160 116 M160 116 L146 158 M160 116 L174 158" stroke={BODY} strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <path d="M144 68 L138 96 L114 76" stroke={BODY} strokeWidth="8.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <path d="M176 68 L182 96 L206 76" stroke={BODY} strokeWidth="8.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          {/* Bíceps iluminado */}
          <ellipse cx="139" cy="82" rx="6" ry="11" fill={MUSCLE} />
          <ellipse cx="181" cy="82" rx="6" ry="11" fill={MUSCLE} />
          <rect x="104" y="68" width="18" height="10" rx="3" fill={MUSCLE_GLOW} />
          <rect x="198" y="68" width="18" height="10" rx="3" fill={MUSCLE_GLOW} />
          <path d="M104 102 Q96 86 108 62" stroke={ARROW} strokeWidth="3" strokeLinecap="round" fill="none" />
          <path d="M216 102 Q224 86 212 62" stroke={ARROW} strokeWidth="3" strokeLinecap="round" fill="none" />
        </g>
      );

    case 'tricep_extension':
      return (
        <g>
          {/* Torre de polea */}
          <rect x="76" y="24" width="12" height="136" rx="3" fill={BODY_DIM} />
          <line x1="88" y1="36" x2="132" y2="96" stroke={EQUIP_ACCENT} strokeWidth="2.5" />
          <circle cx="168" cy="48" r="12" fill={BODY} />
          <path d="M168 62 L168 118 M168 118 L156 158 M168 118 L180 158" stroke={BODY} strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <path d="M158 68 L154 96 L128 98" stroke={BODY} strokeWidth="8.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <ellipse cx="155" cy="82" rx="6" ry="11" fill={MUSCLE} />
          <circle cx="128" cy="98" r="6" fill={MUSCLE_GLOW} />
          <path d="M114 96 L114 130 M107 122 L114 132 L121 122" stroke={ARROW} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </g>
      );

    case 'core_ab':
      return (
        <g>
          <line x1="60" y1="146" x2="260" y2="146" stroke={BODY_DIM} strokeWidth="4" strokeLinecap="round" />
          <circle cx="116" cy="64" r="11" fill={BODY} />
          <path d="M124 76 Q142 104 166 116 L216 140" stroke={BODY} strokeWidth="13" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <rect x="136" y="88" width="24" height="22" rx="6" transform="rotate(28 148 99)" fill={MUSCLE} />
          <path d="M126 76 L104 106" stroke={BODY} strokeWidth="8" strokeLinecap="round" fill="none" />
          <path d="M158 58 Q174 72 178 92 M171 86 L178 94 L184 85" stroke={ARROW} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </g>
      );

    case 'calf_raise':
      return (
        <g>
          {/* Escalón y máquina */}
          <rect x="128" y="146" width="64" height="14" rx="3" fill={BODY_DIM} />
          <circle cx="160" cy="40" r="12" fill={BODY} />
          <path d="M160 54 L160 106 M152 106 L152 146 M168 106 L168 146" stroke={BODY} strokeWidth="11" strokeLinecap="round" fill="none" />
          <ellipse cx="150" cy="128" rx="6" ry="12" fill={MUSCLE} />
          <ellipse cx="170" cy="128" rx="6" ry="12" fill={MUSCLE} />
          <path d="M222 142 L222 106 M215 113 L222 104 L229 113" stroke={ARROW} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </g>
      );

    case 'forearm_grip':
      return (
        <g>
          <rect x="86" y="114" width="148" height="12" rx="4" fill={BODY_DIM} />
          <circle cx="114" cy="54" r="11" fill={BODY} />
          <path d="M114 68 L114 114 L152 114 L158 154" stroke={BODY} strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <path d="M122 72 L144 96 L186 96" stroke={BODY} strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <rect x="152" y="90" width="28" height="11" rx="4" fill={MUSCLE} />
          <line x1="186" y1="80" x2="186" y2="112" stroke={EQUIP} strokeWidth="5" strokeLinecap="round" />
          <circle cx="186" cy="80" r="9" fill={MUSCLE_GLOW} />
          <circle cx="186" cy="112" r="9" fill={MUSCLE_GLOW} />
          <path d="M214 106 Q226 92 214 78" stroke={ARROW} strokeWidth="3" strokeLinecap="round" fill="none" />
        </g>
      );
  }
}

export const ExerciseIllustration: React.FC<ExerciseIllustrationProps> = ({
  exercise,
  variant = 'thumb',
  className = ''
}) => {
  const visual = getExerciseVisualInfo(exercise);
  const gradId = `ex-bg-${exercise.id.replace(/[^a-zA-Z0-9_-]/g, '')}-${variant}`;

  if (variant === 'thumb') {
    return (
      <div
        className={`flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-zinc-800 bg-zinc-950 ${className}`}
        aria-hidden="true"
      >
        <svg viewBox="30 16 260 150" className="h-full w-full">
          <defs>
            <radialGradient id={gradId} cx="50%" cy="45%" r="60%">
              <stop offset="0%" stopColor="#1e3a8a" stopOpacity="0.4" />
              <stop offset="100%" stopColor="#09090b" stopOpacity="1" />
            </radialGradient>
          </defs>
          <rect x="0" y="0" width="320" height="180" fill={`url(#${gradId})`} />
          {renderScene(visual.kind)}
        </svg>
      </div>
    );
  }

  return (
    <div
      data-testid="exercise-illustration-hero"
      className={`relative overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950 ${className}`}
    >
      <svg
        viewBox="0 0 320 180"
        role="img"
        aria-label={`Ilustración de ${exercise.name}: ${visual.movementLabel}`}
        className="h-44 w-full"
      >
        <defs>
          <radialGradient id={gradId} cx="50%" cy="42%" r="62%">
            <stop offset="0%" stopColor="#1d4ed8" stopOpacity="0.28" />
            <stop offset="70%" stopColor="#0f172a" stopOpacity="0.65" />
            <stop offset="100%" stopColor="#09090b" stopOpacity="1" />
          </radialGradient>
        </defs>
        <rect x="0" y="0" width="320" height="180" fill={`url(#${gradId})`} />
        {/* Rejilla técnica sutil estilo Hevy */}
        <line x1="20" y1="160" x2="300" y2="160" stroke="#1e293b" strokeWidth="1" />
        <line x1="20" y1="22" x2="300" y2="22" stroke="#1e293b" strokeWidth="0.75" strokeDasharray="3 4" />
        {renderScene(visual.kind)}
      </svg>

      <div className="flex items-center justify-between border-t border-zinc-800/80 bg-zinc-950/90 px-3 py-1.5 text-[11px]">
        <span className="font-semibold text-blue-300">{visual.movementLabel}</span>
        <span className="text-zinc-400">{exercise.equipment}</span>
      </div>
    </div>
  );
};
