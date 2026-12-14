import 'dotenv/config';
import crypto from 'node:crypto';
import { execFile, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { promisify } from 'node:util';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import {
  COMIC_PANEL_CATALOG,
  COMIC_STYLE_LOCK,
  EditableScene,
  KenBurnsMotion,
  RawSyncedScene,
  RawSyncedSubtitle,
  RawUploadedImageAssignment,
  SCENE_VISUAL_GRADES,
  SceneVisualGrade,
  SpeechSegment,
  THEME_GROUP_LABELS,
  THEME_PALETTES,
  VALID_KEN_BURNS_MOTIONS,
  VALID_SCENE_VISUAL_GRADES,
  VISUAL_MOOD_PRESETS,
  VISUAL_TEMPLATE_OPTIONS,
  applyUploadedImageAssignments,
  detectLectureTheme,
  ensureFacelessComicPrompt,
  getComicPanelByKey,
  matchComicPanelForConcept,
  normalizeSyncedScriptAndScenes,
  normalizeVisualSyncResult,
  pickNextKenBurnsMotion,
  pickSceneVisualGrade,
  validateMatchUploadedImagesPayload,
  validateRegenerateScenePayload,
  validateRenderPayload,
  validateSyncScriptPayload,
  validateVisualSyncPayload,
} from './src/remotion/projectSchema.ts';

const execFileAsync = promisify(execFile);

let cachedGenAI: GoogleGenAI | null = null;
function getGenAIClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  if (!cachedGenAI) {
    cachedGenAI = new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return cachedGenAI;
}

function isTransientGeminiError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const status =
    'status' in err && typeof (err as { status?: unknown }).status === 'number'
      ? (err as { status: number }).status
      : 0;
  const msg = err instanceof Error ? err.message : '';
  return (
    status === 503 ||
    status === 500 ||
    status === 502 ||
    status === 504 ||
    status === 429 ||
    msg.includes('503') ||
    msg.includes('UNAVAILABLE') ||
    msg.includes('high demand') ||
    msg.includes('GEMINI_TIMEOUT')
  );
}

async function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<T>((_, reject) => {
        timer = setTimeout(
          () => reject(new Error(`GEMINI_TIMEOUT: Permintaan melewati batas ${Math.round(timeoutMs / 1000)} detik.`)),
          timeoutMs,
        );
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function callGeminiWithRetry<T>(
  fn: () => Promise<T>,
  maxAttempts = 2,
  timeoutMs = 25_000,
): Promise<T> {
  let lastErr: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await withTimeout(fn(), timeoutMs);
    } catch (err) {
      lastErr = err;
      if (!isTransientGeminiError(err) || attempt === maxAttempts) {
        throw err;
      }
      await new Promise((resolve) => setTimeout(resolve, 750 * attempt));
    }
  }
  throw lastErr;
}

const ROOT_DIR = process.cwd();
const PUBLIC_DIR = path.resolve(ROOT_DIR, 'public');
const UPLOADS_DIR = path.resolve(PUBLIC_DIR, 'uploads');
const IMAGES_UPLOAD_DIR = path.resolve(UPLOADS_DIR, 'images');
const RENDERS_DIR = path.resolve(PUBLIC_DIR, 'renders');
const JOBS_DIR = path.resolve(ROOT_DIR, '.remotion-jobs');
const DIST_DIR = path.resolve(ROOT_DIR, 'dist');

fs.mkdirSync(UPLOADS_DIR, { recursive: true });
fs.mkdirSync(IMAGES_UPLOAD_DIR, { recursive: true });
fs.mkdirSync(RENDERS_DIR, { recursive: true });
fs.mkdirSync(JOBS_DIR, { recursive: true });

const ALLOWED_AUDIO_EXTS = new Set(['.wav', '.mp3', '.m4a', '.ogg', '.webm']);
const UUID_RE = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/;

function detectImageMagicBytes(
  buf: Buffer,
): { ext: '.jpg' | '.png' | '.webp'; mimeType: 'image/jpeg' | 'image/png' | 'image/webp' } | null {
  if (buf.length < 12) return null;
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return { ext: '.jpg', mimeType: 'image/jpeg' };
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return { ext: '.png', mimeType: 'image/png' };
  }
  // WEBP: RIFF....WEBP
  if (
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return { ext: '.webp', mimeType: 'image/webp' };
  }
  return null;
}

async function prepareImageForVision(
  filePath: string,
): Promise<{ mimeType: string; data: string }> {
  try {
    const { stdout: jpegBuf } = await execFileAsync(
      'ffmpeg',
      [
        '-v',
        'error',
        '-i',
        filePath,
        '-vf',
        "scale='min(640,iw)':-2",
        '-q:v',
        '6',
        '-frames:v',
        '1',
        '-f',
        'image2pipe',
        '-vcodec',
        'mjpeg',
        'pipe:1',
      ],
      {
        encoding: 'buffer',
        maxBuffer: 8 * 1024 * 1024,
        timeout: 12000,
      },
    );
    if (jpegBuf.length > 0) {
      return { mimeType: 'image/jpeg', data: jpegBuf.toString('base64') };
    }
  } catch {
    // Fall back to raw file bytes below
  }
  const raw = fs.readFileSync(filePath);
  const detected = detectImageMagicBytes(raw);
  return {
    mimeType: detected?.mimeType ?? 'image/jpeg',
    data: raw.toString('base64'),
  };
}

function resolveConfinedPath(baseDir: string, relativePath: string): string | null {
  const cleaned = relativePath.replace(/^\/+/, '');
  const resolved = path.resolve(baseDir, cleaned);
  if (!resolved.startsWith(baseDir + path.sep)) {
    return null;
  }
  return resolved;
}

function findBrowserExecutable(): string | null {
  const candidates = [
    '/ms-playwright/chromium_headless_shell-1247/chrome-headless-shell-linux64/chrome-headless-shell',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/usr/bin/google-chrome',
  ];
  for (const c of candidates) {
    if (fs.existsSync(c)) return c;
  }
  return null;
}

function slugifyFilename(title: string): string {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return base || 'remotion-reel';
}

interface AudioAnalysisResult {
  durationSec: number;
  audioEnvelope: number[];
  speechSegments: SpeechSegment[];
}

async function analyzeAudioFile(filePath: string): Promise<AudioAnalysisResult> {
  // 1. Validate audio stream and duration via ffprobe
  const { stdout: durOut } = await execFileAsync(
    'ffprobe',
    [
      '-v',
      'error',
      '-select_streams',
      'a:0',
      '-show_entries',
      'format=duration',
      '-of',
      'default=noprint_wrappers=1:nokey=1',
      filePath,
    ],
    { timeout: 15000 },
  );

  const durationSec = Number.parseFloat(durOut.trim());
  if (!Number.isFinite(durationSec) || durationSec < 1 || durationSec > 180) {
    throw new Error('Durasi audio harus antara 1 sampai 180 detik.');
  }

  // 2. Decode to mono 8kHz 16-bit PCM via ffmpeg to compute deterministic 30fps amplitude envelope & speech windows
  const { stdout: pcmBuf } = await execFileAsync(
    'ffmpeg',
    [
      '-v',
      'error',
      '-i',
      filePath,
      '-ac',
      '1',
      '-ar',
      '8000',
      '-f',
      's16le',
      'pipe:1',
    ],
    {
      encoding: 'buffer',
      maxBuffer: 40 * 1024 * 1024,
      timeout: 30000,
    },
  );

  const sampleRate = 8000;
  const fps = 30;
  const totalSamples = Math.floor(pcmBuf.length / 2);
  const totalFrames = Math.max(90, Math.min(5400, Math.round(durationSec * fps)));
  const samplesPerFrame = sampleRate / fps;

  const rawRms: number[] = [];
  let maxRms = 0;

  for (let f = 0; f < totalFrames; f++) {
    const startIdx = Math.floor(f * samplesPerFrame);
    const endIdx = Math.min(totalSamples, Math.floor((f + 1) * samplesPerFrame));
    if (startIdx >= totalSamples || endIdx <= startIdx) {
      rawRms.push(0);
      continue;
    }
    let sumSq = 0;
    const count = endIdx - startIdx;
    for (let i = startIdx; i < endIdx; i++) {
      const sample = pcmBuf.readInt16LE(i * 2) / 32768;
      sumSq += sample * sample;
    }
    const rms = Math.sqrt(sumSq / count);
    if (rms > maxRms) maxRms = rms;
    rawRms.push(rms);
  }

  const divisor = maxRms > 0.001 ? maxRms : 1;
  const audioEnvelope = rawRms.map((v) =>
    Math.min(100, Math.max(0, Math.round((v / divisor) * 100))),
  );

  // Detect speech segments (chunks of active voice > 12% peak energy, bridging short <0.35s gaps)
  const speechSegments: SpeechSegment[] = [];
  let inSpeech = false;
  let segStart = 0;
  let silentFrames = 0;

  for (let f = 0; f < audioEnvelope.length; f++) {
    const val = audioEnvelope[f];
    if (val >= 14) {
      if (!inSpeech) {
        inSpeech = true;
        segStart = f / fps;
      }
      silentFrames = 0;
    } else if (inSpeech) {
      silentFrames++;
      if (silentFrames >= 12) {
        const segEnd = (f - silentFrames + 2) / fps;
        if (segEnd - segStart >= 0.45) {
          speechSegments.push({
            startSec: Number(segStart.toFixed(1)),
            endSec: Number(segEnd.toFixed(1)),
          });
        }
        inSpeech = false;
        silentFrames = 0;
      }
    }
  }
  if (inSpeech) {
    const segEnd = durationSec;
    if (segEnd - segStart >= 0.45) {
      speechSegments.push({
        startSec: Number(segStart.toFixed(1)),
        endSec: Number(segEnd.toFixed(1)),
      });
    }
  }

  return {
    durationSec: Number(durationSec.toFixed(2)),
    audioEnvelope,
    speechSegments,
  };
}

