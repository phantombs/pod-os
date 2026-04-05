/**
 * POD Design Generator - AI Enhanced
 * ====================================
 * Multi-AI Image Generation for POD Designs
 * 
 * Supported APIs:
 * - OpenAI DALL-E 3 (dall-e-3)
 * - Midjourney via API (midapi.ai)
 * - Stability AI (stable-diffusion)
 * - fal.ai (flux)
 * - SVG Fallback (free)
 * 
 * Features:
 * - Prompt optimization for POD
 * - Batch generation
 * - Style injection
 * - Image processing (ffmpeg ready)
 * 
 * Usage:
 *   node pod-ai.js generate "new mom gift" --provider=openai
 *   node pod-ai.js batch "niche1" "niche2" --provider=all
 *   node pod-ai.js test     Test all providers
 */

const axios = require('axios');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

// ============================================
// CONFIGURATION
// ============================================

const CONFIG = {
  dataDir: path.join(__dirname, 'data'),
  designsDir: path.join(__dirname, 'data/designs'),
  imagesDir: path.join(__dirname, 'data/images'),
  
  // Default provider
  defaultProvider: process.env.AI_PROVIDER || 'pollinations',  // Changed to pollinations!
  
  // API Keys
  openaiKey: process.env.OPENAI_API_KEY,
  midjourneyKey: process.env.MIDJOURNEY_API_KEY || process.env.MIDAPI_KEY,
  stabilityKey: process.env.STABILITY_API_KEY,
  falKey: process.env.FAL_API_KEY,
  // Pollinations is FREE - no key needed!
  
  // Generation settings
  defaultSize: '1024x1024',
  defaultQuality: 'standard'
};

// ============================================
// DESIGN STYLE PROMPTS (Enhanced)
// ============================================

const POD_PROMPTS = {
  // Base style modifiers for POD
  styleModifiers: {
    'minimalist': 'minimalist design, clean lines, simple shapes, vector art, white background',
    'vintage': 'vintage 1970s aesthetic, retro sunset, warm colors, distressed, nostalgic',
    'bold': 'bold graphic design, high contrast, striking, heavy shapes, poster style',
    'cute': 'kawaii style, adorable, cute illustration, pastel colors, playful',
    'typography': 'typography focused, bold text, clean lettering, poster design',
    'nature': 'botanical illustration, nature art, organic shapes, earthy colors',
    'glitch': 'glitch art, cyberpunk, digital distortion, pixel effects, neon',
    'retro-gaming': '8-bit pixel art, retro gaming, arcade style, pixelated',
    'aesthetic': 'aesthetic design, trendy, clean, minimal, sophisticated, gen z style',
    'illustrated': 'hand-drawn illustration, line art, sketch style, artistic'
  },
  
  // Template-specific prompts
  templateModifiers: {
    'text-center': 'centered composition, balanced, symmetrical',
    'badge': 'badge shape, sticker style, centered badge',
    'quote': 'quote layout, centered text with quotation marks',
    'circle-badge': 'circular design, round badge format',
    'frame': 'border frame, contained design, framed layout',
    'split': 'split composition, two-panel layout',
    'patch': 'patch style, grunge texture, worn look'
  },
  
  // Niche-specific keywords
  nicheKeywords: {
    'new mom gift': 'baby, heart, flower, pink, soft, loving mother',
    'nurse gift': 'medical, cross, heart, blue, teal, healthcare hero',
    'teacher gift': 'apple, book, pencil, gold, education, learning',
    'dog mom gift': 'puppy, paw, dog face, cute, loyal, pet love',
    'coffee addict': 'coffee cup, coffee beans, steam, brown, caffeine',
    'plant mom': 'leaf, monstera, green plant, botanical, houseplant',
    'new homeowner': 'house, key, heart, door, cozy home',
    'new puppy': 'puppy, cute dog, paw, playful, new pet',
    'first time dad': 'baby, star, crown, proud dad, father',
    'gym life': 'dumbbell, fire, strength, power, fitness',
    'gamer': 'controller, pixel, game, neon, digital',
    'vintage': 'retro, vintage pattern, classic, timeless',
    'grandma gift': 'flower, butterfly, heart, elegant, loving'
  }
};

