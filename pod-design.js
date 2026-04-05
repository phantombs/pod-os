/**
 * POD Design Generator - Enhanced
 * ================================
 * Design Templates & Trending Styles for "Niche Nhỏ Dễ Thắng"
 * 
 * Features:
 * - Trending design styles 2026
 * - Design templates library
 * - Style-Niche matching
 * - Quick design generation
 * 
 * Usage:
 *   node pod-design.js generate "niche" --style modern
 *   node pod-design.js templates     Show all templates
 *   node pod-design.js trending      Show trending styles
 */

const fs = require('fs');
const path = require('path');

// ============================================
// CONFIGURATION
// ============================================

const CONFIG = {
  dataDir: path.join(__dirname, 'data'),
  designsDir: path.join(__dirname, 'data/designs'),
  
  // AI provider
  aiProvider: process.env.AI_PROVIDER || 'svg',
  openaiKey: process.env.OPENAI_API_KEY
};

// ============================================
// TRENDING DESIGN STYLES 2026
// ============================================

const DESIGN_STYLES = {
  // Style name -> characteristics
  'minimalist': {
    desc: 'Clean, simple, modern',
    colors: ['black', 'white', 'gray', 'navy'],
    elements: ['typography', 'simple shapes', 'lines'],
    complexity: 'low',
    popularity: 'high'
  },
  'vintage': {
    desc: 'Retro 70s-90s aesthetic',
    colors: ['mustard', 'burnt orange', 'brown', 'cream', 'teal'],
    elements: ['retro patterns', 'sunset', 'distressed'],
    complexity: 'medium',
    popularity: 'high'
  },
  'bold': {
    desc: 'High contrast, striking',
    colors: ['red', 'yellow', 'black', 'white', 'neon'],
    elements: ['big text', 'geometric', 'heavy shapes'],
    complexity: 'low',
    popularity: 'high'
  },
  'cute': {
    desc: 'Kawaii, adorable, playful',
    colors: ['pastel pink', 'mint', 'lavender', 'cream'],
    elements: ['characters', 'cute animals', 'soft shapes'],
    complexity: 'medium',
    popularity: 'high'
  },
  'typography': {
    desc: 'Text-focused designs',
    colors: ['any'],
    elements: ['quotes', 'sayings', 'typography art'],
    complexity: 'low',
    popularity: 'very high'
  },
  'illustrated': {
    desc: 'Hand-drawn style illustrations',
    colors: ['varied'],
    elements: ['line art', 'watercolor', 'sketch'],
    complexity: 'high',
    popularity: 'medium'
  },
  'glitch': {
    desc: 'Tech, cyberpunk, digital',
    colors: ['neon green', 'neon pink', 'black', 'cyan'],
    elements: ['glitch effects', 'pixel', 'vhs'],
    complexity: 'medium',
    popularity: 'growing'
  },
  'nature': {
    desc: 'Botanical, natural elements',
    colors: ['green', 'earth tones', 'natural'],
    elements: ['plants', 'animals', 'landscapes'],
    complexity: 'medium',
    popularity: 'high'
  },
  'retro-gaming': {
    desc: '8-bit, pixel art, arcade',
    colors: ['pixel colors', 'neon', 'black'],
    elements: ['pixel characters', 'game references', 'arcade'],
    complexity: 'medium',
    popularity: 'high'
  },
  'aesthetic': {
    desc: 'Trendy Gen Z aesthetic',
    colors: ['coastal', 'old money', 'clean'],
    elements: ['minimal', 'clean lines', 'sophisticated'],
    complexity: 'low',
    popularity: 'very high'
  }
};

// ============================================
// DESIGN TEMPLATES LIBRARY
// ============================================

