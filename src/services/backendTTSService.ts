/**
 * Backend Text-to-Speech Service
 * Sends text to backend API (Google Cloud Text-to-Speech) for synthesis
 */

export interface BackendTTSOptions {
  lang?: string;
  voice?: string;
  rate?: number;
  pitch?: number;
  volume?: number;
}

export interface BackendTTSCallbacks {
  onStart?: () => void;
  onEnd?: () => void;
  onError?: (error: string) => void;
}

export class BackendTTSService {
  private audio: HTMLAudioElement | null = null;
  private apiUrl: string;

  constructor(apiUrl: string = 'http://localhost:8000') {
    this.apiUrl = apiUrl;
  }

  /**
   * Check if backend TTS is supported
   */
  isSupported(): boolean {
    return typeof Audio !== 'undefined';
  }

  /**
   * Speak text using backend TTS
   */
  async speak(text: string, options: BackendTTSOptions = {}, callbacks: BackendTTSCallbacks = {}): Promise<void> {
    if (!this.isSupported()) {
      callbacks.onError?.('Audio playback not supported in this browser');
      return;
    }

    // Stop any currently playing audio
    this.stop();

    try {
      // Send to backend API
      const response = await fetch(`${this.apiUrl}/api/voice/tts`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          text,
          language_code: options.lang || 'en-US',
          voice_name: options.voice,
          speaking_rate: options.rate || 1.0,
          pitch: options.pitch || 0.0,
          volume_gain_db: options.volume ? (options.volume - 1) * 20 : 0.0,
        }),
      });

      if (!response.ok) {
        throw new Error(`API request failed: ${response.statusText}`);
      }

      const data = await response.json();

      if (data.success && data.audio_content) {
        // Convert base64 to audio and play
        const audioBlob = this.base64ToBlob(data.audio_content, 'audio/mp3');
        const audioUrl = URL.createObjectURL(audioBlob);

        this.audio = new Audio(audioUrl);
        this.audio.onplay = () => callbacks.onStart?.();
        this.audio.onended = () => {
          URL.revokeObjectURL(audioUrl);
          callbacks.onEnd?.();
        };
        this.audio.onerror = () => {
          callbacks.onError?.('Failed to play audio');
        };

        await this.audio.play();
      } else {
        callbacks.onError?.(data.error || 'Speech synthesis failed');
      }
    } catch (error) {
      callbacks.onError?.(error instanceof Error ? error.message : 'Failed to synthesize speech');
    }
  }

  /**
   * Stop speaking
   */
  stop(): void {
    if (this.audio) {
      this.audio.pause();
      this.audio.currentTime = 0;
      this.audio = null;
    }
  }

  /**
   * Check if currently speaking
   */
  isSpeaking(): boolean {
    return this.audio !== null && !this.audio.paused;
  }

  /**
   * Convert base64 to Blob
   */
  private base64ToBlob(base64: string, mimeType: string): Blob {
    const byteCharacters = atob(base64);
    const byteNumbers = new Array(byteCharacters.length);
    for (let i = 0; i < byteCharacters.length; i++) {
      byteNumbers[i] = byteCharacters.charCodeAt(i);
    }
    const byteArray = new Uint8Array(byteNumbers);
    return new Blob([byteArray], { type: mimeType });
  }
}

// Singleton instance
let backendTTSService: BackendTTSService | null = null;

export function getBackendTTSService(apiUrl?: string): BackendTTSService {
  if (!backendTTSService) {
    backendTTSService = new BackendTTSService(apiUrl);
  }
  return backendTTSService;
}
