/**
 * Backend Speech-to-Text Service
 * Sends audio to backend API (Google Cloud Speech) for transcription
 */

export interface BackendSTTOptions {
  lang?: string;
  sampleRate?: number;
  encoding?: string;
}

export interface BackendSTTCallbacks {
  onResult?: (result: { transcript: string; confidence: number; isFinal: boolean }) => void;
  onError?: (error: string) => void;
  onStart?: () => void;
  onEnd?: () => void;
}

export class BackendSTTService {
  private mediaRecorder: MediaRecorder | null = null;
  private audioChunks: Blob[] = [];
  private isRecording = false;
  private apiUrl: string;

  constructor(apiUrl: string = 'http://localhost:8000') {
    this.apiUrl = apiUrl;
  }

  /**
   * Check if backend STT is supported
   */
  isSupported(): boolean {
    return typeof MediaRecorder !== 'undefined';
  }

  /**
   * Start recording audio
   */
  async start(options: BackendSTTOptions = {}, callbacks: BackendSTTCallbacks = {}): Promise<void> {
    if (!this.isSupported()) {
      callbacks.onError?.('MediaRecorder not supported in this browser');
      return;
    }

    try {
      // Request microphone access
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });

      // Create MediaRecorder
      this.audioChunks = [];
      this.mediaRecorder = new MediaRecorder(stream, {
        mimeType: 'audio/webm',
      });

      // Collect audio chunks
      this.mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          this.audioChunks.push(event.data);
        }
      };

      // When recording stops, send to backend
      this.mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(this.audioChunks, { type: 'audio/webm' });
        await this.transcribeAudio(audioBlob, options, callbacks);

        // Stop all tracks
        stream.getTracks().forEach((track) => track.stop());

        callbacks.onEnd?.();
      };

      // Start recording
      this.mediaRecorder.start();
      this.isRecording = true;
      callbacks.onStart?.();
    } catch (error) {
      callbacks.onError?.(error instanceof Error ? error.message : 'Failed to start recording');
    }
  }

  /**
   * Stop recording
   */
  stop(): void {
    if (this.mediaRecorder && this.isRecording) {
      this.mediaRecorder.stop();
      this.isRecording = false;
    }
  }

  /**
   * Send audio to backend for transcription
   */
  private async transcribeAudio(
    audioBlob: Blob,
    options: BackendSTTOptions,
    callbacks: BackendSTTCallbacks
  ): Promise<void> {
    try {
      // Convert blob to base64
      const base64Audio = await this.blobToBase64(audioBlob);

      // Send to backend API
      const response = await fetch(`${this.apiUrl}/api/voice/stt`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          audio_content: base64Audio.split(',')[1], // Remove data:audio/webm;base64, prefix
          language_code: options.lang || 'en-US',
          sample_rate: options.sampleRate || 16000,
          encoding: options.encoding || 'WEBM_OPUS',
        }),
      });

      if (!response.ok) {
        throw new Error(`API request failed: ${response.statusText}`);
      }

      const data = await response.json();

      if (data.success && data.result) {
        callbacks.onResult?.(data.result);
      } else {
        callbacks.onError?.(data.error || 'Transcription failed');
      }
    } catch (error) {
      callbacks.onError?.(error instanceof Error ? error.message : 'Failed to transcribe audio');
    }
  }

  /**
   * Convert Blob to base64
   */
  private blobToBase64(blob: Blob): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  }
}

// Singleton instance
let backendSTTService: BackendSTTService | null = null;

export function getBackendSTTService(apiUrl?: string): BackendSTTService {
  if (!backendSTTService) {
    backendSTTService = new BackendSTTService(apiUrl);
  }
  return backendSTTService;
}
