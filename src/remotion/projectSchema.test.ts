import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  COMIC_PANEL_CATALOG,
  SAFE_COMIC_PANEL_RE,
  applyUploadedImageAssignments,
  buildAutoTimelineFromSpeech,
  buildLockedVisualPrompt,
  computeProjectRenderFingerprint,
  computeSceneFrameBounds,
  createDefaultProject,
  detectLectureTheme,
  generateProjectSrt,
  matchComicPanelForConcept,
  normalizeSyncedScriptAndScenes,
  normalizeVisualSyncResult,
  shouldAutoRenderOnStage4,
  syncSceneTranscriptToSubtitles,
  syncSubtitlesToSceneTranscripts,
  validateMatchUploadedImagesPayload,
  validateRegenerateScenePayload,
  validateRenderPayload,
  validateSyncScriptPayload,
  validateVisualSyncPayload,
} from './projectSchema';

test('default project initializes cleanly with 8 modern scenes and 25 synced subtitles', () => {
  const project = createDefaultProject();
  assert.equal(project.aspect, 'reels');
  assert.equal(project.moodPreset, 'warm-dawn-hope');
  assert.equal(project.durationInFrames, 1800);
  assert.equal(project.scenes.length, 8);
  assert.equal(project.subtitles.length, 25);
  assert.equal(project.audioEnvelope.length, 1800);
  assert.equal(project.needsScriptSync, false);
  assert.equal(project.needsVisualSync, false);
  for (const scene of project.scenes) {
    assert.ok(scene.transcript && scene.transcript.length > 5);
    assert.ok(scene.sceneConcept && scene.sceneConcept.length > 5);
    assert.ok(scene.visualPrompt && scene.visualPrompt.includes('strictly faceless framing'));
    assert.ok(scene.visualPrompt && scene.visualPrompt.includes('contemporary modern-day'));
    assert.ok(scene.panelImageSrc && scene.panelImageSrc.startsWith('/assets/comic-panels/'));
  }
});

test('computeSceneFrameBounds produces contiguous zero-gap frames', () => {
  const project = createDefaultProject();
  const bounded = computeSceneFrameBounds(project.scenes, project.durationInFrames, project.fps);
  assert.equal(bounded[0].startFrame, 0);
  assert.equal(bounded[bounded.length - 1].endFrame, 1800);
  for (let i = 1; i < bounded.length; i++) {
    assert.equal(bounded[i].startFrame, bounded[i - 1].endFrame);
  }
});

test('buildAutoTimelineFromSpeech creates synced scenes and subtitle cues from detected speech', () => {
  const result = buildAutoTimelineFromSpeech(24, [
    { startSec: 0.5, endSec: 4.2 },
    { startSec: 5.0, endSec: 9.8 },
    { startSec: 12.1, endSec: 18.4 },
  ]);
  assert.ok(result.scenes.length >= 3);
  assert.equal(result.scenes[0].startSec, 0);
  assert.equal(result.scenes[result.scenes.length - 1].endSec, 24);
  assert.equal(result.subtitles.length, 3);
  assert.equal(result.subtitles[0].startSec, 0.5);
  assert.equal(result.subtitles[2].endSec, 18.4);
});