// ============================================
// MAIN AI GENERATOR CLASS
// ============================================

class PODOAI {
  constructor() {
    this.ensureDirectories();
  }

  ensureDirectories() {
    [CONFIG.dataDir, CONFIG.designsDir, CONFIG.imagesDir].forEach(dir => {
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
    });
  }

  // ============================================
  // BUILD OPTIMIZED PROMPT
  // ============================================

  buildPrompt(niche, options = {}) {
    const {
      style = 'minimalist',
      template = 'text-center',
      extra = ''
    } = options;

    // Get base style
    const styleMod = POD_PROMPTS.styleModifiers[style] || POD_PROMPTS.styleModifiers.minimalist;
    
    // Get template modifier
    const templateMod = POD_PROMPTS.templateModifiers[template] || '';
    
    // Get niche keywords
    const nicheKeys = this.getNicheKeywords(niche);
    
    // Build full prompt
    const prompt = `${niche}, ${styleMod}, ${templateMod}, ${nicheKeys}, print ready, POD merchandise design, t-shirt graphic, commercial use, clean background, high quality`;
    
    return prompt;
  }

  getNicheKeywords(niche) {
    const lower = niche.toLowerCase();
    for (const [key, value] of Object.entries(POD_PROMPTS.nicheKeywords)) {
      if (lower.includes(key) || key.includes(lower)) {
        return value;
      }
    }
    return '';
  }

  // ============================================
  // GENERATE WITH POLLINATIONS AI (FREE!)
  // ============================================

  async generateWithPollinations(prompt, options = {}) {
    console.log('  📡 Using Pollinations AI (FREE!)...');

    const {
      model = 'flux',
      width = 1024,
      height = 1024,
      seed = Math.floor(Math.random() * 1000000)
    } = options;

    try {
      // Build URL
      const encodedPrompt = encodeURIComponent(prompt);
      const url = `https://image.pollinations.ai/prompt/${encodedPrompt}?width=${width}&height=${height}&model=${model}&seed=${seed}&nologo=true`;

      console.log(`   🌐 URL: ${url.slice(0, 60)}...`);

      const startTime = Date.now();
      
      const response = await axios.get(url, {
        responseType: 'arraybuffer',
        timeout: 90000, // 90s for generation
        maxRedirects: 5
      });

      const duration = ((Date.now() - startTime) / 1000).toFixed(1);
      console.log(`   ⏱️ Generated in ${duration}s`);

      // Determine file extension
      const contentType = response.headers['content-type'] || 'image/png';
      const ext = contentType.includes('jpeg') ? 'jpg' : 'png';
      
      // Save image
      const filename = `pollinations-${model}-${Date.now()}.${ext}`;
      const filepath = path.join(CONFIG.imagesDir, filename);
      
      fs.writeFileSync(filepath, response.data);

      console.log(`   ✅ Saved: ${filename}`);

      return {
        success: true,
        type: 'image',
        filepath,
        filename,
        provider: 'pollinations-ai',
        model,
        prompt
      };
    } catch (error) {
      console.log(`  ❌ Pollinations Error: ${error.message}`);
      throw error;
    }
  }

  // ============================================
  // GENERATE WITH OPENAI DALL-E
  // ============================================

