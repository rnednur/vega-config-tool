/**
 * Voice Assistant Hook
 * Combines TTS and STT for voice-enabled AI assistant
 */

import { useState, useCallback, useRef, useEffect } from 'react';
import { getTTSService, isTTSSupported } from '@/services/ttsService';
import { getSTTService, isSTTSupported, type STTResult } from '@/services/sttService';

export interface VoiceAssistantOptions {
  lang?: string;
  autoSpeak?: boolean; // Auto-speak AI responses
  continuousListening?: boolean;
}

export function useVoiceAssistant(options: VoiceAssistantOptions = {}) {
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [interimTranscript, setInterimTranscript] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSupported, setIsSupported] = useState({
    tts: false,
    stt: false,
  });

  const ttsService = useRef(isTTSSupported() ? getTTSService() : null);
  const sttService = useRef(isSTTSupported() ? getSTTService() : null);

  useEffect(() => {
    setIsSupported({
      tts: isTTSSupported(),
      stt: isSTTSupported(),
    });
  }, []);

  /**
   * Start listening for voice input
   */
  const startListening = useCallback((
    onFinalTranscript?: (text: string) => void
  ) => {
    if (!sttService.current) {
      setError('Speech recognition is not supported in this browser');
      return;
    }

    setError(null);
    setTranscript('');
    setInterimTranscript('');

    sttService.current.start(
      {
        lang: options.lang || 'en-US',
        continuous: options.continuousListening ?? false,
        interimResults: true,
        maxAlternatives: 1,
      },
      {
        onStart: () => {
          setIsListening(true);
        },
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
        onEnd: () => {
          setIsListening(false);
        },
      }
    );
  }, [options.lang, options.continuousListening]);

  /**
   * Stop listening
   */
  const stopListening = useCallback(() => {
    sttService.current?.stop();
    setIsListening(false);
  }, []);

  /**
   * Speak text using TTS
   */
  const speak = useCallback((text: string, onEnd?: () => void) => {
    if (!ttsService.current) {
      setError('Text-to-speech is not supported in this browser');
      return;
    }

    setError(null);

    // Stop any current speech
    ttsService.current.stop();

    ttsService.current.speak(
      text,
      {
        rate: 1.0,
        pitch: 1.0,
        volume: 1.0,
      },
      {
        onStart: () => {
          setIsSpeaking(true);
        },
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
  }, []);

  /**
   * Stop speaking
   */
  const stopSpeaking = useCallback(() => {
    ttsService.current?.stop();
    setIsSpeaking(false);
  }, []);

  /**
   * Toggle listening on/off
   */
  const toggleListening = useCallback((
    onFinalTranscript?: (text: string) => void
  ) => {
    if (isListening) {
      stopListening();
    } else {
      startListening(onFinalTranscript);
    }
  }, [isListening, startListening, stopListening]);

  /**
   * Clear transcript
   */
  const clearTranscript = useCallback(() => {
    setTranscript('');
    setInterimTranscript('');
  }, []);

  /**
   * Get available voices
   */
  const getVoices = useCallback(() => {
    return ttsService.current?.getVoices() || [];
  }, []);

  return {
    // State
    isListening,
    isSpeaking,
    transcript,
    interimTranscript,
    error,
    isSupported,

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
