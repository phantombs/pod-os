/**
 * POD Cron Jobs
 * ============
 * Automated tasks for POD business
 * 
 * Tasks:
 * - Trend Research (daily/weekly)
 * - Design Generation (batch)
 * - Sales Analysis (daily)
 * - Performance Review (weekly)
 * 
 * Usage:
 *   node cron.js list           List all jobs
 *   node cron.js run research  Run research now
 *   node cron.js run generate  Run generation now  
 *   node cron.js run analyze   Run analysis now
 *   node cron.js schedule      Show schedule
 */

const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

// ============================================
// CRON CONFIGURATION
// ============================================

const CRON_CONFIG = {
  dataDir: path.join(__dirname, 'data'),
  logDir: path.join(__dirname, 'data', 'cron-logs'),
  
  // Job definitions
  jobs: {
    research: {
      name: 'Trend Research',
      description: 'Scan and analyze trending niches',
      schedule: '0 6 * * *', // Daily 6 AM
      lastRun: null,
      nextRun: null,
      status: 'idle'
    },
    
    generate: {
      name: 'Design Generation',
      description: 'Generate batch of new designs for testing',
      schedule: '0 8 * * *', // Daily 8 AM
      lastRun: null,
      nextRun: null,
      status: 'idle',
      batchSize: 10
    },
    
    analyze: {
      name: 'Sales Analysis',
      description: 'Analyze selling designs and performance',
      schedule: '0 20 * * *', // Daily 8 PM
      lastRun: null,
      nextRun: null,
      status: 'idle'
    },
    
    review: {
      name: 'Weekly Review',
      description: 'Weekly performance review and recommendations',
      schedule: '0 9 * * 0', // Weekly Sunday 9 AM
      lastRun: null,
      nextRun: null,
      status: 'idle'
    }
  },

  // Niches to research
  researchNiches: [
    'new mom gift', 'teacher gift', 'nurse gift', 'coffee addict',
    'plant mom', 'dog mom', 'gym life', 'gamer', 'vintage',
    'first time dad', 'grandma gift', 'boss gift', 'best friend gift'
  ],

  // Top niches for generation
  topNiches: [
    'new mom gift', 'nurse gift', 'coffee addict', 'plant mom',
    'dog mom gift', 'teacher gift', 'fitness', 'gamer'
  ]
};

// Ensure directories exist
if (!fs.existsSync(CRON_CONFIG.logDir)) {
  fs.mkdirSync(CRON_CONFIG.logDir, { recursive: true });
}

// ============================================
// JOB EXECUTORS
// ============================================

class CronJobs {
  constructor() {
    this.loadState();
  }

  loadState() {
    try {
      const stateFile = path.join(CRON_CONFIG.dataDir, 'cron-state.json');
      if (fs.existsSync(stateFile)) {
        const state = JSON.parse(fs.readFileSync(stateFile, 'utf8'));
        if (state.jobs) {
          Object.keys(state.jobs).forEach(key => {
            if (CRON_CONFIG.jobs[key]) {
              CRON_CONFIG.jobs[key].lastRun = state.jobs[key].lastRun;
              CRON_CONFIG.jobs[key].status = state.jobs[key].status || 'idle';
            }
          });
        }
      }
    } catch (e) {}
  }

  saveState() {
    const state = { jobs: CRON_CONFIG.jobs, savedAt: new Date().toISOString() };
    fs.writeFileSync(
      path.join(CRON_CONFIG.dataDir, 'cron-state.json'),
      JSON.stringify(state, null, 2)
    );
  }

  // ============================================
  // TREND RESEARCH JOB
  // ============================================

  async runResearch() {
    console.log('\n' + '═'.repeat(50));
    console.log('🔍 RUNNING: Trend Research Job');
    console.log('═'.repeat(50));

    CRON_CONFIG.jobs.research.status = 'running';
    this.saveState();

    const startTime = Date.now();
    const results = [];

    try {
      // Import and run discovery
      const TrendResearch = require('./pod-enhanced.js');
      const trend = new TrendResearch();

      // Scan all niches
      const scanResult = await trend.discoverNiches({ minScore: 50 });
      
      results.push({
        job: 'research',
        status: 'success',
        nichesFound: scanResult.length,
        topNiche: scanResult[0]?.niche || 'N/A',
        topScore: scanResult[0]?.score || 0,
        duration: (Date.now() - startTime) / 1000
      });

      console.log(`\n✅ Research complete! Found ${scanResult.length} niches`);
      console.log(`   Top: ${scanResult[0]?.niche} (Score: ${scanResult[0]?.score})`);

    } catch (error) {
      console.log(`❌ Research failed: ${error.message}`);
      results.push({ job: 'research', status: 'error', error: error.message });
    }

    CRON_CONFIG.jobs.research.status = 'idle';
    CRON_CONFIG.jobs.research.lastRun = new Date().toISOString();
    this.saveState();
    this.logResults(results);

    return results;
  }

