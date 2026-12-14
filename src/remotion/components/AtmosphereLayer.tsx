import React from 'react';
import { interpolate } from 'remotion';
import { SceneBackdropMood } from '../projectSchema';

interface AtmosphereLayerProps {
  frame: number;
  energy: number;
  mood?: SceneBackdropMood;
  topColor?: string;
  midColor?: string;
  bottomColor?: string;
  paperColor?: string;
  accentHex?: string;
  showArch?: boolean;
}

interface ComicMoodPalette {
  skyTop: string;
  skyMid: string;
  skyBottom: string;
  burstColor: string;
  dotColor: string;
  paperColor: string;
}

const COMIC_MOOD_PALETTES: Record<SceneBackdropMood, ComicMoodPalette> = {
  'midnight-gold': {
    skyTop: '#162447',
    skyMid: '#243B6B',
    skyBottom: '#35507D',
    burstColor: '#F4B942',
    dotColor: '#0C1224',
    paperColor: '#F5EAD4',
  },
  'dawn-hope': {
    skyTop: '#B83B2A',
    skyMid: '#E07A38',
    skyBottom: '#F5C469',
    burstColor: '#FFF0B8',
    dotColor: '#4A1511',
    paperColor: '#F8EED8',
  },
  'emerald-calm': {
    skyTop: '#0F4C45',
    skyMid: '#1F7A6B',
    skyBottom: '#4AA88F',
    burstColor: '#F4E3B2',
    dotColor: '#092B27',
    paperColor: '#F4ECD8',
  },
  'crimson-urgency': {
    skyTop: '#6E1423',
    skyMid: '#A61C2E',
    skyBottom: '#D6453A',
    burstColor: '#FFD166',
    dotColor: '#360811',
    paperColor: '#F6EBD6',
  },
  'ocean-clarity': {
    skyTop: '#143D6B',
    skyMid: '#23649E',
    skyBottom: '#5FA3CC',
    burstColor: '#FFE599',
    dotColor: '#0B2340',
    paperColor: '#F5EEDB',
  },
};

const COMIC_STAR_SPARKS = [
  { x: 165, y: 310, s: 12, phase: 0.4 },
  { x: 895, y: 365, s: 14, phase: 1.7 },
  { x: 210, y: 690, s: 10, phase: 2.9 },
  { x: 870, y: 745, s: 13, phase: 0.9 },
  { x: 175, y: 1020, s: 11, phase: 4.1 },
  { x: 910, y: 1045, s: 12, phase: 2.1 },
];

/**
 * Vintage graphic-novel / comic book page canvas with:
 * - Warm newsprint paper gutter & crisp heavy India-ink panel frame
 * - Ben-Day halftone dot screen overlay
 * - Voice-energy-synchronized radial action sunburst & speed lines
 */
