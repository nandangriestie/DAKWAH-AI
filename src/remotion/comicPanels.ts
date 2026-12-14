export type VisualMoodPreset =
  | 'warm-dawn-hope'
  | 'noir-rain-reflection'
  | 'desert-journey';

export type KenBurnsMotion =
  | 'zoom-in'
  | 'zoom-out'
  | 'pan-left'
  | 'pan-right'
  | 'tilt-up'
  | 'dramatic-push';

export type ComicThemeGroup =
  | 'dunia-harta'
  | 'keluarga-hati'
  | 'ibadah-quran'
  | 'sedekah-sosial'
  | 'sabar-ujian'
  | 'hijrah-harapan';

export type SceneVisualGrade =
  | 'auto'
  | 'golden-dawn'
  | 'midnight-noir'
  | 'emerald-serenity'
  | 'crimson-dramatic'
  | 'amber-warm'
  | 'indigo-contemplative';

export interface SceneVisualGradeConfig {
  id: SceneVisualGrade;
  label: string;
  cssFilter: string;
  tintColor: string;
  tintOpacity: number;
}

export const SCENE_VISUAL_GRADES: Record<SceneVisualGrade, SceneVisualGradeConfig> = {
  auto: {
    id: 'auto',
    label: 'Ikuti Mood Utama',
    cssFilter: '',
    tintColor: '',
    tintOpacity: 0,
  },
  'golden-dawn': {
    id: 'golden-dawn',
    label: 'Fajar Emas',
    cssFilter: 'contrast(1.08) saturate(1.14) sepia(0.14)',
    tintColor: '#F5BE5B',
    tintOpacity: 0.14,
  },
  'midnight-noir': {
    id: 'midnight-noir',
    label: 'Noir Malam',
    cssFilter: 'contrast(1.24) saturate(0.58) brightness(0.93)',
    tintColor: '#254266',
    tintOpacity: 0.22,
  },
  'emerald-serenity': {
    id: 'emerald-serenity',
    label: 'Zamrud Tenang',
    cssFilter: 'contrast(1.07) saturate(1.04) hue-rotate(-6deg)',
    tintColor: '#2E7D63',
    tintOpacity: 0.15,
  },
  'crimson-dramatic': {
    id: 'crimson-dramatic',
    label: 'Dramatis Senja',
    cssFilter: 'contrast(1.18) saturate(1.12) sepia(0.18)',
    tintColor: '#9E3A32',
    tintOpacity: 0.16,
  },
  'amber-warm': {
    id: 'amber-warm',
    label: 'Hangat Keluarga',
    cssFilter: 'contrast(1.06) saturate(1.16) sepia(0.16) brightness(1.02)',
    tintColor: '#E09248',
    tintOpacity: 0.14,
  },
  'indigo-contemplative': {
    id: 'indigo-contemplative',
    label: 'Renungan Indigo',
    cssFilter: 'contrast(1.16) saturate(0.84) brightness(0.95)',
    tintColor: '#3B427D',
    tintOpacity: 0.18,
  },
};

export const VALID_SCENE_VISUAL_GRADES: ReadonlySet<string> = new Set<SceneVisualGrade>(
  Object.keys(SCENE_VISUAL_GRADES) as SceneVisualGrade[],
);

export interface MoodPresetConfig {
  id: VisualMoodPreset;
  name: string;
  indonesianTag: string;
  description: string;
  accentHex: string;
  paperColor: string;
  vignetteColor: string;
  cssFilter: string;
  tintColor: string;
  tintOpacity: number;
  weatherEffect: 'dawn-motes' | 'noir-rain' | 'desert-dust';
  promptMoodDirective: string;
  swatchColors: [string, string, string];
}

export const COMIC_STYLE_LOCK =
  'contemporary modern-day urban life setting, modern graphic novel / detailed comic book art, crisp black ink outlines, intricate cross-hatching, subtle halftone dots, strictly faceless framing (shot from behind, silhouette, or close-up hands only, no visible faces, no speech bubbles), 9:16 vertical';

