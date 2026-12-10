// Procedural Web Audio soundscape for Scale
// - Muted by default, never autoplays without explicit user toggle
// - Ambient drone crossfades harmonic pitch per planet
// - Subtle tactile UI tick and automatic ducking when voice-over plays

const PLANET_FREQUENCIES: Record<string, number> = {
  sun: 65.41,     // C2 warm solar hum
  mercury: 146.83, // D3 crisp metallic
  venus: 110.0,   // A2 dense warm
  earth: 130.81,  // C3 serene major
  mars: 98.0,     // G2 dusty fifth
  jupiter: 55.0,  // A1 deep giant resonance
  saturn: 82.41,  // E2 crystalline ring shimmer
  uranus: 164.81, // E3 glassy ice
  neptune: 73.42, // D2 distant abyss
};

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private panner: StereoPannerNode | null = null;
  private droneGain: GainNode | null = null;
  private osc1: OscillatorNode | null = null;
  private osc2: OscillatorNode | null = null;
  private oscSub: OscillatorNode | null = null;
  private filter: BiquadFilterNode | null = null;
  private whooshGain: GainNode | null = null;
  private whooshFilter: BiquadFilterNode | null = null;
  private analyser: AnalyserNode | null = null;
  private levelBuffer: Uint8Array<ArrayBuffer> | null = null;
  private currentSlug = 'sun';
  private arpTimer: ReturnType<typeof setInterval> | null = null;
  private arpStep = 0;
  private enabled = false;
  private isSpeaking = false;
  private masterVolume = 1;
  private lastHoverAt = 0;
  private lastClickAt = 0;
  private lastNotchAt = 0;

  private ensureContext() {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0;

      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 64;
      this.levelBuffer = new Uint8Array(new ArrayBuffer(this.analyser.frequencyBinCount));
      this.masterGain.connect(this.analyser);

      if (typeof this.ctx.createStereoPanner === 'function') {
        this.panner = this.ctx.createStereoPanner();
        this.panner.pan.value = 0;
        this.analyser.connect(this.panner);
        this.panner.connect(this.ctx.destination);
      } else {
        this.analyser.connect(this.ctx.destination);
      }

      // Subtle filtered pink-ish noise channel modulated by scroll warp velocity
      const bufSize = this.ctx.sampleRate * 2;
      const noiseBuf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      let b0 = 0;
      for (let i = 0; i < bufSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.94 * b0 + white * 0.06;
        data[i] = b0 * 1.8;
      }
      const noiseSrc = this.ctx.createBufferSource();
      noiseSrc.buffer = noiseBuf;
      noiseSrc.loop = true;

      this.whooshFilter = this.ctx.createBiquadFilter();
      this.whooshFilter.type = 'bandpass';
      this.whooshFilter.frequency.value = 180;
      this.whooshFilter.Q.value = 1.6;

      this.whooshGain = this.ctx.createGain();
      this.whooshGain.gain.value = 0;

      noiseSrc.connect(this.whooshFilter);
      this.whooshFilter.connect(this.whooshGain);
      this.whooshGain.connect(this.masterGain);
      noiseSrc.start();

      this.droneGain = this.ctx.createGain();
      this.droneGain.gain.value = 0.14;

      this.filter = this.ctx.createBiquadFilter();
      this.filter.type = 'lowpass';
      this.filter.frequency.value = 280;
      this.filter.Q.value = 1.4;

      this.osc1 = this.ctx.createOscillator();
      this.osc1.type = 'sine';
      this.osc1.frequency.value = 65.41;

      this.osc2 = this.ctx.createOscillator();
      this.osc2.type = 'triangle';
      this.osc2.frequency.value = 98.0; // fifth harmonic

      const osc2Gain = this.ctx.createGain();
      osc2Gain.gain.value = 0.25;

      this.oscSub = this.ctx.createOscillator();
      this.oscSub.type = 'sine';
      this.oscSub.frequency.value = 32.7;

      const subGain = this.ctx.createGain();
      subGain.gain.value = 0.2;

      this.osc1.connect(this.filter);
      this.osc2.connect(osc2Gain);
      osc2Gain.connect(this.filter);
      this.oscSub.connect(subGain);
      subGain.connect(this.filter);
      this.filter.connect(this.droneGain);
      this.droneGain.connect(this.masterGain);

      this.osc1.start();
      this.osc2.start();
      this.oscSub.start();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public setEnabled(enabled: boolean) {
    this.enabled = enabled;
    if (!enabled) {
      if (this.arpTimer) {
        clearInterval(this.arpTimer);
        this.arpTimer = null;
      }
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.25);
      }
      this.stopNarration();
      return;
    }
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    this.masterGain.gain.setTargetAtTime((this.isSpeaking ? 0.15 : 0.45) * this.masterVolume, ctx.currentTime, 0.4);
    if (!this.arpTimer) {
      this.arpTimer = setInterval(() => this.triggerApolloHarmonic(), 2800);
    }
    this.playSoundUnlockChime();
  }

  public setMasterVolume(vol: number) {
    this.masterVolume = Math.max(0.1, Math.min(1, vol));
    if (this.enabled && this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        (this.isSpeaking ? 0.15 : 0.45) * this.masterVolume,
        this.ctx.currentTime,
        0.15,
      );
    }
  }

  public getMasterVolume(): number {
    return this.masterVolume;
  }

  private tone(
    f0: number,
    f1: number,
    dur: number,
    peak: number,
    type: OscillatorType = 'sine',
    delay = 0,
    attack = 0.02,
  ) {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) osc.frequency.exponentialRampToValueAtTime(f1, t + dur * 0.85);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + dur + 0.04);
  }

  public playSoundUnlockChime() {
    [261.63, 392.0, 587.33].forEach((f, i) =>
      this.tone(f, f, 0.9, 0.055, i === 2 ? 'triangle' : 'sine', i * 0.08, 0.04),
    );
  }

  public playHoverChime() {
    const ts = performance.now();
    if (!this.enabled || ts - this.lastHoverAt < 85) return;
    this.lastHoverAt = ts;
    const f = 1320 + (Math.round(ts) % 5) * 110;
    this.tone(f, f * 1.08, 0.085, 0.02, 'sine', 0, 0.008);
  }

  public playUiClick(variant: 'primary' | 'nav' | 'toggle' = 'nav') {
    const ts = performance.now();
    if (!this.enabled || ts - this.lastClickAt < 40) return;
    this.lastClickAt = ts;
    const base = variant === 'primary' ? 760 : variant === 'toggle' ? 540 : 640;
    this.tone(base, base * 0.72, 0.075, 0.05, 'triangle', 0, 0.005);
    this.tone(base * 1.5, base * 1.58, 0.075, 0.028, 'sine', 0, 0.005);
  }

  public playPhotonLaunch() {
    this.tone(280, 1480, 0.42, 0.075, 'sine', 0, 0.04);
  }

  public playPlanetPass(slug: string) {
    const base = (PLANET_FREQUENCIES[slug] ?? 98) * 4;
    this.tone(base, base, 0.55, 0.055, 'sine', 0, 0.025);
    this.tone(base * 1.5, base * 1.5, 0.55, 0.032, 'sine', 0.04, 0.025);
  }

  public playScrollNotch(au: number) {
    const ts = performance.now();
    if (!this.enabled || ts - this.lastNotchAt < 45) return;
    this.lastNotchAt = ts;
    const freq = 380 + (Math.max(0, Math.min(35, au)) / 35) * 560;
    this.tone(freq, freq, 0.032, 0.035, 'sine', 0, 0.004);
  }

  public playOverlayTransition(open: boolean) {
    this.tone(open ? 220 : 380, open ? 440 : 170, 0.24, 0.05, 'triangle', 0, 0.03);
  }

  public playQuizFeedback(correct: boolean) {
    (correct ? [523.25, 659.25, 783.99] : [293.66, 220.0]).forEach((f, i) =>
      this.tone(f, f, 0.36, 0.065, 'sine', i * 0.075, 0.02),
    );
  }

  public playGravityWellOutcome(outcome: 'launch' | 'escaped' | 'orbit' | 'impact') {
    if (outcome === 'launch') {
      this.tone(180, 720, 0.28, 0.06, 'triangle', 0, 0.015);
    } else if (outcome === 'escaped') {
      [587.33, 880, 1174.66].forEach((f, i) => this.tone(f, f * 1.04, 0.45, 0.05, 'sine', i * 0.06));
    } else if (outcome === 'orbit') {
      this.tone(329.63, 329.63, 0.5, 0.05, 'sine', 0, 0.03);
      this.tone(493.88, 493.88, 0.5, 0.035, 'sine', 0.06, 0.03);
    } else {
      this.tone(140, 58, 0.32, 0.075, 'triangle', 0, 0.01);
    }
  }

  private triggerApolloHarmonic() {
    if (this.isSpeaking) return;
    const ratios = [1, 1.5, 2, 2.25, 3];
    const base = PLANET_FREQUENCIES[this.currentSlug] ?? 98.0;
    const freq = base * 2 * ratios[this.arpStep % ratios.length];
    this.arpStep += 1;
    this.tone(freq, freq, 2.5, 0.024, 'sine', 0, 0.45);
  }

  public getAudioLevel(): number {
    if (!this.enabled || !this.analyser || !this.levelBuffer) return 0;
    this.analyser.getByteTimeDomainData(this.levelBuffer);
    let sum = 0;
    for (let i = 0; i < this.levelBuffer.length; i++) {
      const v = (this.levelBuffer[i] - 128) / 128;
      sum += v * v;
    }
    return Math.min(1, Math.sqrt(sum / this.levelBuffer.length) * 6);
  }

  public setPlanet(slug: string) {
    this.currentSlug = slug;
    if (!this.enabled || !this.ctx || !this.osc1 || !this.osc2 || !this.filter) return;
    const base = PLANET_FREQUENCIES[slug] ?? 98.0;
    const now = this.ctx.currentTime;
    this.osc1.frequency.setTargetAtTime(base, now, 0.9);
    this.osc2.frequency.setTargetAtTime(base * 1.5, now, 0.9);
    this.oscSub?.frequency.setTargetAtTime(base * 0.5, now, 1.1);
    const cutoff = slug === 'saturn' || slug === 'uranus' ? 440 : slug === 'sun' ? 320 : 240;
    this.filter.frequency.setTargetAtTime(cutoff, now, 0.8);
  }

  public setTravelVelocity(speedNorm: number) {
    if (!this.enabled || !this.ctx || !this.filter) return;
    const clamped = Math.max(0, Math.min(1, speedNorm));
    const now = this.ctx.currentTime;
    this.filter.frequency.setTargetAtTime(240 + clamped * 440, now, 0.35);
    if (this.whooshGain && this.whooshFilter) {
      this.whooshGain.gain.setTargetAtTime(clamped * 0.085, now, 0.16);
      this.whooshFilter.frequency.setTargetAtTime(160 + clamped * 620, now, 0.2);
    }
  }

  public setSpatialPan(pan: number) {
    if (!this.enabled || !this.ctx || !this.panner) return;
    const clamped = Math.max(-0.85, Math.min(0.85, pan));
    this.panner.pan.setTargetAtTime(clamped, this.ctx.currentTime, 0.25);
  }

  public playLightPingChirp(distanceAU: number) {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const echoDelay = Math.min(0.65, 0.12 + distanceAU * 0.015);
    [0, echoDelay].forEach((offset, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(idx === 0 ? 1180 : 880, now + offset);
      osc.frequency.exponentialRampToValueAtTime(idx === 0 ? 1420 : 720, now + offset + 0.09);
      g.gain.setValueAtTime(0.0001, now + offset);
      g.gain.linearRampToValueAtTime(idx === 0 ? 0.09 : 0.045, now + offset + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.18);
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(now + offset);
      osc.stop(now + offset + 0.2);
    });
  }

  public playTick(pitch = 660) {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(pitch, now);
    osc.frequency.exponentialRampToValueAtTime(pitch * 0.6, now + 0.045);

    g.gain.setValueAtTime(0.08, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);

    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  public playGoldenRecordChord() {
    if (!this.enabled) {
      this.setEnabled(true);
    }
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    this.masterGain.gain.setTargetAtTime(0.5, ctx.currentTime, 0.2);

    // Warm Bach-inspired resonant major ninth chord + glassy Voyager shimmer overtone
    const freqs = [130.81, 196.0, 246.94, 293.66, 329.63, 523.25];
    const now = ctx.currentTime;
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = idx === freqs.length - 1 ? 'triangle' : 'sine';
      osc.frequency.value = f;
      const peak = idx === freqs.length - 1 ? 0.032 : 0.068;
      g.gain.setValueAtTime(0, now + idx * 0.14);
      g.gain.linearRampToValueAtTime(peak, now + idx * 0.14 + 0.42);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 4.5);
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(now + idx * 0.14);
      osc.stop(now + 4.6);
    });
  }

  public playMagnetospherePulse(slug: string) {
    if (!this.enabled) {
      this.setEnabled(true);
    }
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    this.masterGain.gain.setTargetAtTime(0.5, ctx.currentTime, 0.15);

    const now = ctx.currentTime;
    const base = PLANET_FREQUENCIES[slug] ?? 98.0;
    const isGiant = slug === 'jupiter' || slug === 'saturn' || slug === 'uranus' || slug === 'neptune';

    // Voyager/Cassini plasma radio sweep + resonant bandpass modulation
    const carrier = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const bp = ctx.createBiquadFilter();
    const env = ctx.createGain();

    carrier.type = isGiant ? 'sawtooth' : 'triangle';
    carrier.frequency.setValueAtTime(base * 4.5, now);
    carrier.frequency.exponentialRampToValueAtTime(base * 1.4, now + 2.8);

    lfo.type = 'sine';
    lfo.frequency.value = isGiant ? 5.2 : 2.6;
    lfoGain.gain.value = isGiant ? 48 : 22;

    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(base * 5.0, now);
    bp.frequency.exponentialRampToValueAtTime(base * 2.1, now + 2.8);
    bp.Q.value = isGiant ? 4.2 : 2.8;

    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.11, now + 0.35);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 3.1);

    lfo.connect(lfoGain);
    lfoGain.connect(carrier.frequency);
    carrier.connect(bp);
    bp.connect(env);
    env.connect(this.masterGain);

    lfo.start(now);
    carrier.start(now);
    lfo.stop(now + 3.2);
    carrier.stop(now + 3.2);
  }

  public speakCaption(text: string, onEnd?: () => void) {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      onEnd?.();
      return;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    const voices = window.speechSynthesis.getVoices();
    const preferred = voices.find((v) =>
      /Natural|Google UK|Google US|Samantha|Daniel|Serena|Aria/i.test(v.name) && v.lang.startsWith('en'),
    ) ?? voices.find((v) => v.lang.startsWith('en'));
    if (preferred) {
      utter.voice = preferred;
    }
    utter.rate = 0.94;
    utter.pitch = 0.96;

    this.isSpeaking = true;
    if (this.masterGain && this.ctx && this.enabled) {
      // Duck background drone while voice-over speaks
      this.masterGain.gain.setTargetAtTime(0.12, this.ctx.currentTime, 0.3);
    }

    utter.onend = () => {
      this.isSpeaking = false;
      if (this.masterGain && this.ctx && this.enabled) {
        this.masterGain.gain.setTargetAtTime(0.45, this.ctx.currentTime, 0.5);
      }
      onEnd?.();
    };
    utter.onerror = () => {
      this.isSpeaking = false;
      onEnd?.();
    };
    window.speechSynthesis.speak(utter);
  }

  public stopNarration() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    this.isSpeaking = false;
    if (this.masterGain && this.ctx && this.enabled) {
      this.masterGain.gain.setTargetAtTime(0.45, this.ctx.currentTime, 0.4);
    }
  }
}

export const soundEngine = new SoundEngine();
