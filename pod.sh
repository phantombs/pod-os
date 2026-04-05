#!/bin/bash
# POD Automation System - Complete CLI
# ======================================
# All-in-one command interface

# Colors
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
NC='\033[0m'

echo -e "${BLUE}═══════════════════════════════════════════════════════${NC}"
echo -e "${GREEN}🚀 POD AUTOMATION SYSTEM v2.0${NC}"
echo -e "${BLUE}═══════════════════════════════════════════════════════${NC}"
echo ""

# Parse command
CMD=${1:-help}

case $CMD in
    # Database & Data
    "init"|"setup")
        echo -e "${YELLOW}📦 Initializing SQLite database...${NC}"
        node -e "require('./database.js')"
        echo -e "${GREEN}✅ Database initialized!${NC}"
        ;;
    
    "stats"|"status")
        echo -e "${YELLOW}📊 Loading stats...${NC}"
        node -e "
            const db = require('./database.js');
            const s = db.getStats();
            console.log('');
            console.log('   Niches: ' + s.niches);
            console.log('   Designs: ' + s.designs);
            console.log('   Sales: ' + s.sales);
            console.log('   Revenue: \$' + s.revenue);
        "
        ;;

    # Niche Discovery
    "discover")
        echo -e "${YELLOW}🎯 Running niche discovery...${NC}"
        node pod-enhanced.js discover
        ;;

    "niches")
        echo -e "${YELLOW}📋 Listing niches...${NC}"
        node pod-enhanced.js niches
        ;;

    # Design Generation
    "generate"|"gen")
        NICHE=${2:-"coffee addict"}
        echo -e "${YELLOW}🎨 Generating design for: $NICHE${NC}"
        node pod-full.js generate "$NICHE"
        ;;

    "batch")
        shift
        echo -e "${YELLOW}🎨 Generating batch...${NC}"
        node pod-full.js batch "$@"
        ;;

    # Queue System
    "queue:add")
        NICHE=${2:-"coffee"}
        echo -e "${YELLOW}📥 Adding to queue: $NICHE${NC}"
        echo "   (Use 'pod queue:process' to process)"
        ;;

    "queue:process")
        echo -e "${YELLOW}⚙️ Processing queue...${NC}"
        echo "   (Run via node pod-queue.js)"
        ;;

    # Sales & Revenue
    "sales")
        node integrations.js sales
        ;;

    "revenue"|"report")
        node integrations.js report
        ;;

    "demo:sales")
        node integrations.js demo
        ;;

    # Dashboard
    "dashboard"|"web")
        echo -e "${GREEN}🌐 Starting dashboard...${NC}"
        node dashboard-web.js
        ;;

    "sheets")
        node sheets.js dashboard
        ;;

    # Help
    *)
        echo -e "${CYAN}Available Commands:${NC}"
        echo ""
        echo -e "  ${GREEN}Setup & Data:${NC}"
        echo "    pod.sh init            Initialize SQLite database"
        echo "    pod.sh stats           Show system stats"
        echo ""
        echo -e "  ${GREEN}Niches:${NC}"
        echo "    pod.sh discover        Discover winning niches"
        echo "    pod.sh niches          List all niches"
        echo ""
        echo -e "  ${GREEN}Design Generation:${NC}"
        echo "    pod.sh generate 'niche'  Generate single design"
        echo "    pod.sh batch niche1 niche2  Batch generate"
        echo ""
        echo -e "  ${GREEN}Queue System:${NC}"
        echo "    pod.sh queue:add 'niche'   Add to queue"
        echo "    pod.sh queue:process      Process queue"
        echo ""
        echo -e "  ${GREEN}Sales & Revenue:${NC}"
        echo "    pod.sh sales           Show sales list"
        echo "    pod.sh revenue         Show revenue report"
        echo "    pod.sh demo:sales      Add demo sales data"
        echo ""
        echo -e "  ${GREEN}Dashboard:${NC}"
        echo "    pod.sh dashboard       Start web dashboard"
        echo "    pod.sh sheets          Google Sheets dashboard"
        echo ""
        echo -e "${CYAN}Examples:${NC}"
        echo "    pod.sh discover"
        echo "    pod.sh generate 'new mom gift'"
        echo "    pod.sh batch coffee plant dog"
        echo "    pod.sh revenue"
        echo "    pod.sh dashboard"
        ;;
esac

echo ""