const DESIGN_TEMPLATES = {
  // Template name -> structure
  'text-center': {
    type: 'text',
    layout: 'center',
    elements: ['main-text', 'sub-text'],
    example: '"COFFEE" + "Addict"'
  },
  'badge': {
    type: 'badge',
    layout: 'stacked',
    elements: ['icon', 'main-text', 'accent'],
    example: 'Star + "NURSE" + "GIFT"'
  },
  'quote': {
    type: 'quote',
    layout: 'center',
    elements: ['quote-mark', 'quote-text', 'attribution'],
    example: '"Coffee first" + "- Me"'
  },
  'split': {
    type: 'split',
    layout: 'two-panel',
    elements: ['left-text', 'right-text', 'divider'],
    example: '"Cat" | "Dad"'
  },
  'circle-badge': {
    type: 'circle',
    layout: 'circular',
    elements: ['circle-bg', 'center-text', 'border'],
    example: 'Circle + "GYM"'
  },
  'frame': {
    type: 'framed',
    layout: 'border',
    elements: ['frame', 'inner-content'],
    example: 'Rectangle + "PLANT"'
  },
  'patch': {
    type: 'patch',
    layout: 'grunge',
    elements: ['textured-bg', 'worn-text'],
    example: 'Distressed + "VINTAGE"'
  },
  'stacked-text': {
    type: 'vertical',
    layout: 'stacked',
    elements: ['line1', 'line2', 'line3'],
    example: '"New" / "Mom" / "Gift"'
  }
};

// ============================================
// NICHE-DESIGN MAPPING (Best matches)
// ============================================

const NICHE_DESIGN_MAP = {
  // Niche -> best styles + templates
  'new mom gift': {
    styles: ['cute', 'minimalist', 'typography'],
    templates: ['badge', 'text-center', 'quote'],
    colors: ['pastel pink', 'soft lavender', 'cream'],
    elements: ['heart', 'baby', 'flower']
  },
  'nurse gift': {
    styles: ['bold', 'minimalist', 'typography'],
    templates: ['badge', 'text-center', 'circle-badge'],
    colors: ['blue', 'teal', 'white'],
    elements: ['stethoscope', 'heart', 'cross']
  },
  'teacher gift': {
    styles: ['minimalist', 'cute', 'typography'],
    templates: ['text-center', 'badge', 'quote'],
    colors: ['apple green', 'gold', 'brown'],
    elements: ['apple', 'book', 'pencil']
  },
  'dog mom gift': {
    styles: ['cute', 'bold', 'minimalist'],
    templates: ['badge', 'split', 'text-center'],
    colors: ['pastel', 'gold', 'navy'],
    elements: ['paw', 'dog face', 'heart']
  },
  'coffee addict': {
    styles: ['bold', 'vintage', 'typography'],
    templates: ['text-center', 'quote', 'badge'],
    colors: ['brown', 'cream', 'black'],
    elements: ['coffee cup', 'beans', 'steam']
  },
  'plant mom': {
    styles: ['nature', 'minimalist', 'cute'],
    templates: ['circle-badge', 'text-center', 'frame'],
    colors: ['green', 'earth tones', 'cream'],
    elements: ['leaf', 'plant', 'pot']
  },
  'new homeowner': {
    styles: ['minimalist', 'bold', 'vintage'],
    templates: ['badge', 'text-center', 'frame'],
    colors: ['navy', 'gold', 'cream'],
    elements: ['house', 'key', 'heart']
  },
  'new puppy': {
    styles: ['cute', 'bold', 'minimalist'],
    templates: ['badge', 'text-center', 'circle-badge'],
    colors: ['pastel', 'gold', 'brown'],
    elements: ['puppy', 'paw', 'heart']
  },
  'first time dad': {
    styles: ['bold', 'typography', 'minimalist'],
    templates: ['text-center', 'badge', 'stacked-text'],
    colors: ['blue', 'navy', 'gray'],
    elements: ['baby', 'crown', 'star']
  },
  'grandma gift': {
    styles: ['cute', 'vintage', 'minimalist'],
    templates: ['badge', 'quote', 'text-center'],
    colors: ['pastel pink', 'lavender', 'cream'],
    elements: ['flower', 'heart', 'butterfly']
  },
  'gym life': {
    styles: ['bold', 'minimalist', 'glitch'],
    templates: ['text-center', 'badge', 'frame'],
    colors: ['black', 'red', 'neon'],
    elements: ['dumbbell', 'fire', 'motivation']
  },
  'gamer': {
    styles: ['glitch', 'retro-gaming', 'bold'],
    templates: ['text-center', 'badge', 'split'],
    colors: ['neon green', 'neon pink', 'black'],
    elements: ['controller', 'pixel', '8bit']
  },
  'vintage': {
    styles: ['vintage', 'retro-gaming', 'illustrated'],
    templates: ['patch', 'text-center', 'badge'],
    colors: ['mustard', 'brown', 'teal'],
    elements: ['retro pattern', 'sunset', 'vintage text']
  },
  'aesthetic': {
    styles: ['aesthetic', 'minimalist', 'nature'],
    templates: ['circle-badge', 'text-center', 'frame'],
    colors: ['cream', 'sage', 'gold'],
    elements: ['minimal', 'simple', 'elegant']
  }
};

