import { SPEAKER_VOICE_CONFIG } from './storyData';
import type { SpeakerId } from './types';

class AudioManager {
  private ctx: AudioContext | null = null;
  private ringInterval: number | null = null;
  private ambientGain: GainNode | null = null;
  private ambientStarted = false;
  private muted = false;
  private ttsEnabled = true;
  private speakingChangeCb: ((speaker: SpeakerId | null) => void) | null = null;
  private viVoice: SpeechSynthesisVoice | null = null;
  private voicesLoaded = false;

  public unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    this.loadVoices();
    if (!this.ambientStarted && !this.muted) {
      this.startAmbientRiver();
    }
  }

  public setSpeakingListener(cb: ((speaker: SpeakerId | null) => void) | null) {
    this.speakingChangeCb = cb;
  }

  public setTtsEnabled(enabled: boolean) {
    this.ttsEnabled = enabled;
    if (!enabled) {
      this.stopSpeech();
    }
  }

  public isTtsEnabled() {
    return this.ttsEnabled;
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (this.ambientGain && this.ctx) {
      this.ambientGain.gain.setTargetAtTime(muted ? 0 : 0.045, this.ctx.currentTime, 0.25);
    }
    if (muted) {
      this.stopRingtone();
    }
  }

  private loadVoices() {
    if (this.voicesLoaded || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const pickVoice = () => {
      const voices = window.speechSynthesis.getVoices();
      if (voices.length > 0) {
        this.voicesLoaded = true;
        this.viVoice =
          voices.find((v) => v.lang.toLowerCase() === 'vi-vn') ||
          voices.find((v) => v.lang.toLowerCase().startsWith('vi')) ||
          null;
      }
    };
    pickVoice();
    window.speechSynthesis.onvoiceschanged = pickVoice;
  }

  public speak(speaker: SpeakerId, text: string) {
    this.stopSpeech();
    if (!this.ttsEnabled || typeof window === 'undefined' || !('speechSynthesis' in window)) {
      // Simulate brief speaking visual indicator even if TTS unavailable
      this.speakingChangeCb?.(speaker);
      window.setTimeout(() => {
        this.speakingChangeCb?.(null);
      }, Math.min(3500, Math.max(1200, text.length * 40)));
      return;
    }

    this.loadVoices();
    const cleanText = text.replace(/[“”"]/g, '');
    const utter = new SpeechSynthesisUtterance(cleanText);
    const cfg = SPEAKER_VOICE_CONFIG[speaker] ?? { pitch: 1, rate: 1, volume: 1 };
    utter.lang = 'vi-VN';
    if (this.viVoice) {
      utter.voice = this.viVoice;
    }
    utter.pitch = cfg.pitch;
    utter.rate = cfg.rate;
    utter.volume = cfg.volume;

    utter.onstart = () => {
      this.speakingChangeCb?.(speaker);
    };
    utter.onend = () => {
      this.speakingChangeCb?.(null);
    };
    utter.onerror = () => {
      this.speakingChangeCb?.(null);
    };

    try {
      window.speechSynthesis.speak(utter);
    } catch {
      this.speakingChangeCb?.(null);
    }
  }

  public stopSpeech() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore browser cancel quirk
      }
    }
    this.speakingChangeCb?.(null);
  }

  public startRingtone() {
    if (this.muted || this.ringInterval !== null) return;
    this.playRingPulse();
    this.ringInterval = window.setInterval(() => {
      if (!this.muted) this.playRingPulse();
    }, 2400);
  }

  public stopRingtone() {
    if (this.ringInterval !== null) {
      window.clearInterval(this.ringInterval);
      this.ringInterval = null;
    }
  }

  private playRingPulse() {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const freqs = [523.25, 659.25, 783.99, 659.25];
    freqs.forEach((f, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + idx * 0.14);
      gain.gain.setValueAtTime(0.0001, now + idx * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.11, now + idx * 0.14 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.14 + 0.13);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now + idx * 0.14);
      osc.stop(now + idx * 0.14 + 0.14);
    });
  }

  private startAmbientRiver() {
    if (!this.ctx || this.ambientStarted) return;
    this.ambientStarted = true;
    const bufferSize = this.ctx.sampleRate * 3;
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      // Soft brown-pink noise resembling Mekong breeze + lapping water
      data[i] = (lastOut + 0.03 * white) / 1.03;
      lastOut = data[i];
      data[i] *= 2.4;
    }
    const source = this.ctx.createBufferSource();
    source.buffer = noiseBuffer;
    source.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 380;

    const gain = this.ctx.createGain();
    gain.gain.value = this.muted ? 0 : 0.045;

    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    source.start();
    this.ambientGain = gain;
  }

  public playCorrectChime() {
    if (!this.ctx || this.muted) return;
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    const now = this.ctx.currentTime;
    const notes = [587.33, 880.0];
    notes.forEach((f, i) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + i * 0.11);
      gain.gain.setValueAtTime(0.001, now + i * 0.11);
      gain.gain.exponentialRampToValueAtTime(0.12, now + i * 0.11 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.11 + 0.42);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now + i * 0.11);
      osc.stop(now + i * 0.11 + 0.44);
    });
  }

  public playSoftError() {
    if (!this.ctx || this.muted) return;
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(210, now);
    osc.frequency.linearRampToValueAtTime(165, now + 0.22);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.06, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.27);
  }

  public playEarthCollapse() {
    if (!this.ctx || this.muted) return;
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    const duration = 1.6;
    const now = this.ctx.currentTime;
    const bufferSize = Math.floor(this.ctx.sampleRate * duration);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < bufferSize; i++) {
      const w = Math.random() * 2 - 1;
      last = (last + 0.06 * w) / 1.06;
      data[i] = last * 3.8;
    }

    const src = this.ctx.createBufferSource();
    src.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(260, now);
    filter.frequency.exponentialRampToValueAtTime(75, now + duration);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.32, now + 0.1);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(now);
    src.stop(now + duration + 0.05);
  }

  public dispose() {
    this.stopRingtone();
    this.stopSpeech();
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
    this.ambientStarted = false;
    this.ambientGain = null;
  }
}

export const audioManager = new AudioManager();
