import { AUDIO_ENVELOPE_30FPS } from './audioEnvelope';
import {
  COMIC_PANEL_CATALOG,
  ComicThemeGroup,
  KenBurnsMotion,
  SAFE_COMIC_PANEL_RE,
  SCENE_VISUAL_GRADES,
  SceneVisualGrade,
  THEME_GROUP_LABELS,
  VALID_KEN_BURNS_MOTIONS,
  VALID_MOOD_PRESETS,
  VALID_SCENE_VISUAL_GRADES,
  VisualMoodPreset,
  buildLockedVisualPrompt,
  detectLectureTheme,
  ensureFacelessComicPrompt,
  getComicPanelByKey,
  getComicPanelBySrc,
  hashTextSeed,
  matchComicPanelForConcept,
  pickNextKenBurnsMotion,
  pickSceneVisualGrade,
} from './comicPanels';
import {
  SCENES,
  SPEAKER_NAME,
  SUBTITLES,
  VIDEO_DURATION_IN_FRAMES,
  VIDEO_DURATION_SECONDS,
  VIDEO_FPS,
  VIDEO_TITLE,
  VOICEOVER_AUDIO_SRC,
  formatSrtTimestamp,
} from './timeline';

export type {
  ComicThemeGroup,
  KenBurnsMotion,
  SceneVisualGrade,
  VisualMoodPreset,
} from './comicPanels';
export {
  COMIC_PANEL_CATALOG,
  COMIC_STYLE_LOCK,
  KEN_BURNS_LABELS,
  SAFE_COMIC_PANEL_RE,
  SCENE_VISUAL_GRADES,
  THEME_GROUP_LABELS,
  VALID_KEN_BURNS_MOTIONS,
  VALID_MOOD_PRESETS,
  VALID_SCENE_VISUAL_GRADES,
  VISUAL_MOOD_PRESETS,
  buildLockedVisualPrompt,
  detectLectureTheme,
  ensureFacelessComicPrompt,
  getComicPanelByKey,
  getComicPanelBySrc,
  hashTextSeed,
  matchComicPanelForConcept,
  pickNextKenBurnsMotion,
  pickSceneVisualGrade,
} from './comicPanels';

export type AspectPreset = 'reels' | 'square' | 'landscape';

export type SceneVisualType =
  | 'mirage-warning'
  | 'work-not-ambition'
  | 'brief-stay'
  | 'hoarding-vault'
  | 'left-forever'
  | 'exhaustion-school'
  | 'empty-handed'
  | 'closing-reflection'
  | 'adaptive-story'
  | 'dawn-journey'
  | 'knowledge-light'
  | 'heart-reflection';

export type SceneBackdropMood =
  | 'midnight-gold'
  | 'dawn-hope'
  | 'emerald-calm'
  | 'crimson-urgency'
  | 'ocean-clarity';

export type SceneCharacterPose =
  | 'standing-lookup'
  | 'walking'
  | 'carrying'
  | 'pushing'
  | 'graduating'
  | 'empty-handed'
  | 'praying'
  | 'presenting';

export type ScenePropMotif =
  | 'auto'
  | 'sun-horizon'
  | 'hourglass'
  | 'pathway'
  | 'heart-light'
  | 'growth-tree'
  | 'books-knowledge'
  | 'shield-compass'
  | 'vault-wealth'
  | 'mountain-peak'
  | 'clock-routine';

export interface AspectConfig {
  id: AspectPreset;
  label: string;
  platformNote: string;
  width: number;
  height: number;
  ratioLabel: string;
}

export const ASPECT_PRESETS: Record<AspectPreset, AspectConfig> = {
  reels: {
    id: 'reels',
    label: 'Reels & TikTok',
    platformNote: 'Vertikal penuh untuk Facebook Reels, TikTok, dan Shorts',
    width: 1080,
    height: 1920,
    ratioLabel: '9:16',
  },
  square: {
    id: 'square',
    label: 'Feed Persegi',
    platformNote: 'Format kotak seimbang untuk Feed Instagram dan Facebook',
    width: 1080,
    height: 1080,
    ratioLabel: '1:1',
  },
  landscape: {
    id: 'landscape',
    label: 'Layar Lebar',
    platformNote: 'Format horizontal sinematik untuk YouTube dan presentasi',
    width: 1920,
    height: 1080,
    ratioLabel: '16:9',
  },
};

export interface ThemePalette {
  id: string;
  name: string;
  accentHex: string;
}

export const THEME_PALETTES: ThemePalette[] = [
  { id: 'gold', name: 'Emas Antik', accentHex: '#D4A853' },
  { id: 'bronze', name: 'Perunggu Senja', accentHex: '#C98A4B' },
  { id: 'emerald', name: 'Zamrud Malam', accentHex: '#4CA98A' },
  { id: 'silver', name: 'Perak Tenang', accentHex: '#9EB4CC' },
];

export interface VisualTemplateOption {
  type: SceneVisualType;
  label: string;
  summary: string;
}

export const VISUAL_TEMPLATE_OPTIONS: VisualTemplateOption[] = [
  {
    type: 'mirage-warning',
    label: 'Fatamorgana Dunia',
    summary: 'Bola emas berkilau yang retak di atas siluet musafir tanpa wajah',
  },
  {
    type: 'work-not-ambition',
    label: 'Bekerja & Timbangan Akhirat',
    summary: 'Sosok berjalan membawa tas kerja lalu menengadah ke cahaya bulan sabit',
  },
  {
    type: 'brief-stay',
    label: 'Jam Pasir & Senja',
    summary: 'Jam pasir emas mengalir cepat bersama matahari terbenam',
  },
  {
    type: 'hoarding-vault',
    label: 'Menimbun di Brankas',
    summary: 'Sosok memanggul emas ke brankas baja saat siang-malam berputar',
  },
  {
    type: 'left-forever',
    label: 'Ditinggal Pergi',
    summary: 'Brankas terkunci di belakang sementara siluet menjauh ke gerbang kabut',
  },
  {
    type: 'exhaustion-school',
    label: 'Lelah & Tangga Buku',
    summary: 'Sosok mendorong beban emas lalu bertoga menapaki tangga buku',
  },
  {
    type: 'empty-handed',
    label: 'Meninggalkan Muka Bumi',
    summary: 'Sosok berjubah putih naik dengan tangan kosong di atas lengkung bumi',
  },
  {
    type: 'closing-reflection',
    label: 'Roda Rutinitas & Fajar',
    summary: 'Roda gigi berhenti perlahan dan menyisakan pesan muhasabah penutup',
  },
  {
    type: 'adaptive-story',
    label: 'Visual Adaptif Naskah',
    summary: 'Animasi simbolik & sosok tanpa wajah yang mengikuti tema naskah dan suasana audio',
  },
  {
    type: 'dawn-journey',
    label: 'Langkah & Harapan Fajar',
    summary: 'Sosok tanpa wajah melangkah menyusuri jalan cahaya menuju ufuk fajar',
  },
  {
    type: 'knowledge-light',
    label: 'Cahaya Ilmu & Fokus',
    summary: 'Sosok tanpa wajah memaparkan gagasan di bawah sinar buku dan kompas geometris',
  },
  {
    type: 'heart-reflection',
    label: 'Ketenangan & Lentera Hati',
    summary: 'Sosok tanpa wajah bermuhasabah di bawah cahaya lentera hangat dan partikel tenang',
  },
];

export const VALID_VISUAL_TYPES: ReadonlySet<string> = new Set(
  VISUAL_TEMPLATE_OPTIONS.map((v) => v.type),
);

export const VALID_SCENE_MOODS: ReadonlySet<string> = new Set<SceneBackdropMood>([
  'midnight-gold',
  'dawn-hope',
  'emerald-calm',
  'crimson-urgency',
  'ocean-clarity',
]);

export const VALID_CHARACTER_POSES: ReadonlySet<string> = new Set<SceneCharacterPose>([
  'standing-lookup',
  'walking',
  'carrying',
  'pushing',
  'graduating',
  'empty-handed',
  'praying',
  'presenting',
]);

export const VALID_PROP_MOTIFS: ReadonlySet<string> = new Set<ScenePropMotif>([
  'auto',
  'sun-horizon',
  'hourglass',
  'pathway',
  'heart-light',
  'growth-tree',
  'books-knowledge',
  'shield-compass',
  'vault-wealth',
  'mountain-peak',
  'clock-routine',
]);

export interface EditableScene {
  id: string;
  title: string;
  visualType: SceneVisualType;
  startSec: number;
  endSec: number;
  visualNote: string;
  transcript?: string;
  sceneConcept?: string;
  visualPrompt?: string;
  panelImageSrc?: string;
  kenBurnsMotion?: KenBurnsMotion;
  sceneGrade?: SceneVisualGrade;
  flipX?: boolean;
  focalX?: number;
  focalY?: number;
  variantSeed?: number;
  headline?: string;
  sublabel?: string;
  mood?: SceneBackdropMood;
  characterPose?: SceneCharacterPose;
  propMotif?: ScenePropMotif;
}

export interface EditableSubtitle {
  id: number;
  startSec: number;
  endSec: number;
  text: string;
  emphasisWord?: string;
}

