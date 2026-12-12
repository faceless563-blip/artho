import type { OnboardingSceneId, OnboardingSceneIndex } from "./onboardingState";

export type OnboardingSfxKind =
  | "reveal"
  | "transition"
  | "income"
  | "expense"
  | "organize"
  | "allocate"
  | "navigate"
  | "complete";

export interface OnboardingVoiceoverConfig {
  /**
   * Optional map of pre-recorded studio English voiceover audio URLs per scene.
   * When absent, voiceover playback stays safely silent and relies on visual captions.
   */
  tracks?: Partial<Record<OnboardingSceneId, string>>;
}

interface MotifSpec {
  /** Arpeggio / felt-piano pattern in Hz (upper-mid registers, never muddy bass buzz) */
  notes: number[];
  stepMs: number;
  maxCutoffHz: number;
  gain: number;
  decaySec: number;
}

// Musical felt-piano / chime motifs matched to each stage's emotional arc
const SCENE_MOTIFS: Record<OnboardingSceneIndex, MotifSpec> = {
  0: {
    // Scene 01: Spacious emerald opening (D4, A4, D5, E5, A4, F#5)
    notes: [293.66, 440.0, 587.33, 659.25, 440.0, 739.99],
    stepMs: 780,
    maxCutoffHz: 1550,
    gain: 0.058,
    decaySec: 1.9,
  },
  1: {
    // Scene 02: Quiet drift / questioning minor suspended (D4, F4, A4, C5, A4, E4)
    notes: [293.66, 349.23, 440.0, 523.25, 440.0, 329.63],
    stepMs: 680,
    maxCutoffHz: 1250,
    gain: 0.052,
    decaySec: 1.45,
  },
  2: {
    // Scene 03: Structured clarity — warm Dmaj9 (D4, F#4, A4, E5, A4, F#4)
    notes: [293.66, 369.99, 440.0, 659.25, 440.0, 369.99],
    stepMs: 600,
    maxCutoffHz: 1850,
    gain: 0.056,
    decaySec: 1.5,
  },
  3: {
    // Scene 04: Goal payoff — ascending hopeful Gmaj7/D (G4, B4, D5, F#5, D5, A4)
    notes: [392.0, 493.88, 587.33, 739.99, 587.33, 440.0],
    stepMs: 620,
    maxCutoffHz: 2050,
    gain: 0.058,
    decaySec: 1.65,
  },
  4: {
    // Scene 05: Calm arrival — settled warm tonic breathing slowly (D4, F#4, A4, D5)
    notes: [293.66, 369.99, 440.0, 587.33],
    stepMs: 1050,
    maxCutoffHz: 1450,
    gain: 0.048,
    decaySec: 2.2,
  },
};

