import React from 'react';

export type CharacterPose =
  | 'standing-lookup'
  | 'walking'
  | 'carrying'
  | 'pushing'
  | 'graduating'
  | 'empty-handed'
  | 'praying'
  | 'presenting';

export interface FacelessCharacterProps {
  pose: CharacterPose;
  /** Animation phase in radians for smooth walking/breathing cycles */
  phase?: number;
  /** Horizontal facing direction: 1 = right, -1 = left */
  facing?: 1 | -1;
  /** Scale multiplier */
  scale?: number;
  /** Whether to show a minimalist peci cap on the smooth blank head */
  wearPeci?: boolean;
  /** Whether to show a briefcase when walking */
  holdBriefcase?: boolean;
  /** Garment palette theme */
  tone?: 'obsidian' | 'twilight' | 'ivory';
  /** Accent hex color for rim/trim highlights */
  accentHex?: string;
  /** Opacity 0..1 */
  opacity?: number;
}

const INK = '#121216';

/**
 * Strictly faceless comic-book inked & cel-shaded vector character.
 * Contains ZERO eyes, ZERO eyebrows, ZERO mouth, ZERO nose, and ZERO facial markings.
 * Expressiveness is achieved solely through comic-book posture, inked cel-shading,
 * cross-hatching, dynamic gesture, and comic action lines.
 */
