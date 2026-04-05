#!/bin/bash
# POD Auto-Cron Setup
# ===================
# Setup automatic cron jobs with Telegram notifications

echo "═══════════════════════════════════════════════════════"
echo "🚀 POD AUTO-CRON SETUP"
echo "═══════════════════════════════════════════════════════"
echo ""

# Check for Telegram config
if [ -z "$TELEGRAM_BOT_TOKEN" ] || [ -z "$TELEGRAM_CHAT_ID" ]; then
    echo "⚠️  Telegram not configured!"
    echo "    Set these environment variables:"
    echo "    export TELEGRAM_BOT_TOKEN='your-bot-token'"
    echo "    export TELEGRAM_CHAT_ID='your-chat-id'"
    echo ""
fi

# Create cron wrapper that notifies
WRAPPER_SCRIPT='#!/bin/bash
cd /root/.openclaw/workspace/pod-automation

# Load env
source .env 2>/dev/null

# Run job and capture result
case "$1" in
  generate)
    RESULT=$(node generate-batch.js 2>&1)
    # Send notification
    node notify.js telegram "🎨 Design Generation Complete!
    
$RESULT"
    ;;
  research)
    RESULT=$(node cron.js run research 2>&1)
    node notify.js telegram "🔍 Research Complete!

$RESULT"
    ;;
  analyze)
    RESULT=$(node cron.js run analyze 2>&1)
    node notify.js telegram "📊 Analysis Complete!

$RESULT"
    ;;
esac
'

# Create the wrapper
echo "$WRAPPER_SCRIPT" > /root/.openclaw/workspace/pod-automation/pod-cron.sh
chmod +x /root/.openclaw/workspace/pod-automation/pod-cron.sh

# Add to crontab
CRON_LINES="
# POD Automation Cron Jobs
0 8 * * * /root/.openclaw/workspace/pod-automation/pod-cron.sh generate >> /root/.openclaw/workspace/pod-automation/data/cron.log 2>&1
0 6 * * * /root/.openclaw/workspace/pod-automation/pod-cron.sh research >> /root/.openclaw/workspace/pod-automation/data/cron.log 2>&1
0 20 * * * /root/.openclaw/workspace/pod-automation/pod-cron.sh analyze >> /root/.openclaw/workspace/pod-automation/data/cron.log 2>&1
"

# Check current crontab
EXISTING=$(crontab -l 2>/dev/null | grep -v "pod-cron.sh" || true)

# Add new crons
(crontab -l 2>/dev/null | grep -v "pod-cron.sh"; echo "$CRON_LINES") | crontab -

echo "✅ Cron jobs installed:"
echo ""
echo "   • generate: Daily 8:00 AM  (Create designs + notify)"
echo "   • research: Daily 6:00 AM  (Scan niches)"
echo "   • analyze:  Daily 8:00 PM  (Sales analysis)"
echo ""
echo "📝 To view crontab: crontab -l"
echo "📝 To remove: crontab -r"
echo ""
echo "═══════════════════════════════════════════════════════"

# Start cron service if not running
service cron start 2>/dev/null || echo "Note: Could not start cron service"