export const VISUAL_MOOD_PRESETS: Record<VisualMoodPreset, MoodPresetConfig> = {
  'warm-dawn-hope': {
    id: 'warm-dawn-hope',
    name: 'Warm Dawn City',
    indonesianTag: 'Fajar Kota Modern',
    description:
      'Cahaya matahari pagi keemasan di atas gedung modern, garis tinta komik tajam, dan nuansa harapan penuh ketenangan.',
    accentHex: '#D4A853',
    paperColor: '#F5EAD4',
    vignetteColor: 'rgba(18, 13, 8, 0.42)',
    cssFilter: 'contrast(1.07) saturate(1.1) sepia(0.1)',
    tintColor: '#F5B856',
    tintOpacity: 0.11,
    weatherEffect: 'dawn-motes',
    promptMoodDirective:
      'warm modern city dawn sunrise lighting, golden amber sunbeams over glass skyscrapers, crisp morning air, deep slate ink shadows',
    swatchColors: ['#1C273A', '#D4A853', '#F5EAD4'],
  },
  'noir-rain-reflection': {
    id: 'noir-rain-reflection',
    name: 'Noir Rain Reflection',
    indonesianTag: 'Hujan Kota Noir',
    description:
      'Kontras tinta hitam pekat, rintik hujan komik di jalanan kota modern, pantulan lampu neon, dan refleksi mendalam.',
    accentHex: '#8FB5D6',
    paperColor: '#DCE2EA',
    vignetteColor: 'rgba(7, 11, 20, 0.56)',
    cssFilter: 'contrast(1.22) saturate(0.55) brightness(0.94)',
    tintColor: '#2B4C73',
    tintOpacity: 0.2,
    weatherEffect: 'noir-rain',
    promptMoodDirective:
      'moody contemporary graphic-novel noir lighting, rain-slicked city street reflections, high-contrast ink shadows, cool midnight steel blue with warm streetlamp highlights',
    swatchColors: ['#0F1724', '#507294', '#DCE2EA'],
  },
  'desert-journey': {
    id: 'desert-journey',
    name: 'Golden Urban Dusk',
    indonesianTag: 'Senja Metropolitan',
    description:
      'Langit senja jingga-keemasan di cakrawala metropolitan, kabut hangat sore hari, dan bayangan panjang langkah masa kini.',
    accentHex: '#D98948',
    paperColor: '#F0DEC2',
    vignetteColor: 'rgba(28, 15, 7, 0.44)',
    cssFilter: 'contrast(1.1) saturate(1.14) sepia(0.2)',
    tintColor: '#D97B38',
    tintOpacity: 0.14,
    weatherEffect: 'desert-dust',
    promptMoodDirective:
      'sweeping golden sunset lighting over a contemporary metropolis, warm amber and burnt-orange twilight haze, dramatic comic ink shadows',
    swatchColors: ['#3B2314', '#D98948', '#F0DEC2'],
  },
};

export const VALID_MOOD_PRESETS: ReadonlySet<string> = new Set(
  Object.keys(VISUAL_MOOD_PRESETS),
);

export const VALID_KEN_BURNS_MOTIONS: ReadonlySet<string> = new Set<KenBurnsMotion>([
  'zoom-in',
  'zoom-out',
  'pan-left',
  'pan-right',
  'tilt-up',
  'dramatic-push',
]);

export const KEN_BURNS_LABELS: Record<KenBurnsMotion, string> = {
  'zoom-in': 'Slow Zoom In',
  'zoom-out': 'Wide Reveal Pull',
  'pan-left': 'Lateral Drift Left',
  'pan-right': 'Lateral Drift Right',
  'tilt-up': 'Horizon Tilt Up',
  'dramatic-push': 'Dramatic Push-In',
};

export const THEME_GROUP_LABELS: Record<ComicThemeGroup, string> = {
  'dunia-harta': 'Muhasabah Dunia & Harta',
  'keluarga-hati': 'Keluarga & Birrul Walidain',
  'ibadah-quran': 'Ibadah, Shalat & Al-Qur’an',
  'sedekah-sosial': 'Sedekah, Rezeki & Berbagi',
  'sabar-ujian': 'Sabar, Ujian & Tawakal',
  'hijrah-harapan': 'Hijrah, Syukur & Harapan',
};

