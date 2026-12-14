import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import {
  EditableScene,
  VISUAL_MOOD_PRESETS,
  VideoProject,
  VisualMoodPreset,
  computeSceneFrameBounds,
  createDefaultProject,
} from './projectSchema';
import { AtmosphereLayer } from './components/AtmosphereLayer';
import { KineticSubtitles } from './components/KineticSubtitles';
import { SafeZoneOverlay } from './components/SafeZoneOverlay';
import { AdaptiveStoryScene } from './scenes/AdaptiveStoryScene';
import { GraphicNovelPanelScene } from './scenes/GraphicNovelPanelScene';
import {
  Scene1MirageWarning,
  Scene2WorkNotAmbition,
  Scene3BriefStay,
  Scene4HoardingVault,
} from './scenes/ScenesPart1';
import {
  Scene5LeftForever,
  Scene6ExhaustionSchool,
  Scene7EmptyHanded,
  Scene8ClosingReflection,
} from './scenes/ScenesPart2';

export type HatiHatiDuniaProps = {
  project?: VideoProject;
  showSubtitles?: boolean;
  showSafeZone?: boolean;
  mutedAudio?: boolean;
};

const FONT_STYLESHEET_CSS = `
@import url('https://fonts.googleapis.com/css2?family=Bangers&family=JetBrains+Mono:wght@500;600&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap');
`;

const SceneTransitionWrap: React.FC<{
  durationFrames: number;
  skipFadeIn?: boolean;
  children: (localFrame: number) => React.ReactNode;
}> = ({ durationFrames, skipFadeIn = false, children }) => {
  const localFrame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const punchIn = skipFadeIn
    ? 1
    : spring({
        frame: localFrame,
        fps,
        config: { damping: 18, stiffness: 190, mass: 0.75 },
      });
  const fadeIn = skipFadeIn
    ? 1
    : interpolate(localFrame, [0, 8], [0, 1], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      });
  const fadeOut = interpolate(
    localFrame,
    [Math.max(0, durationFrames - 8), durationFrames],
    [1, 0],
    {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    },
  );
  const scale = skipFadeIn ? 1 : interpolate(punchIn, [0, 1], [0.975, 1]);

  return (
    <AbsoluteFill
      style={{
        opacity: Math.min(fadeIn, fadeOut),
        transform: `scale(${scale})`,
        transformOrigin: '50% 50%',
      }}
    >
      {children(localFrame)}
    </AbsoluteFill>
  );
};

function renderSceneVisual(
  scene: EditableScene,
  localFrame: number,
  durationFrames: number,
  energy: number,
  accentHex: string,
  wearPeci: boolean,
  moodPreset: VisualMoodPreset,
) {
  // Primary Dakwah Comic Studio graphic-novel artwork panel with 2.5D Ken Burns motion
  if (scene.panelImageSrc) {
    return (
      <GraphicNovelPanelScene
        panelImageSrc={scene.panelImageSrc}
        localFrame={localFrame}
        durationFrames={durationFrames}
        energy={energy}
        moodPreset={moodPreset}
        motion={scene.kenBurnsMotion}
        sceneGrade={scene.sceneGrade}
        flipX={scene.flipX}
        focalX={scene.focalX}
        focalY={scene.focalY}
      />
    );
  }

  const headline = scene.headline?.trim() || undefined;
  const sublabel = scene.sublabel?.trim() || undefined;

  switch (scene.visualType) {
    case 'adaptive-story':
    case 'dawn-journey':
    case 'knowledge-light':
    case 'heart-reflection':
      return (
        <AdaptiveStoryScene
          visualType={scene.visualType}
          localFrame={localFrame}
          durationFrames={durationFrames}
          energy={energy}
          accentHex={accentHex}
          headline={headline || scene.title}
          sublabel={sublabel}
          characterPose={scene.characterPose}
          propMotif={scene.propMotif}
          wearPeci={wearPeci}
        />
      );
    case 'mirage-warning':
      return (
        <Scene1MirageWarning
          localFrame={localFrame}
          durationFrames={durationFrames}
          energy={energy}
          accentHex={accentHex}
          headline={headline}
          wearPeci={wearPeci}
        />
      );
    case 'work-not-ambition':
      return (
        <Scene2WorkNotAmbition
          localFrame={localFrame}
          durationFrames={durationFrames}
          energy={energy}
          accentHex={accentHex}
          wearPeci={wearPeci}
        />
      );
    case 'brief-stay':
      return (
        <Scene3BriefStay
          localFrame={localFrame}
          durationFrames={durationFrames}
          energy={energy}
          accentHex={accentHex}
          wearPeci={wearPeci}
        />
      );
    case 'hoarding-vault':
      return (
        <Scene4HoardingVault
          localFrame={localFrame}
          durationFrames={durationFrames}
          energy={energy}
          accentHex={accentHex}
          sublabel={sublabel}
          wearPeci={wearPeci}
        />
      );
    case 'left-forever':
      return (
        <Scene5LeftForever
          localFrame={localFrame}
          durationFrames={durationFrames}
          energy={energy}
          accentHex={accentHex}
          headline={headline}
          wearPeci={wearPeci}
        />
      );
    case 'exhaustion-school':
      return (
        <Scene6ExhaustionSchool
          localFrame={localFrame}
          durationFrames={durationFrames}
          energy={energy}
          accentHex={accentHex}
          sublabel={sublabel}
          wearPeci={wearPeci}
        />
      );
    case 'empty-handed':
      return (
        <Scene7EmptyHanded
          localFrame={localFrame}
          durationFrames={durationFrames}
          energy={energy}
          accentHex={accentHex}
          wearPeci={wearPeci}
        />
      );
    case 'closing-reflection':
    default:
      return (
        <Scene8ClosingReflection
          localFrame={localFrame}
          durationFrames={durationFrames}
          energy={energy}
          accentHex={accentHex}
          headline={headline}
          sublabel={sublabel}
          wearPeci={wearPeci}
        />
      );
  }
}