export const FacelessCharacter: React.FC<FacelessCharacterProps> = ({
  pose,
  phase = 0,
  facing = 1,
  scale = 1,
  wearPeci = false,
  holdBriefcase = false,
  tone = 'obsidian',
  accentHex = '#D4A853',
  opacity = 1,
}) => {
  const palette =
    tone === 'ivory'
      ? {
          head: '#F5E7CE',
          headShade: '#DFC9A4',
          headHighlight: '#FFFBF0',
          garment: '#F4EDE0',
          garmentShadow: '#D7CAB5',
          trousers: '#C4B69F',
          shoe: '#262933',
          accent: accentHex,
        }
      : tone === 'twilight'
        ? {
            head: '#E8D5B8',
            headShade: '#C8B08E',
            headHighlight: '#FFF6E4',
            garment: '#2B5B7A',
            garmentShadow: '#1B3C52',
            trousers: '#1B2434',
            shoe: '#151821',
            accent: accentHex,
          }
        : {
            head: '#ECD8BC',
            headShade: '#CCB28D',
            headHighlight: '#FFF8EA',
            garment: '#2A4365',
            garmentShadow: '#1A2D46',
            trousers: '#1D2230',
            shoe: '#14171F',
            accent: accentHex,
          };

  // Slight comic-book stepped stride feel
  const stride = Math.sin(phase);
  const breathe = Math.sin(phase * 0.5) * 2.2;
  const gentleGesture = Math.sin(phase * 0.7) * 6;

  const isWalking = pose === 'walking' || pose === 'carrying';
  const leftLegAngle = isWalking ? stride * 26 : pose === 'pushing' ? -26 : 0;
  const rightLegAngle = isWalking ? -stride * 26 : pose === 'pushing' ? 28 : 0;

  const torsoTilt =
    pose === 'pushing'
      ? 23
      : pose === 'carrying'
        ? -6
        : pose === 'walking'
          ? 5
          : pose === 'standing-lookup'
            ? -4
            : pose === 'praying'
              ? 6
              : pose === 'presenting'
                ? -3
                : 0;

  const headTilt =
    pose === 'standing-lookup'
      ? -15
      : pose === 'pushing'
        ? 15
        : pose === 'empty-handed'
          ? -6
          : pose === 'praying'
            ? 8
            : pose === 'presenting'
              ? -4
              : 0;

  const leftArmAngle =
    pose === 'walking'
      ? -stride * 24
      : pose === 'carrying'
        ? -48
        : pose === 'pushing'
          ? -80
          : pose === 'graduating'
            ? -38
            : pose === 'empty-handed'
              ? -36
              : pose === 'praying'
                ? -56 + gentleGesture * 0.4
                : pose === 'presenting'
                  ? -14
                  : -10;

  const rightArmAngle =
    pose === 'walking'
      ? holdBriefcase
        ? 8 + stride * 7
        : stride * 24
      : pose === 'carrying'
        ? -38
        : pose === 'pushing'
          ? -66
          : pose === 'graduating'
            ? 14
            : pose === 'empty-handed'
              ? 36
              : pose === 'praying'
                ? -44 - gentleGesture * 0.4
                : pose === 'presenting'
                  ? -62 + gentleGesture
                  : 12;

  return (
    <g
      transform={`scale(${facing * scale}, ${scale})`}
      opacity={opacity}
      data-character-faceless="true"
    >
      {/* Crisp graphic-novel ink cast shadow on ground */}
      <ellipse cx={6} cy={149} rx={48} ry={11} fill={INK} opacity={0.48} />

      {/* Dynamic comic motion ticks behind heels when walking */}
      {isWalking && Math.abs(stride) > 0.35 && (
        <g opacity={0.7}>
          <line x1={-46} y1={134} x2={-72} y2={134} stroke={INK} strokeWidth={3.5} strokeLinecap="round" />
          <line x1={-42} y1={144} x2={-62} y2={144} stroke={INK} strokeWidth={2.5} strokeLinecap="round" />
        </g>
      )}

      {/* Back leg */}
      <g transform={`translate(-6, 56) rotate(${leftLegAngle})`}>
        <path
          d="M -11 0 L 11 0 L 14 84 C 14 89 8 92 2 92 L -6 92 C -11 92 -14 88 -13 83 Z"
          fill={palette.trousers}
          stroke={INK}
          strokeWidth={4.2}
          strokeLinejoin="round"
        />
        {/* Shoe */}
        <path
          d="M -13 85 L 18 85 C 24 85 27 90 24 95 L -13 95 Z"
          fill={palette.shoe}
          stroke={INK}
          strokeWidth={4}
          strokeLinejoin="round"
        />
      </g>

      {/* Front leg */}
      <g transform={`translate(8, 56) rotate(${rightLegAngle})`}>
        <path
          d="M -11 0 L 11 0 L 14 84 C 14 89 8 92 2 92 L -6 92 C -11 92 -14 88 -13 83 Z"
          fill={palette.garmentShadow}
          stroke={INK}
          strokeWidth={4.2}
          strokeLinejoin="round"
        />
        {/* Cel-shaded trouser crease highlight */}
        <line x1={2} y1={16} x2={4} y2={70} stroke="#FFF7E6" strokeOpacity={0.22} strokeWidth={2.5} strokeLinecap="round" />
        {/* Shoe */}
        <path
          d="M -13 85 L 20 85 C 26 85 29 90 26 95 L -13 95 Z"
          fill={palette.shoe}
          stroke={INK}
          strokeWidth={4}
          strokeLinejoin="round"
        />
      </g>

      {/* Upper body group (torso, arms, smooth blank cel-shaded head) */}
      <g transform={`translate(0, ${52 + breathe}) rotate(${torsoTilt})`}>
        {/* Back arm */}
        <g transform={`translate(-16, -78) rotate(${leftArmAngle})`}>
          <path
            d="M -9 0 C -10 -7 9 -7 10 0 L 13 64 C 13 70 5 74 0 74 C -6 74 -12 70 -12 64 Z"
            fill={palette.garmentShadow}
            stroke={INK}
            strokeWidth={4}
            strokeLinejoin="round"
          />
          {/* Smooth comic silhouette hand */}
          <circle cx={0} cy={75} r={8.5} fill={palette.headShade} stroke={INK} strokeWidth={3.6} />
        </g>

        {/* Torso / inked comic tunic or robe with cel-shaded shadow side */}
        {pose === 'empty-handed' ? (
          <g>
            <path
              d="M -27 -88 C -18 -99 18 -99 27 -88 L 38 16 C 39 24 31 31 22 31 L -22 31 C -31 31 -39 24 -38 16 Z"
              fill={palette.garment}
              stroke={INK}
              strokeWidth={4.5}
              strokeLinejoin="round"
            />
            {/* Stepped cel-shadow half on left */}
            <path
              d="M -27 -88 C -18 -99 -4 -98 -4 -95 L -8 31 L -22 31 C -31 31 -39 24 -38 16 Z"
              fill={palette.garmentShadow}
              opacity={0.75}
            />
          </g>
        ) : (
          <g>
            <path
              d="M -26 -88 C -17 -99 17 -99 26 -88 L 31 8 C 31 16 24 23 16 23 L -16 23 C -24 23 -31 16 -31 8 Z"
              fill={palette.garment}
              stroke={INK}
              strokeWidth={4.5}
              strokeLinejoin="round"
            />
            {/* Stepped cel-shadow half on left */}
            <path
              d="M -26 -88 C -18 -98 -5 -97 -5 -94 L -9 23 L -16 23 C -24 23 -31 16 -31 8 Z"
              fill={palette.garmentShadow}
              opacity={0.85}
            />
            {/* Comic ink cross-hatching lines on shaded torso edge */}
            <g stroke={INK} strokeOpacity={0.35} strokeWidth={2} strokeLinecap="round">
              <line x1={-24} y1={-40} x2={-14} y2={-46} />
              <line x1={-25} y1={-28} x2={-14} y2={-34} />
              <line x1={-26} y1={-16} x2={-15} y2={-22} />
            </g>
          </g>
        )}

        {/* Crisp comic collar placket & button seam (garment detail, zero facial markings) */}
        <path
          d="M -10 -94 L 0 -76 L 10 -94"
          fill="none"
          stroke={INK}
          strokeWidth={3.5}
          strokeLinejoin="round"
        />
        <line
          x1={0}
          y1={-76}
          x2={0}
          y2={-36}
          stroke={palette.accent}
          strokeWidth={3.5}
          strokeLinecap="round"
        />

        {/* Neck */}
        <rect
          x={-9}
          y={-108}
          width={18}
          height={20}
          rx={6}
          fill={palette.headShade}
          stroke={INK}
          strokeWidth={3.8}
        />

        {/* HEAD — 100% BLANK SMOOTH CEL-SHADED SILHOUETTE (ZERO EYES, ZERO NOSE, ZERO MOUTH) */}
        <g transform={`translate(0, -125) rotate(${headTilt})`}>
          {/* Base smooth blank head */}
          <ellipse
            cx={0}
            cy={0}
            rx={23}
            ry={26}
            fill={palette.head}
            stroke={INK}
            strokeWidth={4.5}
          />
          {/* Cel-shaded side shadow plane on left edge of blank head (no facial features!) */}
          <path
            d="M -6 -25 A 23 26 0 0 0 -6 25 C -14 14 -14 -14 -6 -25 Z"
            fill={palette.headShade}
          />
          {/* Crisp comic highlight rim along right edge of blank silhouette */}
          <path
            d="M 11 -19 C 19 -11 20 6 12 17"
            fill="none"
            stroke={palette.headHighlight}
            strokeOpacity={0.85}
            strokeWidth={3.2}
            strokeLinecap="round"
          />

          {/* Optional minimalist comic-inked peci cap */}
          {wearPeci && pose !== 'graduating' && (
            <path
              d="M -22 -10 C -22 -28 22 -28 22 -10 L 23 -3 C 10 -8 -10 -8 -23 -3 Z"
              fill="#191D28"
              stroke={INK}
              strokeWidth={4}
              strokeLinejoin="round"
            />
          )}

          {/* Optional graduation mortarboard toga cap (head stays 100% blank) */}
          {pose === 'graduating' && (
            <g transform="translate(0, -23)">
              <polygon
                points="-38,0 0,-15 38,0 0,13"
                fill="#1C2334"
                stroke={INK}
                strokeWidth={4}
                strokeLinejoin="round"
              />
              <path
                d="M -18 4 L -18 15 C -8 19 8 19 18 15 L 18 4 Z"
                fill="#141925"
                stroke={INK}
                strokeWidth={3.5}
              />
              {/* Tassel */}
              <path
                d="M 0 -2 L 30 4 L 33 25"
                fill="none"
                stroke="#F4B942"
                strokeWidth={4}
                strokeLinecap="round"
              />
              <circle cx={33} cy={27} r={5} fill="#F4B942" stroke={INK} strokeWidth={2.5} />
            </g>
          )}
        </g>

        {/* Front arm */}
        <g transform={`translate(16, -78) rotate(${rightArmAngle})`}>
          <path
            d="M -9 0 C -10 -7 9 -7 10 0 L 13 64 C 13 70 5 74 0 74 C -6 74 -12 70 -12 64 Z"
            fill={palette.garment}
            stroke={INK}
            strokeWidth={4.2}
            strokeLinejoin="round"
          />
          {/* Smooth silhouette hand */}
          <circle cx={0} cy={75} r={8.5} fill={palette.head} stroke={INK} strokeWidth={3.6} />

          {/* Comic-inked briefcase */}
          {holdBriefcase && pose === 'walking' && (
            <g transform="translate(-24, 78)">
              <path
                d="M 15 0 L 15 -8 C 15 -11 33 -11 33 -8 L 33 0"
                fill="none"
                stroke={INK}
                strokeWidth={4.5}
              />
              <rect
                x={0}
                y={0}
                width={48}
                height={34}
                rx={5}
                fill="#8B5A2B"
                stroke={INK}
                strokeWidth={4}
              />
              <line x1={0} y1={13} x2={48} y2={13} stroke={INK} strokeWidth={3} />
              <rect x={19} y={9} width={10} height={8} rx={1.5} fill="#FDE073" stroke={INK} strokeWidth={2.5} />
            </g>
          )}

          {/* Cel-shaded comic gold bars */}
          {pose === 'carrying' && (
            <g transform="translate(8, 52) rotate(36)">
              <polygon
                points="-24,13 -15,-7 25,-7 34,13"
                fill="#F4B942"
                stroke={INK}
                strokeWidth={3.8}
                strokeLinejoin="round"
              />
              <polygon
                points="-15,-5 -6,-22 27,-22 36,-5"
                fill="#FDE073"
                stroke={INK}
                strokeWidth={3.8}
                strokeLinejoin="round"
              />
              <line x1={-6} y1={-15} x2={16} y2={-15} stroke="#FFFDF5" strokeWidth={2.5} strokeLinecap="round" />
            </g>
          )}

          {/* Inked rolled diploma scroll */}
          {pose === 'graduating' && (
            <g transform="translate(-8, 66) rotate(-25)">
              <rect x={-21} y={-7} width={46} height={15} rx={5} fill="#FFF9EB" stroke={INK} strokeWidth={3.5} />
              <rect x={-2} y={-8} width={8} height={17} rx={1.5} fill="#D93829" stroke={INK} strokeWidth={2.5} />
            </g>
          )}
        </g>
      </g>
    </g>
  );
};
