import { BeadSoundMode, SoundscapeId, TrackItem } from '../types/sadhana';
import { getSavedSongBlob } from './storage';

type EngineStateListener = (state: {
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  error: string | null;
}) => void;

class SadhanaAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private analyser: AnalyserNode | null = null;
  private freqBuffer: Uint8Array<ArrayBuffer> | null = null;

  // Built-in synth state
  private synthGain: GainNode | null = null;
  private synthNodes: AudioNode[] = [];
  private synthTimers: number[] = [];
  private activeSoundscape: SoundscapeId | null = null;

  // Optional Tanpura bed overlay when playing an uploaded song
  private bedGain: GainNode | null = null;
  private bedNodes: AudioNode[] = [];
  private bedTimers: number[] = [];
  private bedActive = false;

  // Uploaded song element
  private audioEl: HTMLAudioElement | null = null;
  private mediaSourceConnected = false;
  private currentBlobUrl: string | null = null;

  private isPlaying = false;
  private currentTrack: TrackItem | null = null;
  private volume = 0.72;
  private loop = true;
  private tanpuraBedEnabled = false;
  private tanpuraBedVolume = 0.35;

  private listeners = new Set<EngineStateListener>();
  private synthElapsed = 0;
  private synthTickTimer: number | null = null;
  private onTrackEndedCallback: (() => void) | null = null;

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.volume;

      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 64;
      this.analyser.smoothingTimeConstant = 0.82;
      this.freqBuffer = new Uint8Array(new ArrayBuffer(this.analyser.frequencyBinCount));

      this.masterGain.connect(this.analyser);
      this.analyser.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private ensureAudioEl(): HTMLAudioElement {
    if (!this.audioEl) {
      this.audioEl = new Audio();
      this.audioEl.preload = 'auto';
      this.audioEl.loop = this.loop;
      this.audioEl.volume = this.volume;

      this.audioEl.addEventListener('timeupdate', () => {
        this.emit();
      });
      this.audioEl.addEventListener('loadedmetadata', () => {
        this.emit();
      });
      this.audioEl.addEventListener('ended', () => {
        if (!this.loop) {
          this.isPlaying = false;
          this.stopTanpuraBed();
          this.emit();
          if (this.onTrackEndedCallback) {
            this.onTrackEndedCallback();
          }
        }
      });
      this.audioEl.addEventListener('error', () => {
        this.isPlaying = false;
        this.emit('Could not decode this audio file in your browser.');
      });
    }
    return this.audioEl;
  }

  public subscribe(listener: EngineStateListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  public setOnTrackEnded(cb: (() => void) | null): void {
    this.onTrackEndedCallback = cb;
  }

  private emit(error: string | null = null): void {
    const isUploaded = this.currentTrack?.kind === 'uploaded' && this.audioEl;
    const currentTime = isUploaded ? this.audioEl!.currentTime || 0 : this.synthElapsed;
    const duration = isUploaded
      ? Number.isFinite(this.audioEl!.duration)
        ? this.audioEl!.duration
        : this.currentTrack?.durationSec || 0
      : 0;

    for (const fn of this.listeners) {
      fn({
        isPlaying: this.isPlaying,
        currentTime,
        duration,
        error,
      });
    }
  }

  public setVolume(v: number): void {
    this.volume = Math.max(0, Math.min(1, v));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.04);
    }
    if (this.audioEl) {
      this.audioEl.volume = this.volume;
    }
  }

  public setLoop(loop: boolean): void {
    this.loop = loop;
    if (this.audioEl) {
      this.audioEl.loop = loop;
    }
  }

  public setTanpuraBed(enabled: boolean, bedVolume: number): void {
    this.tanpuraBedEnabled = enabled;
    this.tanpuraBedVolume = Math.max(0, Math.min(1, bedVolume));
    if (this.bedGain && this.ctx) {
      this.bedGain.gain.setTargetAtTime(this.tanpuraBedVolume * 0.45, this.ctx.currentTime, 0.08);
    }
    if (this.isPlaying && this.currentTrack?.kind === 'uploaded') {
      if (enabled && !this.bedActive) {
        this.startTanpuraBed();
      } else if (!enabled && this.bedActive) {
        this.stopTanpuraBed();
      }
    } else if (!enabled && this.bedActive) {
      this.stopTanpuraBed();
    }
  }

  public seek(timeSec: number): void {
    if (this.currentTrack?.kind === 'uploaded' && this.audioEl && Number.isFinite(this.audioEl.duration)) {
      this.audioEl.currentTime = Math.max(0, Math.min(this.audioEl.duration, timeSec));
      this.emit();
    }
  }

  public async playTrack(track: TrackItem): Promise<void> {
    const isSameTrack = this.currentTrack?.id === track.id;
    this.currentTrack = track;

    if (track.kind === 'built-in') {
      this.stopUploadedAudio();
      this.stopTanpuraBed();
      if (!isSameTrack) {
        this.synthElapsed = 0;
      }
      this.startSoundscape(track.soundscapeId || 'tanpura');
      this.isPlaying = true;
      this.emit();
      return;
    }

    // Uploaded track from IndexedDB
    this.stopSoundscape();
    const el = this.ensureAudioEl();

    if (!isSameTrack || !this.currentBlobUrl) {
      const blob = await getSavedSongBlob(track.id);
      if (!blob) {
        this.isPlaying = false;
        this.emit('Saved audio file could not be found in local library.');
        return;
      }
      if (this.currentBlobUrl) {
        URL.revokeObjectURL(this.currentBlobUrl);
      }
      this.currentBlobUrl = URL.createObjectURL(blob);
      el.src = this.currentBlobUrl;
      el.load();
    }

    const ctx = this.ensureContext();
    if (!this.mediaSourceConnected && this.analyser) {
      try {
        const src = ctx.createMediaElementSource(el);
        const uploadedGain = ctx.createGain();
        uploadedGain.gain.value = 1;
        src.connect(uploadedGain);
        uploadedGain.connect(this.masterGain!);
        this.mediaSourceConnected = true;
      } catch {
        // Fallback: HTMLAudioElement plays directly to speakers
      }
    }

    el.loop = this.loop;
    el.volume = this.volume;

    try {
      await el.play();
      this.isPlaying = true;
      if (this.tanpuraBedEnabled) {
        this.startTanpuraBed();
      }
      this.emit();
    } catch {
      this.isPlaying = false;
      this.emit('Playback was blocked. Tap Play again to start.');
    }
  }

  public async togglePlay(track: TrackItem): Promise<void> {
    if (this.isPlaying && this.currentTrack?.id === track.id) {
      this.pause();
    } else {
      await this.playTrack(track);
    }
  }

  public pause(): void {
    this.isPlaying = false;
    this.stopSoundscape();
    this.stopTanpuraBed();
    if (this.audioEl && !this.audioEl.paused) {
      this.audioEl.pause();
    }
    this.emit();
  }

  public stopAll(): void {
    this.pause();
    this.synthElapsed = 0;
    if (this.audioEl) {
      this.audioEl.currentTime = 0;
    }
    this.emit();
  }

  private stopUploadedAudio(): void {
    if (this.audioEl && !this.audioEl.paused) {
      this.audioEl.pause();
    }
  }

  // --- Built-in Meditative Synthesizers ---
  private startSoundscape(id: SoundscapeId): void {
    this.stopSoundscape();
    const ctx = this.ensureContext();
    this.activeSoundscape = id;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.6, ctx.currentTime + 1.2);
    gain.connect(this.masterGain!);
    this.synthGain = gain;

    if (id === 'tanpura') {
      this.buildTanpuraLoop(ctx, gain, this.synthNodes, this.synthTimers);
    } else if (id === 'om_432') {
      this.buildOm432(ctx, gain, this.synthNodes);
    } else if (id === 'bansuri') {
      this.buildBansuriPad(ctx, gain, this.synthNodes, this.synthTimers);
    } else if (id === 'kirtan_harmonium') {
      this.buildKirtanHarmonium(ctx, gain, this.synthNodes, this.synthTimers);
    }

    this.synthTickTimer = window.setInterval(() => {
      if (this.isPlaying && this.activeSoundscape) {
        this.synthElapsed += 1;
        this.emit();
      }
    }, 1000);
  }

  private stopSoundscape(): void {
    if (this.synthTickTimer !== null) {
      clearInterval(this.synthTickTimer);
      this.synthTickTimer = null;
    }
    for (const t of this.synthTimers) {
      clearInterval(t);
      clearTimeout(t);
    }
    this.synthTimers = [];
    for (const n of this.synthNodes) {
      try {
        if ('stop' in n && typeof (n as OscillatorNode).stop === 'function') {
          (n as OscillatorNode).stop();
        }
        n.disconnect();
      } catch {
        // ignore
      }
    }
    this.synthNodes = [];
    if (this.synthGain) {
      try {
        this.synthGain.disconnect();
      } catch {
        // ignore
      }
      this.synthGain = null;
    }
    this.activeSoundscape = null;
  }

  private startTanpuraBed(): void {
    this.stopTanpuraBed();
    const ctx = this.ensureContext();
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.02, this.tanpuraBedVolume * 0.45), ctx.currentTime + 0.8);
    gain.connect(this.masterGain!);
    this.bedGain = gain;
    this.bedActive = true;
    this.buildTanpuraLoop(ctx, gain, this.bedNodes, this.bedTimers);
  }

  private stopTanpuraBed(): void {
    for (const t of this.bedTimers) {
      clearInterval(t);
      clearTimeout(t);
    }
    this.bedTimers = [];
    for (const n of this.bedNodes) {
      try {
        if ('stop' in n && typeof (n as OscillatorNode).stop === 'function') {
          (n as OscillatorNode).stop();
        }
        n.disconnect();
      } catch {
        // ignore
      }
    }
    this.bedNodes = [];
    if (this.bedGain) {
      try {
        this.bedGain.disconnect();
      } catch {
        // ignore
      }
      this.bedGain = null;
    }
    this.bedActive = false;
  }

  private pluckTanpuraString(ctx: AudioContext, dest: AudioNode, freq: number, duration: number): void {
    const now = ctx.currentTime;
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const amp = ctx.createGain();

    osc1.type = 'sawtooth';
    osc1.frequency.setValueAtTime(freq, now);
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 2.001, now); // subtle jawari harmonic shimmer

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(freq * 6.5, now);
    filter.frequency.exponentialRampToValueAtTime(freq * 2.1, now + duration * 0.85);
    filter.Q.value = 2.6;

    amp.gain.setValueAtTime(0.0001, now);
    amp.gain.linearRampToValueAtTime(0.22, now + 0.14);
    amp.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(amp);
    amp.connect(dest);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + duration + 0.05);
    osc2.stop(now + duration + 0.05);
  }

  private buildTanpuraLoop(
    ctx: AudioContext,
    dest: AudioNode,
    nodes: AudioNode[],
    timers: number[]
  ): void {
    // Gentle continuous sub-root pad so there are zero gaps
    const baseSa = 138.59; // C#3
    const subOsc = ctx.createOscillator();
    const subGain = ctx.createGain();
    subOsc.type = 'sine';
    subOsc.frequency.value = baseSa;
    subGain.gain.value = 0.12;
    subOsc.connect(subGain);
    subGain.connect(dest);
    subOsc.start();
    nodes.push(subOsc, subGain);

    // Classic Pa - Sa' - Sa' - Sa cycle
    const cycle = [baseSa * 1.5, baseSa * 2, baseSa * 2, baseSa];
    let step = 0;

    const triggerNext = () => {
      if (!this.ctx || this.ctx.state !== 'running') return;
      const f = cycle[step % cycle.length];
      this.pluckTanpuraString(ctx, dest, f, 3.8);
      step += 1;
    };

    triggerNext();
    const timer = window.setInterval(triggerNext, 1250);
    timers.push(timer);
  }

  private buildOm432(ctx: AudioContext, dest: AudioNode, nodes: AudioNode[]): void {
    const freqs = [108, 216, 324, 432];
    const gains = [0.22, 0.25, 0.12, 0.08];

    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 0.09; // slow meditative breath wave
    lfoGain.gain.value = 0.18;

    const breathFilter = ctx.createBiquadFilter();
    breathFilter.type = 'lowpass';
    breathFilter.frequency.value = 620;
    breathFilter.Q.value = 1.4;
    breathFilter.connect(dest);

    lfo.connect(lfoGain);
    lfoGain.connect(breathFilter.frequency);
    lfo.start();
    nodes.push(lfo, lfoGain, breathFilter);

    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.value = f;
      g.gain.value = gains[idx];
      osc.connect(g);
      g.connect(breathFilter);
      osc.start();
      nodes.push(osc, g);
    });
  }

  private buildBansuriPad(
    ctx: AudioContext,
    dest: AudioNode,
    nodes: AudioNode[],
    timers: number[]
  ): void {
    // Warm D drone base
    const drone = ctx.createOscillator();
    const droneGain = ctx.createGain();
    drone.type = 'sine';
    drone.frequency.value = 146.83; // D3
    droneGain.gain.value = 0.16;
    drone.connect(droneGain);
    droneGain.connect(dest);
    drone.start();
    nodes.push(drone, droneGain);

    // Pentatonic Bhupali bansuri phrases (D4, E4, F#4, A4, B4, D5)
    const scale = [293.66, 329.63, 369.99, 440.0, 493.88, 587.33];
    let idx = 0;
    const playPhrase = () => {
      if (!this.ctx || this.ctx.state !== 'running') return;
      const now = ctx.currentTime;
      const freq = scale[(idx * 2 + (idx % 3)) % scale.length];
      idx += 1;

      const osc = ctx.createOscillator();
      const vib = ctx.createOscillator();
      const vibGain = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      const amp = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      vib.frequency.value = 4.6;
      vibGain.gain.value = 2.5;
      vib.connect(vibGain);
      vibGain.connect(osc.frequency);

      filter.type = 'lowpass';
      filter.frequency.value = freq * 2.2;

      amp.gain.setValueAtTime(0.0001, now);
      amp.gain.linearRampToValueAtTime(0.18, now + 0.65);
      amp.gain.setValueAtTime(0.16, now + 2.2);
      amp.gain.exponentialRampToValueAtTime(0.0008, now + 3.8);

      osc.connect(filter);
      filter.connect(amp);
      amp.connect(dest);

      osc.start(now);
      vib.start(now);
      osc.stop(now + 3.9);
      vib.stop(now + 3.9);

      // Gentle bronze chime every 3rd phrase
      if (idx % 3 === 0) {
        this.triggerSoftBell(ctx, dest, 880, 0.06, 2.4);
      }
    };

    playPhrase();
    const timer = window.setInterval(playPhrase, 3400);
    timers.push(timer);
  }

  private buildKirtanHarmonium(
    ctx: AudioContext,
    dest: AudioNode,
    nodes: AudioNode[],
    timers: number[]
  ): void {
    // Warm harmonium chord C4 - E4 - G4 - C5 with subtle reed filter
    const chord = [130.81, 261.63, 329.63, 392.0];
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 780;
    filter.connect(dest);
    nodes.push(filter);

    chord.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = idx === 0 ? 'triangle' : 'sawtooth';
      osc.frequency.value = f;
      g.gain.value = idx === 0 ? 0.18 : 0.055;
      osc.connect(g);
      g.connect(filter);
      osc.start();
      nodes.push(osc, g);
    });

    // Soft rhythmic manjira brass shimmer every 1.4s
    let beat = 0;
    const chimeTimer = window.setInterval(() => {
      if (!this.ctx || this.ctx.state !== 'running') return;
      beat += 1;
      const pitch = beat % 2 === 0 ? 1567.98 : 1318.51;
      this.triggerSoftBell(ctx, dest, pitch, 0.045, 0.85);
    }, 1400);
    timers.push(chimeTimer);
  }

  private triggerSoftBell(
    ctx: AudioContext,
    dest: AudioNode,
    freq: number,
    peakGain: number,
    decaySec: number
  ): void {
    const now = ctx.currentTime;
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const amp = ctx.createGain();

    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, now);
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(freq * 2.02, now);

    amp.gain.setValueAtTime(0.0001, now);
    amp.gain.linearRampToValueAtTime(peakGain, now + 0.015);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + decaySec);

    osc1.connect(amp);
    osc2.connect(amp);
    amp.connect(dest);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + decaySec + 0.05);
    osc2.stop(now + decaySec + 0.05);
  }

  // --- Naam Jap Tactile Feedback Sounds ---
  public playBeadSound(mode: BeadSoundMode, malaCompleted: boolean): void {
    if (mode === 'silent' && !malaCompleted) return;
    const ctx = this.ensureContext();
    const now = ctx.currentTime;

    if (malaCompleted) {
      // Resonant Singing Bowl Bell for completing 108 beads
      const partials = [528, 792, 1056];
      partials.forEach((f, i) => {
        const osc = ctx.createOscillator();
        const amp = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, now);
        const peak = i === 0 ? 0.24 : 0.09 / i;
        amp.gain.setValueAtTime(0.0001, now);
        amp.gain.linearRampToValueAtTime(peak, now + 0.02);
        amp.gain.exponentialRampToValueAtTime(0.0001, now + 2.6);
        osc.connect(amp);
        amp.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 2.65);
      });
      return;
    }

    if (mode === 'wood') {
      // Tactile wooden rudraksha bead tap
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const amp = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(340, now);
      osc.frequency.exponentialRampToValueAtTime(140, now + 0.045);

      filter.type = 'bandpass';
      filter.frequency.value = 520;
      filter.Q.value = 2.0;

      amp.gain.setValueAtTime(0.001, now);
      amp.gain.linearRampToValueAtTime(0.22, now + 0.005);
      amp.gain.exponentialRampToValueAtTime(0.0005, now + 0.055);

      osc.connect(filter);
      filter.connect(amp);
      amp.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.06);
    } else if (mode === 'bell') {
      this.triggerSoftBell(ctx, ctx.destination, 987.77, 0.09, 0.35);
    }
  }

  public getVisualizerBars(count = 24): number[] {
    if (!this.isPlaying) {
      return Array.from({ length: count }, () => 0.08);
    }
    if (this.analyser && this.freqBuffer) {
      this.analyser.getByteFrequencyData(this.freqBuffer);
      const bars: number[] = [];
      const len = this.freqBuffer.length;
      let sum = 0;
      for (let i = 0; i < count; i++) {
        const val = this.freqBuffer[i % len] / 255;
        sum += val;
        bars.push(Math.max(0.1, val));
      }
      if (sum > 0.05) return bars;
    }
    // Gentle organic fallback wave when playing HTMLAudioElement without WebAudio CORS node
    const t = Date.now() / 320;
    return Array.from({ length: count }, (_, i) => {
      const wave = 0.35 + 0.25 * Math.sin(t + i * 0.55) + 0.15 * Math.cos(t * 0.7 - i * 0.3);
      return Math.max(0.12, Math.min(0.95, wave));
    });
  }
}

export const audioEngine = new SadhanaAudioEngine();
