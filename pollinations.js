/**
 * Pollinations AI Integration
 * ============================
 * Free AI Image Generation - NO API KEY REQUIRED!
 * 
 * URL Format: https://image.pollinations.ai/prompt/[prompt]
 * 
 * Models available:
 * - flux (default)
 * - flux-realism
 * - flux-anime
 * - turbo
 * 
 * Usage:
 *   node pollinations.js generate "cute cat design"
 *   node pollinations.js test
 */

const axios = require('axios');
const fs = require('fs');
const path = require('path');

// ============================================
// CONFIGURATION
// ============================================

const CONFIG = {
  baseUrl: 'https://image.pollinations.ai',
  dataDir: path.join(__dirname, 'data'),
  imagesDir: path.join(__dirname, 'data/images'),
  
  // Generation settings
  defaultModel: 'flux',
  defaultWidth: 1024,
  defaultHeight: 1024,
  defaultSeed: Math.floor(Math.random() * 1000000)
};

// ============================================
// MODELS
// ============================================

const MODELS = {
  'flux': {
    name: 'Flux',
    desc: 'General purpose, high quality',
    bestFor: 'general designs'
  },
  'flux-realism': {
    name: 'Flux Realism',
    desc: 'Photorealistic images',
    bestFor: 'realistic POD products'
  },
  'flux-anime': {
    name: 'Flux Anime',
    desc: 'Anime/manga style',
    bestFor: 'anime merch'
  },
  'turbo': {
    name: 'Turbo',
    desc: 'Fast generation',
    bestFor: 'quick testing'
  }
};

// ============================================
// MAIN CLASS
// ============================================

class PollinationsAI {
  constructor() {
    this.ensureDirectories();
  }

  ensureDirectories() {
    [CONFIG.dataDir, CONFIG.imagesDir].forEach(dir => {
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
    });
  }

  // ============================================
  // GENERATE IMAGE
  // ============================================

  async generate(prompt, options = {}) {
    const {
      model = CONFIG.defaultModel,
      width = CONFIG.defaultWidth,
      height = CONFIG.defaultHeight,
      seed = CONFIG.defaultSeed,
      nounly = false,
      private: isPrivate = false
    } = options;

    console.log(`\n🎨 Generating: "${prompt.slice(0, 50)}..."`);
    console.log(`   Model: ${model} | Size: ${width}x${height}`);

    // Build URL
    // Format: https://image.pollinations.ai/prompt/[prompt]?width=1024&height=1024&model=flux&seed=123&nologo=true
    const encodedPrompt = encodeURIComponent(prompt);
    const url = `${CONFIG.baseUrl}/prompt/${encodedPrompt}?width=${width}&height=${height}&model=${model}&seed=${seed}&nologo=true&nounly=${nounly}`;

    console.log(`   URL: ${url.slice(0, 80)}...`);

    // Try to generate and get response
    try {
      const startTime = Date.now();
      
      const response = await axios.get(url, {
        responseType: 'arraybuffer',
        timeout: 60000, // 60s timeout
        maxRedirects: 5
      });

      const duration = ((Date.now() - startTime) / 1000).toFixed(1);
      console.log(`   ⏱️ Generated in ${duration}s`);

      // Determine file extension from content-type
      const contentType = response.headers['content-type'] || 'image/png';
      const ext = contentType.includes('jpeg') || contentType.includes('jpg') ? 'jpg' : 'png';
      
      // Save image
      const filename = `pollinations-${model}-${Date.now()}.${ext}`;
      const filepath = path.join(CONFIG.imagesDir, filename);
      
      fs.writeFileSync(filepath, response.data);

      console.log(`   ✅ Saved: ${filename}`);
      console.log(`   📁 ${filepath}`);

      // Save metadata
      const metadata = {
        prompt,
        model,
        width,
        height,
        seed,
        filename,
        filepath,
        duration: `${duration}s`,
        provider: 'pollinations-ai',
        generatedAt: new Date().toISOString()
      };

      const metaFile = path.join(CONFIG.dataDir, `pollinations-${Date.now()}.json`);
      fs.writeFileSync(metaFile, JSON.stringify(metadata, null, 2));

      return {
        success: true,
        ...metadata
      };
    } catch (error) {
      console.error(`   ❌ Error: ${error.message}`);
      throw error;
    }
  }

  // ============================================
  // GENERATE FOR POD NICHE
  // ============================================

  async generateForNiche(niche, options = {}) {
    const {
      style = 'minimalist',
      productType = 't-shirt'
    } = options;

    // Build optimized prompt
    const prompt = this.buildPODPrompt(niche, style, productType);
    
    return await this.generate(prompt, options);
  }

