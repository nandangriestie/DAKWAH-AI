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
 * Scene 5 — Comic Departure Gateway & Dramatic Question Starburst
 */
export const Scene5LeftForever: React.FC<SceneProps> = ({
  localFrame,
  durationFrames,
  energy,
  accentHex = '#D4A853',
  headline = 'Ke mana akalmu?',
  wearPeci = true,
}) => {
  const safeDur = Math.max(1, durationFrames);
  const p = localFrame / safeDur;
  const questionStartFrame = Math.round(safeDur * 0.64);

  const walkAwayProgress = interpolate(p, [0, 0.68], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const charX = interpolate(walkAwayProgress, [0, 1], [460, 780]);
  const charScale = interpolate(walkAwayProgress, [0, 1], [1.3, 0.76]);
  const charOpacity = interpolate(walkAwayProgress, [0.58, 1], [1, 0.2], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const questionEnter = spring({
    frame: Math.max(0, localFrame - questionStartFrame),
    fps: VIDEO_FPS,
    config: { damping: 12, stiffness: 190 },
  });
  const questionOpacity = interpolate(p, [0.63, 0.72], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const words = headline.trim().split(/\s+/);
  const splitIdx = Math.max(1, Math.ceil(words.length / 2));
  const line1 = words.slice(0, splitIdx).join(' ');
  const line2 = words.slice(splitIdx).join(' ');

  return (
    <svg viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}>
      {/* Comic Arch Gateway on right */}
      <g transform="translate(805, 955)">
        <path
          d="M -112 218 L -112 -80 Q -112 -208 0 -234 Q 112 -208 112 -80 L 112 218 Z"
          fill="#FFF3C8"
          stroke={INK}
          strokeWidth={6}
        />
        <path
          d="M -86 218 L -86 -72 Q -86 -178 0 -200 Q 86 -178 86 -72 L 86 218 Z"
          fill="#FDE073"
          fillOpacity={0.55}
        />
      </g>

      {/* Abandoned locked comic vault left behind on left */}
      <g transform="translate(265, 990)" opacity={interpolate(questionOpacity, [0, 1], [1, 0.45])}>
        <rect x={-102} y={-137} width={220} height={290} rx={12} fill={INK} />
        <rect x={-110} y={-145} width={220} height={290} rx={12} fill="#5C6B7D" stroke={INK} strokeWidth={5.5} />
        <rect x={-86} y={-118} width={172} height={236} rx={8} fill="#7B8B9E" stroke={INK} strokeWidth={4.5} />
        <circle cx={0} cy={0} r={44} fill="none" stroke="#FDE073" strokeWidth={10} />
        <circle cx={0} cy={0} r={44} fill="none" stroke={INK} strokeWidth={3.5} />
        <line x1={-40} y1={0} x2={40} y2={0} stroke={INK} strokeWidth={5} />
        <line x1={0} y1={-40} x2={0} y2={40} stroke={INK} strokeWidth={5} />
        <circle cx={0} cy={0} r={14} fill="#F4B942" stroke={INK} strokeWidth={3.5} />
      </g>

      {/* Comic ground */}
      <rect x={58} y={1175} width={964} height={700} fill="#2A3950" stroke={INK} strokeWidth={6} />

      {/* Faceless figure walking away empty-handed */}
      <g transform={`translate(${charX}, ${interpolate(walkAwayProgress, [0, 1], [1032, 1068])})`}>
        <FacelessCharacter
          pose="walking"
          phase={localFrame * 0.2}
          facing={1}
          scale={charScale}
          wearPeci={wearPeci}
          accentHex={accentHex}
          tone="twilight"
          opacity={charOpacity}
        />
      </g>

      {/* Dramatic Comic Book Action Starburst Beat ("KE MANA AKALMU?") */}
      {localFrame >= questionStartFrame - 2 && (
        <g
          transform={`translate(540, 610) scale(${interpolate(questionEnter, [0, 1], [0.7, 1])}) rotate(-3)`}
          opacity={questionOpacity}
        >
          {/* Hard black shadow burst */}
          <polygon
            points={buildComicBurst(16, 255 + energy * 30, 185 + energy * 16)}
            fill={INK}
            transform="translate(10, 10)"
          />
          {/* Vivid comic yellow-crimson impact starburst */}
          <polygon
            points={buildComicBurst(16, 255 + energy * 30, 185 + energy * 16)}
            fill="#FDE073"
            stroke={INK}
            strokeWidth={6}
            strokeLinejoin="round"
          />
          <polygon
            points={buildComicBurst(16, 222 + energy * 24, 168 + energy * 12)}
            fill="#FFFBF0"
            stroke={INK}
            strokeWidth={3.5}
            strokeLinejoin="round"
          />
          <text
            x={0}
            y={line2 ? -10 : 20}
            textAnchor="middle"
            fill="#B91C1C"
            fontFamily='"Bangers", "Plus Jakarta Sans", sans-serif'
            fontSize={line1.length > 14 ? 54 : 68}
            letterSpacing="0.06em"
          >
            {line1.toUpperCase()}
          </text>
          {line2 && (
            <text
              x={0}
              y={64}
              textAnchor="middle"
              fill={INK}
              fontFamily='"Bangers", "Plus Jakarta Sans", sans-serif'
              fontSize={line2.length > 14 ? 54 : 74}
              letterSpacing="0.06em"
            >
              {line2.toUpperCase()}
            </text>
          )}
        </g>
      )}
    </svg>
  );
};

/**
 * Scene 6 — Comic Exhaustion & Staircase of Books
 */
export const Scene6ExhaustionSchool: React.FC<SceneProps> = ({
  localFrame,
  durationFrames,
  energy,
  accentHex = '#D4A853',
  sublabel = 'TAHUN BELAJAR',
  wearPeci = true,
}) => {
  const safeDur = Math.max(1, durationFrames);
  const p = localFrame / safeDur;

  const beatBOpacity = interpolate(p, [0.32, 0.4], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const beatAOpacity = 1 - beatBOpacity;

  const pushStrain = Math.sin(localFrame * 0.28) * 5;
  const yearNumber = Math.min(
    16,
    Math.max(
      1,
      Math.floor(
        interpolate(p, [0.36, 0.78], [1, 16], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        }),
      ),
    ),
  );

  const climbProgress = interpolate(p, [0.38, 0.82], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const chestOpen = interpolate(p, [0.82, 0.94], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const gradX = interpolate(climbProgress, [0, 1], [270, 560]);
  const gradY = interpolate(climbProgress, [0, 1], [1075, 865]);

  return (
    <svg viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}>
      {/* BEAT A: Exhausted faceless comic figure pushing towering gold blocks */}
      {beatAOpacity > 0.01 && (
        <g opacity={beatAOpacity}>
          <rect x={58} y={1202} width={964} height={680} fill="#2A3950" stroke={INK} strokeWidth={6} />

          {/* Heavy comic stack of cel-shaded gold blocks */}
          <g transform={`translate(${665 + pushStrain * 0.7}, 1200)`}>
            {[0, 1, 2, 3, 4].map((tier) => (
              <g key={tier} transform={`translate(${tier * -5}, ${-62 * (tier + 1)})`}>
                <rect x={-104} y={6} width={220} height={54} rx={5} fill={INK} />
                <rect
                  x={-110}
                  y={0}
                  width={220}
                  height={54}
                  rx={5}
                  fill={tier % 2 === 0 ? '#FDE073' : '#F4B942'}
                  stroke={INK}
                  strokeWidth={5}
                />
                <line x1={-82} y1={27} x2={82} y2={27} stroke="#B87E1E" strokeWidth={4} />
              </g>
            ))}
          </g>

          {/* Expressive comic action/strain lines behind shoulders (zero facial details!) */}
          <g transform={`translate(${388 + pushStrain}, 860)`}>
            <line x1={-28} y1={-16} x2={-66} y2={-34} stroke="#FFFBF0" strokeWidth={6} strokeLinecap="round" />
            <line x1={-36} y1={14} x2={-78} y2={14} stroke="#FDE073" strokeWidth={6} strokeLinecap="round" />
            <line x1={-26} y1={42} x2={-62} y2={58} stroke="#FFFBF0" strokeWidth={6} strokeLinecap="round" />
          </g>

          {/* Faceless pushing comic character */}
          <g transform={`translate(${455 + pushStrain}, 1062)`}>
            <FacelessCharacter
              pose="pushing"
              phase={localFrame * 0.16}
              scale={1.34}
              wearPeci={wearPeci}
              accentHex={accentHex}
              tone="obsidian"
            />
          </g>
        </g>
      )}

      {/* BEAT B & C: Comic Book Calendar + Staircase of Inked Books + Bursting Treasure Chest */}
      {beatBOpacity > 0.01 && (
        <g opacity={beatBOpacity}>
          {/* Comic Flip Calendar Card */}
          <g transform="translate(300, 495) rotate(-2)">
            <rect x={-108} y={-88} width={230} height={192} rx={10} fill={INK} />
            <rect x={-116} y={-96} width={230} height={192} rx={10} fill="#FFFBF0" stroke={INK} strokeWidth={5.5} />
            <rect x={-116} y={-96} width={230} height={50} rx={8} fill="#D93829" stroke={INK} strokeWidth={5} />
            <text
              x={0}
              y={-62}
              textAnchor="middle"
              fill="#FFFDF5"
              fontFamily='"Bangers", sans-serif'
              fontSize={28}
              letterSpacing="0.08em"
            >
              {sublabel.toUpperCase()}
            </text>
            <text
              x={0}
              y={46}
              textAnchor="middle"
              fill={INK}
              fontFamily='"Bangers", "JetBrains Mono", monospace'
              fontSize={86}
              letterSpacing="0.04em"
            >
              {String(yearNumber).padStart(2, '0')}
            </text>
          </g>

          {/* Grounded comic floor under the staircase of books */}
          <rect x={58} y={1216} width={964} height={660} fill="#2A3950" stroke={INK} strokeWidth={6} />

          {/* Ascending comic staircase of thick books */}
          {[
            { fill: '#2B5B7A' },
            { fill: '#C84B31' },
            { fill: '#2E7D60' },
            { fill: '#3A4E7A' },
          ].map((book, step) => {
            const x = 190 + step * 155;
            const y = 1170 - step * 68;
            return (
              <g key={step} transform={`translate(${x}, ${y})`}>
                <rect x={7} y={7} width={166} height={50} rx={5} fill={INK} />
                <rect x={0} y={0} width={166} height={50} rx={5} fill={book.fill} stroke={INK} strokeWidth={5} />
                <rect x={14} y={10} width={138} height={28} rx={3} fill="#FFFBF0" stroke={INK} strokeWidth={3} />
                <line x1={28} y1={24} x2={136} y2={24} stroke={INK} strokeWidth={2.5} />
              </g>
            );
          })}

          {/* Cel-shaded Comic Treasure Chest atop the staircase */}
          <g transform="translate(765, 880)">
            {chestOpen > 0.05 && (
              <g opacity={chestOpen}>
                <polygon
                  points={buildComicBurst(12, 165 + energy * 32, 110)}
                  fill="#FDE073"
                  fillOpacity={0.75}
                  stroke={INK}
                  strokeWidth={4}
                  transform="translate(0, -60)"
                />
              </g>
            )}
            <rect x={-84} y={-14} width={180} height={106} rx={8} fill={INK} />
            <rect x={-90} y={-20} width={180} height={106} rx={8} fill="#9C6422" stroke={INK} strokeWidth={5.5} />
            <rect x={-90} y={24} width={180} height={16} fill="#F4B942" stroke={INK} strokeWidth={4} />
            <rect x={-16} y={8} width={32} height={38} rx={4} fill="#FDE073" stroke={INK} strokeWidth={4} />
            <g transform={`translate(-90, -20) rotate(${-chestOpen * 58}) translate(90, 20)`}>
              <path d="M -90 -20 C -90 -78 90 -78 90 -20 Z" fill="#C4812B" stroke={INK} strokeWidth={5.5} />
            </g>
          </g>

          {/* Faceless graduate climbing the book staircase */}
          <g transform={`translate(${gradX}, ${gradY})`}>
            <FacelessCharacter pose="graduating" phase={localFrame * 0.14} scale={1.26} tone="obsidian" />
          </g>
        </g>
      )}
    </svg>
  );
};

/**
 * Scene 7 — Comic Ascending Empty-Handed Over Inked Earth
 */
export const Scene7EmptyHanded: React.FC<SceneProps> = ({ localFrame, durationFrames, energy }) => {
  const drift = interpolate(localFrame, [0, durationFrames], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const figureY = interpolate(drift, [0, 1], [860, 625]);
  const earthScale = interpolate(drift, [0, 1], [1, 0.94]);

  return (
    <svg viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}>
      {/* Comic radiating light halo behind empty-handed departing figure */}
      <g transform={`translate(540, ${figureY - 20})`}>
        <polygon
          points={buildComicBurst(14, 195 + energy * 24, 152)}
          fill="#FFFBF0"
          fillOpacity={0.32 + energy * 0.16}
          stroke={INK}
          strokeOpacity={0.5}
          strokeWidth={3.5}
        />
      </g>

      {/* Faceless figure in crisp ivory robe departing empty-handed */}
      <g transform={`translate(540, ${figureY})`}>
        <FacelessCharacter
          pose="empty-handed"
          phase={localFrame * 0.08}
          scale={1.3}
          tone="ivory"
          opacity={interpolate(drift, [0, 0.15, 1], [0.55, 1, 0.92])}
        />
      </g>

      {/* Comic upward motion lines emphasizing leaving empty-handed */}
      <g transform={`translate(540, ${figureY + 120})`}>
        <line x1={-95} y1={0} x2={-95} y2={48} stroke="#FFFBF0" strokeWidth={5} strokeLinecap="round" />
        <line x1={95} y1={0} x2={95} y2={48} stroke="#FFFBF0" strokeWidth={5} strokeLinecap="round" />
      </g>

      {/* Curved Inked Comic Earth ("di muka bumi") with possessions left behind */}
      <g transform={`translate(540, 1520) scale(${earthScale}) translate(-540, -1520)`}>
        <circle cx={540} cy={1760} r={620} fill="#366E68" stroke={INK} strokeWidth={7} />
        <path d="M 180 1350 Q 420 1240 690 1340 Q 860 1400 980 1490 L 980 1760 L 140 1760 Z" fill="#2A5853" />

        {/* 1. Small inked house (left) */}
        <g transform="translate(260, 1196) rotate(-18)">
          <rect x={-34} y={-28} width={68} height={54} fill="#F5EAD4" stroke={INK} strokeWidth={4.5} />
          <polygon points="-46,-26 0,-64 46,-26" fill="#C84B31" stroke={INK} strokeWidth={4.5} strokeLinejoin="round" />
        </g>

        {/* 2. Locked vault & gold pile (center) */}
        <g transform="translate(540, 1140)">
          <rect x={-48} y={-62} width={96} height={82} rx={6} fill="#6E7F94" stroke={INK} strokeWidth={4.5} />
          <circle cx={0} cy={-22} r={18} fill="#FDE073" stroke={INK} strokeWidth={4} />
          <polygon points="58,18 68,-6 108,-6 118,18" fill="#FDE073" stroke={INK} strokeWidth={3.5} />
          <polygon points="-118,18 -108,-6 -68,-6 -58,18" fill="#F4B942" stroke={INK} strokeWidth={3.5} />
        </g>

        {/* 3. High-rise office towers (right) */}
        <g transform="translate(815, 1194) rotate(18)">
          <rect x={-28} y={-72} width={42} height={96} fill="#355070" stroke={INK} strokeWidth={4.5} />
          <rect x={18} y={-48} width={34} height={72} fill="#2B4162" stroke={INK} strokeWidth={4.5} />
        </g>
      </g>
    </svg>
  );
};

/**
 * Scene 8 — Comic Clockwork Wheel & Closing Splash Plaque
 */
export const Scene8ClosingReflection: React.FC<SceneProps> = ({
  localFrame,
  durationFrames,
  energy,
  accentHex = '#D4A853',
  headline = 'Jadikan Akhirat',
  sublabel = 'Ambisi Terbesarmu',
  wearPeci = true,
}) => {
  const safeDur = Math.max(1, durationFrames);
  const p = localFrame / safeDur;
  const stopFrame = Math.round(safeDur * 0.72);

  const wheelAngle =
    localFrame < stopFrame
      ? localFrame * 1.15
      : stopFrame * 1.15 +
        interpolate(p, [0.72, 0.85], [0, 18], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        });

  const departureProgress = interpolate(p, [0.72, 0.94], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const endCardOpacity = interpolate(p, [0.78, 0.91], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const wheelTeeth = Array.from({ length: 16 }, (_, i) => i * 22.5);

  return (
    <svg viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}>
      {/* Comic Clockwork Gear beneath figure */}
      <g transform="translate(540, 1295)" opacity={1 - departureProgress * 0.72}>
        <g transform={`rotate(${-wheelAngle})`}>
          {wheelTeeth.map((deg) => (
            <rect
              key={deg}
              x={-13}
              y={-266}
              width={26}
              height={32}
              rx={3}
              fill="#6E7F94"
              stroke={INK}
              strokeWidth={4.5}
              transform={`rotate(${deg})`}
            />
          ))}
          <circle cx={0} cy={0} r={240} fill="#4A5B70" stroke={INK} strokeWidth={6} />
          <circle cx={0} cy={0} r={185} fill="#2C3B4E" stroke={INK} strokeWidth={5} />
          {[0, 90, 180, 270].map((deg) => (
            <rect
              key={deg}
              x={-10}
              y={-185}
              width={20}
              height={125}
              fill="#6E7F94"
              stroke={INK}
              strokeWidth={4}
              transform={`rotate(${deg})`}
            />
          ))}
          <circle cx={0} cy={0} r={62} fill="#F4B942" stroke={INK} strokeWidth={5.5} />
        </g>
      </g>

      {/* Comic Clock Face behind figure */}
      <g transform="translate(540, 740)" opacity={(1 - departureProgress * 0.85) * 0.55}>
        <circle cx={0} cy={0} r={154} fill="#FFFBF0" stroke={INK} strokeWidth={5.5} />
        <line x1={0} y1={0} x2={0} y2={-106} stroke="#D93829" strokeWidth={7} strokeLinecap="round" transform={`rotate(${localFrame * 3.2})`} />
        <line x1={0} y1={0} x2={0} y2={-68} stroke={INK} strokeWidth={8} strokeLinecap="round" transform={`rotate(${localFrame * 0.45})`} />
        <circle cx={0} cy={0} r={12} fill="#F4B942" stroke={INK} strokeWidth={4} />
      </g>

      {/* Faceless comic figure walking on wheel, then stepping free */}
      <g
        transform={`translate(540, ${910 - departureProgress * 80})`}
        opacity={1 - departureProgress * 0.9}
      >
        <FacelessCharacter
          pose={localFrame < stopFrame ? 'walking' : 'empty-handed'}
          phase={localFrame < stopFrame ? localFrame * 0.24 : 0}
          holdBriefcase={localFrame < stopFrame}
          wearPeci={wearPeci}
          accentHex={accentHex}
          scale={1.34}
          tone="obsidian"
        />
      </g>

      {/* Closing Comic Book Splash Panel Emblem */}
      <g opacity={endCardOpacity} transform="translate(540, 770) rotate(-1.5)">
        <polygon
          points={buildComicBurst(16, 268 + energy * 24, 212)}
          fill="#FDE073"
          stroke={INK}
          strokeWidth={5.5}
          strokeLinejoin="round"
        />
        <rect x={-268 + 10} y={-92 + 10} width={536} height={192} fill={INK} />
        <rect x={-268} y={-92} width={536} height={192} fill="#FFFBF0" stroke={INK} strokeWidth={6} />
        <text
          x={0}
          y={-6}
          textAnchor="middle"
          fill={INK}
          fontFamily='"Bangers", "Plus Jakarta Sans", sans-serif'
          fontSize={headline.length > 18 ? 50 : 62}
          letterSpacing="0.06em"
        >
          {headline.toUpperCase()}
        </text>
        {sublabel && (
          <g transform="translate(0, 52)">
            <rect x={-205} y={-30} width={410} height={52} fill="#FDE073" stroke={INK} strokeWidth={4} />
            <text
              x={0}
              y={10}
              textAnchor="middle"
              fill="#B91C1C"
              fontFamily='"Bangers", "Plus Jakarta Sans", sans-serif'
              fontSize={sublabel.length > 20 ? 38 : 46}
              letterSpacing="0.06em"
            >
              {sublabel.toUpperCase()}
            </text>
          </g>
        )}
      </g>
    </svg>
  );
};
