"""
FastAPI main application
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .config import settings
from .api import voice

# Create FastAPI app
app = FastAPI(
    title="Vega Config Tool Voice API",
    description="Backend API for Google Cloud Speech services",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
)

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(voice.router)


@app.get("/")
async def root():
    """Root endpoint"""
    return {
        "service": "Vega Config Tool Voice API",
        "version": "1.0.0",
        "provider": settings.voice_service_provider,
        "docs": "/docs",
    }


@app.get("/health")
async def health():
    """Health check endpoint"""
    return {"status": "healthy", "service": "voice-api"}
