import React from 'react';
import { interpolate, spring } from 'remotion';
import { FacelessCharacter } from '../components/FacelessCharacter';
import {
  SceneCharacterPose,
  ScenePropMotif,
  SceneVisualType,
} from '../projectSchema';
import { VIDEO_FPS } from '../timeline';

export interface AdaptiveStorySceneProps {
  visualType: SceneVisualType;
  localFrame: number;
  durationFrames: number;
  energy: number;
  accentHex: string;
  headline: string;
  sublabel?: string;
  characterPose?: SceneCharacterPose;
  propMotif?: ScenePropMotif;
  wearPeci?: boolean;
}

const INK = '#121216';

function buildStarburstPoints(spikes: number, outerR: number, innerR: number): string {
  const pts: string[] = [];
  for (let i = 0; i < spikes * 2; i++) {
    const angle = (i * Math.PI) / spikes - Math.PI / 2;
    const r = i % 2 === 0 ? outerR : innerR;
    pts.push(`${(Math.cos(angle) * r).toFixed(1)},${(Math.sin(angle) * r).toFixed(1)}`);
  }
  return pts.join(' ');
}

function resolveMotif(visualType: SceneVisualType, propMotif?: ScenePropMotif): ScenePropMotif {
  if (propMotif && propMotif !== 'auto') return propMotif;
  switch (visualType) {
    case 'dawn-journey':
      return 'sun-horizon';
    case 'knowledge-light':
      return 'books-knowledge';
    case 'heart-reflection':
      return 'heart-light';
    default:
      return 'pathway';
  }
}

function resolvePose(visualType: SceneVisualType, pose?: SceneCharacterPose): SceneCharacterPose {
  if (pose) return pose;
  switch (visualType) {
    case 'dawn-journey':
      return 'walking';
    case 'knowledge-light':
      return 'presenting';
    case 'heart-reflection':
      return 'praying';
    default:
      return 'standing-lookup';
  }
}

/**
 * Universal script-driven comic-book animated scene with strictly faceless
 * cel-shaded character (zero eyes, zero nose, zero mouth) and bold inked symbolic
 * motifs synchronized to voiceover energy and normalized scene progress.
 */
