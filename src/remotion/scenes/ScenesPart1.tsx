import React from 'react';
import { interpolate, spring } from 'remotion';
import { FacelessCharacter } from '../components/FacelessCharacter';
import { VIDEO_FPS } from '../timeline';

interface SceneProps {
  localFrame: number;
  durationFrames: number;
  energy: number;
  accentHex?: string;
  headline?: string;
  sublabel?: string;
  wearPeci?: boolean;
}

const INK = '#121216';

function buildComicBurst(spikes: number, outerR: number, innerR: number): string {
  const pts: string[] = [];
  for (let i = 0; i < spikes * 2; i++) {
    const a = (i * Math.PI) / spikes - Math.PI / 2;
    const r = i % 2 === 0 ? outerR : innerR;
    pts.push(`${(Math.cos(a) * r).toFixed(1)},${(Math.sin(a) * r).toFixed(1)}`);
  }
  return pts.join(' ');
}

/**
 * Scene 1 — Comic Book Mirage Warning (scales cleanly to any durationFrames)
 */
export const Scene1MirageWarning: React.FC<SceneProps> = ({
  localFrame,
  durationFrames,
  energy,
  accentHex = '#D4A853',
  headline = 'Tipuan Dunia',
  wearPeci = true,
}) => {
  const safeDur = Math.max(1, durationFrames);
  const p = localFrame / safeDur;

  const enter = spring({
    frame: localFrame,
    fps: VIDEO_FPS,
    config: { damping: 14, stiffness: 140 },
  });

  const crackProgress = interpolate(p, [0.61, 0.84], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const orbPulse = 1 + energy * 0.1 + Math.sin(localFrame * 0.1) * 0.025;
  const orbY = 695 + Math.sin(localFrame * 0.06) * 12;
  const ringRot = Math.floor(localFrame / 2) * 1.4;

  const titleScale = spring({
    frame: Math.max(0, localFrame - 4),
    fps: VIDEO_FPS,
    config: { damping: 14, stiffness: 170 },
  });

  const sandDebris = Array.from({ length: 14 }, (_, i) => {
    const angle = (i / 14) * Math.PI * 2;
    const spreadX = Math.cos(angle) * (66 + crackProgress * 190);
    const fallY = crackProgress * crackProgress * (150 + (i % 5) * 65);
    return {
      x: 540 + spreadX,
      y: orbY + Math.sin(angle) * 55 + fallY,
      size: 7 + (i % 3) * 4,
      rot: i * 35 + crackProgress * 140,
    };
  });

  const plaqueW = Math.min(680, Math.max(360, headline.length * 26 + 88));

  return (
    <svg viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}>
      {/* Comic Book Caption Header Plaque */}
      <g transform={`translate(540, 395) scale(${titleScale}) rotate(-1.6)`}>
        <rect x={-plaqueW / 2 + 8} y={-36 + 8} width={plaqueW} height={86} fill={INK} />
        <rect x={-plaqueW / 2} y={-36} width={plaqueW} height={86} fill="#FFFBF0" stroke={INK} strokeWidth={5.5} />
        <text
          x={0}
          y={23}
          textAnchor="middle"
          fill={INK}
          fontFamily='"Bangers", "Plus Jakarta Sans", sans-serif'
          fontSize={headline.length > 22 ? 46 : 58}
          letterSpacing="0.06em"
        >
          {headline.toUpperCase()}
        </text>
      </g>

      {/* Luminous Cel-Shaded Golden "Dunia" Mirage Orb with Comic Starburst */}
      <g
        transform={`translate(540, ${orbY}) scale(${enter * orbPulse})`}
        opacity={interpolate(crackProgress, [0.75, 1], [1, 0.52], { extrapolateLeft: 'clamp' })}
      >
        {/* Voice-reactive comic starburst behind orb */}
        <polygon
          points={buildComicBurst(14, 215 + energy * 34, 152 + energy * 14)}
          fill={crackProgress > 0.1 ? '#E85D3F' : '#FDE073'}
          fillOpacity={0.34 + energy * 0.25}
          stroke={INK}
          strokeWidth={4.5}
          strokeLinejoin="round"
        />

        {/* Inked orbiting geometric rings */}
        <g transform={`rotate(${ringRot})`}>
          <ellipse
            cx={0}
            cy={0}
            rx={188}
            ry={62}
            fill="none"
            stroke="#FFFBF0"
            strokeOpacity={0.9 * (1 - crackProgress * 0.6)}
            strokeWidth={7}
            strokeDasharray="18 14"
          />
          <ellipse
            cx={0}
            cy={0}
            rx={188}
            ry={62}
            fill="none"
            stroke={INK}
            strokeOpacity={0.85 * (1 - crackProgress * 0.6)}
            strokeWidth={3}
            strokeDasharray="18 14"
          />
        </g>

        {/* Seamless cel-shaded orb before cracking, splitting into jagged comic halves */}
        {crackProgress <= 0.01 ? (
          <g>
            <circle cx={9} cy={9} r={116} fill={INK} />
            <circle cx={0} cy={0} r={116} fill="#F4B942" stroke={INK} strokeWidth={6} />
            {/* Cel-shaded dark crescent shadow */}
            <path d="M -20 -114 A 116 116 0 1 0 70 92 C -8 82 -58 10 -20 -114 Z" fill="#C98722" />
            {/* Crisp comic specular shine */}
            <path d="M 30 -82 C 62 -64 82 -26 78 10" fill="none" stroke="#FFFDF5" strokeWidth={10} strokeLinecap="round" />
            <circle cx={46} cy={-56} r={11} fill="#FFFDF5" />
          </g>
        ) : (
          <>
            <g transform={`translate(${-crackProgress * 36}, ${crackProgress * 12}) rotate(${-crackProgress * 11})`}>
              <path
                d="M 0 -116 A 116 116 0 1 0 0 116 L -14 40 L 12 -8 L -16 -58 Z"
                fill="#F4B942"
                stroke={INK}
                strokeWidth={6}
                strokeLinejoin="round"
              />
              <path
                d="M -22 -112 A 116 116 0 0 0 -10 115 L -26 52 L -62 0 Z"
                fill="#C98722"
              />
            </g>
            <g transform={`translate(${crackProgress * 36}, ${crackProgress * 18}) rotate(${crackProgress * 13})`}>
              <path
                d="M 0 -116 A 116 116 0 1 1 0 116 L -14 40 L 12 -8 L -16 -58 Z"
                fill="#FDE073"
                stroke={INK}
                strokeWidth={6}
                strokeLinejoin="round"
              />
              <path d="M 34 -78 C 62 -60 80 -22 76 12" fill="none" stroke="#FFFDF5" strokeWidth={9} strokeLinecap="round" />
            </g>
          </>
        )}

        {/* Comic jagged crack shock core */}
        {crackProgress > 0.08 && (
          <g>
            <polygon
              points={buildComicBurst(8, 54 * crackProgress, 26 * crackProgress)}
              fill="#FFFBF0"
              stroke={INK}
              strokeWidth={4.5}
            />
            <circle cx={0} cy={0} r={22 * crackProgress} fill={INK} />
          </g>
        )}
      </g>

      {/* Comic angular shards flying off as mirage breaks */}
      {crackProgress > 0.05 &&
        sandDebris.map((d, idx) => (
          <rect
            key={idx}
            x={d.x - d.size / 2}
            y={d.y - d.size / 2}
            width={d.size}
            height={d.size}
            fill={idx % 2 === 0 ? '#FDE073' : '#E85D3F'}
            stroke={INK}
            strokeWidth={2.5}
            transform={`rotate(${d.rot} ${d.x} ${d.y})`}
            opacity={1 - crackProgress * 0.5}
          />
        ))}

      {/* Cel-shaded comic desert dune hills */}
      <path
        d="M 54 1235 Q 285 1150 540 1205 Q 815 1255 1026 1180 L 1026 1860 L 54 1860 Z"
        fill="#D69E4E"
        stroke={INK}
        strokeWidth={6}
      />
      <path
        d="M 54 1275 Q 320 1220 620 1280 Q 845 1315 1026 1255 L 1026 1860 L 54 1860 Z"
        fill="#A87231"
        stroke={INK}
        strokeWidth={5}
      />

      {/* Faceless comic traveler standing beneath the illusion */}
      <g
        transform={`translate(540, ${interpolate(enter, [0, 1], [1170, 1110])})`}
        opacity={enter}
      >
        <FacelessCharacter
          pose="standing-lookup"
          phase={localFrame * 0.08}
          scale={1.36}
          wearPeci={wearPeci}
          accentHex={accentHex}
          tone="obsidian"
        />
      </g>
    </svg>
  );
};

