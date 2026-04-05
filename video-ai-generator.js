/**
 * VIDEO AI GENERATOR
 * Tích hợp AI Image & Video Generation đa dạng nguồn
 * 
 * Image Sources:
 * - Pollinations AI (free, no key)
 * - DALL-E 3 (OpenAI)
 * - Grok Vision (x.ai)
 * - Stable Diffusion (fal.ai)
 * 
 * Video Sources:
 * - Grok (Sora-like)
 * - Runway ML
 * - Kling AI
 * - Luma Dream Machine
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const axios = require('axios');

const CONFIG = {
  outputDir: './data/ai_footage',
  tempDir: './data/temp',
  
  // API Keys (set in .env)
  openaiKey: process.env.OPENAI_API_KEY || '',
  grokKey: process.env.GROK_API_KEY || '',
  falKey: process.env.FAL_API_KEY || '',
  
  // Default settings
  imageWidth: 1920,
  imageHeight: 1080,
  videoDuration: 5, // seconds
  fps: 30
};

// Ensure directories
[CONFIG.outputDir, CONFIG.tempDir].forEach(dir => {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
});

// ============================================
// IMAGE GENERATORS
// ============================================

/**
 * Pollinations AI (FREE - NO KEY)
 */
async function generatePollinations(prompt, options = {}) {
  const {
    model = 'flux-realism',
    width = 1024,
    height = 1024,
    seed = Math.floor(Math.random() * 1000000),
    outputPath = null
  } = options;
  
  console.log(`🎨 Generating with Pollinations: "${prompt.slice(0, 50)}..."`);
  
  const encodedPrompt = encodeURIComponent(prompt);
  const url = `${CONFIG.baseUrl}/prompt/${encodedPrompt}?model=${model}&width=${width}&height=${height}&seed=${seed}&nologo=true`;
  
  const filename = outputPath || path.join(CONFIG.outputDir, `pollinations_${seed}.png`);
  
  try {
    const response = await axios.get(url, { responseType: 'stream', timeout: 60000 });
    
    return new Promise((resolve, reject) => {
      const writer = fs.createWriteStream(filename);
      response.data.pipe(writer);
      writer.on('finish', () => resolve({ success: true, path: filename, url }));
      writer.on('error', reject);
    });
  } catch (e) {
    return { success: false, error: e.message };
  }
}

/**
 * DALL-E 3 (OpenAI) - High quality
 */
async function generateDalle(prompt, options = {}) {
  const { size = '1792x1024', quality = 'standard', outputPath = null } = options;
  
  if (!CONFIG.openaiKey) {
    return { success: false, error: 'OpenAI API key not set' };
  }
  
  console.log(`🎨 Generating with DALL-E 3: "${prompt.slice(0, 50)}..."`);
  
  try {
    const response = await axios.post('https://api.openai.com/v1/images/generations', {
      model: 'dall-e-3',
      prompt,
      size,
      quality,
      n: 1
    }, {
      headers: { 'Authorization': `Bearer ${CONFIG.openaiKey}` }
    });
    
    const imageUrl = response.data.data[0].url;
    const filename = outputPath || path.join(CONFIG.outputDir, `dalle_${Date.now()}.png`);
    
    // Download
    const imageResponse = await axios.get(imageUrl, { responseType: 'stream' });
    const writer = fs.createWriteStream(filename);
    imageResponse.data.pipe(writer);
    
    return new Promise((resolve, reject) => {
      writer.on('finish', () => resolve({ success: true, path: filename }));
      writer.on('error', reject);
    });
  } catch (e) {
    return { success: false, error: e.message };
  }
}

/**
 * Grok Image (x.ai)
 */