export interface SpeechSegment {
  startSec: number;
  endSec: number;
}

export interface UploadedImageAsset {
  id: string;
  imageSrc: string;
  filename: string;
  caption?: string;
}

export interface VideoProject {
  title: string;
  speaker: string;
  audioSrc: string;
  audioFilename: string;
  durationSec: number;
  durationInFrames: number;
  fps: number;
  aspect: AspectPreset;
  moodPreset: VisualMoodPreset;
  accentHex: string;
  showSubtitles: boolean;
  showSafeZone: boolean;
  wearPeci: boolean;
  audioEnvelope: number[];
  speechSegments?: SpeechSegment[];
  uploadedImages?: UploadedImageAsset[];
  needsScriptSync?: boolean;
  needsVisualSync?: boolean;
  scenes: EditableScene[];
  subtitles: EditableSubtitle[];
}

interface DefaultSceneMeta {
  mood: SceneBackdropMood;
  panelKey: string;
  motion: KenBurnsMotion;
  sceneConcept: string;
  englishSubject: string;
}

const DEFAULT_SCENE_ART_MAP: Record<string, DefaultSceneMeta> = {
  'mirage-warning': {
    mood: 'midnight-gold',
    panelKey: 'modern-city-mirage',
    motion: 'dramatic-push',
    sceneConcept:
      'Pemuda berjaket hoodie dilihat dari belakang di balkon gedung tinggi menatap gemerlap lampu kota metropolitan dan jalan raya yang memikat namun fana.',
    englishSubject:
      'A contemporary young adult wearing a dark hoodie and backpack seen strictly from behind on a high-rise balcony overlooking glittering modern skyscrapers and glowing highways at dusk',
  },
  'work-not-ambition': {
    mood: 'ocean-clarity',
    panelKey: 'modern-office-hustle',
    motion: 'zoom-in',
    sceneConcept:
      'Pekerja kantoran masa kini dilihat dari belakang di meja laptop, smartphone, dan kopi, menghadap jendela kaca gedung tinggi menuju cahaya fajar dan masjid kota.',
    englishSubject:
      'Over-the-shoulder back-view silhouette of a contemporary office worker at a sleek glass-tower desk with laptop, smartphone, and coffee cup looking out toward warm dawn light and a minimalist city mosque',
  },
  'brief-stay': {
    mood: 'dawn-hope',
    panelKey: 'modern-watch-hands',
    motion: 'zoom-in',
    sceneConcept:
      'Close-up dua tangan memakai jam tangan modern dan memegang layar smartphone bertimer yang terus berdetak di tengah kilau lampu kota senja.',
    englishSubject:
      'Dramatic close-up of two hands only wearing a sleek wristwatch and holding a glowing smartphone displaying a minimalist ticking timer ring with golden particles against city twilight bokeh',
  },
  'hoarding-vault': {
    mood: 'crimson-urgency',
    panelKey: 'noir-vault',
    motion: 'tilt-up',
    sceneConcept:
      'Siluet seseorang dari belakang di jalan kota hujan menghadapi pintu brankas baja raksasa di tengah menara finansial modern.',
    englishSubject:
      'A lone dark silhouette seen strictly from behind on a rain-slicked modern city street standing before a colossal locked steel bank vault surrounded by towering glass financial buildings',
  },
  'left-forever': {
    mood: 'crimson-urgency',
    panelKey: 'modern-departure-station',
    motion: 'zoom-out',
    sceneConcept:
      'Sosok berjaket kasual dilihat dari belakang berjalan bertangan kosong di jembatan penyeberangan kota hujan, meninggalkan gedung bank dan lalu lintas di belakang.',
    englishSubject:
      'A solitary person in a contemporary casual trench jacket seen strictly from behind walking empty-handed along a rain-slicked modern urban pedestrian skybridge leaving glowing glass bank towers and cars behind',
  },
  'exhaustion-school': {
    mood: 'dawn-hope',
    panelKey: 'modern-campus-study',
    motion: 'pan-right',
    sceneConcept:
      'Close-up dua tangan mengetik di laptop modern larut malam dikelilingi buku kuliah, catatan stabilo, dan kopi di meja belajar apartemen saat kota diguyur hujan.',
    englishSubject:
      'Close-up of two hands only typing on a sleek modern laptop late at night surrounded by contemporary university textbooks, spiral notebooks, highlighter pens, coffee mug, and architectural desk lamp beside a rainy city apartment window',
  },
  'empty-handed': {
    mood: 'emerald-calm',
    panelKey: 'noir-rain-window',
    motion: 'pan-left',
    sceneConcept:
      'Siluet seseorang dari belakang berdiri termenung di depan jendela apartemen modern yang dibasahi hujan malam, merenungi harta dunia yang tak bisa dibawa pergi.',
    englishSubject:
      'A quiet back-view silhouette standing peacefully beside a rain-streaked modern apartment window at night with glowing city lights outside and a warm desk lamp inside',
  },
  'closing-reflection': {
    mood: 'midnight-gold',
    panelKey: 'modern-rooftop-dawn',
    motion: 'dramatic-push',
    sceneConcept:
      'Sosok berjaket modern dilihat dari belakang berdiri tenang di rooftop masjid minimalis menghadap matahari fajar keemasan di atas cakrawala kota masa kini.',
    englishSubject:
      'A solitary person in a neat modern casual jacket seen strictly from behind standing serenely on a minimalist contemporary urban mosque rooftop courtyard facing a golden sunrise above the modern city skyline',
  },
};

export function createDefaultProject(): VideoProject {
  const defaultMood: VisualMoodPreset = 'warm-dawn-hope';
  return {
    title: VIDEO_TITLE,
    speaker: SPEAKER_NAME,
    audioSrc: VOICEOVER_AUDIO_SRC,
    audioFilename: 'Hati-Hati_Dengan_Dunia_-_Ustadz_Syafiq_Riza_Basalamah.wav',
    durationSec: VIDEO_DURATION_SECONDS,
    durationInFrames: VIDEO_DURATION_IN_FRAMES,
    fps: VIDEO_FPS,
    aspect: 'reels',
    moodPreset: defaultMood,
    accentHex: '#D4A853',
    showSubtitles: true,
    showSafeZone: false,
    wearPeci: true,
    audioEnvelope: [...AUDIO_ENVELOPE_30FPS],
    speechSegments: [],
    uploadedImages: [],
    needsScriptSync: false,
    needsVisualSync: false,
    scenes: SCENES.map((s) => {
      const meta = DEFAULT_SCENE_ART_MAP[s.id];
      const panel = getComicPanelByKey(meta?.panelKey) ?? COMIC_PANEL_CATALOG[0];
      const sceneCues = SUBTITLES.filter(
        (c) => c.startSec >= s.startSec - 0.15 && c.startSec < s.endSec - 0.05,
      );
      const transcript =
        sceneCues.map((c) => c.text).join(' ').trim() || s.title;
      const sceneConcept = meta?.sceneConcept ?? s.visualNote;
      const visualPrompt = buildLockedVisualPrompt(
        meta?.englishSubject ?? s.visualNote,
        defaultMood,
      );
      return {
        id: s.id,
        title: s.title,
        visualType: s.id as SceneVisualType,
        startSec: s.startSec,
        endSec: s.endSec,
        visualNote: sceneConcept,
        transcript,
        sceneConcept,
        visualPrompt,
        panelImageSrc: panel.imageSrc,
        kenBurnsMotion: meta?.motion ?? panel.defaultMotion,
        focalX: 0.5,
        focalY: 0.45,
        variantSeed: 0,
        mood: meta?.mood ?? 'midnight-gold',
      };
    }),
    subtitles: SUBTITLES.map((c) => ({
      id: c.id,
      startSec: c.startSec,
      endSec: c.endSec,
      text: c.text,
      emphasisWord: c.emphasisWord,
    })),
  };
}

/**
 * Synchronizes an edited storyboard scene transcript directly into the timed subtitle cues
 * that fall within that scene's time window, preserving exact audio timestamps.
 */