const THEME_GROUP_KEYWORDS: Record<ComicThemeGroup, string[]> = {
  'keluarga-hati': [
    'orang tua',
    'ibu',
    'ayah',
    'bapak',
    'mama',
    'papa',
    'keluarga',
    'rumah tangga',
    'suami',
    'istri',
    'anak',
    'nikah',
    'menikah',
    'berbakti',
    'birrul walidain',
    'silaturahmi',
    'kasih sayang',
    'durhaka',
    'bunda',
  ],
  'ibadah-quran': [
    'shalat',
    'sholat',
    'salat',
    'tahajud',
    'subuh',
    'sujud',
    'masjid',
    'quran',
    'al-quran',
    "qur'an",
    'tilawah',
    'ayat',
    'zikir',
    'dzikir',
    'taubat',
    'tobat',
    'istighfar',
    'ampunan',
    'dosa',
    'ibadah',
    'iman',
    'takwa',
    'puasa',
    'ramadhan',
  ],
  'sedekah-sosial': [
    'sedekah',
    'shodaqoh',
    'infaq',
    'infak',
    'zakat',
    'berbagi',
    'membantu',
    'bantu',
    'tolong',
    'fakir',
    'miskin',
    'yatim',
    'berkah',
    'dermawan',
    'memberi',
    'peduli',
    'sosial',
    'tetangga',
    'rezeki',
  ],
  'sabar-ujian': [
    'sabar',
    'ujian',
    'cobaan',
    'musibah',
    'badai',
    'masalah',
    'kesulitan',
    'tawakal',
    'ikhlas',
    'bangkit',
    'tabah',
    'luka',
    'sakit',
    'sedih',
    'gelisah',
    'kecewa',
    'gagal',
    'air mata',
    'menangis',
  ],
  'hijrah-harapan': [
    'hijrah',
    'berubah',
    'perubahan',
    'syukur',
    'bersyukur',
    'nikmat',
    'jalan lurus',
    'hidayah',
    'masa depan',
    'langkah baru',
    'pemuda',
    'semangat',
    'harapan',
    'optimis',
    'akhirat',
    'surga',
    'doa',
  ],
  'dunia-harta': [
    'dunia',
    'harta',
    'uang',
    'kaya',
    'kekayaan',
    'brankas',
    'menimbun',
    'menumpuk',
    'gemerlap',
    'tipu daya',
    'ambisi',
    'kerja',
    'karir',
    'kantor',
    'mati',
    'kematian',
    'fana',
    'umur',
    'waktu',
  ],
};

export interface ComicPanelAsset {
  key: string;
  label: string;
  imageSrc: string;
  themeGroup: ComicThemeGroup;
  framingNote: string;
  defaultMotion: KenBurnsMotion;
  defaultGrade: SceneVisualGrade;
  recommendedMood: VisualMoodPreset;
  keywords: string[];
}

