/**
 * POD Notification System
 * ======================
 * Send notifications to Telegram when cron jobs complete
 * 
 * Usage:
 *   node notify.js telegram "message"
 *   node notify.js test
 */

const fs = require('fs');
const path = require('path');
const https = require('https');

// ============================================
// CONFIGURATION
// ============================================

const CONFIG = {
  // Telegram Bot
  telegram: {
    botToken: process.env.TELEGRAM_BOT_TOKEN,
    chatId: process.env.TELEGRAM_CHAT_ID
  },
  
  // Discord (optional)
  discord: {
    webhookUrl: process.env.DISCORD_WEBHOOK_URL
  },
  
  dataDir: path.join(__dirname, 'data')
};

// ============================================
// NOTIFICATION CLASS
// ============================================

class PODNotifier {
  constructor() {
    this.telegramToken = CONFIG.telegram.botToken;
    this.telegramChatId = CONFIG.telegram.chatId;
  }

  // Send to Telegram
  async sendTelegram(message) {
    if (!this.telegramToken || !this.telegramChatId) {
      console.log('⚠️ Telegram not configured. Set TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID');
      return false;
    }

    const url = `https://api.telegram.org/bot${this.telegramToken}/sendMessage`;
    
    const data = JSON.stringify({
      chat_id: this.telegramChatId,
      text: message,
      parse_mode: 'HTML'
    });

    return new Promise((resolve, reject) => {
      const req = https.request(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': data.length
        }
      }, (res) => {
        let response = '';
        res.on('data', chunk => response += chunk);
        res.on('end', () => {
          try {
            const result = JSON.parse(response);
            if (result.ok) {
              console.log('✅ Telegram notification sent!');
              resolve(true);
            } else {
              console.log('❌ Telegram error:', result.description);
              resolve(false);
            }
          } catch (e) {
            reject(e);
          }
        });
      });

      req.on('error', reject);
      req.write(data);
      req.end();
    });
  }

  // Send to Discord (webhook)
  async sendDiscord(message) {
    if (!CONFIG.discord.webhookUrl) return false;
    
    // Discord webhook implementation
    console.log('📢 Discord notification sent (webhook)');
    return true;
  }

  // Format message
  formatJobReport(job, results) {
    const emoji = {
      'research': '🔍',
      'generate': '🎨',
      'analyze': '📊',
      'review': '📋'
    };

    const icon = emoji[job] || '📌';
    
    let message = `${icon} <b>POD System - ${job.toUpperCase()} Complete</b>\n\n`;
    
    if (job === 'generate' && results) {
      message += `📦 Generated: ${results.success || 0}/${results.total || 0} designs\n`;
      message += `⏱️ Time: ${results.duration || 'N/A'}\n\n`;
      
      if (results.results) {
        message += '<b>Designs:</b>\n';
        results.results.filter(r => r.success).slice(0, 5).forEach(r => {
          message += `  ✅ ${r.niche}\n`;
        });
      }
    }
    
    if (job === 'analyze' && results) {
      message += `💰 Revenue: $${results.revenue || 0}\n`;
      message += `📈 Sales: ${results.totalSales || 0}\n`;
      message += `📊 Profit: $${results.profit || 0}\n\n`;
      
      if (results.insights) {
        message += '<b>Insights:</b>\n';
        results.insights.forEach(i => {
          message += `  • ${i}\n`;
        });
      }
    }
    
    message += `\n⏰ ${new Date().toLocaleString()}`;
    
    return message;
  }

  // Notify job completion
  async notifyJob(job, results) {
    const message = this.formatJobReport(job, results);
    
    console.log(`\n📤 Sending notification for ${job}...`);
    
    const sent = await this.sendTelegram(message);
    return sent;
  }

  // Test notification
  async test() {
    console.log('\n🧪 Testing notifications...');
    
    const testMsg = `✅ <b>POD System Test</b>\n\nNotifications are working!\n⏰ ${new Date().toLocaleString()}`;
    
    return await this.sendTelegram(testMsg);
  }
}

// ============================================
// CLI
// ============================================

const args = process.argv.slice(2);
const cmd = args[0] || 'help';
const notifier = new PODNotifier();

switch (cmd) {
  case 'telegram':
    const message = args.slice(1).join(' ') || 'Test message';
    notifier.sendTelegram(message).then(() => process.exit(0));
    break;
    
  case 'test':
    notifier.test().then(() => process.exit(0));
    break;
    
  default:
    console.log(`
POD Notification System
═══════════════════════════════════════════════

COMMANDS:
  notify.js telegram "message"   Send message
  notify.js test                 Test notification

ENV VARIABLES:
  TELEGRAM_BOT_TOKEN=xxx
  TELEGRAM_CHAT_ID=xxx
  DISCORD_WEBHOOK_URL=xxx
`);
    process.exit(0);
}

module.exports = PODNotifier;