// ============================================
// MAIN CLASS
// ============================================

class PODDesignGenerator {
  constructor() {
    this.ensureDirectories();
  }

  ensureDirectories() {
    [CONFIG.dataDir, CONFIG.designsDir].forEach(dir => {
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
    });
  }

  // ============================================
  // SHOW TRENDING STYLES
  // ============================================

  showTrendingStyles() {
    console.log('\n🔥 TRENDING DESIGN STYLES 2026');
    console.log('═'.repeat(60));

    const styles = Object.entries(DESIGN_STYLES).sort((a, b) => {
      const pop = { 'very high': 5, 'high': 4, 'medium': 3, 'growing': 2 };
      return (pop[b[1].popularity] || 0) - (pop[a[1].popularity] || 0);
    });

    styles.forEach(([name, data]) => {
      const stars = data.popularity === 'very high' ? '⭐⭐⭐⭐⭐' :
                   data.popularity === 'high' ? '⭐⭐⭐⭐' :
                   data.popularity === 'growing' ? '⭐⭐' : '⭐⭐⭐';
      console.log(`\n${name.toUpperCase()}`);
      console.log(`   ${data.desc}`);
      console.log(`   Popularity: ${stars}`);
      console.log(`   Colors: ${data.colors.slice(0, 4).join(', ')}`);
      console.log(`   Complexity: ${data.complexity}`);
    });

    console.log('\n' + '═'.repeat(60));
  }

  // ============================================
  // SHOW DESIGN TEMPLATES
  // ============================================

  showTemplates() {
    console.log('\n📐 DESIGN TEMPLATES LIBRARY');
    console.log('═'.repeat(60));

    Object.entries(DESIGN_TEMPLATES).forEach(([name, template]) => {
      console.log(`\n${name}:`);
      console.log(`   Type: ${template.type}`);
      console.log(`   Layout: ${template.layout}`);
      console.log(`   Example: ${template.example}`);
    });

    console.log('\n' + '═'.repeat(60));
  }

  // ============================================
  // GET DESIGN RECOMMENDATIONS FOR NICHE
  // ============================================

  getRecommendations(niche) {
    // Find best match
    let match = null;
    const nicheLower = niche.toLowerCase();
    
    // Exact match
    if (NICHE_DESIGN_MAP[nicheLower]) {
      match = NICHE_DESIGN_MAP[nicheLower];
    } else {
      // Fuzzy match
      for (const key of Object.keys(NICHE_DESIGN_MAP)) {
        if (nicheLower.includes(key) || key.includes(nicheLower)) {
          match = NICHE_DESIGN_MAP[key];
          break;
        }
      }
    }

    // Default if no match
    if (!match) {
      match = {
        styles: ['minimalist', 'bold', 'typography'],
        templates: ['text-center', 'badge'],
        colors: ['black', 'white', 'gray'],
        elements: []
      };
    }

    return match;
  }

