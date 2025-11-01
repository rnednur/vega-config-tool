"""
Google Cloud Speech-to-Text Service
"""

import base64
from typing import Optional
from google.cloud import speech_v1 as speech
from google.api_core.exceptions import GoogleAPIError

from ..config import settings
from ..models.voice import STTRequest, STTResult


class GoogleSTTService:
    """Google Cloud Speech-to-Text service wrapper"""

    def __init__(self):
        """Initialize Google Cloud Speech client"""
        self.client = speech.SpeechClient()

    def transcribe_audio(self, request: STTRequest) -> STTResult:
        """
        Transcribe audio using Google Cloud Speech-to-Text

        Args:
            request: STTRequest with audio content and configuration

        Returns:
            STTResult with transcript and confidence score

        Raises:
            GoogleAPIError: If the API call fails
        """
        # Decode base64 audio content
        audio_content = base64.b64decode(request.audio_content)

        # Configure audio settings
        audio = speech.RecognitionAudio(content=audio_content)

        # Map encoding string to enum
        encoding_map = {
            "LINEAR16": speech.RecognitionConfig.AudioEncoding.LINEAR16,
            "WEBM_OPUS": speech.RecognitionConfig.AudioEncoding.WEBM_OPUS,
            "MP3": speech.RecognitionConfig.AudioEncoding.MP3,
            "FLAC": speech.RecognitionConfig.AudioEncoding.FLAC,
        }
        encoding = encoding_map.get(request.encoding, speech.RecognitionConfig.AudioEncoding.LINEAR16)

        # Configure recognition settings
        config = speech.RecognitionConfig(
            encoding=encoding,
            sample_rate_hertz=request.sample_rate,
            language_code=request.language_code or settings.stt_language_code,
            enable_automatic_punctuation=True,
            model="default",  # Can use "command_and_search" for short commands
        )

        # Perform synchronous speech recognition
        try:
            response = self.client.recognize(config=config, audio=audio)

            # Extract best result
            if response.results:
                result = response.results[0]
                if result.alternatives:
                    alternative = result.alternatives[0]
                    return STTResult(
                        transcript=alternative.transcript,
                        confidence=alternative.confidence,
                        is_final=True,
                    )

            # No results found
            return STTResult(
                transcript="",
                confidence=0.0,
                is_final=True,
            )

        except GoogleAPIError as e:
            raise RuntimeError(f"Google Cloud Speech API error: {str(e)}")

    async def transcribe_stream(self, audio_stream):
        """
        Streaming transcription (for future implementation)

        Args:
            audio_stream: AsyncIterator of audio chunks

        Yields:
            STTResult objects as transcription progresses
        """
        # TODO: Implement streaming recognition
        # This would use client.streaming_recognize() with a generator
        pass


# Singleton instance
_google_stt_service: Optional[GoogleSTTService] = None


def get_google_stt_service() -> GoogleSTTService:
    """Get or create Google STT service singleton"""
    global _google_stt_service
    if _google_stt_service is None:
        _google_stt_service = GoogleSTTService()
    return _google_stt_service