test('normalizeSyncedScriptAndScenes clamps bounds, resolves overlaps, validates visualType, and covers full duration', () => {
  const result = normalizeSyncedScriptAndScenes(
    [
      { startSec: 4.0, endSec: 7.5, text: 'Kedua dengan overlap', emphasisWord: 'overlap' },
      { startSec: 0.4, endSec: 4.8, text: 'Pertama mulai cepat', emphasisWord: 'cepat' },
      { startSec: 8.0, endSec: 25.0, text: 'Ketiga melewati durasi', emphasisWord: 'tidak-ada' },
    ],
    [
      { title: 'Pembuka', visualType: 'invalid-type', startSec: 0.5, endSec: 5.0 },
      { title: 'Penutup', visualType: 'closing-reflection', startSec: 5.0, endSec: 12.0 },
    ],
    10.0,
    [
      { startSec: 0.4, endSec: 4.2 },
      { startSec: 4.4, endSec: 9.8 },
    ],
  );

  assert.equal(result.subtitles.length, 3);
  assert.equal(result.subtitles[0].text, 'Pertama mulai cepat');
  assert.equal(result.subtitles[0].emphasisWord, 'cepat');
  assert.ok(result.subtitles[0].endSec <= result.subtitles[1].startSec);
  assert.equal(result.subtitles[2].endSec, 10.0);
  assert.equal(result.subtitles[2].emphasisWord, undefined);

  assert.equal(result.scenes.length, 2);
  assert.equal(result.scenes[0].startSec, 0);
  assert.equal(result.scenes[0].visualType, 'mirage-warning');
  assert.equal(result.scenes[0].endSec, result.scenes[1].startSec);
  assert.equal(result.scenes[1].endSec, 10.0);
  assert.equal(result.scenes[1].visualType, 'closing-reflection');
  assert.ok(result.scenes[0].panelImageSrc);
  assert.notEqual(result.scenes[0].panelImageSrc, result.scenes[1].panelImageSrc);
});

test('normalizeSyncedScriptAndScenes snaps untimed spoken lines onto detected speechSegments', () => {
  const result = normalizeSyncedScriptAndScenes(
    [
      { text: 'Kalimat satu dari audio' },
      { text: 'Kalimat dua dari audio' },
    ],
    [],
    12.0,
    [
      { startSec: 1.0, endSec: 5.2 },
      { startSec: 6.1, endSec: 10.8 },
    ],
  );
  assert.equal(result.subtitles.length, 2);
  assert.equal(result.subtitles[0].startSec, 1.0);
  assert.equal(result.subtitles[0].endSec, 5.2);
  assert.equal(result.subtitles[1].startSec, 6.1);
  assert.equal(result.subtitles[1].endSec, 10.8);
  assert.ok(result.scenes.length >= 2);
});

test('validateSyncScriptPayload enforces safe audio path allowlist and rejects traversal', () => {
  const okRes = validateSyncScriptPayload({
    audioSrc: '/uploads/123e4567-e89b-12d3-a456-426614174000.wav',
    durationSec: 15.5,
    moodPreset: 'noir-rain-reflection',
    speechSegments: [{ startSec: 0.5, endSec: 4.2 }],
  });
  assert.equal(okRes.ok, true);
  assert.equal(okRes.sanitized?.speechSegments.length, 1);
  assert.equal(okRes.sanitized?.moodPreset, 'noir-rain-reflection');

  const badRes = validateSyncScriptPayload({
    audioSrc: '/uploads/../../etc/passwd',
  });
  assert.equal(badRes.ok, false);
});

