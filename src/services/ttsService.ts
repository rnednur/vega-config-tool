/**
 * Text-to-Speech Service using Web Speech API
 * Enterprise-friendly, browser-native, no external dependencies
 */

export interface TTSOptions {
  voice?: SpeechSynthesisVoice;
  rate?: number;  // 0.1 to 10 (default 1)
  pitch?: number; // 0 to 2 (default 1)
  volume?: number; // 0 to 1 (default 1)
  lang?: string;
}

export class TTSService {
  private synth: SpeechSynthesis;
  private voices: SpeechSynthesisVoice[] = [];
  private currentUtterance: SpeechSynthesisUtterance | null = null;

  constructor() {
    if (!('speechSynthesis' in window)) {
      throw new Error('Text-to-Speech is not supported in this browser');
    }
    this.synth = window.speechSynthesis;
    this.loadVoices();
  }

  private loadVoices(): void {
    this.voices = this.synth.getVoices();

    // Chrome loads voices asynchronously
    if (this.voices.length === 0) {
      this.synth.addEventListener('voiceschanged', () => {
        this.voices = this.synth.getVoices();
      });
    }
  }

  /**
   * Get available voices
   */
  getVoices(): SpeechSynthesisVoice[] {
    // Ensure voices are loaded
    if (this.voices.length === 0) {
      this.voices = this.synth.getVoices();
    }
    return this.voices;
  }

  /**
   * Get voices by language
   */
  getVoicesByLanguage(lang: string): SpeechSynthesisVoice[] {
    return this.getVoices().filter(voice => voice.lang.startsWith(lang));
  }

  /**
   * Get preferred voice (high quality, English)
   */
  getPreferredVoice(): SpeechSynthesisVoice | null {
    const voices = this.getVoices();

    // Priority order:
    // 1. Google voices (high quality)
    // 2. Microsoft voices (good quality)
    // 3. Any English voice
    // 4. First available voice

    const googleVoice = voices.find(v =>
      v.name.includes('Google') && v.lang.startsWith('en')
    );
    if (googleVoice) return googleVoice;

    const microsoftVoice = voices.find(v =>
      v.name.includes('Microsoft') && v.lang.startsWith('en')
    );
    if (microsoftVoice) return microsoftVoice;

    const englishVoice = voices.find(v => v.lang.startsWith('en'));
    if (englishVoice) return englishVoice;

    return voices[0] || null;
  }

  /**
   * Speak text
   */
  speak(
    text: string,
    options: TTSOptions = {},
    callbacks?: {
      onStart?: () => void;
      onEnd?: () => void;
      onError?: (error: SpeechSynthesisErrorEvent) => void;
    }
  ): void {
    // Cancel any ongoing speech
    this.stop();

    const utterance = new SpeechSynthesisUtterance(text);

    // Apply options
    if (options.voice) {
      utterance.voice = options.voice;
    } else {
      const preferredVoice = this.getPreferredVoice();
      if (preferredVoice) utterance.voice = preferredVoice;
    }

    utterance.rate = options.rate ?? 1;
    utterance.pitch = options.pitch ?? 1;
    utterance.volume = options.volume ?? 1;
    if (options.lang) utterance.lang = options.lang;

    // Set up callbacks
    if (callbacks?.onStart) {
      utterance.onstart = callbacks.onStart;
    }
    if (callbacks?.onEnd) {
      utterance.onend = callbacks.onEnd;
    }
    if (callbacks?.onError) {
      utterance.onerror = callbacks.onError;
    }

    this.currentUtterance = utterance;
    this.synth.speak(utterance);
  }

  /**
   * Stop current speech
   */
  stop(): void {
    this.synth.cancel();
    this.currentUtterance = null;
  }

  /**
   * Pause current speech
   */
  pause(): void {
    this.synth.pause();
  }

  /**
   * Resume paused speech
   */
  resume(): void {
    this.synth.resume();
  }

  /**
   * Check if currently speaking
   */
  isSpeaking(): boolean {
    return this.synth.speaking;
  }

  /**
   * Check if paused
   */
  isPaused(): boolean {
    return this.synth.paused;
  }
}

// Singleton instance
let ttsInstance: TTSService | null = null;

export function getTTSService(): TTSService {
  if (!ttsInstance) {
    ttsInstance = new TTSService();
  }
  return ttsInstance;
}

// Check if TTS is supported
export function isTTSSupported(): boolean {
  return 'speechSynthesis' in window;
}
