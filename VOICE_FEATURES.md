# Voice Control Features

## Overview

The Vega Config Tool now includes voice control capabilities powered by the Web Speech API, providing enterprise-friendly text-to-speech (TTS) and speech-to-text (STT) functionality without external dependencies.

## Features

### 1. Speech-to-Text (STT) - Voice Commands
Speak your chart modification commands instead of typing them.

**How to use:**
1. Navigate to the AI Panel
2. Enable "Voice Control" checkbox
3. Click the "Voice Input" button
4. Speak your command (e.g., "change to line chart")
5. Stop speaking - the command will **automatically submit** when speech ends!
   - The command populates in the text area
   - After a brief pause (300ms), it auto-submits
   - No need to click "Apply Command" manually

**Examples:**
- "change to line chart"
- "color by Region"
- "show top 10 by Sales"
- "make it a bar chart"
- "sort by Sales descending"

### 2. Text-to-Speech (TTS) - Voice Feedback
Have the AI assistant read responses aloud.

**How to use:**
1. After a command is processed, a "Speak Response" button appears
2. Click the button to hear the AI response
3. Click "Stop" to interrupt speech

## Technical Implementation

### Architecture

```
Voice Control Flow:
┌─────────────────┐
│  User speaks    │
└────────┬────────┘
         │
         ▼
┌─────────────────────────┐
│  Web Speech API (STT)   │
│  - Browser native       │
│  - No external services │
└────────┬────────────────┘
         │
         ▼
┌─────────────────────────┐
│  Command Processing     │
│  - Regex or GenAI mode  │
└────────┬────────────────┘
         │
         ▼
┌─────────────────────────┐
│  Chart Update           │
└────────┬────────────────┘
         │
         ▼
┌─────────────────────────┐
│  Voice Feedback (TTS)   │
│  - Browser native       │
│  - Optional auto-speak  │
└─────────────────────────┘
```

### Components

#### `services/ttsService.ts`
Text-to-Speech service using Web Speech Synthesis API.

**Features:**
- Voice selection (Google, Microsoft, system voices)
- Rate, pitch, and volume control
- Pause/resume/stop controls
- Voice listing by language

**API:**
```typescript
const tts = getTTSService();

// Speak text
tts.speak('Hello world', {
  rate: 1.0,
  pitch: 1.0,
  volume: 1.0
}, {
  onStart: () => console.log('Started'),
  onEnd: () => console.log('Finished'),
  onError: (err) => console.error(err)
});

// Get available voices
const voices = tts.getVoices();

// Stop speaking
tts.stop();
```

#### `services/sttService.ts`
Speech-to-Text service using Web Speech Recognition API.

**Features:**
- Continuous or single-shot recognition
- Interim results (real-time transcription)
- Confidence scores
- Multiple language support

**API:**
```typescript
const stt = getSTTService();

stt.start({
  lang: 'en-US',
  continuous: false,
  interimResults: true,
  maxAlternatives: 1
}, {
  onResult: (result) => {
    console.log(result.transcript, result.confidence);
  },
  onError: (error) => console.error(error),
  onStart: () => console.log('Listening...'),
  onEnd: () => console.log('Stopped')
});

// Stop listening
stt.stop();
```

#### `hooks/useVoiceAssistant.ts`
React hook that combines TTS and STT services.

**Usage:**
```typescript
const {
  isListening,
  isSpeaking,
  transcript,
  interimTranscript,
  error,
  isSupported,
  startListening,
  stopListening,
  speak,
  stopSpeaking
} = useVoiceAssistant();
```

#### `components/VoiceControl.tsx`
UI component for voice input/output controls.

**Props:**
```typescript
interface VoiceControlProps {
  onTranscript: (text: string) => void;  // Callback when speech is recognized
  onAutoSubmit?: () => void;              // Callback when auto-submit is triggered
  responseText?: string;                  // Text to read aloud
  autoSpeak?: boolean;                    // Auto-speak responses (default: false)
  autoSubmit?: boolean;                   // Auto-submit after speech ends (default: true)
  className?: string;
}
```

## Browser Support

### Fully Supported
- ✅ **Chrome/Chromium** (Desktop & Mobile)
  - STT: Excellent
  - TTS: Excellent
  - Voices: Google voices available

- ✅ **Microsoft Edge** (Desktop & Mobile)
  - STT: Excellent
  - TTS: Excellent
  - Voices: Microsoft voices available

- ✅ **Safari** (Desktop & iOS)
  - STT: Good
  - TTS: Good
  - Voices: System voices

### Partially Supported
- ⚠️ **Firefox** (Desktop)
  - STT: Not available
  - TTS: Good
  - Note: Firefox doesn't support Web Speech Recognition API

### Not Supported
- ❌ **Internet Explorer**
- ❌ **Older browsers**

## Privacy & Security

### Enterprise-Friendly Features

1. **Browser-Native APIs**
   - Uses standard Web Speech API (no custom services)
   - No API keys required for voice features
   - No additional subscriptions or accounts needed

2. **Local Processing (Partial)**
   - Text-to-speech synthesis is **always local** (no data sent externally)
   - Speech recognition **varies by browser**:
     - **Safari** (on supported devices): Processes on-device (fully local)
     - **Chrome/Edge**: Audio is sent to cloud servers (Google/Microsoft)
     - **Firefox**: Not supported

3. **Browser Permissions**
   - Microphone access required for STT
   - Browser will prompt for permission
   - Permission can be revoked anytime in browser settings