export function syncSceneTranscriptToSubtitles(
  scenes: EditableScene[],
  subtitles: EditableSubtitle[],
  sceneIndex: number,
  nextTranscript: string,
): EditableSubtitle[] {
  const scene = scenes[sceneIndex];
  if (!scene) return subtitles;

  const cleaned = nextTranscript.trim().replace(/\s+/g, ' ');
  const matchingIndices: number[] = [];
  subtitles.forEach((cue, idx) => {
    const mid = (cue.startSec + cue.endSec) / 2;
    if (mid >= scene.startSec - 0.05 && mid < scene.endSec + 0.05) {
      matchingIndices.push(idx);
    }
  });

  if (!cleaned) {
    return subtitles;
  }

  // If no existing subtitle cues overlap this scene, insert one cleanly timed cue for it
  if (matchingIndices.length === 0) {
    const startSec = Number(Math.max(0, scene.startSec + 0.1).toFixed(1));
    const endSec = Number(Math.max(startSec + 0.5, scene.endSec - 0.1).toFixed(1));
    const maxId = subtitles.reduce((acc, c) => Math.max(acc, c.id), 0);
    return [
      ...subtitles,
      {
        id: maxId + 1,
        startSec,
        endSec,
        text: cleaned.slice(0, 180),
      },
    ].sort((a, b) => a.startSec - b.startSec);
  }

  // Split edited transcript cleanly across the existing audio-timed cue slots
  const words = cleaned.split(/\s+/).filter(Boolean);
  const slotCount = matchingIndices.length;
  const slotDurations = matchingIndices.map((idx) =>
    Math.max(0.3, subtitles[idx].endSec - subtitles[idx].startSec),
  );
  const totalDur = slotDurations.reduce((a, b) => a + b, 0);

  const nextSubs = subtitles.map((c) => ({ ...c }));
  let cursor = 0;

  for (let s = 0; s < slotCount; s++) {
    const targetIdx = matchingIndices[s];
    const remainingSlots = slotCount - s;
    const remainingWords = words.length - cursor;

    let takeCount: number;
    if (s === slotCount - 1) {
      takeCount = remainingWords;
    } else if (remainingWords <= remainingSlots) {
      takeCount = Math.max(0, Math.min(1, remainingWords));
    } else {
      const proportional = Math.round((slotDurations[s] / totalDur) * words.length);
      takeCount = Math.max(1, Math.min(remainingWords - (remainingSlots - 1), proportional));
    }

    const chunkText = words.slice(cursor, cursor + takeCount).join(' ').trim();
    cursor += takeCount;

    if (chunkText) {
      const existingEmph = nextSubs[targetIdx].emphasisWord;
      nextSubs[targetIdx] = {
        ...nextSubs[targetIdx],
        text: chunkText.slice(0, 180),
        emphasisWord:
          existingEmph && chunkText.toLowerCase().includes(existingEmph.toLowerCase())
            ? existingEmph
            : undefined,
      };
    }
  }

  return nextSubs;
}

/**
 * Rebuilds each scene's transcript summary from the timed subtitle cues inside its window
 * so Storyboard Adegan and Detail Subtitle always show identical Indonesian text.
 */
export function syncSubtitlesToSceneTranscripts(
  scenes: EditableScene[],
  subtitles: EditableSubtitle[],
): EditableScene[] {
  return scenes.map((scene) => {
    const matching = subtitles
      .filter((cue) => {
        const mid = (cue.startSec + cue.endSec) / 2;
        return mid >= scene.startSec - 0.05 && mid < scene.endSec + 0.05;
      })
      .sort((a, b) => a.startSec - b.startSec);
    if (matching.length === 0) return scene;
    return {
      ...scene,
      transcript: matching.map((c) => c.text).join(' ').trim(),
    };
  });
}

export function computeSceneFrameBounds(
  scenes: EditableScene[],
  durationInFrames: number,
  fps: number = VIDEO_FPS,
): Array<EditableScene & { startFrame: number; endFrame: number; durationFrames: number }> {
  if (scenes.length === 0) {
    return [
      {
        id: 'default-scene',
        title: 'Adegan Utama',
        visualType: 'mirage-warning',
        startSec: 0,
        endSec: durationInFrames / fps,
        visualNote: 'Adegan pembuka default.',
        startFrame: 0,
        endFrame: durationInFrames,
        durationFrames: durationInFrames,
      },
    ];
  }

  const sorted = [...scenes].sort((a, b) => a.startSec - b.startSec);
  return sorted.map((scene, idx) => {
    const startFrame =
      idx === 0
        ? 0
        : Math.max(0, Math.min(durationInFrames - 1, Math.round(scene.startSec * fps)));
    const nextStart =
      idx === sorted.length - 1
        ? durationInFrames
        : Math.max(
            startFrame + 1,
            Math.min(durationInFrames, Math.round(sorted[idx + 1].startSec * fps)),
          );
    const endFrame = Math.max(startFrame + 1, nextStart);
    return {
      ...scene,
      startFrame,
      endFrame,
      durationFrames: endFrame - startFrame,
    };
  });
}

export function buildAutoTimelineFromSpeech(
  durationSec: number,
  speechSegments: SpeechSegment[],
  moodPreset: VisualMoodPreset = 'warm-dawn-hope',
  topicHint?: string,
): { scenes: EditableScene[]; subtitles: EditableSubtitle[] } {
  const safeDuration = Math.max(4, Math.min(180, Number(durationSec.toFixed(2))));
  // Segment into 5-to-8-second scenes (~6.5s target)
  const sceneCount = Math.max(2, Math.min(16, Math.round(safeDuration / 6.5)));
  const templates = VISUAL_TEMPLATE_OPTIONS;
  const sliceLen = safeDuration / sceneCount;
  const cleanedHint = (topicHint ?? '').trim();
  const topicSeed = hashTextSeed(cleanedHint || `${safeDuration}-${moodPreset}`);
  const usedPanels = new Set<string>();
  let prevMotion: KenBurnsMotion | undefined;

  const scenes: EditableScene[] = Array.from({ length: sceneCount }, (_, idx) => {
    if (usedPanels.size >= COMIC_PANEL_CATALOG.length) {
      usedPanels.clear();
    }
    const tpl = templates[(idx + topicSeed) % templates.length];
    const panel = matchComicPanelForConcept({
      text: cleanedHint ? `${cleanedHint} adegan ${idx + 1}` : `ceramah modern segmen ${idx + 1}`,
      topicContext: cleanedHint || undefined,
      moodPreset,
      sceneIndex: idx,
      excludeImageSrcs: usedPanels,
      variationSeed: topicSeed + idx * 3,
    });
    usedPanels.add(panel.imageSrc);
    const motion = pickNextKenBurnsMotion(prevMotion, topicSeed + idx);
    prevMotion = motion;
    const startSec = Number((idx * sliceLen).toFixed(1));
    const endSec =
      idx === sceneCount - 1
        ? Number(safeDuration.toFixed(1))
        : Number(((idx + 1) * sliceLen).toFixed(1));
    const concept = `${panel.label} (${panel.framingNote}, komik modern tanpa wajah).`;
    return {
      id: `scene-${idx + 1}-${panel.key}`,
      title: panel.label,
      visualType: tpl.type,
      startSec,
      endSec,
      visualNote: concept,
      transcript: `Segmen narasi ${idx + 1} — klik Analisis AI untuk transkrip otomatis.`,
      sceneConcept: concept,
      visualPrompt: buildLockedVisualPrompt(`${panel.label} — ${panel.framingNote}`, moodPreset),
      panelImageSrc: panel.imageSrc,
      kenBurnsMotion: motion,
      sceneGrade: panel.defaultGrade,
      flipX: false,
      focalX: Number((0.44 + ((topicSeed + idx * 5) % 13) * 0.01).toFixed(2)),
      focalY: Number((0.4 + ((topicSeed + idx * 3) % 11) * 0.01).toFixed(2)),
      variantSeed: 0,
    };
  });

  const validSpeech = speechSegments
    .filter((seg) => seg.endSec - seg.startSec >= 0.45 && seg.startSec < safeDuration)
    .slice(0, 40);

  let subtitles: EditableSubtitle[];
  if (validSpeech.length > 0) {
    subtitles = validSpeech.map((seg, idx) => ({
      id: idx + 1,
      startSec: Number(seg.startSec.toFixed(1)),
      endSec: Number(Math.min(safeDuration, seg.endSec).toFixed(1)),
      text: `Baris suara ${idx + 1} — klik untuk menyunting teks voice over.`,
      emphasisWord: `Baris suara ${idx + 1}`,
    }));
  } else {
    const cueCount = Math.max(3, Math.min(12, Math.round(safeDuration / 4)));
    const cueSlice = safeDuration / cueCount;
    subtitles = Array.from({ length: cueCount }, (_, idx) => ({
      id: idx + 1,
      startSec: Number((idx * cueSlice + 0.2).toFixed(1)),
      endSec: Number(Math.min(safeDuration, (idx + 1) * cueSlice - 0.1).toFixed(1)),
      text: `Segmen narasi ${idx + 1} — tulis teks sesuai voice over Anda.`,
      emphasisWord: `Segmen narasi ${idx + 1}`,
    }));
  }

  return { scenes, subtitles };
}

export function generateProjectSrt(subtitles: EditableSubtitle[]): string {
  return [...subtitles]
    .sort((a, b) => a.startSec - b.startSec)
    .map(
      (cue, idx) =>
        `${idx + 1}\n${formatSrtTimestamp(cue.startSec)} --> ${formatSrtTimestamp(cue.endSec)}\n${cue.text}\n`,
    )
    .join('\n');
}

export interface RawSyncedSubtitle {
  startSec?: number;
  endSec?: number;
  text?: string;
  emphasisWord?: string;
}

export interface RawSyncedScene {
  title?: string;
  visualType?: string;
  startSec?: number;
  endSec?: number;
  visualNote?: string;
  transcript?: string;
  sceneConcept?: string;
  visualPrompt?: string;
  panelKey?: string;
  panelImageSrc?: string;
  kenBurnsMotion?: string;
  sceneGrade?: string;
  flipX?: boolean;
  focalX?: number;
  focalY?: number;
  headline?: string;
  sublabel?: string;
  mood?: string;
  characterPose?: string;
  propMotif?: string;
}