test('validateVisualSyncPayload & normalizeVisualSyncResult sanitize script-driven visual directives', () => {
  const check = validateVisualSyncPayload({
    title: 'Menjaga Harapan',
    speaker: '',
    durationSec: 12,
    accentHex: '#4CA98A',
    moodPreset: 'desert-journey',
    scenes: [{ id: 's1', title: 'Langkah Awal', visualType: 'dawn-journey', startSec: 0, endSec: 12, visualNote: '' }],
    subtitles: [{ id: 1, startSec: 0.2, endSec: 5.5, text: 'Setiap langkah kecil membawa kita lebih dekat pada harapan.' }],
  });
  assert.equal(check.ok, true);
  assert.equal(check.sanitized?.subtitles.length, 1);
  assert.equal(check.sanitized?.moodPreset, 'desert-journey');

  const norm = normalizeVisualSyncResult(
    [
      {
        title: 'Langkah Harapan',
        visualType: 'adaptive-story',
        startSec: 0,
        endSec: 6,
        visualNote: 'Siluet tanpa wajah berjalan menuju cahaya fajar',
        headline: 'Langkah Menuju Fajar',
        sublabel: 'HARAPAN BARU',
        mood: 'dawn-hope',
        characterPose: 'walking',
        propMotif: 'sun-horizon',
        panelKey: 'modern-rooftop-dawn',
        kenBurnsMotion: 'pan-right',
      },
      {
        title: 'Fokus Ilmu',
        visualType: 'knowledge-light',
        startSec: 6,
        endSec: 12,
        visualNote: 'Tangan di laptop & buku kuliah malam',
        headline: 'Terus Bertumbuh',
        mood: 'invalid-mood',
        characterPose: 'presenting',
        propMotif: 'books-knowledge',
        panelKey: 'modern-campus-study',
      },
    ],
    '#4CA98A',
    12,
    'desert-journey',
  );
  assert.equal(norm.accentHex, '#4CA98A');
  assert.equal(norm.scenes.length, 2);
  assert.equal(norm.scenes[0].visualType, 'adaptive-story');
  assert.equal(norm.scenes[0].mood, 'dawn-hope');
  assert.equal(norm.scenes[0].propMotif, 'sun-horizon');
  assert.equal(norm.scenes[0].headline, 'Langkah Menuju Fajar');
  assert.equal(norm.scenes[0].panelImageSrc, '/assets/comic-panels/modern-rooftop-dawn.jpg');
  assert.equal(norm.scenes[0].kenBurnsMotion, 'pan-right');
  assert.equal(norm.scenes[1].mood, undefined);
  assert.equal(norm.scenes[1].characterPose, 'presenting');
  assert.equal(norm.scenes[1].endSec, 12);
});

test('validateRenderPayload accepts valid project, strips unsafe panelImageSrc, and rejects unsafe audioSrc paths', () => {
  const valid = validateRenderPayload(createDefaultProject());
  assert.equal(valid.ok, true);
  assert.ok(valid.sanitized);

  const unsafePanel = validateRenderPayload({
    ...createDefaultProject(),
    scenes: [
      {
        ...createDefaultProject().scenes[0],
        panelImageSrc: 'https://evil.example.com/inject.jpg',
      },
    ],
  });
  assert.equal(unsafePanel.ok, true);
  assert.equal(unsafePanel.sanitized?.scenes[0].panelImageSrc, undefined);

  const traversal = validateRenderPayload({
    ...createDefaultProject(),
    audioSrc: '/uploads/../../etc/passwd',
  });
  assert.equal(traversal.ok, false);

  const ssrf = validateRenderPayload({
    ...createDefaultProject(),
    audioSrc: 'http://169.254.169.254/latest/meta-data',
  });
  assert.equal(ssrf.ok, false);

  const emptyTitle = validateRenderPayload({
    ...createDefaultProject(),
    title: '   ',
  });
  assert.equal(emptyTitle.ok, false);
});

