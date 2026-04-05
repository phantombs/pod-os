/**
 * SCRIPT GENERATOR - OpenRouter (FREE LLM)
 * Tự động tạo script từ topic
 */

const axios = require('axios');
const fs = require('fs');
const path = require('path');

const CONFIG = {
  // OpenRouter - Free tier
  apiKey: process.env.OPENROUTER_API_KEY || '',
  baseUrl: 'https://openrouter.ai/api/v1',
  
  // Default settings
  defaultModel: 'deepseek/deepseek-chat', // FREE
  maxTokens: 2000,
  temperature: 0.7,
  
  outputDir: './data/prompts',
};

/**
 * Generate script từ topic
 */
async function generateScript(topic, options = {}) {
  const {
    model = CONFIG.defaultModel,
    maxTokens = CONFIG.maxTokens,
    temperature = CONFIG.temperature,
    duration = '5-10 minutes',
    style = 'educational'
  } = options;
  
  if (!CONFIG.apiKey) {
    return { success: false, error: 'OpenRouter API key not set' };
  }
  
  console.log(`📝 Generating script for: "${topic}"`);
  
  const systemPrompt = `You are a professional video script writer. Create engaging, concise video scripts optimized for YouTube Shorts or educational videos.

Guidelines:
- Keep sentences short and conversational
- Include scene descriptions marked with ## Scene X
- Write for voiceover (speakable text)
- Match the requested duration: ${duration}
- Style: ${style}

Output format:
# [Topic Title]
# Duration: [duration]
# Style: [style]
# Voice: [appropriate voice]

## Scene 1: [Scene Title]
[Voiceover text for this scene...]

## Scene 2: [Scene Title]
[Voiceover text for this scene...]

...`;

  const userPrompt = `Create a video script about: ${topic}`;

  try {
    const response = await axios.post(`${CONFIG.baseUrl}/chat/completions`, {
      model,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt }
      ],
      max_tokens: maxTokens,
      temperature
    }, {
      headers: {
        'Authorization': `Bearer ${CONFIG.apiKey}`,
        'Content-Type': 'application/json'
      }
    });

    const scriptText = response.data.choices[0].message.content;
    
    // Save to file
    const filename = `topic_${Date.now()}.md`;
    const outputPath = path.join(CONFIG.outputDir, filename);
    fs.writeFileSync(outputPath, scriptText);
    
    console.log(`✅ Script saved: ${outputPath}`);
    
    return {
      success: true,
      script: scriptText,
      outputPath,
      model: response.data.model
    };
  } catch (e) {
    console.log(`❌ Script generation failed: ${e.message}`);
    return { success: false, error: e.message };
  }
}

/**
 * Generate script với custom prompt
 */
async function generateScriptCustom(topic, customPrompt, options = {}) {
  const { model = CONFIG.defaultModel, ...rest } = options;
  
  console.log(`📝 Generating custom script for: "${topic}"`);
  
  if (!CONFIG.apiKey) {
    return { success: false, error: 'OpenRouter API key not set' };
  }

  try {
    const response = await axios.post(`${CONFIG.baseUrl}/chat/completions`, {
      model,
      messages: [
        { role: 'system', content: customPrompt },
        { role: 'user', content: topic }
      ],
      max_tokens: rest.maxTokens || CONFIG.maxTokens,
      temperature: rest.temperature || CONFIG.temperature
    }, {
      headers: {
        'Authorization': `Bearer ${CONFIG.apiKey}`,
        'Content-Type': 'application/json'
      }
    });

    const scriptText = response.data.choices[0].message.content;
    const filename = `custom_${Date.now()}.md`;
    const outputPath = path.join(CONFIG.outputDir, filename);
    fs.writeFileSync(outputPath, scriptText);
    
    return {
      success: true,
      script: scriptText,
      outputPath
    };
  } catch (e) {
    return { success: false, error: e.message };
  }
}

/**
 * List available free models on OpenRouter
 */
async function listModels() {
  if (!CONFIG.apiKey) {
    console.log('⚠️ No API key configured');
    return;
  }
  
  try {
    const response = await axios.get(`${CONFIG.baseUrl}/models`, {
      headers: { 'Authorization': `Bearer ${CONFIG.apiKey}` }
    });
    
    const freeModels = response.data.data.filter(m => 
      m.id.includes('free') || m.id.includes('deepseek') || m.id.includes('qwen')
    );
    
    console.log('🎯 Available FREE models:');
    freeModels.forEach(m => {
      console.log(`  - ${m.id}`);
    });
  } catch (e) {
    console.log(`❌ Error: ${e.message}`);
  }
}

// Export
module.exports = {
  generateScript,
  generateScriptCustom,
  listModels,
  CONFIG
};

// CLI
if (require.main === module) {
  const command = process.argv[2];
  const args = process.argv.slice(3);
  
  if (command === 'generate' || command === 'gen') {
    const topic = args.join(' ');
    generateScript(topic).then(r => {
      console.log(r.success ? '\n✅ SUCCESS' : `\n❌ FAILED: ${r.error}`);
      if (r.script) console.log('\n--- Script ---\n', r.script);
    });
  } else if (command === 'models') {
    listModels();
  } else {
    console.log('Usage:');
    console.log('  node script-generator.js generate "your topic"');
    console.log('  node script-generator.js models');
  }
}