4. **Data Privacy**
   - Transcripts are ephemeral (not stored)
   - No telemetry or analytics sent
   - Complies with enterprise security requirements

### Security Considerations

- **Microphone Access**: Users must grant permission
- **HTTPS Required**: Web Speech API requires secure context
- **User Control**: Voice features are opt-in (disabled by default)
- **No Persistent Storage**: Voice data is not saved to disk by this application
- **Cloud Processing (Chrome/Edge)**: 
  - Audio is transmitted to Google/Microsoft servers for speech recognition
  - Processing subject to vendor privacy policies
  - No control over data retention or processing location
  - Network connection required for STT in Chrome/Edge
  - Safari may offer on-device processing (more private)

## Configuration

### Enabling/Disabling Voice Control

Voice control can be toggled per session:

1. **UI Toggle**: Check/uncheck "Voice Control" in AI Panel
2. **Persistent Preference**: Setting is saved to `localStorage`

### Storage Keys

```typescript
// Voice feature preference
localStorage.getItem('vega_widget_voice_enabled') // 'true' or 'false'
```

## Accessibility

Voice control enhances accessibility for:
- Users with motor disabilities
- Users who prefer voice interaction
- Hands-free operation scenarios
- Mobile device users

## Limitations

1. **Browser Dependency**
   - Relies on browser implementation
   - Quality varies by browser/OS
   - Some browsers don't support STT (Firefox)

2. **Language Support**
   - STT language support varies by browser
   - TTS voice quality varies by platform
   - Default language is English (en-US)

3. **Accuracy**
   - STT accuracy depends on:
     - Microphone quality
     - Background noise
     - Speaker accent/pronunciation
     - Browser's speech recognition engine

4. **Network & Cloud Processing (Chrome/Edge)**
   - Chrome's STT **does use cloud processing** - audio sent to Google servers
   - Edge's STT **does use cloud processing** - audio sent to Microsoft servers
   - Requires internet connection for STT in Chrome/Edge
   - Safari may offer offline/on-device processing (depends on device)
   - TTS works offline in all browsers (fully local)

## Auto-Submit Feature

The voice control includes intelligent auto-submit functionality:

**How it works:**
1. User clicks "Voice Input" and speaks a command
2. Web Speech API detects when speech ends
3. Transcript is finalized
4. After 300ms delay (to ensure state updates), command auto-submits
5. Chart updates automatically!

**Benefits:**
- ✅ Seamless hands-free operation
- ✅ No need to click "Apply Command" button
- ✅ Natural conversation flow
- ✅ Faster workflow

**Configuration:**
```typescript
<VoiceControl
  onTranscript={(text) => setCommand(text)}
  onAutoSubmit={handleSubmit}
  autoSubmit={true}  // Enable auto-submit (default)
/>
```

Set `autoSubmit={false}` to disable and require manual submission.

## Future Enhancements

Potential future improvements:
- [ ] Support for alternative open-source STT/TTS engines
- [ ] Custom wake word detection
- [ ] Voice command shortcuts
- [ ] Multi-language support UI
- [ ] Voice activity detection (auto-start on speech)
- [ ] Configurable auto-submit delay
- [ ] Integration with enterprise TTS/STT services (optional)

## Troubleshooting

### Voice Input Not Working

1. **Check Browser Support**
   - Use Chrome, Edge, or Safari
   - Firefox doesn't support Web Speech Recognition

2. **Check Permissions**
   - Browser must have microphone access
   - Check browser permission settings
   - HTTPS required (works on localhost too)

3. **Check Microphone**
   - Test microphone in system settings
   - Ensure it's not muted
   - Try different microphone if available

### Voice Output Not Working

1. **Check Browser Support**
   - All modern browsers support TTS
   - Voices may vary

2. **Check System Volume**
   - Ensure system volume is not muted
   - Check browser tab is not muted

3. **Check Voice Availability**
   - Wait for voices to load
   - Try refreshing the page

### Poor Recognition Accuracy

1. **Improve Environment**
   - Reduce background noise
   - Speak clearly and at normal pace
   - Use better microphone

2. **Use Specific Commands**
   - Use exact field names from your data
   - Speak punctuation where needed
   - Keep commands concise

## Developer Guide

### Adding Voice Control to Your Component

```typescript
import { useVoiceAssistant } from '@/hooks/useVoiceAssistant';

function MyComponent() {
  const { startListening, speak } = useVoiceAssistant();

  const handleVoiceCommand = () => {
    startListening((transcript) => {
      console.log('User said:', transcript);
      // Process command
      speak('Command received!');
    });
  };

  return <button onClick={handleVoiceCommand}>Voice Command</button>;
}
```

### Customizing TTS Voice

```typescript
import { getTTSService } from '@/services/ttsService';

const tts = getTTSService();
const voices = tts.getVoices();
const preferredVoice = voices.find(v => v.name.includes('Google'));

tts.speak('Custom voice', { voice: preferredVoice });
```

### Error Handling

```typescript
const { error } = useVoiceAssistant();

useEffect(() => {
  if (error) {
    console.error('Voice error:', error);
    // Show user-friendly error message
  }
}, [error]);
```

## References

- [Web Speech API - MDN](https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API)
- [SpeechRecognition API](https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition)
- [SpeechSynthesis API](https://developer.mozilla.org/en-US/docs/Web/API/SpeechSynthesis)
- [Browser Compatibility](https://caniuse.com/speech-recognition)
