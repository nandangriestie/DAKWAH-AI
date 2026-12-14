import React, { useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ImagePlus,
  Loader2,
  Play,
  Plus,
  RefreshCw,
  Sparkles,
  Subtitles,
  Trash2,
  Upload,
  Wand2,
} from 'lucide-react';
import {
  COMIC_PANEL_CATALOG,
  EditableScene,
  EditableSubtitle,
  KEN_BURNS_LABELS,
  VideoProject,
  buildLockedVisualPrompt,
  detectLectureTheme,
  matchComicPanelForConcept,
  syncSceneTranscriptToSubtitles,
  syncSubtitlesToSceneTranscripts,
} from '../../remotion/projectSchema';

interface Step2ScriptScenesProps {
  project: VideoProject;
  onUpdateProject: (next: VideoProject) => void;
  syncingScript: boolean;
  syncError: string | null;
  syncNotice: string | null;
  uploadingImages: boolean;
  uploadingSceneId: string | null;
  matchingUploadedImages: boolean;
  onResyncFromAudio: () => void;
  onUploadSceneImage: (sceneIndex: number, file: File) => void;
  onUploadBatchImages: (files: FileList | File[]) => void;
  onMatchUploadedImages: () => void;
  onBack: () => void;
  onNext: () => void;
}

type EditorTab = 'storyboard' | 'subtitles';