function getEnvelopeEnergy(envelope: number[], frame: number): number {
  if (!envelope || envelope.length === 0) return 0.25;
  const idx = Math.max(0, Math.min(envelope.length - 1, Math.floor(frame)));
  const prev = envelope[Math.max(0, idx - 1)] ?? 0;
  const curr = envelope[idx] ?? 0;
  const next = envelope[Math.min(envelope.length - 1, idx + 1)] ?? 0;
  return Math.max(0, Math.min(1, (prev * 0.25 + curr * 0.5 + next * 0.25) / 100));
}

export const HatiHatiDuniaComposition: React.FC<HatiHatiDuniaProps> = ({
  project: projectProp,
  showSubtitles: showSubtitlesProp,
  showSafeZone: showSafeZoneProp,
  mutedAudio = false,
}) => {
  const frame = useCurrentFrame();
  const { width, height, durationInFrames, fps } = useVideoConfig();
  const project = projectProp ?? createDefaultProject();
  const showSubtitles = showSubtitlesProp ?? project.showSubtitles;
  const showSafeZone = showSafeZoneProp ?? project.showSafeZone;
  const moodPreset: VisualMoodPreset = project.moodPreset ?? 'warm-dawn-hope';
  const moodCfg = VISUAL_MOOD_PRESETS[moodPreset] ?? VISUAL_MOOD_PRESETS['warm-dawn-hope'];

  const energy = getEnvelopeEnergy(project.audioEnvelope, frame);
  const boundedScenes = computeSceneFrameBounds(project.scenes, durationInFrames, fps);
  const activeScene =
    boundedScenes.find((s) => frame >= s.startFrame && frame < s.endFrame) ??
    boundedScenes[0];
  const audioSrc = staticFile(project.audioSrc.replace(/^\//, ''));
  const isVertical = height > width;

  return (
    <AbsoluteFill
      style={{
        backgroundColor: moodCfg.paperColor,
        overflow: 'hidden',
      }}
    >
      <style>{FONT_STYLESHEET_CSS}</style>

      {/* Synchronized Original Preacher Voiceover Audio */}
      {!mutedAudio && project.audioSrc && <Audio src={audioSrc} volume={1} />}

      {/* Comic Book Page Gutter, Panel Frame & Ink Border */}
      <AtmosphereLayer
        frame={frame}
        energy={energy}
        mood={activeScene?.mood}
        paperColor={moodCfg.paperColor}
        accentHex={project.accentHex}
        showArch={isVertical}
      />

      {/* Dynamic Graphic Novel Scene Sequences clipped cleanly inside the inked panel border */}
      <AbsoluteFill
        style={
          isVertical
            ? {
                clipPath: 'inset(101px 59px 101px 59px round 8px)',
              }
            : {
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                clipPath: 'inset(41px 41px 41px 41px round 8px)',
              }
        }
      >
        <div
          style={
            isVertical
              ? { position: 'relative', width: '100%', height: '100%' }
              : {
                  position: 'relative',
                  width: width === height ? 1080 : 1080,
                  height: width === height ? 1080 : 1080,
                  transform: width > height ? 'scale(0.9)' : 'scale(0.84)',
                }
          }
        >
          {boundedScenes.map((scene, idx) => (
            <Sequence
              key={`${scene.id}-${idx}`}
              from={scene.startFrame}
              durationInFrames={scene.durationFrames}
            >
              <SceneTransitionWrap
                durationFrames={scene.durationFrames}
                skipFadeIn={idx === 0}
              >
                {(localFrame) =>
                  renderSceneVisual(
                    scene,
                    localFrame,
                    scene.durationFrames,
                    energy,
                    project.accentHex,
                    project.wearPeci,
                    moodPreset,
                  )
                }
              </SceneTransitionWrap>
            </Sequence>
          ))}
        </div>
      </AbsoluteFill>

      {/* Synchronized Kinetic Subtitles & Top Header */}
      <KineticSubtitles
        frame={frame}
        energy={energy}
        visible={showSubtitles}
        title={project.title}
        speaker={project.speaker}
        accentHex={project.accentHex}
        subtitles={project.subtitles}
      />

      {/* Optional Reels/TikTok Safe Zone Guide (for 9:16 vertical) */}
      {isVertical && <SafeZoneOverlay visible={showSafeZone} />}
    </AbsoluteFill>
  );
};