export function normalizeSyncedScriptAndScenes(
  rawSubtitles: RawSyncedSubtitle[],
  rawScenes: RawSyncedScene[],
  durationSec: number,
  speechSegments: SpeechSegment[] = [],
  moodPreset: VisualMoodPreset = 'warm-dawn-hope',
  topicHint?: string,
): { scenes: EditableScene[]; subtitles: EditableSubtitle[] } {
  const safeDuration = Math.max(3, Math.min(180, Number(durationSec.toFixed(2))));
  const fallbackTopic = [
    topicHint ?? '',
    ...(Array.isArray(rawSubtitles)
      ? rawSubtitles.slice(0, 20).map((s) => (typeof s?.text === 'string' ? s.text : ''))
      : []),
  ]
    .join(' ')
    .trim();
  const fallback = buildAutoTimelineFromSpeech(
    safeDuration,
    speechSegments,
    moodPreset,
    fallbackTopic || undefined,
  );

  const validSpeech = speechSegments
    .filter(
      (seg) =>
        Number.isFinite(seg.startSec) &&
        Number.isFinite(seg.endSec) &&
        seg.endSec - seg.startSec >= 0.3 &&
        seg.startSec < safeDuration,
    )
    .map((seg) => ({
      startSec: Math.max(0, seg.startSec),
      endSec: Math.min(safeDuration, seg.endSec),
    }))
    .sort((a, b) => a.startSec - b.startSec);

  // 1. Normalize subtitles
  const cleanedSubs = (Array.isArray(rawSubtitles) ? rawSubtitles : [])
    .slice(0, 80)
    .map((item) => {
      const text = typeof item?.text === 'string' ? item.text.trim().replace(/\s+/g, ' ').slice(0, 180) : '';
      const rawEmph =
        typeof item?.emphasisWord === 'string' ? item.emphasisWord.trim().slice(0, 60) : '';
      const emphasisWord =
        rawEmph && text.toLowerCase().includes(rawEmph.toLowerCase()) ? rawEmph : undefined;
      const startNum = Number(item?.startSec);
      const endNum = Number(item?.endSec);
      const hasValidTime =
        Number.isFinite(startNum) &&
        Number.isFinite(endNum) &&
        startNum >= 0 &&
        endNum > startNum + 0.1 &&
        startNum < safeDuration;
      return {
        text,
        emphasisWord,
        startSec: hasValidTime ? startNum : Number.NaN,
        endSec: hasValidTime ? Math.min(safeDuration, endNum) : Number.NaN,
        hasValidTime,
      };
    })
    .filter((item) => item.text.length > 0);

  let subtitles: EditableSubtitle[];
  if (cleanedSubs.length === 0) {
    subtitles = fallback.subtitles;
  } else {
    const validTimingCount = cleanedSubs.filter((c) => c.hasValidTime).length;
    const useDistributedFallbackTiming = validTimingCount < Math.ceil(cleanedSubs.length * 0.6);

    const speechSpanStart = validSpeech.length > 0 ? validSpeech[0].startSec : 0.1;
    const speechSpanEnd =
      validSpeech.length > 0 ? validSpeech[validSpeech.length - 1].endSec : safeDuration - 0.1;
    const activeSpan = Math.max(1, speechSpanEnd - speechSpanStart);

    const positioned = cleanedSubs.map((item, idx) => {
      let startSec = item.startSec;
      let endSec = item.endSec;

      if (useDistributedFallbackTiming || !item.hasValidTime) {
        if (validSpeech.length === cleanedSubs.length) {
          startSec = validSpeech[idx].startSec;
          endSec = validSpeech[idx].endSec;
        } else {
          const slice = activeSpan / cleanedSubs.length;
          startSec = speechSpanStart + idx * slice;
          endSec = speechSpanStart + (idx + 1) * slice - 0.05;
        }
      }

      const clampedStart = Math.max(0, Math.min(safeDuration - 0.25, startSec));
      const clampedEnd = Math.max(clampedStart + 0.25, Math.min(safeDuration, endSec));
      return {
        startSec: Number(clampedStart.toFixed(1)),
        endSec: Number(clampedEnd.toFixed(1)),
        text: item.text,
        emphasisWord: item.emphasisWord,
      };
    });

    positioned.sort((a, b) => a.startSec - b.startSec);

    // Resolve overlaps strictly so KineticSubtitles displays one crisp cue at a time
    for (let i = 1; i < positioned.length; i++) {
      const prev = positioned[i - 1];
      const curr = positioned[i];
      if (curr.startSec < prev.endSec) {
        const midpoint = Number(((prev.startSec + curr.endSec) / 2).toFixed(1));
        if (curr.startSec > prev.startSec + 0.2) {
          prev.endSec = Number(Math.max(prev.startSec + 0.2, curr.startSec - 0.05).toFixed(1));
        } else {
          prev.endSec = Math.max(prev.startSec + 0.2, midpoint);
          curr.startSec = Math.min(safeDuration - 0.2, prev.endSec);
          curr.endSec = Math.max(curr.startSec + 0.2, curr.endSec);
        }
      }
    }

    subtitles = positioned.map((cue, idx) => ({
      id: idx + 1,
      startSec: Number(Math.max(0, Math.min(safeDuration - 0.2, cue.startSec)).toFixed(1)),
      endSec: Number(Math.max(cue.startSec + 0.2, Math.min(safeDuration, cue.endSec)).toFixed(1)),
      text: cue.text,
      emphasisWord: cue.emphasisWord,
    }));
  }

  // 2. Normalize scenes with contiguous zero-gap coverage from 0 to safeDuration
  const cleanedScenes = (Array.isArray(rawScenes) ? rawScenes : [])
    .slice(0, 18)
    .map((item, idx) => {
      const fallbackTpl = VISUAL_TEMPLATE_OPTIONS[idx % VISUAL_TEMPLATE_OPTIONS.length];
      const visualType: SceneVisualType = VALID_VISUAL_TYPES.has(String(item?.visualType))
        ? (item.visualType as SceneVisualType)
        : fallbackTpl.type;
      const matchedTpl =
        VISUAL_TEMPLATE_OPTIONS.find((opt) => opt.type === visualType) ?? fallbackTpl;
      const title =
        typeof item?.title === 'string' && item.title.trim()
          ? item.title.trim().slice(0, 80)
          : matchedTpl.label;
      const sceneConcept =
        typeof item?.sceneConcept === 'string' && item.sceneConcept.trim()
          ? item.sceneConcept.trim().slice(0, 260)
          : typeof item?.visualNote === 'string' && item.visualNote.trim()
            ? item.visualNote.trim().slice(0, 260)
            : matchedTpl.summary;
      const visualNote = sceneConcept.slice(0, 220);
      const transcript =
        typeof item?.transcript === 'string' && item.transcript.trim()
          ? item.transcript.trim().slice(0, 260)
          : '';
      const visualPrompt = ensureFacelessComicPrompt(
        typeof item?.visualPrompt === 'string' ? item.visualPrompt : undefined,
        sceneConcept,
        moodPreset,
      );
      const byKey = getComicPanelByKey(typeof item?.panelKey === 'string' ? item.panelKey : undefined);
      const explicitSrc =
        typeof item?.panelImageSrc === 'string' && SAFE_COMIC_PANEL_RE.test(item.panelImageSrc.trim())
          ? item.panelImageSrc.trim()
          : undefined;
      const matchedPanel =
        byKey ??
        matchComicPanelForConcept({
          text: `${title} ${transcript} ${sceneConcept} ${visualPrompt}`,
          topicContext: fallbackTopic || undefined,
          moodPreset,
          sceneIndex: idx,
        });
      const panelImageSrc = explicitSrc ?? matchedPanel.imageSrc;
      const kenBurnsMotion: KenBurnsMotion = VALID_KEN_BURNS_MOTIONS.has(String(item?.kenBurnsMotion))
        ? (item.kenBurnsMotion as KenBurnsMotion)
        : pickNextKenBurnsMotion(undefined, idx);
      const sceneGrade: SceneVisualGrade = VALID_SCENE_VISUAL_GRADES.has(String(item?.sceneGrade))
        ? (item.sceneGrade as SceneVisualGrade)
        : pickSceneVisualGrade(`${title} ${transcript} ${sceneConcept}`, idx);
      const flipX = Boolean(item?.flipX);
      const focalX =
        Number.isFinite(Number(item?.focalX))
          ? Math.max(0.3, Math.min(0.7, Number(item?.focalX)))
          : 0.5;
      const focalY =
        Number.isFinite(Number(item?.focalY))
          ? Math.max(0.3, Math.min(0.7, Number(item?.focalY)))
          : 0.45;
      const startNum = Number(item?.startSec);
      const endNum = Number(item?.endSec);
      const headline =
        typeof item?.headline === 'string' && item.headline.trim()
          ? item.headline.trim().slice(0, 60)
          : undefined;
      const sublabel =
        typeof item?.sublabel === 'string' && item.sublabel.trim()
          ? item.sublabel.trim().slice(0, 48)
          : undefined;
      const mood = VALID_SCENE_MOODS.has(String(item?.mood))
        ? (item.mood as SceneBackdropMood)
        : undefined;
      const characterPose = VALID_CHARACTER_POSES.has(String(item?.characterPose))
        ? (item.characterPose as SceneCharacterPose)
        : undefined;
      const propMotif = VALID_PROP_MOTIFS.has(String(item?.propMotif))
        ? (item.propMotif as ScenePropMotif)
        : undefined;
      return {
        visualType,
        title,
        visualNote,
        transcript,
        sceneConcept,
        visualPrompt,
        panelImageSrc,
        kenBurnsMotion,
        sceneGrade,
        flipX,
        focalX,
        focalY,
        headline,
        sublabel,
        mood,
        characterPose,
        propMotif,
        startSec: Number.isFinite(startNum) ? Math.max(0, Math.min(safeDuration, startNum)) : Number.NaN,
        endSec: Number.isFinite(endNum) ? Math.max(0, Math.min(safeDuration, endNum)) : Number.NaN,
      };
    });

  let scenes: EditableScene[];
  if (cleanedScenes.length === 0) {
    scenes = fallback.scenes;
  } else {
    const count = cleanedScenes.length;
    const allHaveValidStarts = cleanedScenes.every(
      (s) => Number.isFinite(s.startSec) && s.startSec >= 0 && s.startSec < safeDuration,
    );

    const ordered = allHaveValidStarts
      ? [...cleanedScenes].sort((a, b) => a.startSec - b.startSec)
      : cleanedScenes;

    const minSlice = Math.min(1.0, safeDuration / count);
    const boundaries: number[] = [0];

    for (let i = 1; i < count; i++) {
      const evenPos = (i / count) * safeDuration;
      const rawStart = allHaveValidStarts ? ordered[i].startSec : evenPos;
      const minAllowed = boundaries[i - 1] + minSlice;
      const maxAllowed = safeDuration - (count - i) * minSlice;
      const clamped = Math.max(minAllowed, Math.min(maxAllowed, rawStart));
      boundaries.push(Number(clamped.toFixed(1)));
    }
    boundaries.push(Number(safeDuration.toFixed(1)));

    const overallTopicContext = [
      topicHint ?? '',
      ...subtitles.map((c) => c.text),
      ...ordered.map((s) => `${s.title} ${s.transcript} ${s.sceneConcept}`),
    ]
      .join(' ')
      .trim();
    const projectSeed = hashTextSeed(overallTopicContext || `${safeDuration}`);

    // Enforce project-wide unique panels across all scenes (up to the full 14-panel catalog)
    // and ensure consecutive camera motions never feel static
    const usedPanels = new Set<string>();
    let prevPanel = '';
    let prevMotion: KenBurnsMotion | undefined;

    scenes = ordered.map((s, idx) => {
      const startSec = boundaries[idx];
      const endSec = boundaries[idx + 1];
      const overlappingText = subtitles
        .filter((c) => c.startSec >= startSec - 0.2 && c.startSec < endSec)
        .map((c) => c.text)
        .join(' ')
        .trim();
      const resolvedTranscript = s.transcript || overlappingText || s.title;

      let exhaustedAllPanels = false;
      if (usedPanels.size >= COMIC_PANEL_CATALOG.length) {
        usedPanels.clear();
        exhaustedAllPanels = true;
      }

      let panelImageSrc = s.panelImageSrc;
      if (usedPanels.has(panelImageSrc) || panelImageSrc === prevPanel) {
        const excludeSet = new Set(usedPanels);
        if (prevPanel) excludeSet.add(prevPanel);
        const alt = matchComicPanelForConcept({
          text: `${s.title} ${resolvedTranscript} ${s.sceneConcept} ${s.visualPrompt}`,
          topicContext: overallTopicContext,
          moodPreset,
          sceneIndex: idx + 1,
          excludeImageSrcs: excludeSet,
          variationSeed: projectSeed + idx * 5,
        });
        panelImageSrc = alt.imageSrc;
      }
      usedPanels.add(panelImageSrc);
      prevPanel = panelImageSrc;

      const kenBurnsMotion =
        s.kenBurnsMotion === prevMotion
          ? pickNextKenBurnsMotion(prevMotion, projectSeed + idx)
          : s.kenBurnsMotion;
      prevMotion = kenBurnsMotion;

      return {
        id: `scene-${idx + 1}-${s.visualType}`,
        title: s.title,
        visualType: s.visualType,
        startSec,
        endSec,
        visualNote: s.visualNote,
        transcript: resolvedTranscript,
        sceneConcept: s.sceneConcept,
        visualPrompt: s.visualPrompt,
        panelImageSrc,
        kenBurnsMotion,
        sceneGrade: s.sceneGrade,
        flipX: s.flipX || (exhaustedAllPanels && idx % 2 === 1),
        focalX: s.focalX,
        focalY: s.focalY,
        variantSeed: 0,
        headline: s.headline,
        sublabel: s.sublabel,
        mood: s.mood,
        characterPose: s.characterPose,
        propMotif: s.propMotif,
      };
    });
  }

  return { scenes, subtitles };
}

