# VIDEO RENDER PIPELINE - Complete Project Configuration
# Version 2.0 - Full Auto Pipeline

---

## 📋 Tổng Quan

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                    VIDEO PIPELINE v2.0                                      │
│                 Full Auto: Topic → Video                                    │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  TOPIC        SCRIPT      VOICE       IMAGE       CAPTIONS    VIDEO         │
│  ─────        ──────      ─────       ─────       ────────    ──────        │
│                                                                              │
│  "Python    → OpenRouter → Edge-TTS → Pollinations → Whisper  → FFmpeg     │
│   Tutorial"   (FREE)      (FREE)      (FREE)       (LOCAL)     (9:16)       │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## 📁 File Structure

```
pod-automation/
├── ┌─────────────────────────────────────────────────────────────────────┐
│  │ CORE MODULES                                                          │
│  ├─────────────────────────────────────────────────────────────────────┤
│  │ video-pipeline.js        🎯 Main orchestrator                        │
│  │ script-generator.js      📝 OpenRouter LLM (FREE script)            │
│  │ voice-tts.js             🎤 Edge-TTS (FREE voice)                   │
│  │ video-fetcher.js         🖼️ AI Image/Video (Pollinations)          │
│  │ video-compose.js         🎬 FFmpeg rendering                         │
│  │ captions-generator.js   📝 Faster-Whisper (LOCAL captions)          │
│  └─────────────────────────────────────────────────────────────────────┘
│
├── data/
│   ├── prompts/             → Input topics / generated scripts
│   ├── footage/             → AI images and video clips
│   ├── voice/               → TTS voiceover files
│   ├── captions/            → SRT/ASS subtitle files
│   ├── output/              → Final rendered videos
│   └── temp/                → Intermediate files
│
├── VIDEO_PIPELINE_CONFIG.md  ← This file
└── .env                     ← API Keys (copy from .env.example)
```

---

## 🚀 Quick Start

### 1. Generate Video từ Topic (Auto)

```bash
# Auto: Script → Voice → Images → Video
node video-pipeline.js --topic "how to learn python in 10 minutes"
```

### 2. Generate Video từ PROMPTS.md (Manual)

```bash
# Manual: Sử dụng script có sẵn
node video-pipeline.js --file data/prompts/my-script.md
```

### 3. Chạy từng bước riêng

```bash
# Script generation
node script-generator.js generate "history of moon"

# Voice generation  
node voice-tts.js "Hello world, this is a test"

# AI Image generation
node video-fetcher.js ai-image "beautiful landscape"

# AI Video (Ken Burns)
node video-fetcher.js ai-video "ocean waves"

# Captions
node captions-generator.js voice.mp3 subtitles.srt
```

---

## 🔑 API Keys (Optional - Many are FREE!)

