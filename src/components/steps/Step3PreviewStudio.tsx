import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Player, PlayerRef } from '@remotion/player';
import {
  ArrowLeft,
  ArrowRight,
  Frame,
  ImagePlus,
  Loader2,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Subtitles,
  Upload,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { HatiHatiDuniaComposition } from '../../remotion/HatiHatiDuniaComposition';
import {
  ASPECT_PRESETS,
  COMIC_PANEL_CATALOG,
  ComicThemeGroup,
  KEN_BURNS_LABELS,
  SCENE_VISUAL_GRADES,
  THEME_GROUP_LABELS,
  VISUAL_MOOD_PRESETS,
  VideoProject,
  VisualMoodPreset,
  buildLockedVisualPrompt,
  computeSceneFrameBounds,
  detectLectureTheme,
  getComicPanelBySrc,
} from '../../remotion/projectSchema';

interface Step3PreviewStudioProps {
  project: VideoProject;
  onUpdateProject: (next: VideoProject) => void;
  syncingVisuals: boolean;
  visualSyncError: string | null;
  visualSyncNotice: string | null;
  regeneratingSceneId: string | null;
  uploadingImages: boolean;
  uploadingSceneId: string | null;
  matchingUploadedImages: boolean;
  onResyncVisuals: () => void;
  onRegenerateScene: (sceneIndex: number) => void;
  onUploadSceneImage: (sceneIndex: number, file: File) => void;
  onUploadBatchImages: (files: FileList | File[]) => void;
  onRemoveUploadedImage: (imageId: string) => void;
  onMatchUploadedImages: () => void;
  onBack: () => void;
  onNext: () => void;
}

const RATES = [0.75, 1, 1.25];
const PLAYER_STYLE: React.CSSProperties = { width: '100%', height: '100%' };
const MOOD_LIST: VisualMoodPreset[] = [
  'warm-dawn-hope',
  'noir-rain-reflection',
  'desert-journey',
];
const THEME_GROUP_ORDER: ComicThemeGroup[] = [
  'keluarga-hati',
  'ibadah-quran',
  'sedekah-sosial',
  'sabar-ujian',
  'hijrah-harapan',
  'dunia-harta',
];

function formatSecClock(frame: number, fps: number): string {
  const sec = Math.max(0, Math.floor(frame / fps));
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function computePreviewFocusFrame(project: VideoProject): number {
  const firstCue = project.subtitles[0];
  const target = firstCue
    ? Math.round(firstCue.startSec * project.fps) + 6
    : Math.min(36, Math.floor(project.durationInFrames * 0.15));
  return Math.max(0, Math.min(Math.max(0, project.durationInFrames - 1), target));
}

export const Step3PreviewStudio: React.FC<Step3PreviewStudioProps> = ({
  project,
  onUpdateProject,
  syncingVisuals,
  visualSyncError,
  visualSyncNotice,
  regeneratingSceneId,
  uploadingImages,
  uploadingSceneId,
  matchingUploadedImages,
  onResyncVisuals,
  onRegenerateScene,
  onUploadSceneImage,
  onUploadBatchImages,
  onRemoveUploadedImage,
  onMatchUploadedImages,
  onBack,
  onNext,
}) => {
  const playerRef = useRef<PlayerRef | null>(null);
  const batchUploadInputRef = useRef<HTMLInputElement | null>(null);
  const projectRef = useRef(project);
  projectRef.current = project;
  const wasSyncingRef = useRef(false);
  const [currentFrame, setCurrentFrame] = useState<number>(() =>
    computePreviewFocusFrame(project),
  );
  const [isPlaying, setIsPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);

  const aspectCfg = ASPECT_PRESETS[project.aspect] ?? ASPECT_PRESETS.reels;
  const moodCfg =
    VISUAL_MOOD_PRESETS[project.moodPreset] ?? VISUAL_MOOD_PRESETS['warm-dawn-hope'];
  const boundedScenes = useMemo(
    () =>
      computeSceneFrameBounds(
        project.scenes,
        project.durationInFrames,
        project.fps,
      ),
    [project.scenes, project.durationInFrames, project.fps],
  );
  const playerInputProps = useMemo(
    () => ({
      project,
      showSubtitles: project.showSubtitles,
      showSafeZone: project.showSafeZone,
      mutedAudio: muted,
    }),
    [project, muted],
  );
  const activeScene =
    boundedScenes.find((s) => currentFrame >= s.startFrame && currentFrame < s.endFrame) ??
    boundedScenes[0];

  const detectedTheme = useMemo(
    () =>
      detectLectureTheme(
        `${project.title} ${project.subtitles.map((c) => c.text).join(' ')}`,
      ),
    [project.title, project.subtitles],
  );

  const uploadedImages = project.uploadedImages ?? [];

  const handleSelectScenePanel = (sceneIndex: number, panelSrc: string) => {
    const uploadedAsset = uploadedImages.find((img) => img.imageSrc === panelSrc);
    if (uploadedAsset) {
      onUpdateProject({
        ...project,
        scenes: project.scenes.map((s, idx) =>
          idx === sceneIndex
            ? {
                ...s,
                panelImageSrc: uploadedAsset.imageSrc,
                sceneGrade: 'auto',
                flipX: false,
                visualNote: uploadedAsset.caption || `Gambar manual: ${uploadedAsset.filename}`,
              }
            : s,
        ),
      });
      return;
    }

    const picked = getComicPanelBySrc(panelSrc);
    if (!picked) return;
    onUpdateProject({
      ...project,
      scenes: project.scenes.map((s, idx) =>
        idx === sceneIndex
          ? {
              ...s,
              panelImageSrc: picked.imageSrc,
              sceneGrade: picked.defaultGrade,
              flipX: false,
              visualPrompt: buildLockedVisualPrompt(
                `${picked.label} — ${picked.framingNote}`,
                project.moodPreset,
              ),
            }
          : s,
      ),
    });
  };

  const currentSec = currentFrame / Math.max(1, project.fps);
  const activeSubtitle = project.subtitles.find(
    (c) => currentSec >= c.startSec && currentSec <= c.endSec,
  );

  useEffect(() => {
    const player = playerRef.current;
    if (!player) return;
    const initial = computePreviewFocusFrame(projectRef.current);
    player.seekTo(initial);
    setCurrentFrame((prev) => (prev === initial ? prev : initial));

    const onFrame = (e: { detail: { frame: number } }) => {
      const nextFrame = e.detail.frame;
      setCurrentFrame((prev) => (prev === nextFrame ? prev : nextFrame));
    };
    const onPlay = () => setIsPlaying((prev) => (prev ? prev : true));
    const onPause = () => setIsPlaying((prev) => (prev ? false : prev));
    const onEnded = () => setIsPlaying((prev) => (prev ? false : prev));

    player.addEventListener('frameupdate', onFrame);
    player.addEventListener('play', onPlay);
    player.addEventListener('pause', onPause);
    player.addEventListener('ended', onEnded);

    return () => {
      player.removeEventListener('frameupdate', onFrame);
      player.removeEventListener('play', onPlay);
      player.removeEventListener('pause', onPause);
      player.removeEventListener('ended', onEnded);
    };
  }, [project.audioSrc, project.durationInFrames, project.aspect]);

  useEffect(() => {
    if (wasSyncingRef.current && !syncingVisuals && !isPlaying) {
      const target = computePreviewFocusFrame(projectRef.current);
      setCurrentFrame((prev) => (prev === target ? prev : target));
      playerRef.current?.seekTo(target);
    }
    wasSyncingRef.current = syncingVisuals;
  }, [syncingVisuals, isPlaying]);

  const handleSeek = (frame: number) => {
    const clamped = Math.max(0, Math.min(project.durationInFrames - 1, Math.round(frame)));
    setCurrentFrame((prev) => (prev === clamped ? prev : clamped));
    playerRef.current?.seekTo(clamped);
  };

  const handleTogglePlay = () => {
    if (!playerRef.current) return;
    if (isPlaying) playerRef.current.pause();
    else playerRef.current.play();
  };

  const handleRestart = () => {
    handleSeek(0);
    playerRef.current?.play();
  };

  const waveformBars = useMemo(
    () =>
      Array.from({ length: 84 }, (_, idx) => {
        const env = project.audioEnvelope;
        if (!env.length) return 18;
        const pos = Math.floor((idx / 84) * env.length);
        return Math.max(12, env[pos] ?? 12);
      }),
    [project.audioEnvelope],
  );

  const progressPct = (currentFrame / Math.max(1, project.durationInFrames - 1)) * 100;

  return (
    <section className="mx-auto max-w-[1340px] space-y-5">
      <div className="grid grid-cols-1 items-start gap-7 lg:grid-cols-[436px_minmax(0,1fr)] xl:gap-9">
        {/* Left: Real-Time Synchronized 9:16 Graphic Novel Player + Transport */}
        <div className="flex flex-col items-center gap-3.5 lg:sticky lg:top-20">
          <div
            data-testid="remotion-reel-stage"
            data-current-frame={currentFrame}
            className={`relative overflow-hidden rounded-[20px] border border-white/[0.11] bg-[#090C14] shadow-[0_24px_64px_rgba(0,0,0,0.68)] ${
              project.aspect === 'reels'
                ? 'aspect-[9/16] w-full max-w-[315px] lg:h-[min(556px,calc(100vh-305px))] lg:w-auto'
                : project.aspect === 'square'
                  ? 'aspect-square w-full max-w-[400px]'
                  : 'aspect-video w-full max-w-[436px]'
            }`}
          >
            <Player
              key={`${project.audioSrc}-${project.aspect}-${project.durationInFrames}`}
              ref={playerRef}
              component={HatiHatiDuniaComposition}
              inputProps={playerInputProps}
              durationInFrames={project.durationInFrames}
              compositionWidth={aspectCfg.width}
              compositionHeight={aspectCfg.height}
              fps={project.fps}
              playbackRate={playbackRate}
              style={PLAYER_STYLE}
              controls={false}
              loop
              clickToPlay
              acknowledgeRemotionLicense
            />
          </div>

          {/* Synchronized Transport Controls */}
          <div className="w-full max-w-[436px] rounded-xl border border-white/[0.08] bg-[#12141A] p-3.5 space-y-2.5">
            <div className="relative flex h-8 items-end gap-[2px]">
              {waveformBars.map((val, idx) => (
                <div
                  key={idx}
                  aria-hidden="true"
                  className="flex-1 rounded-full"
                  style={{
                    height: `${Math.max(16, val)}%`,
                    backgroundColor:
                      (idx / waveformBars.length) * 100 <= progressPct
                        ? project.accentHex
                        : 'rgba(244, 239, 230, 0.16)',
                  }}
                />
              ))}
              <input
                type="range"
                aria-label="Geser posisi waktu pratinjau"
                min={0}
                max={Math.max(1, project.durationInFrames - 1)}
                value={currentFrame}
                onChange={(e) => handleSeek(Number(e.target.value))}
                className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
              />
            </div>

            <div className="flex items-center justify-between font-mono text-xs tabular-nums text-[#9B968D]">
              <span>
                {formatSecClock(currentFrame, project.fps)} /{' '}
                {formatSecClock(project.durationInFrames, project.fps)}
              </span>
              <span>
                Frame {String(currentFrame).padStart(4, '0')} / {project.durationInFrames}
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] pt-2.5">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleTogglePlay}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#D4A853] px-3.5 text-xs font-semibold text-[#0A0B0E] hover:bg-[#E2B968]"
                >
                  {isPlaying ? (
                    <>
                      <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Jeda</span>
                    </>
                  ) : (
                    <>
                      <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                      <span>Putar</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleRestart}
                  aria-label="Ulangi dari awal"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/[0.1] text-[#D7D1C7] hover:text-white"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => setMuted((m) => !m)}
                  aria-label={muted ? 'Aktifkan suara' : 'Bisukan suara'}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/[0.1] text-[#D7D1C7] hover:text-white"
                >
                  {muted ? (
                    <VolumeX className="h-3.5 w-3.5 text-rose-300" aria-hidden="true" />
                  ) : (
                    <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    onUpdateProject({ ...project, showSubtitles: !project.showSubtitles })
                  }
                  aria-pressed={project.showSubtitles}
                  className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium ${
                    project.showSubtitles
                      ? 'border-[#D4A853]/50 bg-[#D4A853]/15 text-[#E8BC66]'
                      : 'border-white/[0.09] text-[#9B968D]'
                  }`}
                >
                  <Subtitles className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Subtitle</span>
                </button>

                {project.aspect === 'reels' && (
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateProject({ ...project, showSafeZone: !project.showSafeZone })
                    }
                    aria-pressed={project.showSafeZone}
                    className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium ${
                      project.showSafeZone
                        ? 'border-[#D4A853]/50 bg-[#D4A853]/15 text-[#E8BC66]'
                        : 'border-white/[0.09] text-[#9B968D]'
                    }`}
                  >
                    <Frame className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Area Aman</span>
                  </button>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-white/[0.06] pt-2 text-xs text-[#9B968D]">
              <span>Kecepatan putar</span>
              <div className="flex items-center gap-1 rounded-md bg-[#0A0B0E] p-0.5">
                {RATES.map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setPlaybackRate(r)}
                    className={`rounded px-2 py-0.5 font-mono text-xs tabular-nums ${
                      playbackRate === r ? 'bg-[#202430] text-[#F4EFE6]' : 'text-[#8B867D]'
                    }`}
                  >
                    {r}x
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Right: Visual Mood Switcher & Per-Scene Graphic Novel Cards with Regenerate Scene */}
        <div className="space-y-4">
          <div className="flex flex-col gap-3 border-b border-white/[0.08] pb-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#9B968D]">
                <span>Tahap 3 dari 4</span>
                <span aria-hidden="true">·</span>
                <span>Tema: {detectedTheme.label}</span>
                <span aria-hidden="true">·</span>
                <span>
                  {aspectCfg.width} × {aspectCfg.height} ({aspectCfg.ratioLabel})
                </span>
                <span aria-hidden="true">·</span>
                <span>{moodCfg.name}</span>
              </div>
              <h1 className="font-display text-3xl font-semibold text-[#F4EFE6]">
                Visual Panel Komik &amp; Pratinjau
              </h1>
              <p className="text-sm text-[#9B968D]">
                Setiap panel komik 9:16 faceless bergerak dengan efek Ken Burns 2.5D tersinkron
                langsung dengan suara ceramah asli.
              </p>
            </div>

            <button
              type="button"
              onClick={onResyncVisuals}
              disabled={syncingVisuals}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#D4A853]/45 bg-[#D4A853]/12 px-3.5 py-2 text-xs font-medium text-[#E8BC66] transition-colors hover:bg-[#D4A853]/20 disabled:opacity-55"
            >
              {syncingVisuals ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>
                {syncingVisuals ? 'Menyelaraskan Panel...' : 'Sinkronkan Semua Panel'}
              </span>
            </button>
          </div>

          {/* Sync Status Feedback */}
          {syncingVisuals && (
            <div
              role="status"
              className="flex items-center gap-3 rounded-xl border border-[#D4A853]/35 bg-[#D4A853]/[0.08] px-4 py-3 text-xs text-[#F4EFE6]"
            >
              <Loader2
                className="h-4 w-4 shrink-0 animate-spin text-[#E8BC66]"
                aria-hidden="true"
              />
              <span>
                Menyelaraskan seluruh panel komik faceless, arah kamera Ken Burns, dan warna
                suasana dengan naskah terbaru...
              </span>
            </div>
          )}

          {visualSyncError && !syncingVisuals && (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-400/35 bg-rose-500/10 px-4 py-3 text-xs text-rose-200"
            >
              <span>{visualSyncError}</span>
              <button
                type="button"
                onClick={onResyncVisuals}
                className="rounded-md border border-rose-300/40 px-2.5 py-1 font-medium text-rose-100 hover:bg-rose-400/15"
              >
                Coba Lagi
              </button>
            </div>
          )}

          {visualSyncNotice && !syncingVisuals && !visualSyncError && (
            <div
              role="status"
              className="rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-200"
            >
              {visualSyncNotice}
            </div>
          )}

          {/* Quick Mood Switcher */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/[0.08] bg-[#12141A] px-4 py-3">
            <span className="text-xs font-medium text-[#C5BFB4]">Mood Grading:</span>
            <div className="flex flex-wrap items-center gap-1.5">
              {MOOD_LIST.map((moodId) => {
                const cfg = VISUAL_MOOD_PRESETS[moodId];
                const selected = project.moodPreset === moodId;
                return (
                  <button
                    key={moodId}
                    type="button"
                    onClick={() =>
                      onUpdateProject({
                        ...project,
                        moodPreset: moodId,
                        accentHex: cfg.accentHex,
                      })
                    }
                    aria-pressed={selected}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                      selected
                        ? 'border-[#D4A853] bg-[#D4A853]/15 text-[#F4EFE6]'
                        : 'border-white/[0.08] bg-[#0A0B0E]/60 text-[#9B968D] hover:border-white/25 hover:text-[#F4EFE6]'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: cfg.accentHex }}
                    />
                    <span>{cfg.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Batch Custom Image Upload + AI Narrative Matching */}
          <div
            data-testid="custom-image-gallery-panel"
            className="rounded-xl border border-white/[0.08] bg-[#12141A] px-4 py-3 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="min-w-0">
                <h2 className="text-xs font-semibold text-[#F4EFE6]">
                  Gambar Sendiri (Per Adegan / Upload Banyak)
                  {uploadedImages.length > 0 && (
                    <span className="ml-2 font-mono text-[11px] font-normal text-[#E8BC66]">
                      {uploadedImages.length} file
                    </span>
                  )}
                </h2>
                <p className="mt-0.5 text-[11px] text-[#8B867D]">
                  Unggah banyak gambar sekaligus lalu biarkan AI mencocokkannya ke setiap adegan
                  sesuai narasi teks, atau unggah manual per adegan.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={batchUploadInputRef}
                  type="file"
                  multiple
                  accept="image/jpeg,image/png,image/webp"
                  data-testid="batch-image-upload-input"
                  aria-label="Unggah banyak gambar sekaligus"
                  className="sr-only"
                  onChange={(e) => {
                    if (e.target.files && e.target.files.length > 0) {
                      onUploadBatchImages(e.target.files);
                    }
                    e.target.value = '';
                  }}
                />
                <button
                  type="button"
                  disabled={uploadingImages || matchingUploadedImages}
                  onClick={() => batchUploadInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.12] bg-[#0A0B0E] px-3 py-1.5 text-xs font-medium text-[#F4EFE6] transition-colors hover:border-[#D4A853]/55 hover:text-[#E8BC66] disabled:opacity-50"
                >
                  {uploadingImages ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>{uploadingImages ? 'Mengunggah...' : 'Upload Banyak Gambar'}</span>
                </button>

                <button
                  type="button"
                  data-testid="ai-match-uploaded-btn"
                  disabled={
                    uploadedImages.length === 0 ||
                    uploadingImages ||
                    matchingUploadedImages ||
                    syncingVisuals
                  }
                  onClick={onMatchUploadedImages}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#D4A853] px-3 py-1.5 text-xs font-semibold text-[#0A0B0E] transition-colors hover:bg-[#E2B968] disabled:opacity-40"
                >
                  {matchingUploadedImages ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>
                    {matchingUploadedImages
                      ? 'AI Mencocokkan...'
                      : 'AI Cocokkan ke Narasi'}
                  </span>
                </button>
              </div>
            </div>

            {uploadedImages.length > 0 && (
              <div
                data-testid="uploaded-images-strip"
                className="flex gap-2 overflow-x-auto pb-1"
              >
                {uploadedImages.map((img, idx) => {
                  const activeIdx = boundedScenes.findIndex((s) => s.id === activeScene?.id);
                  const targetIdx = activeIdx >= 0 ? activeIdx : 0;
                  const isUsedInActive = activeScene?.panelImageSrc === img.imageSrc;
                  return (
                    <div
                      key={img.id}
                      data-testid={`uploaded-image-thumb-${idx}`}
                      className={`group relative w-[64px] shrink-0 overflow-hidden rounded-lg border bg-[#0A0B0E] transition-colors ${
                        isUsedInActive
                          ? 'border-[#D4A853]'
                          : 'border-white/[0.12] hover:border-white/30'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => handleSelectScenePanel(targetIdx, img.imageSrc)}
                        title={
                          img.caption
                            ? `${img.filename} — ${img.caption} (Klik untuk pasang ke Adegan ${targetIdx + 1})`
                            : `${img.filename} (Klik untuk pasang ke Adegan ${targetIdx + 1})`
                        }
                        aria-label={`Pasang gambar ${img.filename} ke adegan aktif`}
                        className="block w-full text-left focus-visible:outline-2 focus-visible:outline-[#D4A853]"
                      >
                        <div className="aspect-[9/16] w-full overflow-hidden">
                          <img
                            src={img.imageSrc}
                            alt={img.caption || img.filename}
                            className="h-full w-full object-cover"
                          />
                        </div>
                        <div className="truncate px-1 py-0.5 text-[9px] text-[#C5BFB4]">
                          {img.caption || img.filename}
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemoveUploadedImage(img.id)}
                        aria-label={`Hapus gambar ${img.filename}`}
                        className="absolute right-0.5 top-0.5 inline-flex h-4 w-4 items-center justify-center rounded bg-black/75 text-[#D7D1C7] opacity-85 transition-opacity hover:bg-rose-600 hover:text-white"
                      >
                        <X className="h-2.5 w-2.5" aria-hidden="true" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Active Cue Readout */}
          {activeScene && activeSubtitle && (
            <div className="rounded-xl border border-white/[0.08] bg-[#12141A] px-4 py-3">
              <div className="flex items-baseline justify-between gap-2 text-[11px] text-[#8B867D]">
                <span>Sedang tampil · {activeScene.title}</span>
                <span className="font-mono tabular-nums">
                  {activeScene.startSec.toFixed(1)}s–{activeScene.endSec.toFixed(1)}s
                </span>
              </div>
              <p className="mt-1 text-xs font-medium text-[#E8BC66]">
                “{activeSubtitle.text}”
              </p>
            </div>
          )}

          {/* Scene Visual Cards with Thumbnail & Regenerate Scene Button */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <h2 className="font-semibold text-[#F4EFE6]">
                Panel Komik per Adegan ({boundedScenes.length})
              </h2>
              <span className="text-[#8B867D]">
                Klik kartu untuk lompat · Regenerate untuk variasi baru
              </span>
            </div>

            <div className="max-h-[455px] space-y-2.5 overflow-y-auto pr-1">
              {boundedScenes.map((scene, idx) => {
                const isActive = scene.id === activeScene?.id;
                const isRegenerating = regeneratingSceneId === scene.id;
                const motionLabel =
                  KEN_BURNS_LABELS[scene.kenBurnsMotion ?? 'zoom-in'] ?? 'Slow Zoom In';
                const gradeCfg =
                  scene.sceneGrade && scene.sceneGrade !== 'auto'
                    ? SCENE_VISUAL_GRADES[scene.sceneGrade]
                    : undefined;
                const thumbFilter = gradeCfg?.cssFilter || moodCfg.cssFilter;
                const firstCueInScene = project.subtitles.find(
                  (c) => c.startSec >= scene.startSec - 0.15 && c.startSec < scene.endSec,
                );
                const jumpFrame = firstCueInScene
                  ? Math.min(
                      scene.endFrame - 1,
                      Math.max(
                        scene.startFrame,
                        Math.round(firstCueInScene.startSec * project.fps) + 6,
                      ),
                    )
                  : Math.min(
                      scene.endFrame - 1,
                      scene.startFrame +
                        Math.min(18, Math.floor((scene.endFrame - scene.startFrame) * 0.25)),
                    );

                return (
                  <div
                    key={`${scene.id}-${idx}`}
                    data-testid={`scene-visual-card-${idx}`}
                    className={`flex items-stretch gap-3 rounded-xl border p-3 transition-colors ${
                      isActive
                        ? 'border-[#D4A853]/65 bg-[#D4A853]/[0.08]'
                        : 'border-white/[0.08] bg-[#12141A] hover:border-white/20'
                    }`}
                  >
                    {/* Clickable 9:16 Comic Panel Thumbnail */}
                    <button
                      type="button"
                      onClick={() => handleSeek(jumpFrame)}
                      className="relative w-[62px] shrink-0 overflow-hidden rounded-lg border border-white/[0.12] bg-[#0A0B0E] focus-visible:outline-2 focus-visible:outline-[#D4A853]"
                      aria-label={`Lompat ke adegan ${idx + 1}: ${scene.title}`}
                    >
                      <div className="aspect-[9/16] w-full">
                        {scene.panelImageSrc ? (
                          <img
                            src={scene.panelImageSrc}
                            alt={scene.title}
                            className="h-full w-full object-cover"
                            style={{
                              filter: thumbFilter,
                              transform: scene.flipX ? 'scaleX(-1)' : undefined,
                            }}
                          />
                        ) : (
                          <div className="h-full w-full bg-[#191C26]" />
                        )}
                      </div>
                      <span className="absolute bottom-1 left-1 rounded bg-black/75 px-1 py-0.5 font-mono text-[10px] font-semibold text-[#E8BC66]">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                    </button>

                    {/* Scene Details + Manual 14-Theme Panel Switcher + Regenerate Button */}
                    <div className="flex min-w-0 flex-1 flex-col justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => handleSeek(jumpFrame)}
                        className="text-left focus-visible:outline-none"
                      >
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="truncate text-sm font-semibold text-[#F4EFE6]">
                            {scene.title}
                          </span>
                          <span className="font-mono text-[11px] tabular-nums text-[#8B867D] shrink-0">
                            {scene.startSec.toFixed(1)}s–{scene.endSec.toFixed(1)}s
                          </span>
                        </div>
                        <p className="mt-0.5 line-clamp-1 text-xs text-[#C5BFB4]">
                          {scene.transcript || scene.sceneConcept || scene.visualNote}
                        </p>
                      </button>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <div className="flex min-w-0 flex-1 items-center gap-2">
                          <select
                            aria-label={`Pilih panel komik untuk adegan ${idx + 1}`}
                            data-testid={`panel-select-${idx}`}
                            value={scene.panelImageSrc ?? ''}
                            onChange={(e) => {
                              handleSelectScenePanel(idx, e.target.value);
                              handleSeek(jumpFrame);
                            }}
                            className="max-w-[210px] truncate rounded-md border border-white/[0.1] bg-[#0A0B0E] px-2 py-1 text-[11px] text-[#D7D1C7] focus:border-[#D4A853] focus:outline-none"
                          >
                            {uploadedImages.length > 0 && (
                              <optgroup label="Gambar Upload Anda">
                                {uploadedImages.map((img) => (
                                  <option key={img.id} value={img.imageSrc}>
                                    {img.caption ? `${img.filename} — ${img.caption}` : img.filename}
                                  </option>
                                ))}
                              </optgroup>
                            )}
                            {THEME_GROUP_ORDER.map((group) => (
                              <optgroup key={group} label={THEME_GROUP_LABELS[group]}>
                                {COMIC_PANEL_CATALOG.filter((p) => p.themeGroup === group).map(
                                  (p) => (
                                    <option key={p.key} value={p.imageSrc}>
                                      {p.label}
                                    </option>
                                  ),
                                )}
                              </optgroup>
                            ))}
                          </select>
                          <span className="hidden font-mono text-[11px] text-[#8B867D] xl:inline">
                            {motionLabel}
                          </span>
                        </div>

                        <div className="flex shrink-0 items-center gap-1.5">
                          <label
                            className={`inline-flex cursor-pointer items-center gap-1 rounded-md border border-white/[0.12] bg-[#0A0B0E] px-2 py-1 text-[11px] font-medium text-[#D7D1C7] transition-colors hover:border-[#D4A853]/55 hover:text-[#E8BC66] ${
                              uploadingSceneId === scene.id || matchingUploadedImages
                                ? 'pointer-events-none opacity-50'
                                : ''
                            }`}
                          >
                            <input
                              type="file"
                              accept="image/jpeg,image/png,image/webp"
                              data-testid={`upload-scene-image-${idx}`}
                              aria-label={`Unggah gambar manual untuk adegan ${idx + 1}`}
                              className="sr-only"
                              disabled={uploadingSceneId === scene.id || matchingUploadedImages}
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) {
                                  onUploadSceneImage(idx, file);
                                  handleSeek(jumpFrame);
                                }
                                e.target.value = '';
                              }}
                            />
                            {uploadingSceneId === scene.id ? (
                              <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                            ) : (
                              <Upload className="h-3 w-3" aria-hidden="true" />
                            )}
                            <span>{uploadingSceneId === scene.id ? 'Unggah...' : 'Upload'}</span>
                          </label>

                          <button
                            type="button"
                            data-testid={`regenerate-scene-${idx}`}
                            disabled={
                              isRegenerating ||
                              syncingVisuals ||
                              matchingUploadedImages ||
                              uploadingSceneId === scene.id
                            }
                            onClick={() => onRegenerateScene(idx)}
                            className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-white/[0.12] bg-[#0A0B0E] px-2.5 py-1 text-[11px] font-medium text-[#E8BC66] transition-colors hover:border-[#D4A853]/55 hover:bg-[#D4A853]/12 disabled:opacity-50"
                          >
                            {isRegenerating ? (
                              <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                            ) : (
                              <RefreshCw className="h-3 w-3" aria-hidden="true" />
                            )}
                            <span>
                              {isRegenerating ? 'Membuat Variasi...' : 'Regenerate Scene'}
                            </span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Stage Navigation */}
      <div className="flex items-center justify-between border-t border-white/[0.08] pt-5">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 rounded-lg border border-white/[0.12] px-4 py-2.5 text-sm font-medium text-[#D7D1C7] transition-colors hover:border-white/25 hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Kembali ke Storyboard</span>
        </button>

        <button
          type="button"
          disabled={syncingVisuals}
          onClick={onNext}
          className="inline-flex items-center gap-2 rounded-lg bg-[#D4A853] px-5 py-2.5 text-sm font-semibold text-[#0A0B0E] transition-colors hover:bg-[#E2B968] disabled:opacity-45"
        >
          <span>Lanjut ke Tahap 4: Ekspor Video</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </section>
  );
};
