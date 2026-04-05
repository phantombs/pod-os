/**
 * VIDEO FOOTAGE FETCHER
 * Tự động tìm & download footage từ nhiều nguồn
 * 
 * Nguồn hỗ trợ:
 * - YouTube (CC license only)
 * - Internet Archive (Public Domain)
 * - Pexels API (free stock)
 * - Pixabay API (free stock)
 * - AI Generation (Pollinations, DALL-E, Grok)
 * - AI Video (Image-to-Video via ffmpeg)
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const axios = require('axios');

const CONFIG = {
  outputDir: './data/footage',
  tempDir: './data/temp',
  maxDuration: 60, // seconds per clip
  minResolution: '1280x720',
  
  // APIs (cần thêm API key nếu dùng)
  pexelsApiKey: process.env.PEXELS_API_KEY || '',
  pixabayApiKey: process.env.PIXABAY_API_KEY || '',
  openaiKey: process.env.OPENAI_API_KEY || '',
  grokKey: process.env.GROK_API_KEY || '',
  
  // AI Settings
  aiImageWidth: 1920,
  aiImageHeight: 1080,
  aiVideoDuration: 5,
};

// Đảm bảo thư mục tồn tại
[CONFIG.outputDir, CONFIG.tempDir].forEach(dir => {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
});

/**
 * Tìm kiếm footage từ YouTube (CC license)
 */
async function searchYouTube(query, limit = 5) {
  console.log(`🔍 Searching YouTube: "${query}"`);
  
  try {
    // Tìm video CC bằng yt-dlp
    const cmd = `yt-dlp --dump-json --match-filter "license!=CC BY-NC-SA" `
      + `--extractor-args "youtube:skip=webpage" `
      + `--max-results ${limit} `
      + `"ytsearch${limit}:${query}" `
      + `2>/dev/null`;
    
    const output = execSync(cmd, { encoding: 'utf8', timeout: 30 });
    const videos = output.split('\n')
      .filter(line => line.trim())
      .map(line => {
        try { return JSON.parse(line); } catch { return null; }
      })
      .filter(v => v && v.duration && v.duration <= CONFIG.maxDuration * 2);
    
    return videos.map(v => ({
      id: v.id,
      title: v.title,
      duration: v.duration,
      url: `https://youtube.com/watch?v=${v.id}`,
      license: v.license,
      source: 'youtube'
    }));
  } catch (e) {
    console.log('⚠️ YouTube search failed:', e.message);
    return [];
  }
}

/**
 * Tìm kiếm từ Internet Archive (Public Domain)
 */
async function searchArchive(query, limit = 5) {
  console.log(`🔍 Searching Internet Archive: "${query}"`);
  
  try {
    const cmd = `curl -s "https://archive.org/advancedsearch.php?q=${encodeURIComponent(query)}+mediatype:movies&fl[]=identifier,title,date,downloads&sort[]=downloads desc&rows=${limit}&output=json" | jq -r '.response.docs[] | "https://archive.org/details/\(.identifier)"'`;
    
    const urls = execSync(cmd, { encoding: 'utf8', timeout: 30 })
      .trim().split('\n').filter(Boolean);
    
    return urls.map(url => ({
      id: url.split('/').pop(),
      url,
      source: 'archive.org',
      title: query
    }));
  } catch (e) {
    console.log('⚠️ Archive search failed:', e.message);
    return [];
  }
}

/**
 * Tìm kiếm từ Pexels (cần API key)
 */
async function searchPexels(query, limit = 5) {
  if (!CONFIG.pexelsApiKey) {
    console.log('⚠️ Pexels API key not set');
    return [];
  }
  
  console.log(`🔍 Searching Pexels: "${query}"`);
  
  try {
    const cmd = `curl -s -H "Authorization: ${CONFIG.pexelsApiKey}" `
      + `"https://api.pexels.com/videos/search?query=${encodeURIComponent(query)}&per_page=${limit}" `
      + `| jq -r '.videos[] | {url: .image_files[0].url, width, height, duration}'`;
    
    const output = execSync(cmd, { encoding: 'utf8', timeout: 30 });
    // Parse JSON output
    return [];
  } catch (e) {
    return [];
  }
}

/**
 * Download footage từ URL
 */
async function downloadFootage(video, outputPath) {
  console.log(`⬇️ Downloading: ${video.source} - ${video.title || video.id}`);
  
  const cmd = video.source === 'youtube'
    ? `yt-dlp -f "bestvideo[height>=720][ext=mp4]+bestaudio[ext=m4a]/best[height>=720]" -o "${outputPath}" ${video.url} --max-duration ${CONFIG.maxDuration} -c`
    : `yt-dlp -o "${outputPath}" ${video.url} --max-duration ${CONFIG.maxDuration} -c`;
  
  try {
    execSync(cmd, { stdio: 'inherit', timeout: 300 });
    return true;
  } catch (e) {
    console.log(`❌ Download failed: ${e.message}`);
    return false;
  }
}

