import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Player } from '@remotion/player';
import {
  ArrowLeft,
  CheckCircle2,
  Download,
  Film,
  Loader2,
  MonitorPlay,
  RefreshCw,
  Square,
} from 'lucide-react';
import { HatiHatiDuniaComposition } from '../../remotion/HatiHatiDuniaComposition';
import {
  ASPECT_PRESETS,
  VISUAL_MOOD_PRESETS,
  VideoProject,
} from '../../remotion/projectSchema';
import {
  BrowserExportProgress,
  BrowserExportResult,
  exportProjectInBrowser,
} from '../../utils/browserVideoExporter';

export interface RenderedVideoItem {
  filename: string;
  url: string;
  sizeBytes: number;
  createdAt: string;
}

export interface RenderJobState {
  id: string;
  status: 'queued' | 'bundling' | 'rendering' | 'encoding' | 'completed' | 'failed';
  progress: number;
  renderedFrames: number;
  totalFrames: number;
  phaseLabel: string;
  filename?: string;
  videoUrl?: string;
  sizeBytes?: number;
  error?: string;
}

interface Step4RenderExportProps {
  project: VideoProject;
  renders: RenderedVideoItem[];
  selectedVideo: RenderedVideoItem | null;
  renderJob: RenderJobState | null;
  renderError: string | null;
  renderNotice: string | null;
  preparingForRender: boolean;
  isSelectedVideoCurrentProject: boolean;
  onSelectVideo: (item: RenderedVideoItem) => void;
  onStartRender: () => void;
  onDownloadSrt: () => void;
  onDownloadProjectJson: () => void;
  onBack: () => void;
}

function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 MB';
  return `${(bytes / (1024 * 1024)).toFixed(1).replace('.', ',')} MB`;
}

const PLAYER_STYLE: React.CSSProperties = { width: '100%', height: '100%' };