export interface VisualSyncRequestPayload {
  title: string;
  speaker: string;
  durationSec: number;
  moodPreset: VisualMoodPreset;
  accentHex: string;
  scenes: EditableScene[];
  subtitles: EditableSubtitle[];
}

export function validateVisualSyncPayload(input: unknown): {
  ok: boolean;
  error?: string;
  sanitized?: VisualSyncRequestPayload;
} {
  if (!input || typeof input !== 'object') {
    return { ok: false, error: 'Data sinkronisasi visual tidak valid.' };
  }
  const raw = input as Partial<VisualSyncRequestPayload>;
  const durationSec = Number(raw.durationSec);
  if (!Number.isFinite(durationSec) || durationSec < 1 || durationSec > 180) {
    return { ok: false, error: 'Durasi audio tidak valid untuk pratinjau visual.' };
  }
  const title = typeof raw.title === 'string' ? raw.title.trim().slice(0, 90) : 'Video Dakwah Komik';
  const speaker = typeof raw.speaker === 'string' ? raw.speaker.trim().slice(0, 90) : '';
  const moodPreset: VisualMoodPreset = VALID_MOOD_PRESETS.has(String(raw.moodPreset))
    ? (raw.moodPreset as VisualMoodPreset)
    : 'warm-dawn-hope';
  const accentHex =
    typeof raw.accentHex === 'string' && HEX_COLOR_RE.test(raw.accentHex)
      ? raw.accentHex
      : '#D4A853';

  const subtitles: EditableSubtitle[] = [];
  const rawSubs = Array.isArray(raw.subtitles) ? raw.subtitles.slice(0, 80) : [];
  for (let i = 0; i < rawSubs.length; i++) {
    const c = rawSubs[i];
    if (!c || typeof c !== 'object') continue;
    const text = typeof c.text === 'string' ? c.text.trim().slice(0, 180) : '';
    if (!text) continue;
    const startSec = Math.max(0, Math.min(durationSec - 0.1, Number(c.startSec) || 0));
    const endSec = Math.max(startSec + 0.2, Math.min(durationSec, Number(c.endSec) || startSec + 2));
    subtitles.push({
      id: i + 1,
      startSec: Number(startSec.toFixed(1)),
      endSec: Number(endSec.toFixed(1)),
      text,
      emphasisWord:
        typeof c.emphasisWord === 'string' && c.emphasisWord.trim()
          ? c.emphasisWord.trim().slice(0, 60)
          : undefined,
    });
  }

  const scenes: EditableScene[] = [];
  const rawScenes = Array.isArray(raw.scenes) ? raw.scenes.slice(0, 18) : [];
  for (let i = 0; i < rawScenes.length; i++) {
    const s = rawScenes[i];
    if (!s || typeof s !== 'object') continue;
    const visualType = VALID_VISUAL_TYPES.has(String(s.visualType))
      ? (s.visualType as SceneVisualType)
      : 'adaptive-story';
    const startSec = Math.max(0, Math.min(durationSec - 0.5, Number(s.startSec) || 0));
    const endSec = Math.max(startSec + 0.5, Math.min(durationSec, Number(s.endSec) || durationSec));
    scenes.push({
      id: typeof s.id === 'string' && s.id.trim() ? s.id.trim().slice(0, 64) : `scene-${i + 1}`,
      title:
        typeof s.title === 'string' && s.title.trim()
          ? s.title.trim().slice(0, 80)
          : `Adegan ${i + 1}`,
      visualType,
      startSec: Number(startSec.toFixed(1)),
      endSec: Number(endSec.toFixed(1)),
      visualNote: typeof s.visualNote === 'string' ? s.visualNote.trim().slice(0, 220) : '',
      transcript: typeof s.transcript === 'string' ? s.transcript.trim().slice(0, 260) : undefined,
      sceneConcept: typeof s.sceneConcept === 'string' ? s.sceneConcept.trim().slice(0, 260) : undefined,
      visualPrompt: typeof s.visualPrompt === 'string' ? s.visualPrompt.trim().slice(0, 480) : undefined,
      panelImageSrc:
        typeof s.panelImageSrc === 'string' && SAFE_COMIC_PANEL_RE.test(s.panelImageSrc.trim())
          ? s.panelImageSrc.trim()
          : undefined,
      kenBurnsMotion: VALID_KEN_BURNS_MOTIONS.has(String(s.kenBurnsMotion))
        ? (s.kenBurnsMotion as KenBurnsMotion)
        : undefined,
      sceneGrade: VALID_SCENE_VISUAL_GRADES.has(String(s.sceneGrade))
        ? (s.sceneGrade as SceneVisualGrade)
        : undefined,
      flipX: Boolean(s.flipX),
    });
  }

  return {
    ok: true,
    sanitized: {
      title: title || 'Video Dakwah Komik',
      speaker,
      durationSec: Number(durationSec.toFixed(2)),
      moodPreset,
      accentHex,
      scenes,
      subtitles,
    },
  };
}

