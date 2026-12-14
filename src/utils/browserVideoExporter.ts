import {
  ASPECT_PRESETS,
  SCENE_VISUAL_GRADES,
  VISUAL_MOOD_PRESETS,
  VideoProject,
  computeSceneFrameBounds,
} from '../remotion/projectSchema';

export interface BrowserExportProgress {
  phase: 'preparing' | 'recording' | 'finalizing';
  progress: number;
  currentSec: number;
  totalSec: number;
  label: string;
}

export interface BrowserExportResult {
  blob: Blob;
  url: string;
  filename: string;
  mimeType: string;
  sizeBytes: number;
  durationSec: number;
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function pickSupportedRecorderMimeType(): string {
  if (typeof MediaRecorder === 'undefined') {
    throw new Error('Browser Anda belum mendukung MediaRecorder untuk ekspor langsung.');
  }
  const candidates = [
    'video/webm;codecs=vp9,opus',
    'video/webm;codecs=vp8,opus',
    'video/webm',
    'video/mp4',
  ];
  for (const mime of candidates) {
    if (MediaRecorder.isTypeSupported(mime)) {
      return mime;
    }
  }
  return '';
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = words[0];
  for (let i = 1; i < words.length; i++) {
    const test = `${current} ${words[i]}`;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      lines.push(current);
      current = words[i];
    }
  }
  lines.push(current);
  return lines;
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

/**
 * Exports the synchronized 9:16 (or selected aspect) graphic-novel comic video +
 * original preacher voice-over directly in the browser using HTML5 Canvas + MediaRecorder.
 */
export async function exportProjectInBrowser(
  project: VideoProject,
  options: {
    onProgress?: (p: BrowserExportProgress) => void;
    signal?: AbortSignal;
  } = {},
): Promise<BrowserExportResult> {
  const { onProgress, signal } = options;

  if (typeof window === 'undefined' || typeof document === 'undefined') {
    throw new Error('Ekspor browser hanya dapat dijalankan di browser.');
  }
  if (!project.audioSrc) {
    throw new Error('Audio ceramah belum tersedia untuk diekspor.');
  }

  const mimeType = pickSupportedRecorderMimeType();
  const aspectCfg = ASPECT_PRESETS[project.aspect] ?? ASPECT_PRESETS.reels;
  // Use crisp 720p-class vertical/square/landscape canvas for smooth 30fps browser recording
  const scaleFactor = 720 / Math.min(aspectCfg.width, aspectCfg.height);
  const canvasW = Math.round((aspectCfg.width * scaleFactor) / 2) * 2;
  const canvasH = Math.round((aspectCfg.height * scaleFactor) / 2) * 2;
  const isVertical = canvasH > canvasW;

  onProgress?.({
    phase: 'preparing',
    progress: 5,
    currentSec: 0,
    totalSec: project.durationSec,
    label: 'Memuat seluruh panel komik & trek audio asli...',
  });

  // 1. Preload all unique scene comic panel images (same-origin, zero CORS taint)
  const uniquePanelUrls = Array.from(
    new Set(project.scenes.map((s) => s.panelImageSrc).filter((u): u is string => Boolean(u))),
  );
  const imageMap = new Map<string, HTMLImageElement>();
  await Promise.all(
    uniquePanelUrls.map(async (url) => {
      const loaded = await loadImage(url);
      if (loaded) imageMap.set(url, loaded);
    }),
  );

  if (signal?.aborted) {
    throw new DOMException('Ekspor dibatalkan oleh pengguna.', 'AbortError');
  }

  // 2. Load original preacher audio element and route cleanly to MediaStreamAudioDestinationNode
  const audioEl = new Audio();
  audioEl.crossOrigin = 'anonymous';
  audioEl.src = project.audioSrc;
  audioEl.preload = 'auto';

  await new Promise<void>((resolve, reject) => {
    const onCanPlay = () => {
      cleanup();
      resolve();
    };
    const onError = () => {
      cleanup();
      reject(new Error('Gagal memuat audio asli untuk direkam bersama video.'));
    };
    const cleanup = () => {
      audioEl.removeEventListener('canplaythrough', onCanPlay);
      audioEl.removeEventListener('loadeddata', onCanPlay);
      audioEl.removeEventListener('error', onError);
    };
    audioEl.addEventListener('canplaythrough', onCanPlay, { once: true });
    audioEl.addEventListener('loadeddata', onCanPlay, { once: true });
    audioEl.addEventListener('error', onError, { once: true });
    audioEl.load();
  });

  const AudioCtxCtor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const audioCtx = new AudioCtxCtor();
  if (audioCtx.state === 'suspended') {
    await audioCtx.resume();
  }
  const sourceNode = audioCtx.createMediaElementSource(audioEl);
  const audioDest = audioCtx.createMediaStreamDestination();
  sourceNode.connect(audioDest);
  // Keep user monitoring quiet during export so it doesn't blast unexpectedly, while recording full-volume audioDest
  const silentGain = audioCtx.createGain();
  silentGain.gain.value = 0;
  sourceNode.connect(silentGain);
  silentGain.connect(audioCtx.destination);

  // 3. Create offscreen Canvas + Combined MediaStream (Canvas 30fps + Original Audio)
  const canvas = document.createElement('canvas');
  canvas.width = canvasW;
  canvas.height = canvasH;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    await audioCtx.close();
    throw new Error('Tidak dapat membuat konteks Canvas 2D untuk ekspor.');
  }