  async generateWithOpenAI(prompt, options = {}) {
    if (!CONFIG.openaiKey) {
      throw new Error('OpenAI API key not configured');
    }

    console.log('  📡 Using OpenAI DALL-E 3...');

    try {
      const response = await axios.post(
        'https://api.openai.com/v1/images/generations',
        {
          model: 'dall-e-3',
          prompt: prompt,
          size: options.size || CONFIG.defaultSize,
          quality: options.quality || CONFIG.defaultQuality,
          n: 1
        },
        {
          headers: {
            'Authorization': `Bearer ${CONFIG.openaiKey}`,
            'Content-Type': 'application/json'
          }
        }
      );

      const imageUrl = response.data.data[0].url;
      return await this.downloadImage(imageUrl, 'openai');
    } catch (error) {
      console.log(`  ❌ OpenAI Error: ${error.message}`);
      throw error;
    }
  }

  // ============================================
  // GENERATE WITH MIDJOURNEY (via API)
  // ============================================

  async generateWithMidjourney(prompt, options = {}) {
    if (!CONFIG.midjourneyKey) {
      throw new Error('Midjourney API key not configured');
    }

    console.log('  📡 Using Midjourney API...');

    try {
      // Submit generation task
      const submitRes = await axios.post(
        'https://api.midapi.ai/api/v1/mj/generate',
        {
          taskType: 'mj_txt2img',
          prompt: prompt,
          speed: 'relaxed',
          aspectRatio: '1:1',
          version: '7'
        },
        {
          headers: {
            'Authorization': `Bearer ${CONFIG.midjourneyKey}`,
            'Content-Type': 'application/json'
          }
        }
      );

      const taskId = submitRes.data.data?.taskId;
      if (!taskId) {
        throw new Error('No task ID returned');
      }

      console.log(`  ⏳ Task submitted: ${taskId}`);

      // Poll for result
      const imageUrl = await this.pollMidjourneyTask(taskId);
      return await this.downloadImage(imageUrl, 'midjourney');
    } catch (error) {
      console.log(`  ❌ Midjourney Error: ${error.message}`);
      throw error;
    }
  }

  async pollMidjourneyTask(taskId, maxAttempts = 60) {
    for (let i = 0; i < maxAttempts; i++) {
      await this.sleep(2000);
      
      try {
        const res = await axios.get(
          `https://api.midapi.ai/api/v1/mj/task/${taskId}`,
          {
            headers: {
              'Authorization': `Bearer ${CONFIG.midjourneyKey}`
            }
          }
        );

        const status = res.data.data?.status;
        
        if (status === 'SUCCESS') {
          return res.data.data.imageUrl;
        } else if (status === 'FAILED') {
          throw new Error('Midjourney generation failed');
        }
        
        console.log(`  ⏳ Status: ${status} (${i + 1}/${maxAttempts})`);
      } catch (e) {
        console.log(`  ⚠️ Poll error: ${e.message}`);
      }
    }

    throw new Error('Midjourney timeout');
  }

  // ============================================
  // GENERATE WITH STABILITY AI
  // ============================================

  async generateWithStability(prompt, options = {}) {
    if (!CONFIG.stabilityKey) {
      throw new Error('Stability API key not configured');
    }

    console.log('  📡 Using Stability AI...');

    try {
      const response = await axios.post(
        'https://api.stability.ai/v1/generation/stable-diffusion-xl-1024-v1-0/text-to-image',
        {
          text_prompts: [{ text: prompt }],
          cfg_scale: 7,
          height: 1024,
          width: 1024,
          steps: 30,
          samples: 1
        },
        {
          headers: {
            'Authorization': `Bearer ${CONFIG.stabilityKey}`,
            'Content-Type': 'application/json'
          }
        }
      );

      const base64 = response.data.artifacts[0].base64;
      return await this.saveBase64Image(base64, 'stability');
    } catch (error) {
      console.log(`  ❌ Stability Error: ${error.message}`);
      throw error;
    }
  }

  // ============================================
  // GENERATE WITH FAL.AI (Flux)
  // ============================================