export const COMIC_PANEL_CATALOG: ComicPanelAsset[] = [
  {
    key: 'modern-city-mirage',
    label: 'Balkon Gedung & Gemerlap Kota Modern',
    imageSrc: '/assets/comic-panels/modern-city-mirage.jpg',
    themeGroup: 'dunia-harta',
    framingNote: 'Back-view hoodie & city skyline',
    defaultMotion: 'dramatic-push',
    defaultGrade: 'amber-warm',
    recommendedMood: 'desert-journey',
    keywords: [
      'dunia',
      'tipu',
      'gemerlap',
      'kota',
      'metropolitan',
      'neon',
      'ilusi',
      'hati-hati',
      'fana',
      'city',
      'modern',
    ],
  },
  {
    key: 'modern-office-hustle',
    label: 'Meja Kantor Modern & Fajar Masjid',
    imageSrc: '/assets/comic-panels/modern-office-hustle.jpg',
    themeGroup: 'dunia-harta',
    framingNote: 'Back-view desk, laptop & sunrise mosque',
    defaultMotion: 'zoom-in',
    defaultGrade: 'golden-dawn',
    recommendedMood: 'warm-dawn-hope',
    keywords: [
      'kerja',
      'bekerja',
      'kantor',
      'karir',
      'ambisi',
      'laptop',
      'pekerjaan',
      'bisnis',
      'nafkah',
      'office',
      'work',
      'hustle',
    ],
  },
  {
    key: 'modern-watch-hands',
    label: 'Tangan, Jam Modern & Timer Smartphone',
    imageSrc: '/assets/comic-panels/modern-watch-hands.jpg',
    themeGroup: 'dunia-harta',
    framingNote: 'Close-up hands only with watch & phone',
    defaultMotion: 'zoom-in',
    defaultGrade: 'amber-warm',
    recommendedMood: 'warm-dawn-hope',
    keywords: [
      'waktu',
      'sebentar',
      'singgah',
      'jam',
      'umur',
      'usia',
      'singkat',
      'kesempatan',
      'smartphone',
      'hp',
      'lalai',
      'time',
      'brief',
      'watch',
    ],
  },
  {
    key: 'noir-vault',
    label: 'Brankas Baja & Menara Finansial',
    imageSrc: '/assets/comic-panels/noir-vault.jpg',
    themeGroup: 'dunia-harta',
    framingNote: 'Back-view silhouette before vault',
    defaultMotion: 'tilt-up',
    defaultGrade: 'crimson-dramatic',
    recommendedMood: 'noir-rain-reflection',
    keywords: [
      'harta',
      'uang',
      'brankas',
      'menumpuk',
      'menimbun',
      'kaya',
      'bank',
      'aset',
      'serakah',
      'riba',
      'vault',
      'wealth',
      'greed',
    ],
  },
  {
    key: 'modern-departure-station',
    label: 'Jembatan Kota Hujan & Kepergian',
    imageSrc: '/assets/comic-panels/modern-departure-station.jpg',
    themeGroup: 'dunia-harta',
    framingNote: 'Back-view walking away on urban skybridge',
    defaultMotion: 'zoom-out',
    defaultGrade: 'midnight-noir',
    recommendedMood: 'noir-rain-reflection',
    keywords: [
      'tinggal',
      'meninggalkan',
      'pergi',
      'mati',
      'kematian',
      'ajal',
      'kubur',
      'kosong',
      'jembatan',
      'departure',
      'leave',
    ],
  },
  {
    key: 'modern-campus-study',
    label: 'Tangan di Laptop & Buku Kuliah Malam',
    imageSrc: '/assets/comic-panels/modern-campus-study.jpg',
    themeGroup: 'ibadah-quran',
    framingNote: 'Close-up hands only typing at study desk',
    defaultMotion: 'pan-right',
    defaultGrade: 'indigo-contemplative',
    recommendedMood: 'noir-rain-reflection',
    keywords: [
      'ilmu',
      'belajar',
      'sekolah',
      'kuliah',
      'kampus',
      'buku',
      'catatan',
      'laptop',
      'capek',
      'lelah',
      'mahasiswa',
      'study',
      'school',
    ],
  },
  {
    key: 'noir-rain-window',
    label: 'Renungan Jendela Apartemen Hujan',
    imageSrc: '/assets/comic-panels/noir-rain-window.jpg',
    themeGroup: 'sabar-ujian',
    framingNote: 'Back-view silhouette by rainy apartment window',
    defaultMotion: 'pan-left',
    defaultGrade: 'indigo-contemplative',
    recommendedMood: 'noir-rain-reflection',
    keywords: [
      'bawa',
      'bumi',
      'hujan',
      'malam',
      'renung',
      'muhasabah',
      'sedih',
      'gelisah',
      'sepi',
      'galau',
      'apartemen',
      'hati',
      'rain',
      'window',
      'reflection',
    ],
  },
  {
    key: 'modern-rooftop-dawn',
    label: 'Rooftop Masjid Minimalis & Fajar Kota',
    imageSrc: '/assets/comic-panels/modern-rooftop-dawn.jpg',
    themeGroup: 'hijrah-harapan',
    framingNote: 'Back-view standing at modern urban mosque rooftop',
    defaultMotion: 'dramatic-push',
    defaultGrade: 'golden-dawn',
    recommendedMood: 'warm-dawn-hope',
    keywords: [
      'akhirat',
      'tujuan',
      'fajar',
      'cakrawala',
      'abadi',
      'surga',
      'doa',
      'harapan',
      'subuh',
      'horizon',
      'dawn',
    ],
  },
  {
    key: 'modern-family-home',
    label: 'Kehangatan Keluarga & Tangan di Bahu Orang Tua',
    imageSrc: '/assets/comic-panels/modern-family-home.jpg',
    themeGroup: 'keluarga-hati',
    framingNote: 'Back-view comforting hand on parent shoulder at home',
    defaultMotion: 'zoom-in',
    defaultGrade: 'amber-warm',
    recommendedMood: 'warm-dawn-hope',
    keywords: [
      'orang tua',
      'ibu',
      'ayah',
      'bapak',
      'mama',
      'papa',
      'keluarga',
      'rumah',
      'rumah tangga',
      'anak',
      'nikah',
      'menikah',
      'suami',
      'istri',
      'berbakti',
      'birrul walidain',
      'silaturahmi',
      'kasih sayang',
      'sayang',
      'cinta',
      'family',
      'parent',
    ],
  },
  {
    key: 'modern-quran-desk',
    label: 'Tangan di Mushaf Al-Qur’an & Lampu Baca Malam',
    imageSrc: '/assets/comic-panels/modern-quran-desk.jpg',
    themeGroup: 'ibadah-quran',
    framingNote: 'Close-up hands only resting on open Quran & tasbih',
    defaultMotion: 'pan-left',
    defaultGrade: 'emerald-serenity',
    recommendedMood: 'warm-dawn-hope',
    keywords: [
      'quran',
      'al-quran',
      "qur'an",
      'mushaf',
      'ayat',
      'baca',
      'membaca',
      'tilawah',
      'tadabbur',
      'zikir',
      'dzikir',
      'tasbih',
      'doa',
      'tenang',
      'ketenangan',
      'iman',
      'hidayah',
      'sunnah',
      'hadits',
      'scripture',
    ],
  },
  {
    key: 'modern-charity-hands',
    label: 'Tangan Berbagi Makanan & Sedekah di Jalan Kota',
    imageSrc: '/assets/comic-panels/modern-charity-hands.jpg',
    themeGroup: 'sedekah-sosial',
    framingNote: 'Close-up hands only passing warm meal box & gift bag',
    defaultMotion: 'pan-right',
    defaultGrade: 'amber-warm',
    recommendedMood: 'desert-journey',
    keywords: [
      'sedekah',
      'shodaqoh',
      'infaq',
      'infak',
      'zakat',
      'berbagi',
      'bantu',
      'membantu',
      'tolong',
      'fakir',
      'miskin',
      'yatim',
      'rezeki',
      'berkah',
      'barokah',
      'dermawan',
      'memberi',
      'peduli',
      'sesama',
      'charity',
      'giving',
    ],
  },
  {
    key: 'modern-storm-umbrella',
    label: 'Payung di Tengah Hujan Kota & Sinar Mentari',
    imageSrc: '/assets/comic-panels/modern-storm-umbrella.jpg',
    themeGroup: 'sabar-ujian',
    framingNote: 'Back-view person with umbrella facing sunbeams after rain',
    defaultMotion: 'tilt-up',
    defaultGrade: 'midnight-noir',
    recommendedMood: 'noir-rain-reflection',
    keywords: [
      'sabar',
      'ujian',
      'cobaan',
      'musibah',
      'badai',
      'masalah',
      'kesulitan',
      'berat',
      'tawakal',
      'ikhlas',
      'bangkit',
      'kuat',
      'tabah',
      'sakit',
      'luka',
      'kecewa',
      'storm',
      'patience',
      'trial',
    ],
  },
  {
    key: 'modern-mosque-prayer',
    label: 'Sajadah & Cahaya Langit di Masjid Modern Minimalis',
    imageSrc: '/assets/comic-panels/modern-mosque-prayer.jpg',
    themeGroup: 'ibadah-quran',
    framingNote: 'Back-view worshipper standing in sunlit modern mosque',
    defaultMotion: 'zoom-out',
    defaultGrade: 'emerald-serenity',
    recommendedMood: 'warm-dawn-hope',
    keywords: [
      'shalat',
      'sholat',
      'salat',
      'tahajud',
      'sujud',
      'rukuk',
      'taubat',
      'tobat',
      'istighfar',
      'ampunan',
      'ampun',
      'dosa',
      'masjid',
      'ibadah',
      'allah',
      'tuhan',
      'takwa',
      'khusyuk',
      'prayer',
      'mosque',
    ],
  },
  {
    key: 'modern-hijrah-dawn-path',
    label: 'Langkah Pagi di Jalur Kayu Pesisir & Bukit Fajar',
    imageSrc: '/assets/comic-panels/modern-hijrah-dawn-path.jpg',
    themeGroup: 'hijrah-harapan',
    framingNote: 'Back-view young adult walking scenic sunrise promenade',
    defaultMotion: 'dramatic-push',
    defaultGrade: 'golden-dawn',
    recommendedMood: 'warm-dawn-hope',
    keywords: [
      'hijrah',
      'berubah',
      'perubahan',
      'syukur',
      'bersyukur',
      'nikmat',
      'jalan',
      'lurus',
      'masa depan',
      'langkah',
      'baru',
      'pemuda',
      'semangat',
      'optimis',
      'perjalanan',
      'baik',
      'kebaikan',
      'journey',
      'path',
    ],
  },
];

