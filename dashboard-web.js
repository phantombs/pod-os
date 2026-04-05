/**
 * POD Dashboard Web App
 * =====================
 * Local web dashboard for POD management
 * 
 * Run: node dashboard-web.js
 * Access: http://localhost:3000
 */

const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 3000;

// Config
const DATA_DIR = path.join(__dirname, 'data');
const IMAGES_DIR = path.join(DATA_DIR, 'images');
const DESIGNS_DIR = path.join(DATA_DIR, 'designs');

// Middleware
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.static(path.join(__dirname, 'public')));
app.use('/images', express.static(IMAGES_DIR));
app.use('/designs', express.static(DESIGNS_DIR));

// ============================================
// DATA LOADERS
// ============================================

function loadDashboardData() {
  const data = {
    summary: {
      totalNiches: 0,
      totalDesigns: 0,
      aiImages: 0,
      svgDesigns: 0,
      lastUpdated: new Date().toISOString()
    },
    niches: [],
    designs: [],
    recentActivity: []
  };

  // Load niches
  try {
    const files = fs.readdirSync(DATA_DIR).filter(f => f.startsWith('discover-'));
    if (files.length > 0) {
      const niches = JSON.parse(fs.readFileSync(path.join(DATA_DIR, files.sort().pop()), 'utf8'));
      data.niches = niches.slice(0, 20);
      data.summary.totalNiches = niches.length;
    }
  } catch (e) {}

  // Load designs
  try {
    const svgFiles = fs.readdirSync(DESIGNS_DIR).filter(f => f.endsWith('.svg'));
    const jpgFiles = fs.readdirSync(IMAGES_DIR).filter(f => f.endsWith('.jpg'));
    const pngFiles = fs.readdirSync(IMAGES_DIR).filter(f => f.endsWith('.png'));
    
    data.summary.svgDesigns = svgFiles.length;
    data.summary.aiImages = jpgFiles.length + pngFiles.length;
    data.summary.totalDesigns = svgFiles.length + jpgFiles.length + pngFiles.length;

    // Recent activity
    const allFiles = [
      ...svgFiles.map(f => ({ name: f, type: 'SVG', dir: 'designs' })),
      ...jpgFiles.map(f => ({ name: f, type: 'AI', dir: 'images' })),
      ...pngFiles.map(f => ({ name: f, type: 'AI', dir: 'images' }))
    ].sort((a, b) => b.name.localeCompare(a.name)).slice(0, 10);

    data.recentActivity = allFiles;
  } catch (e) {}

  // Load analytics if exists
  try {
    const analytics = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'dashboard.json'), 'utf8'));
    data.analytics = analytics;
  } catch (e) {}

  return data;
}

// ============================================
// ROUTES
// ============================================

// Main Dashboard
app.get('/', (req, res) => {
  const data = loadDashboardData();
  res.render('index', { data });
});

// Niches Page
app.get('/niches', (req, res) => {
  const data = loadDashboardData();
  res.render('niches', { data });
});

// Designs Page
app.get('/designs', (req, res) => {
  const data = loadDashboardData();
  res.render('designs', { data });
});

// Gallery Page
app.get('/gallery', (req, res) => {
  const data = loadDashboardData();
  res.render('gallery', { data });
});

// API: Generate new design
app.post('/api/generate', express.json(), async (req, res) => {
  const { niche, style } = req.body;
  
  try {
    const PODOAI = require('./pod-ai.js');
    const ai = new PODOAI();
    const result = await ai.generate(niche, { provider: 'pollinations', style: style || 'minimalist' });
    res.json({ success: true, ...result });
  } catch (error) {
    res.json({ success: false, error: error.message });
  }
});

// API: Get stats
app.get('/api/stats', (req, res) => {
  const data = loadDashboardData();
  res.json(data.summary);
});

// ============================================
// START SERVER
// ============================================

app.listen(PORT, () => {
  console.log(`
╔═══════════════════════════════════════════════════════╗
║          POD DASHBOARD - Web App                      ║
╠═══════════════════════════════════════════════════════╣
║                                                       ║
║   🌐 Dashboard: http://localhost:${PORT}               ║
║   📊 Niches:    http://localhost:${PORT}/niches        ║
║   🎨 Designs:   http://localhost:${PORT}/designs        ║
║   🖼️  Gallery:   http://localhost:${PORT}/gallery        ║
║                                                       ║
╚═══════════════════════════════════════════════════════╝
  `);
});

module.exports = app;