  async generateWithFal(prompt, options = {}) {
    if (!CONFIG.falKey) {
      throw new Error('fal.ai API key not configured');
    }

    console.log('  📡 Using fal.ai (Flux)...');

    try {
      // Submit request
      const submitRes = await axios.post(
        'https://queue.fal.run/fal-ai/flux-pro',
        {
          prompt: prompt,
          image_size: { width: 1024, height: 1024 },
          num_inference_steps: 28,
          guidance_scale: 3.5
        },
        {
          headers: {
            'Authorization': `Key ${CONFIG.falKey}`,
            'Content-Type': 'application/json'
          }
        }
      );

      const requestId = submitRes.data.request_id;
      console.log(`  ⏳ Request ID: ${requestId}`);

      // Poll for result
      const imageUrl = await this.pollFalRequest(requestId);
      return await this.downloadImage(imageUrl, 'fal');
    } catch (error) {
      console.log(`  ❌ fal.ai Error: ${error.message}`);
      throw error;
    }
  }

  async pollFalRequest(requestId, maxAttempts = 30) {
    for (let i = 0; i < maxAttempts; i++) {
      await this.sleep(1500);
      
      try {
        const res = await axios.get(
          `https://queue.fal.run/fal-ai/flux-pro/requests/${requestId}`,
          {
            headers: {
              'Authorization': `Key ${CONFIG.falKey}`
            }
          }
        );

        if (res.data.status === 'COMPLETED') {
          return res.data.images[0].url;
        }
        
        console.log(`  ⏳ Status: ${res.data.status} (${i + 1}/${maxAttempts})`);
      } catch (e) {
        console.log(`  ⚠️ Poll error: ${e.message}`);
      }
    }

    throw new Error('fal.ai timeout');
  }

  // ============================================
  // SVG FALLBACK (Free)
  // ============================================

