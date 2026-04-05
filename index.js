/**
 * POD Automation - Main Entry Point
 * 
 * Usage:
 *   node index.js scan          - Basic scan (old version)
 *   node index.js scan-advanced - Advanced scan with competition & Reddit
 *   node index.js generate     - Generate designs from keywords
 *   node index.js full         - Full workflow (scan + generate)
 *   node index.js test         - Test configuration
 *   node index.js status       - Check API provider status
 *   node index.js niches       - List all available niches
 */

const TrendResearch = require('./src/trendResearch');
const TrendResearchAdvanced = require('./src/trendResearchAdvanced');
const AIDesign = require('./src/aiDesign');
const fs = require('fs');
const path = require('path');

class PODAutomation {
  constructor() {
    this.trendBasic = new TrendResearch();
    this.trendAdvanced = new TrendResearchAdvanced();
    this.aiDesign = new AIDesign();
    this.dataDir = path.join(__dirname, 'data');
    
    if (!fs.existsSync(this.dataDir)) {
      fs.mkdirSync(this.dataDir, { recursive: true });
    }
  }

  /**
   * Show provider status
   */
  async checkStatus() {
    console.log('\n📊 PROVIDER STATUS\n');
    console.log('═'.repeat(50));
    
    const status = this.aiDesign.getProviderStatus();
    console.log(`Current Provider: ${status.provider}`);
    console.log(`Configured: ${status.configured ? '✅ Yes' : '❌ No'}`);
    
    if (status.keys.openai) console.log('OpenAI: ✅');
    if (status.keys.replicate) console.log('Replicate: ✅');
    if (status.keys.fal) console.log('fal.ai: ✅');
    
    console.log('\nTo enable AI generation, set environment variables:');
    console.log('  export OPENAI_API_KEY=your-key      # For DALL-E');
    console.log('  export REPLICATE_API_KEY=your-key   # For Flux');
    console.log('  export FAL_API_KEY=your-key         # For fal.ai');
    console.log('\nThen set: export AI_PROVIDER=openai|replicate|fal');
    console.log('═'.repeat(50));
    
    return status;
  }

  /**
   * Show available niches
   */
  showNiches() {
    const niches = Object.keys(this.trendAdvanced.nicheDatabase);
    console.log('\n📋 AVAILABLE NICHES\n');
    console.log('═'.repeat(50));
    
    niches.forEach((n, i) => {
      const data = this.trendAdvanced.nicheDatabase[n];
      const comp = this.trendAdvanced.analyzeCompetition(n);
      console.log(`${(i+1).toString().padStart(2, ' ')}. ${n.padEnd(12)} ${comp.color} ${comp.opportunity.padEnd(6)} | $${data.avgPrice}`);
    });
    
    console.log('\n' + '═'.repeat(50));
    console.log(`Total: ${niches.length} niches`);
    console.log('Usage: node index.js scan-advanced [niche1,niche2,...]\n');
  }

  /**
   * Basic scan
   */
  async scanBasic() {
    console.log('\n📈 Basic Trend Scan\n');
    console.log('═'.repeat(50));
    
    const categories = ['pet', 'fitness', 'coffee', 'gaming', 'travel'];
    const results = await this.trendBasic.scanNiches(categories);
    this.trendBasic.generateReport(results);
    
    const file = path.join(this.dataDir, `scan-basic-${Date.now()}.json`);
    fs.writeFileSync(file, JSON.stringify(results, null, 2));
    console.log(`\n✅ Saved to: ${file}`);
    
    return results;
  }

  /**
   * Advanced scan
   */
  async scanAdvanced(args = []) {
    console.log('\n📈 Advanced Trend Research\n');
    console.log('═'.repeat(50));
    
    let categories = null;
    if (args.length > 0) {
      categories = args[0].split(',').map(s => s.trim().toLowerCase());
    }
    
    const report = await this.trendAdvanced.scanNichesAdvanced(categories);
    this.trendAdvanced.printReport(report);
    
    const file = path.join(this.dataDir, `scan-advanced-${Date.now()}.json`);
    fs.writeFileSync(file, JSON.stringify(report, null, 2));
    console.log(`\n✅ Full report saved to: ${file}`);
    
    // Save summary for design generation
    const topNiches = report.rankings.slice(0, 3).map(r => r.niche);
    fs.writeFileSync(
      path.join(this.dataDir, 'top-niches.json'), 
      JSON.stringify(topNiches, null, 2)
    );
    
    return report;
  }

