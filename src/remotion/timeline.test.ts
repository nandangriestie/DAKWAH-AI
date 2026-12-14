import test from 'node:test';
import assert from 'node:assert/strict';
import {
  VIDEO_FPS,
  VIDEO_WIDTH,
  VIDEO_HEIGHT,
  VIDEO_DURATION_IN_FRAMES,
  SCENES,
  SUBTITLES,
  getActiveScene,
  getActiveSubtitle,
  getAudioEnergyAtFrame,
  formatTimecode,
  generateSrtContent,
} from './timeline';

test('video format matches Facebook Reels and TikTok 9:16 specification', () => {
  assert.equal(VIDEO_WIDTH, 1080);
  assert.equal(VIDEO_HEIGHT, 1920);
  assert.equal(VIDEO_FPS, 30);
  assert.equal(VIDEO_DURATION_IN_FRAMES, 1800);
  assert.equal(VIDEO_WIDTH / VIDEO_HEIGHT, 9 / 16);
});

test('all 8 scenes tile frames 0 to 1800 contiguously with zero gaps or overlaps', () => {
  assert.equal(SCENES.length, 8);
  assert.equal(SCENES[0].startFrame, 0);
  assert.equal(SCENES[SCENES.length - 1].endFrame, VIDEO_DURATION_IN_FRAMES);

  for (let i = 0; i < SCENES.length; i++) {
    const s = SCENES[i];
    assert.ok(s.durationFrames > 0, `Scene ${s.id} must have positive duration`);
    assert.equal(s.endFrame - s.startFrame, s.durationFrames);
    if (i > 0) {
      assert.equal(
        s.startFrame,
        SCENES[i - 1].endFrame,
        `Scene ${s.id} must start immediately where ${SCENES[i - 1].id} ends`,
      );
    }
  }
});

test('all 25 subtitle cues are monotonically ordered and within video bounds', () => {
  assert.equal(SUBTITLES.length, 25);
  for (let i = 0; i < SUBTITLES.length; i++) {
    const cue = SUBTITLES[i];
    assert.ok(cue.text.trim().length > 0);
    assert.ok(cue.startFrame >= 0);
    assert.ok(cue.endFrame <= VIDEO_DURATION_IN_FRAMES);
    assert.ok(cue.endFrame > cue.startFrame);
    if (i > 0) {
      assert.ok(
        cue.startFrame >= SUBTITLES[i - 1].endFrame,
        `Subtitle ${cue.id} overlaps previous subtitle`,
      );
    }
  }
});

test('getActiveScene and getActiveSubtitle resolve boundary frames accurately', () => {
  assert.equal(getActiveScene(0).id, 'mirage-warning');
  assert.equal(getActiveScene(204).id, 'work-not-ambition');
  assert.equal(getActiveScene(543).id, 'hoarding-vault');
  assert.equal(getActiveScene(1799).id, 'closing-reflection');

  assert.equal(getActiveSubtitle(0), null);
  assert.equal(getActiveSubtitle(45)?.text, 'Hati-hati dengan dunia ini.');
  assert.equal(getActiveSubtitle(780)?.text, 'Dia taruh di brankas,');
  assert.equal(getActiveSubtitle(1410)?.text, 'Selama-lamanya kau tinggalkan di muka bumi.');
  assert.equal(getActiveSubtitle(1740)?.text, 'kemudian pergi meninggalkan dunia.');
});

test('audio energy envelope returns deterministic values bounded in [0, 1]', () => {
  for (let f = 0; f < VIDEO_DURATION_IN_FRAMES; f += 60) {
    const e = getAudioEnergyAtFrame(f);
    assert.ok(e >= 0 && e <= 1, `Energy at frame ${f} out of bounds: ${e}`);
  }
  // Speech is strong around 5.0s (frame 150) and silent around 0.1s (frame 3)
  assert.ok(getAudioEnergyAtFrame(150) > getAudioEnergyAtFrame(3));
});

test('timecode and SRT formatter produce valid output', () => {
  assert.equal(formatTimecode(0), '00:00');
  assert.equal(formatTimecode(900), '00:30');
  assert.equal(formatTimecode(1800), '01:00');

  const srt = generateSrtContent();
  assert.ok(srt.includes('00:00:01,000 --> 00:00:02,700'));
  assert.ok(srt.includes('Hati-hati dengan dunia ini.'));
  assert.ok(srt.includes('kemudian pergi meninggalkan dunia.'));
});
