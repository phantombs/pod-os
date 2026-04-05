/**
 * POD Design Queue System
 * =========================
 * Rate-limited design generation with queue
 * 
 * Features:
 * - Queue system with retries
 * - Rate limiting (Pollinations: ~1 req/10s)
 * - Auto backoff on failures
 * - Progress tracking
 */

const fs = require('fs');
const path = require('path');

// ============================================
// QUEUE CONFIG
// ============================================

const CONFIG = {
  // Pollinations: ~1 request per 10 seconds to avoid 429
  delayBetweenRequests: 12000, // 12 seconds
  maxRetries: 3,
  retryDelay: 5000,
  maxQueueSize: 100,
  logFile: path.join(__dirname, 'data', 'queue-log.json')
};

// ============================================
// QUEUE CLASS
// ============================================

class DesignQueue {
  constructor(aiGenerator) {
    this.ai = aiGenerator;
    this.queue = [];
    this.processing = false;
    this.stats = {
      processed: 0,
      successful: 0,
      failed: 0,
      totalTime: 0
    };
  }

  // Add to queue
  add(niche, options = {}) {
    const item = {
      id: Date.now() + Math.random(),
      niche,
      style: options.style || this.getRecommendedStyle(niche),
      model: options.model || 'flux',
      priority: options.priority || 'normal',
      retries: 0,
      status: 'queued',
      createdAt: new Date().toISOString(),
      startedAt: null,
      completedAt: null,
      error: null,
      result: null
    };

    this.queue.push(item);
    this.saveQueue();
    
    console.log(`📥 Added to queue: ${niche} (Position: ${this.queue.length})`);
    
    // Auto-start if not processing
    if (!this.processing) {
      this.process();
    }

    return item.id;
  }

  // Get recommended style for niche
  getRecommendedStyle(niche) {
    const map = {
      'mom': 'cute', 'gift': 'minimalist', 'nurse': 'minimalist',
      'coffee': 'bold', 'plant': 'cute', 'gym': 'bold',
      'gamer': 'glitch', 'vintage': 'vintage', 'pet': 'cute',
      'teacher': 'minimalist', 'dad': 'bold', 'grandma': 'cute'
    };
    const lower = niche.toLowerCase();
    for (const key in map) {
      if (lower.includes(key)) return map[key];
    }
    return 'minimalist';
  }

  // Process queue
  async process() {
    if (this.processing || this.queue.length === 0) {
      return;
    }

    this.processing = true;
    console.log(`\n⚙️ Processing queue (${this.queue.length} items)...`);

    while (this.queue.length > 0) {
      const item = this.queue[0]; // Get first item
      item.status = 'processing';
      item.startedAt = new Date().toISOString();
      this.saveQueue();

      const startTime = Date.now();
      console.log(`\n🎨 [${this.queue.length}] Generating: ${item.niche} (Style: ${item.style}, Model: ${item.model})`);

      try {
        // Generate design with retries
        let result = null;
        let lastError = null;

        for (let attempt = 1; attempt <= CONFIG.maxRetries; attempt++) {
          try {
            result = await this.ai.generate(item.niche, {
              provider: 'pollinations',
              style: item.style,
              model: item.model
            });
            break; // Success
          } catch (e) {
            lastError = e.message;
            console.log(`  ⚠️ Attempt ${attempt}/${CONFIG.maxRetries} failed: ${e.message}`);
            if (attempt < CONFIG.maxRetries) {
              console.log(`  🔄 Waiting ${CONFIG.retryDelay/1000}s before retry...`);
              await this.sleep(CONFIG.retryDelay);
            }
          }
        }

        if (result) {
          // Success
          item.status = 'completed';
          item.completedAt = new Date().toISOString();
          item.result = result;
          this.stats.successful++;
          
          console.log(`  ✅ Success! File: ${result.filename}`);
        } else {
          // Failed after all retries
          item.status = 'failed';
          item.error = lastError;
          this.stats.failed++;
          
          console.log(`  ❌ Failed: ${lastError}`);
        }

      } catch (error) {
        item.status = 'failed';
        item.error = error.message;
        this.stats.failed++;
        console.log(`  ❌ Error: ${error.message}`);
      }

      // Remove from queue
      this.queue.shift();
      this.stats.processed++;
      this.stats.totalTime += Date.now() - startTime;
      
      // Save progress
      this.saveQueue();

      // Wait before next request (rate limiting)
      if (this.queue.length > 0) {
        console.log(`  ⏳ Waiting ${CONFIG.delayBetweenRequests/1000}s before next...`);
        await this.sleep(CONFIG.delayBetweenRequests);
      }
    }

    this.processing = false;
    this.printStats();
  }

  // Batch add
  batchAdd(niches, options = {}) {
    console.log(`\n📦 Adding ${niches.length} items to queue...`);
    
    niches.forEach((niche, i) => {
      setTimeout(() => {
        this.add(niche, options);
      }, i * 100); // Stagger adding
    });

    return { queued: niches.length };
  }

  // Get status
  getStatus() {
    return {
      queueLength: this.queue.length,
      processing: this.processing,
      stats: this.stats,
      items: this.queue.map(i => ({
        id: i.id,
        niche: i.niche,
        style: i.style,
        status: i.status,
        createdAt: i.createdAt
      }))
    };
  }

  // Save queue to file
  saveQueue() {
    const data = {
      queue: this.queue,
      stats: this.stats,
      savedAt: new Date().toISOString()
    };
    fs.writeFileSync(CONFIG.logFile, JSON.stringify(data, null, 2));
  }

  // Load queue from file
  loadQueue() {
    try {
      if (fs.existsSync(CONFIG.logFile)) {
        const data = JSON.parse(fs.readFileSync(CONFIG.logFile, 'utf8'));
        this.queue = data.queue || [];
        this.stats = data.stats || this.stats;
        console.log(`📂 Loaded ${this.queue.length} items from queue`);
      }
    } catch (e) {
      console.log('⚠️ Could not load queue:', e.message);
    }
  }

  // Clear queue
  clear() {
    this.queue = [];
    this.saveQueue();
    console.log('🗑️ Queue cleared');
  }

  // Print stats
  printStats() {
    const avgTime = this.stats.processed > 0 
      ? (this.stats.totalTime / this.stats.processed / 1000).toFixed(1) 
      : 0;

    console.log('\n📊 QUEUE STATISTICS');
    console.log('═'.repeat(40));
    console.log(`   Processed: ${this.stats.processed}`);
    console.log(`   Successful: ${this.stats.successful}`);
    console.log(`   Failed: ${this.stats.failed}`);
    console.log(`   Avg Time: ${avgTime}s per design`);
    console.log('═'.repeat(40));
  }

  sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

// ============================================
// EXPORTS
// ============================================

module.exports = { DesignQueue, CONFIG };