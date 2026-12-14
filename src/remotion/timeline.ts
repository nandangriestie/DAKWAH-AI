import { AUDIO_ENVELOPE_30FPS } from './audioEnvelope';

export const VIDEO_FPS = 30;
export const VIDEO_WIDTH = 1080;
export const VIDEO_HEIGHT = 1920;
export const VIDEO_DURATION_SECONDS = 60;
export const VIDEO_DURATION_IN_FRAMES = VIDEO_FPS * VIDEO_DURATION_SECONDS; // 1800 frames

export const VOICEOVER_AUDIO_SRC =
  '/assets/aistudio/Hati-Hati_Dengan_Dunia_-_Ustadz_Syafiq_Riza_Basalamah_0f53fbab.wav';

export const SPEAKER_NAME = 'Ustadz Syafiq Riza Basalamah';
export const VIDEO_TITLE = 'Hati-Hati Dengan Dunia';

export interface SceneSegment {
  id: string;
  index: number;
  title: string;
  subtitle: string;
  startSec: number;
  endSec: number;
  startFrame: number;
  endFrame: number;
  durationFrames: number;
  visualNote: string;
  accentHex: string;
}

export interface SubtitleCue {
  id: number;
  startSec: number;
  endSec: number;
  startFrame: number;
  endFrame: number;
  text: string;
  emphasisWord?: string;
  sceneId: string;
}

export function secToFrame(sec: number): number {
  return Math.round(sec * VIDEO_FPS);
}