export function normalizeVisualSyncResult(
  rawScenes: RawSyncedScene[],
  rawAccentHex: string | undefined,
  durationSec: number,
  fallbackAccentHex: string = '#D4A853',
  moodPreset: VisualMoodPreset = 'warm-dawn-hope',
  topicHint?: string,
): { accentHex: string; scenes: EditableScene[] } {
  const accentHex =
    typeof rawAccentHex === 'string' && HEX_COLOR_RE.test(rawAccentHex.trim())
      ? rawAccentHex.trim()
      : fallbackAccentHex;
  const normalized = normalizeSyncedScriptAndScenes(
    [],
    rawScenes,
    durationSec,
    [],
    moodPreset,
    topicHint,
  );
  return {
    accentHex,
    scenes: normalized.scenes,
  };
}

export interface RegenerateScenePayload {
  sceneId: string;
  title: string;
  transcript: string;
  sceneConcept: string;
  visualPrompt: string;
  moodPreset: VisualMoodPreset;
  currentPanelSrc?: string;
  currentMotion?: KenBurnsMotion;
  usedPanelSrcs?: string[];
  topicContext?: string;
  variantSeed: number;
}

export function validateRegenerateScenePayload(input: unknown): {
  ok: boolean;
  error?: string;
  sanitized?: RegenerateScenePayload;
} {
  if (!input || typeof input !== 'object') {
    return { ok: false, error: 'Permintaan regenerasi adegan tidak valid.' };
  }
  const raw = input as Partial<RegenerateScenePayload>;
  const sceneId = typeof raw.sceneId === 'string' && raw.sceneId.trim() ? raw.sceneId.trim().slice(0, 64) : 'scene-1';
  const title = typeof raw.title === 'string' ? raw.title.trim().slice(0, 80) : 'Adegan Komik';
  const transcript = typeof raw.transcript === 'string' ? raw.transcript.trim().slice(0, 260) : '';
  const sceneConcept = typeof raw.sceneConcept === 'string' ? raw.sceneConcept.trim().slice(0, 260) : '';
  const visualPrompt = typeof raw.visualPrompt === 'string' ? raw.visualPrompt.trim().slice(0, 480) : '';
  const moodPreset: VisualMoodPreset = VALID_MOOD_PRESETS.has(String(raw.moodPreset))
    ? (raw.moodPreset as VisualMoodPreset)
    : 'warm-dawn-hope';
  const currentPanelSrc =
    typeof raw.currentPanelSrc === 'string' && SAFE_COMIC_PANEL_RE.test(raw.currentPanelSrc.trim())
      ? raw.currentPanelSrc.trim()
      : undefined;
  const currentMotion = VALID_KEN_BURNS_MOTIONS.has(String(raw.currentMotion))
    ? (raw.currentMotion as KenBurnsMotion)
    : undefined;
  const usedPanelSrcs = Array.isArray(raw.usedPanelSrcs)
    ? raw.usedPanelSrcs
        .slice(0, 24)
        .filter((s): s is string => typeof s === 'string' && SAFE_COMIC_PANEL_RE.test(s.trim()))
        .map((s) => s.trim())
    : [];
  const topicContext =
    typeof raw.topicContext === 'string' && raw.topicContext.trim()
      ? raw.topicContext.trim().slice(0, 200)
      : undefined;
  const variantSeed = Math.max(0, Math.min(999, Math.floor(Number(raw.variantSeed) || 0)));

  return {
    ok: true,
    sanitized: {
      sceneId,
      title,
      transcript,
      sceneConcept,
      visualPrompt,
      moodPreset,
      currentPanelSrc,
      currentMotion,
      usedPanelSrcs,
      topicContext,
      variantSeed,
    },
  };
}

export interface MatchUploadedImagesPayload {
  title: string;
  moodPreset: VisualMoodPreset;
  uploadedImages: UploadedImageAsset[];
  scenes: EditableScene[];
  subtitles: EditableSubtitle[];
}

export interface RawUploadedImageAssignment {
  sceneIndex?: number;
  imageIndex?: number;
  reason?: string;
  kenBurnsMotion?: string;
  sceneGrade?: string;
  focalX?: number;
  focalY?: number;
}

export function validateMatchUploadedImagesPayload(input: unknown): {
  ok: boolean;
  error?: string;
  sanitized?: MatchUploadedImagesPayload;
} {
  if (!input || typeof input !== 'object') {
    return { ok: false, error: 'Permintaan pencocokan gambar tidak valid.' };
  }
  const raw = input as Partial<MatchUploadedImagesPayload>;
  const title =
    typeof raw.title === 'string' && raw.title.trim()
      ? raw.title.trim().slice(0, 90)
      : 'Video Dakwah Komik';
  const moodPreset: VisualMoodPreset = VALID_MOOD_PRESETS.has(String(raw.moodPreset))
    ? (raw.moodPreset as VisualMoodPreset)
    : 'warm-dawn-hope';

  const rawImages = Array.isArray(raw.uploadedImages) ? raw.uploadedImages.slice(0, 20) : [];
  const uploadedImages: UploadedImageAsset[] = [];
  const seenSrc = new Set<string>();
  for (let i = 0; i < rawImages.length; i++) {
    const img = rawImages[i];
    if (!img || typeof img !== 'object') continue;
    const imageSrc = typeof img.imageSrc === 'string' ? img.imageSrc.trim() : '';
    if (!SAFE_COMIC_PANEL_RE.test(imageSrc) || seenSrc.has(imageSrc)) continue;
    seenSrc.add(imageSrc);
    uploadedImages.push({
      id: typeof img.id === 'string' && img.id.trim() ? img.id.trim().slice(0, 64) : `upload-${i + 1}`,
      imageSrc,
      filename:
        typeof img.filename === 'string' && img.filename.trim()
          ? img.filename.trim().slice(0, 120)
          : `gambar-${i + 1}.jpg`,
      caption:
        typeof img.caption === 'string' && img.caption.trim()
          ? img.caption.trim().slice(0, 180)
          : undefined,
    });
  }

  if (uploadedImages.length === 0) {
    return {
      ok: false,
      error: 'Unggah minimal satu gambar terlebih dahulu untuk dicocokkan AI.',
    };
  }

  const rawScenes = Array.isArray(raw.scenes) ? raw.scenes.slice(0, 24) : [];
  const scenes: EditableScene[] = [];
  for (let i = 0; i < rawScenes.length; i++) {
    const s = rawScenes[i];
    if (!s || typeof s !== 'object') continue;
    const visualType = VALID_VISUAL_TYPES.has(String(s.visualType))
      ? (s.visualType as SceneVisualType)
      : 'adaptive-story';
    const startSec = Math.max(0, Number(s.startSec) || 0);
    const endSec = Math.max(startSec + 0.5, Number(s.endSec) || startSec + 6);
    scenes.push({
      id: typeof s.id === 'string' && s.id.trim() ? s.id.trim().slice(0, 64) : `scene-${i + 1}`,
      title:
        typeof s.title === 'string' && s.title.trim()
          ? s.title.trim().slice(0, 80)
          : `Adegan ${i + 1}`,
      visualType,
      startSec: Number(startSec.toFixed(1)),
      endSec: Number(endSec.toFixed(1)),
      visualNote: typeof s.visualNote === 'string' ? s.visualNote.trim().slice(0, 220) : '',
      transcript: typeof s.transcript === 'string' ? s.transcript.trim().slice(0, 260) : undefined,
      sceneConcept: typeof s.sceneConcept === 'string' ? s.sceneConcept.trim().slice(0, 260) : undefined,
      visualPrompt: typeof s.visualPrompt === 'string' ? s.visualPrompt.trim().slice(0, 480) : undefined,
      panelImageSrc:
        typeof s.panelImageSrc === 'string' && SAFE_COMIC_PANEL_RE.test(s.panelImageSrc.trim())
          ? s.panelImageSrc.trim()
          : undefined,
      kenBurnsMotion: VALID_KEN_BURNS_MOTIONS.has(String(s.kenBurnsMotion))
        ? (s.kenBurnsMotion as KenBurnsMotion)
        : undefined,
      sceneGrade: VALID_SCENE_VISUAL_GRADES.has(String(s.sceneGrade))
        ? (s.sceneGrade as SceneVisualGrade)
        : undefined,
      flipX: Boolean(s.flipX),
      focalX: Number.isFinite(Number(s.focalX)) ? Number(s.focalX) : 0.5,
      focalY: Number.isFinite(Number(s.focalY)) ? Number(s.focalY) : 0.45,
      variantSeed: Math.max(0, Math.floor(Number(s.variantSeed) || 0)),
    });
  }

  if (scenes.length === 0) {
    return { ok: false, error: 'Belum ada adegan pada proyek untuk dipasangkan gambar.' };
  }

  const rawSubs = Array.isArray(raw.subtitles) ? raw.subtitles.slice(0, 80) : [];
  const subtitles: EditableSubtitle[] = [];
  for (let i = 0; i < rawSubs.length; i++) {
    const c = rawSubs[i];
    if (!c || typeof c !== 'object') continue;
    const text = typeof c.text === 'string' ? c.text.trim().slice(0, 180) : '';
    if (!text) continue;
    const startSec = Math.max(0, Number(c.startSec) || 0);
    const endSec = Math.max(startSec + 0.2, Number(c.endSec) || startSec + 2);
    subtitles.push({
      id: i + 1,
      startSec: Number(startSec.toFixed(1)),
      endSec: Number(endSec.toFixed(1)),
      text,
      emphasisWord:
        typeof c.emphasisWord === 'string' && c.emphasisWord.trim()
          ? c.emphasisWord.trim().slice(0, 60)
          : undefined,
    });
  }

  return {
    ok: true,
    sanitized: {
      title,
      moodPreset,
      uploadedImages,
      scenes,
      subtitles,
    },
  };
}

