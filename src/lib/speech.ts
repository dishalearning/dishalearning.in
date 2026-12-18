/**
 * Speech-First Voice Capture Engine (TypeScript)
 * Wraps Web Speech API (en-IN) + Web Audio AnalyserNode level metering
 * with seamless Android Chrome auto-resume and simulation fallback.
 */

export type SpeechState = 'idle' | 'listening' | 'simulating';

interface SpeechCallbacks {
  onStateChange?: (state: SpeechState) => void;
  onTranscript?: (data: { finalText: string; interimText: string }) => void;
  onLevel?: (level: number) => void;
  onDuration?: (seconds: number) => void;
  onError?: (message: string) => void;
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionInstance;

function getSpeechCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

export class SpeechController {
  private callbacks: SpeechCallbacks;
  private recognition: SpeechRecognitionInstance | null = null;
  private mediaStream: MediaStream | null = null;
  private audioCtx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private rafId: number | null = null;
  private timerId: ReturnType<typeof setInterval> | null = null;
  private simTimerId: ReturnType<typeof setInterval> | null = null;

  private isListening = false;
  private userStopped = false;
  private startTime = 0;
  private elapsedBeforePause = 0;
  private baseText = '';
  private finalizedSinceStart = '';

  constructor(callbacks: SpeechCallbacks) {
    this.callbacks = callbacks;
  }

  static isSupported(): boolean {
    return Boolean(getSpeechCtor());
  }

  async start(existingText = ''): Promise<void> {
    if (this.isListening) return;
    const Ctor = getSpeechCtor();
    if (!Ctor) {
      this.callbacks.onError?.(
        'Live voice recognition works best in Chrome, Edge, or Android Chrome. Try "Simulate Voice" or type below.'
      );
      return;
    }

    this.userStopped = false;
    this.baseText = existingText.trim();
    this.finalizedSinceStart = '';
    this.isListening = true;
    this.callbacks.onStateChange?.('listening');

    this.startDurationClock();
    this.startAudioMeter().catch(() => {
      this.startFallbackMeter();
    });

    this.launchRecognitionInstance(Ctor);
  }

  private launchRecognitionInstance(Ctor: SpeechRecognitionCtor): void {
    if (this.userStopped) return;

    const rec = new Ctor();
    rec.lang = 'en-IN';
    rec.continuous = true;
    rec.interimResults = true;
    rec.maxAlternatives = 1;

    rec.onresult = (event) => {
      let interim = '';
      let newFinal = '';

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const res = event.results[i];
        const transcript = res[0]?.transcript || '';
        if (res.isFinal) {
          newFinal += transcript + ' ';
        } else {
          interim += transcript;
        }
      }

      if (newFinal) {
        this.finalizedSinceStart = `${this.finalizedSinceStart} ${newFinal}`.trim();
      }

      const combinedFinal = [this.baseText, this.finalizedSinceStart]
        .filter(Boolean)
        .join(' ')
        .replace(/\s+/g, ' ')
        .trim();

      this.callbacks.onTranscript?.({
        finalText: combinedFinal,
        interimText: interim.trim(),
      });
    };

    rec.onerror = (event) => {
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        this.userStopped = true;
        this.stop();
        this.callbacks.onError?.(
          'Microphone permission was blocked. Allow mic access in your browser, or use "Simulate Voice" / type below.'
        );
      } else if (event.error !== 'no-speech' && event.error !== 'aborted') {
        this.callbacks.onError?.(`Voice capture paused (${event.error}). Tap mic again to continue.`);
      }
    };

    rec.onend = () => {
      if (this.isListening && !this.userStopped) {
        this.baseText = [this.baseText, this.finalizedSinceStart]
          .filter(Boolean)
          .join(' ')
          .trim();
        this.finalizedSinceStart = '';
        try {
          this.launchRecognitionInstance(Ctor);
        } catch {
          this.stop();
        }
      }
    };

    this.recognition = rec;
    try {
      rec.start();
    } catch {
      this.stop();
    }
  }

  simulateDictation(sampleText: string, existingText = ''): void {
    this.stop();
    this.userStopped = false;
    this.isListening = true;
    this.callbacks.onStateChange?.('simulating');
    this.startDurationClock();
    this.startFallbackMeter();

    const words = sampleText.trim().split(/\s+/);
    let idx = 0;
    const prefix = existingText.trim();

    this.simTimerId = setInterval(() => {
      if (!this.isListening || idx >= words.length) {
        this.stop();
        return;
      }
      idx += 2;
      const chunk = words.slice(0, idx).join(' ');
      const combined = [prefix, chunk].filter(Boolean).join(' ');
      this.callbacks.onTranscript?.({
        finalText: combined,
        interimText: idx < words.length ? words[idx] || '' : '',
      });
    }, 95);
  }

  stop(): void {
    this.userStopped = true;
    this.isListening = false;

    if (this.simTimerId) {
      clearInterval(this.simTimerId);
      this.simTimerId = null;
    }

    if (this.recognition) {
      try {
        this.recognition.onend = null;
        this.recognition.stop();
      } catch {
        // ignore
      }
      this.recognition = null;
    }

    this.stopDurationClock();
    this.stopAudioMeter();
    this.callbacks.onLevel?.(0);
    this.callbacks.onStateChange?.('idle');
  }

  resetDuration(): void {
    this.elapsedBeforePause = 0;
    this.callbacks.onDuration?.(0);
  }

  private startDurationClock(): void {
    this.startTime = Date.now();
    if (this.timerId) clearInterval(this.timerId);
    this.timerId = setInterval(() => {
      const secs = Math.floor((Date.now() - this.startTime) / 1000) + this.elapsedBeforePause;
      this.callbacks.onDuration?.(secs);
    }, 250);
  }

  private stopDurationClock(): void {
    if (this.timerId) {
      this.elapsedBeforePause += Math.floor((Date.now() - this.startTime) / 1000);
      clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  private async startAudioMeter(): Promise<void> {
    if (!navigator.mediaDevices?.getUserMedia) {
      this.startFallbackMeter();
      return;
    }
    this.mediaStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) {
      this.startFallbackMeter();
      return;
    }
    this.audioCtx = new AudioCtx();
    const source = this.audioCtx.createMediaStreamSource(this.mediaStream);
    this.analyser = this.audioCtx.createAnalyser();
    this.analyser.fftSize = 64;
    source.connect(this.analyser);

    const data = new Uint8Array(this.analyser.frequencyBinCount);
    const tick = () => {
      if (!this.isListening || !this.analyser) return;
      this.analyser.getByteFrequencyData(data);
      let sum = 0;
      for (let i = 0; i < data.length; i++) sum += data[i];
      const avg = sum / data.length / 255;
      this.callbacks.onLevel?.(Math.min(1, avg * 2.2));
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private startFallbackMeter(): void {
    let phase = 0;
    const tick = () => {
      if (!this.isListening) return;
      phase += 0.2;
      const level = 0.35 + Math.abs(Math.sin(phase)) * 0.45;
      this.callbacks.onLevel?.(level);
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private stopAudioMeter(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.mediaStream) {
      this.mediaStream.getTracks().forEach((t) => t.stop());
      this.mediaStream = null;
    }
    if (this.audioCtx) {
      this.audioCtx.close().catch(() => {});
      this.audioCtx = null;
    }
    this.analyser = null;
  }
}
