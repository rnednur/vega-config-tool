# Google Cloud Speech Setup Guide

This guide walks you through setting up Google Cloud Speech services (Speech-to-Text and Text-to-Speech) for enterprise deployments of the Vega Config Tool.

## Overview

The Vega Config Tool supports two voice service providers:

1. **Web Speech API** (default)
   - Browser-native, no setup required
   - Free, but limited browser support
   - Audio processed by browser's cloud services (Chrome/Edge)

2. **Google Cloud Speech** (enterprise)
   - Requires Google Cloud account and setup
   - Full control, enterprise SLA
   - Works in all browsers
   - Recommended for enterprise deployments

## Prerequisites

- Google Cloud Platform account
- Node.js 18+ and npm
- Python 3.9+ (for backend)
- Git

## Part 1: Google Cloud Setup

### Step 1: Create Google Cloud Project

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select an existing one
3. Note your **Project ID** (you'll need this later)

### Step 2: Enable Required APIs

Enable the following APIs in your project:

```bash
# Using gcloud CLI (recommended)
gcloud services enable speech.googleapis.com
gcloud services enable texttospeech.googleapis.com
```

Or enable via the console:
- Go to **APIs & Services > Library**
- Search for "Cloud Speech-to-Text API" and enable it
- Search for "Cloud Text-to-Speech API" and enable it

### Step 3: Create Service Account

1. Go to **IAM & Admin > Service Accounts**
2. Click **Create Service Account**
3. Configure:
   - **Name**: `vega-voice-service`
   - **ID**: `vega-voice-service` (auto-generated)
   - **Description**: "Service account for Vega Config Tool voice services"

### Step 4: Grant Permissions

Grant the following roles to the service account:

- **Cloud Speech Client** (`roles/speech.client`)
- **Cloud Text-to-Speech Client** (`roles/cloudtts.client`)

```bash
# Using gcloud CLI
gcloud projects add-iam-policy-binding YOUR_PROJECT_ID \
  --member="serviceAccount:vega-voice-service@YOUR_PROJECT_ID.iam.gserviceaccount.com" \
  --role="roles/speech.client"

gcloud projects add-iam-policy-binding YOUR_PROJECT_ID \
  --member="serviceAccount:vega-voice-service@YOUR_PROJECT_ID.iam.gserviceaccount.com" \
  --role="roles/cloudtts.client"
```

### Step 5: Create and Download Service Account Key

1. Go to the service account you created
2. Click **Keys** tab
3. Click **Add Key > Create new key**
4. Select **JSON** format
5. Click **Create** - this downloads a JSON file
6. **Save this file securely** - you'll need it for the backend

⚠️ **Security Note**: This key file provides full access to the APIs. Keep it secure and never commit it to version control.

## Part 2: Backend Setup

### Step 1: Install Backend Dependencies

```bash
cd vega_config_tool/backend

# Create virtual environment (recommended)
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt
```

### Step 2: Configure Environment Variables

1. Copy the example env file:
```bash
cp .env.example .env
```

2. Edit `.env` and configure:
```bash
# Google Cloud Configuration
GOOGLE_APPLICATION_CREDENTIALS=/path/to/your/service-account-key.json
GOOGLE_CLOUD_PROJECT=your-project-id

# API Configuration
API_HOST=0.0.0.0
API_PORT=8000
CORS_ORIGINS=http://localhost:5173,http://localhost:5174,http://localhost:5175,http://localhost:5176

# Voice Service Configuration
VOICE_SERVICE_PROVIDER=google
STT_LANGUAGE_CODE=en-US
TTS_LANGUAGE_CODE=en-US
TTS_VOICE_NAME=en-US-Neural2-F

# Development
DEBUG=True
```

**Important fields:**
- `GOOGLE_APPLICATION_CREDENTIALS`: Full path to your service account JSON key
- `GOOGLE_CLOUD_PROJECT`: Your Google Cloud project ID
- `CORS_ORIGINS`: Add your frontend URLs (comma-separated)

### Step 3: Test Backend

Start the backend server:

```bash
python run.py
```

You should see:
```
INFO:     Started server process
INFO:     Uvicorn running on http://0.0.0.0:8000
```

Test the health endpoint:
```bash
curl http://localhost:8000/api/voice/health
```

Expected response:
```json
{
  "status": "healthy",
  "service": "voice",
  "provider": "google",
  "google_cloud_configured": true
}
```

## Part 3: Frontend Setup

### Step 1: Configure Frontend

1. Copy the example env file:
```bash
cd vega_config_tool
cp .env.example .env
```

2. Edit `.env`:
```bash
# Voice Service Configuration
VITE_VOICE_PROVIDER=backend
VITE_BACKEND_API_URL=http://localhost:8000
```

**Configuration Options:**
- `VITE_VOICE_PROVIDER`:
  - `webspeech` (default): Use browser-native Web Speech API
  - `backend`: Use Google Cloud via backend API
- `VITE_BACKEND_API_URL`: Backend API URL (only needed for `backend` provider)

### Step 2: Install Frontend Dependencies

```bash
npm install
```

### Step 3: Start Frontend

```bash
npm run dev
```

The frontend will be available at http://localhost:5173 (or similar)

## Part 4: Testing the Integration

### Test Speech-to-Text

1. Open the Vega Config Tool in your browser
2. Go to the **AI Panel**
3. Click the **microphone button** in the input field
4. Speak a command (e.g., "change to line chart")
5. The transcript should appear and auto-submit

### Test Text-to-Speech

1. In the AI Panel, type a command and submit
2. The AI response will be synthesized to speech automatically
3. (Note: TTS auto-speak may be disabled by default - check VoiceControl component)

### Test Available Voices

Open the browser console and run:
```javascript
fetch('http://localhost:8000/api/voice/voices?language_code=en-US')
  .then(r => r.json())
  .then(data => console.log(data.voices));
```

This will list all available Google Cloud voices for English (US).

## Part 5: Production Deployment

### Backend Deployment

#### Option 1: Docker (Recommended)

Create `backend/Dockerfile`:
```dockerfile
FROM python:3.11-slim

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

# Copy service account key (from build secrets)
ARG GOOGLE_CREDENTIALS
RUN echo "$GOOGLE_CREDENTIALS" > /app/service-account-key.json

ENV GOOGLE_APPLICATION_CREDENTIALS=/app/service-account-key.json

CMD ["python", "run.py"]
```

Build and run:
```bash
docker build --build-arg GOOGLE_CREDENTIALS="$(cat service-account-key.json)" -t vega-voice-api .
docker run -p 8000:8000 vega-voice-api
```

#### Option 2: Cloud Run (Serverless)

```bash
# Deploy to Cloud Run
gcloud run deploy vega-voice-api \
  --source . \
  --region us-central1 \
  --allow-unauthenticated \
  --set-env-vars GOOGLE_CLOUD_PROJECT=YOUR_PROJECT_ID
```

Cloud Run will automatically use the service account for authentication.

### Frontend Deployment

Update `.env.production`:
```bash
VITE_VOICE_PROVIDER=backend
VITE_BACKEND_API_URL=https://your-backend-url.com
```

Build and deploy:
```bash
npm run build
# Deploy dist/ folder to your hosting service
```

## Troubleshooting

### Backend Issues

#### "google_cloud_configured: false"

**Problem**: Backend can't find the service account key.

**Solution**:
1. Check the path in `GOOGLE_APPLICATION_CREDENTIALS`
2. Ensure the file exists and is readable
3. Use an absolute path, not relative

#### "Permission denied" errors

**Problem**: Service account doesn't have required permissions.

**Solution**:
1. Verify the service account has `roles/speech.client` and `roles/cloudtts.client`
2. Check IAM permissions in Google Cloud Console

#### "CORS" errors in browser console

**Problem**: Backend is blocking requests from frontend.

**Solution**:
1. Add your frontend URL to `CORS_ORIGINS` in backend `.env`
2. Restart the backend server

### Frontend Issues

#### "Speech recognition error: ..."

**Problem**: Can't connect to backend or backend error.

**Solution**:
1. Check backend is running: `curl http://localhost:8000/health`
2. Verify `VITE_BACKEND_API_URL` is correct
3. Check browser console for network errors

#### Voice input button doesn't appear

**Problem**: Browser doesn't support MediaRecorder API.

**Solution**:
- Use a modern browser (Chrome, Edge, Firefox, Safari)
- HTTPS is required for microphone access (or use localhost)

## Cost Estimation

Google Cloud Speech services pricing (as of 2024):

### Speech-to-Text
- **First 60 minutes/month**: Free
- **Standard model**: $0.006/15 seconds ($1.44/hour)
- **Enhanced model**: $0.009/15 seconds ($2.16/hour)

### Text-to-Speech
- **Standard voices**: $4.00 per 1M characters
- **WaveNet voices**: $16.00 per 1M characters
- **Neural2 voices**: $16.00 per 1M characters

**Example usage**:
- 1000 voice commands/month @ 5 sec each = 83 minutes = **~$0.50**
- 1000 TTS responses @ 100 chars each = 100K chars = **$1.60**
- **Total: ~$2/month for 1000 interactions**

For enterprise volume pricing, contact Google Cloud sales.

## Security Best Practices

1. **Never commit service account keys to version control**
   - Add `*.json` to `.gitignore`
   - Use secret management tools (Google Secret Manager, AWS Secrets Manager)

2. **Rotate service account keys regularly**
   - Create new keys every 90 days
   - Delete old keys after rotation

3. **Use least-privilege IAM roles**
   - Only grant `speech.client` and `cloudtts.client` roles
   - Don't use project owner or editor roles

4. **Enable audit logging**
   - Monitor API usage in Cloud Console
   - Set up alerts for unusual activity

5. **Use VPC Service Controls** (enterprise)
   - Restrict API access to specific networks
   - Prevent data exfiltration

## Support and Resources

- **Google Cloud Speech-to-Text Docs**: https://cloud.google.com/speech-to-text/docs
- **Google Cloud Text-to-Speech Docs**: https://cloud.google.com/text-to-speech/docs
- **Voice samples**: https://cloud.google.com/text-to-speech/docs/voices
- **Pricing**: https://cloud.google.com/speech-to-text/pricing

## Next Steps

Once you have the Google Cloud integration working:

1. **Customize voices**: Choose different Neural2 voices for better quality
2. **Add language support**: Configure multiple languages for international users
3. **Implement streaming STT**: For real-time transcription (see `google_stt_service.py`)
4. **Monitor usage**: Set up Cloud Monitoring dashboards
5. **Optimize costs**: Use standard voices for non-critical use cases

Congratulations! You now have enterprise-grade voice services running with Google Cloud! 🎉
