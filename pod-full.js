/**
 * POD Complete System - Batch + Multi-Model
 * ============================================
 * Full POD automation with Pollinations AI (FREE!)
 * 
 * Features:
 * - Multi-model: flux, flux-realism, flux-anime, turbo
 * - Batch generation with retry
 * - Style-Niche auto matching
 * - Auto save metadata
 * 
 * Usage:
 *   node pod-full.js batch "niche1" "niche2" --style=cute
 *   node pod-full.js generate "niche" --model=flux-anime
 *   node pod-full.py test     Test all models
 */

const axios = require('axios');
const fs = require('fs');
const path = require('path');

// ============================================
// CONFIGURATION
// ============================================

const CONFIG = {
  dataDir: path.join(__dirname, 'data'),
  imagesDir: path.join(__dirname, 'data/images'),
  designsDir: path.join(__dirname, 'data/designs'),
  
  // Pollinations settings
  baseUrl: 'https://image.pollinations.ai',
  timeout: 120000, // 2 min timeout
  retryAttempts: 3,
  delayBetweenRequests: 10000, // 10s delay between requests to avoid rate limit
  retryDelay: 5000 // 5s retry delay
};

// ============================================
// MODELS CONFIG
// ============================================

const MODELS = {
  'flux': { name: 'Flux', desc: 'General high quality', best: 'general' },
  'flux-realism': { name: 'Flux Realism', desc: 'Photorealistic', best: 'realistic products' },
  'flux-anime': { name: 'Flux Anime', desc: 'Anime/manga style', best: 'anime merch' },
  'turbo': { name: 'Turbo', desc: 'Fast', best: 'quick testing' }
};

// ============================================
// NICHE-STYLE MAPPING
// ============================================

const NICHE_STYLES = {
  'mom': { style: 'cute', model: 'flux' },
  'gift': { style: 'minimalist', model: 'flux' },
  'nurse': { style: 'minimalist', model: 'flux-realism' },
  'coffee': { style: 'bold', model: 'flux' },
  'plant': { style: 'cute', model: 'flux' },
  'dog': { style: 'cute', model: 'flux' },
  'cat': { style: 'cute', model: 'flux' },
  'gym': { style: 'bold', model: 'flux' },
  'gamer': { style: 'glitch', model: 'flux' },
  'vintage': { style: 'vintage', model: 'flux-realism' },
  'anime': { style: 'anime', model: 'flux-anime' }
};

// ============================================
// MAIN CLASS
// ============================================

class PODFullSystem {
  constructor() {
    this.ensureDirectories();
  }

  ensureDirectories() {
    [CONFIG.dataDir, CONFIG.imagesDir, CONFIG.designsDir].forEach(dir => {
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
    });
  }

  // ============================================
  // GET RECOMMENDED SETTINGS
  // ============================================

  getRecommended(niche) {
    const lower = niche.toLowerCase();
    for (const [key, settings] of Object.entries(NICHE_STYLES)) {
      if (lower.includes(key)) {
        return settings;
      }
    }
    return { style: 'minimalist', model: 'flux' };
  }

  // ============================================
  // GENERATE IMAGE
  // ============================================

