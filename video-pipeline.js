/**
 * VIDEO PIPELINE ORCHESTRATOR v2.0
 * Complete workflow: Topic → Script → Voice → Images → Captions → Video
 * Inspired by ffmpeg-ai + StoryFrame-Studio
 */

const fs = require('fs');
const path = require('path');

// Import modules
const scriptGen = require('./script-generator');
const fetcher = require('./video-fetcher');
const composer = require('./video-compose');
const voiceGen = require('./voice-tts');
const captionGen = require('./captions-generator');

const CONFIG = {
  // Directories
  promptsDir: './data/prompts',
  footageDir: './data/footage',
  voiceDir: './data/voice',
  captionsDir: './data/captions',
  outputDir: './data/output',
  tempDir: './data/temp',
  
  // Video settings
  width: 1080,
  height: 1920, // 9:16 vertical
  fps: 30,
  
  // Pipeline settings
  sources: ['ai-video'],
  maxClipsPerScene: 1,
  imageDuration: 5, // seconds per image
};

/**
 * Ensure directories exist
 */
function ensureDirs() {
  const dirs = [CONFIG.promptsDir, CONFIG.footageDir, CONFIG.voiceDir, 
                CONFIG.captionsDir, CONFIG.outputDir, CONFIG.tempDir];
  dirs.forEach(dir => {
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  });
}

/**
 * Parse PROMPTS.md file
 */
