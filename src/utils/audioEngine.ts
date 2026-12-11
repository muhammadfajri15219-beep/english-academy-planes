import { buildTtsGetUrl, selectBestEnglishVoice } from "./ttsHelpers";
import { VOICE_MANIFEST } from "./voiceManifest";

export type VoicePersona = "teacher" | "otis" | "adit" | "pilot";

interface VoiceConfig {
  voiceName: "Kore" | "Puck" | "Charon" | "Fenrir" | "Zephyr";
  style: string;
  pitch: number;
  rate: number;
}

const TTS_CACHE_STORAGE_NAME = "sky-explorers-tts-us-v3";

const PERSONA_MAP: Record<VoicePersona, VoiceConfig> = {
  teacher: {
    voiceName: "Kore",
    style:
      "Warm, cheerful American English teacher speaking clearly with a natural General American accent to children",
    pitch: 1.02,
    rate: 0.94,
  },
  otis: {
    voiceName: "Puck",
    style:
      "Excited, curious young American boy speaking clear natural General American English",
    pitch: 1.06,
    rate: 0.97,
  },
  adit: {
    voiceName: "Zephyr",
    style:
      "Friendly, thoughtful young boy speaking clear natural General American English",
    pitch: 1.02,
    rate: 0.95,
  },
  pilot: {
    voiceName: "Fenrir",
    style:
      "Confident, friendly American airline captain speaking clearly with a General American accent to junior pilots",
    pitch: 0.97,
    rate: 0.93,
  },
};

class AudioAndVoiceEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private geminiTtsAvailable: boolean | null = null;
  private audioCache = new Map<string, string>(); // key -> objectUrl
  private currentAudio: HTMLAudioElement | null = null;
  private activeToken = 0;
  private onSpeakingChange:
    | ((speaking: boolean, label?: string) => void)
    | null = null;

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (muted) {
      this.stopSpeaking();
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setSpeakingListener(
    cb: ((speaking: boolean, label?: string) => void) | null
  ): void {
    this.onSpeakingChange = cb;
  }

  public async checkServerTts(): Promise<boolean> {
    if (this.geminiTtsAvailable !== null) {
      return this.geminiTtsAvailable;
    }
    try {
      const res = await fetch("/api/tts/status");
      if (!res.ok) {
        this.geminiTtsAvailable = false;
        return false;
      }
      const data = (await res.json()) as { available?: boolean };
      this.geminiTtsAvailable = Boolean(data.available);
      return this.geminiTtsAvailable;
    } catch {
      this.geminiTtsAvailable = false;
      return false;
    }
  }

  private getAudioContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public playSfx(
    kind: "pop" | "success" | "error" | "star" | "ring" | "whoosh" | "victory"
  ): void {
    if (this.muted) return;
    const ctx = this.getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    if (kind === "pop") {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(760, now + 0.07);
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.09);
      return;
    }

    if (kind === "success" || kind === "star") {
      const notes =
        kind === "star"
          ? [523.25, 659.25, 783.99, 1046.5]
          : [523.25, 659.25, 783.99];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const t = now + idx * 0.065;
        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.11, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
        osc.connect(gain).connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.24);
      });
      return;
    }

    if (kind === "ring") {
      const notes = [587.33, 880, 1174.66];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const t = now + idx * 0.05;
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.1, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
        osc.connect(gain).connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.27);
      });
      return;
    }

    if (kind === "error") {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(240, now);
      osc.frequency.linearRampToValueAtTime(175, now + 0.18);
      gain.gain.setValueAtTime(0.07, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.23);
      return;
    }

    if (kind === "whoosh") {
      const bufferSize = Math.floor(ctx.sampleRate * 0.24);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(420, now);
      filter.frequency.exponentialRampToValueAtTime(1400, now + 0.22);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      noise.connect(filter).connect(gain).connect(ctx.destination);
      noise.start(now);
      return;
    }

    if (kind === "victory") {
      const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const t = now + idx * 0.085;
        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.12, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.4);
        osc.connect(gain).connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.42);
      });
    }
  }

  public stopSpeaking(): void {
    this.activeToken++;
    if (this.currentAudio) {
      this.currentAudio.pause();
      this.currentAudio.currentTime = 0;
      this.currentAudio = null;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    this.onSpeakingChange?.(false);
  }

  private async getPersistentCachedAudio(url: string): Promise<string | null> {
    if (typeof window === "undefined" || !("caches" in window)) {
      return null;
    }
    try {
      const cache = await window.caches.open(TTS_CACHE_STORAGE_NAME);
      const match = await cache.match(url);
      if (!match) return null;
      const blob = await match.blob();
      if (blob.size < 100) return null;
      return URL.createObjectURL(blob);
    } catch {
      return null;
    }
  }

  private async storePersistentCachedAudio(
    url: string,
    response: Response
  ): Promise<void> {
    if (typeof window === "undefined" || !("caches" in window)) {
      return;
    }
    try {
      const cache = await window.caches.open(TTS_CACHE_STORAGE_NAME);
      await cache.put(url, response.clone());
    } catch {
      // Storage quota or unsupported environment: ignore cleanly
    }
  }

  public async speak(
    text: string,
    persona: VoicePersona = "teacher"
  ): Promise<void> {
    if (this.muted || !text.trim()) return;
    this.stopSpeaking();
    const token = this.activeToken;
    const config = PERSONA_MAP[persona];

    this.onSpeakingChange?.(true, text);

    const cacheKey = `${persona}::${text}`;
    const memoryUrl = this.audioCache.get(cacheKey);
    if (memoryUrl) {
      await this.playAudioUrl(memoryUrl, token);
      return;
    }

    // 1. Pre-baked static American Neural MP3 served directly from Vercel CDN (zero API/quota dependency)
    const staticClipUrl =
      VOICE_MANIFEST[cacheKey] ?? VOICE_MANIFEST[`teacher::${text}`];
    if (staticClipUrl) {
      this.audioCache.set(cacheKey, staticClipUrl);
      await this.playAudioUrl(staticClipUrl, token);
      return;
    }

    const requestUrl = buildTtsGetUrl(text, config.voiceName, config.style);

    // 2. Check persistent Cache API (zero network/quota cost across reloads)
    const persistedUrl = await this.getPersistentCachedAudio(requestUrl);
    if (token !== this.activeToken) return;
    if (persistedUrl) {
      this.audioCache.set(cacheKey, persistedUrl);
      await this.playAudioUrl(persistedUrl, token);
      return;
    }

    const canUseServer = await this.checkServerTts();
    if (token !== this.activeToken) return;

    if (canUseServer) {
      try {
        // 3. Server-side American Neural TTS (Gemini TTS -> Edge Neural MP3 fallback)
        const res = await fetch(requestUrl);

        if (token !== this.activeToken) return;

        if (res.ok && res.headers.get("content-type")?.includes("audio")) {
          await this.storePersistentCachedAudio(requestUrl, res);
          const blob = await res.blob();
          const url = URL.createObjectURL(blob);
          this.audioCache.set(cacheKey, url);
          await this.playAudioUrl(url, token);
          return;
        }
      } catch {
        // Fall through to browser speech only when offline or server unreachable
      }
    }

    if (token !== this.activeToken) return;
    await this.speakWithBrowserVoice(text, config, token);
  }

  private playAudioUrl(url: string, token: number): Promise<void> {
    return new Promise((resolve) => {
      if (token !== this.activeToken) {
        resolve();
        return;
      }
      const audio = new Audio(url);
      this.currentAudio = audio;
      const done = () => {
        if (this.currentAudio === audio) {
          this.currentAudio = null;
        }
        if (token === this.activeToken) {
          this.onSpeakingChange?.(false);
        }
        resolve();
      };
      audio.onended = done;
      audio.onerror = done;
      audio.play().catch(done);
    });
  }

  private waitForVoices(synth: SpeechSynthesis): Promise<SpeechSynthesisVoice[]> {
    const existing = synth.getVoices();
    if (existing.length > 0) {
      return Promise.resolve(existing);
    }
    return new Promise((resolve) => {
      let settled = false;
      const finish = () => {
        if (settled) return;
        settled = true;
        synth.removeEventListener?.("voiceschanged", finish);
        resolve(synth.getVoices());
      };
      synth.addEventListener?.("voiceschanged", finish);
      window.setTimeout(finish, 350);
    });
  }

  private async speakWithBrowserVoice(
    text: string,
    config: VoiceConfig,
    token: number
  ): Promise<void> {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      this.onSpeakingChange?.(false);
      return;
    }

    const synth = window.speechSynthesis;
    const voices = await this.waitForVoices(synth);
    if (token !== this.activeToken) return;

    const preferred = selectBestEnglishVoice(voices);
    const utterance = new SpeechSynthesisUtterance(text);

    if (preferred) {
      utterance.voice = preferred;
      utterance.lang = preferred.lang;
    } else {
      utterance.lang = "en-US";
    }

    utterance.pitch = config.pitch;
    utterance.rate = config.rate;
    utterance.onend = () => {
      if (token === this.activeToken) {
        this.onSpeakingChange?.(false);
      }
    };
    utterance.onerror = () => {
      if (token === this.activeToken) {
        this.onSpeakingChange?.(false);
      }
    };

    synth.speak(utterance);
  }
}

export const audioEngine = new AudioAndVoiceEngine();
