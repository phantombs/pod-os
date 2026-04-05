# VIDEO RENDER PIPELINE - Workflow Document

## 📋 Tổng quan

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                        VIDEO RENDER PIPELINE                                 │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  ┌──────────────┐    ┌──────────────┐    ┌──────────────┐    ┌───────────┐ │
│  │  PROMPTS.md  │───▶│   ANALYZE    │───▶│   SEARCH     │───▶│  FOOTAGE  │ │
│  │  (NotebookLM)│    │   SCRIPT     │    │   SOURCES    │    │  FETCHER  │ │
│  └──────────────┘    └──────────────┘    └──────────────┘    └───────────┘ │
│                                                                              │
│         ┌────────────────────────────────────────────────────────────────┐ │
│         │                     FOOTAGE SOURCES LOOP                        │ │
│         │  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐ ┌───────────┐ │ │
│         │  │ AI Image    │ │ AI Video    │ │ Stock       │ │ YouTube   │ │ │
│         │  │(Pollinations│ │(Image→Video│ │(Pexels)     │ │ CC License│ │ │
│         │  │ DALL-E,     │ │ Grok)       │ │             │ │           │ │ │
│         │  │ Grok)       │ │             │ │             │ │           │ │ │
│         │  └─────────────┘ └─────────────┘ └─────────────┘ └───────────┘ │ │
│         └────────────────────────────────────────────────────────────────┘ │
│                                                                              │
│  ┌──────────────┐    ┌──────────────┐    ┌──────────────┐    ┌───────────┐ │
│  │    VOICE     │───▶│   COMPOSE    │───▶│   RENDER     │───▶│  OUTPUT   │ │
│  │   (TTS/Audio)│    │  + CONCAT    │    │   (FFmpeg)   │    │   .mp4    │ │
│  └──────────────┘    └──────────────┘    └──────────────┘    └───────────┘ │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## 🔄 Nguồn Footage Đa dạng

### 🖼️ AI Image Generation (Static)

| Provider | API Key | Quality | Cost | Notes |
|----------|---------|---------|------|-------|
| **Pollinations** | ❌ FREE | ⭐⭐⭐ | $0 | No key needed, best for bulk |
| **DALL-E 3** | ✅ Required | ⭐⭐⭐⭐ | $0.04-0.12/img | High quality |
| **Grok Image** | ✅ Required | ⭐⭐⭐⭐ | TBD | x.ai |
| **Stable Diffusion** | ✅ Required | ⭐⭐⭐ | Free tier | via fal.ai |

### 🎬 AI Video Generation

| Provider | API Key | Status | Notes |
|----------|---------|--------|-------|
| **Pollinations (Image→Video)** | ❌ FREE | ✅ Working | Ken Burns effect via ffmpeg |
| **Grok Video** | ✅ Required | 🔜 Coming | Sora-like generation |
| **Runway ML** | ✅ Required | 🔜 | Pika, Gen-2 |
| **Kling AI** | ✅ Required | 🔜 | Chinese AI video |

### 📹 Stock Footage

| Source | License | Quality | Cost |
|--------|---------|---------|------|
| **Pexels** | Free | ⭐⭐⭐⭐ | $0 |
| **Pixabay** | Free | ⭐⭐⭐ | $0 |
| **YouTube (CC)** | CC BY | ⭐⭐⭐⭐ | $0 |
| **Internet Archive** | Public Domain | ⭐⭐ | $0 |

---

## 🔄 Workflow Chi tiết

### Bước 1: Input - Đọc PROMPTS.md

```javascript
// Đọc file prompts từ notebooklm
const prompts = require('./data/prompts.json'); 
// Hoặc paste nội dung trực tiếp
```

**Format PROMPTS.md:**
```markdown
# Topic: [Tên video]
# Duration: [phút]
# Style: [educative/ entertaining/ documentary]

## Script
[Content từ NotebookLM - paragraphs]

## Scenes
- Scene 1: [mô tả]
- Scene 2: [mô tả]
```

