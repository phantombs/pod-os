/**
 * Direct Design Generator for Cron
 * =================================
 * Run without CLI interference
 */

const axios = require('axios');
const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, 'data');
const IMAGES_DIR = path.join(DATA_DIR, 'images');

// Ensure directory
if (!fs.existsSync(IMAGES_DIR)) {
  fs.mkdirSync(IMAGES_DIR, { recursive: true });
}

const TOP_NICHES = [
  'new mom gift', 'nurse gift', 'coffee addict', 'plant mom',
  'dog mom gift', 'teacher gift', 'fitness', 'gamer', 'grandma gift'
];

const STYLE_MAP = {
  'mom': 'cute', 'gift': 'minimalist', 'nurse': 'minimalist',
  'coffee': 'bold', 'plant': 'cute', 'gym': 'bold',
  'gamer': 'glitch', 'vintage': 'vintage', 'dog': 'cute',
  'teacher': 'minimalist', 'dad': 'bold', 'grandma': 'cute'
};

function getStyle(niche) {
  const lower = niche.toLowerCase();
  for (const key in STYLE_MAP) {
    if (lower.includes(key)) return STYLE_MAP[key];
  }
  return 'minimalist';
}

function buildPrompt(niche, style) {
  const styles = {
    'minimalist': 'minimalist design, clean lines, simple, vector art, white background, print ready, t-shirt graphic',
    'cute': 'kawaii style, cute, adorable, pastel colors, playful, illustration, print ready, t-shirt',
    'bold': 'bold graphic design, high contrast, striking, poster style, print ready',
    'vintage': 'vintage 1970s, retro, warm colors, nostalgic, print ready',
    'glitch': 'glitch art, cyberpunk, neon, digital distortion, print ready'
  };
  
  const styleMod = styles[style] || styles.minimalist;
  return `${niche}, ${styleMod}, commercial use, high quality`;
}

async function generateImage(niche, style) {
  const prompt = buildPrompt(niche, style);
  const encoded = encodeURIComponent(prompt);
  const url = `https://image.pollinations.ai/prompt/${encoded}?width=1024&height=1024&model=flux&nologo=true`;
  
  console.log(`  🌐 Generating: ${niche} (${style})...`);
  
  try {
    const res = await axios.get(url, {
      responseType: 'arraybuffer',
      timeout: 90000
    });
    
    const filename = `${niche.toLowerCase().replace(/\s+/g, '-')}-${Date.now()}.jpg`;
    const filepath = path.join(IMAGES_DIR, filename);
    fs.writeFileSync(filepath, res.data);
    
    console.log(`  ✅ Saved: ${filename}`);
    return { success: true, filename, niche, style };
  } catch (e) {
    console.log(`  ❌ Error: ${e.message}`);
    return { success: false, error: e.message, niche, style };
  }
}

async function runGeneration() {
  console.log('\n' + '='.repeat(50));
  console.log('🎨 DESIGN GENERATION - BATCH RUN');
  console.log('='.repeat(50));
  
  const results = [];
  const startTime = Date.now();
  
  for (let i = 0; i < TOP_NICHES.length; i++) {
    const niche = TOP_NICHES[i];
    const style = getStyle(niche);
    
    console.log(`\n[${i+1}/${TOP_NICHES.length}] ${niche}`);
    
    const result = await generateImage(niche, style);
    results.push(result);
    
    // Rate limit delay
    if (i < TOP_NICHES.length - 1) {
      console.log(`  ⏳ Waiting 15s before next...`);
      await new Promise(r => setTimeout(r, 15000));
    }
  }
  
  // Summary
  const success = results.filter(r => r.success).length;
  const failed = results.filter(r => !r.success).length;
  const duration = ((Date.now() - startTime) / 1000).toFixed(1);
  
  console.log('\n' + '='.repeat(50));
  console.log('📊 GENERATION SUMMARY');
  console.log('='.repeat(50));
  console.log(`   Total: ${TOP_NICHES.length}`);
  console.log(`   Success: ${success} ✅`);
  console.log(`   Failed: ${failed} ❌`);
  console.log(`   Duration: ${duration}s`);
  console.log('='.repeat(50));
  
  // Save results
  const report = {
    timestamp: new Date().toISOString(),
    total: TOP_NICHES.length,
    success,
    failed,
    results,
    duration: `${duration}s`
  };
  
  fs.writeFileSync(
    path.join(DATA_DIR, `generation-${Date.now()}.json`),
    JSON.stringify(report, null, 2)
  );
  
  return report;
}

// Run if called directly
if (require.main === module) {
  runGeneration()
    .then(report => {
      console.log('\n✅ Generation complete!');
      process.exit(0);
    })
    .catch(e => {
      console.error('❌ Error:', e);
      process.exit(1);
    });
}

module.exports = { runGeneration };