/**
 * Scene 2 — Comic Book Work & Balance (scales proportionally to durationFrames)
 */
export const Scene2WorkNotAmbition: React.FC<SceneProps> = ({
  localFrame,
  durationFrames,
  energy,
  accentHex = '#D4A853',
  wearPeci = true,
}) => {
  const safeDur = Math.max(1, durationFrames);
  const p = localFrame / safeDur;

  const pivot = interpolate(p, [0.51, 0.67], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const cityScroll = (localFrame * 2.8) % 540;
  const skylineY = interpolate(pivot, [0, 1], [0, 320]);
  const walkX = interpolate(p, [0, 0.52], [320, 540], {
    extrapolateRight: 'clamp',
  });
  const balanceTilt = interpolate(pivot, [0, 1], [15, -19]);

  const buildings = [
    { x: 65, w: 96, h: 250, fill: '#355070' },
    { x: 185, w: 120, h: 360, fill: '#2B4162' },
    { x: 335, w: 88, h: 210, fill: '#3E5C76' },
    { x: 445, w: 130, h: 400, fill: '#243B55' },
    { x: 605, w: 96, h: 260, fill: '#355070' },
    { x: 725, w: 120, h: 350, fill: '#2B4162' },
    { x: 875, w: 88, h: 220, fill: '#3E5C76' },
    { x: 985, w: 130, h: 380, fill: '#243B55' },
  ];

  return (
    <svg viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}>
      {/* Radiant Comic Crescent & Balance Scale tilting toward AKHIRAT */}
      <g opacity={pivot}>
        <polygon
          points="415,240 665,240 830,1240 250,1240"
          fill="#FDE073"
          fillOpacity={0.22 + energy * 0.14}
        />
        {/* Inked comic crescent moon */}
        <g transform="translate(540, 410)">
          <circle cx={0} cy={0} r={86 + energy * 16} fill="#FDE073" fillOpacity={0.25} />
          <path
            d="M 18 -56 A 58 58 0 1 0 18 56 A 45 45 0 1 1 18 -56 Z"
            fill="#FDE073"
            stroke={INK}
            strokeWidth={5}
            strokeLinejoin="round"
          />
        </g>

        {/* Bold comic balance scale */}
        <g transform="translate(540, 625)">
          <rect x={-10} y={-60} width={20} height={152} fill="#F4B942" stroke={INK} strokeWidth={4.5} />
          <rect x={-58} y={84} width={116} height={18} rx={4} fill="#F4B942" stroke={INK} strokeWidth={4.5} />
          <g transform={`translate(0, -54) rotate(${balanceTilt})`}>
            <rect x={-178} y={-8} width={356} height={16} rx={4} fill="#FDE073" stroke={INK} strokeWidth={4.5} />
            {/* Left pan: AKHIRAT */}
            <line x1={-158} y1={8} x2={-158} y2={64} stroke={INK} strokeWidth={4} />
            <path d="M -206 64 Q -158 100 -110 64 Z" fill="#FDE073" stroke={INK} strokeWidth={4.5} />
            <g transform="translate(-158, 128)">
              <rect x={-72} y={-24} width={144} height={42} fill="#FDE073" stroke={INK} strokeWidth={4} />
              <text x={0} y={7} textAnchor="middle" fill={INK} fontFamily='"Bangers", sans-serif' fontSize={30} letterSpacing="0.06em">
                AKHIRAT
              </text>
            </g>
            {/* Right pan: DUNIA */}
            <line x1={158} y1={8} x2={158} y2={64} stroke={INK} strokeWidth={4} />
            <path d="M 110 64 Q 158 100 206 64 Z" fill="#CBD5E1" stroke={INK} strokeWidth={4.5} />
            <g transform="translate(158, 128)">
              <rect x={-58} y={-24} width={116} height={40} fill="#FFFBF0" stroke={INK} strokeWidth={3.5} />
              <text x={0} y={6} textAnchor="middle" fill={INK} fontFamily='"Bangers", sans-serif' fontSize={26} letterSpacing="0.06em">
                DUNIA
              </text>
            </g>
          </g>
        </g>
      </g>

      {/* Inked comic city skyline */}
      <g transform={`translate(0, ${skylineY})`} opacity={1 - pivot * 0.68}>
        <g transform={`translate(${-cityScroll * 0.45}, 0)`}>
          {buildings.map((b, i) => (
            <g key={i}>
              <rect
                x={b.x}
                y={1215 - b.h}
                width={b.w}
                height={b.h}
                fill={b.fill}
                stroke={INK}
                strokeWidth={5}
              />
              {[0, 1, 2, 3].map((row) => (
                <rect
                  key={row}
                  x={b.x + 16}
                  y={1215 - b.h + 26 + row * 44}
                  width={b.w - 32}
                  height={16}
                  fill="#FDE073"
                  stroke={INK}
                  strokeWidth={2.5}
                />
              ))}
            </g>
          ))}
        </g>

        {/* Rising cel-shaded gold coins */}
        {[0, 1, 2].map((idx) => {
          const coinAppear = interpolate(p, [0.16 + idx * 0.06, 0.34 + idx * 0.06], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          });
          const cy = 790 - coinAppear * 135 - idx * 35;
          const cx = 415 + idx * 125;
          return (
            <g key={idx} transform={`translate(${cx}, ${cy})`} opacity={coinAppear * (1 - pivot)}>
              <circle cx={5} cy={5} r={28} fill={INK} />
              <circle cx={0} cy={0} r={28} fill="#FDE073" stroke={INK} strokeWidth={4.5} />
              <circle cx={0} cy={0} r={16} fill="#F4B942" stroke={INK} strokeWidth={2.5} />
            </g>
          );
        })}
      </g>

      {/* Comic street pavement */}
      <rect x={58} y={1255} width={964} height={620} fill="#364156" stroke={INK} strokeWidth={6} />
      <line x1={80} y1={1315} x2={1000} y2={1315} stroke="#FDE073" strokeWidth={6} strokeDasharray="48 36" />

      {/* Faceless comic character */}
      <g transform={`translate(${walkX}, 1110)`}>
        <FacelessCharacter
          pose={pivot < 0.45 ? 'walking' : 'standing-lookup'}
          phase={localFrame * (pivot < 0.45 ? 0.22 : 0.06)}
          holdBriefcase={pivot < 0.45}
          wearPeci={wearPeci}
          accentHex={accentHex}
          scale={1.36}
          tone="obsidian"
        />
      </g>
    </svg>
  );
};