---

### Bước 2: Analyze - Phân tích Script

```javascript
// Trích xuất keywords cho mỗi scene
function extractKeywords(script) {
  // Loại bỏ stopwords, lấy nouns/verbs chính
  // Return: array của keywords
}

// Map scenes với keywords
const sceneKeywords = scenes.map(scene => ({
  scene,
  keywords: extractKeywords(scene.text)
}));
```

---

### Bước 3: Search - Tìm kiếm Footage Đa nguồn

| Nguồn | Ưu điểm | Nhược điểm | License |
|-------|---------|------------|---------|
| **YouTube (CC)** | Đa dạng nội dung | Cần lọc license | Creative Commons |
| **Internet Archive** | Public Domain | Chất lượng cũ | CC0/Public Domain |
| **Pexels** | Stock chuyên nghiệp | Cần API key | Free for commercial |
| **Pixabay** | Stock miễn phí | Hạn chế | Free for commercial |
| **Archive.org (Prelinger)** | Retro footage | Cổ điển | Public Domain |

**Search Priority:**
```
1. Pexels/Pixabay (nếu có API) → Chất lượng cao nhất
2. YouTube CC → Đa dạng nhất  
3. Archive.org → Backup
```

---

### Bước 4: Download - Tải & Normalize

```bash
# Download với yt-dlp
yt-dlp -f "best[height>=720]" -o "%(title)s.%(ext)s" URL

# Normalize với ffmpeg
ffmpeg -i input.mp4 -vf "scale=1920:1080,fps=30" output.mp4
```

---

### Bước 5: Compose - Ghép Video

```javascript
// Tạo concat list
const clipList = scenes.map((scene, i) => ({
  file: `clip_${i}.mp4`,
  duration: scene.duration
}));

// Generate ffmpeg command
const cmd = `ffmpeg -f concat -safe 0 -i clips.txt -i voiceover.mp3 -c copy output.mp4`;
```

---

### Bước 6: Render - Xuất Video Cuối

```javascript
// Render options
const renderOptions = {
  width: 1920,
  height: 1080,
  fps: 30,
  bitrate: '5000k',
  codec: 'libx264',
  preset: 'fast'
};
```

---

## 🛠️ Cài đặt

```bash
# Cài đặt dependencies
npm install

# Cài đặt yt-dlp (đã có trong script)
apt install yt-dlp

# Tạo thư mục
mkdir -p data/footage data/temp data/prompts data/output
```

---

## 📁 Cấu trúc File

```
pod-automation/
├── video-fetcher.js      # Tìm & download footage
├── video-compose.js     # Ghép video + voice
├── video-render.js      # Render cuối cùng
├── video-pipeline.js    # Orchestrator (gọi các script kia)
│
├── data/
│   ├── prompts/         # PROMPTS.md từ NotebookLM
│   ├── footage/        # Downloaded clips
│   ├── temp/           # Intermediate files
│   └── output/         # Final .mp4
│
└── .env                 # API keys (Pexels, Pixabay)
```

---

## 🚀 Chạy Pipeline

```bash
# Chạy toàn bộ pipeline
node video-pipeline.js "topic-name"

# Hoặc từng bước
node video-fetcher.js "topic"
node video-compose.js --clips data/footage/*.mp4
node video-render.js --voice data/voiceover.mp3
```

---

## ⚠️ Lưu ý Bản quyền

| Use Case | Nguồn OK | Nguồn Cần Tránh |
|----------|----------|-----------------|
| **Personal/Internal** | YouTube (any) | - |
| **YouTube/Social (monetized)** | Stock free, CC0 | YouTube (có nhạc) |
| **Commercial** | Pexels, Pixabay CC | YouTube (có bản quyền) |
| **Educational** | CC-BY, Public Domain | - |

**Rule of thumb:** 
- Stock footage sites (Pexels/Pixabay) → OK cho mọi thứ
- YouTube → Chỉ dùng CC license
- Archive.org → Public Domain, thoải mái