/**
 * Applies AI vision image-to-scene assignments cleanly:
 * - Maps valid 1-based imageIndex selections to uploaded image paths
 * - Enforces non-adjacent repetition whenever >= 2 images are uploaded
 * - Varies Ken Burns motion & focal framing across scenes so every scene stays dynamic
 */
export function applyUploadedImageAssignments(
  scenes: EditableScene[],
  uploadedImages: UploadedImageAsset[],
  rawAssignments: RawUploadedImageAssignment[],
  moodPreset: VisualMoodPreset = 'warm-dawn-hope',
): EditableScene[] {
  if (uploadedImages.length === 0 || scenes.length === 0) return scenes;

  const bySceneIdx = new Map<number, RawUploadedImageAssignment>();
  for (const item of rawAssignments) {
    if (!item || typeof item !== 'object') continue;
    const sIdx = Math.floor(Number(item.sceneIndex)) - 1;
    if (Number.isFinite(sIdx) && sIdx >= 0 && sIdx < scenes.length && !bySceneIdx.has(sIdx)) {
      bySceneIdx.set(sIdx, item);
    }
  }

  const usedCounts = new Map<string, number>();
  let prevImageSrc = '';
  let prevMotion: KenBurnsMotion | undefined;

  return scenes.map((scene, idx) => {
    const aiPick = bySceneIdx.get(idx);
    const rawImgIdx = aiPick ? Math.floor(Number(aiPick.imageIndex)) - 1 : -1;
    let chosen: UploadedImageAsset | undefined =
      rawImgIdx >= 0 && rawImgIdx < uploadedImages.length
        ? uploadedImages[rawImgIdx]
        : undefined;

    // If AI omitted or repeated an image when unused images remain (or repeated back-to-back when >=2 images exist)
    if (!chosen) {
      const sortedByLeastUsed = [...uploadedImages].sort((a, b) => {
        const diff = (usedCounts.get(a.imageSrc) ?? 0) - (usedCounts.get(b.imageSrc) ?? 0);
        if (diff !== 0) return diff;
        return a.imageSrc === prevImageSrc ? 1 : b.imageSrc === prevImageSrc ? -1 : 0;
      });
      chosen = sortedByLeastUsed[0];
    } else if (uploadedImages.length > 1 && chosen.imageSrc === prevImageSrc) {
      const alt = [...uploadedImages]
        .filter((img) => img.imageSrc !== prevImageSrc)
        .sort((a, b) => (usedCounts.get(a.imageSrc) ?? 0) - (usedCounts.get(b.imageSrc) ?? 0))[0];
      if (alt) chosen = alt;
    }

    const chosenSrc = chosen.imageSrc;
    const reuseCount = usedCounts.get(chosenSrc) ?? 0;
    usedCounts.set(chosenSrc, reuseCount + 1);
    prevImageSrc = chosenSrc;

    const rawMotion = aiPick?.kenBurnsMotion;
    let kenBurnsMotion: KenBurnsMotion = VALID_KEN_BURNS_MOTIONS.has(String(rawMotion))
      ? (rawMotion as KenBurnsMotion)
      : pickNextKenBurnsMotion(prevMotion, idx);
    if (kenBurnsMotion === prevMotion) {
      kenBurnsMotion = pickNextKenBurnsMotion(prevMotion, idx + 1);
    }
    prevMotion = kenBurnsMotion;

    const sceneGrade: SceneVisualGrade = VALID_SCENE_VISUAL_GRADES.has(String(aiPick?.sceneGrade))
      ? (aiPick!.sceneGrade as SceneVisualGrade)
      : pickSceneVisualGrade(`${scene.title} ${scene.transcript ?? ''} ${aiPick?.reason ?? ''}`, idx);

    const focalX = Number.isFinite(Number(aiPick?.focalX))
      ? Math.max(0.35, Math.min(0.65, Number(aiPick!.focalX)))
      : Number((0.44 + ((idx * 7) % 13) * 0.01).toFixed(2));
    const focalY = Number.isFinite(Number(aiPick?.focalY))
      ? Math.max(0.35, Math.min(0.62, Number(aiPick!.focalY)))
      : Number((0.4 + ((idx * 5) % 11) * 0.01).toFixed(2));

    const reasonText =
      typeof aiPick?.reason === 'string' && aiPick.reason.trim()
        ? aiPick.reason.trim().slice(0, 220)
        : undefined;

    return {
      ...scene,
      panelImageSrc: chosenSrc,
      kenBurnsMotion,
      sceneGrade,
      flipX: reuseCount > 0 && reuseCount % 2 === 1,
      focalX,
      focalY,
      sceneConcept: reasonText ?? scene.sceneConcept ?? `Gambar unggahan: ${chosen.filename}`,
      visualNote: reasonText ?? scene.visualNote ?? `Gambar unggahan: ${chosen.filename}`,
      visualPrompt:
        scene.visualPrompt ||
        buildLockedVisualPrompt(reasonText ?? `Uploaded visual: ${chosen.filename}`, moodPreset),
    };
  });
}

export interface ValidationResult {
  ok: boolean;
  error?: string;
  sanitized?: VideoProject;
}

export interface SyncScriptRequestPayload {
  audioSrc: string;
  durationSec?: number;
  moodPreset: VisualMoodPreset;
  speechSegments: SpeechSegment[];
}

const HEX_COLOR_RE = /^#[0-9A-Fa-f]{6}$/;
export const SAFE_AUDIO_PATH_RE = /^\/(assets\/aistudio\/[A-Za-z0-9._-]+|uploads\/[a-f0-9-]{36}\.(wav|mp3|m4a|ogg|webm))$/;

export function validateSyncScriptPayload(input: unknown): {
  ok: boolean;
  error?: string;
  sanitized?: SyncScriptRequestPayload;
} {
  if (!input || typeof input !== 'object') {
    return { ok: false, error: 'Permintaan sinkronisasi audio tidak valid.' };
  }
  const raw = input as Partial<SyncScriptRequestPayload>;
  const audioSrc = typeof raw.audioSrc === 'string' ? raw.audioSrc.trim() : '';
  if (!SAFE_AUDIO_PATH_RE.test(audioSrc)) {
    return { ok: false, error: 'Sumber file audio tidak valid atau tidak diizinkan.' };
  }

  const moodPreset: VisualMoodPreset = VALID_MOOD_PRESETS.has(String(raw.moodPreset))
    ? (raw.moodPreset as VisualMoodPreset)
    : 'warm-dawn-hope';

  let durationSec: number | undefined;
  if (raw.durationSec !== undefined) {
    const parsed = Number(raw.durationSec);
    if (Number.isFinite(parsed) && parsed >= 1 && parsed <= 180) {
      durationSec = parsed;
    }
  }

  const rawSegments = Array.isArray(raw.speechSegments) ? raw.speechSegments.slice(0, 80) : [];
  const speechSegments: SpeechSegment[] = [];
  for (const seg of rawSegments) {
    if (!seg || typeof seg !== 'object') continue;
    const startSec = Number(seg.startSec);
    const endSec = Number(seg.endSec);
    if (Number.isFinite(startSec) && Number.isFinite(endSec) && startSec >= 0 && endSec > startSec) {
      speechSegments.push({
        startSec: Number(startSec.toFixed(2)),
        endSec: Number(endSec.toFixed(2)),
      });
    }
  }

  return {
    ok: true,
    sanitized: {
      audioSrc,
      durationSec,
      moodPreset,
      speechSegments,
    },
  };
}

