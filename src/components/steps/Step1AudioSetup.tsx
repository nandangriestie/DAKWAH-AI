import React, { useRef, useState } from 'react';
import {
  ArrowRight,
  CloudRain,
  Compass,
  RotateCcw,
  Subtitles,
  Sunrise,
  Upload,
  Volume2,
} from 'lucide-react';
import {
  ASPECT_PRESETS,
  AspectPreset,
  SpeechSegment,
  VISUAL_MOOD_PRESETS,
  VideoProject,
  VisualMoodPreset,
  buildAutoTimelineFromSpeech,
  createDefaultProject,
} from '../../remotion/projectSchema';

interface Step1AudioSetupProps {
  project: VideoProject;
  onUpdateProject: (next: VideoProject) => void;
  onNext: () => void;
}

const MOOD_ORDER: VisualMoodPreset[] = [
  'warm-dawn-hope',
  'noir-rain-reflection',
  'desert-journey',
];

function renderMoodIcon(mood: VisualMoodPreset) {
  switch (mood) {
    case 'warm-dawn-hope':
      return <Sunrise className="h-4 w-4 text-[#E8BC66]" aria-hidden="true" />;
    case 'noir-rain-reflection':
      return <CloudRain className="h-4 w-4 text-[#7DB4E8]" aria-hidden="true" />;
    case 'desert-journey':
      return <Compass className="h-4 w-4 text-[#E0A15A]" aria-hidden="true" />;
  }
}