export class OnboardingAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private sfxBus: GainNode | null = null;
  private delayNode: DelayNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private voAudio: HTMLAudioElement | null = null;

  private musicTimerId: number | null = null;
  private motifStep = 0;

  private musicEnabled = false;
  private sfxEnabled = false;
  private voiceoverEnabled = false;
  private currentScene: OnboardingSceneIndex = 0;
  private disposed = false;
  private voiceoverTracks: Partial<Record<OnboardingSceneId, string>>;

  constructor(voiceoverConfig?: OnboardingVoiceoverConfig) {
    this.voiceoverTracks = voiceoverConfig?.tracks ?? {};
  }

  private ensureContext(): AudioContext | null {
    if (this.disposed || typeof window === "undefined") return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      try {
        const ctx = new AudioCtx();
        const master = ctx.createGain();
        master.gain.value = 0.88;
        master.connect(ctx.destination);

        const musicBus = ctx.createGain();
        musicBus.gain.value = this.musicEnabled ? 1 : 0;
        musicBus.connect(master);

        // Warm acoustic room delay return for soft felt-piano tail
        const delay = ctx.createDelay(0.8);
        delay.delayTime.value = 0.34;
        const delayFb = ctx.createGain();
        delayFb.gain.value = 0.28;
        const delayFilter = ctx.createBiquadFilter();
        delayFilter.type = "lowpass";
        delayFilter.frequency.value = 1150;

        delay.connect(delayFilter);
        delayFilter.connect(delayFb);
        delayFb.connect(delay);
        delayFilter.connect(musicBus);

        const sfxBus = ctx.createGain();
        sfxBus.gain.value = this.sfxEnabled ? 1 : 0;
        sfxBus.connect(master);

        // Short filtered noise buffer for silky transition air swells
        const sampleRate = ctx.sampleRate;
        const bufLen = Math.floor(sampleRate * 0.45);
        const noiseBuf = ctx.createBuffer(1, bufLen, sampleRate);
        const ch = noiseBuf.getChannelData(0);
        let b0 = 0;
        let b1 = 0;
        for (let i = 0; i < bufLen; i++) {
          const white = Math.random() * 2 - 1;
          b0 = 0.996 * b0 + white * 0.055;
          b1 = 0.96 * b1 + white * 0.14;
          ch[i] = (b0 + b1) * 0.5;
        }

        this.ctx = ctx;
        this.masterGain = master;
        this.musicBus = musicBus;
        this.sfxBus = sfxBus;
        this.delayNode = delay;
        this.noiseBuffer = noiseBuf;
      } catch {
        return null;
      }
    }

    if (this.ctx.state === "suspended") {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playFeltPianoNote(
    freq: number,
    peakGain: number,
    decaySec: number,
    maxCutoffHz: number,
    whenOffset = 0,
  ): void {
    if (!this.ctx || !this.musicBus || !this.delayNode || this.disposed) return;

    const now = this.ctx.currentTime + whenOffset;
    const oscFund = this.ctx.createOscillator();
    const oscWarm = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const env = this.ctx.createGain();

    // Soft sine fundamental + quiet octave shimmer (zero harsh saw/triangle buzz)
    oscFund.type = "sine";
    oscFund.frequency.setValueAtTime(freq, now);

    oscWarm.type = "sine";
    oscWarm.frequency.setValueAtTime(freq * 2, now);

    const overtoneGain = this.ctx.createGain();
    overtoneGain.gain.setValueAtTime(0.16, now);

    filter.type = "lowpass";
    filter.frequency.setValueAtTime(maxCutoffHz, now);
    filter.frequency.exponentialRampToValueAtTime(
      Math.max(380, freq * 1.35),
      now + decaySec * 0.8,
    );

    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(peakGain, now + 0.028);
    env.gain.exponentialRampToValueAtTime(0.0001, now + decaySec);

    oscFund.connect(filter);
    oscWarm.connect(overtoneGain);
    overtoneGain.connect(filter);
    filter.connect(env);
    env.connect(this.musicBus);
    env.connect(this.delayNode);

    oscFund.start(now);
    oscWarm.start(now);
    oscFund.stop(now + decaySec + 0.05);
    oscWarm.stop(now + decaySec + 0.05);
  }

  private startMotifLoop(): void {
    this.stopMotifLoop();
    if (!this.musicEnabled || this.disposed) return;

    const tickNote = () => {
      if (!this.musicEnabled || this.disposed || document.hidden) return;
      const motif = SCENE_MOTIFS[this.currentScene];
      const freq = motif.notes[this.motifStep % motif.notes.length];
      this.motifStep += 1;
      this.playFeltPianoNote(
        freq,
        motif.gain,
        motif.decaySec,
        motif.maxCutoffHz,
      );
      // Subtle fifth harmonic bloom every 3rd step
      if (this.motifStep % 3 === 1) {
        this.playFeltPianoNote(
          freq * 1.5,
          motif.gain * 0.35,
          motif.decaySec * 0.85,
          motif.maxCutoffHz * 0.9,
          0.08,
        );
      }
      this.musicTimerId = window.setTimeout(tickNote, motif.stepMs);
    };

    // Play opening chord note immediately so user hears musical warmth right away
    tickNote();
  }

  private stopMotifLoop(): void {
    if (this.musicTimerId !== null) {
      window.clearTimeout(this.musicTimerId);
      this.musicTimerId = null;
    }
  }

  public setMusicEnabled(enabled: boolean): void {
    this.musicEnabled = enabled;
    if (enabled) {
      const ctx = this.ensureContext();
      if (!ctx || !this.musicBus) return;
      const now = ctx.currentTime;
      this.musicBus.gain.cancelScheduledValues(now);
      this.musicBus.gain.setTargetAtTime(1, now, 0.12);
      this.startMotifLoop();
    } else {
      this.stopMotifLoop();
      if (this.ctx && this.musicBus) {
        const now = this.ctx.currentTime;
        this.musicBus.gain.cancelScheduledValues(now);
        this.musicBus.gain.setTargetAtTime(0, now, 0.16);
      }
    }
  }

  public setSfxEnabled(enabled: boolean): void {
    this.sfxEnabled = enabled;
    if (enabled) {
      const ctx = this.ensureContext();
      if (!ctx || !this.sfxBus) return;
      const now = ctx.currentTime;
      this.sfxBus.gain.cancelScheduledValues(now);
      this.sfxBus.gain.setTargetAtTime(1, now, 0.05);
    } else if (this.ctx && this.sfxBus) {
      const now = this.ctx.currentTime;
      this.sfxBus.gain.cancelScheduledValues(now);
      this.sfxBus.gain.setTargetAtTime(0, now, 0.08);
    }
  }

  public setVoiceoverEnabled(
    enabled: boolean,
    sceneId?: OnboardingSceneId,
  ): void {
    this.voiceoverEnabled = enabled;
    if (!enabled) {
      this.stopVoiceover();
      return;
    }
    if (sceneId) {
      this.playSceneVoiceover(sceneId);
    }
  }

  public onSceneChange(
    sceneIndex: OnboardingSceneIndex,
    sceneId: OnboardingSceneId,
  ): void {
    const changed = this.currentScene !== sceneIndex;
    this.currentScene = sceneIndex;
    this.motifStep = 0;

    if (changed && this.musicEnabled && !this.disposed) {
      this.startMotifLoop();
    }
    if (changed && this.sfxEnabled && !this.disposed) {
      this.playSfx("transition");
    }
    if (this.voiceoverEnabled) {
      this.playSceneVoiceover(sceneId);
    }
  }

  public playSceneVoiceover(sceneId: OnboardingSceneId): void {
    this.stopVoiceover();
    if (!this.voiceoverEnabled || typeof window === "undefined") return;
    const trackUrl = this.voiceoverTracks[sceneId];
    if (!trackUrl) {
      return;
    }
    try {
      const audio = new Audio(trackUrl);
      audio.volume = 0.9;
      this.voAudio = audio;
      void audio.play().catch(() => {});
    } catch {
      // Ignore audio playback rejections cleanly
    }
  }

  public stopVoiceover(): void {
    if (this.voAudio) {
      try {
        this.voAudio.pause();
        this.voAudio.currentTime = 0;
      } catch {
        // ignore
      }
      this.voAudio = null;
    }
  }

  public playSfx(kind: OnboardingSfxKind): void {
    if (!this.sfxEnabled || this.disposed) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxBus) return;

    const now = ctx.currentTime;

    const playChime = (
      freqStart: number,
      freqEnd: number,
      durationSec: number,
      peakGain: number,
      delaySec = 0,
    ) => {
      const t0 = now + delaySec;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freqStart, t0);
      if (freqEnd !== freqStart) {
        osc.frequency.exponentialRampToValueAtTime(freqEnd, t0 + durationSec);
      }

      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(peakGain, t0 + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + durationSec);

      osc.connect(gain);
      gain.connect(this.sfxBus!);
      osc.start(t0);
      osc.stop(t0 + durationSec + 0.03);
    };

    const playAirWhoosh = (
      freqFrom: number,
      freqTo: number,
      durationSec: number,
      peakGain: number,
    ) => {
      if (!this.noiseBuffer) return;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.Q.value = 1.4;
      filter.frequency.setValueAtTime(freqFrom, now);
      filter.frequency.exponentialRampToValueAtTime(freqTo, now + durationSec);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(peakGain, now + durationSec * 0.35);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxBus!);
      src.start(now);
      src.stop(now + durationSec + 0.02);
    };

    switch (kind) {
      case "reveal":
        playAirWhoosh(360, 1100, 0.36, 0.032);
        playChime(587.33, 587.33, 0.75, 0.036, 0.04);
        playChime(880.0, 880.0, 0.85, 0.026, 0.14);
        break;
      case "transition":
        playAirWhoosh(420, 1380, 0.28, 0.028);
        playChime(739.99, 880.0, 0.32, 0.02, 0.05);
        break;
      case "income":
        playChime(587.33, 587.33, 0.35, 0.04, 0);
        playChime(880.0, 880.0, 0.45, 0.035, 0.08);
        break;
      case "expense":
        // Soft marimba-style descending tap (subtle, tactile)
        playChime(523.25, 440.0, 0.12, 0.026, 0);
        break;
      case "organize":
        playAirWhoosh(380, 1450, 0.32, 0.026);
        playChime(587.33, 587.33, 0.42, 0.032, 0);
        playChime(739.99, 739.99, 0.48, 0.03, 0.06);
        playChime(880.0, 880.0, 0.56, 0.026, 0.12);
        break;
      case "allocate":
        playChime(659.25, 659.25, 0.32, 0.034, 0);
        playChime(880.0, 880.0, 0.4, 0.034, 0.07);
        playChime(1174.66, 1174.66, 0.5, 0.024, 0.14);
        break;
      case "navigate":
        playChime(784.0, 698.46, 0.05, 0.018, 0);
        break;
      case "complete":
        playAirWhoosh(480, 1650, 0.35, 0.028);
        playChime(587.33, 587.33, 0.6, 0.036, 0);
        playChime(880.0, 880.0, 0.72, 0.032, 0.07);
        playChime(1174.66, 1174.66, 0.9, 0.028, 0.14);
        break;
    }
  }

  public setSuspended(hidden: boolean): void {
    if (!this.ctx) return;
    if (hidden) {
      this.stopMotifLoop();
      if (this.ctx.state === "running") {
        void this.ctx.suspend().catch(() => {});
      }
      this.stopVoiceover();
    } else if (this.musicEnabled || this.sfxEnabled) {
      if (this.ctx.state === "suspended") {
        void this.ctx.resume().catch(() => {});
      }
      if (this.musicEnabled) {
        this.startMotifLoop();
      }
    }
  }

  public dispose(): void {
    this.disposed = true;
    this.stopMotifLoop();
    this.stopVoiceover();
    if (this.ctx && this.masterGain) {
      try {
        const now = this.ctx.currentTime;
        this.masterGain.gain.setTargetAtTime(0, now, 0.06);
      } catch {
        // ignore
      }
    }

    if (this.ctx) {
      const ctxRef = this.ctx;
      this.ctx = null;
      setTimeout(() => {
        void ctxRef.close().catch(() => {});
      }, 150);
    }
  }
}