/**
 * Scene 3 — Comic Book Hourglass & Setting Sun
 */
export const Scene3BriefStay: React.FC<SceneProps> = ({
  localFrame,
  durationFrames,
  energy,
  accentHex = '#D4A853',
  wearPeci = true,
}) => {
  const progress = interpolate(localFrame, [0, durationFrames], [0.12, 0.96], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const sunX = interpolate(localFrame, [0, durationFrames], [250, 830]);
  const sunY = 560 + Math.pow((sunX - 540) / 290, 2) * 185;
  const shadowScaleX = interpolate(localFrame, [0, durationFrames], [0.95, 2.3]);

  const topSandH = Math.max(10, (1 - progress) * 140);
  const bottomSandH = Math.min(145, progress * 145);

  return (
    <svg viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}>
      {/* Comic dashed sun path & inked sun */}
      <path d="M 210 745 Q 540 400 870 745" fill="none" stroke="#FFFBF0" strokeOpacity={0.5} strokeWidth={5} strokeDasharray="14 14" />
      <g transform={`translate(${sunX}, ${sunY})`}>
        <polygon points={buildComicBurst(10, 62 + energy * 14, 44)} fill="#FDE073" stroke={INK} strokeWidth={3.5} />
        <circle cx={0} cy={0} r={34} fill="#F4B942" stroke={INK} strokeWidth={4.5} />
      </g>

      {/* Bold Inked Graphic-Novel Hourglass center stage */}
      <g transform="translate(540, 770)">
        <rect x={-124} y={-198} width={264} height={24} rx={5} fill={INK} />
        <rect x={-124} y={194} width={264} height={24} rx={5} fill={INK} />

        {/* Wooden/Brass Frame Pillars */}
        <rect x={-112} y={-188} width={16} height={376} fill="#C98722" stroke={INK} strokeWidth={4.5} />
        <rect x={96} y={-188} width={16} height={376} fill="#C98722" stroke={INK} strokeWidth={4.5} />

        {/* Glass Bulbs */}
        <path
          d="M -88 -186 C -88 -65 -14 -24 -10 0 C -14 24 -88 65 -88 186 L 88 186 C 88 65 14 24 10 0 C 14 -24 88 -65 88 -186 Z"
          fill="#DCEFF8"
          fillOpacity={0.82}
          stroke={INK}
          strokeWidth={6}
        />

        {/* Upper draining sand */}
        <polygon
          points={`${-topSandH * 0.56},${-20 - topSandH} ${topSandH * 0.56},${-20 - topSandH} 0,-12`}
          fill="#F4B942"
          stroke={INK}
          strokeWidth={3.5}
        />

        {/* Falling sand stream */}
        <line
          x1={0}
          y1={-12}
          x2={0}
          y2={180 - bottomSandH * 0.7}
          stroke="#E07A38"
          strokeWidth={5.5}
          strokeDasharray="11 7"
          strokeDashoffset={-localFrame * 8}
        />

        {/* Lower accumulating sand */}
        <polygon
          points={`0,${180 - bottomSandH} ${-Math.min(82, bottomSandH * 0.72)},182 ${Math.min(82, bottomSandH * 0.72)},182`}
          fill="#E39D2E"
          stroke={INK}
          strokeWidth={3.5}
        />

        {/* Comic diagonal glass reflection slashes */}
        <line x1={-56} y1={-148} x2={-36} y2={-96} stroke="#FFFDF5" strokeWidth={7} strokeLinecap="round" />
        <line x1={-56} y1={96} x2={-36} y2={148} stroke="#FFFDF5" strokeWidth={7} strokeLinecap="round" />

        {/* Top & bottom caps */}
        <rect x={-132} y={-208} width={264} height={24} rx={5} fill="#F4B942" stroke={INK} strokeWidth={5.5} />
        <rect x={-132} y={184} width={264} height={24} rx={5} fill="#F4B942" stroke={INK} strokeWidth={5.5} />
      </g>

      {/* Ground & dramatic lengthening comic ink shadow */}
      <rect x={58} y={1262} width={964} height={620} fill="#3A4B63" stroke={INK} strokeWidth={6} />
      <ellipse cx={430 + shadowScaleX * 42} cy={1272} rx={48 * shadowScaleX} ry={13} fill={INK} opacity={0.6} />

      <g transform="translate(360, 1125)">
        <FacelessCharacter
          pose="standing-lookup"
          phase={localFrame * 0.08}
          scale={1.2}
          wearPeci={wearPeci}
          accentHex={accentHex}
          tone="twilight"
        />
      </g>
    </svg>
  );
};

