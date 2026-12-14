import React from 'react';
import { AbsoluteFill, Img, interpolate, staticFile } from 'remotion';
import {
  KenBurnsMotion,
  SCENE_VISUAL_GRADES,
  SceneVisualGrade,
  VISUAL_MOOD_PRESETS,
  VisualMoodPreset,
} from '../comicPanels';

interface GraphicNovelPanelSceneProps {
  panelImageSrc: string;
  localFrame: number;
  durationFrames: number;
  energy: number;
  moodPreset: VisualMoodPreset;
  motion?: KenBurnsMotion;
  sceneGrade?: SceneVisualGrade;
  flipX?: boolean;
  focalX?: number;
  focalY?: number;
}

export function computeKenBurnsTransform(params: {
  progress: number;
  motion: KenBurnsMotion;
  focalX: number;
  focalY: number;
  energy: number;
}): { scale: number; txPct: number; tyPct: number } {
  const { progress, motion, focalX, focalY, energy } = params;
  // Smooth ease-in-out curve for cinematic 2.5D graphic novel drift
  const eased = progress * progress * (3 - 2 * progress);
  const pulse = energy * 0.014;
  const biasX = (0.5 - focalX) * 6;
  const biasY = (0.5 - focalY) * 6;

  switch (motion) {
    case 'zoom-out':
      return {
        scale: interpolate(eased, [0, 1], [1.16, 1.04]) + pulse,
        txPct: interpolate(eased, [0, 1], [biasX + 1.2, biasX - 1.2]),
        tyPct: interpolate(eased, [0, 1], [biasY - 1.0, biasY + 1.0]),
      };
    case 'pan-left':
      return {
        scale: interpolate(eased, [0, 1], [1.12, 1.15]) + pulse,
        txPct: interpolate(eased, [0, 1], [3.2, -3.2]) + biasX * 0.5,
        tyPct: interpolate(eased, [0, 1], [0.8, -0.8]) + biasY * 0.5,
      };
    case 'pan-right':
      return {
        scale: interpolate(eased, [0, 1], [1.12, 1.15]) + pulse,
        txPct: interpolate(eased, [0, 1], [-3.2, 3.2]) + biasX * 0.5,
        tyPct: interpolate(eased, [0, 1], [-0.6, 0.8]) + biasY * 0.5,
      };
    case 'tilt-up':
      return {
        scale: interpolate(eased, [0, 1], [1.13, 1.18]) + pulse,
        txPct: biasX * 0.4,
        tyPct: interpolate(eased, [0, 1], [3.2, -3.2]) + biasY * 0.4,
      };
    case 'dramatic-push':
      return {
        scale: interpolate(eased, [0, 1], [1.05, 1.21]) + pulse * 1.3,
        txPct: interpolate(eased, [0, 1], [biasX, biasX * 1.4]),
        tyPct: interpolate(eased, [0, 1], [1.5 + biasY, -1.8 + biasY]),
      };
    case 'zoom-in':
    default:
      return {
        scale: interpolate(eased, [0, 1], [1.04, 1.15]) + pulse,
        txPct: interpolate(eased, [0, 1], [-1.0 + biasX, 1.0 + biasX]),
        tyPct: interpolate(eased, [0, 1], [0.8 + biasY, -1.0 + biasY]),
      };
  }
}

const RAIN_DROPS = Array.from({ length: 34 }, (_, i) => ({
  x: ((i * 89 + 41) % 1040) + 20,
  yOffset: (i * 197) % 1920,
  len: 44 + (i % 4) * 20,
  speed: 24 + (i % 5) * 6,
  opacity: 0.24 + (i % 3) * 0.12,
}));

const MOTES = Array.from({ length: 24 }, (_, i) => ({
  x: ((i * 131 + 75) % 940) + 70,
  yBase: ((i * 211 + 140) % 1500) + 200,
  r: 3 + (i % 4) * 1.8,
  speed: 0.9 + (i % 4) * 0.45,
  phase: i * 0.7,
}));

/**
 * High-resolution 9:16 modern graphic novel panel renderer with smooth 2.5D Ken Burns
 * parallax motion, mood color grading, subtle comic Ben-Day halftone & ink weather overlays.
 */
