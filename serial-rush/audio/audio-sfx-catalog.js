'use strict';
// Named sound-effect recipes. Depends only on AudioFX low-level tone/noise primitives.
const AudioSfxCatalog = {
  shoot(audio) {
    audio.tone({ f: 660 + Math.random() * 70, f2: 270, type: 'triangle', dur: 0.105, vol: 0.105 });
    audio.tone({ f: 1320, f2: 920, dur: 0.06, vol: 0.035 });
  },

  hit(audio) {
    audio.noise({ dur: 0.055, vol: 0.13, type: 'bandpass', f: 3100, slide: 760, at: 0.001 });
    audio.tone({ f: 290 + Math.random() * 55, f2: 90, type: 'triangle', dur: 0.075, vol: 0.145, at: 0.001 });
  },

  crit(audio) {
    audio.noise({ dur: 0.095, vol: 0.17, type: 'bandpass', f: 4300, slide: 1100, at: 0.001 });
    audio.tone({ f: 380, f2: 72, type: 'triangle', dur: 0.14, vol: 0.2, at: 0.001 });
    audio.tone({ f: 1175, f2: 880, dur: 0.2, vol: 0.105, when: 0.016 });
  },

  dash(audio) {
    audio.noise({ dur: 0.24, vol: 0.24, type: 'bandpass', f: 4200, slide: 190, q: 0.7, at: 0.035 });
    audio.tone({ f: 145, f2: 620, type: 'triangle', dur: 0.16, vol: 0.12, at: 0.025 });
  },

  block(audio) {
    audio.tone({ f: 587, type: 'triangle', dur: 0.22, vol: 0.13 });
    audio.tone({ f: 1175, dur: 0.28, vol: 0.095, when: 0.025 });
  },

  enemyDie(audio) {
    audio.tone({ f: 200 + Math.random() * 60, f2: 50, dur: 0.22, vol: 0.19 });
    audio.noise({ dur: 0.16, vol: 0.15, type: 'lowpass', f: 1800, slide: 140 });
  },

  gem(audio, streak) {
    const scale = [587.33, 698.46, 783.99, 880, 1046.5, 1174.7, 1396.9, 1568];
    audio.tone({ f: scale[streak % 8], dur: 0.13, vol: 0.065 });
  },

  levelup(audio) {
    const seq = [587.33, 880, 1174.66, 1479.98, 1760];
    seq.forEach((f, i) => audio.tone({ f, type: 'triangle', dur: 0.38, vol: 0.15, when: i * 0.065 }));
    audio.tone({ f: 293.66, dur: 0.72, vol: 0.2 });
    audio.noise({ dur: 0.48, vol: 0.045, type: 'highpass', f: 4000, when: 0.1 });
  },

  hurt(audio) {
    audio.noise({ dur: 0.2, vol: 0.31, type: 'lowpass', f: 3100, slide: 200, at: 0.001 });
    audio.tone({ f: 190, f2: 43, type: 'sawtooth', dur: 0.28, vol: 0.2, at: 0.002 });
    audio.tone({ f: 125, f2: 42, dur: 0.42, vol: 0.36 });
    audio.tone({ f: 92, f2: 47, dur: 0.28, vol: 0.24, when: 0.145 });
  },

  nova(audio) {
    audio.noise({ dur: 0.4, vol: 0.16, type: 'lowpass', f: 300, slide: 3500 });
    audio.tone({ f: 105, f2: 880, type: 'triangle', dur: 0.36, vol: 0.16, at: 0.04 });
  },

  lightning(audio) {
    audio.noise({ dur: 0.14, vol: 0.17, type: 'highpass', f: 1500 });
    audio.noise({ dur: 0.15, vol: 0.12, type: 'bandpass', f: 3400, slide: 600, when: 0.045 });
    audio.tone({ f: 1680, f2: 145, type: 'sawtooth', dur: 0.1, vol: 0.085 });
  },

  laser(audio) {
    audio.tone({ f: 1175, f2: 235, type: 'triangle', dur: 0.24, vol: 0.14 });
    audio.tone({ f: 1760, f2: 350, dur: 0.26, vol: 0.075, when: 0.018 });
  },

  missile(audio) {
    audio.noise({ dur: 0.24, vol: 0.18, type: 'bandpass', f: 550, slide: 3200, q: 1, at: 0.043 });
    audio.tone({ f: 175, f2: 440, type: 'triangle', dur: 0.19, vol: 0.115 });
  },

  boom(audio) {
    audio.tone({ f: 120, f2: 35, type: 'sine', dur: 0.35, vol: 0.26 });
    audio.noise({ dur: 0.3, vol: 0.16, type: 'lowpass', f: 900, slide: 120 });
  },

  pickup(audio) {
    [880, 1318.5].forEach((f, i) => audio.tone({ f, type: 'sine', dur: 0.12, vol: 0.12, when: i * 0.07 }));
  },

  chest(audio) {
    [659.25, 783.99, 987.77, 1318.5].forEach((f, i) => audio.tone({ f, type: 'square', dur: 0.16, vol: 0.09, when: i * 0.09 }));
  },

  bossWarn(audio) {
    for (let i = 0; i < 3; i++) {
      audio.tone({ f: 147, f2: 110, type: 'sawtooth', dur: 0.36, vol: 0.115, when: i * 0.42 });
      audio.tone({ f: 220, f2: 208, type: 'triangle', dur: 0.46, vol: 0.17, when: i * 0.42 });
    }
  },

  uiClick(audio) {
    audio.tone({ f: 700, f2: 1000, type: 'sine', dur: 0.06, vol: 0.1 });
  },

  death(audio) {
    [392, 311.1, 261.6, 196].forEach((f, i) => audio.tone({ f, type: 'triangle', dur: 0.4, vol: 0.16, when: i * 0.21 }));
  },

  win(audio) {
    [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5, 1318.5].forEach((f, i) =>
      audio.tone({ f, type: 'triangle', dur: 0.3, vol: 0.15, when: i * 0.13 }));
  },
};
