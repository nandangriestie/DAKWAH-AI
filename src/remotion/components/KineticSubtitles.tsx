import React from 'react';
import { interpolate, spring, useVideoConfig } from 'remotion';
import { EditableSubtitle } from '../projectSchema';

interface KineticSubtitlesProps {
  frame: number;
  energy: number;
  visible: boolean;
  title: string;
  speaker: string;
  accentHex: string;
  subtitles: EditableSubtitle[];
}

export const KineticSubtitles: React.FC<KineticSubtitlesProps> = ({
  frame,
  energy,
  visible,
  title,
  speaker,
  accentHex,
  subtitles,
}) => {
  const { fps, width, height } = useVideoConfig();
  const isVertical = height > width;
  const currentSec = frame / fps;

  const activeCue =
    subtitles.find((c) => currentSec >= c.startSec && currentSec <= c.endSec) ?? null;

  const barMultipliers = [0.42, 0.76, 0.95, 1.0, 0.88, 0.68, 0.45];

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: isVertical
          ? '128px 92px 262px 92px'
          : height === width
            ? '64px 74px 72px 74px'
            : '56px 140px 68px 140px',
      }}
    >
      {/* Top Comic Book Issue Header Banner (classic narration header box) */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 10,
          opacity: interpolate(frame, [0, 14], [0, 1], { extrapolateRight: 'clamp' }),
        }}
      >
        <div
          style={{
            backgroundColor: '#FDE073',
            border: '4px solid #121216',
            boxShadow: '6px 6px 0px #121216',
            padding: isVertical ? '8px 24px' : '6px 22px',
            transform: 'rotate(-1.2deg)',
            maxWidth: isVertical ? 760 : 960,
          }}
        >
          <div
            style={{
              fontFamily: '"Bangers", "Plus Jakarta Sans", sans-serif',
              fontSize: isVertical ? 34 : 30,
              letterSpacing: '0.09em',
              textTransform: 'uppercase',
              color: '#121216',
              lineHeight: 1.08,
              textAlign: 'center',
            }}
          >
            {title}
          </div>
        </div>

        {speaker && (
          <div
            style={{
              backgroundColor: '#FFF9EC',
              border: '3px solid #121216',
              boxShadow: '4px 4px 0px #121216',
              padding: '4px 16px',
              fontFamily: '"Plus Jakarta Sans", sans-serif',
              fontSize: isVertical ? 20 : 18,
              fontWeight: 700,
              color: '#121216',
              letterSpacing: '0.03em',
              textAlign: 'center',
            }}
          >
            {speaker}
          </div>
        )}
      </div>

      {/* Lower safe-zone Comic Book Caption Box & Voice-Reactive Ink Bars */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 16,
          minHeight: isVertical ? 196 : 138,
          justifyContent: 'flex-end',
        }}
      >
        {visible && activeCue && (() => {
          const startFrame = Math.round(activeCue.startSec * fps);
          const endFrame = Math.max(startFrame + 5, Math.round(activeCue.endSec * fps));
          const localFrame = Math.max(0, frame - startFrame);
          const fadeOutStart = Math.max(startFrame, endFrame - 3);
          const pop = spring({
            frame: localFrame,
            fps,
            config: { damping: 18, stiffness: 320, mass: 0.5 },
          });
          const exitOpacity = interpolate(frame, [fadeOutStart, endFrame], [1, 0], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          });
          const translateY = interpolate(pop, [0, 1], [14, 0]);
          const scalePop = interpolate(pop, [0, 1], [0.95, 1]);

          const emphasis = activeCue.emphasisWord;
          const parts =
            emphasis && activeCue.text.includes(emphasis)
              ? activeCue.text.split(emphasis)
              : null;

          return (
            <div
              style={{
                opacity: Math.min(pop, exitOpacity),
                transform: `translateY(${translateY}px) scale(${scalePop})`,
                backgroundColor: '#FFFBF0',
                border: '5px solid #121216',
                boxShadow: '9px 9px 0px #121216',
                padding: isVertical ? '20px 30px' : '16px 28px',
                maxWidth: isVertical ? 820 : 1140,
                textAlign: 'center',
                position: 'relative',
              }}
            >
              {/* Classic comic top corner accent strip */}
              <div
                style={{
                  position: 'absolute',
                  top: -12,
                  left: 24,
                  height: 10,
                  width: 66,
                  backgroundColor: accentHex,
                  border: '3px solid #121216',
                }}
              />
              <p
                style={{
                  margin: 0,
                  fontFamily: '"Plus Jakarta Sans", sans-serif',
                  fontSize: isVertical ? 38 : 33,
                  lineHeight: 1.28,
                  fontWeight: 800,
                  color: '#121216',
                  letterSpacing: '-0.01em',
                  textWrap: 'balance',
                }}
              >
                {parts ? (
                  <>
                    {parts[0]}
                    <span
                      style={{
                        color: '#B91C1C',
                        backgroundColor: '#FDE073',
                        padding: '0 8px',
                        boxShadow: 'inset 0 -3px 0 #121216',
                      }}
                    >
                      {emphasis}
                    </span>
                    {parts.slice(1).join(emphasis)}
                  </>
                ) : (
                  activeCue.text
                )}
              </p>
            </div>
          );
        })()}

        {/* Chunky comic-inked voice energy equalizer bars */}
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-end',
            gap: 8,
            height: 28,
            padding: '4px 14px',
            backgroundColor: '#FFFBF0',
            border: '3px solid #121216',
            boxShadow: '4px 4px 0px #121216',
          }}
        >
          {barMultipliers.map((mult, idx) => {
            const wave = 0.62 + 0.38 * Math.sin(frame * 0.32 + idx * 0.9);
            const h = Math.max(5, Math.round(5 + energy * 18 * mult * wave));
            return (
              <div
                key={idx}
                style={{
                  width: 7,
                  height: h,
                  backgroundColor: idx === 3 ? '#D93829' : accentHex,
                  border: '2px solid #121216',
                }}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
};