| Service | Required | Cost | Link |
|---------|----------|------|------|
| **OpenRouter** | ⭐ Optional | FREE tier | [openrouter.ai](https://openrouter.ai) |
| **Pollinations** | ❌ FREE | $0 | No key needed |
| **Edge-TTS** | ❌ FREE | $0 | No key needed |
| **ElevenLabs** | Optional | $$-$$$ | [elevenlabs.io](https://elevenlabs.io) |
| **faster-whisper** | ❌ LOCAL | $0 | `pip install faster-whisper` |

---

## ⚙️ Configuration (.env)

```bash
# ============================================
# SCRIPT GENERATION
# ============================================

# OpenRouter - Get FREE key at https://openrouter.ai/
OPENROUTER_API_KEY=your-openrouter-key-here

# ============================================
# AI IMAGE GENERATION (FREE - No key needed)
# ============================================
# Pollinations - Already works without config

# OpenAI DALL-E (optional, higher quality)
OPENAI_API_KEY=sk-your-key-here

# ============================================
# TTS / VOICEOVER
# ============================================

# Edge-TTS - Already works, no key needed
# Just use voice-tts.js directly

# ElevenLabs (optional - better quality)
ELEVENLABS_API_KEY=your-key-here

# ============================================
# STOCK FOOTAGE (Optional)
# ============================================

PEXELS_API_KEY=your-pexels-key-here
PIXABAY_API_KEY=your-pixabay-key-here
```

---

## 📊 Pipeline Flow (Detailed)

```
┌─────────────────────────────────────────────────────────────────────────────┐
│ STEP 1: SCRIPT GENERATION                                                    │
├─────────────────────────────────────────────────────────────────────────────┤
│ Input: Topic ("how to learn python")                                        │
│        ↓                                                                    │
│ OpenRouter (deepseek/deepseek-chat - FREE)                                  │
│        ↓                                                                    │
│ Output: PROMPTS.md with scenes                                              │
│                                                                              │
│ Example:                                                                    │
│ # Python Tutorial                                                           │
│ ## Scene 1: Introduction                                                    │
│ Python is one of the most popular programming languages...                  │
│                                                                              │
│ ## Scene 2: Installation                                                   │
│ To install Python, visit python.org...                                      │
└─────────────────────────────────────────────────────────────────────────────┘
                                    ↓
┌─────────────────────────────────────────────────────────────────────────────┐
│ STEP 2: VOICE GENERATION                                                    │
├─────────────────────────────────────────────────────────────────────────────┤
│ Input: Scene text                                                           │
│        ↓                                                                    │
│ Edge-TTS (Microsoft - FREE) or ElevenLabs                                   │
│        ↓                                                                    │
│ Output: scene_1.mp3, scene_2.mp3...                                          │
│                                                                              │
│ Voices available:                                                           │
│ - en-US-JennyNeural (Female)                                                │
│ - en-US-GuyNeural (Male)                                                    │
│ - vi-VN-HoaiMyNeural (Vietnamese Female)                                     │
└─────────────────────────────────────────────────────────────────────────────┘
                                    ↓
┌─────────────────────────────────────────────────────────────────────────────┐
│ STEP 3: IMAGE GENERATION                                                    │
├─────────────────────────────────────────────────────────────────────────────┤
│ Input: Keywords from scene text                                              │
│        ↓                                                                    │
│ Pollinations AI (flux-realism - FREE, no key)                              │
│        ↓                                                                    │
│ Output: ai_123456.png (1920x1080)                                           │
│                                                                              │
│ Resolution: 1920x1080 (16:9) or custom                                      │
│ Model: flux-realism (default), flux-anime, turbo                           │
└─────────────────────────────────────────────────────────────────────────────┘
                                    ↓
┌─────────────────────────────────────────────────────────────────────────────┐
│ STEP 4: VIDEO GENERATION (Ken Burns Effect)                                │
├─────────────────────────────────────────────────────────────────────────────┤
│ Input: AI Image                                                              │
│        ↓                                                                    │
│ FFmpeg (zoompan filter)                                                      │
│        ↓                                                                    │
│ Output: ai_video_123.mp4 (5 seconds, 720p)                                 │
│                                                                              │
│ Effect: Slow zoom + pan (Ken Burns)                                          │
│ Duration: 5 seconds (configurable)                                          │
└─────────────────────────────────────────────────────────────────────────────┘
                                    ↓
┌─────────────────────────────────────────────────────────────────────────────┐
│ STEP 5: CAPTIONS (Optional)                                                │
├─────────────────────────────────────────────────────────────────────────────┤
│ Input: Voice file                                                            │
│        ↓                                                                    │
│ Faster-Whisper (LOCAL - no key needed)                                      │
│        ↓                                                                    │
│ Output: captions.srt (burned-in subtitles)                                  │
│                                                                              │
│ Install: pip install faster-whisper                                         │
│ Models: tiny, base, small, medium, large                                    │
└─────────────────────────────────────────────────────────────────────────────┘
                                    ↓
┌─────────────────────────────────────────────────────────────────────────────┐
│ STEP 6: RENDER FINAL VIDEO                                                  │
├─────────────────────────────────────────────────────────────────────────────┤
│ Input: Video clips + Voice + Captions                                       │
│        ↓                                                                    │
│ FFmpeg (concat + overlay)                                                   │
│        ↓                                                                    │
│ Output: final_video.mp4 (1080x1920, 9:16 Shorts format)                    │
│                                                                              │
│ Settings:                                                                    │
│ - Resolution: 1080x1920 (9:16) or 1920x1080 (16:9)                         │
│ - FPS: 30                                                                   │
│ - Codec: H.264                                                              │
│ - Audio: AAC 192kbps                                                        │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## 🎯 Usage Examples

### Generate YouTube Short (9:16)

```bash
node video-pipeline.js --topic "top 5 programming languages 2024"
```

### Generate Educational Video (16:9)

```javascript
// In code, set vertical: false
runPipeline({ 
  topic: "python basics", 
  vertical: false 
});
```

### Custom Voice

```bash
# Use specific voice
node voice-tts.js "Your text here" --voice "en-US-JennyNeural"
```

---

## 🔧 Advanced Options

### Video Settings

```javascript
const options = {
  // Video dimensions
  width: 1080,
  height: 1920,  // 9:16 for Shorts, 1920x1080 for regular
  
  // Frame rate
  fps: 30,
  
  // Image duration per scene
  imageDuration: 5,
  
  // AI model
  aiModel: 'flux-realism',
  
  // Voice settings
  voice: 'en-US-JennyNeural',
  voiceRate: '+0%',
  
  // Captions
  autoCaptions: true,
  captionStyle: 'burned-in'
};
```

### Custom Prompt for Script

```javascript
const customPrompt = `You are an expert video script writer.
Create engaging, educational scripts for YouTube.
Keep sentences short and conversational.
Include scene transitions.`;

scriptGen.generateScriptCustom("your topic", customPrompt);
```

---

## ✅ Dependencies

### System Requirements

```bash
# FFmpeg (must be installed)
apt install ffmpeg        # Debian/Ubuntu
brew install ffmpeg       # macOS

# Python (for faster-whisper)
# Already have Python 3.x
```

### Python Packages (Optional)

```bash
# For captions (LOCAL, no API key needed)
pip install faster-whisper

# For voice (alternative)
pip install edge-tts gtts
```

---

## 📝 PROMPTS.md Format

```markdown
# [Video Title]
# Duration: [e.g., 5 minutes]
# Style: [educational/entertaining]
# Voice: [voice name]

## Scene 1: [Scene Title]
[Voiceover text for this scene...]

## Scene 2: [Scene Title]
[Voiceover text for this scene...]
```

---

## 🚨 Troubleshooting

| Issue | Solution |
|-------|----------|
| OpenRouter API error | Check API key in .env |
| Edge-TTS not found | `pip install edge-tts` |
| FFmpeg error | Install ffmpeg on system |
| Captions not working | `pip install faster-whisper` |
| Rate limiting | Add delays between requests |

---

## 🎉 Output Examples

```
data/output/
├── video_1775400000000.mp4    # Final rendered video (9:16)
├── video_1775400000001.mp4    # Next video
└── ...

data/voice/
├── scene_1.mp3                # Voice for scene 1
├── scene_2.mp3                # Voice for scene 2
└── ...

data/captions/
├── captions_1775400000.srt    # Subtitle file
└── ...
```
