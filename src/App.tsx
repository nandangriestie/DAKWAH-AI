import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StudioHeader, WizardStep } from './components/StudioHeader';
import { Step1AudioSetup } from './components/steps/Step1AudioSetup';
import { Step2ScriptScenes } from './components/steps/Step2ScriptScenes';
import { Step3PreviewStudio } from './components/steps/Step3PreviewStudio';
import {
  RenderJobState,
  RenderedVideoItem,
  Step4RenderExport,
} from './components/steps/Step4RenderExport';
import {
  EditableScene,
  EditableSubtitle,
  SpeechSegment,
  UploadedImageAsset,
  VideoProject,
  computeProjectRenderFingerprint,
  createDefaultProject,
  generateProjectSrt,
} from './remotion/projectSchema';

async function uploadImageAsset(file: File): Promise<UploadedImageAsset> {
  const res = await fetch('/api/images/upload', {
    method: 'POST',
    headers: {
      'Content-Type': file.type || 'application/octet-stream',
      'X-Image-Filename': encodeURIComponent(file.name || 'gambar.jpg'),
    },
    body: file,
  });
  const data = (await res.json()) as {
    error?: string;
    id?: string;
    imageSrc?: string;
    filename?: string;
  };
  if (!res.ok || !data.id || !data.imageSrc) {
    throw new Error(data.error || `Gagal mengunggah gambar "${file.name}".`);
  }
  return {
    id: data.id,
    imageSrc: data.imageSrc,
    filename: data.filename || file.name || 'gambar.jpg',
  };
}

const DEFAULT_SAMPLE_FINGERPRINT = computeProjectRenderFingerprint(createDefaultProject());
const BUNDLED_SAMPLE_RENDER_FILENAME = 'hati-hati-dengan-dunia-reels.mp4';