  async generate(prompt, options = {}) {
    const {
      model = 'flux',
      width = 1024,
      height = 1024,
      seed = Math.floor(Math.random() * 1000000),
      retries = CONFIG.retryAttempts
    } = options;

    // Build URL
    const encodedPrompt = encodeURIComponent(prompt);
    const url = `${CONFIG.baseUrl}/prompt/${encodedPrompt}?width=${width}&height=${height}&model=${model}&seed=${seed}&nologo=true`;

    // Try with retries
    for (let attempt = 1; attempt <= retries; attempt++) {
      try {
        console.log(`  🌐 Attempt ${attempt}/${retries}...`);
        
        const startTime = Date.now();
        const response = await axios.get(url, {
          responseType: 'arraybuffer',
          timeout: CONFIG.timeout,
          maxRedirects: 5
        });

        const duration = ((Date.now() - startTime) / 1000).toFixed(1);
        
        // Save image
        const ext = response.headers['content-type']?.includes('jpeg') ? 'jpg' : 'png';
        const filename = `${model}-${Date.now()}.${ext}`;
        const filepath = path.join(CONFIG.imagesDir, filename);
        
        fs.writeFileSync(filepath, response.data);

        console.log(`  ✅ Done in ${duration}s | ${(response.data.length / 1024).toFixed(0)}KB`);
        console.log(`  📁 ${filename}`);

        return {
          success: true,
          filepath,
          filename,
          model,
          prompt,
          duration: `${duration}s`,
          size: response.data.length
        };
      } catch (error) {
        console.log(`  ⚠️ Error: ${error.message}`);
        if (attempt < retries) {
          console.log(`  🔄 Retrying in ${CONFIG.retryDelay/1000}s...`);
          await this.sleep(CONFIG.retryDelay);
        }
      }
    }

    throw new Error('All retries failed');
  }

  // ============================================
  // GENERATE FOR NICHE
  // ============================================

  async generateForNiche(niche, options = {}) {
    const { style = null, model = null } = options;
    
    // Get recommended settings
    const rec = this.getRecommended(niche);
    const selectedStyle = style || rec.style;
    const selectedModel = model || rec.model;
    
    // Build prompt
    const prompt = this.buildPODPrompt(niche, selectedStyle);
    
    console.log(`\n🎨 Generating: "${niche}"`);
    console.log(`   Style: ${selectedStyle} | Model: ${selectedModel}`);

    return await this.generate(prompt, { model: selectedModel });
  }

  buildPODPrompt(niche, style) {
    const prompts = {
      'minimalist': `${niche}, minimalist design, clean lines, simple, vector art, white background, print ready, t-shirt graphic`,
      'cute': `${niche}, kawaii style, cute, adorable, pastel colors, playful, illustration, print ready, t-shirt`,
      'bold': `${niche}, bold graphic design, high contrast, striking, poster style, print ready, t-shirt graphic`,
      'vintage': `${niche}, vintage 1970s, retro, warm colors, nostalgic, worn look, print ready`,
      'glitch': `${niche}, glitch art, cyberpunk, neon, digital distortion, print ready`,
      'anime': `${niche}, anime style, manga, japanese, clean lines, print ready, t-shirt graphic`
    };
    return prompts[style] || prompts.minimalist;
  }

  // ============================================
  // BATCH GENERATE
  // ============================================

  async batchGenerate(niches, options = {}) {
    const { style = null, model = null } = options;
    
    console.log('\n' + '═'.repeat(60));
    console.log('🎨 POD BATCH GENERATION - Pollinations AI (FREE!)');
    console.log('═'.repeat(60));
    console.log(`Niches: ${niches.join(', ')}`);
    console.log(`Style: ${style || 'auto'} | Model: ${model || 'auto'}\n`);

    const results = [];
    let success = 0, failed = 0;

    for (let i = 0; i < niches.length; i++) {
      const niche = niches[i];
      console.log(`\n[${i + 1}/${niches.length}] ${niche}`);
      
      try {
        const result = await this.generateForNiche(niche, { style, model });
        results.push({ niche, ...result, status: 'success' });
        success++;
      } catch (error) {
        console.log(`  ❌ Failed: ${error.message}`);
        results.push({ niche, status: 'failed', error: error.message });
        failed++;
      }
      
      // Add delay between requests to avoid rate limiting
      if (i < niches.length - 1) {
        console.log(`  ⏳ Waiting ${CONFIG.delayBetweenRequests/1000}s before next...`);
        await this.sleep(CONFIG.delayBetweenRequests);
      }
    }

    // Save metadata
    const metadata = {
      batchSize: niches.length,
      success,
      failed,
      results,
      generatedAt: new Date().toISOString()
    };

    fs.writeFileSync(
      path.join(CONFIG.dataDir, `batch-${Date.now()}.json`),
      JSON.stringify(metadata, null, 2)
    );

    // Summary
    console.log('\n' + '═'.repeat(60));
    console.log('📊 BATCH SUMMARY');
    console.log('═'.repeat(60));
    console.log(`Total: ${niches.length}`);
    console.log(`Success: ${success} ✅`);
    console.log(`Failed: ${failed} ❌`);
    console.log(`Output: ${CONFIG.imagesDir}`);
    console.log('═'.repeat(60));

    return results;
  }