export const Step2ScriptScenes: React.FC<Step2ScriptScenesProps> = ({
  project,
  onUpdateProject,
  syncingScript,
  syncError,
  syncNotice,
  uploadingImages,
  uploadingSceneId,
  matchingUploadedImages,
  onResyncFromAudio,
  onUploadSceneImage,
  onUploadBatchImages,
  onMatchUploadedImages,
  onBack,
  onNext,
}) => {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const batchUploadRef = useRef<HTMLInputElement | null>(null);
  const [activeTab, setActiveTab] = useState<EditorTab>('storyboard');
  const uploadedCount = project.uploadedImages?.length ?? 0;

  const playFromSec = (sec: number) => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.currentTime = Math.max(0, Math.min(project.durationSec - 0.1, sec));
    audio.play().catch(() => {});
  };

  const updateScene = (index: number, patch: Partial<EditableScene>) => {
    const nextScenes = project.scenes.map((s, i) => (i === index ? { ...s, ...patch } : s));
    const nextSubtitles =
      typeof patch.transcript === 'string'
        ? syncSceneTranscriptToSubtitles(nextScenes, project.subtitles, index, patch.transcript)
        : project.subtitles;
    onUpdateProject({
      ...project,
      scenes: nextScenes,
      subtitles: nextSubtitles,
      needsVisualSync: true,
    });
  };

  const detectedTheme = detectLectureTheme(
    `${project.title} ${project.subtitles.map((c) => c.text).join(' ')}`,
  );

  const addScene = () => {
    const lastEnd = project.scenes[project.scenes.length - 1]?.endSec ?? 0;
    const startSec = Number(Math.max(0, Math.min(project.durationSec - 5, lastEnd)).toFixed(1));
    const endSec = Number(Math.min(project.durationSec, startSec + 6.5).toFixed(1));
    const usedPanels = new Set(
      project.scenes.map((s) => s.panelImageSrc).filter((src): src is string => Boolean(src)),
    );
    const panel =
      matchComicPanelForConcept({
        text: `${project.title} adegan ${project.scenes.length + 1}`,
        topicContext: `${project.title} ${project.subtitles.map((c) => c.text).join(' ')}`,
        moodPreset: project.moodPreset,
        sceneIndex: project.scenes.length,
        excludeImageSrcs: usedPanels.size < COMIC_PANEL_CATALOG.length ? usedPanels : undefined,
      }) ?? COMIC_PANEL_CATALOG[project.scenes.length % COMIC_PANEL_CATALOG.length];
    const nextScene: EditableScene = {
      id: `scene-${Date.now()}`,
      title: panel.label,
      visualType: 'adaptive-story',
      startSec,
      endSec: Math.max(startSec + 1, endSec),
      transcript: 'Tambahkan kutipan transkrip ceramah Indonesia untuk adegan ini.',
      sceneConcept: `${panel.label} (${panel.framingNote})`,
      visualPrompt: buildLockedVisualPrompt(`${panel.label} — ${panel.framingNote}`, project.moodPreset),
      panelImageSrc: panel.imageSrc,
      kenBurnsMotion: panel.defaultMotion,
      sceneGrade: panel.defaultGrade,
      focalX: 0.5,
      focalY: 0.45,
      visualNote: `${panel.label} (${panel.framingNote})`,
    };
    onUpdateProject({
      ...project,
      scenes: [...project.scenes, nextScene],
      needsVisualSync: true,
    });
  };

  const removeScene = (index: number) => {
    if (project.scenes.length <= 1) return;
    onUpdateProject({
      ...project,
      scenes: project.scenes.filter((_, i) => i !== index),
      needsVisualSync: true,
    });
  };

  const distributeScenesEvenly = () => {
    const count = Math.max(1, project.scenes.length);
    const step = project.durationSec / count;
    const nextScenes = project.scenes.map((s, idx) => ({
      ...s,
      startSec: Number((idx * step).toFixed(1)),
      endSec:
        idx === count - 1
          ? Number(project.durationSec.toFixed(1))
          : Number(((idx + 1) * step).toFixed(1)),
    }));
    onUpdateProject({
      ...project,
      scenes: syncSubtitlesToSceneTranscripts(nextScenes, project.subtitles),
      needsVisualSync: true,
    });
  };

  const updateSubtitle = (index: number, patch: Partial<EditableSubtitle>) => {
    const nextSubs = project.subtitles.map((c, i) => (i === index ? { ...c, ...patch } : c));
    onUpdateProject({
      ...project,
      subtitles: nextSubs,
      scenes: syncSubtitlesToSceneTranscripts(project.scenes, nextSubs),
      needsVisualSync: true,
    });
  };

  const addSubtitle = () => {
    const lastEnd = project.subtitles[project.subtitles.length - 1]?.endSec ?? 0.5;
    const startSec = Number(Math.min(project.durationSec - 1, lastEnd + 0.2).toFixed(1));
    const endSec = Number(Math.min(project.durationSec, startSec + 2.5).toFixed(1));
    const nextSub: EditableSubtitle = {
      id: Date.now(),
      startSec,
      endSec,
      text: 'Tambahkan kalimat ceramah Indonesia di sini.',
      emphasisWord: 'ceramah',
    };
    const nextSubs = [...project.subtitles, nextSub];
    onUpdateProject({
      ...project,
      subtitles: nextSubs,
      scenes: syncSubtitlesToSceneTranscripts(project.scenes, nextSubs),
      needsVisualSync: true,
    });
  };

  const removeSubtitle = (index: number) => {
    const nextSubs = project.subtitles.filter((_, i) => i !== index);
    onUpdateProject({
      ...project,
      subtitles: nextSubs,
      scenes: syncSubtitlesToSceneTranscripts(project.scenes, nextSubs),
      needsVisualSync: true,
    });
  };

  return (
    <section className="mx-auto max-w-[1280px] space-y-5">
      <div className="flex flex-col gap-4 border-b border-white/[0.08] pb-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#9B968D]">
            <span>Tahap 2 dari 4</span>
            <span aria-hidden="true">·</span>
            <span>Tema: {detectedTheme.label}</span>
            <span aria-hidden="true">·</span>
            <span>Segmen 5–8 detik</span>
          </div>
          <h1 className="font-display text-3xl font-semibold text-[#F4EFE6]">
            Storyboard Komik &amp; Transkrip AI
          </h1>
        </div>

        {/* Reference audio player + Gemini Auto-Storyboard trigger */}
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onResyncFromAudio}
            disabled={syncingScript}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4A853]/45 bg-[#D4A853]/12 px-3.5 py-2 text-xs font-medium text-[#E8BC66] transition-colors hover:bg-[#D4A853]/20 disabled:opacity-55"
          >
            {syncingScript ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>
              {syncingScript
                ? 'Menganalisis Audio...'
                : 'Analisis Ulang dengan Gemini'}
            </span>
          </button>

          <div className="flex items-center gap-3 rounded-lg border border-white/[0.08] bg-[#12141A] px-3 py-1.5">
            <span className="text-xs text-[#9B968D] whitespace-nowrap">Audio Asli</span>
            <audio
              ref={audioRef}
              key={project.audioSrc}
              src={project.audioSrc}
              controls
              className="h-8 w-[210px] sm:w-[260px]"
            />
          </div>
        </div>
      </div>

      {/* Auto-sync status feedback */}
      {syncingScript && (
        <div
          role="status"
          className="flex items-center gap-3 rounded-xl border border-[#D4A853]/35 bg-[#D4A853]/[0.08] px-4 py-3 text-xs text-[#F4EFE6]"
        >
          <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[#E8BC66]" aria-hidden="true" />
          <span>
            Gemini sedang mentranskripsi audio Bahasa Indonesia, membagi adegan 5–8 detik sesuai
            jeda alami, serta menyusun konsep &amp; prompt komik faceless...
          </span>
        </div>
      )}

      {syncError && !syncingScript && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-400/35 bg-rose-500/10 px-4 py-3 text-xs text-rose-200"
        >
          <span>{syncError}</span>
          <button
            type="button"
            onClick={onResyncFromAudio}
            className="rounded-md border border-rose-300/40 px-2.5 py-1 font-medium text-rose-100 hover:bg-rose-400/15"
          >
            Coba Analisis Lagi
          </button>
        </div>
      )}

      {syncNotice && !syncingScript && !syncError && (
        <div
          role="status"
          className="rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-200"
        >
          {syncNotice}
        </div>
      )}

      {/* Clean View Switcher: Storyboard Scenes vs Fine Subtitle Cues */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-lg border border-white/[0.08] bg-[#12141A] p-1">
          <button
            type="button"
            onClick={() => setActiveTab('storyboard')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              activeTab === 'storyboard'
                ? 'bg-[#D4A853] text-[#0A0B0E]'
                : 'text-[#9B968D] hover:text-[#F4EFE6]'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Storyboard Adegan ({project.scenes.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('subtitles')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              activeTab === 'subtitles'
                ? 'bg-[#D4A853] text-[#0A0B0E]'
                : 'text-[#9B968D] hover:text-[#F4EFE6]'
            }`}
          >
            <Subtitles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Detail Subtitle ({project.subtitles.length})</span>
          </button>
        </div>

        {activeTab === 'storyboard' ? (
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={batchUploadRef}
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp"
              data-testid="step2-batch-image-upload-input"
              aria-label="Unggah banyak gambar di tahap storyboard"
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
              onClick={() => batchUploadRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-md border border-white/[0.12] bg-[#12141A] px-2.5 py-1.5 text-xs text-[#F4EFE6] hover:border-[#D4A853]/55 hover:text-[#E8BC66] disabled:opacity-50"
            >
              {uploadingImages ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>
                {uploadingImages
                  ? 'Mengunggah...'
                  : uploadedCount > 0
                    ? `Upload Gambar (${uploadedCount})`
                    : 'Upload Banyak Gambar'}
              </span>
            </button>
            {uploadedCount > 0 && (
              <button
                type="button"
                disabled={matchingUploadedImages || uploadingImages || syncingScript}
                onClick={onMatchUploadedImages}
                className="inline-flex items-center gap-1.5 rounded-md bg-[#D4A853] px-2.5 py-1.5 text-xs font-semibold text-[#0A0B0E] hover:bg-[#E2B968] disabled:opacity-50"
              >
                {matchingUploadedImages ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>
                  {matchingUploadedImages ? 'Mencocokkan...' : 'AI Cocokkan ke Narasi'}
                </span>
              </button>
            )}
            <button
              type="button"
              onClick={distributeScenesEvenly}
              className="inline-flex items-center gap-1.5 rounded-md border border-white/[0.1] px-2.5 py-1.5 text-xs text-[#C5BFB4] hover:border-[#D4A853]/50 hover:text-[#E8BC66]"
            >
              <Wand2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Bagi Rata Durasi</span>
            </button>
            <button
              type="button"
              onClick={addScene}
              className="inline-flex items-center gap-1 rounded-md border border-[#D4A853]/40 bg-[#D4A853]/10 px-2.5 py-1.5 text-xs font-medium text-[#E8BC66] hover:bg-[#D4A853]/20"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Tambah Adegan</span>
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={addSubtitle}
            className="inline-flex items-center gap-1 rounded-md border border-[#D4A853]/40 bg-[#D4A853]/10 px-2.5 py-1.5 text-xs font-medium text-[#E8BC66] hover:bg-[#D4A853]/20"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Tambah Baris Subtitle</span>
          </button>
        )}
      </div>

      {/* Main Content Area */}
      <div className={syncingScript ? 'opacity-60 pointer-events-none' : ''}>
        {activeTab === 'storyboard' ? (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {project.scenes.map((scene, idx) => {
              const duration = Math.max(0.5, scene.endSec - scene.startSec);
              const motionLabel =
                KEN_BURNS_LABELS[scene.kenBurnsMotion ?? 'zoom-in'] ?? 'Slow Zoom In';
              return (
                <article
                  key={scene.id}
                  data-testid={`storyboard-scene-${idx}`}
                  className="rounded-xl border border-white/[0.08] bg-[#12141A] p-4 space-y-3"
                >
                  {/* Card Header: Timestamp, Duration, Play, Delete */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] pb-2.5">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => playFromSec(scene.startSec)}
                        className="inline-flex items-center gap-1.5 rounded-md bg-[#D4A853]/15 px-2 py-1 font-mono text-xs font-medium text-[#E8BC66] hover:bg-[#D4A853]/25"
                      >
                        <Play className="h-3 w-3 fill-current" aria-hidden="true" />
                        <span>Adegan {String(idx + 1).padStart(2, '0')}</span>
                      </button>
                      <span className="font-mono text-[11px] tabular-nums text-[#8B867D]">
                        {duration.toFixed(1)}s · {motionLabel}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <label className="flex items-center gap-1 text-[11px] text-[#8B867D]">
                        <span>Mulai</span>
                        <input
                          type="number"
                          step="0.1"
                          min={0}
                          max={project.durationSec}
                          value={scene.startSec}
                          onChange={(e) =>
                            updateScene(idx, { startSec: Number(e.target.value) || 0 })
                          }
                          className="w-15 rounded border border-white/[0.1] bg-[#0A0B0E] px-1.5 py-0.5 font-mono text-xs text-[#F4EFE6] tabular-nums"
                        />
                      </label>
                      <label className="flex items-center gap-1 text-[11px] text-[#8B867D]">
                        <span>Selesai</span>
                        <input
                          type="number"
                          step="0.1"
                          min={0}
                          max={project.durationSec}
                          value={scene.endSec}
                          onChange={(e) =>
                            updateScene(idx, { endSec: Number(e.target.value) || 0 })
                          }
                          className="w-15 rounded border border-white/[0.1] bg-[#0A0B0E] px-1.5 py-0.5 font-mono text-xs text-[#F4EFE6] tabular-nums"
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() => removeScene(idx)}
                        disabled={project.scenes.length <= 1}
                        aria-label={`Hapus adegan ${idx + 1}`}
                        className="rounded p-1 text-[#736E66] hover:text-rose-400 disabled:opacity-30"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  {/* Card Body: Thumbnail + Per-Scene Upload + Editable transcript, sceneConcept, visualPrompt */}
                  <div className="flex gap-3">
                    <div className="flex w-[70px] sm:w-[84px] shrink-0 flex-col gap-1.5">
                      <div className="aspect-[9/16] overflow-hidden rounded-lg border border-white/[0.12] bg-[#0A0B0E]">
                        {scene.panelImageSrc ? (
                          <img
                            src={scene.panelImageSrc}
                            alt={`Panel komik ${scene.title}`}
                            className="h-full w-full object-cover"
                            loading="lazy"
                          />
                        ) : (
                          <div className="h-full w-full bg-[#191C26]" />
                        )}
                      </div>
                      <label
                        className={`inline-flex cursor-pointer items-center justify-center gap-1 rounded-md border border-white/[0.12] bg-[#0A0B0E] px-1.5 py-1 text-[10px] font-medium text-[#D7D1C7] transition-colors hover:border-[#D4A853]/55 hover:text-[#E8BC66] ${
                          uploadingSceneId === scene.id || matchingUploadedImages
                            ? 'pointer-events-none opacity-50'
                            : ''
                        }`}
                      >
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          data-testid={`step2-upload-scene-image-${idx}`}
                          aria-label={`Unggah gambar manual untuk adegan ${idx + 1}`}
                          className="sr-only"
                          disabled={uploadingSceneId === scene.id || matchingUploadedImages}
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) onUploadSceneImage(idx, file);
                            e.target.value = '';
                          }}
                        />
                        {uploadingSceneId === scene.id ? (
                          <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                        ) : (
                          <Upload className="h-3 w-3" aria-hidden="true" />
                        )}
                        <span>{uploadingSceneId === scene.id ? '...' : 'Upload'}</span>
                      </label>
                    </div>

                    <div className="min-w-0 flex-1 space-y-2.5">
                      <div>
                        <label
                          htmlFor={`scene-transcript-${idx}`}
                          className="mb-1 block text-[11px] font-medium text-[#E8BC66]"
                        >
                          Transkrip Ucapan Indonesia (Tersinkron ke Subtitle Video)
                        </label>
                        <textarea
                          id={`scene-transcript-${idx}`}
                          rows={2}
                          value={scene.transcript ?? ''}
                          onChange={(e) =>
                            updateScene(idx, { transcript: e.target.value })
                          }
                          placeholder="Teks ucapan bahasa Indonesia untuk adegan ini..."
                          className="w-full resize-none rounded-md border border-white/[0.1] bg-[#0A0B0E] px-2.5 py-1.5 text-xs leading-relaxed text-[#F4EFE6] focus:border-[#D4A853] focus:outline-none"
                        />
                        {(() => {
                          const sceneCues = project.subtitles.filter((cue) => {
                            const mid = (cue.startSec + cue.endSec) / 2;
                            return mid >= scene.startSec - 0.05 && mid < scene.endSec + 0.05;
                          });
                          if (sceneCues.length === 0) return null;
                          return (
                            <div className="mt-1.5 flex flex-wrap gap-1.5">
                              {sceneCues.map((cue) => (
                                <button
                                  key={cue.id}
                                  type="button"
                                  onClick={() => playFromSec(cue.startSec)}
                                  title={`Putar audio pada ${cue.startSec.toFixed(1)}s`}
                                  className="inline-flex items-center gap-1 rounded border border-white/[0.08] bg-[#0A0B0E]/80 px-1.5 py-0.5 text-[10px] text-[#C5BFB4] hover:border-[#D4A853]/50 hover:text-[#E8BC66]"
                                >
                                  <span className="font-mono text-[#D4A853] tabular-nums">
                                    {cue.startSec.toFixed(1)}–{cue.endSec.toFixed(1)}s
                                  </span>
                                  <span className="max-w-[175px] truncate">{cue.text}</span>
                                </button>
                              ))}
                            </div>
                          );
                        })()}
                      </div>

                      <div>
                        <label
                          htmlFor={`scene-concept-${idx}`}
                          className="mb-1 block text-[11px] font-medium text-[#C5BFB4]"
                        >
                          Konsep Visual Metafora Dakwah
                        </label>
                        <input
                          id={`scene-concept-${idx}`}
                          type="text"
                          value={scene.sceneConcept ?? scene.visualNote ?? ''}
                          onChange={(e) =>
                            updateScene(idx, {
                              sceneConcept: e.target.value,
                              visualNote: e.target.value,
                            })
                          }
                          placeholder="Ide metafora visual yang sopan & penuh hikmah..."
                          className="w-full rounded-md border border-white/[0.1] bg-[#0A0B0E] px-2.5 py-1.5 text-xs text-[#F4EFE6] focus:border-[#D4A853] focus:outline-none"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor={`scene-prompt-${idx}`}
                          className="mb-1 block text-[11px] font-medium text-[#9B968D]"
                        >
                          Visual Prompt (Locked Faceless Graphic Novel 9:16)
                        </label>
                        <textarea
                          id={`scene-prompt-${idx}`}
                          rows={3}
                          value={scene.visualPrompt ?? ''}
                          onChange={(e) =>
                            updateScene(idx, { visualPrompt: e.target.value })
                          }
                          className="w-full resize-none rounded-md border border-white/[0.08] bg-[#0A0B0E] px-2.5 py-1.5 font-mono text-[11px] leading-relaxed text-[#B6B0A4] focus:border-[#D4A853] focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
            {project.subtitles.map((cue, idx) => (
              <div
                key={cue.id}
                className="rounded-xl border border-white/[0.08] bg-[#12141A] p-3.5 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs">
                    <button
                      type="button"
                      onClick={() => playFromSec(cue.startSec)}
                      className="font-mono text-[#E8BC66] hover:underline"
                    >
                      #{String(idx + 1).padStart(2, '0')}
                    </button>
                    <input
                      type="number"
                      aria-label={`Detik mulai baris ${idx + 1}`}
                      step="0.1"
                      min={0}
                      max={project.durationSec}
                      value={cue.startSec}
                      onChange={(e) =>
                        updateSubtitle(idx, { startSec: Number(e.target.value) || 0 })
                      }
                      className="w-16 rounded border border-white/[0.1] bg-[#0A0B0E] px-1.5 py-0.5 font-mono text-xs text-[#F4EFE6] tabular-nums"
                    />
                    <span className="text-[#736E66]">–</span>
                    <input
                      type="number"
                      aria-label={`Detik selesai baris ${idx + 1}`}
                      step="0.1"
                      min={0}
                      max={project.durationSec}
                      value={cue.endSec}
                      onChange={(e) =>
                        updateSubtitle(idx, { endSec: Number(e.target.value) || 0 })
                      }
                      className="w-16 rounded border border-white/[0.1] bg-[#0A0B0E] px-1.5 py-0.5 font-mono text-xs text-[#F4EFE6] tabular-nums"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => removeSubtitle(idx)}
                    aria-label={`Hapus baris subtitle ${idx + 1}`}
                    className="rounded p-1 text-[#736E66] hover:text-rose-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>

                <input
                  type="text"
                  aria-label={`Teks subtitle ${idx + 1}`}
                  value={cue.text}
                  onChange={(e) => updateSubtitle(idx, { text: e.target.value })}
                  className="w-full rounded-md border border-white/[0.1] bg-[#0A0B0E] px-2.5 py-1.5 text-xs text-[#F4EFE6] focus:border-[#D4A853] focus:outline-none"
                />

                <div className="flex items-center gap-2 text-[11px] text-[#8B867D]">
                  <span className="whitespace-nowrap">Kata sorotan:</span>
                  <input
                    type="text"
                    aria-label={`Kata sorotan baris ${idx + 1}`}
                    value={cue.emphasisWord ?? ''}
                    onChange={(e) =>
                      updateSubtitle(idx, { emphasisWord: e.target.value || undefined })
                    }
                    placeholder="Opsional (diwarnai emas)"
                    className="flex-1 rounded border border-white/[0.08] bg-[#0A0B0E] px-2 py-1 text-[11px] text-[#E8BC66] placeholder:text-[#5B5750] focus:border-[#D4A853] focus:outline-none"
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Bottom Stage Navigation */}
      <div className="flex items-center justify-between border-t border-white/[0.08] pt-5">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 rounded-lg border border-white/[0.12] px-4 py-2.5 text-sm font-medium text-[#D7D1C7] transition-colors hover:border-white/25 hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Kembali ke Audio</span>
        </button>

        <button
          type="button"
          disabled={syncingScript}
          onClick={onNext}
          className="inline-flex items-center gap-2 rounded-lg bg-[#D4A853] px-5 py-2.5 text-sm font-semibold text-[#0A0B0E] transition-colors hover:bg-[#E2B968] disabled:opacity-45"
        >
          <span>Lanjut ke Tahap 3: Visual &amp; Pratinjau</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </section>
  );
};