export const Step4RenderExport: React.FC<Step4RenderExportProps> = ({
  project,
  renders,
  selectedVideo,
  renderJob,
  renderError,
  renderNotice,
  preparingForRender,
  isSelectedVideoCurrentProject,
  onSelectVideo,
  onStartRender,
  onDownloadSrt,
  onDownloadProjectJson,
  onBack,
}) => {
  const [browserExporting, setBrowserExporting] = useState(false);
  const [browserProgress, setBrowserProgress] = useState<BrowserExportProgress | null>(null);
  const [browserResult, setBrowserResult] = useState<BrowserExportResult | null>(null);
  const [browserError, setBrowserError] = useState<string | null>(null);
  const [viewingHistoryItem, setViewingHistoryItem] = useState(false);
  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    const url = browserResult?.url;
    return () => {
      if (url) {
        URL.revokeObjectURL(url);
      }
    };
  }, [browserResult?.url]);

  const playerInputProps = useMemo(
    () => ({
      project,
      showSubtitles: project.showSubtitles,
      showSafeZone: false,
      mutedAudio: false,
    }),
    [project],
  );

  const handleStartBrowserExport = async () => {
    if (browserExporting) return;
    setBrowserError(null);
    setViewingHistoryItem(false);
    if (browserResult?.url) {
      URL.revokeObjectURL(browserResult.url);
      setBrowserResult(null);
    }

    const controller = new AbortController();
    abortControllerRef.current = controller;
    setBrowserExporting(true);
    setBrowserProgress({
      phase: 'preparing',
      progress: 3,
      currentSec: 0,
      totalSec: project.durationSec,
      label: 'Menyiapkan panel komik & trek audio asli...',
    });

    try {
      const result = await exportProjectInBrowser(project, {
        signal: controller.signal,
        onProgress: (p) => setBrowserProgress(p),
      });
      setBrowserResult(result);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setBrowserProgress(null);
      } else {
        setBrowserError(
          err instanceof Error ? err.message : 'Ekspor langsung di browser gagal dijalankan.',
        );
      }
    } finally {
      abortControllerRef.current = null;
      setBrowserExporting(false);
    }
  };

  const handleCancelBrowserExport = () => {
    abortControllerRef.current?.abort();
  };

  const aspectCfg = ASPECT_PRESETS[project.aspect] ?? ASPECT_PRESETS.reels;
  const moodCfg =
    VISUAL_MOOD_PRESETS[project.moodPreset] ?? VISUAL_MOOD_PRESETS['warm-dawn-hope'];
  const isServerRendering =
    renderJob !== null &&
    renderJob.status !== 'completed' &&
    renderJob.status !== 'failed';
  const isBusy = preparingForRender || isServerRendering;

  const showExportedVideo = Boolean(
    browserResult?.url ||
      (selectedVideo?.url && (viewingHistoryItem || renderJob?.status === 'completed')),
  );
  const activePlaybackUrl = browserResult?.url ?? (showExportedVideo ? selectedVideo?.url ?? null : null);
  const activeDownloadFilename =
    browserResult?.filename ?? selectedVideo?.filename ?? 'dakwah-comic-video.mp4';
  const activeSizeBytes = browserResult?.sizeBytes ?? selectedVideo?.sizeBytes ?? 0;

  const frameSizeClass =
    project.aspect === 'reels'
      ? 'aspect-[9/16] w-full max-w-[332px]'
      : project.aspect === 'square'
        ? 'aspect-square w-full max-w-[376px]'
        : 'aspect-video w-full max-w-[416px]';

  return (
    <section className="mx-auto max-w-[1260px] space-y-6">
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[392px_minmax(0,1fr)] xl:gap-11">
        {/* Left: Live Export Monitor OR Exported Video OR Live Synchronized Graphic-Novel Player */}
        <div className="flex flex-col items-center gap-4">
          {browserExporting ? (
            <div
              data-testid="browser-export-monitor"
              role="status"
              className={`flex flex-col items-center justify-center gap-5 rounded-[20px] border border-[#D4A853]/45 bg-[#12141A] p-7 text-center shadow-[0_24px_64px_rgba(0,0,0,0.68)] ${frameSizeClass}`}
            >
              <Loader2 className="h-9 w-9 animate-spin text-[#E8BC66]" aria-hidden="true" />
              <div className="space-y-1.5">
                <p className="font-mono text-2xl font-semibold tabular-nums text-[#F4EFE6]">
                  {browserProgress?.progress ?? 0}%
                </p>
                <p className="text-xs font-medium text-[#E8BC66]">
                  {browserProgress?.label || 'Merekam video Canvas + Audio Asli...'}
                </p>
                <p className="pt-1 text-[11px] text-[#8B867D]">
                  {project.title} · {aspectCfg.ratioLabel} · {moodCfg.name}
                </p>
              </div>
              <div className="w-full max-w-[240px] space-y-2.5">
                <div className="h-2 w-full overflow-hidden rounded-full bg-[#0A0B0E]">
                  <div
                    className="h-full bg-[#D4A853] transition-all duration-200"
                    style={{ width: `${browserProgress?.progress ?? 0}%` }}
                  />
                </div>
                <button
                  type="button"
                  onClick={handleCancelBrowserExport}
                  className="inline-flex items-center gap-1.5 rounded-md border border-white/[0.15] px-3 py-1.5 text-xs font-medium text-[#D7D1C7] hover:border-rose-400/50 hover:text-rose-200"
                >
                  <Square className="h-3 w-3 fill-current" aria-hidden="true" />
                  <span>Batalkan Ekspor</span>
                </button>
              </div>
            </div>
          ) : isBusy ? (
            <div
              data-testid="stage4-render-monitor"
              role="status"
              className={`flex flex-col items-center justify-center gap-5 rounded-[20px] border border-[#D4A853]/35 bg-[#12141A] p-7 text-center shadow-[0_24px_64px_rgba(0,0,0,0.68)] ${frameSizeClass}`}
            >
              <Loader2 className="h-9 w-9 animate-spin text-[#E8BC66]" aria-hidden="true" />
              <div className="space-y-1.5">
                <p className="font-mono text-2xl font-semibold tabular-nums text-[#F4EFE6]">
                  {preparingForRender ? 'Menyiapkan...' : `${renderJob?.progress ?? 0}%`}
                </p>
                <p className="text-xs font-medium text-[#E8BC66]">
                  {preparingForRender
                    ? 'Menyelaraskan storyboard & panel komik terbaru...'
                    : renderJob?.phaseLabel || 'Merender video H.264 MP4 di server...'}
                </p>
                <p className="pt-1 text-[11px] text-[#8B867D]">
                  {project.title} · {project.durationSec.toFixed(1)}s · {aspectCfg.ratioLabel}
                </p>
              </div>
              {!preparingForRender && renderJob && (
                <div className="w-full max-w-[240px] space-y-1.5">
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[#0A0B0E]">
                    <div
                      className="h-full bg-[#D4A853] transition-all duration-300"
                      style={{ width: `${renderJob.progress}%` }}
                    />
                  </div>
                  <p className="font-mono text-[11px] tabular-nums text-[#8B867D]">
                    Frame {renderJob.renderedFrames} / {renderJob.totalFrames}
                  </p>
                </div>
              )}
            </div>
          ) : activePlaybackUrl ? (
            <>
              <div
                className={`overflow-hidden rounded-[20px] border border-white/[0.11] bg-[#090C14] shadow-[0_24px_64px_rgba(0,0,0,0.68)] ${frameSizeClass}`}
              >
                <video
                  key={activePlaybackUrl}
                  data-testid="rendered-mp4-video"
                  src={activePlaybackUrl}
                  controls
                  playsInline
                  preload="metadata"
                  className="h-full w-full bg-[#090C14] object-contain"
                />
              </div>

              <div className="w-full max-w-[360px] space-y-2">
                {browserResult ? (
                  <p className="text-center text-xs text-emerald-300">
                    Hasil ekspor langsung di browser (Canvas + Audio Asli) siap diunduh.
                  </p>
                ) : (
                  <p className="text-center text-xs text-[#9B968D]">
                    Memutar arsip render server ({selectedVideo?.filename}).{' '}
                    <button
                      type="button"
                      onClick={() => setViewingHistoryItem(false)}
                      className="text-[#E8BC66] underline hover:text-[#F4D084]"
                    >
                      Kembali ke pratinjau langsung
                    </button>
                  </p>
                )}
                <a
                  href={activePlaybackUrl}
                  download={activeDownloadFilename}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#D4A853] px-5 py-3 text-sm font-semibold text-[#0A0B0E] transition-colors hover:bg-[#E2B968]"
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  <span>
                    Unduh Video ({formatBytes(activeSizeBytes)})
                  </span>
                </a>
              </div>
            </>
          ) : (
            <>
              <div
                data-testid="stage4-live-preview"
                className={`overflow-hidden rounded-[20px] border border-white/[0.11] bg-[#090C14] shadow-[0_24px_64px_rgba(0,0,0,0.68)] ${frameSizeClass}`}
              >
                <Player
                  key={`export-preview-${project.audioSrc}-${project.aspect}-${project.moodPreset}`}
                  component={HatiHatiDuniaComposition}
                  inputProps={playerInputProps}
                  durationInFrames={project.durationInFrames}
                  compositionWidth={aspectCfg.width}
                  compositionHeight={aspectCfg.height}
                  fps={project.fps}
                  style={PLAYER_STYLE}
                  controls
                  loop
                  acknowledgeRemotionLicense
                />
              </div>
              <p className="max-w-[332px] text-center text-xs text-[#9B968D]">
                Pratinjau langsung panel komik 9:16 + suara asli ustadz. Klik{' '}
                <span className="font-medium text-[#E8BC66]">Ekspor Video di Browser</span> untuk
                menyimpan file video siap unggah.
              </p>
            </>
          )}
        </div>

        {/* Right: Direct Browser Export + Server MP4 Render + History */}
        <div className="space-y-4">
          <div className="space-y-1.5 border-b border-white/[0.08] pb-4">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#9B968D]">
              <span>Tahap 4 dari 4</span>
              <span aria-hidden="true">·</span>
              <span>
                {aspectCfg.width} × {aspectCfg.height} ({aspectCfg.ratioLabel})
              </span>
              <span aria-hidden="true">·</span>
              <span>{moodCfg.name}</span>
              <span aria-hidden="true">·</span>
              <span>{project.showSubtitles ? 'Subtitle Burned-in' : 'Tanpa Subtitle'}</span>
            </div>
            <h1 className="font-display text-3xl font-semibold text-[#F4EFE6]">
              Ekspor Video Tersinkron
            </h1>
            <p className="text-sm text-[#9B968D]">
              Gabungkan seluruh panel komik faceless 2.5D, subtitle Indonesia, dan audio ceramah
              asli langsung dari browser (Canvas + MediaRecorder) atau render H.264 MP4.
            </p>
          </div>

          {/* Primary Card 1: Direct Browser Export (Canvas + MediaRecorder) */}
          <div
            data-testid="browser-export-card"
            className="rounded-xl border border-[#D4A853]/35 bg-[#12141A] p-5 space-y-3.5"
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <MonitorPlay className="h-4 w-4 text-[#E8BC66]" aria-hidden="true" />
                  <h2 className="text-sm font-semibold text-[#F4EFE6]">
                    Ekspor Langsung di Browser (Canvas + MediaRecorder)
                  </h2>
                </div>
                <p className="text-xs text-[#9B968D]">
                  Merekam animasi panel 9:16 + subtitle + suara asli ustadz secara langsung di
                  perangkat Anda tanpa antre server.
                </p>
              </div>

              <button
                type="button"
                data-testid="start-browser-export-btn"
                disabled={browserExporting || isBusy}
                onClick={() => void handleStartBrowserExport()}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#D4A853] px-4 py-2.5 text-xs font-semibold text-[#0A0B0E] whitespace-nowrap shrink-0 transition-colors hover:bg-[#E2B968] disabled:opacity-50"
              >
                {browserExporting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>Merekam ({browserProgress?.progress ?? 0}%)</span>
                  </>
                ) : (
                  <>
                    <Download className="h-4 w-4" aria-hidden="true" />
                    <span>Ekspor Video di Browser</span>
                  </>
                )}
              </button>
            </div>

            {browserResult && !browserExporting && (
              <div
                role="status"
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-400/30 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-200"
              >
                <span className="inline-flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-300" aria-hidden="true" />
                  <span>
                    Selesai: {browserResult.filename} ({formatBytes(browserResult.sizeBytes)})
                  </span>
                </span>
                <a
                  href={browserResult.url}
                  download={browserResult.filename}
                  className="font-semibold text-emerald-100 underline hover:text-white"
                >
                  Unduh Sekarang
                </a>
              </div>
            )}

            {browserError && (
              <p role="alert" className="text-xs text-rose-300">
                {browserError}
              </p>
            )}
          </div>

          {/* Card 2: Server Studio Render H.264 MP4 (Remotion) */}
          <div className="rounded-xl border border-white/[0.08] bg-[#12141A] p-5 space-y-3.5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-0.5">
                <h2 className="text-sm font-semibold text-[#F4EFE6]">
                  Render Studio H.264 MP4 (Server Remotion)
                </h2>
                <p className="text-xs text-[#9B968D]">
                  {project.title} · {project.durationSec.toFixed(1)}s · {project.scenes.length}{' '}
                  adegan · Full HD {aspectCfg.width}×{aspectCfg.height} H.264 + AAC
                </p>
              </div>

              <button
                type="button"
                disabled={isBusy || browserExporting}
                onClick={onStartRender}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#D4A853]/50 bg-[#D4A853]/12 px-4 py-2.5 text-xs font-semibold text-[#E8BC66] whitespace-nowrap shrink-0 transition-colors hover:bg-[#D4A853]/22 disabled:opacity-50"
              >
                {isBusy ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>
                      {preparingForRender
                        ? 'Menyiapkan...'
                        : `Merender (${renderJob?.progress ?? 0}%)`}
                    </span>
                  </>
                ) : isSelectedVideoCurrentProject ? (
                  <>
                    <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Render Ulang MP4</span>
                  </>
                ) : (
                  <>
                    <Film className="h-4 w-4" aria-hidden="true" />
                    <span>Render MP4 di Server</span>
                  </>
                )}
              </button>
            </div>

            {renderNotice && !isBusy && !renderError && (
              <div
                role="status"
                className="flex items-center gap-2 rounded-lg border border-emerald-400/30 bg-emerald-500/10 px-3.5 py-2 text-xs text-emerald-200"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-300" aria-hidden="true" />
                <span>{renderNotice}</span>
              </div>
            )}

            {renderJob && (
              <div className="space-y-2 border-t border-white/[0.06] pt-3">
                <div className="flex items-center justify-between text-xs">
                  <span
                    className={
                      renderJob.status === 'failed'
                        ? 'text-rose-300'
                        : renderJob.status === 'completed'
                          ? 'text-emerald-300'
                          : 'text-[#E8BC66]'
                    }
                  >
                    {renderJob.phaseLabel}
                  </span>
                  <span className="font-mono tabular-nums text-[#C5BFB4]">
                    {renderJob.progress}%
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-[#0A0B0E]">
                  <div
                    className={`h-full transition-all duration-300 ${
                      renderJob.status === 'failed'
                        ? 'bg-rose-500'
                        : renderJob.status === 'completed'
                          ? 'bg-emerald-400'
                          : 'bg-[#D4A853]'
                    }`}
                    style={{ width: `${renderJob.progress}%` }}
                  />
                </div>
              </div>
            )}

            {renderError && (
              <div
                role="alert"
                className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] pt-3 text-xs text-rose-300"
              >
                <span>{renderError}</span>
                <button
                  type="button"
                  onClick={onStartRender}
                  className="rounded-md border border-rose-300/40 px-2.5 py-1 font-medium text-rose-100 hover:bg-rose-400/15"
                >
                  Coba Render Lagi
                </button>
              </div>
            )}
          </div>

          {/* Secondary Export Buttons */}
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onDownloadSrt}
              className="inline-flex items-center gap-2 rounded-lg border border-white/[0.12] px-4 py-2 text-xs font-medium text-[#F4EFE6] transition-colors hover:border-[#D4A853]/50 hover:text-[#E8BC66]"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Unduh Subtitle (.SRT)</span>
            </button>
            <button
              type="button"
              onClick={onDownloadProjectJson}
              className="inline-flex items-center gap-2 rounded-lg border border-white/[0.12] px-4 py-2 text-xs font-medium text-[#F4EFE6] transition-colors hover:border-[#D4A853]/50 hover:text-[#E8BC66]"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Unduh Storyboard (.JSON)</span>
            </button>
          </div>

          {/* Library of Rendered MP4s */}
          {renders.length > 0 && (
            <div className="space-y-2">
              <h2 className="text-xs font-semibold text-[#F4EFE6]">
                Riwayat Video Server ({renders.length})
              </h2>
              <div className="max-h-[200px] divide-y divide-white/[0.06] overflow-y-auto rounded-xl border border-white/[0.08] bg-[#12141A]">
                {renders.map((item) => {
                  const isSelected =
                    viewingHistoryItem && !browserResult && selectedVideo?.filename === item.filename;
                  return (
                    <div
                      key={item.filename}
                      className={`flex items-center justify-between gap-3 px-4 py-2.5 ${
                        isSelected ? 'bg-[#D4A853]/[0.1]' : ''
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          if (browserResult?.url) {
                            URL.revokeObjectURL(browserResult.url);
                            setBrowserResult(null);
                          }
                          setViewingHistoryItem(true);
                          onSelectVideo(item);
                        }}
                        className="min-w-0 flex-1 text-left"
                      >
                        <p className="truncate font-mono text-xs text-[#F4EFE6]">
                          {item.filename}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[#8B867D] tabular-nums">
                          {formatBytes(item.sizeBytes)}
                        </p>
                      </button>
                      <a
                        href={item.url}
                        download={item.filename}
                        className="inline-flex items-center gap-1 rounded-md border border-white/[0.1] px-2.5 py-1.5 text-xs font-medium text-[#E8BC66] whitespace-nowrap shrink-0 hover:border-[#D4A853]/50 hover:bg-[#D4A853]/10"
                      >
                        <Download className="h-3 w-3" aria-hidden="true" />
                        <span>Unduh</span>
                      </a>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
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
          <span>Kembali ke Pratinjau</span>
        </button>
      </div>
    </section>
  );
};
