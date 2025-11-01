/**
 * Voice-enabled Input Field
 * Text input with embedded microphone button for voice input
 */

import { useState, useRef, useEffect } from 'react';
import { useVoiceAssistant } from '@/hooks/useVoiceAssistant';

interface VoiceInputFieldProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: (value?: string) => void;
  placeholder?: string;
  disabled?: boolean;
  isLoading?: boolean;
}

export function VoiceInputField({
  value,
  onChange,
  onSubmit,
  placeholder,
  disabled = false,
  isLoading = false,
}: VoiceInputFieldProps) {
  const {
    isListening,
    transcript,
    interimTranscript,
    error: voiceError,
    isSupported,
    startListening,
    stopListening,
    clearTranscript,
  } = useVoiceAssistant();

  const lastProcessedTranscript = useRef<string>('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Handle transcript
  useEffect(() => {
    if (transcript && transcript !== lastProcessedTranscript.current) {
      console.log('[VoiceInputField] New transcript:', transcript);
      lastProcessedTranscript.current = transcript;
      stopListening();
      onChange(transcript);

      // Auto-submit after brief delay
      setTimeout(() => {
        console.log('[VoiceInputField] Auto-submitting transcript');
        onSubmit(transcript);
      }, 300);
    }
  }, [transcript, onChange, onSubmit, stopListening]);

  const handleMicClick = () => {
    if (isListening) {
      stopListening();
    } else {
      lastProcessedTranscript.current = '';
      clearTranscript();
      startListening();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (value.trim() && !isLoading) {
        onSubmit();
      }
    }
  };

  return (
    <div className="space-y-2">
      {/* Input container with embedded mic button */}
      <div className="relative">
        <textarea
          ref={textareaRef}
          value={isListening ? interimTranscript || 'Listening...' : value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder || 'Type a command or click the microphone to speak...'}
          disabled={disabled || isListening}
          className={`w-full px-3 py-2 pr-12 border rounded text-sm resize-none focus:outline-none focus:ring-2 focus:ring-blue-500 ${
            isListening
              ? 'border-red-300 bg-red-50 text-gray-700 italic'
              : 'border-gray-300 bg-white'
          } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
          rows={3}
        />

        {/* Embedded microphone button */}
        {isSupported.stt && (
          <button
            type="button"
            onClick={handleMicClick}
            disabled={disabled}
            className={`absolute right-2 top-2 w-8 h-8 rounded-full flex items-center justify-center transition-all ${
              isListening
                ? 'bg-red-500 hover:bg-red-600 text-white animate-pulse'
                : 'bg-blue-500 hover:bg-blue-600 text-white hover:scale-110'
            } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
            title={isListening ? 'Stop listening' : 'Click to speak'}
          >
            {isListening ? (
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                <rect x="6" y="6" width="8" height="8" rx="1" />
              </svg>
            ) : (
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                <path d="M7 4a3 3 0 016 0v6a3 3 0 11-6 0V4zm4 10.93A7.001 7.001 0 0017 8a1 1 0 10-2 0A5 5 0 015 8a1 1 0 00-2 0 7.001 7.001 0 006 6.93V17H6a1 1 0 100 2h8a1 1 0 100-2h-3v-2.07z" />
              </svg>
            )}
          </button>
        )}
      </div>

      {/* Voice error display */}
      {voiceError && (
        <div className="text-xs text-red-600">
          {voiceError}
        </div>
      )}

      {/* Help text */}
      {!isListening && !voiceError && isSupported.stt && (
        <div className="text-xs text-gray-500">
          💡 Press <kbd className="px-1 py-0.5 bg-gray-100 border border-gray-300 rounded text-xs">Enter</kbd> to submit, or click 🎤 to speak
        </div>
      )}

      {/* Listening indicator */}
      {isListening && (
        <div className="text-xs text-red-600 flex items-center gap-2">
          <span className="inline-block w-2 h-2 bg-red-500 rounded-full animate-pulse"></span>
          Listening... (speak now, will auto-submit when you stop)
        </div>
      )}
    </div>
  );
}
