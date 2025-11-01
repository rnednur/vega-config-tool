"""
Voice API endpoints for Speech-to-Text and Text-to-Speech
"""

from fastapi import APIRouter, HTTPException
from typing import Optional

from ..models.voice import (
    STTRequest,
    STTResponse,
    STTResult,
    TTSRequest,
    TTSResponse,
    VoiceListResponse,
    HealthResponse,
)
from ..services.google_stt_service import get_google_stt_service
from ..services.google_tts_service import get_google_tts_service
from ..config import settings

router = APIRouter(prefix="/api/voice", tags=["voice"])


@router.post("/stt", response_model=STTResponse)
async def speech_to_text(request: STTRequest):
    """
    Convert speech to text using Google Cloud Speech-to-Text

    Args:
        request: STTRequest with base64-encoded audio

    Returns:
        STTResponse with transcript and confidence
    """
    try:
        stt_service = get_google_stt_service()
        result = stt_service.transcribe_audio(request)

        return STTResponse(
            success=True,
            result=result,
        )

    except Exception as e:
        return STTResponse(
            success=False,
            error=str(e),
        )


@router.post("/tts", response_model=TTSResponse)
async def text_to_speech(request: TTSRequest):
    """
    Convert text to speech using Google Cloud Text-to-Speech

    Args:
        request: TTSRequest with text and voice configuration

    Returns:
        TTSResponse with base64-encoded audio
    """
    try:
        tts_service = get_google_tts_service()
        audio_content = tts_service.synthesize_speech(request)

        return TTSResponse(
            success=True,
            audio_content=audio_content,
        )

    except Exception as e:
        return TTSResponse(
            success=False,
            error=str(e),
        )


@router.get("/voices", response_model=VoiceListResponse)
async def list_voices(language_code: Optional[str] = None):
    """
    List available voices from Google Cloud Text-to-Speech

    Args:
        language_code: Optional language code to filter (e.g., "en-US")

    Returns:
        VoiceListResponse with list of available voices
    """
    try:
        tts_service = get_google_tts_service()
        voices = tts_service.list_voices(language_code)

        return VoiceListResponse(
            success=True,
            voices=voices,
        )

    except Exception as e:
        return VoiceListResponse(
            success=False,
            error=str(e),
        )


@router.get("/health", response_model=HealthResponse)
async def health_check():
    """
    Health check endpoint for voice services

    Returns:
        HealthResponse with service status
    """
    import os

    google_configured = bool(
        settings.google_application_credentials
        and os.path.exists(settings.google_application_credentials)
    )

    return HealthResponse(
        status="healthy" if google_configured else "degraded",
        service="voice",
        provider=settings.voice_service_provider,
        google_cloud_configured=google_configured,
    )
