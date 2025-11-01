/**
 * Speech-to-Text Service using Web Speech API
 * Enterprise-friendly, browser-native, no external dependencies
 */

export interface STTOptions {
  lang?: string;
  continuous?: boolean;
  interimResults?: boolean;
  maxAlternatives?: number;
}

export interface STTResult {
  transcript: string;
  confidence: number;
  isFinal: boolean;
  alternatives?: Array<{ transcript: string; confidence: number }>;
}

export class STTService {
  private recognition: any; // SpeechRecognition type not widely available
  private isListening: boolean = false;

  constructor() {
    // Check for browser support
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      throw new Error('Speech recognition is not supported in this browser');
    }

    this.recognition = new SpeechRecognition();
  }

  /**
   * Start listening for speech
   */
  start(
    options: STTOptions = {},
    callbacks: {
      onResult: (result: STTResult) => void;
      onError?: (error: any) => void;
      onStart?: () => void;
      onEnd?: () => void;
    }
  ): void {
    if (this.isListening) {
      console.warn('Already listening');
      return;
    }

    // Configure recognition
    this.recognition.lang = options.lang || 'en-US';
    this.recognition.continuous = options.continuous ?? false;
    this.recognition.interimResults = options.interimResults ?? true;
    this.recognition.maxAlternatives = options.maxAlternatives || 1;

    // Set up event handlers
    this.recognition.onstart = () => {
      this.isListening = true;
      callbacks.onStart?.();
    };

    this.recognition.onresult = (event: any) => {
      const results = event.results;
      const lastResultIndex = results.length - 1;
      const result = results[lastResultIndex];

      const transcript = result[0].transcript;
      const confidence = result[0].confidence;
      const isFinal = result.isFinal;

      // Collect alternatives
      const alternatives: Array<{ transcript: string; confidence: number }> = [];
      for (let i = 0; i < result.length; i++) {
        alternatives.push({
          transcript: result[i].transcript,
          confidence: result[i].confidence,
        });
      }

      callbacks.onResult({
        transcript,
        confidence,
        isFinal,
        alternatives: alternatives.length > 1 ? alternatives : undefined,
      });
    };

    this.recognition.onerror = (event: any) => {
      console.error('Speech recognition error:', event.error);
      this.isListening = false;
      callbacks.onError?.(event);
    };

    this.recognition.onend = () => {
      this.isListening = false;
      callbacks.onEnd?.();
    };

    // Start recognition
    this.recognition.start();
  }

  /**
   * Stop listening
   */
  stop(): void {
    if (this.isListening) {
      this.recognition.stop();
    }
  }

  /**
   * Abort listening immediately
   */
  abort(): void {
    if (this.isListening) {
      this.recognition.abort();
      this.isListening = false;
    }
  }

  /**
   * Check if currently listening
   */
  getIsListening(): boolean {
    return this.isListening;
  }

  /**
   * Get supported languages (browser-dependent)
   */
  static getSupportedLanguages(): string[] {
    // Common supported languages
    // Note: Actual support varies by browser and platform
    return [
      'en-US', 'en-GB', 'en-AU', 'en-CA', 'en-IN', 'en-NZ',
      'es-ES', 'es-MX', 'fr-FR', 'de-DE', 'it-IT',
      'pt-BR', 'pt-PT', 'ru-RU', 'zh-CN', 'ja-JP',
      'ko-KR', 'ar-SA', 'hi-IN', 'nl-NL', 'pl-PL',
    ];
  }
}

// Singleton instance
let sttInstance: STTService | null = null;

export function getSTTService(): STTService {
  if (!sttInstance) {
    sttInstance = new STTService();
  }
  return sttInstance;
}

// Check if STT is supported
export function isSTTSupported(): boolean {
  return !!(
    (window as any).SpeechRecognition ||
    (window as any).webkitSpeechRecognition
  );
}
