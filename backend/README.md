# Vega Config Tool - Backend API

FastAPI backend service for Google Cloud Speech integration (Speech-to-Text and Text-to-Speech).

## Overview

This backend provides enterprise-grade voice services using Google Cloud Speech APIs. It's designed to work seamlessly with the Vega Config Tool frontend, offering an alternative to browser-native Web Speech API for environments that require:

- Consistent cross-browser support
- Enterprise SLA and compliance
- On-premise or VPC deployment options
- Full control over data processing

## Features

- **Speech-to-Text (STT)**: Transcribe audio using Google Cloud Speech-to-Text
- **Text-to-Speech (TTS)**: Synthesize speech using Google Cloud Text-to-Speech
- **Voice Management**: List and configure available voices
- **Health Checks**: Monitor service status and configuration
- **CORS Support**: Works with any frontend origin
- **RESTful API**: Simple, well-documented endpoints

## Quick Start

### Prerequisites

- Python 3.9+
- Google Cloud account with Speech APIs enabled
- Service account with appropriate permissions

### Installation

```bash
# Create virtual environment
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Configure environment
cp .env.example .env
# Edit .env with your Google Cloud credentials
```

### Configuration

Edit `.env`:

```bash
# Google Cloud Configuration
GOOGLE_APPLICATION_CREDENTIALS=/path/to/service-account-key.json
GOOGLE_CLOUD_PROJECT=your-project-id

# API Configuration
API_HOST=0.0.0.0
API_PORT=8000
CORS_ORIGINS=http://localhost:5173,http://localhost:5174

# Voice Service Configuration
VOICE_SERVICE_PROVIDER=google
STT_LANGUAGE_CODE=en-US
TTS_LANGUAGE_CODE=en-US
TTS_VOICE_NAME=en-US-Neural2-F

# Development
DEBUG=True
```

### Run

```bash
python run.py
```

The API will be available at http://localhost:8000

## API Documentation

Once the server is running, visit:
- **Interactive docs**: http://localhost:8000/docs
- **ReDoc**: http://localhost:8000/redoc

### Endpoints

#### Health Check

```bash
GET /health
```

Response:
```json
{
  "status": "healthy",
  "service": "voice-api"
}
```

#### Voice Service Health

```bash
GET /api/voice/health
```

Response:
```json
{
  "status": "healthy",
  "service": "voice",
  "provider": "google",
  "google_cloud_configured": true
}
```

#### Speech-to-Text

```bash
POST /api/voice/stt
Content-Type: application/json

{
  "audio_content": "base64-encoded-audio-data",
  "language_code": "en-US",
  "sample_rate": 16000,
  "encoding": "WEBM_OPUS"
}
```

Response:
```json
{
  "success": true,
  "result": {
    "transcript": "change to line chart",
    "confidence": 0.95,
    "is_final": true
  }
}
```

#### Text-to-Speech

```bash
POST /api/voice/tts
Content-Type: application/json

{
  "text": "Chart updated successfully",
  "language_code": "en-US",
  "voice_name": "en-US-Neural2-F",
  "speaking_rate": 1.0,
  "pitch": 0.0
}
```

Response:
```json
{
  "success": true,
  "audio_content": "base64-encoded-mp3-data"
}
```

#### List Voices

```bash
GET /api/voice/voices?language_code=en-US
```

Response:
```json
{
  "success": true,
  "voices": [
    {
      "name": "en-US-Neural2-F",
      "language_codes": ["en-US"],
      "gender": "FEMALE",
      "natural_sample_rate": 24000
    }
  ]
}
```

## Architecture

```
backend/
├── app/
│   ├── __init__.py
│   ├── main.py              # FastAPI application
│   ├── config.py            # Configuration management
│   ├── api/
│   │   ├── __init__.py
│   │   └── voice.py         # Voice endpoints
│   ├── models/
│   │   ├── __init__.py
│   │   └── voice.py         # Pydantic models
│   └── services/
│       ├── __init__.py
│       ├── google_stt_service.py  # STT implementation
│       └── google_tts_service.py  # TTS implementation
├── requirements.txt
├── .env.example
├── run.py                   # Server entry point
└── README.md
```

## Development

### Code Style

```bash
# Format code
black app/

# Sort imports
isort app/

# Type checking
mypy app/
```

### Testing

```bash
pytest
```

## Deployment

### Docker

```dockerfile
FROM python:3.11-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY . .
CMD ["python", "run.py"]
```

```bash
docker build -t vega-voice-api .
docker run -p 8000:8000 \
  -e GOOGLE_APPLICATION_CREDENTIALS=/app/key.json \
  -v /path/to/key.json:/app/key.json \
  vega-voice-api
```

### Google Cloud Run

```bash
gcloud run deploy vega-voice-api \
  --source . \
  --region us-central1 \
  --allow-unauthenticated \
  --set-env-vars GOOGLE_CLOUD_PROJECT=YOUR_PROJECT_ID
```

### Kubernetes

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: vega-voice-api
spec:
  replicas: 3
  template:
    spec:
      containers:
      - name: api
        image: vega-voice-api:latest
        ports:
        - containerPort: 8000
        env:
        - name: GOOGLE_APPLICATION_CREDENTIALS
          value: /var/secrets/google/key.json
        volumeMounts:
        - name: google-credentials
          mountPath: /var/secrets/google
      volumes:
      - name: google-credentials
        secret:
          secretName: google-service-account-key
```

## Security

- **Service Account Keys**: Use Google Secret Manager or Kubernetes secrets
- **API Authentication**: Add JWT/OAuth if exposing publicly
- **CORS**: Configure `CORS_ORIGINS` to restrict access
- **Rate Limiting**: Add rate limiting middleware for production
- **HTTPS**: Always use HTTPS in production

## Monitoring

### Logging

The application uses Python's standard logging. Configure log level via environment:

```bash
LOG_LEVEL=INFO  # DEBUG, INFO, WARNING, ERROR
```

### Metrics

Integrate with:
- **Prometheus**: Add prometheus-fastapi-instrumentator
- **Google Cloud Monitoring**: Automatic with Cloud Run
- **Datadog**: Add ddtrace

### Health Checks

```bash
# Application health
curl http://localhost:8000/health

# Voice service health
curl http://localhost:8000/api/voice/health
```

## Troubleshooting

### "Module not found" errors

```bash
# Ensure you're in the virtual environment
source venv/bin/activate

# Reinstall dependencies
pip install -r requirements.txt
```

### "google_cloud_configured: false"

Check:
1. `GOOGLE_APPLICATION_CREDENTIALS` path is correct
2. Service account key file exists and is readable
3. Service account has required permissions

### CORS errors

Add your frontend URL to `CORS_ORIGINS` in `.env`:

```bash
CORS_ORIGINS=http://localhost:5173,http://your-frontend.com
```

## Support

For detailed setup instructions, see [GOOGLE_CLOUD_SETUP.md](../GOOGLE_CLOUD_SETUP.md)

## License

MIT License - see [LICENSE](../LICENSE) for details
