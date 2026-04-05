/**
 * VIDEO COMPOSE - Ghép video clips + voiceover
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const CONFIG = {
  width: 1920,
  height: 1080,
  fps: 30,
  videoBitrate: '5000k',
  audioBitrate: '192k',
  outputDir: './data/output',
  tempDir: './data/temp',
};

/**
 * Tạo concat list file cho ffmpeg
 */
function createConcatList(clips, outputPath) {
  const content = clips.map(c => `file '${path.resolve(c)}'`).join('\n');
  fs.writeFileSync(outputPath, content);
  return outputPath;
}

/**
 * Generate voice TTS (placeholder - tích hợp với TTS service)
 */
async function generateVoice(scriptText, outputPath, provider = 'google') {
  // TODO: Tích hợp TTS thực tế
  // - Google TTS
  // - ElevenLabs
  // - NotebookLM (nếu có API)
  
  console.log(`🎤 Generating voice: ${scriptText.slice(0, 50)}...`);
  // Placeholder: tạo silent audio file
  const duration = scriptText.length / 15; // ~15 chars/sec
  
  const cmd = `ffmpeg -f lavfi -i "anullsrc=r=44100:cl=stereo" `
    + `-t ${duration} -c:a aac -b:a ${CONFIG.audioBitrate} `
    + `-y "${outputPath}"`;
  
  execSync(cmd, { stdio: 'inherit' });
  return outputPath;
}

/**
 * Ghép clips + voice thành video hoàn chỉnh
 */
function composeVideo(clips, voicePath, outputPath, options = {}) {
  const {
    width = CONFIG.width,
    height = CONFIG.height,
    fps = CONFIG.fps,
    textOverlay = null,
    transitions = 'fade' // none, fade, slide
  } = options;
  
  // Tạo concat list
  const listPath = path.join(CONFIG.tempDir, 'concat_list.txt');
  createConcatList(clips, listPath);
  
  // Build ffmpeg command
  let filter = `scale=${width}:${height}:force_original_aspect_ratio=decrease,pad=${width}:${height}:(ow-iw)/2:(oh-ih)/2,fps=${fps}`;
  
  // Thêm text overlay nếu có
  if (textOverlay) {
    const escapedText = textOverlay.replace(/'/g, "\\'").replace(/:/g, "\\:");
    filter += `,drawtext=text='${escapedText}':fontsize=36:fontcolor=white:x=(w-text_w)/2:y=h-80:shadowcolor=black:shadowx=2:shadowy=2`;
  }
  
  // Command
  let cmd = `ffmpeg -y -f concat -safe 0 -i "${listPath}" `;
  
  if (voicePath && fs.existsSync(voicePath)) {
    cmd += `-i "${voicePath}" -map 0:v:0 -map 1:a:0 `;
  } else {
    cmd += `-f lavfi -i "anullsrc=r=44100:cl=stereo" -c:v copy -c:a aac `;
  }
  
  cmd += `-vf "${filter}" `
    + `-c:v libx264 -preset fast -crf 18 `
    + `-c:a aac -b:a ${CONFIG.audioBitrate} `
    + `-shortest `
    + `"${outputPath}"`;
  
  console.log('🎬 Composing video...');
  console.log(`   Clips: ${clips.length}`);
  console.log(`   Output: ${outputPath}`);
  
  execSync(cmd, { stdio: 'inherit', timeout: 600 });
  
  return outputPath;
}

/**
 * Render với transitions giữa các clips
 */
function composeWithTransitions(clips, voicePath, outputPath, options = {}) {
  const transitionDuration = options.transitionDuration || 0.5;
  
  // Tạo filter complex cho transitions
  // Đơn giản: dùng fade transition
  
  const inputs = clips.map((c, i) => `-i "${c}"`).join(' ');
  let filterComplex = '';
  
  for (let i = 0; i < clips.length; i++) {
    filterComplex += `[${i}:v]`;
  }
  
  // Xử lý fade transition
  filterComplex += `concat=n=${clips.length}:v=1:a=0[outv]`;
  
  let cmd = `ffmpeg -y ${inputs} -i "${voicePath}" `
    + `-filter_complex "${filterComplex}" `
    + `-map "[outv]" -map 1:a `
    + `-c:v libx264 -preset fast -crf 18 `
    + `-c:a aac -b:a ${CONFIG.audioBitrate} `
    + `-shortest `
    + `"${outputPath}"`;
  
  execSync(cmd, { stdio: 'inherit', timeout: 600 });
  return outputPath;
}

/**
 * Add background music
 */
function addMusic(videoPath, musicPath, outputPath, musicVolume = 0.3) {
  const cmd = `ffmpeg -y -i "${videoPath}" -i "${musicPath}" `
    + `-filter_complex "[0:a][1:a]amix=inputs=2:duration=first:weights=1 ${musicVolume}[outa]" `
    + `-map 0:v -map "[outa]" `
    + `-c:v copy -c:a aac -b:a ${CONFIG.audioBitrate} `
    + `"${outputPath}"`;
  
  execSync(cmd, { stdio: 'inherit', timeout: 300 });
  return outputPath;
}

/**
 * Add subtitles (SRT file)
 */
function addSubtitles(videoPath, srtPath, outputPath) {
  const cmd = `ffmpeg -y -i "${videoPath}" -vf "subtitles='${srtPath}'" `
    + `-c:v libx264 -preset fast -crf 18 `
    + `-c:a copy `
    + `"${outputPath}"`;
  
  execSync(cmd, { stdio: 'inherit', timeout: 300 });
  return outputPath;
}

// Export
module.exports = {
  composeVideo,
  composeWithTransitions,
  addMusic,
  addSubtitles,
  generateVoice,
  createConcatList,
  CONFIG
};

// CLI
if (require.main === module) {
  const clips = process.argv[2]?.split(',') || [];
  const voice = process.argv[3] || null;
  const output = process.argv[4] || './data/output/final.mp4';
  
  if (clips.length === 0) {
    console.log('Usage: node video-compose.js "clip1.mp4,clip2.mp4" [voice.mp3] [output.mp4]');
    process.exit(1);
  }
  
  composeVideo(clips, voice, output);
}
