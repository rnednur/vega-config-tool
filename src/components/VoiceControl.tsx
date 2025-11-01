/**
 * Voice Control Component
 * Provides voice input (STT) and voice feedback (TTS) for AI commands
 */

import { useEffect, useRef } from 'react';
import { useVoiceAssistant } from '@/hooks/useVoiceAssistant';

interface VoiceControlProps {
  onTranscript: (text: string) => void;
  onAutoSubmit?: (transcriptText?: string) => void; // Called when speech ends, receives transcript
  responseText?: string;
  autoSpeak?: boolean;
  autoSubmit?: boolean; // Auto-submit command after speech ends
  className?: string;
}

export function VoiceControl({
  onTranscript,
  onAutoSubmit,
  responseText,
  autoSpeak = false,
  autoSubmit = true,
  className = '',
}: VoiceControlProps) {
  const {
    isListening,
    isSpeaking,
    transcript,
    interimTranscript,
    error,
    isSupported,
    startListening,
    stopListening,
    clearTranscript,
    speak,
    stopSpeaking,
  } = useVoiceAssistant();

  // Track the last processed transcript to prevent duplicate processing
  const lastProcessedTranscript = useRef<string>('');

  // Handle final transcript and auto-submit
  useEffect(() => {
    if (transcript && transcript !== lastProcessedTranscript.current) {
      console.log('[VoiceControl] New transcript:', transcript);
      // Mark this transcript as processed
      lastProcessedTranscript.current = transcript;

      // Stop listening immediately to prevent re-triggering
      stopListening();

      // Send transcript to parent
      onTranscript(transcript);

      // Auto-submit after a brief delay, passing the transcript directly
      console.log('[VoiceControl] Auto-submit enabled:', autoSubmit, 'Has callback:', !!onAutoSubmit);
      if (autoSubmit && onAutoSubmit) {
        console.log('[VoiceControl] Scheduling auto-submit in 300ms with transcript:', transcript);
        setTimeout(() => {
          console.log('[VoiceControl] Executing auto-submit with transcript:', transcript);
          onAutoSubmit(transcript); // Pass transcript to avoid race condition
        }, 300); // 300ms delay for UI feedback
      }
    }
  }, [transcript, autoSubmit, onAutoSubmit, onTranscript, stopListening]);

  // Auto-speak responses if enabled
  useEffect(() => {
    if (autoSpeak && responseText && !isSpeaking) {
      speak(responseText);
    }
  }, [autoSpeak, responseText, speak, isSpeaking]);

  if (!isSupported.stt && !isSupported.tts) {
    return (
      <div className={`p-3 bg-yellow-50 border border-yellow-300 rounded ${className}`}>
        <p className="text-xs text-yellow-800">
          ⚠️ Voice features are not supported in this browser. Please use Chrome, Edge, or Safari.
        </p>
      </div>
    );
  }

  const handleMicClick = () => {
    if (isListening) {
      stopListening();
    } else {
      // Reset the last processed transcript when starting new listening session
      lastProcessedTranscript.current = '';
      clearTranscript();
      startListening();
    }
  };

  return (
    <div className={`space-y-3 ${className}`}>
      {/* Voice Input Controls */}
      {isSupported.stt && (
        <div className="space-y-2">
          {/* Microphone Button */}
          <div className="flex items-center gap-3">
            <button
              onClick={handleMicClick}
              className={`flex items-center justify-center w-12 h-12 rounded-full text-white font-medium transition-all shadow-lg ${
                isListening
                  ? 'bg-red-500 hover:bg-red-600 animate-pulse scale-110'
                  : 'bg-blue-500 hover:bg-blue-600 hover:scale-105'
              }`}
              title={isListening ? 'Click to stop listening' : 'Click to start voice input'}
            >
              {isListening ? (
                <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
                  <rect x="6" y="6" width="8" height="8" rx="1" />
                </svg>
              ) : (
                <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M7 4a3 3 0 016 0v6a3 3 0 11-6 0V4zm4 10.93A7.001 7.001 0 0017 8a1 1 0 10-2 0A5 5 0 015 8a1 1 0 00-2 0 7.001 7.001 0 006 6.93V17H6a1 1 0 100 2h8a1 1 0 100-2h-3v-2.07z" />
                </svg>
              )}
            </button>

            {/* Status text */}
            <div className="flex-1">
              {isListening ? (
                <div className="text-sm">
                  <div className="font-semibold text-red-600 flex items-center gap-2">
                    <span className="inline-block w-2 h-2 bg-red-500 rounded-full animate-pulse"></span>
                    Listening...
                  </div>
                  <div className="text-xs text-gray-600">Speak your command now</div>
                </div>
              ) : (
                <div className="text-sm">
                  <div className="font-semibold text-gray-700">Voice Input Ready</div>
                  <div className="text-xs text-gray-600">Click microphone to speak</div>
                </div>
              )}
            </div>
          </div>

          {/* Live transcript display */}
          {interimTranscript && (
            <div className="px-3 py-2 bg-blue-50 border border-blue-200 rounded text-sm">
              <span className="text-blue-800 italic">"{interimTranscript}"</span>
            </div>
          )}
        </div>
      )}

      {/* Voice Output Controls - COMMENTED OUT (not needed for this use case) */}
      {/* {isSupported.tts && responseText && (
        <div className="flex items-center gap-2">
          <button
            onClick={() => (isSpeaking ? stopSpeaking() : speak(responseText))}
            className={`flex items-center gap-2 px-3 py-2 rounded text-sm font-medium transition-colors ${
              isSpeaking
                ? 'bg-orange-500 text-white hover:bg-orange-600'
                : 'bg-green-500 text-white hover:bg-green-600'
            }`}
            title={isSpeaking ? 'Stop speaking' : 'Read response aloud'}
          >
            {isSpeaking ? (
              <>
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                  <path
                    fillRule="evenodd"
                    d="M9.383 3.076A1 1 0 0110 4v12a1 1 0 01-1.707.707L4.586 13H2a1 1 0 01-1-1V8a1 1 0 011-1h2.586l3.707-3.707a1 1 0 011.09-.217zM14.657 2.929a1 1 0 011.414 0A9.972 9.972 0 0119 10a9.972 9.972 0 01-2.929 7.071 1 1 0 01-1.414-1.414A7.971 7.971 0 0017 10c0-2.21-.894-4.208-2.343-5.657a1 1 0 010-1.414zm-2.829 2.828a1 1 0 011.415 0A5.983 5.983 0 0115 10a5.984 5.984 0 01-1.757 4.243 1 1 0 01-1.415-1.415A3.984 3.984 0 0013 10a3.983 3.983 0 00-1.172-2.828 1 1 0 010-1.415z"
                    clipRule="evenodd"
                  />
                </svg>
                Stop
              </>
            ) : (
              <>
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                  <path
                    fillRule="evenodd"
                    d="M9.383 3.076A1 1 0 0110 4v12a1 1 0 01-1.707.707L4.586 13H2a1 1 0 01-1-1V8a1 1 0 011-1h2.586l3.707-3.707a1 1 0 011.09-.217zM12.293 7.293a1 1 0 011.414 0L15 8.586l1.293-1.293a1 1 0 111.414 1.414L16.414 10l1.293 1.293a1 1 0 01-1.414 1.414L15 11.414l-1.293 1.293a1 1 0 01-1.414-1.414L13.586 10l-1.293-1.293a1 1 0 010-1.414z"
                    clipRule="evenodd"
                  />
                </svg>
                Speak Response
              </>
            )}
          </button>
        </div>
      )} */}

      {/* Error display */}
      {error && (
        <div className="p-2 bg-red-50 border border-red-200 rounded text-xs text-red-700">
          {error}
        </div>
      )}

      {/* Help text */}
      {!isListening && !isSpeaking && (
        <div className="text-xs text-gray-500 space-y-1">
          {isSupported.stt && (
            <p>
              💡 Click the microphone and speak (e.g., "change to line chart")
              {autoSubmit && ' - Auto-submits when you stop speaking'}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