export const AdaptiveStoryScene: React.FC<AdaptiveStorySceneProps> = ({
  visualType,
  localFrame,
  durationFrames,
  energy,
  accentHex,
  headline,
  sublabel,
  characterPose,
  propMotif,
  wearPeci = true,
}) => {
  const safeDur = Math.max(1, durationFrames);
  const progress = interpolate(localFrame, [0, safeDur], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const enter = spring({
    frame: localFrame,
    fps: VIDEO_FPS,
    config: { damping: 14, stiffness: 150 },
  });

  const motif = resolveMotif(visualType, propMotif);
  const pose = resolvePose(visualType, characterPose);
  const pulse = 1 + energy * 0.11 + Math.sin(localFrame * 0.1) * 0.025;
  const floatY = Math.sin(localFrame * 0.06) * 11;

  const isWalking = pose === 'walking' || pose === 'carrying';
  const charX = isWalking
    ? interpolate(progress, [0, 1], [310, 680])
    : pose === 'presenting'
      ? 360
      : 540;
  const charY = 1125;

  const headlineScale = spring({
    frame: Math.max(0, localFrame - 4),
    fps: VIDEO_FPS,
    config: { damping: 14, stiffness: 180 },
  });

  const plaqueWidth = Math.min(720, Math.max(360, headline.length * 24 + 88));
  const burstPoints = buildStarburstPoints(14, 210 + energy * 32, 152 + energy * 14);

  return (
    <svg
      viewBox="0 0 1080 1920"
      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
    >
      {/* Comic Book Scene Caption Header Plaque */}
      <g transform={`translate(540, 395) scale(${headlineScale}) rotate(-1.5)`}>
        {sublabel && (
          <g transform="translate(0, -68)">
            <rect
              x={-155}
              y={-22}
              width={310}
              height={40}
              fill="#D93829"
              stroke={INK}
              strokeWidth={4}
            />
            <text
              x={0}
              y={6}
              textAnchor="middle"
              fill="#FFFDF5"
              fontFamily='"Plus Jakarta Sans", sans-serif'
              fontSize={20}
              fontWeight={800}
              letterSpacing="0.16em"
            >
              {sublabel.toUpperCase()}
            </text>
          </g>
        )}

        {/* Hard ink drop shadow */}
        <rect
          x={-plaqueWidth / 2 + 8}
          y={-34 + 8}
          width={plaqueWidth}
          height={82}
          fill={INK}
        />
        {/* Warm cream comic caption box */}
        <rect
          x={-plaqueWidth / 2}
          y={-34}
          width={plaqueWidth}
          height={82}
          fill="#FFFBF0"
          stroke={INK}
          strokeWidth={5}
        />
        <text
          x={0}
          y={22}
          textAnchor="middle"
          fill={INK}
          fontFamily='"Bangers", "Plus Jakarta Sans", sans-serif'
          fontSize={headline.length > 24 ? 42 : 52}
          letterSpacing="0.06em"
        >
          {headline.toUpperCase()}
        </text>
      </g>

      {/* Center Cel-Shaded Comic Symbolic Motif adapted to the script topic */}
      <g
        transform={`translate(${pose === 'presenting' ? 645 : 540}, ${765 + floatY}) scale(${enter})`}
      >
        {/* Voice-reactive comic action starburst backdrop */}
        <g transform={`rotate(${Math.floor(localFrame / 2) * 0.7})`}>
          <polygon
            points={burstPoints}
            fill="#FDE073"
            fillOpacity={0.28 + energy * 0.25}
            stroke={INK}
            strokeOpacity={0.65}
            strokeWidth={4}
            strokeLinejoin="round"
          />
        </g>

        {motif === 'sun-horizon' && (
          <g>
            {/* Comic radiant beams */}
            {Array.from({ length: 12 }, (_, i) => {
              const deg = i * 30 + Math.floor(localFrame / 2) * 0.8;
              return (
                <polygon
                  key={i}
                  points="-10,-100 10,-100 18,-178 -18,-178"
                  fill="#FDE073"
                  stroke={INK}
                  strokeWidth={3.5}
                  transform={`rotate(${deg})`}
                />
              );
            })}
            {/* Rising cel-shaded comic sun */}
            <g transform={`translate(0, ${interpolate(progress, [0, 1], [44, -22])}) scale(${pulse})`}>
              <circle cx={6} cy={6} r={84} fill={INK} />
              <circle cx={0} cy={0} r={84} fill="#F4B942" stroke={INK} strokeWidth={5.5} />
              <circle cx={-12} cy={-12} r={54} fill="#FFF2B8" />
            </g>
            {/* Inked mountain/dune foreground silhouette */}
            <path
              d="M -255 118 Q -110 42 0 92 Q 115 38 255 118 L 255 168 L -255 168 Z"
              fill="#263B59"
              stroke={INK}
              strokeWidth={5.5}
              strokeLinejoin="round"
            />
            <path
              d="M -255 138 Q -100 84 0 120 Q 120 82 255 138 L 255 168 L -255 168 Z"
              fill="#192840"
            />
          </g>
        )}

        {motif === 'books-knowledge' && (
          <g>
            {/* Comic light cone */}
            <polygon
              points="-135,-18 135,-18 210,-205 -210,-205"
              fill="#FDE073"
              fillOpacity={0.35 + energy * 0.25}
              stroke={INK}
              strokeWidth={3}
            />
            {/* Inked open graphic-novel book */}
            <path
              d="M -148 56 Q -72 16 0 44 Q 72 16 148 56 L 148 -42 Q 72 -76 0 -46 Q -72 -76 -148 -42 Z"
              fill={INK}
              transform="translate(8, 8)"
            />
            <path
              d="M -148 56 Q -72 16 0 44 Q 72 16 148 56 L 148 -42 Q 72 -76 0 -46 Q -72 -76 -148 -42 Z"
              fill="#FFFBF0"
              stroke={INK}
              strokeWidth={5.5}
              strokeLinejoin="round"
            />
            <path
              d="M -148 56 Q -72 16 0 44 L 0 -46 Q -72 -76 -148 -42 Z"
              fill="#EEDEC0"
              stroke={INK}
              strokeWidth={4}
            />
            {[-20, 2, 24].map((dy, i) => (
              <g key={i}>
                <line x1={-118} y1={dy} x2={-24} y2={dy - 6} stroke={INK} strokeWidth={3.5} strokeLinecap="round" />
                <line x1={24} y1={dy - 6} x2={118} y2={dy} stroke={INK} strokeWidth={3.5} strokeLinecap="round" />
              </g>
            ))}
            {/* Orbiting insight emblem */}
            <g transform={`translate(0, -116) rotate(${localFrame * 1.1})`}>
              <circle cx={0} cy={0} r={44} fill="#FDE073" stroke={INK} strokeWidth={4.5} />
              <polygon points="0,-24 7,-7 24,0 7,7 0,24 -7,7 -24,0 -7,-7" fill="#FFFDF5" stroke={INK} strokeWidth={2.5} />
            </g>
          </g>
        )}

        {motif === 'heart-light' && (
          <g>
            {/* Comic glowing lantern with bold black ink contours */}
            <circle cx={0} cy={0} r={146 + energy * 22} fill="#FDE073" fillOpacity={0.22} stroke={INK} strokeWidth={3.5} strokeDasharray="14 10" />
            <line x1={0} y1={-210} x2={0} y2={-104} stroke={INK} strokeWidth={6} />
            <path
              d="M -38 -104 L 38 -104 L 62 -56 L 46 70 L 0 100 L -46 70 L -62 -56 Z"
              fill={INK}
              transform="translate(8, 8)"
            />
            <path
              d="M -38 -104 L 38 -104 L 62 -56 L 46 70 L 0 100 L -46 70 L -62 -56 Z"
              fill="#274060"
              stroke={INK}
              strokeWidth={5.5}
              strokeLinejoin="round"
            />
            <polygon points="-40,-52 40,-52 32,56 0,76 -32,56" fill="#FDE073" stroke={INK} strokeWidth={4} />
            <path
              d="M 0 -38 C 22 -8 22 22 0 42 C -22 22 -22 -8 0 -38 Z"
              fill="#E85D3F"
              stroke={INK}
              strokeWidth={3.5}
            />
          </g>
        )}

        {motif === 'growth-tree' && (
          <g>
            <line
              x1={0}
              y1={134}
              x2={0}
              y2={interpolate(progress, [0, 1], [58, -42])}
              stroke="#6E472B"
              strokeWidth={18}
              strokeLinecap="round"
            />
            <line
              x1={0}
              y1={134}
              x2={0}
              y2={interpolate(progress, [0, 1], [58, -42])}
              stroke={INK}
              strokeWidth={4.5}
              strokeLinecap="round"
            />
            {[
              { cx: 0, cy: -86, r: 62, fill: '#3A9D78' },
              { cx: -70, cy: -52, r: 48, fill: '#2B7D60' },
              { cx: 70, cy: -56, r: 50, fill: '#4AB88D' },
              { cx: -34, cy: -116, r: 42, fill: '#4AB88D' },
              { cx: 38, cy: -110, r: 44, fill: '#3A9D78' },
            ].map((leaf, i) => {
              const grow = interpolate(progress, [0.1 * i, 0.35 + 0.1 * i], [0.25, 1], {
                extrapolateLeft: 'clamp',
                extrapolateRight: 'clamp',
              });
              return (
                <circle
                  key={i}
                  cx={leaf.cx}
                  cy={leaf.cy}
                  r={leaf.r * grow * (1 + energy * 0.06)}
                  fill={leaf.fill}
                  stroke={INK}
                  strokeWidth={5}
                />
              );
            })}
          </g>
        )}

        {motif === 'shield-compass' && (
          <g>
            <circle cx={8} cy={8} r={112} fill={INK} />
            <circle cx={0} cy={0} r={112} fill="#FFFBF0" stroke={INK} strokeWidth={6} />
            <circle cx={0} cy={0} r={90} fill="#254C73" stroke={INK} strokeWidth={4} />
            <g transform={`rotate(${Math.sin(localFrame * 0.06) * 20})`}>
              <polygon points="0,-78 20,0 0,78 -20,0" fill="#FFFDF5" stroke={INK} strokeWidth={4} />
              <polygon points="0,-78 20,0 0,-6 -20,0" fill="#D93829" stroke={INK} strokeWidth={4} />
            </g>
            <circle cx={0} cy={0} r={14} fill="#FDE073" stroke={INK} strokeWidth={4} />
          </g>
        )}

        {motif === 'mountain-peak' && (
          <g>
            <polygon points="-225,130 -40,-106 145,130" fill="#2A446B" stroke={INK} strokeWidth={5.5} strokeLinejoin="round" />
            <polygon points="-40,-106 -2,-46 -32,-38 -52,-54 -76,-36" fill="#FFFBF0" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
            <polygon points="-45,130 96,-52 230,130" fill="#1D314F" stroke={INK} strokeWidth={5.5} strokeLinejoin="round" />
            <g transform={`translate(-40, -145) scale(${pulse})`}>
              <polygon points="0,-28 8,-8 28,0 8,8 0,28 -8,8 -28,0 -8,-8" fill="#FDE073" stroke={INK} strokeWidth={3.5} />
            </g>
          </g>
        )}

        {motif === 'hourglass' && (
          <g>
            <rect x={-98} y={-150} width={196} height={18} rx={4} fill="#F4B942" stroke={INK} strokeWidth={5} />
            <rect x={-98} y={132} width={196} height={18} rx={4} fill="#F4B942" stroke={INK} strokeWidth={5} />
            <path
              d="M -72 -132 C -72 -44 -10 -16 -8 0 C -10 16 -72 44 -72 132 L 72 132 C 72 44 10 16 8 0 C 10 -16 72 -44 72 -132 Z"
              fill="#D9EEF7"
              fillOpacity={0.85}
              stroke={INK}
              strokeWidth={5.5}
            />
            <polygon points="-48,-94 48,-94 0,-10" fill="#F4B942" stroke={INK} strokeWidth={3.5} />
            <polygon points="0,36 -56,128 56,128" fill="#E39D2E" stroke={INK} strokeWidth={3.5} />
            <line
              x1={0}
              y1={-6}
              x2={0}
              y2={120}
              stroke="#D93829"
              strokeWidth={4.5}
              strokeDasharray="10 6"
              strokeDashoffset={-localFrame * 7}
            />
          </g>
        )}

        {motif === 'vault-wealth' && (
          <g>
            <rect x={-118} y={-130} width={248} height={272} rx={14} fill={INK} />
            <rect x={-126} y={-138} width={248} height={272} rx={14} fill="#5C6B7D" stroke={INK} strokeWidth={6} />
            <rect x={-96} y={-108} width={188} height={212} rx={8} fill="#7B8B9E" stroke={INK} strokeWidth={4.5} />
            <g transform={`rotate(${localFrame * 1.4})`}>
              <circle cx={0} cy={0} r={58} fill="none" stroke="#FDE073" strokeWidth={12} />
              <circle cx={0} cy={0} r={58} fill="none" stroke={INK} strokeWidth={4} />
              {[0, 90, 180, 270].map((deg) => (
                <line key={deg} x1={0} y1={0} x2={0} y2={-54} stroke={INK} strokeWidth={7} transform={`rotate(${deg})`} />
              ))}
            </g>
            <circle cx={0} cy={0} r={16} fill="#F4B942" stroke={INK} strokeWidth={4} />
          </g>
        )}

        {motif === 'clock-routine' && (
          <g>
            <circle cx={8} cy={8} r={130} fill={INK} />
            <circle cx={0} cy={0} r={130} fill="#FFFBF0" stroke={INK} strokeWidth={6} />
            <circle cx={0} cy={0} r={108} fill="#F7EEDB" stroke={INK} strokeWidth={3.5} />
            <line x1={0} y1={0} x2={0} y2={-88} stroke="#D93829" strokeWidth={7} strokeLinecap="round" transform={`rotate(${localFrame * 3.0})`} />
            <line x1={0} y1={0} x2={0} y2={-58} stroke={INK} strokeWidth={8} strokeLinecap="round" transform={`rotate(${localFrame * 0.5})`} />
            <circle cx={0} cy={0} r={12} fill="#F4B942" stroke={INK} strokeWidth={4} />
          </g>
        )}

        {motif === 'pathway' && (
          <g>
            <path
              d="M -240 165 Q -55 55 -18 -96 L 18 -96 Q 55 55 240 165 Z"
              fill="#F5D98E"
              stroke={INK}
              strokeWidth={5.5}
              strokeLinejoin="round"
            />
            <line
              x1={0}
              y1={-88}
              x2={0}
              y2={158}
              stroke={INK}
              strokeWidth={5}
              strokeDasharray="18 14"
              strokeDashoffset={localFrame * 5}
            />
            <circle cx={0} cy={-112} r={36 * pulse} fill="#FDE073" stroke={INK} strokeWidth={4.5} />
            <circle cx={0} cy={-112} r={14} fill="#FFFDF5" />
          </g>
        )}
      </g>

      {/* Bold cel-shaded comic ground strip */}
      <rect
        x={58}
        y={1268}
        width={964}
        height={600}
        fill="#22324A"
        stroke={INK}
        strokeWidth={6}
      />
      <line x1={58} y1={1294} x2={1022} y2={1294} stroke={INK} strokeOpacity={0.35} strokeWidth={4} />

      {/* Strictly Faceless Comic Character adapted to script action */}
      <g transform={`translate(${charX}, ${charY})`} opacity={enter}>
        <FacelessCharacter
          pose={pose}
          phase={localFrame * (isWalking ? 0.22 : 0.08)}
          facing={1}
          scale={1.34}
          wearPeci={wearPeci}
          accentHex={accentHex}
          tone={pose === 'empty-handed' ? 'ivory' : 'obsidian'}
        />
      </g>
    </svg>
  );
};
