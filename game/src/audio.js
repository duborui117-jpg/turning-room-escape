// Soft procedural WebAudio foley for The Turning Room.
// Warm wooden creaks, brass gear detents, chimes, water slosh, cat purr — zero harsh beeps.

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.master = null;
  }

  ensureContext() {
    if (this.muted) return null;
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        try { this.ctx.resume(); } catch {}
      }
      return this.ctx;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.28;
      this.master.connect(this.ctx.destination);
      return this.ctx;
    } catch {
      return null;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(this.muted ? 0 : 0.28, this.ctx.currentTime, 0.04);
    }
    return this.muted;
  }

  /** Warm wooden & brass gimbal creak when rotating the room. */
  playTurnCreak(fast = false) {
    const ctx = this.ensureContext();
    if (!ctx || !this.master) return;
    const now = ctx.currentTime;
    const dur = fast ? 0.34 : 0.52;

    // Low woody resonance
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(fast ? 96 : 78, now);
    osc.frequency.exponentialRampToValueAtTime(fast ? 132 : 104, now + dur * 0.45);
    osc.frequency.exponentialRampToValueAtTime(64, now + dur);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(280, now);
    filter.Q.value = 2.4;

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.32, now + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    osc.start(now);
    osc.stop(now + dur + 0.02);

    // Soft brass gear ratchet clicks
    const clicks = fast ? 5 : 4;
    for (let i = 0; i < clicks; i++) {
      this.scheduleBrassTick(now + 0.05 + i * (dur / (clicks + 1)), 520 + i * 45, 0.07);
    }
  }

  /** Soft brass detent click when room snaps onto 0/90/180/270. */
  playDetent() {
    const ctx = this.ensureContext();
    if (!ctx || !this.master) return;
    const now = ctx.currentTime;
    this.scheduleBrassTick(now, 360, 0.16);
    this.scheduleBrassTick(now + 0.035, 720, 0.08);
  }

  scheduleBrassTick(time, freq, amp) {
    const ctx = this.ctx;
    if (!ctx || !this.master) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, time);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.62, time + 0.065);
    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(amp, time + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.07);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(time);
    osc.stop(time + 0.08);
  }

  /** Warm crystalline chime for picking up an item or finding a clue. */
  playChime(high = false) {
    const ctx = this.ensureContext();
    if (!ctx || !this.master) return;
    const now = ctx.currentTime;
    const notes = high ? [587.33, 880, 1174.66] : [440, 554.37, 659.25];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.055);
      gain.gain.setValueAtTime(0.001, now + idx * 0.055);
      gain.gain.linearRampToValueAtTime(0.14 / (idx + 1), now + idx * 0.055 + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.055 + 0.42);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(now + idx * 0.055);
      osc.stop(now + idx * 0.055 + 0.45);
    });
  }

  /** Mechanical brass bolt sliding open when one of the 3 locks unlocks. */
  playBoltOpen() {
    const ctx = this.ensureContext();
    if (!ctx || !this.master) return;
    const now = ctx.currentTime;
    this.scheduleBrassTick(now, 210, 0.28);
    this.scheduleBrassTick(now + 0.08, 310, 0.22);
    this.scheduleBrassTick(now + 0.16, 493.88, 0.18);
    this.scheduleBrassTick(now + 0.24, 659.25, 0.16);
  }

  /** Soft dull wooden knock when wrong orientation or wrong code. */
  playMismatch() {
    const ctx = this.ensureContext();
    if (!ctx || !this.master) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(165, now);
    osc.frequency.exponentialRampToValueAtTime(118, now + 0.16);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.22, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  /** Soft keypad button click or dial tick. */
  playKeyTap(pitchOffset = 0) {
    const ctx = this.ensureContext();
    if (!ctx || !this.master) return;
    this.scheduleBrassTick(ctx.currentTime, 480 + pitchOffset * 28, 0.11);
  }

  /** Gentle cat chirp / purr when relocating or fed. */
  playCatChirp(happy = false) {
    const ctx = this.ensureContext();
    if (!ctx || !this.master) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(happy ? 420 : 540, now);
    osc.frequency.exponentialRampToValueAtTime(happy ? 620 : 380, now + 0.18);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.24);
  }

  /** Soft parchment rustle for opening Clue Folio or Atlas. */
  playPaper() {
    const ctx = this.ensureContext();
    if (!ctx || !this.master) return;
    const now = ctx.currentTime;
    const len = Math.floor(ctx.sampleRate * 0.12);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / len) * 0.3;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1400;
    filter.Q.value = 1.2;
    const gain = ctx.createGain();
    gain.gain.value = 0.22;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start(now);
  }

  /** Warm golden dawn chord upon escaping the room. */
  playDawnChord() {
    const ctx = this.ensureContext();
    if (!ctx || !this.master) return;
    const now = ctx.currentTime;
    const chord = [261.63, 329.63, 392.0, 493.88, 587.33];
    chord.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.07);
      gain.gain.setValueAtTime(0.001, now + i * 0.07);
      gain.gain.linearRampToValueAtTime(0.12, now + i * 0.07 + 0.12);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.07 + 1.5);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(now + i * 0.07);
      osc.stop(now + i * 0.07 + 1.6);
    });
  }
}

export const sound = new SoundEngine();
