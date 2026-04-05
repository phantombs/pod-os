/**
 * CAPTIONS GENERATOR - Faster-Whisper (Local, No API Key)
 * Tự động tạo subtitles từ audio
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const CONFIG = {
  outputDir: './data/captions',
  model: 'base', // tiny, base, small, medium, large-v2
  language: 'en',
  format: 'srt', // srt, vtt, ass
};

// Ensure directory
if (!fs.existsSync(CONFIG.outputDir)) {
  fs.mkdirSync(CONFIG.outputDir, { recursive: true });
}

/**
 * Check if faster-whisper is installed
 */
function checkInstalled() {
  try {
    execSync('which whisper', { stdio: 'ignore' });
    execSync('which ffmpeg', { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

/**
 * Install dependencies
 */
function install() {
  console.log('📦 Installing faster-whisper and dependencies...');
  
  try {
    // Install via pip
    execSync('pip install faster-whisper', { stdio: 'inherit' });
    console.log('✅ faster-whisper installed');
    return true;
  } catch (e) {
    console.log(`❌ Install failed: ${e.message}`);
    return false;
  }
}

/**
 * Generate captions from audio file
 */
async function generateCaptions(audioPath, outputPath, options = {}) {
  const {
    model = CONFIG.model,
    language = CONFIG.language,
    format = CONFIG.format
  } = options;
  
  console.log(`📝 Generating captions for: ${path.basename(audioPath)}`);
  console.log(`   Model: ${model}, Language: ${language}`);
  
  // Check if faster-whisper is available
  if (!checkInstalled()) {
    console.log('⚠️ faster-whisper not found, attempting install...');
    if (!install()) {
      return { success: false, error: 'faster-whisper not installed' };
    }
  }
  
  // Create Python script for faster-whisper
  const pythonScript = `
import sys
from faster_whisper import WhisperModel

audio_path = "${audioPath.replace(/\\/g, '\\\\')}"
output_path = "${outputPath.replace(/\\/g, '\\\\')}"
model_size = "${model}"
language = "${language}"

model = WhisperModel(model_size, device="cpu", compute_type="int8")
segments, info = model.transcribe(audio_path, language=language)

print(f"Transcribed: {info.language} ({info.language_probability:.2f})")

# Generate SRT
def format_timestamp(seconds):
    hours = int(seconds // 3600)
    minutes = int((seconds % 3600) // 60)
    secs = int(seconds % 60)
    millis = int((seconds - int(seconds)) * 1000)
    return f"{hours:02d}:{minutes:02d}:{secs:02d},{millis:03d}"

with open(output_path, 'w', encoding='utf-8') as f:
    for i, segment in enumerate(segments, 1):
        start = format_timestamp(segment.start)
        end = format_timestamp(segment.end)
        text = segment.text.strip()
        f.write(f"{i}\\n{start} --> {end}\\n{text}\\n\\n")

print(f"Saved: {output_path}")
`;
  
  const tempScript = path.join(CONFIG.outputDir, `temp_transcribe_${Date.now()}.py`);
  fs.writeFileSync(tempScript, pythonScript);
  
  try {
    execSync(`python "${tempScript}"`, { stdio: 'inherit' });
    fs.unlinkSync(tempScript);
    
    console.log(`✅ Captions saved: ${outputPath}`);
    return { success: true, path: outputPath };
  } catch (e) {
    console.log(`❌ Transcription failed: ${e.message}`);
    // Fallback: create empty SRT
    fs.writeFileSync(outputPath, '');
    return { success: false, error: e.message };
  }
}

/**
 * Generate ASS (Advanced SubStation Alpha) with styling
 */
async function generateAssCaptions(audioPath, outputPath, options = {}) {
  const {
    model = CONFIG.model,
    language = CONFIG.language,
    fontSize = 48,
    fontColor = '&H00FFFFFF',
    bgColor = '&H80000000'
  } = options;
  
  console.log(`📝 Generating ASS captions...`);
  
  // First get the SRT
  const srtPath = outputPath.replace('.ass', '.srt');
  await generateCaptions(audioPath, srtPath, { model, language });
  
  // Convert SRT to ASS (simple conversion)
  const srtContent = fs.readFileSync(srtPath, 'utf8');
  
  const assHeader = `[Script Info]
Title: Generated Captions
ScriptType: v4.00+
Collisions: Normal
PlayDepth: 0

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Default,Arial,${fontSize},${fontColor},&H000000FF,${bgColor},${bgColor},0,0,0,0,100,100,0,0,1,2,2,2,10,10,10,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
`;
  
  // Parse SRT and convert to ASS
  const blocks = srtContent.split('\n\n');
  let assEvents = '';
  
  for (const block of blocks) {
    const lines = block.trim().split('\n');
    if (lines.length < 3) continue;
    
    const timeLine = lines[1];
    const textLines = lines.slice(2);
    
    const times = timeLine.split(' --> ');
    if (times.length !== 2) continue;
    
    const start = times[0].replace(',', '.').replace(/(\d{2}):(\d{2}):(\d{2})\.(\d{3})/, '$1:$2:$3.$4');
    const end = times[1].replace(',', '.').replace(/(\d{2}):(\d{2}):(\d{2})\.(\d{3})/, '$1:$2:$3.$4');
    const text = textLines.join('\\N');
    
    assEvents += `Dialogue: 0,${start},${end},Default,,0,0,0,,${text}\n`;
  }
  
  const assContent = assHeader + assEvents;
  fs.writeFileSync(outputPath, assContent);
  
  console.log(`✅ ASS Captions saved: ${outputPath}`);
  return { success: true, path: outputPath };
}

/**
 * Simple SRT generation without faster-whisper (placeholder)
 * Use this if you can't install faster-whisper
 */
function generateSimpleSRT(text, duration, outputPath) {
  const words = text.split(' ').filter(w => w);
  const wordDuration = duration / words.length;
  
  let srtContent = '';
  let currentTime = 0;
  
  for (let i = 0; i < words.length; i++) {
    const startTime = currentTime;
    const endTime = currentTime + wordDuration;
    
    const startStr = formatSRTTime(startTime);
    const endStr = formatSRTTime(endTime);
    
    srtContent += `${i + 1}\n${startStr} --> ${endStr}\n${words[i]}\n\n`;
    
    currentTime = endTime;
  }
  
  fs.writeFileSync(outputPath, srtContent);
  return { success: true, path: outputPath };
}

function formatSRTTime(seconds) {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  const millis = Math.floor((seconds % 1) * 1000);
  return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')},${millis.toString().padStart(3, '0')}`;
}

// Export
module.exports = {
  generateCaptions,
  generateAssCaptions,
  generateSimpleSRT,
  checkInstalled,
  install,
  CONFIG
};

// CLI
if (require.main === module) {
  const audioFile = process.argv[2];
  const outputFile = process.argv[3] || './data/captions/output.srt';
  
  if (!audioFile) {
    console.log('Usage: node captions-generator.js <audio.mp3> [output.srt]');
    process.exit(1);
  }
  
  if (!fs.existsSync(audioFile)) {
    console.log(`❌ File not found: ${audioFile}`);
    process.exit(1);
  }
  
  generateCaptions(audioFile, outputFile).then(r => {
    console.log(r);
    process.exit(r.success ? 0 : 1);
  });
}