export const AtmosphereLayer: React.FC<AtmosphereLayerProps> = ({
  frame,
  energy,
  mood = 'midnight-gold',
  topColor,
  midColor,
  bottomColor,
  paperColor,
  accentHex = '#D4A853',
  showArch = true,
}) => {
  const palette = COMIC_MOOD_PALETTES[mood] ?? COMIC_MOOD_PALETTES['midnight-gold'];
  const resolvedTop = topColor ?? palette.skyTop;
  const resolvedMid = midColor ?? palette.skyMid;
  const resolvedBottom = bottomColor ?? palette.skyBottom;
  const resolvedPaper = paperColor ?? palette.paperColor;

  // Stepped comic-book animation cadence (feels like 12-15fps inked graphic novel motion!)
  const comicStep = Math.floor(frame / 2) * 2;
  const burstRot = comicStep * 0.18;
  const speedLineOpacity = interpolate(energy, [0.05, 0.9], [0.12, 0.42], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const rayPulse = 1 + energy * 0.12;

  const panelX = showArch ? 54 : 36;
  const panelY = showArch ? 96 : 36;
  const panelW = showArch ? 972 : 1008;
  const panelH = showArch ? 1728 : 1848;

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        backgroundColor: resolvedPaper,
        backgroundImage: 'radial-gradient(rgba(140, 122, 91, 0.14) 1px, transparent 1px)',
        backgroundSize: '14px 14px',
        pointerEvents: 'none',
      }}
    >
      {/* Fast CSS Ben-Day halftone dot screen clipped inside the comic panel */}
      <div
        style={{
          position: 'absolute',
          left: `${(panelX / 1080) * 100}%`,
          top: `${(panelY / 1920) * 100}%`,
          width: `${(panelW / 1080) * 100}%`,
          height: `${(panelH / 1920) * 100}%`,
          borderRadius: 12,
          overflow: 'hidden',
          background: `linear-gradient(180deg, ${resolvedTop} 0%, ${resolvedMid} 56%, ${resolvedBottom} 100%)`,
          boxShadow: '12px 12px 0 rgba(18, 18, 22, 0.92)',
        }}
      >
        <div
          style={{
            position: 'absolute',
            inset: 0,
            backgroundImage: `radial-gradient(${palette.dotColor} 2.4px, transparent 2.5px), radial-gradient(${palette.dotColor} 1.8px, transparent 1.9px)`,
            backgroundSize: '22px 22px',
            backgroundPosition: '0 0, 11px 11px',
            opacity: 0.2,
          }}
        />
      </div>

      <svg
        viewBox="0 0 1080 1920"
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          pointerEvents: 'none',
        }}
      >
        <defs>
          {/* Clip everything cleanly inside the main comic panel */}
          <clipPath id="comic-main-panel-clip">
            <rect x={panelX} y={panelY} width={panelW} height={panelH} rx={12} />
          </clipPath>
        </defs>

        {/* Inside the Comic Panel */}
        <g clipPath="url(#comic-main-panel-clip)">
          {/* Dynamic comic sunburst rays centered on scene action (voice-reactive!) */}
          <g
            transform={`translate(540, 740) rotate(${burstRot}) scale(${rayPulse})`}
            opacity={0.14 + energy * 0.16}
          >
            {Array.from({ length: 18 }, (_, i) => {
              const deg = i * 20;
              return (
                <polygon
                  key={i}
                  points="0,0 -26,-1250 26,-1250"
                  fill={i % 2 === 0 ? palette.burstColor : accentHex}
                  transform={`rotate(${deg})`}
                />
              );
            })}
          </g>

        {/* Crisp cel-shaded comic clouds drifting slowly across upper sky */}
        <g opacity={0.22} transform={`translate(${((frame * 0.4) % 240) - 120}, 0)`}>
          <path
            d="M 110 510 Q 140 465 190 475 Q 230 440 285 468 Q 335 465 348 510 Z"
            fill="#FFF7E6"
            stroke="#121216"
            strokeWidth={4}
          />
          <path
            d="M 740 460 Q 775 418 828 428 Q 875 395 928 424 Q 975 426 985 460 Z"
            fill="#FFF7E6"
            stroke="#121216"
            strokeWidth={4}
          />
        </g>

        {/* Radial ink speed lines around panel edges synchronized with audio energy */}
        <g transform="translate(540, 760)" opacity={speedLineOpacity}>
          {Array.from({ length: 24 }, (_, i) => {
            const deg = i * 15 + ((comicStep % 6) * 0.6);
            const innerR = 450 - energy * 85 + (i % 3) * 35;
            return (
              <line
                key={i}
                x1={0}
                y1={-innerR}
                x2={0}
                y2={-1100}
                stroke="#121216"
                strokeWidth={i % 2 === 0 ? 4.5 : 2.5}
                strokeLinecap="round"
                transform={`rotate(${deg})`}
              />
            );
          })}
        </g>

        {/* Crisp 4-point comic star sparkles */}
        {COMIC_STAR_SPARKS.map((sp, idx) => {
          const twinkle = 0.72 + 0.35 * Math.sin(comicStep * 0.08 + sp.phase) + energy * 0.25;
          const r = sp.s * twinkle;
          return (
            <g key={idx} transform={`translate(${sp.x}, ${sp.y})`} opacity={0.85}>
              <polygon
                points={`0,${-r} ${r * 0.3},${-r * 0.3} ${r},0 ${r * 0.3},${r * 0.3} 0,${r} ${-r * 0.3},${r * 0.3} ${-r},0 ${-r * 0.3},${-r * 0.3}`}
                fill="#FFF8DF"
                stroke="#121216"
                strokeWidth={2.5}
                strokeLinejoin="round"
              />
            </g>
          );
        })}

        {/* Inner white highlight trim just inside ink frame for classic comic print depth */}
        <rect
          x={panelX + 10}
          y={panelY + 10}
          width={panelW - 20}
          height={panelH - 20}
          rx={6}
          fill="none"
          stroke="#FFF7E6"
          strokeOpacity={0.28}
          strokeWidth={3}
        />
      </g>

      {/* Bold hand-inked outer Comic Panel Border */}
      <rect
        x={panelX}
        y={panelY}
        width={panelW}
        height={panelH}
        rx={12}
        fill="none"
        stroke="#121216"
        strokeWidth={10}
      />
      </svg>
    </div>
  );
};