  // ============================================
  // DESIGN GENERATION JOB
  // ============================================

  async runGenerate() {
    console.log('\n' + '═'.repeat(50));
    console.log('🎨 RUNNING: Design Generation Job');
    console.log('═'.repeat(50));

    CRON_CONFIG.jobs.generate.status = 'running';
    this.saveState();

    const startTime = Date.now();
    const batchSize = CRON_CONFIG.jobs.generate.batchSize;
    const results = [];

    try {
      // Get top niches
      const niches = CRON_CONFIG.topNiches.slice(0, batchSize);
      
      console.log(`\n📦 Generating ${niches.length} designs...`);

      // Generate designs with delay to avoid rate limiting
      const PODOAI = require('./pod-ai.js');
      const ai = new PODOAI();

      for (let i = 0; i < niches.length; i++) {
        const niche = niches[i];
        const style = this.getRecommendedStyle(niche);
        
        console.log(`\n[${i+1}/${niches.length}] ${niche} (${style})`);
        
        try {
          const result = await ai.generate(niche, {
            provider: 'pollinations',
            style: style,
            model: 'flux'
          });

          results.push({
            job: 'generate',
            niche,
            style,
            status: 'success',
            file: result.filename
          });

          console.log(`   ✅ Generated: ${result.filename}`);

        } catch (error) {
          console.log(`   ❌ Failed: ${error.message}`);
          results.push({
            job: 'generate',
            niche,
            status: 'error',
            error: error.message
          });
        }

        // Wait between generations (rate limit)
        if (i < niches.length - 1) {
          console.log(`   ⏳ Waiting 15s...`);
          await new Promise(r => setTimeout(r, 15000));
        }
      }

      const successCount = results.filter(r => r.status === 'success').length;
      console.log(`\n✅ Generation complete! ${successCount}/${niches.length} designs`);

    } catch (error) {
      console.log(`❌ Generation failed: ${error.message}`);
      results.push({ job: 'generate', status: 'error', error: error.message });
    }

    CRON_CONFIG.jobs.generate.status = 'idle';
    CRON_CONFIG.jobs.generate.lastRun = new Date().toISOString();
    this.saveState();
    this.logResults(results);

    return results;
  }

  getRecommendedStyle(niche) {
    const map = {
      'mom': 'cute', 'gift': 'minimalist', 'nurse': 'minimalist',
      'coffee': 'bold', 'plant': 'cute', 'gym': 'bold',
      'gamer': 'glitch', 'vintage': 'vintage', 'dog': 'cute',
      'teacher': 'minimalist', 'dad': 'bold', 'grandma': 'cute'
    };
    const lower = niche.toLowerCase();
    for (const key in map) {
      if (lower.includes(key)) return map[key];
    }
    return 'minimalist';
  }

  // ============================================
  // SALES ANALYSIS JOB
  // ============================================