  // ============================================
  // GENERATE DESIGN FOR NICHE
  // ============================================

  async generateDesign(niche, options = {}) {
    const {
      style = null,
      template = null,
      output = 'svg'
    } = options;

    // Get recommendations
    const rec = this.getRecommendations(niche);
    const selectedStyle = style || rec.styles[0];
    const selectedTemplate = template || rec.templates[0];

    console.log(`\n🎨 Generating design for: "${niche}"`);
    console.log(`   Style: ${selectedStyle} | Template: ${selectedTemplate}`);
    console.log(`   Colors: ${rec.colors.join(', ')}`);

    // Generate SVG based on template
    const svg = this.generateSVG(niche, selectedStyle, selectedTemplate, rec.colors);

    // Save
    const filename = `${niche.toLowerCase().replace(/\s+/g, '-')}-${selectedStyle}-${Date.now()}.svg`;
    const filepath = path.join(CONFIG.designsDir, filename);
    
    fs.writeFileSync(filepath, svg);

    console.log(`   ✅ Saved: ${filename}`);

    // Save design metadata
    const metadata = {
      niche,
      style: selectedStyle,
      template: selectedTemplate,
      colors: rec.colors,
      elements: rec.elements,
      filepath,
      generatedAt: new Date().toISOString()
    };

    const metaFile = path.join(CONFIG.dataDir, `design-${Date.now()}.json`);
    fs.writeFileSync(metaFile, JSON.stringify(metadata, null, 2));

    return { svg, filename, metadata };
  }

  /**
   * Generate SVG based on template and style
   */
  generateSVG(niche, style, template, colors) {
    const c = this.getStyleColors(style, colors);
    const text = niche.toUpperCase();

    // Template variations
    const templates = {
      'text-center': this.templateTextCenter(text, c),
      'badge': this.templateBadge(text, c),
      'quote': this.templateQuote(text, c),
      'circle-badge': this.templateCircle(text, c),
      'frame': this.templateFrame(text, c),
      'split': this.templateSplit(text, c),
      'patch': this.templatePatch(text, c),
      'stacked-text': this.templateStacked(text, c)
    };

    return templates[template] || templates['text-center'];
  }

  getStyleColors(style, fallbackColors) {
    const styleColors = {
      'minimalist': { bg: '#ffffff', text: '#000000', accent: '#333333' },
      'vintage': { bg: '#f5e6d3', text: '#8b4513', accent: '#daa520' },
      'bold': { bg: '#000000', text: '#ffffff', accent: '#ff0000' },
      'cute': { bg: '#ffeaa7', text: '#fd79a8', accent: '#a29bfe' },
      'typography': { bg: '#ffffff', text: '#000000', accent: '#667eea' },
      'nature': { bg: '#d4edda', text: '#28a745', accent: '#155724' },
      'retro-gaming': { bg: '#000000', text: '#00ff00', accent: '#ff00ff' },
      'aesthetic': { bg: '#f8f9fa', text: '#495057', accent: '#ced4da' }
    };
    return styleColors[style] || { bg: '#ffffff', text: '#000000', accent: '#333333' };
  }

  templateTextCenter(text, c) {
    const encoded = encodeURIComponent(text);
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400">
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
  }