interface RenderJob {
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
  createdAt: string;
}

const renderJobs = new Map<string, RenderJob>();
let activeJobId: string | null = null;

function listRenderedVideos() {
  if (!fs.existsSync(RENDERS_DIR)) return [];
  const entries = fs.readdirSync(RENDERS_DIR);
  return entries
    .filter((name) => name.toLowerCase().endsWith('.mp4'))
    .map((name) => {
      const fullPath = resolveConfinedPath(RENDERS_DIR, name);
      if (!fullPath) return null;
      const stat = fs.statSync(fullPath);
      return {
        filename: name,
        url: `/renders/${encodeURIComponent(name)}`,
        sizeBytes: stat.size,
        createdAt: stat.mtime.toISOString(),
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

async function startServer() {
  const app = express();
  const port = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: '4mb' }));

  // Serve dynamic uploads & rendered MP4s directly so newly generated files are immediately available
  app.use('/renders', express.static(RENDERS_DIR));
  app.use('/uploads', express.static(UPLOADS_DIR));
  app.use('/assets', express.static(path.resolve(PUBLIC_DIR, 'assets')));

  // 1. Audio upload & real waveform / speech analysis
  app.post(
    '/api/audio/upload',
    express.raw({
      type: ['audio/*', 'application/octet-stream'],
      limit: '30mb',
    }),
    async (req, res) => {
      try {
        if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
          res.status(400).json({ error: 'File audio kosong atau tidak valid.' });
          return;
        }

        const rawNameHeader = String(req.headers['x-audio-filename'] ?? 'voiceover.wav');
        const decodedName = decodeURIComponent(rawNameHeader).slice(0, 120);
        const ext = path.extname(decodedName).toLowerCase() || '.wav';
        if (!ALLOWED_AUDIO_EXTS.has(ext)) {
          res.status(400).json({
            error: 'Format audio tidak didukung. Gunakan WAV, MP3, M4A, OGG, atau WEBM.',
          });
          return;
        }

        const safeFileId = `${crypto.randomUUID()}${ext}`;
        const destPath = resolveConfinedPath(UPLOADS_DIR, safeFileId);
        if (!destPath) {
          res.status(400).json({ error: 'Path penyimpanan tidak valid.' });
          return;
        }

        fs.writeFileSync(destPath, req.body);

        try {
          const analysis = await analyzeAudioFile(destPath);
          res.json({
            audioSrc: `/uploads/${safeFileId}`,
            audioFilename: path.basename(decodedName) || safeFileId,
            durationSec: analysis.durationSec,
            durationInFrames: Math.max(90, Math.min(5400, Math.round(analysis.durationSec * 30))),
            audioEnvelope: analysis.audioEnvelope,
            speechSegments: analysis.speechSegments,
          });
        } catch (analysisErr) {
          // Remove invalid/corrupt file immediately
          if (fs.existsSync(destPath)) {
            fs.unlinkSync(destPath);
          }
          const msg =
            analysisErr instanceof Error
              ? analysisErr.message
              : 'File audio tidak dapat dibaca oleh FFmpeg.';
          res.status(400).json({ error: msg });
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Gagal memproses unggahan audio.';
        res.status(500).json({ error: msg });
      }
    },
  );

  // 1b. Automatic audio transcription + synchronized subtitle & scene alignment
  app.post('/api/audio/sync-script', async (req, res) => {
    try {
      const validation = validateSyncScriptPayload(req.body);
      if (!validation.ok || !validation.sanitized) {
        res.status(400).json({ error: validation.error ?? 'Permintaan sinkronisasi tidak valid.' });
        return;
      }

      const ai = getGenAIClient();
      if (!ai) {
        res.status(503).json({
          error:
            'Layanan transkripsi otomatis belum aktif karena GEMINI_API_KEY belum tersedia di server.',
        });
        return;
      }

      const {
        audioSrc,
        durationSec: reqDurationSec,
        moodPreset,
        speechSegments: reqSegments,
      } = validation.sanitized;
      const resolvedAudio = resolveConfinedPath(PUBLIC_DIR, audioSrc);
      if (!resolvedAudio || !fs.existsSync(resolvedAudio)) {
        res.status(404).json({ error: 'File audio tidak ditemukan di server.' });
        return;
      }

      // Ensure we have exact duration and voice-activity segments from FFmpeg
      let durationSec = reqDurationSec;
      let speechSegments = reqSegments;
      if (!durationSec || speechSegments.length === 0) {
        const analysis = await analyzeAudioFile(resolvedAudio);
        durationSec = analysis.durationSec;
        speechSegments = analysis.speechSegments;
      }

      // Convert audio to compact 16kHz mono WAV buffer for fast, lossless transcription
      const { stdout: wavBuf } = await execFileAsync(
        'ffmpeg',
        [
          '-v',
          'error',
          '-i',
          resolvedAudio,
          '-ac',
          '1',
          '-ar',
          '16000',
          '-f',
          'wav',
          'pipe:1',
        ],
        {
          encoding: 'buffer',
          maxBuffer: 25 * 1024 * 1024,
          timeout: 30000,
        },
      );

      const audioPart = {
        inlineData: {
          mimeType: 'audio/wav',
          data: wavBuf.toString('base64'),
        },
      };

      // Step A: Verbatim audio transcription with timestamp anchors via gemini-3.5-transcribe
      let transcript = '';
      try {
        const transcribeRes = await callGeminiWithRetry(
          () =>
            ai.models.generateContent({
              model: 'gemini-3.5-transcribe',
              contents: {
                parts: [
                  audioPart,
                  {
                    text: 'Transkripsikan seluruh ucapan pada audio ini secara akurat kata demi kata sesuai bahasa aslinya (Bahasa Indonesia jika berbahasa Indonesia). Sertakan perkiraan penanda waktu [MM:SS] di awal setiap kalimat atau jeda ucapan agar mudah disinkronkan dengan video.',
                  },
                ],
              },
            }),
          2,
          25_000,
        );
        transcript = (transcribeRes.text ?? '').trim();
      } catch (transcribeErr) {
        // If gemini-3.5-transcribe is experiencing a temporary 503/timeout spike,
        // continue with multimodal audio directly into gemini-3.5-flash-lite below.
        if (!isTransientGeminiError(transcribeErr)) {
          throw transcribeErr;
        }
        console.warn('[sync-script] gemini-3.5-transcribe temporarily busy, falling back to multimodal gemini-3.5-flash-lite.');
      }

      // Step B: Segment verbatim Indonesian speech into 5-to-8-second faceless graphic-novel scenes aligned with pauses
      const templateGuide = VISUAL_TEMPLATE_OPTIONS.map(
        (opt) => `- "${opt.type}" (${opt.label}): ${opt.summary}`,
      ).join('\n');

      const panelCatalogGuide = COMIC_PANEL_CATALOG.map(
        (p) =>
          `- "${p.key}" [Tema: ${THEME_GROUP_LABELS[p.themeGroup]}] (${p.label} — ${p.framingNote}): ${p.keywords.slice(0, 10).join(', ')}`,
      ).join('\n');

      const gradeGuide = (Object.keys(SCENE_VISUAL_GRADES) as SceneVisualGrade[])
        .filter((g) => g !== 'auto')
        .map((g) => `"${g}" (${SCENE_VISUAL_GRADES[g].label})`)
        .join(', ');

      const moodCfg = VISUAL_MOOD_PRESETS[moodPreset];
      const desiredSceneCount = Math.max(2, Math.min(14, Math.round(durationSec / 6.5)));
      const speechJson = JSON.stringify(speechSegments.slice(0, 50));

      const alignPrompt = `Kamu adalah sutradara storyboard "Dakwah Comic Studio" untuk video vertikal 9:16 bergaya novel grafis modern berlatar KEHIDUPAN MODERN MASA KINI (kota metropolitan, rumah keluarga modern, ruang belajar & mushaf Al-Qur'an, sedekah di jalan kota, masjid minimalis, jalanan hujan, pesisir fajar, kantor modern) yang 100% TANPA WAJAH (hanya diambil dari belakang, siluet, atau close-up tangan saja — DILARANG wajah terlihat dan DILARANG balon kata).

MOOD VISUAL YANG DIPILIH: ${moodCfg.name} (${moodCfg.promptMoodDirective})

ATURAN VARIASI VISUAL & KESESUAIAN TEMA (WAJIB):
- Analisis TEMA UTAMA audio ceramah ini (mis. keluarga/orang tua, ibadah/shalat/Al-Qur'an, sedekah/berbagi, sabar/ujian hidup, hijrah/syukur, atau muhasabah dunia/harta) serta makna spesifik setiap kalimat pada adegan.
- Setiap adegan WAJIB menggunakan "panelKey" yang BERBEDA-BEDA dan paling sesuai dengan pesan kalimat di adegan tersebut. DILARANG mengulang "panelKey" yang sama di dalam satu video (tersedia 14 panel modern berbeda).
- Pilih "sceneGrade" yang bervariasi sesuai nuansa emosi setiap adegan agar tampilan visual hidup dan tidak monoton.

TUGAS PENTING SINKRONISASI VOICE OVER & TEKS:
${
  transcript
    ? 'Dengarkan audio terlampir sambil mencocokkan transkrip verbatim di bawah terhadap JENDELA AKTIVITAS SUARA (FFmpeg), lalu susun JSON terstruktur berisi:'
    : 'Dengarkan rekaman audio terlampir secara teliti, transkripsikan kata demi kata dalam Bahasa Indonesia secara akurat, lalu cocokkan persis ke JENDELA AKTIVITAS SUARA (FFmpeg) dan susun JSON terstruktur berisi:'
}
1. "title": Judul singkat dan kuat (maksimal 55 karakter) yang merangkum pesan dakwah audio.
2. "subtitles": Daftar baris subtitle verbatim Indonesia (2 sampai 9 kata per baris) yang HARUS dipetakan PERSIS ke detik bicara sebenarnya pada audio & JENDELA AKTIVITAS SUARA FFmpeg (0 sampai ${durationSec.toFixed(1)}). Pastikan startSec tepat saat kata pertama mulai diucapkan dan endSec tepat saat frasa selesai diucapkan (jangan melebar ke jeda hening!). Semua kata transkrip wajib tercakup berurutan tanpa ada yang terlewat. Sertakan 1 kata kunci penting dari "text" sebagai "emphasisWord".
3. "scenes": ${desiredSceneCount} adegan storyboard (masing-masing berdurasi sekitar 5 sampai 8 detik, menutup rapat dari 0 sampai ${durationSec.toFixed(1)} tepat pada jeda bicara alami — jangan memotong di tengah kata). Untuk SETIAP adegan sertakan:
   - "title": Judul singkat adegan dalam Bahasa Indonesia.
   - "startSec" & "endSec": Timestamp detik desimal yang selaras jeda ucapan alami.
   - "transcript": Kalimat ucapan Bahasa Indonesia lengkap yang tepat diucapkan pada rentang startSec–endSec adegan tersebut.
   - "sceneConcept": Ide metafora visual dakwah berlatar kehidupan modern saat ini yang santun, relevan dengan topik audio & kalimat segmen ini, dalam Bahasa Indonesia (100% tanpa wajah).
   - "visualPrompt": Prompt Bahasa Inggris mendetail berlatar kehidupan modern masa kini yang WAJIB terkunci ke gaya: "${COMIC_STYLE_LOCK}" serta pencahayaan "${moodCfg.promptMoodDirective}".
   - "panelKey": Pilih SATU kunci panel modern yang UNIK (tidak boleh duplikat antar adegan!) dan paling relevan dengan topik audio & teks adegan ini dari 14 KATALOG PANEL di bawah.
   - "sceneGrade": Pilih suasana warna per adegan dari: ${gradeGuide}.
   - "kenBurnsMotion": Salah satu dari: "zoom-in", "zoom-out", "pan-left", "pan-right", "tilt-up", "dramatic-push" (variasikan antar adegan).
   - "visualType": Pilih satu dari DAFTAR TEMPLATE cadangan di bawah.
   - "visualNote": Ringkasan singkat Bahasa Indonesia (sama dengan inti sceneConcept).

DURASI TOTAL AUDIO: ${durationSec.toFixed(2)} detik
JENDELA AKTIVITAS SUARA (FFmpeg, dalam detik): ${speechJson}

KATALOG 14 PANEL KOMIK MODERN 9:16 (BERBEDA TEMA & TOPIK):
${panelCatalogGuide}

DAFTAR TEMPLATE CADANGAN:
${templateGuide}${transcript ? `\n\nTRANSKRIP VERBATIM AUDIO:\n${transcript}` : ''}`;

      const alignConfig = {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            subtitles: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  startSec: { type: Type.NUMBER },
                  endSec: { type: Type.NUMBER },
                  text: { type: Type.STRING },
                  emphasisWord: { type: Type.STRING },
                },
                required: ['startSec', 'endSec', 'text'],
              },
            },
            scenes: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  visualType: { type: Type.STRING },
                  startSec: { type: Type.NUMBER },
                  endSec: { type: Type.NUMBER },
                  transcript: { type: Type.STRING },
                  sceneConcept: { type: Type.STRING },
                  visualPrompt: { type: Type.STRING },
                  panelKey: { type: Type.STRING },
                  sceneGrade: { type: Type.STRING },
                  kenBurnsMotion: { type: Type.STRING },
                  visualNote: { type: Type.STRING },
                },
                required: [
                  'title',
                  'visualType',
                  'startSec',
                  'endSec',
                  'transcript',
                  'sceneConcept',
                  'visualPrompt',
                  'panelKey',
                  'sceneGrade',
                  'kenBurnsMotion',
                  'visualNote',
                ],
              },
            },
          },
          required: ['title', 'subtitles', 'scenes'],
        },
      };

      const alignContents = { parts: [audioPart, { text: alignPrompt }] };

      let alignRes;
      try {
        alignRes = await callGeminiWithRetry(
          () =>
            ai.models.generateContent({
              model: 'gemini-3.5-flash-lite',
              contents: alignContents,
              config: alignConfig,
            }),
          2,
          30_000,
        );
      } catch (primaryErr) {
        if (!isTransientGeminiError(primaryErr)) {
          throw primaryErr;
        }
        console.warn(
          '[sync-script] gemini-3.5-flash-lite temporarily busy, falling back to gemini-4-hydrogen.',
        );
        alignRes = await callGeminiWithRetry(
          () =>
            ai.models.generateContent({
              model: 'gemini-4-hydrogen',
              contents: alignContents,
              config: {
                ...alignConfig,
                thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
              },
            }),
          1,
          25_000,
        );
      }

      const rawJson = (alignRes.text ?? '').trim();
      let parsed: {
        title?: string;
        subtitles?: RawSyncedSubtitle[];
        scenes?: RawSyncedScene[];
      } = {};
      try {
        parsed = JSON.parse(rawJson);
      } catch {
        res.status(502).json({
          error: 'Format hasil sinkronisasi naskah tidak valid. Silakan coba sinkronkan ulang.',
        });
        return;
      }

      if (!Array.isArray(parsed.subtitles) || parsed.subtitles.length === 0) {
        res.status(422).json({
          error:
            'Tidak ditemukan ucapan yang jelas pada audio ini. Pastikan file berisi suara narasi yang terdengar jelas.',
        });
        return;
      }

      const syncedTitle =
        typeof parsed.title === 'string' && parsed.title.trim().length > 0
          ? parsed.title.trim().slice(0, 80)
          : undefined;

      const normalized = normalizeSyncedScriptAndScenes(
        parsed.subtitles,
        parsed.scenes ?? [],
        durationSec,
        speechSegments,
        moodPreset,
        `${syncedTitle ?? ''} ${transcript}`.trim(),
      );

      res.json({
        title: syncedTitle,
        transcript:
          transcript || normalized.subtitles.map((c) => c.text).join(' '),
        durationSec,
        speechSegments,
        scenes: normalized.scenes,
        subtitles: normalized.subtitles,
      });
    } catch (err) {
      const rawMsg = err instanceof Error ? err.message : 'Gagal menyinkronkan naskah dari audio.';
      console.error('[sync-script] Error:', rawMsg);
      const status =
        typeof err === 'object' &&
        err !== null &&
        'status' in err &&
        typeof (err as { status?: unknown }).status === 'number'
          ? (err as { status: number }).status
          : 500;
      const friendlyStatus = status >= 400 && status < 600 ? status : 500;
      let friendlyMsg = 'Gagal menyinkronkan naskah dengan audio. Silakan coba lagi.';
      if (friendlyStatus === 429) {
        friendlyMsg =
          'Batas permintaan transkripsi sementara tercapai. Tunggu beberapa saat lalu coba lagi.';
      } else if (friendlyStatus === 503 || rawMsg.includes('UNAVAILABLE')) {
        friendlyMsg =
          'Layanan transkripsi sedang sibuk sementara. Silakan klik "Coba Sinkronkan Lagi" beberapa detik lagi.';
      } else if (friendlyStatus === 400 || friendlyStatus === 403) {
        friendlyMsg =
          'Akses layanan transkripsi ditolak. Periksa konfigurasi API key di Settings > Secrets.';
      }
      res.status(friendlyStatus).json({ error: friendlyMsg });
    }
  });

  // 1c. Automatic visual choreography adapting Stage 3 preview to the current script & audio timing
  app.post('/api/visual/sync-preview', async (req, res) => {
    try {
      const validation = validateVisualSyncPayload(req.body);
      if (!validation.ok || !validation.sanitized) {
        res.status(400).json({ error: validation.error ?? 'Data pratinjau visual tidak valid.' });
        return;
      }

      const ai = getGenAIClient();
      if (!ai) {
        res.status(503).json({
          error:
            'Layanan penyesuaian visual otomatis belum aktif karena GEMINI_API_KEY belum tersedia di server.',
        });
        return;
      }

      const { title, speaker, durationSec, moodPreset, accentHex, scenes, subtitles } =
        validation.sanitized;

      const moodCfg = VISUAL_MOOD_PRESETS[moodPreset];
      const templateGuide = VISUAL_TEMPLATE_OPTIONS.map(
        (opt) => `- "${opt.type}" (${opt.label}): ${opt.summary}`,
      ).join('\n');
      const panelCatalogGuide = COMIC_PANEL_CATALOG.map(
        (p) =>
          `- "${p.key}" [Tema: ${THEME_GROUP_LABELS[p.themeGroup]}] (${p.label} — ${p.framingNote}): ${p.keywords.slice(0, 10).join(', ')}`,
      ).join('\n');
      const gradeGuide = (Object.keys(SCENE_VISUAL_GRADES) as SceneVisualGrade[])
        .filter((g) => g !== 'auto')
        .map((g) => `"${g}" (${SCENE_VISUAL_GRADES[g].label})`)
        .join(', ');
      const paletteGuide = THEME_PALETTES.map((p) => `- ${p.accentHex} (${p.name})`).join('\n');

      const subtitleLines =
        subtitles.length > 0
          ? subtitles
              .map((c) => `[${c.startSec.toFixed(1)}s - ${c.endSec.toFixed(1)}s] ${c.text}`)
              .join('\n')
          : '(Belum ada teks subtitle — gunakan judul video dan rentang adegan yang tersedia.)';

      const detectedTheme = detectLectureTheme(`${title} ${subtitleLines}`);

      const currentScenesSummary = scenes
        .map(
          (s, i) =>
            `${i + 1}. [${s.startSec.toFixed(1)}s - ${s.endSec.toFixed(1)}s] ${s.title} | Caption: "${s.transcript || ''}" | Concept: "${s.sceneConcept || s.visualNote}"`,
        )
        .join('\n');

      const targetCount = Math.max(2, Math.min(14, scenes.length || Math.round(durationSec / 6.5)));

      const prompt = `Kamu adalah sutradara visual "Dakwah Comic Studio" untuk video vertikal 9:16 bergaya NOVEL GRAFIS MODERN berlatar KEHIDUPAN MODERN MASA KINI (keluarga modern, meja baca Al-Qur'an, sedekah di jalan kota, masjid minimalis, hujan kota, jalur fajar, kota metropolitan, kantor modern) yang 100% TANPA WAJAH (shot from behind, silhouette, or close-up hands only).

TEMA CERAMAH TERDETEKSI: ${detectedTheme.label}
MOOD VISUAL AKTIF: ${moodCfg.name} (${moodCfg.promptMoodDirective})

TUGAS & ATURAN VARIASI WAJIB:
Baca judul, tema ceramah, naskah subtitle, dan konsep setiap adegan. Hasilkan koreografi panel komik modern 9:16 JSON yang SANGAT BERVARIASI dan spesifik terhadap tema audio & isi kalimat tiap adegan:
1. "accentHex": Pilih SATU kode warna aksen dari PALET di bawah.
2. "scenes": ${targetCount} adegan menutup rapat dari 0 sampai ${durationSec.toFixed(1)} tanpa celah.
   - WAJIB pilih "panelKey" yang UNIK untuk setiap adegan — DILARANG mengulang "panelKey" yang sama dalam satu video (tersedia 14 panel modern berbeda tema).
   - Utamakan panel yang paling mencerminkan isi kalimat & tema ceramah ini (misalnya keluarga/orang tua -> "modern-family-home", Al-Qur'an/ilmu -> "modern-quran-desk", sedekah/berbagi -> "modern-charity-hands", sabar/ujian -> "modern-storm-umbrella", shalat/taubat/masjid -> "modern-mosque-prayer", hijrah/syukur -> "modern-hijrah-dawn-path", dst.).
   - Variasikan "sceneGrade" dan "kenBurnsMotion" antar adegan agar ritme visual kaya dan sinematik.
   Untuk setiap adegan tentukan:
   - "title": Judul singkat adegan Bahasa Indonesia.
   - "startSec" & "endSec": Timestamp detik desimal (pertahankan batas waktu adegan yang sudah disunting pengguna bila ada).
   - "transcript": Kalimat narasi Bahasa Indonesia pada segmen tersebut.
   - "sceneConcept": Metafora visual dakwah berlatar kehidupan modern saat ini yang santun tanpa wajah.
   - "visualPrompt": Prompt Bahasa Inggris mendetail berlatar kehidupan modern saat ini yang WAJIB terkunci ke: "${COMIC_STYLE_LOCK}" dan suasana "${moodCfg.promptMoodDirective}".
   - "panelKey": Kunci panel modern UNIK dari 14 KATALOG PANEL di bawah.
   - "sceneGrade": Salah satu dari: ${gradeGuide}.
   - "kenBurnsMotion": Salah satu dari "zoom-in", "zoom-out", "pan-left", "pan-right", "tilt-up", "dramatic-push".
   - "focalX": Angka antara 0.38 sampai 0.62 untuk titik fokus kamera.
   - "focalY": Angka antara 0.36 sampai 0.58 untuk titik fokus vertikal kamera.
   - "visualType": Pilih dari DAFTAR TEMPLATE cadangan.
   - "headline": Frasa singkat 2–4 kata dari inti kalimat segmen.
   - "mood": Salah satu dari "midnight-gold", "dawn-hope", "emerald-calm", "crimson-urgency", "ocean-clarity".
   - "visualNote": Penjelasan singkat Bahasa Indonesia mengenai panel ini.

JUDUL VIDEO: ${title}${speaker ? `\nPEMBICARA: ${speaker}` : ''}
DURASI TOTAL: ${durationSec.toFixed(2)} detik

KATALOG 14 PANEL KOMIK MODERN 9:16:
${panelCatalogGuide}

PALET AKSEN:
${paletteGuide}

TEMPLATE CADANGAN:
${templateGuide}

NASKAH SUBTITLE:
${subtitleLines}

ADEGAN STORYBOARD SAAT INI:
${currentScenesSummary || '(Belum ada)'}`;

      const visualConfig = {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            accentHex: { type: Type.STRING },
            scenes: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  visualType: { type: Type.STRING },
                  startSec: { type: Type.NUMBER },
                  endSec: { type: Type.NUMBER },
                  transcript: { type: Type.STRING },
                  sceneConcept: { type: Type.STRING },
                  visualPrompt: { type: Type.STRING },
                  panelKey: { type: Type.STRING },
                  sceneGrade: { type: Type.STRING },
                  kenBurnsMotion: { type: Type.STRING },
                  focalX: { type: Type.NUMBER },
                  focalY: { type: Type.NUMBER },
                  headline: { type: Type.STRING },
                  mood: { type: Type.STRING },
                  visualNote: { type: Type.STRING },
                },
                required: [
                  'title',
                  'visualType',
                  'startSec',
                  'endSec',
                  'transcript',
                  'sceneConcept',
                  'visualPrompt',
                  'panelKey',
                  'sceneGrade',
                  'kenBurnsMotion',
                  'visualNote',
                ],
              },
            },
          },
          required: ['accentHex', 'scenes'],
        },
      };

      const buildLocalVisualFallback = () => {
        const topicContext = `${title} ${subtitleLines}`.trim();
        const usedPanels = new Set<string>();
        let prevMotion: KenBurnsMotion | undefined;
        const sourceScenes: EditableScene[] =
          scenes.length > 0
            ? scenes
            : Array.from({ length: targetCount }, (_, i) => ({
                id: `scene-${i + 1}`,
                title: `Adegan ${i + 1}`,
                visualType: 'adaptive-story' as const,
                startSec: Number(((i / targetCount) * durationSec).toFixed(1)),
                endSec: Number((((i + 1) / targetCount) * durationSec).toFixed(1)),
                visualNote: '',
              }));

        const rawFallbackScenes: RawSyncedScene[] = sourceScenes.map((s, idx) => {
          if (usedPanels.size >= COMIC_PANEL_CATALOG.length) usedPanels.clear();
          const sceneSubs = subtitles
            .filter((c) => {
              const mid = (c.startSec + c.endSec) / 2;
              return mid >= s.startSec - 0.1 && mid <= s.endSec + 0.1;
            })
            .map((c) => c.text)
            .join(' ')
            .trim();
          const transcriptText = s.transcript || sceneSubs || s.title;
          const matched = matchComicPanelForConcept({
            text: `${s.title} ${transcriptText} ${s.sceneConcept || s.visualNote || ''}`,
            topicContext,
            moodPreset,
            sceneIndex: idx,
            excludeImageSrcs: usedPanels,
            variationSeed: idx * 5,
          });
          usedPanels.add(matched.imageSrc);
          const motion = pickNextKenBurnsMotion(prevMotion, idx);
          prevMotion = motion;
          const grade = pickSceneVisualGrade(`${s.title} ${transcriptText} ${matched.label}`, idx);
          return {
            title: s.title,
            visualType: s.visualType,
            startSec: s.startSec,
            endSec: s.endSec,
            transcript: transcriptText,
            sceneConcept: s.sceneConcept || `${matched.label} (${matched.framingNote})`,
            visualPrompt: ensureFacelessComicPrompt(
              s.visualPrompt,
              `${matched.label} — ${matched.framingNote}`,
              moodPreset,
            ),
            panelKey: matched.key,
            sceneGrade: grade,
            kenBurnsMotion: motion,
            focalX: Number((0.44 + ((idx * 7) % 13) * 0.01).toFixed(2)),
            focalY: Number((0.4 + ((idx * 5) % 11) * 0.01).toFixed(2)),
            visualNote: s.sceneConcept || matched.label,
          };
        });

        return normalizeVisualSyncResult(
          rawFallbackScenes,
          accentHex,
          durationSec,
          accentHex,
          moodPreset,
          topicContext,
        );
      };

      let visualRes;
      try {
        visualRes = await callGeminiWithRetry(
          () =>
            ai.models.generateContent({
              model: 'gemini-3.5-flash-lite',
              contents: prompt,
              config: visualConfig,
            }),
          2,
          20_000,
        );
      } catch (primaryErr) {
        if (!isTransientGeminiError(primaryErr)) {
          console.warn(
            '[sync-preview] Gemini error, using topic-matched 14-panel fallback:',
            primaryErr instanceof Error ? primaryErr.message : String(primaryErr),
          );
          res.json(buildLocalVisualFallback());
          return;
        }
        try {
          visualRes = await callGeminiWithRetry(
            () =>
              ai.models.generateContent({
                model: 'gemini-4-hydrogen',
                contents: prompt,
                config: {
                  ...visualConfig,
                  thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
                },
              }),
            1,
            15_000,
          );
        } catch (fallbackErr) {
          console.warn(
            '[sync-preview] All Gemini models temporarily busy, using topic-matched 14-panel fallback:',
            fallbackErr instanceof Error ? fallbackErr.message : String(fallbackErr),
          );
          res.json(buildLocalVisualFallback());
          return;
        }
      }

      const rawJson = (visualRes.text ?? '').trim();
      let parsed: { accentHex?: string; scenes?: RawSyncedScene[] } = {};
      try {
        parsed = JSON.parse(rawJson);
      } catch {
        res.json(buildLocalVisualFallback());
        return;
      }

      const normalized = normalizeVisualSyncResult(
        parsed.scenes ?? [],
        parsed.accentHex,
        durationSec,
        accentHex,
        moodPreset,
        `${title} ${subtitleLines}`,
      );

      res.json({
        accentHex: normalized.accentHex,
        scenes: normalized.scenes,
      });
    } catch (err) {
      const rawMsg = err instanceof Error ? err.message : 'Gagal menyesuaikan visual.';
      console.error('[sync-preview] Error:', rawMsg);
      const status =
        typeof err === 'object' &&
        err !== null &&
        'status' in err &&
        typeof (err as { status?: unknown }).status === 'number'
          ? (err as { status: number }).status
          : 500;
      const friendlyStatus = status >= 400 && status < 600 ? status : 500;
      res.status(friendlyStatus).json({
        error:
          friendlyStatus === 429
            ? 'Batas permintaan penyesuaian visual tercapai sementara. Coba lagi sebentar lagi.'
            : friendlyStatus === 503 || rawMsg.includes('UNAVAILABLE')
              ? 'Layanan penyesuaian visual sedang sibuk sementara. Silakan klik "Generate Visual" lagi.'
              : 'Gagal menyesuaikan pratinjau visual dengan naskah dan audio. Silakan coba lagi.',
      });
    }
  });

  // 1d. Regenerate a single comic panel scene with fresh AI-directed graphic-novel plate, Ken Burns camera motion & refined faceless prompt
  app.post('/api/scenes/regenerate', async (req, res) => {
    try {
      const validation = validateRegenerateScenePayload(req.body);
      if (!validation.ok || !validation.sanitized) {
        res.status(400).json({ error: validation.error ?? 'Data regenerasi adegan tidak valid.' });
        return;
      }

      const {
        sceneId,
        title,
        transcript,
        sceneConcept,
        visualPrompt,
        moodPreset,
        currentPanelSrc,
        currentMotion,
        usedPanelSrcs = [],
        topicContext,
        variantSeed,
      } = validation.sanitized;

      const nextSeed = variantSeed + 1;
      const moodCfg = VISUAL_MOOD_PRESETS[moodPreset];

      const excludedSet = new Set<string>(usedPanelSrcs);
      if (currentPanelSrc) excludedSet.add(currentPanelSrc);

      // Prefer completely unused panels across the project; if all 14 are used, just exclude currentPanelSrc
      const unusedCandidates = COMIC_PANEL_CATALOG.filter((p) => !excludedSet.has(p.imageSrc));
      const availablePanels =
        unusedCandidates.length > 0
          ? unusedCandidates
          : COMIC_PANEL_CATALOG.filter((p) => p.imageSrc !== currentPanelSrc);

      const gradeGuide = (Object.keys(SCENE_VISUAL_GRADES) as SceneVisualGrade[])
        .filter((g) => g !== 'auto')
        .map((g) => `"${g}" (${SCENE_VISUAL_GRADES[g].label})`)
        .join(', ');

      // Deterministic alternative fallback guaranteed never to repeat the exact same panel + camera motion
      const buildFallback = () => {
        const altPanel = matchComicPanelForConcept({
          text: `${title} ${transcript} ${sceneConcept} ${visualPrompt}`,
          topicContext: topicContext || `${title} ${transcript}`,
          moodPreset,
          sceneIndex: nextSeed,
          excludeImageSrc: currentPanelSrc,
          excludeImageSrcs: unusedCandidates.length > 0 ? excludedSet : undefined,
          variationSeed: nextSeed * 7,
        });
        const nextMotion = pickNextKenBurnsMotion(currentMotion, nextSeed);
        const nextGrade = pickSceneVisualGrade(`${title} ${transcript} ${altPanel.label}`, nextSeed, nextSeed);
        const focalX = Number((0.42 + ((nextSeed * 7) % 17) * 0.01).toFixed(2));
        const focalY = Number((0.38 + ((nextSeed * 5) % 15) * 0.01).toFixed(2));
        return {
          sceneId,
          panelImageSrc: altPanel.imageSrc,
          panelLabel: altPanel.label,
          kenBurnsMotion: nextMotion,
          sceneGrade: nextGrade,
          focalX,
          focalY,
          variantSeed: nextSeed,
          sceneConcept: sceneConcept || altPanel.label,
          visualPrompt: ensureFacelessComicPrompt(visualPrompt, sceneConcept || altPanel.label, moodPreset),
        };
      };

      const ai = getGenAIClient();
      if (!ai) {
        res.json(buildFallback());
        return;
      }

      const panelGuide = availablePanels
        .map(
          (p) =>
            `- "${p.key}" [Tema: ${THEME_GROUP_LABELS[p.themeGroup]}] (${p.label} — ${p.framingNote}): ${p.keywords.slice(0, 8).join(', ')}`,
        )
        .join('\n');

      const regenPrompt = `Kamu adalah sutradara seni "Dakwah Comic Studio". Pengguna menekan tombol "Regenerate Scene" (variasi ke-${nextSeed}) untuk mendapatkan sudut visual novel grafis modern berlatar kehidupan masa kini tanpa wajah yang segar dan berbeda dari adegan lain.

DETAIL ADEGAN:
- Topik Video: ${topicContext || title}
- Judul Adegan: ${title}
- Transkrip Indonesia: ${transcript || '(kosong)'}
- Konsep Saat Ini: ${sceneConcept || '(kosong)'}
- Prompt Visual Saat Ini: ${visualPrompt || '(kosong)'}
- Mood Visual: ${moodCfg.name} (${moodCfg.promptMoodDirective})
- Gerakan Kamera Sebelumnya: ${currentMotion ?? 'zoom-in'}

PILIHAN PANEL KOMIK MODERN BARU (WAJIB pilih salah satu kunci dari daftar ini agar berbeda dan tidak duplikat):
${panelGuide}

Keluarkan JSON dengan:
- "panelKey": kunci dari daftar di atas yang paling relevan untuk pesan adegan ini.
- "sceneGrade": salah satu dari ${gradeGuide}.
- "kenBurnsMotion": salah satu dari "zoom-in", "zoom-out", "pan-left", "pan-right", "tilt-up", "dramatic-push" (bedakan dari gerakan sebelumnya).
- "focalX": angka 0.38–0.62.
- "focalY": angka 0.36–0.58.
- "sceneConcept": ide metafora visual dakwah berlatar kehidupan modern saat ini dalam Bahasa Indonesia yang segar dan santun (tanpa wajah).
- "visualPrompt": prompt Bahasa Inggris mendetail berlatar kehidupan modern masa kini yang terkunci ke: "${COMIC_STYLE_LOCK}" dan pencahayaan "${moodCfg.promptMoodDirective}".`;

      try {
        const regenRes = await callGeminiWithRetry(
          () =>
            ai.models.generateContent({
              model: 'gemini-3.5-flash-lite',
              contents: regenPrompt,
              config: {
                responseMimeType: 'application/json',
                responseSchema: {
                  type: Type.OBJECT,
                  properties: {
                    panelKey: { type: Type.STRING },
                    sceneGrade: { type: Type.STRING },
                    kenBurnsMotion: { type: Type.STRING },
                    focalX: { type: Type.NUMBER },
                    focalY: { type: Type.NUMBER },
                    sceneConcept: { type: Type.STRING },
                    visualPrompt: { type: Type.STRING },
                  },
                  required: ['panelKey', 'sceneGrade', 'kenBurnsMotion', 'sceneConcept', 'visualPrompt'],
                },
              },
            }),
          2,
          15_000,
        );

        const parsed = JSON.parse((regenRes.text ?? '{}').trim()) as {
          panelKey?: string;
          sceneGrade?: string;
          kenBurnsMotion?: string;
          focalX?: number;
          focalY?: number;
          sceneConcept?: string;
          visualPrompt?: string;
        };

        const picked =
          getComicPanelByKey(parsed.panelKey) ??
          availablePanels[nextSeed % availablePanels.length] ??
          COMIC_PANEL_CATALOG[0];

        const safePanel =
          picked.imageSrc === currentPanelSrc
            ? availablePanels[nextSeed % availablePanels.length] ?? picked
            : picked;

        const nextMotion: KenBurnsMotion = VALID_KEN_BURNS_MOTIONS.has(String(parsed.kenBurnsMotion))
          ? (parsed.kenBurnsMotion as KenBurnsMotion)
          : pickNextKenBurnsMotion(currentMotion, nextSeed);

        const nextGrade: SceneVisualGrade = VALID_SCENE_VISUAL_GRADES.has(String(parsed.sceneGrade))
          ? (parsed.sceneGrade as SceneVisualGrade)
          : safePanel.defaultGrade;

        const focalX = Number.isFinite(Number(parsed.focalX))
          ? Math.max(0.35, Math.min(0.65, Number(parsed.focalX)))
          : 0.5;
        const focalY = Number.isFinite(Number(parsed.focalY))
          ? Math.max(0.35, Math.min(0.62, Number(parsed.focalY)))
          : 0.45;
        const nextConcept =
          typeof parsed.sceneConcept === 'string' && parsed.sceneConcept.trim()
            ? parsed.sceneConcept.trim().slice(0, 260)
            : sceneConcept || safePanel.label;

        res.json({
          sceneId,
          panelImageSrc: safePanel.imageSrc,
          panelLabel: safePanel.label,
          kenBurnsMotion: nextMotion,
          sceneGrade: nextGrade,
          focalX,
          focalY,
          variantSeed: nextSeed,
          sceneConcept: nextConcept,
          visualPrompt: ensureFacelessComicPrompt(parsed.visualPrompt, nextConcept, moodPreset),
        });
      } catch (aiErr) {
        console.warn(
          '[scenes/regenerate] Gemini busy, using deterministic graphic-novel panel variation:',
          aiErr instanceof Error ? aiErr.message : String(aiErr),
        );
        res.json(buildFallback());
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal meregenerasi panel adegan.';
      res.status(500).json({ error: msg });
    }
  });

  // 1e. Upload custom scene/gallery image (JPG/PNG/WEBP) with strict magic-byte validation & path confinement
  app.post(
    '/api/images/upload',
    express.raw({
      type: ['image/*', 'application/octet-stream'],
      limit: '15mb',
    }),
    (req, res) => {
      try {
        if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
          res.status(400).json({ error: 'File gambar kosong atau tidak valid.' });
          return;
        }

        const detected = detectImageMagicBytes(req.body);
        if (!detected) {
          res.status(400).json({
            error: 'Format gambar tidak didukung. Unggah file JPG, PNG, atau WEBP yang valid.',
          });
          return;
        }

        let decodedName = `gambar${detected.ext}`;
        const rawHeader = req.headers['x-image-filename'];
        if (typeof rawHeader === 'string' && rawHeader.trim().length > 0) {
          try {
            decodedName = decodeURIComponent(rawHeader).slice(0, 120);
          } catch {
            decodedName = rawHeader.slice(0, 120);
          }
        }
        const safeDisplayName = path.basename(decodedName.replace(/[\r\n\0]/g, '')) || `gambar${detected.ext}`;

        const id = crypto.randomUUID();
        const safeFileId = `${id}${detected.ext}`;
        const destPath = resolveConfinedPath(IMAGES_UPLOAD_DIR, safeFileId);
        if (!destPath) {
          res.status(400).json({ error: 'Lokasi penyimpanan gambar tidak valid.' });
          return;
        }

        fs.writeFileSync(destPath, req.body);

        res.json({
          id,
          imageSrc: `/uploads/images/${safeFileId}`,
          filename: safeDisplayName,
          mimeType: detected.mimeType,
          sizeBytes: req.body.length,
        });
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Gagal menyimpan gambar unggahan.';
        res.status(500).json({ error: msg });
      }
    },
  );

  // 1f. Match uploaded user images to narrative text of each scene using Gemini Vision
  app.post('/api/visual/match-uploaded-images', async (req, res) => {
    try {
      const validation = validateMatchUploadedImagesPayload(req.body);
      if (!validation.ok || !validation.sanitized) {
        res.status(400).json({
          error: validation.error ?? 'Data pencocokan gambar unggahan tidak valid.',
        });
        return;
      }

      const ai = getGenAIClient();
      if (!ai) {
        res.status(503).json({
          error:
            'Layanan pencocokan AI belum aktif karena GEMINI_API_KEY belum tersedia di server.',
        });
        return;
      }

      const { title, moodPreset, uploadedImages, scenes, subtitles } = validation.sanitized;

      // Verify each uploaded image exists safely inside public/ and prepare compact vision payloads
      const existingAssets: typeof uploadedImages = [];
      const visionParts: Array<
        { text: string } | { inlineData: { mimeType: string; data: string } }
      > = [];

      for (const img of uploadedImages) {
        const resolved = resolveConfinedPath(PUBLIC_DIR, img.imageSrc);
        if (!resolved || !fs.existsSync(resolved)) continue;
        const prepared = await prepareImageForVision(resolved);
        const index1Based = existingAssets.length + 1;
        existingAssets.push(img);
        visionParts.push({
          text: `Gambar #${index1Based} (nama file: "${img.filename}"):`,
        });
        visionParts.push({
          inlineData: prepared,
        });
      }

      if (existingAssets.length === 0) {
        res.status(404).json({
          error: 'Gambar yang diunggah tidak ditemukan di server. Silakan unggah ulang gambar Anda.',
        });
        return;
      }

      const moodCfg = VISUAL_MOOD_PRESETS[moodPreset];
      const gradeGuide = (Object.keys(SCENE_VISUAL_GRADES) as SceneVisualGrade[])
        .filter((g) => g !== 'auto')
        .map((g) => `"${g}" (${SCENE_VISUAL_GRADES[g].label})`)
        .join(', ');

      const sceneTextBlock = scenes
        .map((s, idx) => {
          const overlappingSubs = subtitles
            .filter((c) => {
              const mid = (c.startSec + c.endSec) / 2;
              return mid >= s.startSec - 0.1 && mid <= s.endSec + 0.1;
            })
            .map((c) => c.text)
            .join(' ')
            .trim();
          const spoken = s.transcript || overlappingSubs || s.sceneConcept || s.visualNote || s.title;
          return `Adegan #${idx + 1} [${s.startSec.toFixed(1)}s–${s.endSec.toFixed(1)}s] "${s.title}"\n   Narasi Teks: "${spoken}"`;
        })
        .join('\n');

      const matchPrompt = `Kamu adalah sutradara visual "Dakwah Comic Studio".
Pengguna telah mengunggah ${existingAssets.length} gambar di atas (Gambar #1 sampai Gambar #${existingAssets.length}) untuk video vertikal 9:16 berjudul "${title}" (Mood: ${moodCfg.name}).

TUGAS UTAMA:
1. Amati isi visual SETIAP gambar unggahan secara teliti (objek, suasana, warna, latar tempat, nuansa emosi, dan simbol dakwahnya).
2. Untuk SETIAP adegan (Adegan #1 sampai Adegan #${scenes.length}), pilih SATU nomor gambar ("imageIndex" dari 1 sampai ${existingAssets.length}) yang PALING COCOK secara makna, suasana, dan metafora dengan narasi teks adegan tersebut.
3. ATURAN DISTRIBUSI WAJIB:
   - Jika jumlah gambar >= jumlah adegan, usahakan setiap adegan memakai gambar yang BERBEDA tanpa pengulangan.
   - Jika jumlah gambar lebih sedikit dari jumlah adegan, distribusikan seluruh gambar secara merata dan JANGAN pakai gambar yang sama pada dua adegan berurutan.
   - Tentukan "kenBurnsMotion" ("zoom-in", "zoom-out", "pan-left", "pan-right", "tilt-up", "dramatic-push"), "sceneGrade" (${gradeGuide}), serta titik fokus "focalX" (0.38–0.62) & "focalY" (0.36–0.58) agar gerak kamera terasa sinematik dan menyatu dengan narasi.
   - Tulis "reason" singkat Bahasa Indonesia (maks 12 kata) mengapa gambar tersebut cocok dengan narasi adegan.
   - Tulis "imageCaptions" (ringkasan isi visual singkat 3–8 kata Bahasa Indonesia untuk setiap Gambar #1..#${existingAssets.length}).

DAFTAR ADEGAN & NARASI TEKS (${scenes.length} adegan):
${sceneTextBlock}`;

      visionParts.push({ text: matchPrompt });

      const matchConfig = {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            imageCaptions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  imageIndex: { type: Type.INTEGER },
                  caption: { type: Type.STRING },
                },
                required: ['imageIndex', 'caption'],
              },
            },
            assignments: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  sceneIndex: { type: Type.INTEGER },
                  imageIndex: { type: Type.INTEGER },
                  reason: { type: Type.STRING },
                  kenBurnsMotion: { type: Type.STRING },
                  sceneGrade: { type: Type.STRING },
                  focalX: { type: Type.NUMBER },
                  focalY: { type: Type.NUMBER },
                },
                required: [
                  'sceneIndex',
                  'imageIndex',
                  'reason',
                  'kenBurnsMotion',
                  'sceneGrade',
                ],
              },
            },
          },
          required: ['assignments'],
        },
      };

      const matchContents = { parts: visionParts };
      let aiRes;
      try {
        aiRes = await callGeminiWithRetry(
          () =>
            ai.models.generateContent({
              model: 'gemini-3.5-flash-lite',
              contents: matchContents,
              config: matchConfig,
            }),
          2,
          30_000,
        );
      } catch (primaryErr) {
        if (!isTransientGeminiError(primaryErr)) {
          throw primaryErr;
        }
        console.warn(
          '[match-uploaded-images] gemini-3.5-flash-lite temporarily busy, falling back to gemini-4-hydrogen.',
        );
        aiRes = await callGeminiWithRetry(
          () =>
            ai.models.generateContent({
              model: 'gemini-4-hydrogen',
              contents: matchContents,
              config: {
                ...matchConfig,
                thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
              },
            }),
          1,
          25_000,
        );
      }

      const rawText = (aiRes.text ?? '').trim();
      let parsed: {
        imageCaptions?: Array<{ imageIndex?: number; caption?: string }>;
        assignments?: RawUploadedImageAssignment[];
      } = {};
      try {
        parsed = JSON.parse(rawText);
      } catch {
        res.status(502).json({
          error: 'Hasil pencocokan gambar dari AI tidak valid. Silakan coba lagi.',
        });
        return;
      }

      const captionByIndex = new Map<number, string>();
      if (Array.isArray(parsed.imageCaptions)) {
        for (const item of parsed.imageCaptions) {
          const idx = Number(item.imageIndex);
          const cap = typeof item.caption === 'string' ? item.caption.trim().slice(0, 120) : '';
          if (Number.isInteger(idx) && idx >= 1 && idx <= existingAssets.length && cap) {
            captionByIndex.set(idx, cap);
          }
        }
      }

      const enrichedAssets = existingAssets.map((img, i) => ({
        ...img,
        caption: captionByIndex.get(i + 1) || img.caption,
      }));

      const matchedScenes = applyUploadedImageAssignments(
        scenes,
        enrichedAssets,
        Array.isArray(parsed.assignments) ? parsed.assignments : [],
        moodPreset,
      );

      res.json({
        scenes: matchedScenes,
        uploadedImages: enrichedAssets,
      });
    } catch (err) {
      const rawMsg =
        err instanceof Error ? err.message : 'Gagal mencocokkan gambar unggahan dengan narasi.';
      console.error('[match-uploaded-images] Error:', rawMsg);
      const status =
        typeof err === 'object' &&
        err !== null &&
        'status' in err &&
        typeof (err as { status?: unknown }).status === 'number'
          ? (err as { status: number }).status
          : 500;
      const friendlyStatus = status >= 400 && status < 600 ? status : 500;
      let friendlyMsg = 'Gagal mencocokkan gambar unggahan dengan narasi. Silakan coba lagi.';
      if (friendlyStatus === 429) {
        friendlyMsg =
          'Batas permintaan pencocokan AI sementara tercapai. Tunggu beberapa saat lalu coba lagi.';
      } else if (friendlyStatus === 503 || rawMsg.includes('UNAVAILABLE')) {
        friendlyMsg =
          'Layanan pencocokan AI sedang sibuk sementara. Silakan klik "AI Cocokkan ke Narasi" lagi.';
      } else if (friendlyStatus === 400 || friendlyStatus === 403) {
        friendlyMsg =
          'Akses layanan AI ditolak. Periksa konfigurasi API key di Settings > Secrets.';
      }
      res.status(friendlyStatus).json({ error: friendlyMsg });
    }
  });

  // 2. List all rendered MP4 files
  app.get('/api/renders', (_req, res) => {
    res.json({ renders: listRenderedVideos() });
  });

  // 3. Trigger real Remotion MP4 render job
  app.post('/api/render', (req, res) => {
    if (activeJobId) {
      const current = renderJobs.get(activeJobId);
      if (current && current.status !== 'completed' && current.status !== 'failed') {
        res.status(409).json({
          error: 'Masih ada proses render video yang sedang berjalan. Tunggu hingga selesai.',
          activeJobId,
        });
        return;
      }
    }

    const validation = validateRenderPayload(req.body);
    if (!validation.ok || !validation.sanitized) {
      res.status(400).json({ error: validation.error ?? 'Data proyek tidak valid.' });
      return;
    }

    const project = validation.sanitized;

    // Verify referenced local audio file exists inside public/
    const resolvedAudio = resolveConfinedPath(PUBLIC_DIR, project.audioSrc);
    if (!resolvedAudio || !fs.existsSync(resolvedAudio)) {
      res.status(400).json({ error: 'File audio proyek tidak ditemukan di server.' });
      return;
    }

    const jobId = crypto.randomUUID();
    const stamp = new Date().toISOString().replace(/[-:T.]/g, '').slice(0, 14);
    const outFilename = `${slugifyFilename(project.title)}-${stamp}.mp4`;
    const outPath = resolveConfinedPath(RENDERS_DIR, outFilename);
    const propsPath = resolveConfinedPath(JOBS_DIR, `${jobId}.json`);
    if (!outPath || !propsPath) {
      res.status(400).json({ error: 'Path output render tidak valid.' });
      return;
    }

    const job: RenderJob = {
      id: jobId,
      status: 'bundling',
      progress: 4,
      renderedFrames: 0,
      totalFrames: project.durationInFrames,
      phaseLabel: 'Menyiapkan komposisi Remotion...',
      filename: outFilename,
      createdAt: new Date().toISOString(),
    };
    renderJobs.set(jobId, job);
    activeJobId = jobId;

    fs.writeFileSync(
      propsPath,
      JSON.stringify({
        project,
        showSubtitles: project.showSubtitles,
        showSafeZone: false,
        mutedAudio: false,
      }),
      'utf8',
    );

    const remotionBin = path.resolve(ROOT_DIR, 'node_modules', '.bin', 'remotion');
    const args = [
      'render',
      'src/remotion/index.ts',
      'HatiHatiDuniaReel',
      outPath,
      `--props=${propsPath}`,
      '--codec=h264',
      '--crf=20',
      '--pixel-format=yuv420p',
      '--image-format=jpeg',
      '--jpeg-quality=88',
      '--concurrency=4',
      '--log=info',
    ];
    const browserExec = findBrowserExecutable();
    if (browserExec) {
      args.push(`--browser-executable=${browserExec}`);
    }

    const child = spawn(remotionBin, args, {
      cwd: ROOT_DIR,
      shell: false,
      stdio: ['ignore', 'pipe', 'pipe'],
    });

    const handleOutput = (chunk: Buffer) => {
      const text = chunk.toString('utf8');
      const renderedMatches = [...text.matchAll(/Rendered\s+(\d+)\/(\d+)/g)];
      if (renderedMatches.length > 0) {
        const last = renderedMatches[renderedMatches.length - 1];
        const done = Number(last[1]);
        const total = Math.max(1, Number(last[2]));
        job.status = 'rendering';
        job.renderedFrames = done;
        job.totalFrames = total;
        job.progress = Math.min(88, Math.max(8, Math.round(8 + (done / total) * 80)));
        job.phaseLabel = `Merender frame ${done} / ${total}...`;
      }
      const encodedMatches = [...text.matchAll(/Encoded\s+(\d+)\/(\d+)/g)];
      if (encodedMatches.length > 0) {
        const last = encodedMatches[encodedMatches.length - 1];
        const done = Number(last[1]);
        const total = Math.max(1, Number(last[2]));
        job.status = 'encoding';
        job.progress = Math.min(98, Math.max(88, Math.round(88 + (done / total) * 10)));
        job.phaseLabel = `Menggabungkan video H.264 & audio (${done}/${total})...`;
      }
    };

    child.stdout.on('data', handleOutput);
    child.stderr.on('data', handleOutput);

    child.on('error', (err) => {
      job.status = 'failed';
      job.error = err.message;
      job.phaseLabel = 'Render gagal dijalankan.';
      if (activeJobId === jobId) activeJobId = null;
      if (fs.existsSync(propsPath)) fs.unlinkSync(propsPath);
    });

    child.on('close', (code) => {
      if (activeJobId === jobId) activeJobId = null;
      if (fs.existsSync(propsPath)) fs.unlinkSync(propsPath);

      if (code === 0 && fs.existsSync(outPath)) {
        const stat = fs.statSync(outPath);
        job.status = 'completed';
        job.progress = 100;
        job.renderedFrames = job.totalFrames;
        job.phaseLabel = 'Video MP4 selesai dirender.';
        job.videoUrl = `/renders/${encodeURIComponent(outFilename)}`;
        job.sizeBytes = stat.size;
      } else {
        job.status = 'failed';
        job.error = 'Proses render Remotion berhenti sebelum selesai.';
        job.phaseLabel = 'Render gagal.';
      }
    });

    res.status(202).json({ jobId, job });
  });

  // 4. Poll render job progress
  app.get('/api/render/:jobId', (req, res) => {
    const jobId = req.params.jobId;
    if (!UUID_RE.test(jobId)) {
      res.status(400).json({ error: 'ID render tidak valid.' });
      return;
    }
    const job = renderJobs.get(jobId);
    if (!job) {
      res.status(404).json({ error: 'Tugas render tidak ditemukan.' });
      return;
    }
    res.json({ job });
  });

  // Vite dev middleware or static dist serving
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(DIST_DIR));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(DIST_DIR, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Remotion Studio server listening on http://0.0.0.0:${port}`);
  });
}

startServer();