  /**
   * Full workflow
   */
  async fullWorkflow(options = {}) {
    console.log('\n🚀 POD Automation - Full Workflow\n');
    console.log('═'.repeat(50));

    // Step 1: Advanced scan
    console.log('\n📈 Step 1: Advanced Trend Research...\n');
    const categories = options.categories || null;
    const scanReport = await this.trendAdvanced.scanNichesAdvanced(categories);
    
    const scanFile = path.join(this.dataDir, `scan-full-${Date.now()}.json`);
    fs.writeFileSync(scanFile, JSON.stringify(scanReport, null, 2));
    
    this.trendAdvanced.printReport(scanReport);

    // Step 2: Generate designs for top 3 niches
    console.log('\n🎨 Step 2: Generating designs for top niches...\n');
    
    const providerStatus = this.aiDesign.getProviderStatus();
    const useAI = providerStatus.configured && providerStatus.provider !== 'svg-fallback';
    console.log(`Using: ${useAI ? providerStatus.provider : 'SVG Fallback (free)'}\n`);
    
    const topKeywords = scanReport.rankings.slice(0, 3).map(r => r.niche);
    const styles = ['modern', 'cute', 'bold'];
    
    const designResults = await this.aiDesign.batchGenerate(topKeywords, { styles });

    const designFile = path.join(this.dataDir, `designs-full-${Date.now()}.json`);
    fs.writeFileSync(designFile, JSON.stringify(designResults, null, 2));

    // Summary
    console.log('\n' + '═'.repeat(50));
    console.log('\n📊 WORKFLOW SUMMARY');
    console.log(`   Niches analyzed: ${scanReport.summary.totalNiches}`);
    console.log(`   Top niche: ${scanReport.summary.topNiche}`);
    console.log(`   Designs generated: ${designResults.length}`);
    console.log('\n✅ Workflow complete!\n');

    return { scanReport, designResults };
  }

  async generateDesigns(keywords, types = ['modern', 'cute']) {
    console.log(`\n🎨 Generating designs for: ${keywords.join(', ')}\n`);
    
    const results = await this.aiDesign.batchGenerate(keywords, { styles: types });
    
    const file = path.join(this.dataDir, `designs-${Date.now()}.json`);
    fs.writeFileSync(file, JSON.stringify(results, null, 2));
    console.log(`\n✅ Generated ${results.length} designs`);
    console.log(`   Saved to: ${file}`);
    
    return results;
  }

  async test() {
    console.log('\n🧪 Testing POD Automation...\n');
    
    console.log('Testing Basic Trend Research...');
    await this.trendBasic.getTrendingByCategory('coffee');
    console.log('  ✓ Basic module loaded');
    
    console.log('Testing Advanced Trend Research...');
    const report = await this.trendAdvanced.scanNichesAdvanced(['pet']);
    console.log('  ✓ Advanced module loaded');
    console.log(`  ✓ Scored: ${report.rankings[0]?.score}`);
    
    console.log('Testing AI Design...');
    const designResult = await this.aiDesign.generateSVG('Test', 'text');
    console.log('  ✓ AI Design module loaded');
    
    await this.checkStatus();
    
    console.log('\n✅ All tests passed!\n');
  }
}

// CLI Interface
const args = process.argv.slice(2);
const command = args[0] || 'help';
const pod = new PODAutomation();

switch (command) {
  case 'scan':
    pod.scanBasic().then(() => process.exit(0));
    break;
    
  case 'scan-advanced':
    pod.scanAdvanced(args.slice(1)).then(() => process.exit(0));
    break;
    
  case 'niches':
    pod.showNiches();
    process.exit(0);
    
  case 'generate':
    const keywords = args.slice(1).length > 0 ? args.slice(1) : ['Coffee', 'Gym', 'Pet'];
    pod.generateDesigns(keywords).then(() => process.exit(0));
    break;
    
  case 'full':
    pod.fullWorkflow().then(() => process.exit(0));
    break;
    
  case 'test':
    pod.test().then(() => process.exit(0));
    break;
    
  case 'status':
    pod.checkStatus().then(() => process.exit(0));
    break;
    
  default:
    console.log(`
POD Automation - Print on Demand Workflow Tool
═══════════════════════════════════════════════

COMMANDS:
  node index.js scan-advanced      Scan all niches with advanced analysis
  node index.js scan-advanced pet,fitness  Scan specific niches
  node index.js niches             List all available niches
  node index.js scan               Basic scan (simple)
  node index.js generate           Generate designs
  node index.js full               Full workflow (scan + generate)
  node index.js test               Test configuration
  node index.js status             Check API provider status

ENVIRONMENT VARIABLES:
  OPENAI_API_KEY, REPLICATE_API_KEY, FAL_API_KEY, AI_PROVIDER

EXAMPLE:
  node index.js scan-advanced pet,coffee,gaming
`);
    process.exit(0);
}

module.exports = PODAutomation;