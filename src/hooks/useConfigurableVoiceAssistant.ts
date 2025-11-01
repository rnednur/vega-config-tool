/**
 * Configurable Voice Assistant Hook
 * Supports both Web Speech API (browser-native) and Backend (Google Cloud) providers
 */

import { useState, useCallback, useRef, useEffect } from 'react';
import { getTTSService, isTTSSupported } from '@/services/ttsService';
import { getSTTService, isSTTSupported, type STTResult } from '@/services/sttService';
import { getBackendTTSService } from '@/services/backendTTSService';
import { getBackendSTTService } from '@/services/backendSTTService';

export type VoiceProvider = 'webspeech' | 'backend';

export interface ConfigurableVoiceAssistantOptions {
  lang?: string;
  autoSpeak?: boolean;
  continuousListening?: boolean;
  provider?: VoiceProvider; // 'webspeech' or 'backend'
  backendUrl?: string; // Backend API URL (default: http://localhost:8000)
}

export function useConfigurableVoiceAssistant(options: ConfigurableVoiceAssistantOptions = {}) {
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [interimTranscript, setInterimTranscript] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSupported, setIsSupported] = useState({
    tts: false,
    stt: false,
  });

  // Get provider from options or environment variable
  const provider = options.provider ||
    (import.meta.env.VITE_VOICE_PROVIDER as VoiceProvider) ||
    'webspeech';

  const backendUrl = options.backendUrl ||
    import.meta.env.VITE_BACKEND_API_URL ||
    'http://localhost:8000';

  // Services (Web Speech API)
  const webTTSService = useRef(isTTSSupported() ? getTTSService() : null);
  const webSTTService = useRef(isSTTSupported() ? getSTTService() : null);

  // Services (Backend)
  const backendTTSService = useRef(getBackendTTSService(backendUrl));
  const backendSTTService = useRef(getBackendSTTService(backendUrl));

  useEffect(() => {
    if (provider === 'webspeech') {
      setIsSupported({
        tts: isTTSSupported(),
        stt: isSTTSupported(),
      });
    } else {
      // Backend services
      setIsSupported({
        tts: backendTTSService.current.isSupported(),
        stt: backendSTTService.current.isSupported(),
      });
    }
  }, [provider]);

  /**
   * Start listening for voice input
   */
  const startListening = useCallback(
    (onFinalTranscript?: (text: string) => void) => {
      setError(null);
      setTranscript('');
      setInterimTranscript('');

      if (provider === 'webspeech') {
        // Use Web Speech API
        if (!webSTTService.current) {
          setError('Speech recognition is not supported in this browser');
          return;
        }

        webSTTService.current.start(
          {
            lang: options.lang || 'en-US',
            continuous: options.continuousListening ?? false,
            interimResults: true,
            maxAlternatives: 1,
          },
          {
            onStart: () => setIsListening(true),
            onResult: (result: STTResult) => {
              if (result.isFinal) {
                setTranscript(result.transcript);
                setInterimTranscript('');
                onFinalTranscript?.(result.transcript);
              } else {
                setInterimTranscript(result.transcript);
              }
            },
            onError: (error: any) => {
              setError(`Speech recognition error: ${error.error}`);
              setIsListening(false);
            },
            onEnd: () => setIsListening(false),
          }
        );
      } else {
        // Use Backend (Google Cloud)
        backendSTTService.current.start(
          {
            lang: options.lang || 'en-US',
            sampleRate: 16000,
            encoding: 'WEBM_OPUS',
          },
          {
            onStart: () => setIsListening(true),
            onResult: (result) => {
              setTranscript(result.transcript);
              setInterimTranscript('');
              onFinalTranscript?.(result.transcript);
            },
            onError: (error) => {
              setError(`Speech recognition error: ${error}`);
              setIsListening(false);
            },
            onEnd: () => setIsListening(false),
          }
        );
      }
    },
    [options.lang, options.continuousListening, provider]
  );

  /**
   * Stop listening
   */
  const stopListening = useCallback(() => {
    if (provider === 'webspeech') {
      webSTTService.current?.stop();
    } else {
      backendSTTService.current.stop();
    }
    setIsListening(false);
  }, [provider]);

  /**
   * Speak text using TTS
   */
  const speak = useCallback(
    (text: string, onEnd?: () => void) => {
      setError(null);

      if (provider === 'webspeech') {
        // Use Web Speech API
        if (!webTTSService.current) {
          setError('Text-to-speech is not supported in this browser');
          return;
        }

        webTTSService.current.stop();
        webTTSService.current.speak(
          text,
          { rate: 1.0, pitch: 1.0, volume: 1.0 },
          {
            onStart: () => setIsSpeaking(true),
            onEnd: () => {
              setIsSpeaking(false);
              onEnd?.();
            },
            onError: (error: SpeechSynthesisErrorEvent) => {
              setError(`Speech synthesis error: ${error.error}`);
              setIsSpeaking(false);
            },
          }
        );
      } else {
        // Use Backend (Google Cloud)
        backendTTSService.current.speak(
          text,
          {
            lang: options.lang || 'en-US',
            rate: 1.0,
            pitch: 0.0,
            volume: 1.0,
          },
          {
            onStart: () => setIsSpeaking(true),
            onEnd: () => {
              setIsSpeaking(false);
              onEnd?.();
            },
            onError: (error) => {
              setError(`Speech synthesis error: ${error}`);
              setIsSpeaking(false);
            },
          }
        );
      }
    },
    [options.lang, provider]
  );

  /**
   * Stop speaking
   */
  const stopSpeaking = useCallback(() => {
    if (provider === 'webspeech') {
      webTTSService.current?.stop();
    } else {
      backendTTSService.current.stop();
    }
    setIsSpeaking(false);
  }, [provider]);

  /**
   * Toggle listening on/off
   */
  const toggleListening = useCallback(
    (onFinalTranscript?: (text: string) => void) => {
      if (isListening) {
        stopListening();
      } else {
        startListening(onFinalTranscript);
      }
    },
    [isListening, startListening, stopListening]
  );

  /**
   * Clear transcript
   */
  const clearTranscript = useCallback(() => {
    setTranscript('');
    setInterimTranscript('');
  }, []);

  /**
   * Get available voices (Web Speech API only)
   */
  const getVoices = useCallback(() => {
    if (provider === 'webspeech') {
      return webTTSService.current?.getVoices() || [];
    }
    return [];
  }, [provider]);

  return {
    // State
    isListening,
    isSpeaking,
    transcript,
    interimTranscript,
    error,
    isSupported,
    provider,

    // Actions
    startListening,
    stopListening,
    toggleListening,
    clearTranscript,
    speak,
    stopSpeaking,
    getVoices,
  };
}