export function formatTimecode(frame: number): string {
  const clamped = Math.max(0, Math.min(VIDEO_DURATION_IN_FRAMES, Math.floor(frame)));
  const totalSeconds = Math.floor(clamped / VIDEO_FPS);
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatSrtTimestamp(sec: number): string {
  const clamped = Math.max(0, sec);
  const hours = Math.floor(clamped / 3600);
  const mins = Math.floor((clamped % 3600) / 60);
  const secs = Math.floor(clamped % 60);
  const millis = Math.round((clamped - Math.floor(clamped)) * 1000);
  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')},${String(millis).padStart(3, '0')}`;
}

interface RawScene {
  id: string;
  title: string;
  subtitle: string;
  startSec: number;
  endSec: number;
  visualNote: string;
  accentHex: string;
}

const RAW_SCENES: RawScene[] = [
  {
    id: 'mirage-warning',
    title: 'Peringatan Gemerlap Kota Modern',
    subtitle: 'Hati-hati dengan dunia ini, jangan sampai tertipu',
    startSec: 0.0,
    endSec: 6.8,
    visualNote:
      'Pemuda berjaket hoodie dilihat dari belakang di balkon gedung tinggi menatap gemerlap lampu kota metropolitan dan jalan raya yang memikat namun fana.',
    accentHex: '#D4A853',
  },
  {
    id: 'work-not-ambition',
    title: 'Bekerja Modern, Ambisi Tetap Akhirat',
    subtitle: 'Silakan bekerja & cari harta, tapi ambisi bukan dunia',
    startSec: 6.8,
    endSec: 14.7,
    visualNote:
      'Pekerja kantoran masa kini dilihat dari belakang di meja laptop dan smartphone, menghadap jendela kaca gedung tinggi menuju cahaya fajar dan masjid kota.',
    accentHex: '#E0B866',
  },
  {
    id: 'brief-stay',
    title: 'Waktu Singkat di Dunia Modern',
    subtitle: 'Karena kita enggak lama tinggal di dunia, Jemaah',
    startSec: 14.7,
    endSec: 18.1,
    visualNote:
      'Close-up dua tangan memakai jam tangan modern dan memegang layar smartphone bertimer yang terus berdetak di tengah kilau lampu kota senja.',
    accentHex: '#C98A4B',
  },
  {
    id: 'hoarding-vault',
    title: 'Menimbun Harta di Brankas Baja',
    subtitle: 'Mengumpulkan harta tiap hari di dalam brankas',
    startSec: 18.1,
    endSec: 29.0,
    visualNote:
      'Siluet tanpa wajah dilihat dari belakang di jalan kota hujan berdiri di depan pintu brankas baja raksasa di antara menara finansial modern.',
    accentHex: '#D4A853',
  },
  {
    id: 'left-forever',
    title: 'Ditinggal Pergi Selama-Lamanya',
    subtitle: 'Setelah dikumpulkan, ditinggal pergi — ke mana akalmu?',
    startSec: 29.0,
    endSec: 34.0,
    visualNote:
      'Sosok berjaket kasual dilihat dari belakang berjalan bertangan kosong di jembatan penyeberangan kota hujan, meninggalkan gedung bank dan arus mobil di belakang.',
    accentHex: '#C8795B',
  },
  {
    id: 'exhaustion-school',
    title: 'Lelah Kerja & Kuliah Bertahun-Tahun',
    subtitle: 'Capek menumpuk harta dan sekolah tahunan demi dunia',
    startSec: 34.0,
    endSec: 43.6,
    visualNote:
      'Close-up dua tangan mengetik di laptop modern larut malam dikelilingi buku kuliah, catatan stabilo, dan kopi di meja belajar apartemen saat kota diguyur hujan.',
    accentHex: '#D9A75A',
  },
  {
    id: 'empty-handed',
    title: 'Semua Ditinggalkan di Muka Bumi',
    subtitle: 'Kenapa enggak bawa? Selama-lamanya ditinggal di muka bumi',
    startSec: 43.6,
    endSec: 49.3,
    visualNote:
      'Siluet seseorang dari belakang berdiri termenung di depan jendela apartemen modern yang dibasahi hujan malam, merenungi harta dunia yang tak bisa dibawa pergi.',
    accentHex: '#A8B8C8',
  },
  {
    id: 'closing-reflection',
    title: 'Muhasabah Fajar di Atas Kota',
    subtitle: 'Hanya bekerja, terus bekerja, lalu pergi meninggalkan dunia',
    startSec: 49.3,
    endSec: 60.0,
    visualNote:
      'Sosok berjaket modern dilihat dari belakang berdiri tenang di rooftop masjid minimalis menghadap matahari fajar keemasan di atas cakrawala kota masa kini.',
    accentHex: '#D4A853',
  },
];

export const SCENES: SceneSegment[] = RAW_SCENES.map((scene, idx) => {
  const startFrame = secToFrame(scene.startSec);
  const endFrame = secToFrame(scene.endSec);
  return {
    ...scene,
    index: idx + 1,
    startFrame,
    endFrame,
    durationFrames: endFrame - startFrame,
  };
});

interface RawCue {
  startSec: number;
  endSec: number;
  text: string;
  emphasisWord?: string;
  sceneId: string;
}

const RAW_SUBTITLES: RawCue[] = [
  {
    startSec: 1.0,
    endSec: 2.7,
    text: 'Hati-hati dengan dunia ini.',
    emphasisWord: 'dunia ini.',
    sceneId: 'mirage-warning',
  },
  {
    startSec: 4.4,
    endSec: 6.4,
    text: 'Jangan sampai kita tertipu.',
    emphasisWord: 'tertipu.',
    sceneId: 'mirage-warning',
  },
  {
    startSec: 7.1,
    endSec: 8.6,
    text: 'Silakan bekerja,',
    emphasisWord: 'bekerja,',
    sceneId: 'work-not-ambition',
  },
  {
    startSec: 9.3,
    endSec: 11.1,
    text: 'silakan cari harta,',
    emphasisWord: 'cari harta,',
    sceneId: 'work-not-ambition',
  },
  {
    startSec: 11.4,
    endSec: 14.3,
    text: 'tapi ambisi kita bukan dunia.',
    emphasisWord: 'bukan dunia.',
    sceneId: 'work-not-ambition',
  },
  {
    startSec: 15.1,
    endSec: 17.5,
    text: 'Karena kita enggak lama tinggal di dunia, Jemaah.',
    emphasisWord: 'enggak lama',
    sceneId: 'brief-stay',
  },
  {
    startSec: 18.7,
    endSec: 20.4,
    text: 'Sungguh sangat bodoh',
    emphasisWord: 'sangat bodoh',
    sceneId: 'hoarding-vault',
  },
  {
    startSec: 20.8,
    endSec: 21.7,
    text: 'manusia',
    emphasisWord: 'manusia',
    sceneId: 'hoarding-vault',
  },
  {
    startSec: 22.2,
    endSec: 24.1,
    text: 'yang menimbun hartanya',
    emphasisWord: 'menimbun hartanya',
    sceneId: 'hoarding-vault',
  },
  {
    startSec: 24.3,
    endSec: 25.2,
    text: 'di sebuah tempat.',
    emphasisWord: 'sebuah tempat.',
    sceneId: 'hoarding-vault',
  },
  {
    startSec: 25.6,
    endSec: 26.9,
    text: 'Dia taruh di brankas,',
    emphasisWord: 'di brankas,',
    sceneId: 'hoarding-vault',
  },
  {
    startSec: 27.1,
    endSec: 28.9,
    text: 'tiap hari dia kumpulkan di sana,',
    emphasisWord: 'tiap hari',
    sceneId: 'hoarding-vault',
  },
  {
    startSec: 29.1,
    endSec: 31.9,
    text: 'kemudian setelah itu dia tinggal selama-lamanya.',
    emphasisWord: 'selama-lamanya.',
    sceneId: 'left-forever',
  },
  {
    startSec: 32.5,
    endSec: 33.8,
    text: 'Ke mana akalmu?',
    emphasisWord: 'akalmu?',
    sceneId: 'left-forever',
  },
  {
    startSec: 34.2,
    endSec: 36.4,
    text: 'Bukankah engkau capek menumpuk harta itu?',
    emphasisWord: 'capek menumpuk',
    sceneId: 'exhaustion-school',
  },
  {
    startSec: 37.5,
    endSec: 39.6,
    text: 'Bukankah engkau sekolah tahunan',
    emphasisWord: 'sekolah tahunan',
    sceneId: 'exhaustion-school',
  },
  {
    startSec: 40.6,
    endSec: 42.0,
    text: 'untuk mendapatkan harta itu?',
    emphasisWord: 'harta itu?',
    sceneId: 'exhaustion-school',
  },
  {
    startSec: 42.3,
    endSec: 43.4,
    text: 'Dan engkau sudah dapat,',
    emphasisWord: 'sudah dapat,',
    sceneId: 'exhaustion-school',
  },
  {
    startSec: 43.8,
    endSec: 44.9,
    text: 'kenapa engkau enggak bawa?',
    emphasisWord: 'enggak bawa?',
    sceneId: 'empty-handed',
  },
  {
    startSec: 45.4,
    endSec: 46.6,
    text: 'Kenapa kau tinggalkan?',
    emphasisWord: 'tinggalkan?',
    sceneId: 'empty-handed',
  },
  {
    startSec: 46.6,
    endSec: 48.2,
    text: 'Selama-lamanya kau tinggalkan di muka bumi.',
    emphasisWord: 'di muka bumi.',
    sceneId: 'empty-handed',
  },
  {
    startSec: 50.4,
    endSec: 52.2,
    text: 'Dan kebanyakan kita seperti itu.',
    emphasisWord: 'kebanyakan kita',
    sceneId: 'closing-reflection',
  },
  {
    startSec: 53.9,
    endSec: 55.3,
    text: 'Hanya bekerja',
    emphasisWord: 'bekerja',
    sceneId: 'closing-reflection',
  },
  {
    startSec: 55.7,
    endSec: 57.0,
    text: 'dan terus bekerja,',
    emphasisWord: 'terus bekerja,',
    sceneId: 'closing-reflection',
  },
  {
    startSec: 57.3,
    endSec: 58.8,
    text: 'kemudian pergi meninggalkan dunia.',
    emphasisWord: 'meninggalkan dunia.',
    sceneId: 'closing-reflection',
  },
];

export const SUBTITLES: SubtitleCue[] = RAW_SUBTITLES.map((cue, idx) => ({
  ...cue,
  id: idx + 1,
  startFrame: secToFrame(cue.startSec),
  endFrame: secToFrame(cue.endSec),
}));

export function getActiveScene(frame: number): SceneSegment {
  const clamped = Math.max(0, Math.min(VIDEO_DURATION_IN_FRAMES - 1, Math.floor(frame)));
  const found = SCENES.find((s) => clamped >= s.startFrame && clamped < s.endFrame);
  return found ?? SCENES[SCENES.length - 1];
}

export function getActiveSubtitle(frame: number): SubtitleCue | null {
  const clamped = Math.max(0, Math.min(VIDEO_DURATION_IN_FRAMES - 1, Math.floor(frame)));
  return SUBTITLES.find((c) => clamped >= c.startFrame && clamped <= c.endFrame) ?? null;
}

/**
 * Deterministic voiceover energy at a given 30fps frame, smoothed across a 3-frame window.
 * Returns a normalized float in [0, 1].
 */
export function getAudioEnergyAtFrame(frame: number): number {
  const idx = Math.max(0, Math.min(AUDIO_ENVELOPE_30FPS.length - 1, Math.floor(frame)));
  const prev = AUDIO_ENVELOPE_30FPS[Math.max(0, idx - 1)] ?? 0;
  const curr = AUDIO_ENVELOPE_30FPS[idx] ?? 0;
  const next = AUDIO_ENVELOPE_30FPS[Math.min(AUDIO_ENVELOPE_30FPS.length - 1, idx + 1)] ?? 0;
  const smoothed = (prev * 0.25 + curr * 0.5 + next * 0.25) / 100;
  return Math.max(0, Math.min(1, smoothed));
}

export function generateSrtContent(): string {
  return SUBTITLES.map(
    (cue) =>
      `${cue.id}\n${formatSrtTimestamp(cue.startSec)} --> ${formatSrtTimestamp(cue.endSec)}\n${cue.text}\n`,
  ).join('\n');
}