  templateBadge(text, c) {
    const encoded = encodeURIComponent(text);
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 450">
  <defs>
    <linearGradient id="g2" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:${c.accent}"/>
      <stop offset="100%" style="stop-color:#764ba2"/>
    </linearGradient>
  </defs>
  <rect width="400" height="450" fill="${c.bg}"/>
  <path d="M0 80 Q200 0 400 80 L400 450 L0 450 Z" fill="url(#g2)"/>
  <text x="200" y="160" text-anchor="middle" font-family="Georgia" font-size="32" fill="white" font-weight="bold">${encoded}</text>
  <text x="200" y="220" text-anchor="middle" font-family="Arial" font-size="16" fill="${c.bg}">EST. 2026</text>
  <circle cx="200" cy="300" r="40" fill="${c.bg}" stroke="white" stroke-width="3"/>
  <text x="200" y="308" text-anchor="middle" font-family="Arial Black" font-size="24" fill="${c.accent}">★</text>
</svg>`;
  }

  templateQuote(text, c) {
    const encoded = encodeURIComponent(text);
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 400">
  <rect width="500" height="400" fill="${c.bg}"/>
  <text x="30" y="60" font-family="Georgia" font-size="100" fill="${c.accent}">"</text>
  <text x="50" y="150" width="400" text-anchor="middle" font-family="Arial" font-size="24" fill="${c.text}" font-style="italic">${encoded}</text>
  <line x1="150" y1="200" x2="350" y2="200" stroke="${c.accent}" stroke-width="3"/>
  <text x="250" y="280" text-anchor="middle" font-family="Arial" font-size="14" fill="${c.accent}">PRINT ON DEMAND</text>
</svg>`;
  }

  templateCircle(text, c) {
    const encoded = encodeURIComponent(text);
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400">
  <rect width="400" height="400" fill="${c.bg}"/>
  <circle cx="200" cy="200" r="150" fill="none" stroke="${c.accent}" stroke-width="8"/>
  <circle cx="200" cy="200" r="130" fill="none" stroke="${c.accent}" stroke-width="2" stroke-dasharray="10,5"/>
  <text x="200" y="195" text-anchor="middle" font-family="Arial Black" font-size="36" fill="${c.text}">${encoded}</text>
  <text x="200" y="340" text-anchor="middle" font-family="Arial" font-size="12" fill="${c.accent}">POD QUALITY</text>
</svg>`;
  }

  templateFrame(text, c) {
    const encoded = encodeURIComponent(text);
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400">
  <rect width="400" height="400" fill="${c.bg}"/>
  <rect x="20" y="20" width="360" height="360" fill="none" stroke="${c.accent}" stroke-width="6"/>
  <rect x="30" y="30" width="340" height="340" fill="none" stroke="${c.accent}" stroke-width="2"/>
  <text x="200" y="190" text-anchor="middle" font-family="Arial Black" font-size="28" fill="${c.text}">${encoded}</text>
  <text x="200" y="350" text-anchor="middle" font-family="Arial" font-size="12" fill="${c.accent}">DESIGNED FOR POD</text>
</svg>`;
  }

  templateSplit(text, c) {
    const words = text.split(' ');
    const half = Math.ceil(words.length / 2);
    const left = words.slice(0, half).join(' ');
    const right = words.slice(half).join(' ');
    const encodedL = encodeURIComponent(left || text);
    const encodedR = encodeURIComponent(right || '');
    
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 300">
  <rect width="500" height="300" fill="${c.bg}"/>
  <line x1="250" y1="30" x2="250" y2="270" stroke="${c.accent}" stroke-width="3"/>
  <text x="125" y="140" text-anchor="middle" font-family="Arial Black" font-size="28" fill="${c.text}">${encodedL}</text>
  <text x="375" y="140" text-anchor="middle" font-family="Arial Black" font-size="28" fill="${c.text}">${encodedR}</text>
  <text x="250" y="250" text-anchor="middle" font-family="Arial" font-size="12" fill="${c.accent}">POD QUALITY</text>
</svg>`;
  }

  templatePatch(text, c) {
    const encoded = encodeURIComponent(text);
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400">
  <defs>
    <filter id="noise">
      <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="3"/>
    </filter>
  </defs>
  <rect width="400" height="400" fill="${c.bg}"/>
  <rect x="10" y="10" width="380" height="380" fill="${c.bg}" filter="url(#noise)" opacity="0.3"/>
  <text x="200" y="190" text-anchor="middle" font-family="Courier New" font-size="28" fill="${c.text}" font-weight="bold">${encoded}</text>
  <text x="200" y="350" text-anchor="middle" font-family="Courier New" font-size="14" fill="${c.accent}">VINTAGE PATCH</text>
</svg>`;
  }