  async runAnalyze() {
    console.log('\n' + '═'.repeat(50));
    console.log('📊 RUNNING: Sales Analysis Job');
    console.log('═'.repeat(50));

    CRON_CONFIG.jobs.analyze.status = 'running';
    this.saveState();

    const results = [];

    try {
      // Import sales module directly
      const { SalesTracker } = require('./sales.js');
      
      const sales = new SalesTracker();
      
      const totals = sales.getTotals();
      const byPlatform = sales.getByPlatform();
      const recent = sales.getAll().slice(0, 10);

      // Analyze performance
      const analysis = {
        job: 'analyze',
        status: 'success',
        totalSales: totals.totalSales,
        revenue: totals.totalRevenue,
        profit: totals.totalProfit,
        avgOrderValue: totals.avgOrderValue,
        platforms: Object.keys(byPlatform).length,
        insights: []
      };

      // Generate insights
      if (sales.sales.length > 0) {
        // Best performing platform
        let bestPlatform = null;
        let bestRevenue = 0;
        Object.entries(byPlatform).forEach(([platform, data]) => {
          if (data.revenue > bestRevenue) {
            bestRevenue = data.revenue;
            bestPlatform = platform;
          }
        });
        analysis.insights.push(`Best platform: ${bestPlatform} ($${bestRevenue.toFixed(2)})`);

        // Average profit margin
        const avgMargin = (totals.totalProfit / totals.totalRevenue * 100).toFixed(1);
        analysis.insights.push(`Profit margin: ${avgMargin}%`);
        
        // Top performing design
        const byDesign = {};
        sales.sales.forEach(s => {
          if (!byDesign[s.designName]) byDesign[s.designName] = 0;
          byDesign[s.designName]++;
        });
        const topDesign = Object.entries(byDesign).sort((a, b) => b[1] - a[1])[0];
        if (topDesign) {
          analysis.insights.push(`Top design: ${topDesign[0]} (${topDesign[1]} sales)`);
        }
      } else {
        analysis.insights.push('No sales data yet - keep testing designs!');
      }

      results.push(analysis);

      console.log('\n📈 ANALYSIS RESULTS:');
      console.log(`   Total Sales: ${analysis.totalSales}`);
      console.log(`   Revenue: $${analysis.revenue}`);
      console.log(`   Profit: $${analysis.profit}`);
      console.log(`   Avg Order: $${analysis.avgOrderValue}`);
      console.log('\n💡 INSIGHTS:');
      analysis.insights.forEach(i => console.log(`   - ${i}`));

    } catch (error) {
      console.log(`❌ Analysis failed: ${error.message}`);
      results.push({ job: 'analyze', status: 'error', error: error.message });
    }

    CRON_CONFIG.jobs.analyze.status = 'idle';
    CRON_CONFIG.jobs.analyze.lastRun = new Date().toISOString();
    this.saveState();
    this.logResults(results);

    return results;
  }

  // ============================================
  // UTILITIES
  // ============================================

  logResults(results) {
    const logFile = path.join(CRON_CONFIG.logDir, `cron-${Date.now()}.json`);
    fs.writeFileSync(logFile, JSON.stringify({
      results,
      timestamp: new Date().toISOString()
    }, null, 2));
  }

  listJobs() {
    console.log('\n📋 POD CRON JOBS');
    console.log('═'.repeat(60));

    Object.entries(CRON_CONFIG.jobs).forEach(([key, job]) => {
      console.log(`\n${key.toUpperCase()}:`);
      console.log(`   Name: ${job.name}`);
      console.log(`   Description: ${job.description}`);
      console.log(`   Schedule: ${job.schedule}`);
      console.log(`   Last Run: ${job.lastRun || 'Never'}`);
      console.log(`   Status: ${job.status}`);
    });

    console.log('\n' + '═'.repeat(60));
  }

  showSchedule() {
    console.log('\n📅 CRON SCHEDULE');
    console.log('═'.repeat(50));
    console.log('   research:  Daily 6:00 AM  - Scan trending niches');
    console.log('   generate: Daily 8:00 AM  - Create new designs');
    console.log('   analyze:  Daily 8:00 PM  - Analyze sales data');
    console.log('   review:   Weekly Sun 9AM - Performance review');
    console.log('═'.repeat(50));
  }
}

// ============================================
// CLI
// ============================================

const args = process.argv.slice(2);
const cmd = args[0] || 'help';
const cron = new CronJobs();

switch (cmd) {
  case 'list':
    cron.listJobs();
    process.exit(0);

  case 'schedule':
    cron.showSchedule();
    process.exit(0);

  case 'run':
    const job = args[1];
    if (!job) {
      console.log('Usage: node cron.js run [research|generate|analyze]');
      process.exit(1);
    }

    if (job === 'research') {
      cron.runResearch().then(() => process.exit(0));
    } else if (job === 'generate') {
      cron.runGenerate().then(() => process.exit(0));
    } else if (job === 'analyze') {
      cron.runAnalyze().then(() => process.exit(0));
    } else {
      console.log(`Unknown job: ${job}`);
      process.exit(1);
    }
    break;

  default:
    console.log(`
POD Cron Jobs - Automated Tasks
═══════════════════════════════════════════════

COMMANDS:
  cron.js list         Show all jobs
  cron.js schedule     Show schedule
  cron.js run research   Run research now
  cron.js run generate   Run generation now
  cron.js run analyze    Run analysis now

SCHEDULE:
  research  - Daily 6:00 AM  (Scan trending niches)
  generate - Daily 8:00 AM  (Create new designs)
  analyze  - Daily 8:00 PM  (Analyze sales data)
  review   - Weekly Sun 9AM (Performance review)

To setup real cron:
  crontab -e
  0 6 * * * cd /path/to/pod && node cron.js run research
  0 8 * * * cd /path/to/pod && node cron.js run generate
  0 20 * * * cd /path/to/pod && node cron.js run analyze
`);
    process.exit(0);
}

module.exports = CronJobs;