'use strict';
// Background music step sequencer.
/* ----- 배경 음악: 스텝 시퀀서 ----- */
const Music = {
  graph: null, playing: false, step: 0, nextTime: 0, timer: null,
  bpm: 120, intensity: 1,
  // D단조 여덟 마디. 8분음표 선율의 0은 쉼표.
  chords: [
    [50, 53, 57, 64], [46, 53, 57, 62], [43, 50, 58, 65], [45, 52, 55, 61],
    [50, 53, 57, 65], [48, 52, 55, 62], [46, 53, 57, 62], [45, 52, 55, 61],
  ],
  melody: [
    [81, 0, 77, 76, 74, 0, 0, 69], [72, 0, 74, 0, 77, 0, 76, 0],
    [74, 0, 70, 69, 67, 0, 74, 0], [73, 0, 76, 0, 81, 0, 0, 0],
    [86, 0, 81, 79, 77, 0, 76, 74], [79, 0, 76, 0, 72, 0, 74, 0],
    [77, 0, 74, 72, 70, 0, 69, 67], [69, 0, 73, 0, 76, 0, 79, 76],
  ],
  init(graph) { this.graph = graph; },
  midi(n) { return 440 * Math.pow(2, (n - 69) / 12); },
  start() {
    if ((Game.test && (Game.test.headless || Game.test.noFx)) || !this.graph || !this.graph.ac || this.playing) return;
    this.playing = true; this.step = 0;
    this.nextTime = this.graph.ac.currentTime + 0.08;
    this.timer = setInterval(() => this.tick(), 40);
  },
  stop() { this.playing = false; if (this.timer) clearInterval(this.timer); this.timer = null; },
  tick() {
    if (!this.playing) return;
    const ac = this.graph.ac, spb = 60 / this.bpm, s16 = spb / 4;
    if (ac.state !== 'running' || !this.graph.master.gain.value || (Game.test && (Game.test.headless || Game.test.noFx))) return;
    // 백그라운드 스로틀/일시정지 후 밀린 음표를 몰아서 재생하지 않도록 점프
    if (this.nextTime < ac.currentTime - 0.05) this.nextTime = ac.currentTime + 0.05;
    while (this.nextTime < ac.currentTime + 0.18) {
      this.schedule(this.step, this.nextTime);
      this.nextTime += s16;
      this.step = (this.step + 1) % (this.chords.length * 16);
    }
  },
  inst(f, type, t0, dur, vol, fLp, echo = false) {
    const ac = this.graph.ac;
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.value = f;
    let node = o;
    if (fLp) { const flt = ac.createBiquadFilter(); flt.type = 'lowpass'; flt.frequency.value = fLp; o.connect(flt); node = flt; }
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    node.connect(g); g.connect(this.graph.musGain);
    if (echo) g.connect(this.graph.delay);
    o.start(t0); o.stop(t0 + dur + 0.05);
  },
  kick(t0) {
    const ac = this.graph.ac, o = ac.createOscillator(), g = ac.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(150, t0); o.frequency.exponentialRampToValueAtTime(40, t0 + 0.16);
    g.gain.setValueAtTime(0.5, t0); g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.22);
    o.connect(g); g.connect(this.graph.musGain); o.start(t0); o.stop(t0 + 0.3);
  },
  noiseHit(t0, dur, vol, f, type) {
    const ac = this.graph.ac;
    const src = ac.createBufferSource(); src.buffer = this.graph.noiseBuffer || this.graph._noiseBuf;
    const flt = ac.createBiquadFilter(); flt.type = type || 'highpass'; flt.frequency.value = f;
    const g = ac.createGain();
    g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(flt); flt.connect(g); g.connect(this.graph.musGain);
    src.start(t0); src.stop(t0 + dur + 0.02);
  },
  schedule(step, t0) {
    const bar = step >> 4, beat = step % 16, s16 = 15 / this.bpm;
    const chord = this.chords[bar], root = chord[0];
    const selecting = Game.state === 'levelup';
    const boss = !selecting && Game.boss && Game.boss.hp > 0;
    const crowded = Game.combo >= 10 || (Game.enemies && Game.enemies.length >= 32);
    const lvl = boss ? 3 : Math.max(this.intensity, crowded ? 2 : 1);
    if (beat === 0) {
      for (const n of chord) this.inst(this.midi(n), 'triangle', t0, s16 * 21, 0.074);
    }
    if (beat % 2 === 0) {
      const note = this.melody[bar][beat >> 1];
      if (note) this.inst(this.midi(note), 'sine', t0, s16 * 5, selecting ? 0.07 : 0.115, null, true);
    }
    if (selecting) return;

    if (beat === 0 || beat === 8 || (lvl >= 2 && beat === 6) || (lvl >= 3 && beat === 14)) this.kick(t0);
    if (lvl >= 2 && beat % 4 === 2) this.noiseHit(t0, 0.055, 0.055, 6100);
    if (lvl >= 2 && beat % 8 === 4) this.noiseHit(t0, 0.15, 0.155, 1650, 'bandpass');
    if (beat % 4 === 0 || (lvl >= 2 && beat % 8 === 6)) {
      const bass = root + (beat % 8 === 6 ? 7 : 0);
      this.inst(this.midi(bass - 12), 'sawtooth', t0, s16 * 3.2, 0.19, 310 + lvl * 110);
    }
    if (lvl >= 2 && beat % 4 === 3) {
      this.inst(this.midi(chord[beat >> 2] + 12), 'triangle', t0, s16 * 2, 0.09, null, true);
    }
    if (lvl >= 3 && beat % 4 === 1) {
      this.inst(this.midi(root + 12), 'square', t0, s16 * 1.6, 0.055, 820);
    }
    if (boss && (beat === 0 || beat === 10)) {
      this.inst(this.midi(root + 7), 'sawtooth', t0, s16 * 7, 0.13, 580);
      this.noiseHit(t0, 0.33, 0.22, 900, 'lowpass');
    }
  },
};