  templateStacked(text, c) {
    const words = text.split(' ');
    const encoded = words.map(w => encodeURIComponent(w)).join('</text><text x="200" y="');
    
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400">
  <rect width="400" height="400" fill="${c.bg}"/>
  <defs>
    <linearGradient id="g3" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" style="stop-color:${c.accent}"/>
      <stop offset="100%" style="stop-color:${c.text}"/>
    </linearGradient>
  </defs>
  <text x="200" y="120" text-anchor="middle" font-family="Arial Black" font-size="32" fill="url(#g3)">${encodeURIComponent(words[0] || '')}</text>
  <text x="200" y="180" text-anchor="middle" font-family="Arial Black" font-size="32" fill="url(#g3)">${encodeURIComponent(words[1] || '')}</text>
  <text x="200" y="240" text-anchor="middle" font-family="Arial Black" font-size="32" fill="url(#g3)">${encodeURIComponent(words[2] || '')}</text>
  <text x="200" y="350" text-anchor="middle" font-family="Arial" font-size="10" fill="${c.accent}">PRINT ON DEMAND</text>
</svg>`;
  }

  // ============================================
  // BATCH GENERATE FOR NICHES
  // ============================================

  async generateBatch(niches) {
    console.log('\n🎨 BATCH DESIGN GENERATION');
    console.log('═'.repeat(50));

    const results = [];

    for (const niche of niches) {
      const rec = this.getRecommendations(niche);
      const result = await this.generateDesign(niche, {
        style: rec.styles[0],
        template: rec.templates[0]
      });
      results.push(result);
    }

    return results;
  }

  // ============================================
  // SHOW NICHE-STYLE MAPPING
  // ============================================

  showNicheMapping() {
    console.log('\n📊 NICHE -> DESIGN MAPPING');
    console.log('═'.repeat(60));

    Object.entries(NICHE_DESIGN_MAP).forEach(([niche, data]) => {
      console.log(`\n${niche}:`);
      console.log(`   Styles: ${data.styles.join(', ')}`);
      console.log(`   Templates: ${data.templates.join(', ')}`);
      console.log(`   Colors: ${data.colors.join(', ')}`);
    });

    console.log('\n' + '═'.repeat(60));
  }
}

// ============================================
// CLI
// ============================================

const args = process.argv.slice(2);
const cmd = args[0] || 'help';
const generator = new PODDesignGenerator();

switch (cmd) {
  case 'generate':
    const niche = args[1] || 'coffee addict';
    const style = args.find(a => a.startsWith('--style='))?.split('=')[1];
    generator.generateDesign(niche, { style }).then(() => process.exit(0));
    break;
    
  case 'trending':
    generator.showTrendingStyles();
    process.exit(0);
    
  case 'templates':
    generator.showTemplates();
    process.exit(0);
    
  case 'mapping':
    generator.showNicheMapping();
    process.exit(0);
    
  case 'batch':
    const niches = args.slice(1).length > 0 ? args.slice(1) : ['new mom gift', 'nurse gift', 'coffee addict'];
    generator.generateBatch(niches).then(() => process.exit(0));
    break;
    
  default:
    console.log(`
POD Design Generator
═══════════════════════════════════════════════

COMMANDS:
  pod-design.js trending        Show trending styles 2026
  pod-design.js templates       Show design templates
  pod-design.js mapping        Show niche-style mapping
  pod-design.js generate "niche" --style=bold
  pod-design.js batch "niche1" "niche2" ...

EXAMPLE:
  pod-design.js generate "new mom gift"
  pod-design.js generate "coffee addict" --style=vintage
  pod-design.js batch "new mom" "nurse" "plant mom"
`);
    process.exit(0);
}

module.exports = PODDesignGenerator;