function parsePromptsFile(filename) {
  const content = fs.readFileSync(filename, 'utf8');
  
  const metadata = { title: '', duration: '', style: '', voice: '' };
  const scenes = [];
  let currentScene = null;
  
  const lines = content.split('\n');
  
  for (const line of lines) {
    const trimmed = line.trim();
    
    if (trimmed.startsWith('# ') && !metadata.title) {
      metadata.title = trimmed.replace('# ', '').trim();
    } else if (trimmed.toLowerCase().startsWith('# duration:')) {
      metadata.duration = trimmed.replace(/^#\s*duration:\s*/i, '').trim();
    } else if (trimmed.toLowerCase().startsWith('# style:')) {
      metadata.style = trimmed.replace(/^#\s*style:\s*/i, '').trim();
    } else if (trimmed.toLowerCase().startsWith('# voice:')) {
      metadata.voice = trimmed.replace(/^#\s*voice:\s*/i, '').trim();
    } else if (trimmed.startsWith('##')) {
      if (currentScene) scenes.push(currentScene);
      currentScene = { title: trimmed.replace('## ', '').trim(), text: '' };
    } else if (currentScene && trimmed) {
      currentScene.text += trimmed + '\n';
    }
  }
  if (currentScene) scenes.push(currentScene);
  
  return { metadata, scenes };
}

/**
 * Extract keywords from text
 */
function extractKeywords(text) {
  const stopwords = ['the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 
                     'of', 'with', 'by', 'from', 'as', 'is', 'was', 'are', 'were', 'be',
                     'this', 'that', 'it', 'its', 'they', 'their', 'you', 'your', 'we', 'our',
                     'i', 'my', 'me', 'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would',
                     'could', 'should', 'may', 'might', 'must', 'shall'];
  
  const words = text.toLowerCase()
    .replace(/[^\w\s]/g, '')
    .split(/\s+/)
    .filter(w => w.length > 3 && !stopwords.includes(w));
  
  const freq = {};
  words.forEach(w => freq[w] = (freq[w] || 0) + 1);
  
  return Object.entries(freq)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([word]) => word);
}

/**
 * MAIN PIPELINE
 */
async function runPipeline(options = {}) {
  const {
    topic = null,           // Auto-generate script from topic
    promptFile = null,       // Or use existing PROMPTS.md
    autoVoice = true,       // Generate TTS
    autoCaptions = true,    // Generate captions
    vertical = true         // 9:16 format
  } = options;
  
  ensureDirs();
  
  console.log('🎬 VIDEO PIPELINE v2.0');
  console.log('='.repeat(50));
  
  let metadata, scenes;
  
  // STEP 1: Script Generation
  console.log('\n📝 STEP 1: Script Generation');
  
  if (topic) {
    console.log(`   → Generating script for: "${topic}"`);
    const result = await scriptGen.generateScript(topic, {
      duration: '5-10 minutes',
      style: 'educational'
    });
    
    if (!result.success) {
      console.log(`   ❌ Failed: ${result.error}`);
      return { success: false, error: result.error };
    }
    
    console.log(`   ✅ Script generated`);
    const parsed = parsePromptsFile(result.outputPath);
    metadata = parsed.metadata;
    scenes = parsed.scenes;
  } else if (promptFile) {
    console.log(`   → Using: ${promptFile}`);
    const parsed = parsePromptsFile(promptFile);
    metadata = parsed.metadata;
    scenes = parsed.scenes;
  } else {
    return { success: false, error: 'No topic or promptFile provided' };
  }
  
  console.log(`   - Title: ${metadata.title}`);
  console.log(`   - Scenes: ${scenes.length}`);
  
  // STEP 2: Voice Generation
  console.log('\n🎤 STEP 2: Voice Generation');
  
  let voiceFiles = [];
  if (autoVoice) {
    for (let i = 0; i < scenes.length; i++) {
      const scene = scenes[i];
      const voicePath = path.join(CONFIG.voiceDir, `scene_${i + 1}.mp3`);
      
      const result = await voiceGen.generateVoice(scene.text, voicePath);
      voiceFiles.push({ sceneIndex: i, path: voicePath, success: result.success });
      
      await new Promise(r => setTimeout(r, 1000)); // Rate limit
    }
    console.log(`   ✅ Generated ${voiceFiles.length} voice files`);
  }
  
  // STEP 3: Footage Generation (AI Images → Video)
  console.log('\n🖼️ STEP 3: AI Image Generation');
  
  const allClips = [];
  
  for (let i = 0; i < scenes.length; i++) {
    const scene = scenes[i];
    const keywords = extractKeywords(scene.text).slice(0, 5).join(' ');
    
    console.log(`   Scene ${i + 1}: "${keywords}"`);
    
    try {
      const clips = await fetcher.fetchFootageUnified(keywords, {
        sources: CONFIG.sources,
        limit: CONFIG.maxClipsPerScene
      });
      
      allClips.push(...clips.map(c => ({
        ...c,
        sceneIndex: i,
        sceneTitle: scene.title
      })));
    } catch (e) {
      console.log(`   ⚠️ Error: ${e.message}`);
    }
    
    await new Promise(r => setTimeout(r, 2000));
  }
  
  console.log(`   ✅ Total clips: ${allClips.length}`);
  
  // STEP 4: Captions (if voice generated)
  console.log('\n📝 STEP 4: Captions');
  
  let captionPath = null;
  if (autoCaptions && voiceFiles.length > 0) {
    // Concatenate all voice files for transcription
    const combinedVoice = path.join(CONFIG.tempDir, `combined_${Date.now()}.mp3`);
    
    // For now, use first voice file
    captionPath = path.join(CONFIG.captionsDir, `captions_${Date.now()}.srt`);
    
    if (fs.existsSync(voiceFiles[0].path)) {
      // Try faster-whisper if available
      if (captionGen.checkInstalled()) {
        await captionGen.generateCaptions(voiceFiles[0].path, captionPath);
      } else {
        console.log('   ⚠️ faster-whisper not installed, skipping captions');
      }
    }
  }
  
  // STEP 5: Render Video
  console.log('\n🎬 STEP 5: Rendering Video');
  
  if (allClips.length === 0) {
    return { success: false, error: 'No footage to render' };
  }
  
  const videoPaths = allClips.filter(c => c.path).map(c => c.path);
  
  if (videoPaths.length === 0) {
    return { success: false, error: 'No valid video paths' };
  }
  
  const outputPath = path.join(CONFIG.outputDir, `video_${Date.now()}.mp4`);
  
  try {
    composer.composeVideo(videoPaths, voiceFiles[0]?.path || null, outputPath, {
      width: vertical ? CONFIG.height : CONFIG.width,
      height: vertical ? CONFIG.width : CONFIG.height,
      fps: CONFIG.fps,
      textOverlay: metadata.title
    });
    
    console.log(`\n✅ SUCCESS! Video saved: ${outputPath}`);
    
    return {
      success: true,
      metadata,
      scenes,
      clips: allClips,
      voiceFiles,
      captionPath,
      outputFile: outputPath
    };
  } catch (e) {
    return { success: false, error: e.message };
  }
}

// Export
module.exports = { runPipeline, parsePromptsFile, extractKeywords, CONFIG };

// CLI
if (require.main === module) {
  const args = process.argv.slice(2);
  const topic = args.includes('--topic') 
    ? args[args.indexOf('--topic') + 1]
    : null;
  
  const promptFile = args.includes('--file')
    ? args[args.indexOf('--file') + 1]
    : null;
  
  runPipeline({ topic, promptFile }).then(result => {
    console.log('\n' + '='.repeat(50));
    console.log(result.success ? '🎉 PIPELINE COMPLETE' : '❌ PIPELINE FAILED');
    if (result.outputFile) console.log('📁 Output:', result.outputFile);
    process.exit(result.success ? 0 : 1);
  });
}