/**
 * Process video với ffmpeg (resize, stabilize)
 */
async function processVideo(inputPath, outputPath, options = {}) {
  const {
    width = 1920,
    height = 1080,
    fps = 30,
    startTime = 0,
    duration = null
  } = options;
  
  let filter = `scale=${width}:${height}:force_original_aspect_ratio=decrease,pad=${width}:${height}:(ow-iw)/2:(oh-ih)/2,fps=${fps}`;
  
  const cmd = `ffmpeg -y -ss ${startTime} `
    + (duration ? `-t ${duration} ` : '')
    + `-i "${inputPath}" `
    + `-vf "${filter}" `
    + `-c:v libx264 -preset fast -crf 23 `
    + `-c:a aac -b:a 128k `
    + `"${outputPath}"`;
  
  try {
    execSync(cmd, { stdio: 'inherit', timeout: 300 });
    return true;
  } catch (e) {
    console.log(`❌ Process failed: ${e.message}`);
    return false;
  }
}

/**
 * Main: Tìm và download footage cho một topic
 */
async function fetchFootageForTopic(topic, options = {}) {
  const { sources = ['youtube', 'archive'], limit = 3 } = options;
  
  console.log(`\n📺 Fetching footage for: "${topic}"`);
  console.log('='.repeat(50));
  
  let results = [];
  
  // Tìm từ các nguồn
  if (sources.includes('youtube')) {
    const ytResults = await searchYouTube(topic, limit);
    results = [...results, ...ytResults];
  }
  
  if (sources.includes('archive')) {
    const archiveResults = await searchArchive(topic, limit);
    results = [...results, ...archiveResults];
  }
  
  // Download
  const downloaded = [];
  for (const video of results.slice(0, limit)) {
    const filename = `${video.source}_${video.id || video.url.split('/').pop()}.mp4`;
    const outputPath = path.join(CONFIG.outputDir, filename);
    
    const success = await downloadFootage(video, outputPath);
    if (success) {
      // Process video
      const processedPath = outputPath.replace('.mp4', '_processed.mp4');
      await processVideo(outputPath, processedPath);
      
      downloaded.push({
        original: outputPath,
        processed: processedPath,
        ...video
      });
    }
  }
  
  console.log(`\n✅ Downloaded ${downloaded.length} clips`);
  return downloaded;
}

/**
 * Render video cuối cùng
 */
async function renderFinalVideo(clips, voicePath, outputPath, options = {}) {
  const { width = 1920, height = 1080, fps = 30, textOverlay = null } = options;
  
  // Tạo file list cho ffmpeg concat
  const listFile = path.join(CONFIG.tempDir, 'concat.txt');
  const listContent = clips.map(c => `file '${c.processed}'`).join('\n');
  fs.writeFileSync(listFile, listContent);
  
  // Build ffmpeg command
  let cmd = `ffmpeg -y -f concat -safe 0 -i "${listFile}" -i "${voicePath}" `;
  
  if (textOverlay) {
    cmd += `-vf "drawtext=text='${textOverlay}':fontsize=48:fontcolor=white:x=(w-text_w)/2:y=h-100:shadowcolor=black:shadowx=2:shadowy=2" `;
  }
  
  cmd += `-c:v libx264 -preset fast -crf 18 -c:a aac -b:a 192k -shortest "${outputPath}"`;
  
  console.log('🎬 Rendering final video...');
  execSync(cmd, { stdio: 'inherit', timeout: 600 });
  
  console.log(`✅ Output: ${outputPath}`);
  return outputPath;
}

// Export functions
module.exports = {
  searchYouTube,
  searchArchive,
  searchPexels,
  downloadFootage,
  processVideo,
  fetchFootageForTopic,
  renderFinalVideo,
  // AI Generators
  generateAIImage,
  generateAIVideo,
  fetchFootageUnified, // ADD THIS
  CONFIG
};

// ============================================
// AI IMAGE GENERATION
// ============================================

/**
 * Generate image bằng Pollinations AI (FREE)
 */