async function generateGrokImage(prompt, options = {}) {
  const { model = 'grok-2-image', outputPath = null } = options;
  
  if (!CONFIG.grokKey) {
    return { success: false, error: 'Grok API key not set' };
  }
  
  console.log(`🎨 Generating with Grok: "${prompt.slice(0, 50)}..."`);
  
  try {
    // Grok API endpoint (cần check actual endpoint)
    const response = await axios.post('https://api.x.ai/v1/images/generations', {
      model,
      prompt,
      response_format: 'url'
    }, {
      headers: { 'Authorization': `Bearer ${CONFIG.grokKey}` }
    });
    
    const imageUrl = response.data.data[0].url;
    const filename = outputPath || path.join(CONFIG.outputDir, `grok_${Date.now()}.png`);
    
    const imageResponse = await axios.get(imageUrl, { responseType: 'stream' });
    const writer = fs.createWriteStream(filename);
    imageResponse.data.pipe(writer);
    
    return new Promise((resolve, reject) => {
      writer.on('finish', () => resolve({ success: true, path: filename }));
      writer.on('error', reject);
    });
  } catch (e) {
    return { success: false, error: e.message };
  }
}

/**
 * Stable Diffusion via fal.ai
 */
async function generateFalSD(prompt, options = {}) {
  const { model = 'flux', outputPath = null } = options;
  
  // fal.ai cần API key (có free tier)
  const apiKey = CONFIG.falKey;
  if (!apiKey) {
    return { success: false, error: 'FAL API key not set' };
  }
  
  console.log(`🎨 Generating with fal.ai: "${prompt.slice(0, 50)}..."`);
  
  try {
    const response = await axios.post('https://queue.fal.run/fal-ai/' + model, {
      prompt,
      image_size: { width: 1024, height: 1024 }
    }, {
      headers: { 
        'Authorization': `Key ${apiKey}`,
        'Content-Type': 'application/json'
      }
    });
    
    const imageUrl = response.data.image.url;
    const filename = outputPath || path.join(CONFIG.outputDir, `fal_${Date.now()}.png`);
    
    const imageResponse = await axios.get(imageUrl, { responseType: 'stream' });
    const writer = fs.createWriteStream(filename);
    imageResponse.data.pipe(writer);
    
    return new Promise((resolve, reject) => {
      writer.on('finish', () => resolve({ success: true, path: filename }));
      writer.on('error', reject);
    });
  } catch (e) {
    return { success: false, error: e.message };
  }
}

// ============================================
// VIDEO GENERATORS
// ============================================

/**
 * Image to Video (ffmpeg - Ken Burns effect)
 * Biến static image thành video với zoom/pan
 */
function imageToVideo(imagePath, outputPath, options = {}) {
  const {
    duration = 5,
    fps = 30,
    zoom = 1.1, // Ken Burns zoom factor
    pan = '0.1' // pan direction
  } = options;
  
  console.log(`🎬 Converting image to video: ${path.basename(imagePath)}`);
  
  // Ken Burns effect: slow zoom + pan
  const filter = `zoompan=z='min(zoom+0.001,1.5)':x='x+0.001':y='y+0.001':d=${duration*fps}:fps=${fps}`;
  
  const cmd = `ffmpeg -y -loop 1 -i "${imagePath}" `
    + `-vf "${filter}" `
    + `-t ${duration} `
    + `-c:v libx264 -preset fast -crf 18 `
    + `"${outputPath}"`;
  
  execSync(cmd, { stdio: 'inherit', timeout: 120 });
  return outputPath;
}

/**
 * Image Sequence to Video (từ nhiều images)
 */
function imagesToVideo(imagePaths, outputPath, options = {}) {
  const { fps = 30, transition = 'fade' } = options;
  
  console.log(`🎬 Creating video from ${imagePaths.length} images`);
  
  // Tạo concat với transitions
  const duration = 2; // seconds per image
  
  let filterComplex = '';
  for (let i = 0; i < imagePaths.length; i++) {
    filterComplex += `[${i}:v]`;
  }
  filterComplex += `concat=n=${imagePaths.length}:v=1:a=0,format=yuv420p[outv]`;
  
  const inputs = imagePaths.map((p, i) => `-loop 1 -t ${duration} -i "${p}"`).join(' ');
  
  const cmd = `ffmpeg -y ${inputs} -filter_complex "${filterComplex}" `
    + `-map "[outv]" -c:v libx264 -preset fast -crf 18 `
    + `"${outputPath}"`;
  
  execSync(cmd, { stdio: 'inherit', timeout: 180 });
  return outputPath;
}

/**
 * Grok Video Generation (placeholder - chờ API)
 * Note: Grok/Sora video API chưa public, cần check availability
 */