test('Dakwah Comic Studio helpers enforce locked faceless prompt, panel rotation, and regenerate validation', () => {
  const prompt = buildLockedVisualPrompt(
    'Rear-view silhouette standing at a wooden mosque doorway at dawn',
    'noir-rain-reflection',
  );
  assert.ok(prompt.includes('strictly faceless framing'));
  assert.ok(prompt.includes('no visible faces, no speech bubbles'));
  assert.ok(prompt.includes('9:16 vertical'));
  assert.ok(prompt.toLowerCase().includes('noir'));

  const first = matchComicPanelForConcept({
    text: 'hujan malam merenung di jendela',
    moodPreset: 'noir-rain-reflection',
  });
  const second = matchComicPanelForConcept({
    text: 'hujan malam merenung di jendela',
    moodPreset: 'noir-rain-reflection',
    excludeImageSrc: first.imageSrc,
  });
  assert.notEqual(first.imageSrc, second.imageSrc);

  const sampleScene = createDefaultProject().scenes[0];
  const regenOk = validateRegenerateScenePayload({
    sceneId: sampleScene.id,
    title: sampleScene.title,
    transcript: sampleScene.transcript,
    sceneConcept: sampleScene.sceneConcept,
    visualPrompt: sampleScene.visualPrompt,
    moodPreset: 'warm-dawn-hope',
    currentPanelSrc: '/assets/comic-panels/modern-city-mirage.jpg',
    currentMotion: 'zoom-in',
    variantSeed: 1,
  });
  assert.equal(regenOk.ok, true);
  assert.equal(regenOk.sanitized?.currentPanelSrc, '/assets/comic-panels/modern-city-mirage.jpg');

  const regenUnsafeCurrent = validateRegenerateScenePayload({
    sceneId: sampleScene.id,
    title: sampleScene.title,
    moodPreset: 'warm-dawn-hope',
    currentPanelSrc: '/../../etc/passwd',
  });
  assert.equal(regenUnsafeCurrent.ok, true);
  assert.equal(regenUnsafeCurrent.sanitized?.currentPanelSrc, undefined);

  const regenInvalid = validateRegenerateScenePayload(null);
  assert.equal(regenInvalid.ok, false);
});

test('generateProjectSrt sorts cues chronologically and formats valid SRT timestamps', () => {
  const srt = generateProjectSrt([
    { id: 2, startSec: 5.2, endSec: 8.5, text: 'Kedua' },
    { id: 1, startSec: 0.8, endSec: 3.1, text: 'Pertama' },
  ]);
  assert.ok(srt.startsWith('1\n00:00:00,800 --> 00:00:03,100\nPertama'));
  assert.ok(srt.includes('2\n00:00:05,200 --> 00:00:08,500\nKedua'));
});

test('computeProjectRenderFingerprint and shouldAutoRenderOnStage4 detect render-relevant edits including moodPreset', () => {
  const base = createDefaultProject();
  const baseFp = computeProjectRenderFingerprint(base);
  const uiOnlyFp = computeProjectRenderFingerprint({
    ...base,
    showSafeZone: !base.showSafeZone,
    needsVisualSync: true,
  });
  assert.equal(baseFp, uiOnlyFp);

  const moodChangedFp = computeProjectRenderFingerprint({
    ...base,
    moodPreset: 'noir-rain-reflection',
  });
  assert.notEqual(baseFp, moodChangedFp);

  const edited = {
    ...base,
    audioSrc: '/uploads/custom-clip.wav',
    subtitles: [{ id: 1, startSec: 0.4, endSec: 3.2, text: 'Naskah baru' }],
  };
  const editedFp = computeProjectRenderFingerprint(edited);
  assert.notEqual(baseFp, editedFp);

  assert.equal(
    shouldAutoRenderOnStage4({
      currentFingerprint: baseFp,
      defaultSampleFingerprint: baseFp,
      renderedFingerprints: new Set(),
      hasBundledSampleRender: true,
    }),
    false,
  );

  assert.equal(
    shouldAutoRenderOnStage4({
      currentFingerprint: editedFp,
      defaultSampleFingerprint: baseFp,
      renderedFingerprints: new Set(),
      hasBundledSampleRender: true,
    }),
    true,
  );

  assert.equal(
    shouldAutoRenderOnStage4({
      currentFingerprint: editedFp,
      defaultSampleFingerprint: baseFp,
      renderedFingerprints: new Set([editedFp]),
      hasBundledSampleRender: true,
    }),
    false,
  );
});