function triggerFileDownload(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

export default function App() {
  const [currentStep, setCurrentStep] = useState<WizardStep>(1);
  const [project, setProject] = useState<VideoProject>(() => createDefaultProject());
  const [renders, setRenders] = useState<RenderedVideoItem[]>([]);
  const [selectedVideo, setSelectedVideo] = useState<RenderedVideoItem | null>(null);
  const [renderJob, setRenderJob] = useState<RenderJobState | null>(null);
  const [renderError, setRenderError] = useState<string | null>(null);
  const [renderNotice, setRenderNotice] = useState<string | null>(null);
  const [renderedByFingerprint, setRenderedByFingerprint] = useState<Record<string, string>>({});
  const [preparingStage4, setPreparingStage4] = useState(false);

  const [syncingScript, setSyncingScript] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);
  const [syncingVisuals, setSyncingVisuals] = useState(false);
  const [visualSyncError, setVisualSyncError] = useState<string | null>(null);
  const [visualSyncNotice, setVisualSyncNotice] = useState<string | null>(null);
  const [regeneratingSceneId, setRegeneratingSceneId] = useState<string | null>(null);
  const [uploadingImages, setUploadingImages] = useState(false);
  const [uploadingSceneId, setUploadingSceneId] = useState<string | null>(null);
  const [matchingUploadedImages, setMatchingUploadedImages] = useState(false);

  const syncInFlightRef = useRef(false);
  const visualSyncInFlightRef = useRef(false);
  const matchImagesInFlightRef = useRef(false);
  const renderInFlightRef = useRef(false);
  const activeRenderFingerprintRef = useRef<string | null>(null);
  const currentAudioSrcRef = useRef(project.audioSrc);
  currentAudioSrcRef.current = project.audioSrc;

  const currentFingerprint = useMemo(
    () => computeProjectRenderFingerprint(project),
    [project],
  );

  const loadRenders = useCallback(
    async (selectNewest = false, preferredFilename?: string) => {
      try {
        const res = await fetch('/api/renders');
        if (!res.ok) return;
        const data = (await res.json()) as { renders?: RenderedVideoItem[] };
        const list = data.renders ?? [];
        setRenders(list);
        setSelectedVideo((prev) => {
          if (preferredFilename) {
            const matched = list.find((r) => r.filename === preferredFilename);
            if (matched) return matched;
          }
          if (selectNewest && list[0]) return list[0];
          if (prev && list.some((r) => r.filename === prev.filename)) return prev;
          return list[0] ?? null;
        });
      } catch {
        // ignore transient network errors
      }
    },
    [],
  );

  useEffect(() => {
    loadRenders();
  }, [loadRenders]);

  // Poll active Remotion render job until completion or failure
  useEffect(() => {
    if (
      !renderJob ||
      renderJob.status === 'completed' ||
      renderJob.status === 'failed'
    ) {
      return;
    }

    const timer = window.setInterval(async () => {
      try {
        const res = await fetch(`/api/render/${renderJob.id}`);
        if (!res.ok) return;
        const data = (await res.json()) as { job?: RenderJobState };
        if (!data.job) return;
        setRenderJob(data.job);
        if (data.job.status === 'completed') {
          renderInFlightRef.current = false;
          const completedFilename = data.job.filename;
          const fp = activeRenderFingerprintRef.current;
          if (fp && completedFilename) {
            setRenderedByFingerprint((prev) => ({ ...prev, [fp]: completedFilename }));
          }
          setRenderNotice(
            'Video MP4 selesai dirender sesuai audio, storyboard, dan panel komik terbaru Anda.',
          );
          await loadRenders(true, completedFilename);
        } else if (data.job.status === 'failed') {
          renderInFlightRef.current = false;
          setRenderError(data.job.error || 'Proses render MP4 gagal dijalankan.');
        }
      } catch {
        // retry on next tick
      }
    }, 1200);

    return () => window.clearInterval(timer);
  }, [renderJob, loadRenders]);

  const syncProjectScriptFromAudio = useCallback(
    async (targetProject: VideoProject): Promise<VideoProject | null> => {
      if (syncInFlightRef.current) return null;
      syncInFlightRef.current = true;
      setSyncingScript(true);
      setSyncError(null);
      setSyncNotice(null);

      try {
        const res = await fetch('/api/audio/sync-script', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            audioSrc: targetProject.audioSrc,
            durationSec: targetProject.durationSec,
            speechSegments: targetProject.speechSegments ?? [],
            moodPreset: targetProject.moodPreset,
          }),
        });

        const data = (await res.json()) as {
          error?: string;
          title?: string;
          scenes?: EditableScene[];
          subtitles?: EditableSubtitle[];
          speechSegments?: SpeechSegment[];
        };

        if (!res.ok || !Array.isArray(data.subtitles) || !Array.isArray(data.scenes)) {
          throw new Error(
            data.error || 'Gagal menyinkronkan storyboard secara otomatis dengan audio.',
          );
        }

        const syncedProject: VideoProject = {
          ...targetProject,
          scenes: data.scenes,
          subtitles: data.subtitles,
          speechSegments: data.speechSegments ?? targetProject.speechSegments,
          needsScriptSync: false,
          needsVisualSync: true,
        };

        setProject((prev) => {
          if (prev.audioSrc !== targetProject.audioSrc) return prev;
          return {
            ...prev,
            scenes: data.scenes!,
            subtitles: data.subtitles!,
            speechSegments: data.speechSegments ?? prev.speechSegments,
            needsScriptSync: false,
            needsVisualSync: true,
          };
        });

        setSyncNotice(
          `Storyboard AI tersinkron dengan audio (${data.scenes.length} adegan komik 5–8 detik, ${data.subtitles.length} baris subtitle).`,
        );
        return syncedProject;
      } catch (err) {
        setSyncError(
          err instanceof Error
            ? err.message
            : 'Terjadi kendala saat menganalisis audio untuk storyboard.',
        );
        return null;
      } finally {
        syncInFlightRef.current = false;
        setSyncingScript(false);
      }
    },
    [],
  );

  const syncProjectVisualsForPreview = useCallback(
    async (targetProject: VideoProject): Promise<VideoProject | null> => {
      if (visualSyncInFlightRef.current) return null;
      visualSyncInFlightRef.current = true;
      setSyncingVisuals(true);
      setVisualSyncError(null);
      setVisualSyncNotice(null);

      try {
        const res = await fetch('/api/visual/sync-preview', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: targetProject.title,
            speaker: targetProject.speaker,
            durationSec: targetProject.durationSec,
            accentHex: targetProject.accentHex,
            moodPreset: targetProject.moodPreset,
            scenes: targetProject.scenes,
            subtitles: targetProject.subtitles,
          }),
        });

        const data = (await res.json()) as {
          error?: string;
          accentHex?: string;
          scenes?: EditableScene[];
        };

        if (!res.ok || !Array.isArray(data.scenes)) {
          throw new Error(
            data.error || 'Gagal menyelaraskan panel visual komik dengan storyboard.',
          );
        }

        const syncedVisualProject: VideoProject = {
          ...targetProject,
          accentHex: data.accentHex || targetProject.accentHex,
          scenes: data.scenes,
          needsVisualSync: false,
        };

        setProject((prev) => {
          if (prev.audioSrc !== targetProject.audioSrc) return prev;
          return {
            ...prev,
            accentHex: data.accentHex || prev.accentHex,
            scenes: data.scenes!,
            needsVisualSync: false,
          };
        });

        setVisualSyncNotice(
          `Panel komik 9:16 faceless & gerak Ken Burns 2.5D diselaraskan (${data.scenes.length} adegan).`,
        );
        return syncedVisualProject;
      } catch (err) {
        setVisualSyncError(
          err instanceof Error
            ? err.message
            : 'Terjadi kendala saat menyelaraskan visual komik.',
        );
        return null;
      } finally {
        visualSyncInFlightRef.current = false;
        setSyncingVisuals(false);
      }
    },
    [],
  );

  const handleRegenerateScene = useCallback(
    async (sceneIndex: number) => {
      const targetScene = project.scenes[sceneIndex];
      if (!targetScene || regeneratingSceneId) return;

      setRegeneratingSceneId(targetScene.id);
      setVisualSyncError(null);
      setVisualSyncNotice(null);

      try {
        const otherUsedPanels = project.scenes
          .filter((_, idx) => idx !== sceneIndex)
          .map((s) => s.panelImageSrc)
          .filter((src): src is string => Boolean(src));

        const res = await fetch('/api/scenes/regenerate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            sceneId: targetScene.id,
            title: targetScene.title,
            transcript: targetScene.transcript ?? '',
            sceneConcept: targetScene.sceneConcept ?? targetScene.visualNote ?? '',
            visualPrompt: targetScene.visualPrompt ?? '',
            moodPreset: project.moodPreset,
            currentPanelSrc: targetScene.panelImageSrc,
            currentMotion: targetScene.kenBurnsMotion,
            usedPanelSrcs: otherUsedPanels,
            topicContext: project.title,
            variantSeed: targetScene.variantSeed ?? 0,
          }),
        });
        const data = (await res.json()) as {
          error?: string;
          panelImageSrc?: string;
          kenBurnsMotion?: EditableScene['kenBurnsMotion'];
          sceneGrade?: EditableScene['sceneGrade'];
          focalX?: number;
          focalY?: number;
          variantSeed?: number;
          sceneConcept?: string;
          visualPrompt?: string;
        };
        if (!res.ok || !data.panelImageSrc) {
          throw new Error(data.error || 'Gagal membuat variasi panel komik baru.');
        }

        setProject((prev) => ({
          ...prev,
          scenes: prev.scenes.map((s, idx) =>
            idx === sceneIndex
              ? {
                  ...s,
                  panelImageSrc: data.panelImageSrc,
                  kenBurnsMotion: data.kenBurnsMotion ?? s.kenBurnsMotion,
                  sceneGrade: data.sceneGrade ?? s.sceneGrade,
                  focalX: data.focalX ?? s.focalX,
                  focalY: data.focalY ?? s.focalY,
                  variantSeed: data.variantSeed ?? (s.variantSeed ?? 0) + 1,
                  sceneConcept: data.sceneConcept ?? s.sceneConcept,
                  visualNote: data.sceneConcept ?? s.visualNote,
                  visualPrompt: data.visualPrompt ?? s.visualPrompt,
                }
              : s,
          ),
        }));
        setVisualSyncNotice(
          `Adegan ${String(sceneIndex + 1).padStart(2, '0')} diperbarui dengan panel komik & warna suasana baru.`,
        );
      } catch (err) {
        setVisualSyncError(
          err instanceof Error ? err.message : 'Gagal me-regenerate adegan komik.',
        );
      } finally {
        setRegeneratingSceneId(null);
      }
    },
    [project.moodPreset, project.scenes, project.title, regeneratingSceneId],
  );

  const handleUploadSceneImage = useCallback(
    async (sceneIndex: number, file: File) => {
      const targetScene = project.scenes[sceneIndex];
      if (!targetScene || uploadingSceneId) return;

      setUploadingSceneId(targetScene.id);
      setVisualSyncError(null);
      setVisualSyncNotice(null);
      setSyncError(null);

      try {
        const asset = await uploadImageAsset(file);
        setProject((prev) => {
          const existing = prev.uploadedImages ?? [];
          const nextUploaded = [asset, ...existing].slice(0, 20);
          return {
            ...prev,
            uploadedImages: nextUploaded,
            scenes: prev.scenes.map((s, idx) =>
              idx === sceneIndex
                ? {
                    ...s,
                    panelImageSrc: asset.imageSrc,
                    sceneGrade: 'auto',
                    flipX: false,
                    sceneConcept: s.sceneConcept || `Gambar manual: ${asset.filename}`,
                    visualNote: `Gambar manual: ${asset.filename}`,
                  }
                : s,
            ),
          };
        });
        const msg = `Gambar "${asset.filename}" terpasang pada Adegan ${String(sceneIndex + 1).padStart(2, '0')}.`;
        setVisualSyncNotice(msg);
        setSyncNotice(msg);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Gagal mengunggah gambar adegan.';
        setVisualSyncError(msg);
        setSyncError(msg);
      } finally {
        setUploadingSceneId(null);
      }
    },
    [project.scenes, uploadingSceneId],
  );

  const handleUploadBatchImages = useCallback(
    async (files: FileList | File[]) => {
      const list = Array.from(files).filter((f) => f && f.size > 0);
      if (list.length === 0 || uploadingImages) return;

      const currentCount = project.uploadedImages?.length ?? 0;
      const remainingSlots = Math.max(0, 20 - currentCount);
      if (remainingSlots === 0) {
        const msg = 'Batas maksimal 20 gambar unggahan tercapai. Hapus sebagian gambar terlebih dahulu.';
        setVisualSyncError(msg);
        setSyncError(msg);
        return;
      }

      const toUpload = list.slice(0, remainingSlots);
      setUploadingImages(true);
      setVisualSyncError(null);
      setVisualSyncNotice(null);
      setSyncError(null);

      try {
        const uploaded: UploadedImageAsset[] = [];
        const failedNames: string[] = [];

        // Upload in small chunks of 4 for speed without flooding the browser
        for (let i = 0; i < toUpload.length; i += 4) {
          const chunk = toUpload.slice(i, i + 4);
          const results = await Promise.allSettled(chunk.map((f) => uploadImageAsset(f)));
          results.forEach((res, idx) => {
            if (res.status === 'fulfilled') {
              uploaded.push(res.value);
            } else {
              failedNames.push(chunk[idx]?.name || 'file');
            }
          });
        }

        if (uploaded.length === 0) {
          throw new Error(
            'Tidak ada gambar yang valid untuk diunggah. Gunakan file JPG, PNG, atau WEBP.',
          );
        }

        setProject((prev) => ({
          ...prev,
          uploadedImages: [...(prev.uploadedImages ?? []), ...uploaded].slice(0, 20),
        }));

        const notice =
          failedNames.length > 0
            ? `${uploaded.length} gambar diunggah (${failedNames.length} file dilewati). Klik "AI Cocokkan ke Narasi" untuk menyusun otomatis.`
            : `${uploaded.length} gambar berhasil diunggah. Klik "AI Cocokkan ke Narasi" agar AI menyesuaikan gambar dengan narasi teks.`;
        setVisualSyncNotice(notice);
        setSyncNotice(notice);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Gagal mengunggah kumpulan gambar.';
        setVisualSyncError(msg);
        setSyncError(msg);
      } finally {
        setUploadingImages(false);
      }
    },
    [project.uploadedImages, uploadingImages],
  );

  const handleRemoveUploadedImage = useCallback((imageId: string) => {
    setProject((prev) => ({
      ...prev,
      uploadedImages: (prev.uploadedImages ?? []).filter((img) => img.id !== imageId),
    }));
  }, []);

  const handleMatchUploadedImages = useCallback(async () => {
    const uploadedList = project.uploadedImages ?? [];
    if (uploadedList.length === 0 || matchImagesInFlightRef.current) return;

    matchImagesInFlightRef.current = true;
    setMatchingUploadedImages(true);
    setVisualSyncError(null);
    setVisualSyncNotice(null);
    setSyncError(null);

    try {
      const res = await fetch('/api/visual/match-uploaded-images', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: project.title,
          moodPreset: project.moodPreset,
          uploadedImages: uploadedList,
          scenes: project.scenes,
          subtitles: project.subtitles,
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        scenes?: EditableScene[];
        uploadedImages?: UploadedImageAsset[];
      };

      if (!res.ok || !Array.isArray(data.scenes)) {
        throw new Error(
          data.error || 'Gagal mencocokkan gambar unggahan dengan narasi teks.',
        );
      }

      setProject((prev) => ({
        ...prev,
        scenes: data.scenes!,
        uploadedImages: data.uploadedImages ?? prev.uploadedImages,
        needsVisualSync: false,
      }));

      const msg = `AI berhasil mencocokkan ${uploadedList.length} gambar unggahan ke ${data.scenes.length} adegan sesuai narasi teks.`;
      setVisualSyncNotice(msg);
      setSyncNotice(msg);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Terjadi kendala saat mencocokkan gambar dengan narasi.';
      setVisualSyncError(msg);
      setSyncError(msg);
    } finally {
      matchImagesInFlightRef.current = false;
      setMatchingUploadedImages(false);
    }
  }, [project.moodPreset, project.scenes, project.subtitles, project.title, project.uploadedImages]);

  const startRenderForProject = useCallback(async (targetProject: VideoProject) => {
    if (renderInFlightRef.current) return;
    renderInFlightRef.current = true;
    activeRenderFingerprintRef.current = computeProjectRenderFingerprint(targetProject);
    setRenderError(null);
    setRenderNotice(null);

    try {
      const res = await fetch('/api/render', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(targetProject),
      });
      const data = (await res.json()) as {
        error?: string;
        job?: RenderJobState;
      };
      if (!res.ok || !data.job) {
        throw new Error(data.error || 'Gagal memulai proses render MP4.');
      }
      setRenderJob(data.job);
    } catch (err) {
      renderInFlightRef.current = false;
      activeRenderFingerprintRef.current = null;
      setRenderError(
        err instanceof Error ? err.message : 'Gagal menghubungi server render.',
      );
    }
  }, []);

  const handleStartRender = useCallback(() => {
    void startRenderForProject(project);
  }, [project, startRenderForProject]);

  const handleUpdateProject = useCallback((next: VideoProject) => {
    if (currentAudioSrcRef.current !== next.audioSrc) {
      currentAudioSrcRef.current = next.audioSrc;
      setSyncError(null);
      setSyncNotice(null);
      setVisualSyncError(null);
      setVisualSyncNotice(null);
      setRenderError(null);
      setRenderNotice(null);
    }
    setProject(next);
  }, []);

  const handleSelectStep = useCallback(
    (step: WizardStep) => {
      setCurrentStep(step);
      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
      }
      if (step === 2 && project.needsScriptSync) {
        void syncProjectScriptFromAudio(project);
      } else if (step === 3) {
        if (project.needsScriptSync) {
          void (async () => {
            const synced = await syncProjectScriptFromAudio(project);
            if (synced) {
              await syncProjectVisualsForPreview(synced);
            }
          })();
        } else if (project.needsVisualSync) {
          void syncProjectVisualsForPreview(project);
        }
      } else if (step === 4) {
        void (async () => {
          let readyProject = project;
          const needsPrep = readyProject.needsScriptSync || readyProject.needsVisualSync;
          if (needsPrep) {
            setPreparingStage4(true);
          }
          try {
            if (readyProject.needsScriptSync) {
              const syncedScript = await syncProjectScriptFromAudio(readyProject);
              if (!syncedScript) return;
              readyProject = syncedScript;
            }
            if (readyProject.needsVisualSync) {
              const syncedVisual = await syncProjectVisualsForPreview(readyProject);
              if (!syncedVisual) return;
              readyProject = syncedVisual;
            }
          } finally {
            setPreparingStage4(false);
          }

          const fp = computeProjectRenderFingerprint(readyProject);
          const bundledSampleItem = renders.find(
            (r) => r.filename.toLowerCase() === BUNDLED_SAMPLE_RENDER_FILENAME,
          );
          const matchedFilename =
            renderedByFingerprint[fp] ??
            (fp === DEFAULT_SAMPLE_FINGERPRINT ? bundledSampleItem?.filename : undefined);
          if (matchedFilename) {
            const matchedItem = renders.find((r) => r.filename === matchedFilename);
            if (matchedItem) {
              setSelectedVideo(matchedItem);
            }
          }
        })();
      }
    },
    [
      project,
      renders,
      renderedByFingerprint,
      syncProjectScriptFromAudio,
      syncProjectVisualsForPreview,
    ],
  );

  const handleDownloadSrt = useCallback(() => {
    const safeName =
      project.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '') || 'subtitle';
    triggerFileDownload(
      `${safeName}.srt`,
      generateProjectSrt(project.subtitles),
      'text/plain;charset=utf-8',
    );
  }, [project]);

  const handleDownloadProjectJson = useCallback(() => {
    const safeName =
      project.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '') || 'dakwah-comic-studio';
    triggerFileDownload(
      `${safeName}-storyboard.json`,
      JSON.stringify(project, null, 2),
      'application/json;charset=utf-8',
    );
  }, [project]);

  const isRendering =
    renderJob !== null &&
    renderJob.status !== 'completed' &&
    renderJob.status !== 'failed';

  const bundledSampleItem = renders.find(
    (r) => r.filename.toLowerCase() === BUNDLED_SAMPLE_RENDER_FILENAME,
  );
  const currentProjectRenderedFilename =
    renderedByFingerprint[currentFingerprint] ??
    (currentFingerprint === DEFAULT_SAMPLE_FINGERPRINT && bundledSampleItem
      ? bundledSampleItem.filename
      : null);

  const isSelectedVideoMatchingCurrentProject = Boolean(
    selectedVideo &&
      currentProjectRenderedFilename &&
      selectedVideo.filename === currentProjectRenderedFilename,
  );

  return (
    <div className="min-h-screen bg-[#0A0B0E] text-[#F4EFE6]">
      <StudioHeader
        currentStep={currentStep}
        onSelectStep={handleSelectStep}
        latestVideoUrl={
          !isRendering && !preparingStage4 && isSelectedVideoMatchingCurrentProject
            ? selectedVideo?.url ?? null
            : null
        }
        latestVideoFilename={selectedVideo?.filename ?? 'dakwah-comic-reel.mp4'}
        isRendering={isRendering || preparingStage4}
      />

      <main className="mx-auto max-w-[1380px] px-4 py-6 sm:px-8 sm:py-7">
        {currentStep === 1 && (
          <Step1AudioSetup
            project={project}
            onUpdateProject={handleUpdateProject}
            onNext={() => handleSelectStep(2)}
          />
        )}

        {currentStep === 2 && (
          <Step2ScriptScenes
            project={project}
            onUpdateProject={handleUpdateProject}
            syncingScript={syncingScript}
            syncError={syncError}
            syncNotice={syncNotice}
            uploadingImages={uploadingImages}
            uploadingSceneId={uploadingSceneId}
            matchingUploadedImages={matchingUploadedImages}
            onResyncFromAudio={() => void syncProjectScriptFromAudio(project)}
            onUploadSceneImage={(idx, file) => void handleUploadSceneImage(idx, file)}
            onUploadBatchImages={(files) => void handleUploadBatchImages(files)}
            onMatchUploadedImages={() => void handleMatchUploadedImages()}
            onBack={() => handleSelectStep(1)}
            onNext={() => handleSelectStep(3)}
          />
        )}

        {currentStep === 3 && (
          <Step3PreviewStudio
            project={project}
            onUpdateProject={handleUpdateProject}
            syncingVisuals={syncingVisuals || syncingScript}
            visualSyncError={visualSyncError ?? syncError}
            visualSyncNotice={visualSyncNotice}
            regeneratingSceneId={regeneratingSceneId}
            uploadingImages={uploadingImages}
            uploadingSceneId={uploadingSceneId}
            matchingUploadedImages={matchingUploadedImages}
            onResyncVisuals={() => void syncProjectVisualsForPreview(project)}
            onRegenerateScene={(idx) => void handleRegenerateScene(idx)}
            onUploadSceneImage={(idx, file) => void handleUploadSceneImage(idx, file)}
            onUploadBatchImages={(files) => void handleUploadBatchImages(files)}
            onRemoveUploadedImage={handleRemoveUploadedImage}
            onMatchUploadedImages={() => void handleMatchUploadedImages()}
            onBack={() => handleSelectStep(2)}
            onNext={() => handleSelectStep(4)}
          />
        )}

        {currentStep === 4 && (
          <Step4RenderExport
            project={project}
            renders={renders}
            selectedVideo={selectedVideo}
            renderJob={renderJob}
            renderError={renderError ?? (preparingStage4 ? null : visualSyncError ?? syncError)}
            renderNotice={renderNotice}
            preparingForRender={preparingStage4 || syncingScript || syncingVisuals}
            isSelectedVideoCurrentProject={isSelectedVideoMatchingCurrentProject}
            onSelectVideo={setSelectedVideo}
            onStartRender={handleStartRender}
            onDownloadSrt={handleDownloadSrt}
            onDownloadProjectJson={handleDownloadProjectJson}
            onBack={() => handleSelectStep(3)}
          />
        )}
      </main>
    </div>
  );
}