  const canvasStream = canvas.captureStream(30);
  const combinedStream = new MediaStream([
    ...canvasStream.getVideoTracks(),
    ...audioDest.stream.getAudioTracks(),
  ]);

  const recorderOptions: MediaRecorderOptions = {
    videoBitsPerSecond: 4_500_000,
    audioBitsPerSecond: 128_000,
  };
  if (mimeType) recorderOptions.mimeType = mimeType;

  const recorder = new MediaRecorder(combinedStream, recorderOptions);
  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) chunks.push(ev.data);
  };

  const moodCfg =
    VISUAL_MOOD_PRESETS[project.moodPreset] ?? VISUAL_MOOD_PRESETS['warm-dawn-hope'];
  const boundedScenes = computeSceneFrameBounds(
    project.scenes,
    project.durationInFrames,
    project.fps,
  );
  const totalSec = Math.max(
    1,
    Number.isFinite(audioEl.duration) && audioEl.duration > 0
      ? Math.min(project.durationSec, audioEl.duration)
      : project.durationSec,
  );

  const panelX = isVertical ? Math.round(canvasW * 0.05) : Math.round(canvasW * 0.035);
  const panelY = isVertical ? Math.round(canvasH * 0.05) : Math.round(canvasH * 0.04);
  const panelW = canvasW - panelX * 2;
  const panelH = canvasH - panelY * 2;

  const drawFrameAtTime = (currentSec: number) => {
    const frame = Math.min(
      project.durationInFrames - 1,
      Math.max(0, Math.floor(currentSec * project.fps)),
    );
    const activeScene =
      boundedScenes.find((s) => frame >= s.startFrame && frame < s.endFrame) ??
      boundedScenes[boundedScenes.length - 1];
    const localProgress = activeScene
      ? Math.max(
          0,
          Math.min(1, (frame - activeScene.startFrame) / Math.max(1, activeScene.durationFrames)),
        )
      : 0;
    const energy =
      project.audioEnvelope.length > 0
        ? (project.audioEnvelope[Math.min(project.audioEnvelope.length - 1, frame)] ?? 20) / 100
        : 0.25;

    // 1. Newsprint comic gutter background
    ctx.save();
    ctx.filter = 'none';
    ctx.fillStyle = moodCfg.paperColor;
    ctx.fillRect(0, 0, canvasW, canvasH);

    // Panel hard ink shadow
    ctx.fillStyle = 'rgba(18, 18, 22, 0.92)';
    drawRoundedRectPath(ctx, panelX + 8, panelY + 8, panelW, panelH, 10);
    ctx.fill();

    // 2. Clipped comic panel artwork with smooth 2.5D Ken Burns + Mood Filter
    ctx.save();
    drawRoundedRectPath(ctx, panelX, panelY, panelW, panelH, 10);
    ctx.clip();

    ctx.fillStyle = '#0D1017';
    ctx.fillRect(panelX, panelY, panelW, panelH);

    const panelImg = activeScene?.panelImageSrc
      ? imageMap.get(activeScene.panelImageSrc)
      : undefined;

    if (panelImg) {
      let scale = 1.08;
      let tx = 0;
      let ty = 0;
      switch (activeScene?.kenBurnsMotion) {
        case 'zoom-out':
          scale = 1.15 - localProgress * 0.1;
          ty = (-0.015 + localProgress * 0.03) * panelH;
          break;
        case 'pan-right':
          scale = 1.13;
          tx = (-0.035 + localProgress * 0.07) * panelW;
          break;
        case 'pan-left':
          scale = 1.13;
          tx = (0.035 - localProgress * 0.07) * panelW;
          break;
        case 'tilt-up':
          scale = 1.12;
          ty = (0.035 - localProgress * 0.07) * panelH;
          break;
        case 'dramatic-push':
          scale = 1.05 + localProgress * 0.15;
          ty = (0.01 - localProgress * 0.025) * panelH;
          break;
        case 'zoom-in':
        default:
          scale = 1.04 + localProgress * 0.12;
          ty = (0.015 - localProgress * 0.03) * panelH;
          break;
      }

      const imgRatio = panelImg.naturalWidth / Math.max(1, panelImg.naturalHeight);
      const boxRatio = panelW / panelH;
      let drawW = panelW;
      let drawH = panelH;
      if (imgRatio > boxRatio) {
        drawH = panelH;
        drawW = panelH * imgRatio;
      } else {
        drawW = panelW;
        drawH = panelW / imgRatio;
      }

      const gradeCfg =
        activeScene?.sceneGrade && activeScene.sceneGrade !== 'auto'
          ? SCENE_VISUAL_GRADES[activeScene.sceneGrade]
          : undefined;
      const effectiveFilter = gradeCfg?.cssFilter || moodCfg.cssFilter;
      const flipSign = activeScene?.flipX ? -1 : 1;

      ctx.save();
      ctx.filter = effectiveFilter;
      ctx.translate(panelX + panelW / 2 + tx, panelY + panelH / 2 + ty);
      ctx.scale(scale * flipSign, scale);
      ctx.drawImage(panelImg, -drawW / 2, -drawH / 2, drawW, drawH);
      ctx.restore();
    }

    // Mood & per-scene atmospheric tint
    const activeGradeCfg =
      activeScene?.sceneGrade && activeScene.sceneGrade !== 'auto'
        ? SCENE_VISUAL_GRADES[activeScene.sceneGrade]
        : undefined;
    ctx.save();
    ctx.globalAlpha = activeGradeCfg?.tintColor ? activeGradeCfg.tintOpacity : moodCfg.tintOpacity;
    ctx.fillStyle = activeGradeCfg?.tintColor || moodCfg.tintColor;
    ctx.fillRect(panelX, panelY, panelW, panelH);
    ctx.restore();

    // Animated weather overlay synced to frame
    if (moodCfg.weatherEffect === 'noir-rain') {
      ctx.strokeStyle = 'rgba(205, 224, 245, 0.42)';
      ctx.lineWidth = 1.5;
      for (let i = 0; i < 24; i++) {
        const rx = panelX + ((i * 59 + frame * 5) % panelW);
        const ry = panelY + ((i * 97 + frame * 26) % (panelH + 60)) - 30;
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 8, ry + 34);
        ctx.stroke();
      }
    } else if (moodCfg.weatherEffect === 'dawn-motes' || moodCfg.weatherEffect === 'desert-dust') {
      ctx.fillStyle =
        moodCfg.weatherEffect === 'dawn-motes'
          ? 'rgba(255, 232, 170, 0.55)'
          : 'rgba(235, 196, 130, 0.42)';
      for (let i = 0; i < 16; i++) {
        const px = panelX + ((i * 73 + frame * 1.4) % panelW);
        const py = panelY + ((i * 89 - frame * 1.2 + panelH * 4) % panelH);
        ctx.beginPath();
        ctx.arc(px, py, 2 + (i % 3), 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Bottom readability gradient for burned-in subtitles
    const bottomGrad = ctx.createLinearGradient(0, panelY + panelH * 0.58, 0, panelY + panelH);
    bottomGrad.addColorStop(0, 'rgba(10, 12, 18, 0)');
    bottomGrad.addColorStop(1, 'rgba(10, 12, 18, 0.82)');
    ctx.fillStyle = bottomGrad;
    ctx.fillRect(panelX, panelY + panelH * 0.58, panelW, panelH * 0.42);

    // Top comic issue masthead banner
    const headerY = panelY + Math.round(panelH * 0.055);
    const titleBoxW = Math.min(panelW - 44, Math.round(panelW * 0.78));
    const titleBoxH = Math.round(canvasH * 0.052);
    const titleBoxX = panelX + (panelW - titleBoxW) / 2;

    ctx.fillStyle = '#121216';
    ctx.fillRect(titleBoxX + 4, headerY + 4, titleBoxW, titleBoxH);
    ctx.fillStyle = '#FFF7DF';
    ctx.strokeStyle = '#121216';
    ctx.lineWidth = 3;
    ctx.fillRect(titleBoxX, headerY, titleBoxW, titleBoxH);
    ctx.strokeRect(titleBoxX, headerY, titleBoxW, titleBoxH);

    ctx.fillStyle = '#121216';
    ctx.font = `800 ${Math.round(canvasW * 0.033)}px "Plus Jakarta Sans", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      project.title.toUpperCase().slice(0, 34),
      panelX + panelW / 2,
      headerY + titleBoxH / 2,
      titleBoxW - 20,
    );

    // Burned-in Indonesian Comic Subtitle Box (when enabled)
    if (project.showSubtitles) {
      const cue = project.subtitles.find(
        (c) => currentSec >= c.startSec && currentSec <= c.endSec,
      );
      const captionText = cue?.text || activeScene?.transcript || '';
      if (captionText.trim().length > 0) {
        const fontSize = Math.round(canvasW * 0.043);
        ctx.font = `800 ${fontSize}px "Plus Jakarta Sans", sans-serif`;
        const boxW = Math.round(panelW * 0.88);
        const lines = wrapLines(ctx, captionText, boxW - 36).slice(0, 3);
        const lineHeight = Math.round(fontSize * 1.32);
        const boxH = lines.length * lineHeight + 30;
        const boxX = panelX + (panelW - boxW) / 2;
        const boxY = panelY + panelH - boxH - Math.round(panelH * 0.13);

        // Hard ink shadow
        ctx.fillStyle = '#121216';
        drawRoundedRectPath(ctx, boxX + 6, boxY + 6, boxW, boxH, 8);
        ctx.fill();

        // Warm comic caption box
        ctx.fillStyle = '#FFF9E8';
        ctx.strokeStyle = '#121216';
        ctx.lineWidth = 4;
        drawRoundedRectPath(ctx, boxX, boxY, boxW, boxH, 8);
        ctx.fill();
        ctx.stroke();

        // Top accent stripe reacting gently to voice energy
        ctx.fillStyle = project.accentHex || '#D4A853';
        ctx.fillRect(boxX + 3, boxY + 3, (boxW - 6) * (0.45 + energy * 0.55), 5);

        ctx.fillStyle = '#121216';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        lines.forEach((line, lineIdx) => {
          const ly = boxY + 18 + lineHeight * (lineIdx + 0.5);
          ctx.fillText(line, panelX + panelW / 2, ly);
        });
      }
    }

    ctx.restore();

    // Bold hand-inked outer comic panel border
    ctx.strokeStyle = '#121216';
    ctx.lineWidth = 7;
    drawRoundedRectPath(ctx, panelX, panelY, panelW, panelH, 10);
    ctx.stroke();
    ctx.restore();
  };

  // 4. Start synchronized real-time recording tied strictly to original preacher audio clock
  return new Promise<BrowserExportResult>((resolve, reject) => {
    let rafId = 0;
    let finished = false;

    const cleanup = () => {
      if (rafId) cancelAnimationFrame(rafId);
      audioEl.pause();
      combinedStream.getTracks().forEach((t) => t.stop());
      audioCtx.close().catch(() => {});
    };

    const fail = (err: unknown) => {
      if (finished) return;
      finished = true;
      if (recorder.state !== 'inactive') {
        try {
          recorder.stop();
        } catch {
          // ignore
        }
      }
      cleanup();
      reject(err instanceof Error ? err : new Error('Ekspor video di browser gagal.'));
    };

    const onAbort = () => {
      fail(new DOMException('Ekspor video dibatalkan.', 'AbortError'));
    };
    signal?.addEventListener('abort', onAbort, { once: true });

    recorder.onerror = () => fail(new Error('MediaRecorder mengalami kendala saat merekam.'));

    recorder.onstop = () => {
      if (finished) return;
      finished = true;
      signal?.removeEventListener('abort', onAbort);
      cleanup();

      const outType = mimeType || 'video/webm';
      const blob = new Blob(chunks, { type: outType });
      const ext = outType.includes('mp4') ? 'mp4' : 'webm';
      const safeBase =
        project.title
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-+|-+$/g, '') || 'dakwah-comic-video';
      const filename = `${safeBase}-dakwah-comic.${ext}`;
      const url = URL.createObjectURL(blob);

      onProgress?.({
        phase: 'finalizing',
        progress: 100,
        currentSec: totalSec,
        totalSec,
        label: 'Video 9:16 + audio asli siap diunduh!',
      });

      resolve({
        blob,
        url,
        filename,
        mimeType: outType,
        sizeBytes: blob.size,
        durationSec: totalSec,
      });
    };

    const finishRecording = () => {
      if (finished) return;
      onProgress?.({
        phase: 'finalizing',
        progress: 98,
        currentSec: totalSec,
        totalSec,
        label: 'Menyelesaikan pengemasan file video...',
      });
      if (recorder.state !== 'inactive') {
        recorder.stop();
      }
    };

    audioEl.addEventListener('ended', finishRecording, { once: true });

    const tick = () => {
      if (finished) return;
      const t = audioEl.currentTime;
      drawFrameAtTime(t);
      const pct = Math.min(97, Math.max(8, Math.round(8 + (t / totalSec) * 89)));
      onProgress?.({
        phase: 'recording',
        progress: pct,
        currentSec: t,
        totalSec,
        label: `Merekam panel komik tersinkron (${t.toFixed(1)}s / ${totalSec.toFixed(1)}s)...`,
      });

      if (t >= totalSec - 0.04 || audioEl.ended) {
        finishRecording();
        return;
      }
      rafId = requestAnimationFrame(tick);
    };

    // Draw initial frame before starting MediaRecorder
    drawFrameAtTime(0);
    recorder.start(250);
    audioEl.currentTime = 0;
    audioEl
      .play()
      .then(() => {
        rafId = requestAnimationFrame(tick);
      })
      .catch((err) => {
        fail(
          err instanceof Error
            ? new Error(`Gagal memutar audio untuk rekaman: ${err.message}`)
            : new Error('Gagal memulai pemutaran audio saat ekspor.'),
        );
      });
  });
}
