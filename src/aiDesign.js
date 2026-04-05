/**
 * AI Design Module - Enhanced Version
 * Auto-generate designs for POD products using real AI Image APIs
 */

const axios = require('axios');
const fs = require('fs');
const path = require('path');

// Configure which provider to use
const CONFIG = {
  provider: process.env.AI_PROVIDER || 'svg-fallback', // 'openai', 'replicate', 'fal', 'svg-fallback'
  
  // OpenAI DALL-E config
  openai: {
    apiKey: process.env.OPENAI_API_KEY,
    model: 'dall-e-3',
    size: '1024x1024'
  },
  
  // Replicate config (Flux models)
  replicate: {
    apiKey: process.env.REPLICATE_API_KEY,
    model: 'black-forest-labs/flux-schnell' // or flux-dev, flux-pro
  },
  
  // fal.ai config
  fal: {
    apiKey: process.env.FAL_API_KEY,
    modelId: 'fal-ai/flux'
  },
  
  // Output directory
  outputDir: path.join(__dirname, '../data/designs'),
  
  // Download directory for real images
  imageDir: path.join(__dirname, '../data/images')
};

class AIDesign {
  constructor(config = {}) {
    this.config = { ...CONFIG, ...config };
    
    // Ensure directories exist
    [this.config.outputDir, this.config.imageDir].forEach(dir => {
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
    });
  }

  /**
   * Generate design using configured provider
   */
  async generateImage(keyword, options = {}) {
    const { style = 'modern', productType = 't-shirt' } = options;
    
    // Build prompt based on keyword and style
    const prompt = this.buildPrompt(keyword, style, productType);
    
    console.log(`  🎨 Generating: "${keyword}" (${style})...`);
    
    switch (this.config.provider) {
      case 'openai':
        return await this.generateWithOpenAI(prompt, keyword);
      case 'replicate':
        return await this.generateWithReplicate(prompt, keyword);
      case 'fal':
        return await this.generateWithFal(prompt, keyword);
      default:
        return await this.generateSVG(keyword, 'text');
    }
  }

  /**
   * Build optimized prompt for POD designs
   */
  buildPrompt(keyword, style, productType) {
    const stylePrompts = {
      modern: 'clean minimalist design, bold typography, vector style, white background',
      vintage: 'retro 1970s aesthetic, warm colors, vintage illustration style',
      funny: 'humorous cartoon style, pop culture, playful design',
      inspirational: 'motivational quote design, clean typography, positive vibes',
      gaming: 'pixel art style, neon colors, cyberpunk, retro gaming aesthetic',
      cute: 'kawaii style, adorable, soft pastel colors, cute illustration',
      minimalist: 'simple, clean, single color, modern, elegant',
      bold: 'bold graphic design, high contrast, striking, impactful'
    };
    
    const basePrompt = stylePrompts[style] || stylePrompts.modern;
    
    return `${keyword}, ${basePrompt}, print ready, POD merchandise design, ${productType} graphic, commercial use`;
  }

  /**
   * Generate using OpenAI DALL-E
   */
  async generateWithOpenAI(prompt, keyword) {
    if (!this.config.openai.apiKey) {
      throw new Error('OpenAI API key not configured. Set OPENAI_API_KEY in .env');
    }

    try {
      const response = await axios.post(
        'https://api.openai.com/v1/images/generations',
        {
          model: this.config.openai.model,
          prompt: prompt,
          size: this.config.openai.size,
          n: 1
        },
        {
          headers: {
            'Authorization': `Bearer ${this.config.openai.apiKey}`,
            'Content-Type': 'application/json'
          }
        }
      );

      const imageUrl = response.data.data[0].url;
      return await this.downloadImage(imageUrl, keyword, 'openai');
    } catch (error) {
      console.error('  ❌ OpenAI error:', error.response?.data?.error?.message || error.message);
      throw error;
    }
  }