async function generateGrokVideo(prompt, options = {}) {
  const { duration = 5, outputPath = null } = options;
  
  if (!CONFIG.grokKey) {
    console.log('⚠️ Grok video API not available, using fallback...');
    return { success: false, error: 'Grok API key not set' };
  }
  
  console.log(`🎬 Generating video with Grok: "${prompt}"`);
  
  // Placeholder - chờ Grok video API
  return { success: false, error: 'Grok video API not yet available' };
}

/**
 * Runway ML Video (placeholder)
 */
async function generateRunwayVideo(prompt, options = {}) {
  console.log('⚠️ Runway API integration - placeholder');
  return { success: false, error: 'Runway API not implemented' };
}

/**
 * Kling AI Video (placeholder)
 */
async function generateKlingVideo(prompt, options = {}) {
  console.log('⚠️ Kling AI API integration - placeholder');
  return { success: false, error: 'Kling API not implemented' };
}

// ============================================
// ORCHESTRATOR
// ============================================

/**
 * Generate footage cho một scene
 * Ưu tiên: AI Video > Image-to-Video > Stock Footage
 */
async function generateSceneFootage(sceneDescription, options = {}) {
  const {
    preferVideo = true,
    sources = ['pollinations', 'dalle', 'stock'],
    outputDir = CONFIG.outputDir
  } = options;
  
  console.log(`\n🎬 Generating footage for: "${sceneDescription.slice(0, 50)}..."`);
  
  let result = { source: null, path: null, type: null };
  
  // 1. Thử AI Video (nếu có API)
  if (preferVideo && sources.includes('grok')) {
    const videoResult = await generateGrokVideo(sceneDescription);
    if (videoResult.success) {
      result = { source: 'grok-video', path: videoResult.path, type: 'video' };
    }
  }
  
  // 2. Fallback: AI Image → Video
  if (!result.path && sources.includes('pollinations')) {
    const imgResult = await generatePollinations(sceneDescription, {
      model: 'flux-realism',
      width: 1920,
      height: 1080
    });
    
    if (imgResult.success) {
      const videoPath = path.join(outputDir, `kenburns_${Date.now()}.mp4`);
      imageToVideo(imgResult.path, videoPath, { duration: 5 });
      result = { source: 'pollinations-image', path: videoPath, type: 'video' };
    }
  }
  
  // 3. Fallback: DALL-E → Video
  if (!result.path && sources.includes('dalle') && CONFIG.openaiKey) {
    const imgResult = await generateDalle(sceneDescription);
    if (imgResult.success) {
      const videoPath = path.join(outputDir, `dalle_vid_${Date.now()}.mp4`);
      imageToVideo(imgResult.path, videoPath, { duration: 5 });
      result = { source: 'dalle-image', path: videoPath, type: 'video' };
    }
  }
  
  return result;
}

/**
 * Batch generate cho nhiều scenes
 */
async function generateBatchFootage(scenes, options = {}) {
  console.log(`\n📦 Generating ${scenes.length} scene footages...`);
  
  const results = [];
  for (const scene of scenes) {
    const result = await generateSceneFootage(scene, options);
    results.push(result);
    
    // Rate limit delay
    await new Promise(r => setTimeout(r, 2000));
  }
  
  return results;
}

// ============================================
// EXPORTS
// ============================================

module.exports = {
  // Image generators
  generatePollinations,
  generateDalle,
  generateGrokImage,
  generateFalSD,
  
  // Video generators
  imageToVideo,
  imagesToVideo,
  generateGrokVideo,
  generateRunwayVideo,
  generateKlingVideo,
  
  // Orchestrator
  generateSceneFootage,
  generateBatchFootage,
  
  CONFIG
};

// CLI
if (require.main === module) {
  const command = process.argv[2];
  const prompt = process.argv[3] || 'beautiful landscape';
  
  if (command === 'image') {
    generatePollinations(prompt).then(r => console.log(r));
  } else if (command === 'video') {
    generatePollinations(prompt).then(async r => {
      if (r.success) {
        const videoPath = path.join(CONFIG.outputDir, 'test_video.mp4');
        imageToVideo(r.path, videoPath);
        console.log('Done:', videoPath);
      }
    });
  } else {
    console.log('Usage: node video-ai-generator.js [image|video] "prompt"');
  }
}
