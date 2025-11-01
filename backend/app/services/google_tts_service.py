"""
Google Cloud Text-to-Speech Service
"""

import base64
from typing import Optional, List
from google.cloud import texttospeech_v1 as texttospeech
from google.api_core.exceptions import GoogleAPIError

from ..config import settings
from ..models.voice import TTSRequest, VoiceInfo


class GoogleTTSService:
    """Google Cloud Text-to-Speech service wrapper"""

    def __init__(self):
        """Initialize Google Cloud Text-to-Speech client"""
        self.client = texttospeech.TextToSpeechClient()

    def synthesize_speech(self, request: TTSRequest) -> str:
        """
        Synthesize speech using Google Cloud Text-to-Speech

        Args:
            request: TTSRequest with text and voice configuration

        Returns:
            Base64-encoded audio content

        Raises:
            GoogleAPIError: If the API call fails
        """
        # Set the text input
        synthesis_input = texttospeech.SynthesisInput(text=request.text)

        # Select voice
        voice = texttospeech.VoiceSelectionParams(
            language_code=request.language_code or settings.tts_language_code,
            name=request.voice_name or settings.tts_voice_name,
        )

        # Configure audio output
        audio_config = texttospeech.AudioConfig(
            audio_encoding=texttospeech.AudioEncoding.MP3,
            speaking_rate=request.speaking_rate,
            pitch=request.pitch,
            volume_gain_db=request.volume_gain_db,
        )

        try:
            # Perform text-to-speech request
            response = self.client.synthesize_speech(
                input=synthesis_input,
                voice=voice,
                audio_config=audio_config,
            )

            # Encode audio content as base64
            audio_content_b64 = base64.b64encode(response.audio_content).decode("utf-8")
            return audio_content_b64

        except GoogleAPIError as e:
            raise RuntimeError(f"Google Cloud Text-to-Speech API error: {str(e)}")

    def list_voices(self, language_code: Optional[str] = None) -> List[VoiceInfo]:
        """
        List available voices

        Args:
            language_code: Optional language code to filter voices (e.g., "en-US")

        Returns:
            List of VoiceInfo objects
        """
        try:
            # Request list of voices
            response = self.client.list_voices(language_code=language_code or "")

            voices = []
            for voice in response.voices:
                # Map gender enum to string
                gender_map = {
                    texttospeech.SsmlVoiceGender.MALE: "MALE",
                    texttospeech.SsmlVoiceGender.FEMALE: "FEMALE",
                    texttospeech.SsmlVoiceGender.NEUTRAL: "NEUTRAL",
                }
                gender = gender_map.get(voice.ssml_gender, "UNSPECIFIED")

                voices.append(
                    VoiceInfo(
                        name=voice.name,
                        language_codes=list(voice.language_codes),
                        gender=gender,
                        natural_sample_rate=voice.natural_sample_rate_hertz,
                    )
                )

            return voices

        except GoogleAPIError as e:
            raise RuntimeError(f"Google Cloud Text-to-Speech API error: {str(e)}")


# Singleton instance
_google_tts_service: Optional[GoogleTTSService] = None


def get_google_tts_service() -> GoogleTTSService:
    """Get or create Google TTS service singleton"""
    global _google_tts_service
    if _google_tts_service is None:
        _google_tts_service = GoogleTTSService()
    return _google_tts_service