export const SAFE_COMIC_PANEL_RE =
  /^(\/assets\/comic-panels\/[a-z0-9-]+\.(jpg|jpeg|png|webp)|\/uploads\/images\/[a-f0-9-]{36}\.(jpg|jpeg|png|webp))$/;

export function hashTextSeed(text: string): number {
  let hash = 2166136261;
  const cleaned = text.trim().toLowerCase();
  for (let i = 0; i < cleaned.length; i++) {
    hash ^= cleaned.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return Math.abs(hash >>> 0);
}

export function getComicPanelByKey(key: string | undefined): ComicPanelAsset | undefined {
  if (!key) return undefined;
  return COMIC_PANEL_CATALOG.find((p) => p.key === key);
}

export function getComicPanelBySrc(src: string | undefined): ComicPanelAsset | undefined {
  if (!src) return undefined;
  return COMIC_PANEL_CATALOG.find((p) => p.imageSrc === src);
}

export function detectLectureTheme(text: string): {
  group: ComicThemeGroup;
  label: string;
} {
  const haystack = text.toLowerCase();
  const groups = Object.keys(THEME_GROUP_KEYWORDS) as ComicThemeGroup[];
  let bestGroup: ComicThemeGroup = 'hijrah-harapan';
  let bestScore = -1;

  for (const group of groups) {
    let score = 0;
    for (const kw of THEME_GROUP_KEYWORDS[group]) {
      if (haystack.includes(kw)) {
        // Multi-word phrases carry higher thematic precision
        score += kw.includes(' ') ? 5 : 3;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestGroup = group;
    }
  }

  if (bestScore <= 0) {
    // Deterministic non-static fallback based on text hash so different untagged audios still vary
    const fallbackOrder: ComicThemeGroup[] = [
      'hijrah-harapan',
      'ibadah-quran',
      'sabar-ujian',
      'keluarga-hati',
      'sedekah-sosial',
      'dunia-harta',
    ];
    bestGroup = fallbackOrder[hashTextSeed(text) % fallbackOrder.length];
  }

  return {
    group: bestGroup,
    label: THEME_GROUP_LABELS[bestGroup],
  };
}

export function pickSceneVisualGrade(
  text: string,
  sceneIndex = 0,
  seed = 0,
): SceneVisualGrade {
  const lower = text.toLowerCase();
  if (/(keluarga|orang tua|ibu|ayah|sedekah|berbagi|kasih|hangat|rumah)/.test(lower)) {
    return 'amber-warm';
  }
  if (/(shalat|sholat|masjid|quran|al-quran|zikir|dzikir|taubat|tenang|sujud|ibadah)/.test(lower)) {
    return 'emerald-serenity';
  }
  if (/(harta|brankas|serakah|dosa|neraka|peringatan|bahaya|tipu)/.test(lower)) {
    return 'crimson-dramatic';
  }
  if (/(hujan|badai|ujian|musibah|mati|kematian|pergi|tinggal)/.test(lower)) {
    return 'midnight-noir';
  }
  if (/(malam|renung|muhasabah|ilmu|belajar|gelisah|sepi|hati)/.test(lower)) {
    return 'indigo-contemplative';
  }
  if (/(fajar|hijrah|harapan|syukur|akhirat|surga|pagi|doa|bangkit)/.test(lower)) {
    return 'golden-dawn';
  }

  const cycle: SceneVisualGrade[] = [
    'golden-dawn',
    'emerald-serenity',
    'indigo-contemplative',
    'amber-warm',
    'midnight-noir',
    'crimson-dramatic',
  ];
  return cycle[Math.abs(sceneIndex + seed) % cycle.length] ?? 'golden-dawn';
}

export function buildLockedVisualPrompt(
  sceneConcept: string,
  moodPreset: VisualMoodPreset = 'warm-dawn-hope',
): string {
  const mood = VISUAL_MOOD_PRESETS[moodPreset] ?? VISUAL_MOOD_PRESETS['warm-dawn-hope'];
  const cleanedConcept = sceneConcept.trim().replace(/\.+$/, '');
  const conceptPart = cleanedConcept
    ? `${cleanedConcept}. `
    : 'A contemporary young adult seen strictly from behind overlooking a modern city skyline at sunrise. ';
  return `${conceptPart}${mood.promptMoodDirective}, ${COMIC_STYLE_LOCK}`;
}

export function ensureFacelessComicPrompt(
  rawPrompt: string | undefined,
  sceneConcept: string,
  moodPreset: VisualMoodPreset = 'warm-dawn-hope',
): string {
  const trimmed = (rawPrompt ?? '').trim();
  if (!trimmed) {
    return buildLockedVisualPrompt(sceneConcept, moodPreset);
  }
  const lower = trimmed.toLowerCase();
  const hasLock =
    lower.includes('faceless') &&
    (lower.includes('cross-hatching') || lower.includes('comic book')) &&
    lower.includes('9:16');
  if (hasLock) {
    return trimmed.slice(0, 480);
  }
  return `${trimmed.replace(/\.+$/, '')}, ${COMIC_STYLE_LOCK}`.slice(0, 480);
}

export function matchComicPanelForConcept(params: {
  text: string;
  moodPreset: VisualMoodPreset;
  sceneIndex?: number;
  excludeImageSrc?: string;
  excludeImageSrcs?: ReadonlySet<string>;
  topicContext?: string;
  variationSeed?: number;
}): ComicPanelAsset {
  const haystack = params.text.toLowerCase();
  const topicText = params.topicContext?.trim() || params.text;
  const detectedTheme = detectLectureTheme(topicText);
  const seed =
    (params.variationSeed ?? 0) +
    hashTextSeed(`${topicText}|${params.sceneIndex ?? 0}`);

  const excludedSet = new Set<string>();
  if (params.excludeImageSrc) excludedSet.add(params.excludeImageSrc);
  if (params.excludeImageSrcs) {
    for (const src of params.excludeImageSrcs) excludedSet.add(src);
  }

  const scored = COMIC_PANEL_CATALOG.map((asset, idx) => {
    let score = 0;

    // 1. Direct keyword matches from this scene's transcript & concept
    for (const kw of asset.keywords) {
      if (haystack.includes(kw)) {
        score += kw.includes(' ') ? 7.5 : 5.5;
      }
    }

    // 2. Overall lecture topic / theme group weighting so different audio topics pick distinct panel families
    if (asset.themeGroup === detectedTheme.group) {
      score += 4.0;
    } else if (params.topicContext) {
      const topicLower = params.topicContext.toLowerCase();
      for (const kw of asset.keywords) {
        if (topicLower.includes(kw)) {
          score += 1.2;
          break;
        }
      }
    }

    // 3. Mood alignment bonus
    if (asset.recommendedMood === params.moodPreset) {
      score += 1.0;
    }

    // 4. Hard anti-duplication penalty across the entire video
    if (excludedSet.has(asset.imageSrc)) {
      score -= 1000;
    }

    // 5. Small deterministic variety jitter so untagged/general lines don't repeat the same fixed index
    const tieOrder = (idx * 7 + seed + (params.sceneIndex ?? 0) * 3) % COMIC_PANEL_CATALOG.length;
    return { asset, score, tieOrder };
  });

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.tieOrder - b.tieOrder;
  });

  return scored[0]?.asset ?? COMIC_PANEL_CATALOG[0];
}

export function pickNextKenBurnsMotion(
  current: KenBurnsMotion | undefined,
  seed = 0,
): KenBurnsMotion {
  const list: KenBurnsMotion[] = [
    'zoom-in',
    'dramatic-push',
    'pan-right',
    'tilt-up',
    'zoom-out',
    'pan-left',
  ];
  const filtered = current ? list.filter((m) => m !== current) : list;
  return filtered[Math.abs(seed) % filtered.length] ?? 'zoom-in';
}