export const GraphicNovelPanelScene: React.FC<GraphicNovelPanelSceneProps> = ({
  panelImageSrc,
  localFrame,
  durationFrames,
  energy,
  moodPreset,
  motion = 'zoom-in',
  sceneGrade = 'auto',
  flipX = false,
  focalX = 0.5,
  focalY = 0.45,
}) => {
  const safeDur = Math.max(1, durationFrames);
  const progress = Math.max(0, Math.min(1, localFrame / safeDur));
  const moodCfg = VISUAL_MOOD_PRESETS[moodPreset] ?? VISUAL_MOOD_PRESETS['warm-dawn-hope'];
  const gradeCfg =
    sceneGrade && sceneGrade !== 'auto' ? SCENE_VISUAL_GRADES[sceneGrade] : undefined;
  const effectiveFilter = gradeCfg?.cssFilter || moodCfg.cssFilter;
  const effectiveTintColor = gradeCfg?.tintColor || moodCfg.tintColor;
  const effectiveTintOpacity = gradeCfg?.tintColor ? gradeCfg.tintOpacity : moodCfg.tintOpacity;

  const kb = computeKenBurnsTransform({
    progress,
    motion,
    focalX,
    focalY,
    energy,
  });

  const resolvedSrc = staticFile(panelImageSrc.replace(/^\//, ''));

  return (
    <AbsoluteFill
      data-comic-panel-scene="true"
      data-character-faceless="true"
      style={{
        overflow: 'hidden',
        backgroundColor: '#0D0E12',
      }}
    >
      {/* 2.5D Ken Burns Animated High-Res Graphic Novel Plate */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          transform: `translate3d(${kb.txPct.toFixed(2)}%, ${kb.tyPct.toFixed(2)}%, 0) scale(${(
            kb.scale * (flipX ? -1 : 1)
          ).toFixed(4)}, ${kb.scale.toFixed(4)})`,
          transformOrigin: `${Math.round(focalX * 100)}% ${Math.round(focalY * 100)}%`,
          filter: effectiveFilter,
        }}
      >
        <Img
          src={resolvedSrc}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            display: 'block',
          }}
        />
      </div>

      {/* Mood & Per-Scene Color Grading Tint Layer */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundColor: effectiveTintColor,
          opacity: effectiveTintOpacity,
          mixBlendMode: 'soft-light',
          pointerEvents: 'none',
        }}
      />

      {/* Subtle Vintage Ben-Day Halftone Print Texture */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage:
            'radial-gradient(rgba(18, 18, 22, 0.24) 1.3px, transparent 1.4px)',
          backgroundSize: '12px 12px',
          opacity: 0.26,
          pointerEvents: 'none',
        }}
      />

      {/* Mood-Driven Atmospheric 2.5D Weather Overlay */}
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
        {moodCfg.weatherEffect === 'noir-rain' && (
          <g>
            {RAIN_DROPS.map((drop, i) => {
              const y = (drop.yOffset + localFrame * drop.speed) % 2100 - 120;
              const x = (drop.x - localFrame * 4.5 + 2160) % 1080;
              return (
                <line
                  key={i}
                  x1={x}
                  y1={y}
                  x2={x - 14}
                  y2={y + drop.len}
                  stroke="#DCE8F5"
                  strokeOpacity={drop.opacity + energy * 0.14}
                  strokeWidth={2.2}
                  strokeLinecap="round"
                />
              );
            })}
          </g>
        )}

        {moodCfg.weatherEffect === 'dawn-motes' && (
          <g>
            {/* Soft golden dawn light beam sweeping gently */}
            <polygon
              points={`${160 + progress * 90},0 ${520 + progress * 110},0 ${960},1600 ${460},1600`}
              fill="#FDE08B"
              fillOpacity={0.07 + energy * 0.05}
            />
            {MOTES.map((m, i) => {
              const y = m.yBase - localFrame * m.speed * 1.4;
              const x = m.x + Math.sin(localFrame * 0.04 + m.phase) * 20;
              const wrappedY = ((y % 1600) + 1600) % 1600 + 140;
              return (
                <circle
                  key={i}
                  cx={x}
                  cy={wrappedY}
                  r={m.r * (0.9 + energy * 0.35)}
                  fill="#FFF2C2"
                  fillOpacity={0.32 + Math.sin(localFrame * 0.08 + m.phase) * 0.16}
                />
              );
            })}
          </g>
        )}

        {moodCfg.weatherEffect === 'desert-dust' && (
          <g>
            {MOTES.map((m, i) => {
              const x = ((m.x + localFrame * (3.2 + (i % 3))) % 1120) - 20;
              const y = m.yBase + Math.sin(localFrame * 0.05 + m.phase) * 28;
              return (
                <ellipse
                  key={i}
                  cx={x}
                  cy={y}
                  rx={m.r * 3.4}
                  ry={m.r * 0.7}
                  fill="#F7D59C"
                  fillOpacity={0.22 + energy * 0.12}
                />
              );
            })}
          </g>
        )}

        {/* Voice-reactive radial comic speed lines subtly around panel outer edge */}
        <g transform="translate(540, 880)" opacity={0.06 + energy * 0.18}>
          {Array.from({ length: 18 }, (_, i) => {
            const deg = i * 20;
            const innerR = 610 - energy * 55;
            return (
              <line
                key={i}
                x1={0}
                y1={-innerR}
                x2={0}
                y2={-1120}
                stroke="#121216"
                strokeWidth={i % 2 === 0 ? 4 : 2.2}
                transform={`rotate(${deg})`}
              />
            );
          })}
        </g>
      </svg>

      {/* Subtle Dramatic Graphic-Novel Ink Vignette for Subtitle Readability */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: `linear-gradient(180deg, rgba(10,11,16,0.42) 0%, rgba(10,11,16,0.04) 24%, rgba(10,11,16,0.06) 66%, rgba(10,11,16,0.68) 100%)`,
          pointerEvents: 'none',
        }}
      />
    </AbsoluteFill>
  );
};