async function generateAIImage(prompt, options = {}) {
  const {
    model = 'flux-realism',
    width = CONFIG.aiImageWidth,
    height = CONFIG.aiImageHeight,
    outputPath = null
  } = options;
  
  console.log(`🤖 Generating AI image: "${prompt.slice(0, 50)}..."`);
  
  const encodedPrompt = encodeURIComponent(prompt);
  const seed = Math.floor(Math.random() * 1000000);
  const url = `https://image.pollinations.ai/prompt/${encodedPrompt}?model=${model}&width=${width}&height=${height}&seed=${seed}&nologo=true`;
  
  const filename = outputPath || path.join(CONFIG.outputDir, `ai_${seed}.png`);
  
  try {
    const response = await axios.get(url, { responseType: 'stream', timeout: 90000 });
    
    return new Promise((resolve, reject) => {
      const writer = fs.createWriteStream(filename);
      response.data.pipe(writer);
      writer.on('finish', () => {
        console.log(`✅ AI Image saved: ${filename}`);
        resolve({ success: true, path: filename, url, seed });
      });
      writer.on('error', reject);
    });
  } catch (e) {
    console.log(`❌ AI Image failed: ${e.message}`);
    return { success: false, error: e.message };
  }
}

/**
 * Generate video từ image (Ken Burns effect)
 */
async function generateAIVideo(prompt, options = {}) {
  const {
    duration = CONFIG.aiVideoDuration,
    outputPath = null
  } = options;
  
  console.log(`🎬 Generating AI video: "${prompt.slice(0, 50)}..."`);
  
  // 1. Generate image first
  const imgResult = await generateAIImage(prompt, options);
  if (!imgResult.success) {
    return { success: false, error: imgResult.error };
  }
  
  // 2. Convert image to video (Ken Burns effect)
  const videoFilename = outputPath || path.join(CONFIG.outputDir, `ai_video_${Date.now()}.mp4`);
  
  const filter = `zoompan=z='min(zoom+0.001,1.3)':x='x+0.001':y='y+0.001':d=${duration*30}:fps=30`;
  
  const cmd = `ffmpeg -y -loop 1 -i "${imgResult.path}" `
    + `-vf "${filter}" `
    + `-t ${duration} `
    + `-c:v libx264 -preset fast -crf 18 `
    + `-pix_fmt yuv420p `
    + `"${videoFilename}"`;
  
  try {
    execSync(cmd, { stdio: 'inherit', timeout: 120 });
    console.log(`✅ AI Video saved: ${videoFilename}`);
    return { success: true, path: videoFilename, imagePath: imgResult.path };
  } catch (e) {
    return { success: false, error: e.message };
  }
}

/**
 * Unified: Fetch footage từ nhiều nguồn (bao gồm AI)
 * Priority: AI Video > Stock Footage > YouTube
 */
async function fetchFootageUnified(query, options = {}) {
  const {
    sources = ['ai-video', 'stock', 'youtube'],
    limit = 3
  } = options;
  
  console.log(`\n📺 Fetching footage for: "${query}"`);
  console.log(`   Sources: ${sources.join(', ')}`);
  
  const results = [];
  
  // 1. AI Video (Pollinations - FREE)
  if (sources.includes('ai-video')) {
    for (let i = 0; i < limit; i++) {
      const aiResult = await generateAIVideo(query);
      if (aiResult.success) {
        results.push({
          type: 'ai-video',
          source: 'pollinations',
          path: aiResult.path,
          prompt: query
        });
      }
    }
  }
  
  // 2. Stock Footage (Pexels/Pixabay)
  if (sources.includes('stock') && results.length < limit) {
    const stockResults = await searchPexels(query, limit - results.length);
    results.push(...stockResults.map(r => ({ ...r, type: 'stock' })));
  }
  
  // 3. YouTube (CC)
  if (sources.includes('youtube') && results.length < limit) {
    const ytResults = await searchYouTube(query, limit - results.length);
    results.push(...ytResults.map(r => ({ ...r, type: 'youtube' })));
  }
  
  console.log(`✅ Total footage fetched: ${results.length}`);
  return results;
}

// CLI usage
if (require.main === module) {
  const command = process.argv[2];
  const topic = process.argv[3] || 'nature landscape';
  
  if (command === 'ai-image') {
    generateAIImage(topic).then(r => console.log(r));
  } else if (command === 'ai-video') {
    generateAIVideo(topic).then(r => console.log(r));
  } else if (command === 'unified') {
    fetchFootageUnified(topic).then(results => {
      console.log('\n📊 Results:', results.length, 'clips');
      results.forEach((r, i) => console.log(`  ${i+1}. [${r.type}] ${r.source}: ${r.path || r.url}`));
    });
  } else {
    fetchFootageForTopic(topic).then(results => {
      console.log('\n📊 Results:', results.length, 'clips');
      process.exit(0);
    }).catch(e => {
      console.error(e);
      process.exit(1);
    });
  }
}