  /**
   * Generate using Replicate (Flux models)
   */
  async generateWithReplicate(prompt, keyword) {
    if (!this.config.replicate.apiKey) {
      throw new Error('Replicate API key not configured. Set REPLICATE_API_KEY in .env');
    }

    try {
      // Start prediction
      const startResponse = await axios.post(
        'https://api.replicate.com/v1/predictions',
        {
          version: 'latest',
          input: {
            prompt: prompt,
            num_inference_steps: 28,
            guidance_scale: 3.5,
            seed: Math.floor(Math.random() * 1000000)
          }
        },
        {
          headers: {
            'Authorization': `Token ${this.config.replicate.apiKey}`,
            'Content-Type': 'application/json'
          }
        }
      );

      const predictionId = startResponse.data.id;
      
      // Poll for result
      let result = null;
      let attempts = 0;
      while (!result && attempts < 60) {
        await new Promise(r => setTimeout(r, 1000));
        const statusResponse = await axios.get(
          `https://api.replicate.com/v1/predictions/${predictionId}`,
          {
            headers: {
              'Authorization': `Token ${this.config.replicate.apiKey}`
            }
          }
        );
        
        if (statusResponse.data.status === 'succeeded') {
          result = statusResponse.data.output;
        } else if (statusResponse.data.status === 'failed') {
          throw new Error('Replicate prediction failed');
        }
        attempts++;
      }

      if (result && result[0]) {
        return await this.downloadImage(result[0], keyword, 'replicate');
      }
      throw new Error('No image generated');
    } catch (error) {
      console.error('  ❌ Replicate error:', error.message);
      throw error;
    }
  }

  /**
   * Generate using fal.ai
   */
  async generateWithFal(prompt, keyword) {
    if (!this.config.fal.apiKey) {
      throw new Error('fal.ai API key not configured. Set FAL_API_KEY in .env');
    }

    try {
      const response = await axios.post(
        'https://queue.fal.run/fal-ai/flux',
        {
          prompt: prompt,
          image_size: { width: 1024, height: 1024 },
          num_inference_steps: 28,
          guidance_scale: 3.5
        },
        {
          headers: {
            'Authorization': `Key ${this.config.fal.apiKey}`,
            'Content-Type': 'application/json'
          }
        }
      );

      // Wait for async result
      const requestId = response.data.request_id;
      let result = null;
      
      while (!result) {
        await new Promise(r => setTimeout(r, 500));
        const statusResponse = await axios.get(
          `https://queue.fal.run/fal-ai/flux/requests/${requestId}`,
          {
            headers: {
              'Authorization': `Key ${this.config.fal.apiKey}`
            }
          }
        );
        
        if (statusResponse.data.status === 'COMPLETED') {
          result = statusResponse.data.images[0].url;
        }
      }

      return await this.downloadImage(result, keyword, 'fal');
    } catch (error) {
      console.error('  ❌ fal.ai error:', error.message);
      throw error;
    }
  }