export function validateRenderPayload(input: unknown): ValidationResult {
  if (!input || typeof input !== 'object') {
    return { ok: false, error: 'Payload proyek tidak valid.' };
  }
  const raw = input as Partial<VideoProject>;

  const title = typeof raw.title === 'string' ? raw.title.trim().slice(0, 90) : '';
  if (!title) {
    return { ok: false, error: 'Judul video wajib diisi.' };
  }

  const speaker = typeof raw.speaker === 'string' ? raw.speaker.trim().slice(0, 90) : '';

  const audioSrc = typeof raw.audioSrc === 'string' ? raw.audioSrc.trim() : '';
  if (!SAFE_AUDIO_PATH_RE.test(audioSrc)) {
    return { ok: false, error: 'Sumber file audio tidak valid atau tidak diizinkan.' };
  }

  const aspect: AspectPreset =
    raw.aspect && raw.aspect in ASPECT_PRESETS ? raw.aspect : 'reels';

  const moodPreset: VisualMoodPreset = VALID_MOOD_PRESETS.has(String(raw.moodPreset))
    ? (raw.moodPreset as VisualMoodPreset)
    : 'warm-dawn-hope';

  const durationSec = Number(raw.durationSec);
  if (!Number.isFinite(durationSec) || durationSec < 3 || durationSec > 180) {
    return { ok: false, error: 'Durasi video harus antara 3 sampai 180 detik.' };
  }

  const fps = VIDEO_FPS;
  const durationInFrames = Math.max(90, Math.min(5400, Math.round(durationSec * fps)));

  const accentHex =
    typeof raw.accentHex === 'string' && HEX_COLOR_RE.test(raw.accentHex)
      ? raw.accentHex
      : '#D4A853';

  if (!Array.isArray(raw.scenes) || raw.scenes.length === 0 || raw.scenes.length > 24) {
    return { ok: false, error: 'Jumlah adegan harus antara 1 sampai 24 adegan.' };
  }

  const scenes: EditableScene[] = [];
  for (let i = 0; i < raw.scenes.length; i++) {
    const s = raw.scenes[i];
    if (!s || typeof s !== 'object') {
      return { ok: false, error: `Adegan ke-${i + 1} tidak valid.` };
    }
    const visualType = VALID_VISUAL_TYPES.has(String(s.visualType))
      ? (s.visualType as SceneVisualType)
      : 'mirage-warning';
    const startSec = Math.max(0, Math.min(durationSec - 0.5, Number(s.startSec) || 0));
    const endSec = Math.max(startSec + 0.5, Math.min(durationSec, Number(s.endSec) || durationSec));
    const panelImageSrc =
      typeof s.panelImageSrc === 'string' && SAFE_COMIC_PANEL_RE.test(s.panelImageSrc.trim())
        ? s.panelImageSrc.trim()
        : undefined;
    scenes.push({
      id: typeof s.id === 'string' && s.id.trim() ? s.id.trim().slice(0, 64) : `scene-${i + 1}`,
      title:
        typeof s.title === 'string' && s.title.trim()
          ? s.title.trim().slice(0, 80)
          : `Adegan ${i + 1}`,
      visualType,
      startSec,
      endSec,
      visualNote: typeof s.visualNote === 'string' ? s.visualNote.trim().slice(0, 220) : '',
      transcript: typeof s.transcript === 'string' ? s.transcript.trim().slice(0, 260) : undefined,
      sceneConcept: typeof s.sceneConcept === 'string' ? s.sceneConcept.trim().slice(0, 260) : undefined,
      visualPrompt: typeof s.visualPrompt === 'string' ? s.visualPrompt.trim().slice(0, 480) : undefined,
      panelImageSrc,
      kenBurnsMotion: VALID_KEN_BURNS_MOTIONS.has(String(s.kenBurnsMotion))
        ? (s.kenBurnsMotion as KenBurnsMotion)
        : undefined,
      sceneGrade: VALID_SCENE_VISUAL_GRADES.has(String(s.sceneGrade))
        ? (s.sceneGrade as SceneVisualGrade)
        : undefined,
      flipX: Boolean(s.flipX),
      focalX: Number.isFinite(Number(s.focalX))
        ? Math.max(0.3, Math.min(0.7, Number(s.focalX)))
        : 0.5,
      focalY: Number.isFinite(Number(s.focalY))
        ? Math.max(0.3, Math.min(0.7, Number(s.focalY)))
        : 0.45,
      variantSeed: Math.max(0, Math.min(999, Math.floor(Number(s.variantSeed) || 0))),
      headline:
        typeof s.headline === 'string' && s.headline.trim()
          ? s.headline.trim().slice(0, 60)
          : undefined,
      sublabel:
        typeof s.sublabel === 'string' && s.sublabel.trim()
          ? s.sublabel.trim().slice(0, 48)
          : undefined,
      mood: VALID_SCENE_MOODS.has(String(s.mood)) ? (s.mood as SceneBackdropMood) : undefined,
      characterPose: VALID_CHARACTER_POSES.has(String(s.characterPose))
        ? (s.characterPose as SceneCharacterPose)
        : undefined,
      propMotif: VALID_PROP_MOTIFS.has(String(s.propMotif))
        ? (s.propMotif as ScenePropMotif)
        : undefined,
    });
  }

  const rawSubs = Array.isArray(raw.subtitles) ? raw.subtitles.slice(0, 80) : [];
  const subtitles: EditableSubtitle[] = [];
  for (let i = 0; i < rawSubs.length; i++) {
    const c = rawSubs[i];
    if (!c || typeof c !== 'object') continue;
    const text = typeof c.text === 'string' ? c.text.trim().slice(0, 180) : '';
    if (!text) continue;
    const startSec = Math.max(0, Math.min(durationSec - 0.1, Number(c.startSec) || 0));
    const endSec = Math.max(startSec + 0.2, Math.min(durationSec, Number(c.endSec) || startSec + 2));
    subtitles.push({
      id: i + 1,
      startSec,
      endSec,
      text,
      emphasisWord:
        typeof c.emphasisWord === 'string' && c.emphasisWord.trim()
          ? c.emphasisWord.trim().slice(0, 60)
          : undefined,
    });
  }

  const rawEnv = Array.isArray(raw.audioEnvelope) ? raw.audioEnvelope : [];
  const audioEnvelope = rawEnv
    .slice(0, durationInFrames)
    .map((v) => Math.max(0, Math.min(100, Math.round(Number(v) || 0))));

  return {
    ok: true,
    sanitized: {
      title,
      speaker,
      audioSrc,
      audioFilename:
        typeof raw.audioFilename === 'string'
          ? raw.audioFilename.trim().slice(0, 120)
          : 'voiceover.wav',
      durationSec,
      durationInFrames,
      fps,
      aspect,
      moodPreset,
      accentHex,
      showSubtitles: raw.showSubtitles !== false,
      showSafeZone: false,
      wearPeci: raw.wearPeci !== false,
      audioEnvelope,
      scenes,
      subtitles,
    },
  };
}

/**
 * Deterministic fingerprint of every project field that changes the rendered video output.
 */
export function computeProjectRenderFingerprint(project: VideoProject): string {
  return JSON.stringify({
    title: project.title.trim(),
    speaker: project.speaker.trim(),
    audioSrc: project.audioSrc.trim(),
    durationInFrames: project.durationInFrames,
    fps: project.fps,
    aspect: project.aspect,
    moodPreset: project.moodPreset,
    accentHex: project.accentHex.toLowerCase(),
    showSubtitles: Boolean(project.showSubtitles),
    wearPeci: Boolean(project.wearPeci),
    scenes: project.scenes.map((s) => ({
      title: s.title.trim(),
      visualType: s.visualType,
      panelImageSrc: s.panelImageSrc ?? '',
      kenBurnsMotion: s.kenBurnsMotion ?? '',
      sceneGrade: s.sceneGrade ?? '',
      flipX: Boolean(s.flipX),
      focalX: Number((s.focalX ?? 0.5).toFixed(2)),
      focalY: Number((s.focalY ?? 0.45).toFixed(2)),
      variantSeed: s.variantSeed ?? 0,
      startSec: Number(s.startSec.toFixed(2)),
      endSec: Number(s.endSec.toFixed(2)),
      headline: s.headline?.trim() ?? '',
      sublabel: s.sublabel?.trim() ?? '',
      mood: s.mood ?? '',
      characterPose: s.characterPose ?? '',
      propMotif: s.propMotif ?? '',
    })),
    subtitles: project.subtitles.map((c) => ({
      startSec: Number(c.startSec.toFixed(2)),
      endSec: Number(c.endSec.toFixed(2)),
      text: c.text.trim(),
      emphasisWord: c.emphasisWord?.trim() ?? '',
    })),
  });
}

export function shouldAutoRenderOnStage4(params: {
  currentFingerprint: string;
  defaultSampleFingerprint: string;
  renderedFingerprints: ReadonlySet<string>;
  hasBundledSampleRender: boolean;
}): boolean {
  if (params.renderedFingerprints.has(params.currentFingerprint)) {
    return false;
  }
  if (
    params.currentFingerprint === params.defaultSampleFingerprint &&
    params.hasBundledSampleRender
  ) {
    return false;
  }
  return true;
}