/**
 * Scene 4 — Comic Book Hoarding Vault
 */
export const Scene4HoardingVault: React.FC<SceneProps> = ({
  localFrame,
  durationFrames,
  energy,
  accentHex = '#D4A853',
  sublabel = 'SIANG & MALAM',
  wearPeci = true,
}) => {
  const safeDur = Math.max(1, durationFrames);
  const p = localFrame / safeDur;

  const vaultEnter = spring({
    frame: localFrame,
    fps: VIDEO_FPS,
    config: { damping: 14, stiffness: 130 },
  });

  const tripStart = Math.round(safeDur * 0.18);
  const tripEnd = Math.round(safeDur * 0.8);
  const tripSpan = Math.max(24, tripEnd - tripStart);
  const tripCycleFrames = Math.max(36, Math.round(tripSpan / 3));
  const activeTripFrame = Math.max(0, Math.min(tripSpan, localFrame - tripStart));
  const tripIndex = Math.floor(activeTripFrame / tripCycleFrames);
  const tripPhase = (activeTripFrame % tripCycleFrames) / tripCycleFrames;

  const carryX =
    localFrame < tripStart
      ? interpolate(localFrame, [0, Math.max(1, tripStart)], [180, 290])
      : localFrame > tripEnd
        ? 360
        : tripPhase < 0.65
          ? interpolate(tripPhase, [0, 0.65], [240, 510])
          : interpolate(tripPhase, [0.65, 1], [510, 240]);

  const facingRight: 1 | -1 = localFrame < tripStart || localFrame > tripEnd || tripPhase < 0.65 ? 1 : -1;
  const isCarryingGold = localFrame >= tripStart && localFrame <= tripEnd && tripPhase < 0.65;

  const stackedBars = Math.min(
    6,
    1 + tripIndex + (tripPhase > 0.58 ? 1 : 0) + (p > 0.76 ? 2 : 0),
  );

  const doorClose = interpolate(p, [0.8, 0.92], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const wheelSpin = interpolate(p, [0.88, 1], [0, 180], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const dayNightAngle = Math.floor(localFrame / 2) * 4.4;

  return (
    <svg viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}>
      {/* Comic Day-Night Dial Plaque */}
      <g transform="translate(540, 440)">
        <circle cx={7} cy={7} r={96} fill={INK} />
        <circle cx={0} cy={0} r={96} fill="#FFFBF0" stroke={INK} strokeWidth={5.5} />
        <path d="M -94 0 A 94 94 0 0 1 94 0 Z" fill="#5FA3CC" />
        <path d="M -94 0 A 94 94 0 0 0 94 0 Z" fill="#1B2A4A" />
        <line x1={-94} y1={0} x2={94} y2={0} stroke={INK} strokeWidth={4} />
        <g transform={`rotate(${dayNightAngle})`}>
          <circle cx={0} cy={-56} r={20} fill="#FDE073" stroke={INK} strokeWidth={4} />
          <path d="M 6 38 A 20 20 0 1 0 6 74 A 15 15 0 1 1 6 38 Z" fill="#FFFDF5" stroke={INK} strokeWidth={3.5} />
        </g>
        <g transform="translate(0, 126)">
          <rect x={-132} y={-24} width={264} height={44} fill="#FDE073" stroke={INK} strokeWidth={4} />
          <text x={0} y={7} textAnchor="middle" fill={INK} fontFamily='"Bangers", sans-serif' fontSize={28} letterSpacing="0.08em">
            {sublabel.toUpperCase()}
          </text>
        </g>
      </g>

      {/* Chunky Cel-Shaded Steel & Gold Comic Vault */}
      <g transform={`translate(730, ${interpolate(vaultEnter, [0, 1], [1040, 955])})`}>
        {/* Impact burst when vault door slams shut */}
        {doorClose > 0.78 && (
          <polygon
            points={buildComicBurst(12, 260 + energy * 30, 195)}
            fill="#FDE073"
            fillOpacity={0.55}
            stroke={INK}
            strokeWidth={4.5}
          />
        )}
        {/* Vault hard drop shadow */}
        <rect x={-155} y={-200} width={330} height={420} rx={16} fill={INK} />
        {/* Vault outer steel body */}
        <rect x={-165} y={-210} width={330} height={420} rx={16} fill="#5C6B7D" stroke={INK} strokeWidth={6} />
        {/* Inner dark vault chamber */}
        <rect x={-130} y={-172} width={260} height={344} rx={8} fill="#1B2232" stroke={INK} strokeWidth={5} />

        {/* Cel-shaded gold stacks accumulating inside */}
        {Array.from({ length: stackedBars }, (_, row) => {
          const y = 135 - row * 42;
          return (
            <g key={row} transform={`translate(0, ${y})`}>
              <polygon points="-98,18 -86,-10 -12,-10 0,18" fill="#FDE073" stroke={INK} strokeWidth={3.5} />
              <polygon points="-4,18 8,-10 82,-10 94,18" fill="#F4B942" stroke={INK} strokeWidth={3.5} />
            </g>
          );
        })}

        {/* Swinging steel vault door */}
        <g transform={`translate(130, 0) scale(${interpolate(doorClose, [0, 1], [0.22, 1])}, 1) translate(-130, 0)`}>
          <rect x={-132} y={-174} width={264} height={348} rx={10} fill="#7B8B9E" stroke={INK} strokeWidth={5.5} />
          <g transform={`translate(0, 0) rotate(${wheelSpin})`}>
            <circle cx={0} cy={0} r={66} fill="none" stroke="#FDE073" strokeWidth={13} />
            <circle cx={0} cy={0} r={66} fill="none" stroke={INK} strokeWidth={4} />
            {[0, 60, 120, 180, 240, 300].map((deg) => (
              <line
                key={deg}
                x1={0}
                y1={0}
                x2={Math.cos((deg * Math.PI) / 180) * 60}
                y2={Math.sin((deg * Math.PI) / 180) * 60}
                stroke={INK}
                strokeWidth={7}
                strokeLinecap="round"
              />
            ))}
            <circle cx={0} cy={0} r={20} fill="#F4B942" stroke={INK} strokeWidth={4.5} />
          </g>
        </g>

        {/* Vault feet */}
        <rect x={-135} y={208} width={48} height={26} rx={4} fill="#364156" stroke={INK} strokeWidth={4.5} />
        <rect x={87} y={208} width={48} height={26} rx={4} fill="#364156" stroke={INK} strokeWidth={4.5} />
      </g>

      {/* Inked floor */}
      <rect x={58} y={1195} width={964} height={680} fill="#2A3950" stroke={INK} strokeWidth={6} />

      {/* Faceless comic character carrying gold into the vault */}
      <g transform={`translate(${carryX}, 1052)`}>
        <FacelessCharacter
          pose={isCarryingGold ? 'carrying' : localFrame > tripEnd ? 'standing-lookup' : 'walking'}
          phase={localFrame * 0.24}
          facing={facingRight}
          scale={1.34}
          wearPeci={wearPeci}
          accentHex={accentHex}
          tone="obsidian"
        />
      </g>
    </svg>
  );
};
