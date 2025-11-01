"""
Pydantic models for voice API requests and responses
"""

from typing import Optional, List
from pydantic import BaseModel, Field


class STTRequest(BaseModel):
    """Speech-to-Text request model"""
    audio_content: str = Field(..., description="Base64-encoded audio data")
    language_code: Optional[str] = Field("en-US", description="Language code (e.g., en-US)")
    sample_rate: Optional[int] = Field(16000, description="Audio sample rate in Hz")
    encoding: Optional[str] = Field("LINEAR16", description="Audio encoding (LINEAR16, WEBM_OPUS, etc.)")


class STTResult(BaseModel):
    """Speech-to-Text result"""
    transcript: str = Field(..., description="Transcribed text")
    confidence: float = Field(..., description="Confidence score (0-1)")
    is_final: bool = Field(True, description="Whether this is the final result")


class STTResponse(BaseModel):
    """Speech-to-Text API response"""
    success: bool
    result: Optional[STTResult] = None
    error: Optional[str] = None


class TTSRequest(BaseModel):
    """Text-to-Speech request model"""
    text: str = Field(..., description="Text to synthesize")
    language_code: Optional[str] = Field("en-US", description="Language code")
    voice_name: Optional[str] = Field(None, description="Specific voice name (e.g., en-US-Neural2-F)")
    speaking_rate: Optional[float] = Field(1.0, description="Speaking rate (0.25 to 4.0)")
    pitch: Optional[float] = Field(0.0, description="Pitch adjustment (-20.0 to 20.0)")
    volume_gain_db: Optional[float] = Field(0.0, description="Volume gain in dB")


class TTSResponse(BaseModel):
    """Text-to-Speech API response"""
    success: bool
    audio_content: Optional[str] = Field(None, description="Base64-encoded audio data")
    error: Optional[str] = None


class VoiceInfo(BaseModel):
    """Voice information"""
    name: str
    language_codes: List[str]
    gender: str
    natural_sample_rate: int


class VoiceListResponse(BaseModel):
    """List of available voices"""
    success: bool
    voices: Optional[List[VoiceInfo]] = None
    error: Optional[str] = None


class HealthResponse(BaseModel):
    """Health check response"""
    status: str
    service: str
    provider: str
    google_cloud_configured: bool