  /**
   * Download image from URL and save locally
   */
  async downloadImage(url, keyword, provider) {
    try {
      const response = await axios.get(url, { responseType: 'arraybuffer' });
      const ext = 'png';
      const filename = `${keyword.toLowerCase().replace(/\s+/g, '-')}-${provider}-${Date.now()}.${ext}`;
      const filepath = path.join(this.config.imageDir, filename);
      
      fs.writeFileSync(filepath, response.data);
      
      console.log(`  ✓ Saved: ${filename}`);
      
      return {
        success: true,
        filepath,
        filename,
        url,
        provider,
        keyword,
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      console.error('  ❌ Download error:', error.message);
      throw error;
    }
  }

  /**
   * Generate SVG (fallback - no API needed)
   */
  async generateSVG(text, type = 'text') {
    const svgTemplates = {
      text: this.createTextSVG(text),
      badge: this.createBadgeSVG(text),
      quote: this.createQuoteSVG(text),
      icon: this.createIconSVG(text)
    };

    const svg = svgTemplates[type] || svgTemplates.text;
    const filename = `${text.toLowerCase().replace(/\s+/g, '-')}-${type}-${Date.now()}.svg`;
    const filepath = path.join(this.config.outputDir, filename);
    
    fs.writeFileSync(filepath, svg);
    
    return {
      success: true,
      filepath,
      filename,
      type,
      keyword: text,
      timestamp: new Date().toISOString()
    };
  }

  createTextSVG(text) {
    const encoded = encodeURIComponent(text.toUpperCase());
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400">
  <defs>
    <linearGradient id="grad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#667eea;stop-opacity:1" />
      <stop offset="100%" style="stop-color:#764ba2;stop-opacity:1" />
    </linearGradient>
  </defs>
  <rect width="400" height="400" fill="#1a1a2e"/>
  <circle cx="200" cy="200" r="150" fill="none" stroke="url(#grad)" stroke-width="4"/>
  <text x="200" y="200" text-anchor="middle" dominant-baseline="middle"
        font-family="Arial Black, sans-serif" font-size="32" fill="white">
    ${encoded}
  </text>
  <text x="200" y="250" text-anchor="middle" 
        font-family="Arial, sans-serif" font-size="14" fill="#a0a0a0">
    Premium Quality
  </text>
</svg>`;
  }

  createBadgeSVG(text) {
    const encoded = encodeURIComponent(text);
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 500">
  <defs>
    <linearGradient id="badgeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#f093fb;stop-opacity:1" />
      <stop offset="100%" style="stop-color:#f5576c;stop-opacity:1" />
    </linearGradient>
  </defs>
  <rect width="400" height="500" fill="white"/>
  <path d="M0 80 Q200 0 400 80 L400 500 L0 500 Z" fill="url(#badgeGrad)"/>
  <text x="200" y="150" text-anchor="middle" dominant-baseline="middle"
        font-family="Georgia, serif" font-size="36" fill="white" font-weight="bold">
    ${encoded}
  </text>
  <text x="200" y="250" text-anchor="middle" 
        font-family="Arial, sans-serif" font-size="16" fill="#333">
    EST. 2026
  </text>
  <circle cx="200" cy="350" r="50" fill="white" stroke="#f5576c" stroke-width="3"/>
  <text x="200" y="355" text-anchor="middle" 
        font-family="Arial Black, sans-serif" font-size="24" fill="#f5576c">
    ★★★★★
  </text>
</svg>`;
  }

  createQuoteSVG(text) {
    const encoded = encodeURIComponent(text);
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 500">
  <rect width="500" height="500" fill="#f5f5f5"/>
  <text x="50" y="80" font-family="Georgia, serif" font-size="120" fill="#ddd">"</text>
  <text x="70" y="200" width="380" text-anchor="middle"
        font-family="Arial, sans-serif" font-size="28" fill="#333" font-style="italic">
    ${encoded}
  </text>
  <line x1="150" y1="250" x2="350" y2="250" stroke="#667eea" stroke-width="4"/>
  <text x="250" y="320" text-anchor="middle" 
        font-family="Arial, sans-serif" font-size="18" fill="#667eea" font-weight="bold">
    DESIGNED FOR POD
  </text>
  <text x="250" y="450" text-anchor="middle" 
        font-family="Arial, sans-serif" font-size="12" fill="#999">
    Premium Collection 2026
  </text>
</svg>`;
  }

  createIconSVG(text) {
    const encoded = encodeURIComponent(text.slice(0, 1).toUpperCase());
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400">
  <rect width="400" height="400" fill="#0f0f23"/>
  <circle cx="200" cy="200" r="120" fill="none" stroke="#00d9ff" stroke-width="3"/>
  <circle cx="200" cy="200" r="100" fill="none" stroke="#ff6b6b" stroke-width="2" stroke-dasharray="10,5"/>
  <text x="200" y="220" text-anchor="middle" 
        font-family="Arial Black, sans-serif" font-size="100" fill="#00d9ff">
    ${encoded}
  </text>
  <text x="200" y="340" text-anchor="middle" 
        font-family="Arial, sans-serif" font-size="14" fill="#ff6b6b">
    ${encodeURIComponent(text).toUpperCase()}
  </text>
</svg>`;
  }

  /**
   * Batch generate with AI
   */
  async batchGenerate(keywords, options = {}) {
    const results = [];
    const { styles = ['modern', 'cute', 'bold'], productType = 't-shirt' } = options;

    console.log(`🎨 Generating ${keywords.length} designs with ${this.config.provider}...\n`);

    for (const keyword of keywords) {
      for (const style of styles) {
        try {
          const result = await this.generateImage(keyword, { style, productType });
          results.push(result);
        } catch (error) {
          console.log(`  ✗ ${keyword} - ${style}: Failed, using SVG fallback`);
          // Fallback to SVG
          const fallback = await this.generateSVG(keyword, 'text');
          results.push({ ...fallback, style, error: error.message });
        }
      }
    }

    return results;
  }

  /**
   * Get provider status
   */
  getProviderStatus() {
    const status = {
      provider: this.config.provider,
      configured: false,
      keys: {}
    };

    switch (this.config.provider) {
      case 'openai':
        status.configured = !!this.config.openai.apiKey;
        status.keys.openai = !!this.config.openai.apiKey;
        break;
      case 'replicate':
        status.configured = !!this.config.replicate.apiKey;
        status.keys.replicate = !!this.config.replicate.apiKey;
        break;
      case 'fal':
        status.configured = !!this.config.fal.apiKey;
        status.keys.fal = !!this.config.fal.apiKey;
        break;
      default:
        status.configured = true; // SVG fallback always works
    }

    return status;
  }
}

module.exports = AIDesign;

// Run if called directly
if (require.main === module) {
  const ai = new AIDesign();
  
  console.log('Provider Status:', JSON.stringify(ai.getProviderStatus(), null, 2));
  
  // Test generation
  ai.generateImage('Coffee Lover', { style: 'modern' })
    .then(result => {
      console.log('\n✅ Generated:', result.filename);
    })
    .catch(err => {
      console.log('\nUsing SVG fallback...');
    });
}