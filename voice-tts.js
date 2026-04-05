/**
 * TTS Provider - Edge TTS (Microsoft) - FREE
 * Không cần API key
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const axios = require('axios');

const CONFIG = {
  outputDir: './data/voice',
  defaultVoice: 'en-US-JennyNeural',
  defaultRate: '+0%',
  defaultVolume: '+0%',
  defaultPitch: '+0Hz',
};

// Ensure directory
if (!fs.existsSync(CONFIG.outputDir)) {
  fs.mkdirSync(CONFIG.outputDir, { recursive: true });
}

// Available voices
const VOICES = {
  // English
  'en-US-JennyNeural': { name: 'Jenny', gender: 'Female' },
  'en-US-GuyNeural': { name: 'Guy', gender: 'Male' },
  'en-GB-SoniaNeural': { name: 'Sonia', gender: 'Female' },
  'en-GB-RyanNeural': { name: 'Ryan', gender: 'Male' },
  // Vietnamese
  'vi-VN-HoaiMyNeural': { name: 'Hoai My', gender: 'Female' },
  'vi-VN-LamToanNeural': { name: 'Lam Toan', gender: 'Male' },
};

/**
 * Generate voice using Edge-TTS (requires edge-tts package)
 * Fallback: Use browser-based TTS or Google TTS
 */
async function generateVoice(text, outputPath, options = {}) {
  const {
    voice = CONFIG.defaultVoice,
    rate = CONFIG.defaultRate,
    volume = CONFIG.defaultVolume,
    pitch = CONFIG.defaultPitch
  } = options;
  
  console.log(`🎤 Generating voice: "${text.slice(0, 30)}..." with ${voice}`);
  
  // Try edge-tts first
  try {
    return await generateEdgeTTS(text, outputPath, { voice, rate, volume, pitch });
  } catch (e) {
    console.log(`⚠️ Edge-TTS failed, trying fallback...`);
    return await generateFallbackTTS(text, outputPath, voice);
  }
}

/**
 * Edge-TTS generation
 */
async function generateEdgeTTS(text, outputPath, options) {
  const { voice, rate, volume, pitch } = options;
  
  // Create SSML for better control
  const ssml = `<speak version='1.0' xmlns='http://www.w3.org/2001/10/synthesis' xml:lang='en-US'>
    <voice name='${voice}'>
      <prosody rate='${rate}' volume='${volume}' pitch='${pitch}'>
        ${text}
      </prosody>
    </voice>
  </speak>`;
  
  const ssmlPath = path.join(CONFIG.outputDir, `temp_${Date.now()}.ssml`);
  fs.writeFileSync(ssmlPath, ssml);
  
  // Check if edge-tts is available
  try {
    execSync('which edge-tts', { stdio: 'ignore' });
  } catch {
    // Install edge-tts
    console.log('📦 Installing edge-tts...');
    execSync('pip install edge-tts', { stdio: 'inherit' });
  }
  
  const cmd = `edge-tts --ssml "${ssmlPath}" --write-media "${outputPath}"`;
  execSync(cmd, { stdio: 'inherit' });
  
  // Cleanup
  fs.unlinkSync(ssmlPath);
  
  console.log(`✅ Voice saved: ${outputPath}`);
  return { success: true, path: outputPath };
}

/**
 * Fallback: Use a free TTS API or browser simulation
 */
async function generateFallbackTTS(text, outputPath, voiceName) {
  // Try using gtts (Google TTS) - FREE
  try {
    execSync('which gtts', { stdio: 'ignore' });
  } catch {
    console.log('📦 Installing gtts...');
    execSync('pip install gtts', { stdio: 'inherit' });
  }
  
  // Simple approach: use gtts cli
  const cmd = `gtts-cli "${text}" -o "${outputPath}" --lang en`;
  execSync(cmd, { stdio: 'inherit' });
  
  return { success: true, path: outputPath };
}

/**
 * Get available voices list
 */
function listVoices() {
  console.log('🎤 Available Edge-TTS Voices:');
  console.log('='.repeat(40));
  
  Object.entries(VOICES).forEach(([id, info]) => {
    console.log(`  ${id.padEnd(30)} | ${info.gender} | ${info.name}`);
  });
}

/**
 * Generate voice for each scene (matching duration)
 */
async function generateSceneVoices(scenes, outputDir) {
  console.log(`\n🎤 Generating voice for ${scenes.length} scenes...`);
  
  const voiceFiles = [];
  
  for (let i = 0; i < scenes.length; i++) {
    const scene = scenes[i];
    const outputPath = path.join(outputDir, `scene_${i + 1}.mp3`);
    
    const result = await generateVoice(scene.text, outputPath);
    voiceFiles.push({
      sceneIndex: i,
      path: outputPath,
      success: result.success
    });
    
    // Rate limit
    await new Promise(r => setTimeout(r, 500));
  }
  
  return voiceFiles;
}

module.exports = {
  generateVoice,
  generateSceneVoices,
  listVoices,
  VOICES,
  CONFIG
};

// CLI
if (require.main === module) {
  const text = process.argv.slice(2).join(' ') || 'Hello, this is a test voiceover.';
  const output = path.join(CONFIG.outputDir, `test_${Date.now()}.mp3`);
  
  if (text === '--list') {
    listVoices();
  } else {
    generateVoice(text, output).then(r => {
      console.log(r);
      process.exit(0);
    });
  }
}