export const Step1AudioSetup: React.FC<Step1AudioSetupProps> = ({
  project,
  onUpdateProject,
  onNext,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);

  const handleFileChange = async (file: File | undefined) => {
    if (!file) return;
    setUploadError(null);
    setUploadStatus(null);
    setUploading(true);

    try {
      const response = await fetch('/api/audio/upload', {
        method: 'POST',
        headers: {
          'Content-Type': file.type || 'application/octet-stream',
          'X-Audio-Filename': encodeURIComponent(file.name),
        },
        body: file,
      });

      const data = (await response.json()) as {
        error?: string;
        audioSrc?: string;
        audioFilename?: string;
        durationSec?: number;
        durationInFrames?: number;
        audioEnvelope?: number[];
        speechSegments?: SpeechSegment[];
      };

      if (!response.ok || !data.audioSrc || !data.durationSec) {
        throw new Error(data.error || 'Gagal mengunggah dan menganalisis file audio.');
      }

      const detectedSegments = data.speechSegments ?? [];
      const baseTitle = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
      const generated = buildAutoTimelineFromSpeech(
        data.durationSec,
        detectedSegments,
        project.moodPreset,
        baseTitle,
      );
      const defaultSpeaker = createDefaultProject().speaker;
      const nextSpeaker =
        project.speaker.trim() === defaultSpeaker ? '' : project.speaker;

      onUpdateProject({
        ...project,
        title: baseTitle.slice(0, 80) || project.title,
        speaker: nextSpeaker,
        audioSrc: data.audioSrc,
        audioFilename: data.audioFilename || file.name,
        durationSec: data.durationSec,
        durationInFrames: data.durationInFrames ?? Math.round(data.durationSec * 30),
        audioEnvelope: data.audioEnvelope ?? [],
        speechSegments: detectedSegments,
        needsScriptSync: true,
        needsVisualSync: true,
        scenes: generated.scenes,
        subtitles: generated.subtitles,
      });

      setUploadStatus(
        `Audio kajian dianalisis (${data.durationSec.toFixed(1)} detik). Klik "Lanjut ke Tahap 2" untuk transkripsi & storyboard komik otomatis dengan Gemini.`,
      );
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Terjadi kesalahan saat mengunggah audio.',
      );
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleLoadSample = () => {
    setUploadError(null);
    const sample = createDefaultProject();
    onUpdateProject(sample);
    setUploadStatus(
      'Proyek contoh "Hati-Hati Dengan Dunia" (60 detik, 8 adegan komik faceless tersinkron) dimuat.',
    );
  };

  const handleSelectMood = (moodId: VisualMoodPreset) => {
    const cfg = VISUAL_MOOD_PRESETS[moodId];
    onUpdateProject({
      ...project,
      moodPreset: moodId,
      accentHex: cfg.accentHex,
    });
  };

  // Downsample envelope into 72 crisp bars for waveform preview
  const previewBars = Array.from({ length: 72 }, (_, idx) => {
    const env = project.audioEnvelope;
    if (!env.length) return 14;
    const pos = Math.floor((idx / 72) * env.length);
    return Math.max(10, env[pos] ?? 10);
  });

  const canProceed = project.title.trim().length > 0 && project.audioSrc.length > 0;

  return (
    <section className="mx-auto max-w-[1200px] space-y-6">
      <div className="space-y-1.5 border-b border-white/[0.08] pb-5">
        <div className="flex items-center gap-2 text-xs text-[#9B968D]">
          <span>Tahap 1 dari 4</span>
          <span aria-hidden="true">·</span>
          <span>Audio Ceramah, Preset Suasana Komik &amp; Subtitle</span>
        </div>
        <h1 className="font-display text-3xl font-semibold text-[#F4EFE6]">
          Unggah Audio &amp; Atur Nuansa Komik
        </h1>
        <p className="max-w-2xl text-sm text-[#A7A197]">
          Unggah potongan audio ceramah asli (MP3/WAV), pilih suasana visual graphic novel
          faceless 9:16, dan aktifkan subtitle Indonesia sebelum AI menyusun storyboard.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-7 lg:grid-cols-2">
        {/* Left: Audio Upload, Waveform Preview & Metadata */}
        <div className="space-y-4">
          <div className="rounded-xl border border-white/[0.09] bg-[#12141A] p-5 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-sm font-semibold text-[#F4EFE6]">
                Audio Ceramah Asli (MP3 / WAV)
              </h2>
              <button
                type="button"
                onClick={handleLoadSample}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#E8BC66] hover:text-[#F4D084] transition-colors"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Muat Contoh Kajian</span>
              </button>
            </div>

            {/* File upload dropzone */}
            <input
              ref={fileInputRef}
              id="audio-file-input"
              type="file"
              accept=".wav,.mp3,.m4a,.ogg,.webm,audio/*"
              onChange={(e) => handleFileChange(e.target.files?.[0])}
              className="sr-only"
            />
            <label
              htmlFor="audio-file-input"
              className={`flex cursor-pointer flex-col items-center justify-center gap-2.5 rounded-lg border border-dashed px-5 py-6 text-center transition-colors ${
                uploading
                  ? 'border-[#D4A853]/60 bg-[#D4A853]/[0.06]'
                  : 'border-white/[0.16] bg-[#0A0B0E]/60 hover:border-[#D4A853]/50 hover:bg-[#D4A853]/[0.04]'
              }`}
            >
              <Upload className="h-5 w-5 text-[#D4A853]" aria-hidden="true" />
              <div className="space-y-1">
                <p className="text-sm font-medium text-[#F4EFE6]">
                  {uploading
                    ? 'Mengunggah & menganalisis gelombang audio...'
                    : 'Klik untuk unggah rekaman ceramah (MP3 / WAV)'}
                </p>
                <p className="text-xs text-[#8B867D]">
                  MP3, WAV, M4A, OGG, WEBM · Maksimal 30 MB (durasi 3–180 detik)
                </p>
              </div>
            </label>

            {uploadError && (
              <p role="alert" className="text-xs text-rose-300">
                {uploadError}
              </p>
            )}
            {uploadStatus && (
              <p className="text-xs text-emerald-300">{uploadStatus}</p>
            )}

            {/* Loaded audio & waveform readout */}
            <div className="space-y-3 border-t border-white/[0.06] pt-4">
              <div className="flex items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2 min-w-0 text-[#F4EFE6]">
                  <Volume2 className="h-4 w-4 shrink-0 text-[#D4A853]" aria-hidden="true" />
                  <span className="truncate font-medium">{project.audioFilename}</span>
                </div>
                <span className="font-mono tabular-nums text-[#E8BC66] shrink-0">
                  {project.durationSec.toFixed(1)}s · {project.durationInFrames} frame
                </span>
              </div>

              {/* Waveform visual bars */}
              <div
                aria-hidden="true"
                className="flex h-12 items-end gap-[2px] rounded-lg bg-[#0A0B0E] px-2.5 py-2"
              >
                {previewBars.map((h, i) => (
                  <div
                    key={i}
                    className="flex-1 rounded-full"
                    style={{
                      height: `${h}%`,
                      backgroundColor: project.accentHex || '#D4A853',
                      opacity: 0.78,
                    }}
                  />
                ))}
              </div>

              <audio
                key={project.audioSrc}
                src={project.audioSrc}
                controls
                className="h-9 w-full"
              />
            </div>

            {/* Metadata fields */}
            <div className="grid grid-cols-1 gap-3 border-t border-white/[0.06] pt-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="project-title"
                  className="mb-1.5 block text-xs font-medium text-[#C5BFB4]"
                >
                  Judul Video
                </label>
                <input
                  id="project-title"
                  type="text"
                  value={project.title}
                  onChange={(e) =>
                    onUpdateProject({ ...project, title: e.target.value })
                  }
                  placeholder="Contoh: Hati-Hati Dengan Dunia"
                  className="w-full rounded-lg border border-white/[0.12] bg-[#0A0B0E] px-3 py-2 text-xs text-[#F4EFE6] placeholder:text-[#66625B] focus:border-[#D4A853] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="project-speaker"
                  className="mb-1.5 block text-xs font-medium text-[#C5BFB4]"
                >
                  Pembicara / Ustadz
                </label>
                <input
                  id="project-speaker"
                  type="text"
                  value={project.speaker}
                  onChange={(e) =>
                    onUpdateProject({ ...project, speaker: e.target.value })
                  }
                  placeholder="Contoh: Ustadz Syafiq Riza Basalamah"
                  className="w-full rounded-lg border border-white/[0.12] bg-[#0A0B0E] px-3 py-2 text-xs text-[#F4EFE6] placeholder:text-[#66625B] focus:border-[#D4A853] focus:outline-none"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Right: Visual Mood Preset, Burned-in Subtitles Toggle & Aspect Ratio */}
        <div className="space-y-4">
          <div className="rounded-xl border border-white/[0.09] bg-[#12141A] p-5 space-y-5">
            {/* Visual Mood Preset Selector */}
            <div className="space-y-2.5">
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="text-sm font-semibold text-[#F4EFE6]">
                  Visual Mood Preset
                </h2>
                <span className="text-[11px] text-[#8B867D]">
                  Pewarnaan &amp; atmosfer panel komik
                </span>
              </div>

              <div className="space-y-2">
                {MOOD_ORDER.map((moodId) => {
                  const cfg = VISUAL_MOOD_PRESETS[moodId];
                  const selected = project.moodPreset === moodId;
                  return (
                    <button
                      key={moodId}
                      type="button"
                      data-testid={`mood-preset-${moodId}`}
                      onClick={() => handleSelectMood(moodId)}
                      aria-pressed={selected}
                      className={`flex w-full items-start gap-3 rounded-lg border p-3 text-left transition-colors ${
                        selected
                          ? 'border-[#D4A853] bg-[#D4A853]/[0.11]'
                          : 'border-white/[0.09] bg-[#0A0B0E]/70 hover:border-white/25'
                      }`}
                    >
                      <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-white/[0.08] bg-[#12141A]">
                        {renderMoodIcon(moodId)}
                      </div>
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-[#F4EFE6]">
                            {cfg.name}
                          </span>
                          <span
                            className="h-2.5 w-2.5 shrink-0 rounded-full border border-white/20"
                            style={{ backgroundColor: cfg.accentHex }}
                            aria-hidden="true"
                          />
                        </div>
                        <p className="text-[11px] leading-relaxed text-[#9B968D]">
                          {cfg.indonesianTag} — {cfg.description}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Burned-in Indonesian Subtitles Toggle */}
            <div className="flex items-center justify-between gap-4 rounded-lg border border-white/[0.08] bg-[#0A0B0E]/75 px-3.5 py-3">
              <div className="flex items-start gap-2.5">
                <Subtitles
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#E8BC66]"
                  aria-hidden="true"
                />
                <div className="space-y-0.5">
                  <p className="text-xs font-semibold text-[#F4EFE6]">
                    Burned-in Subtitle Bahasa Indonesia
                  </p>
                  <p className="text-[11px] text-[#8B867D]">
                    Tempelkan teks komik tersinkron langsung di dalam video hasil ekspor.
                  </p>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                data-testid="toggle-burned-subtitles"
                aria-checked={project.showSubtitles}
                aria-label="Aktifkan subtitle Bahasa Indonesia di video"
                onClick={() =>
                  onUpdateProject({ ...project, showSubtitles: !project.showSubtitles })
                }
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border transition-colors ${
                  project.showSubtitles
                    ? 'border-[#D4A853] bg-[#D4A853]'
                    : 'border-white/20 bg-[#1B1E27]'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`inline-block h-4 w-4 rounded-full bg-[#0A0B0E] transition-transform ${
                    project.showSubtitles ? 'translate-x-5' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            {/* Aspect Ratio Selector */}
            <div className="space-y-2">
              <span className="block text-xs font-medium text-[#C5BFB4]">
                Ukuran &amp; Rasio Video
              </span>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {(Object.keys(ASPECT_PRESETS) as AspectPreset[]).map((key) => {
                  const cfg = ASPECT_PRESETS[key];
                  const selected = project.aspect === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => onUpdateProject({ ...project, aspect: key })}
                      aria-pressed={selected}
                      className={`rounded-lg border p-2.5 text-left transition-colors ${
                        selected
                          ? 'border-[#D4A853] bg-[#D4A853]/[0.12]'
                          : 'border-white/[0.09] bg-[#0A0B0E]/70 hover:border-white/25'
                      }`}
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-xs font-semibold text-[#F4EFE6]">
                          {cfg.label}
                        </span>
                        <span className="font-mono text-[11px] text-[#E8BC66]">
                          {cfg.ratioLabel}
                        </span>
                      </div>
                      <p className="mt-0.5 font-mono text-[11px] text-[#8B867D]">
                        {cfg.width} × {cfg.height}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Strictly Faceless Graphic Novel Standard Note */}
            <div className="border-t border-white/[0.06] pt-3.5 text-xs leading-relaxed text-[#9B968D]">
              <span className="font-medium text-[#F4EFE6]">Standar Faceless Graphic Novel:</span>{' '}
              Tinta hitam tajam, cross-hatching, halftone dots, sudut belakang/siluet/tangan
              saja — tanpa wajah dan tanpa balon kata.
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Stage Navigation */}
      <div className="flex items-center justify-end border-t border-white/[0.08] pt-5">
        <button
          type="button"
          disabled={!canProceed || uploading}
          onClick={onNext}
          className="inline-flex items-center gap-2 rounded-lg bg-[#D4A853] px-5 py-2.5 text-sm font-semibold text-[#0A0B0E] transition-colors hover:bg-[#E2B968] disabled:opacity-45"
        >
          <span>Lanjut ke Tahap 2: Storyboard AI</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </section>
  );
};