test('syncSceneTranscriptToSubtitles and syncSubtitlesToSceneTranscripts keep storyboard captions and timed subtitles synchronized', () => {
  const project = createDefaultProject();
  const updatedSubs = syncSceneTranscriptToSubtitles(
    project.scenes,
    project.subtitles,
    0,
    'Waspadalah terhadap gemerlap dunia modern ini. Jangan sampai hati kita lalai.',
  );
  // Original timestamps for scene 0 cues (1.0-2.7 and 4.4-6.4) must remain untouched
  assert.equal(updatedSubs[0].startSec, 1.0);
  assert.equal(updatedSubs[0].endSec, 2.7);
  assert.equal(updatedSubs[1].startSec, 4.4);
  assert.equal(updatedSubs[1].endSec, 6.4);
  const combined = `${updatedSubs[0].text} ${updatedSubs[1].text}`;
  assert.equal(
    combined,
    'Waspadalah terhadap gemerlap dunia modern ini. Jangan sampai hati kita lalai.',
  );

  // Reverse sync back into scene.transcript matches exactly
  const resyncedScenes = syncSubtitlesToSceneTranscripts(project.scenes, updatedSubs);
  assert.equal(
    resyncedScenes[0].transcript,
    'Waspadalah terhadap gemerlap dunia modern ini. Jangan sampai hati kita lalai.',
  );
});