  // ============================================
  // TEST MODELS
  // ============================================

  async testModels() {
    console.log('\n🧪 TESTING ALL MODELS');
    console.log('═'.repeat(50));

    const results = [];

    for (const [key, model] of Object.entries(MODELS)) {
      console.log(`\n📡 Testing ${model.name}...`);
      try {
        const result = await this.generate('cute cat face simple', { model: key });
        results.push({ model: key, status: 'success', file: result.filename });
      } catch (e) {
        results.push({ model: key, status: 'error', error: e.message });
      }
    }

    console.log('\n' + '═'.repeat(50));
    console.log('RESULTS:');
    results.forEach(r => {
      console.log(`  ${r.status === 'success' ? '✅' : '❌'} ${r.model}: ${r.status === 'success' ? r.file : r.error}`);
    });

    return results;
  }

  // ============================================
  // SHOW MODELS
  // ============================================

  showModels() {
    console.log('\n📊 AVAILABLE MODELS');
    console.log('═'.repeat(50));
    Object.entries(MODELS).forEach(([key, m]) => {
      console.log(`\n${key}:`);
      console.log(`   Name: ${m.name}`);
      console.log(`   Best: ${m.best}`);
    });
    console.log('\n' + '═'.repeat(50));
  }

  sleep(ms) { return new Promise(r => setTimeout(r, ms)); }
}

// ============================================
// CLI
// ============================================

const args = process.argv.slice(2);
const cmd = args[0] || 'help';
const pod = new PODFullSystem();

switch (cmd) {
  case 'generate':
    const niche = args.slice(1).filter(a => !a.startsWith('--')).join(' ') || 'coffee';
    const genModel = args.find(a => a.startsWith('--model='))?.split('=')[1];
    pod.generateForNiche(niche, { model: genModel }).then(() => process.exit(0));
    break;
    
  case 'batch':
    const niches = args.slice(1).filter(a => !a.startsWith('--'));
    const batchStyle = args.find(a => a.startsWith('--style='))?.split('=')[1];
    const batchModel = args.find(a => a.startsWith('--model='))?.split('=')[1];
    pod.batchGenerate(niches.length > 0 ? niches : ['new mom gift', 'coffee', 'plant mom'], { 
      style: batchStyle, 
      model: batchModel 
    }).then(() => process.exit(0));
    break;
    
  case 'models':
    pod.showModels();
    process.exit(0);
    
  case 'test':
    pod.testModels().then(() => process.exit(0));
    break;
    
  default:
    console.log(`
POD Complete System - Pollinations AI (FREE!)
═══════════════════════════════════════════════

COMMANDS:
  pod-full.js generate "niche" --model=flux-anime
  pod-full.js batch "n1" "n2" "n3" --style=cute
  pod-full.js models       Show available models
  pod-full.js test         Test all models

MODELS:
  flux           - General purpose (DEFAULT)
  flux-realism   - Photorealistic
  flux-anime     - Anime/manga style
  turbo          - Fast generation

OPTIONS:
  --style=cute|bold|minimalist|vintage|glitch|anime
  --model=flux|flux-realism|flux-anime|turbo

EXAMPLES:
  pod-full.js generate "new mom gift"
  pod-full.js batch "coffee addict" "plant mom" "nurse gift"
  pod-full.js batch "anime girl" "gamer" --model=flux-anime
`);
    process.exit(0);
}

module.exports = PODFullSystem;