  generateSVG(niche, style = 'minimalist') {
    console.log('  📦 Using SVG Fallback (free)...');
    
    const colors = {
      minimalist: { bg: '#ffffff', text: '#000000', accent: '#667eea' },
      vintage: { bg: '#f5e6d3', text: '#8b4513', accent: '#daa520' },
      bold: { bg: '#000000', text: '#ffffff', accent: '#ff0000' },
      cute: { bg: '#ffeaa7', text: '#fd79a8', accent: '#a29bfe' },
      nature: { bg: '#d4edda', text: '#28a745', accent: '#155724' },
      glitch: { bg: '#000000', text: '#00ff00', accent: '#ff00ff' },
      'retro-gaming': { bg: '#000000', text: '#00ff00', accent: '#ff00ff' }
    };

    const c = colors[style] || colors.minimalist;
    const encoded = encodeURIComponent(niche.toUpperCase());

    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400">
  <rect width="400" height="400" fill="${c.bg}"/>
  <defs>
    <linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:${c.accent}"/>
      <stop offset="100%" style="stop-color:#764ba2"/>
    </linearGradient>
  </defs>
  <circle cx="200" cy="200" r="140" fill="none" stroke="url(#g)" stroke-width="5"/>
  <text x="200" y="190" text-anchor="middle" font-family="Arial Black" font-size="28" fill="${c.text}">${encoded}</text>
  <text x="200" y="240" text-anchor="middle" font-family="Arial" font-size="14" fill="${c.accent}">PREMIUM QUALITY</text>
  <text x="200" y="350" text-anchor="middle" font-family="Arial" font-size="10" fill="#999">PRINT ON DEMAND</text>
</svg>`;

    const filename = `${niche.toLowerCase().replace(/\s+/g, '-')}-${style}-${Date.now()}.svg`;
    const filepath = path.join(CONFIG.designsDir, filename);
    
    fs.writeFileSync(filepath, svg);

    return {
      success: true,
      type: 'svg',
      filepath,
      filename,
      provider: 'svg-fallback'
    };
  }

  // ============================================
  // MAIN GENERATE FUNCTION
  // ============================================

  async generate(niche, options = {}) {
    const {
      provider = CONFIG.defaultProvider,
      style = 'minimalist',
      template = 'text-center'
    } = options;

    console.log(`\n🎨 Generating: "${niche}"`);
    console.log(`   Provider: ${provider} | Style: ${style}`);

    // Build prompt
    const prompt = this.buildPrompt(niche, { style, template });
    console.log(`   Prompt: ${prompt.slice(0, 80)}...`);

    let result;

    // Route to appropriate provider
    switch (provider) {
      case 'pollinations':
        result = await this.generateWithPollinations(prompt, options);
        break;
      case 'openai':
        result = await this.generateWithOpenAI(prompt, options);
        break;
      case 'midjourney':
        result = await this.generateWithMidjourney(prompt, options);
        break;
      case 'stability':
        result = await this.generateWithStability(prompt, options);
        break;
      case 'fal':
        result = await this.generateWithFal(prompt, options);
        break;
      case 'svg':
      default:
        result = this.generateSVG(niche, style);
    }

    console.log(`   ✅ Saved: ${result.filename}`);

    // Save metadata
    const metadata = {
      niche,
      provider,
      style,
      template,
      prompt,
      filename: result.filename,
      filepath: result.filepath,
      generatedAt: new Date().toISOString()
    };

    const metaFile = path.join(CONFIG.dataDir, `ai-design-${Date.now()}.json`);
    fs.writeFileSync(metaFile, JSON.stringify(metadata, null, 2));

    return { ...result, metadata };
  }

  // ============================================
  // BATCH GENERATION
  // ============================================

  async batchGenerate(niches, options = {}) {
    const { provider = CONFIG.defaultProvider, style = null } = options;
    
    console.log('\n🎨 BATCH GENERATION');
    console.log('═'.repeat(50));
    console.log(`Niches: ${niches.join(', ')}`);
    console.log(`Provider: ${provider}\n`);

    const results = [];

    for (const niche of niches) {
      try {
        const result = await this.generate(niche, {
          provider,
          style: style || this.getRecommendedStyle(niche)
        });
        results.push(result);
      } catch (error) {
        console.log(`  ❌ Failed: ${niche} - ${error.message}`);
        // Fallback to SVG
        const fallback = this.generateSVG(niche, 'minimalist');
        results.push(fallback);
      }
    }

    return results;
  }

  getRecommendedStyle(niche) {
    const map = {
      'mom': 'cute', 'gift': 'minimalist', 'nurse': 'bold',
      'coffee': 'bold', 'plant': 'nature', 'gym': 'bold',
      'gamer': 'glitch', 'vintage': 'vintage', 'pet': 'cute'
    };

    const lower = niche.toLowerCase();
    for (const [key, style] of Object.entries(map)) {
      if (lower.includes(key)) return style;
    }
    return 'minimalist';
  }

  // ============================================
  // UTILITIES
  // ============================================

  async downloadImage(url, provider) {
    const response = await axios.get(url, { responseType: 'arraybuffer' });
    const ext = 'png';
    const filename = `${provider}-${Date.now()}.${ext}`;
    const filepath = path.join(CONFIG.imagesDir, filename);
    
    fs.writeFileSync(filepath, response.data);

    return {
      success: true,
      type: 'image',
      filepath,
      filename,
      provider
    };
  }

  async saveBase64Image(base64, provider) {
    const buffer = Buffer.from(base64, 'base64');
    const filename = `${provider}-${Date.now()}.png`;
    const filepath = path.join(CONFIG.imagesDir, filename);
    
    fs.writeFileSync(filepath, buffer);

    return {
      success: true,
      type: 'image',
      filepath,
      filename,
      provider
    };
  }

  sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  // ============================================
  // TEST ALL PROVIDERS
  // ============================================

  async testProviders() {
    console.log('\n🧪 TESTING AI PROVIDERS');
    console.log('═'.repeat(50));

    const testPrompt = 'cute cat face, minimalist design, print ready';

    const providers = [
      { name: 'OpenAI', key: !!CONFIG.openaiKey, fn: () => this.generateWithOpenAI(testPrompt) },
      { name: 'Midjourney', key: !!CONFIG.midjourneyKey, fn: () => this.generateWithMidjourney(testPrompt) },
      { name: 'Stability', key: !!CONFIG.stabilityKey, fn: () => this.generateWithStability(testPrompt) },
      { name: 'fal.ai', key: !!CONFIG.falKey, fn: () => this.generateWithFal(testPrompt) },
      { name: 'SVG', key: true, fn: () => this.generateSVG('test', 'minimalist') }
    ];

    const results = [];

    for (const p of providers) {
      const status = p.key ? '✅ Configured' : '❌ Not set';
      console.log(`\n${p.name}: ${status}`);
      
      if (p.key) {
        try {
          const result = await p.fn();
          console.log(`   ✓ ${result.type}: ${result.filename}`);
          results.push({ provider: p.name, status: 'success', file: result.filename });
        } catch (e) {
          console.log(`   ❌ Error: ${e.message}`);
          results.push({ provider: p.name, status: 'error', error: e.message });
        }
      }
    }

    console.log('\n' + '═'.repeat(50));
    return results;
  }

  // ============================================
  // CHECK CONFIGURATION STATUS
  // ============================================

  showStatus() {
    console.log('\n📊 AI PROVIDER STATUS');
    console.log('═'.repeat(50));
    console.log(`Default: ${CONFIG.defaultProvider}`);
    console.log(`Pollinations: ✅ FREE - No key needed!`);
    console.log(`OpenAI:    ${CONFIG.openaiKey ? '✅ Set' : '❌ Not set'}`);
    console.log(`Midjourney: ${CONFIG.midjourneyKey ? '✅ Set' : '❌ Not set'}`);
    console.log(`Stability: ${CONFIG.stabilityKey ? '✅ Set' : '❌ Not set'}`);
    console.log(`fal.ai:   ${CONFIG.falKey ? '✅ Set' : '❌ Not set'}`);
    console.log('═'.repeat(50));
  }
}

// ============================================
// CLI
// ============================================

const args = process.argv.slice(2);
const cmd = args[0] || 'help';
const ai = new PODOAI();

switch (cmd) {
  case 'generate':
    const niche = args[1] || 'coffee addict';
    const provider = args.find(a => a.startsWith('--provider='))?.split('=')[1];
    ai.generate(niche, { provider }).then(() => process.exit(0));
    break;
    
  case 'batch':
    const niches = args.slice(1).length > 0 ? args.slice(1) : ['new mom gift', 'nurse gift'];
    const batchProvider = args.find(a => a.startsWith('--provider='))?.split('=')[1];
    ai.batchGenerate(niches, { provider: batchProvider }).then(() => process.exit(0));
    break;
    
  case 'test':
    ai.testProviders().then(() => process.exit(0));
    break;
    
  case 'status':
    ai.showStatus();
    process.exit(0);
    
  default:
    console.log(`
POD AI Design Generator
═══════════════════════════════════════════════

COMMANDS:
  pod-ai.js generate "niche" --provider=openai
  pod-ai.js batch "niche1" "niche2" --provider=all
  pod-ai.js test        Test all providers
  pod-ai.js status      Show API status

ENVIRONMENT VARIABLES:
  AI_PROVIDER=openai|midjourney|stability|fal|svg
  OPENAI_API_KEY=...
  MIDJOURNEY_API_KEY=... (or MIDAPI_KEY)
  STABILITY_API_KEY=...
  FAL_API_KEY=...

EXAMPLES:
  pod-ai.js generate "new mom gift" --provider=openai
  pod-ai.js batch "coffee addict" "plant mom" --provider=svg
  pod-ai.js test
`);
    process.exit(0);
}

module.exports = PODOAI;