test('all 14 modern comic panels exist on disk and different audio themes receive distinct zero-duplicate image sets', () => {
  assert.equal(COMIC_PANEL_CATALOG.length, 14);
  const publicDir = path.resolve(process.cwd(), 'public');
  for (const panel of COMIC_PANEL_CATALOG) {
    const filePath = path.join(publicDir, panel.imageSrc.replace(/^\//, ''));
    assert.ok(fs.existsSync(filePath), `Missing panel asset on disk: ${panel.imageSrc}`);
  }

  assert.equal(detectLectureTheme('Berbakti kepada orang tua dan menjaga kasih sayang ibu ayah').group, 'keluarga-hati');
  assert.equal(detectLectureTheme('Keutamaan shalat tahajud, taubat, dan tilawah Al-Quran').group, 'ibadah-quran');
  assert.equal(detectLectureTheme('Keajaiban sedekah dan berbagi rezeki kepada fakir miskin').group, 'sedekah-sosial');
  assert.equal(detectLectureTheme('Sabar menghadapi ujian musibah dan badai kehidupan').group, 'sabar-ujian');
  assert.equal(detectLectureTheme('Langkah hijrah pemuda dan bersyukur atas nikmat Allah').group, 'hijrah-harapan');
  assert.equal(detectLectureTheme('Hati-hati dengan gemerlap harta dunia dan menimbun kekayaan').group, 'dunia-harta');

  // Different audio topics on upload must get different primary panels and zero duplicates across 8 scenes
  const familyTimeline = buildAutoTimelineFromSpeech(52, [], 'warm-dawn-hope', 'Berbakti Kepada Orang Tua Ibu Ayah');
  const charityTimeline = buildAutoTimelineFromSpeech(52, [], 'warm-dawn-hope', 'Keajaiban Sedekah Berbagi Rezeki');
  const prayerTimeline = buildAutoTimelineFromSpeech(52, [], 'warm-dawn-hope', 'Khusyuk Shalat dan Membaca Al-Quran');
  const patienceTimeline = buildAutoTimelineFromSpeech(52, [], 'noir-rain-reflection', 'Sabar Menghadapi Ujian Musibah');

  assert.equal(familyTimeline.scenes[0].panelImageSrc, '/assets/comic-panels/modern-family-home.jpg');
  assert.equal(charityTimeline.scenes[0].panelImageSrc, '/assets/comic-panels/modern-charity-hands.jpg');
  assert.ok(
    prayerTimeline.scenes[0].panelImageSrc === '/assets/comic-panels/modern-mosque-prayer.jpg' ||
      prayerTimeline.scenes[0].panelImageSrc === '/assets/comic-panels/modern-quran-desk.jpg',
  );
  assert.equal(patienceTimeline.scenes[0].panelImageSrc, '/assets/comic-panels/modern-storm-umbrella.jpg');

  // Strictly unique panel images across all scenes of an 8-scene generation
  for (const tl of [familyTimeline, charityTimeline, prayerTimeline, patienceTimeline]) {
    const imgs = tl.scenes.map((s) => s.panelImageSrc);
    assert.equal(new Set(imgs).size, imgs.length, 'Scenes should not duplicate panel images');
  }

  // Even if AI returns duplicate panelKey across 8 scenes, normalizeSyncedScriptAndScenes deduplicates project-wide
  const deduped = normalizeSyncedScriptAndScenes(
    [
      { startSec: 0, endSec: 6, text: 'Berbakti kepada ibu dan ayah di rumah' },
      { startSec: 6, endSec: 12, text: 'Bersedekah membantu sesama dengan ikhlas' },
      { startSec: 12, endSec: 18, text: 'Menjaga shalat di masjid dengan khusyuk' },
      { startSec: 18, endSec: 24, text: 'Membaca Al-Quran agar hati tenang' },
      { startSec: 24, endSec: 30, text: 'Sabar saat ujian dan badai hidup datang' },
      { startSec: 30, endSec: 36, text: 'Melangkah hijrah menuju masa depan lebih baik' },
      { startSec: 36, endSec: 42, text: 'Menuntut ilmu di kampus dengan sungguh-sungguh' },
      { startSec: 42, endSec: 48, text: 'Mengingat akhirat di waktu fajar' },
    ],
    Array.from({ length: 8 }, (_, idx) => ({
      title: `Adegan ${idx + 1}`,
      visualType: 'adaptive-story',
      startSec: idx * 6,
      endSec: (idx + 1) * 6,
      panelKey: 'modern-city-mirage', // intentionally duplicated by AI
    })),
    48,
    [],
    'warm-dawn-hope',
    'Keluarga, Sedekah, Shalat, Sabar dan Hijrah',
  );
  const dedupedImgs = deduped.scenes.map((s) => s.panelImageSrc);
  assert.equal(new Set(dedupedImgs).size, 8, 'All 8 scenes must receive unique panels');

  const regenWithUsed = validateRegenerateScenePayload({
    sceneId: 'scene-1',
    title: 'Keluarga',
    moodPreset: 'warm-dawn-hope',
    currentPanelSrc: '/assets/comic-panels/modern-family-home.jpg',
    usedPanelSrcs: [
      '/assets/comic-panels/modern-quran-desk.jpg',
      'https://evil.example/bad.jpg',
    ],
    topicContext: 'Kajian Keluarga Modern',
    variantSeed: 2,
  });
  assert.equal(regenWithUsed.ok, true);
  assert.deepEqual(regenWithUsed.sanitized?.usedPanelSrcs, [
    '/assets/comic-panels/modern-quran-desk.jpg',
  ]);
  assert.equal(regenWithUsed.sanitized?.topicContext, 'Kajian Keluarga Modern');
});

test('SAFE_COMIC_PANEL_RE, validateMatchUploadedImagesPayload, and applyUploadedImageAssignments handle custom user images safely', () => {
  const validUpload1 = '/uploads/images/123e4567-e89b-12d3-a456-426614174000.jpg';
  const validUpload2 = '/uploads/images/223e4567-e89b-12d3-a456-426614174001.png';
  const validUpload3 = '/uploads/images/323e4567-e89b-12d3-a456-426614174002.webp';

  assert.equal(SAFE_COMIC_PANEL_RE.test(validUpload1), true);
  assert.equal(SAFE_COMIC_PANEL_RE.test(validUpload2), true);
  assert.equal(SAFE_COMIC_PANEL_RE.test(validUpload3), true);
  assert.equal(SAFE_COMIC_PANEL_RE.test('/uploads/images/../../etc/passwd'), false);
  assert.equal(SAFE_COMIC_PANEL_RE.test('/uploads/images/123e4567-e89b-12d3-a456-426614174000.svg'), false);
  assert.equal(SAFE_COMIC_PANEL_RE.test('https://evil.example/a.jpg'), false);

  const project = createDefaultProject();
  // validateRenderPayload must preserve valid uploaded panelImageSrc
  const renderWithUpload = validateRenderPayload({
    ...project,
    scenes: project.scenes.map((s, idx) =>
      idx === 0 ? { ...s, panelImageSrc: validUpload1 } : s,
    ),
  });
  assert.equal(renderWithUpload.ok, true);
  assert.equal(renderWithUpload.sanitized?.scenes[0].panelImageSrc, validUpload1);

  // validateMatchUploadedImagesPayload strips invalid paths and rejects empty valid lists
  const emptyCheck = validateMatchUploadedImagesPayload({
    title: 'Test',
    moodPreset: 'warm-dawn-hope',
    uploadedImages: [{ id: 'x', imageSrc: 'https://evil.example/x.jpg', filename: 'x.jpg' }],
    scenes: project.scenes,
    subtitles: project.subtitles,
  });
  assert.equal(emptyCheck.ok, false);

  const validCheck = validateMatchUploadedImagesPayload({
    title: 'Kajian Modern',
    moodPreset: 'noir-rain-reflection',
    uploadedImages: [
      { id: 'img-1', imageSrc: validUpload1, filename: 'kota.jpg' },
      { id: 'img-2', imageSrc: validUpload2, filename: 'masjid.png' },
      { id: 'img-bad', imageSrc: '/uploads/images/../../bad.png', filename: 'bad.png' },
    ],
    scenes: project.scenes.slice(0, 4),
    subtitles: project.subtitles.slice(0, 6),
  });
  assert.equal(validCheck.ok, true);
  assert.equal(validCheck.sanitized?.uploadedImages.length, 2);

  // applyUploadedImageAssignments maps 1-based AI assignments, avoids consecutive repeats when >=2 images exist, and varies flipX on reuse
  const uploaded = [
    { id: 'u1', imageSrc: validUpload1, filename: 'hujan.jpg', caption: 'Jalan hujan malam' },
    { id: 'u2', imageSrc: validUpload2, filename: 'masjid.png', caption: 'Masjid fajar' },
  ];
  const assigned = applyUploadedImageAssignments(
    project.scenes.slice(0, 4),
    uploaded,
    [
      { sceneIndex: 1, imageIndex: 1, reason: 'Cocok dengan pembuka', kenBurnsMotion: 'zoom-in', sceneGrade: 'midnight-noir', focalX: 0.45, focalY: 0.42 },
      // Intentionally assign image 1 back-to-back to verify anti-repeat logic
      { sceneIndex: 2, imageIndex: 1, reason: 'Duplikat berturut-turut', kenBurnsMotion: 'pan-right', sceneGrade: 'amber-warm' },
      { sceneIndex: 3, imageIndex: 2, reason: 'Suasana tenang', kenBurnsMotion: 'tilt-up', sceneGrade: 'emerald-serenity' },
      // Omit scene 4 to verify fallback least-used distribution
    ],
    'warm-dawn-hope',
  );

  assert.equal(assigned.length, 4);
  assert.equal(assigned[0].panelImageSrc, validUpload1);
  assert.equal(assigned[0].kenBurnsMotion, 'zoom-in');
  assert.equal(assigned[0].sceneGrade, 'midnight-noir');
  assert.equal(assigned[0].focalX, 0.45);
  assert.equal(assigned[0].flipX, false);
  // Scene 2 must avoid back-to-back repeat with Scene 1
  assert.equal(assigned[1].panelImageSrc, validUpload2);
  // Scene 3 must avoid back-to-back repeat with Scene 2
  assert.equal(assigned[2].panelImageSrc, validUpload1);
  // Reuse of validUpload1 on Scene 3 sets flipX for visual variety
  assert.equal(assigned[2].flipX, true);
  // Scene 4 falls back cleanly without repeating Scene 3
  assert.equal(assigned[3].panelImageSrc, validUpload2);
});