  buildPODPrompt(niche, style, productType) {
    const stylePrompts = {
      'minimalist': 'minimalist design, clean lines, simple shapes, vector art, white background',
      'vintage': 'vintage 1970s aesthetic, retro, warm colors, nostalgic',
      'bold': 'bold graphic design, high contrast, striking, poster style',
      'cute': 'kawaii style, adorable, cute illustration, pastel colors, playful',
      'nature': 'botanical illustration, nature art, organic, earthy colors',
      'glitch': 'glitch art, cyberpunk, digital, neon',
      'retro-gaming': '8-bit pixel art, retro gaming, arcade style',
      'aesthetic': 'aesthetic design, trendy, clean, minimal, sophisticated'
    };

    const styleMod = stylePrompts[style] || stylePrompts.minimalist;

    return `${niche}, ${styleMod}, print ready, POD merchandise, ${productType} graphic, commercial use, clean background, high quality, professional design`;
  }

  // ============================================
  // BATCH GENERATE
  // ============================================

  async batchGenerate(niches, options = {}) {
    const { style = 'minimalist' } = options;

    console.log('\n🎨 POLLINATIONS BATCH GENERATION');
    console.log('═'.repeat(50));
    console.log(`Niches: ${niches.join(', ')}`);
    console.log(`Style: ${style}\n`);

    const results = [];

    for (const niche of niches) {
      try {
        const result = await this.generateForNiche(niche, { style, ...options });
        results.push(result);
      } catch (error) {
        console.log(`  ❌ Failed: ${niche} - ${error.message}`);
      }
    }

    console.log(`\n✅ Generated ${results.length}/${niches.length} images`);
    return results;
  }

  // ============================================
  // TEST GENERATION
  // ============================================

  async test() {
    console.log('\n🧪 TESTING POLLINATIONS AI');
    console.log('═'.repeat(50));

    const testPrompts = [
      'cute coffee cup design minimal',
      'vintage sunset retro 1970s',
      'bold geometric shapes abstract'
    ];

    const results = [];

    for (const prompt of testPrompts) {
      console.log(`\n📡 Testing: "${prompt}"`);
      try {
        const result = await this.generate(prompt, { width: 768, height: 768 });
        results.push({ prompt, status: 'success', file: result.filename });
      } catch (error) {
        results.push({ prompt, status: 'error', error: error.message });
      }
    }

    console.log('\n' + '═'.repeat(50));
    console.log('TEST RESULTS:');
    results.forEach(r => {
      console.log(`  ${r.status === 'success' ? '✅' : '❌'} ${r.prompt}`);
    });

    return results;
  }

  // ============================================
  // SHOW MODELS
  // ============================================

  showModels() {
    console.log('\n📊 AVAILABLE MODELS');
    console.log('═'.repeat(50));

    Object.entries(MODELS).forEach(([key, model]) => {
      console.log(`\n${key}:`);
      console.log(`   Name: ${model.name}`);
      console.log(`   Description: ${model.desc}`);
      console.log(`   Best for: ${model.bestFor}`);
    });

    console.log('\n' + '═'.repeat(50));
  }
}

// ============================================
// CLI
// ============================================

const args = process.argv.slice(2);
const cmd = args[0] || 'help';
const pollinations = new PollinationsAI();

switch (cmd) {
  case 'generate':
    const prompt = args.slice(1).join(' ') || 'cute cat design';
    pollinations.generate(prompt).then(() => process.exit(0));
    break;
    
  case 'niche':
    const niche = args.slice(1).join(' ') || 'coffee addict';
    const style = args.find(a => a.startsWith('--style='))?.split('=')[1] || 'minimalist';
    pollinations.generateForNiche(niche, { style }).then(() => process.exit(0));
    break;
    
  case 'batch':
    const niches = args.slice(1).filter(a => !a.startsWith('--'));
    const batchStyle = args.find(a => a.startsWith('--style='))?.split('=')[1] || 'minimalist';
    pollinations.batchGenerate(niches.length > 0 ? niches : ['coffee', 'plant', 'dog'], { style: batchStyle }).then(() => process.exit(0));
    break;
    
  case 'test':
    pollinations.test().then(() => process.exit(0));
    break;
    
  case 'models':
    pollinations.showModels();
    process.exit(0);
    
  default:
    console.log(`
Pollinations AI - Free Image Generation
═══════════════════════════════════════════════

COMMANDS:
  pollinations.js generate "prompt"    Generate image from prompt
  pollinations.js niche "niche" --style=minimalist  Generate for POD niche
  pollinations.js batch "niche1" "niche2" --style=bold  Batch generate
  pollinations.js test                  Test generation
  pollinations.js models                Show available models

FEATURES:
  ✅ FREE - No API key required!
  ✅ Fast generation (5-15s)
  ✅ Multiple models (flux, flux-realism, flux-anime)
  ✅ High resolution (up to 1280x1280)
  ✅ Seed support for reproducibility

EXAMPLES:
  pollinations.js generate "cute cat t-shirt design"
  pollinations.js niche "new mom gift" --style=cute
  pollinations.js batch "coffee addict" "plant mom" "nurse gift" --style=bold
`);
    process.exit(0);
}

module.exports = PollinationsAI;