/**
 * POD SQLite Database Layer
 * =========================
 * Persistent data storage for POD automation
 * 
 * Features:
 * - Niches table
 * - Designs table
 * - Sales table
 * - Analytics table
 * - Auto migration
 */

const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

const DB_PATH = path.join(__dirname, 'data', 'pod.db');

// Ensure data directory exists
const dataDir = path.dirname(DB_PATH);
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');

// ============================================
// TABLES
// ============================================

function initTables() {
  // Niches table
  db.exec(`
    CREATE TABLE IF NOT EXISTS niches (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      category TEXT,
      score INTEGER DEFAULT 0,
      competition TEXT DEFAULT 'medium',
      demand TEXT DEFAULT 'medium',
      avg_price REAL DEFAULT 0,
      seasonal TEXT DEFAULT 'year-round',
      status TEXT DEFAULT 'active',
      discovered_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Designs table
  db.exec(`
    CREATE TABLE IF NOT EXISTS designs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      niche_id INTEGER,
      name TEXT NOT NULL,
      style TEXT,
      model TEXT,
      provider TEXT,
      file_path TEXT,
      file_type TEXT,
      status TEXT DEFAULT 'generated',
      published INTEGER DEFAULT 0,
      platform TEXT,
      sales_count INTEGER DEFAULT 0,
      revenue REAL DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (niche_id) REFERENCES niches(id)
    )
  `);

  // Sales table
  db.exec(`
    CREATE TABLE IF NOT EXISTS sales (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      design_id INTEGER,
      platform TEXT NOT NULL,
      product_type TEXT,
      price REAL NOT NULL,
      cost REAL DEFAULT 0,
      profit REAL NOT NULL,
      currency TEXT DEFAULT 'USD',
      order_id TEXT,
      status TEXT DEFAULT 'pending',
      sold_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (design_id) REFERENCES designs(id)
    )
  `);

  // Analytics table
  db.exec(`
    CREATE TABLE IF NOT EXISTS analytics (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      metric TEXT NOT NULL,
      value REAL DEFAULT 0,
      previous_value REAL DEFAULT 0,
      period TEXT DEFAULT 'daily',
      recorded_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Settings table
  db.exec(`
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  console.log('✅ Database tables initialized');
}

// ============================================
// NICHE OPERATIONS
// ============================================

const niches = {
  insert(niche) {
    const stmt = db.prepare(`
      INSERT INTO niches (name, category, score, competition, demand, avg_price, seasonal)
      VALUES (@name, @category, @score, @competition, @demand, @avgPrice, @seasonal)
    `);
    const result = stmt.run({
      name: niche.niche || niche.name,
      category: niche.category || 'unknown',
      score: niche.score || 0,
      competition: niche.competition || 'medium',
      demand: niche.demand || 'medium',
      avgPrice: niche.avgPrice || 0,
      seasonal: niche.seasonalFit || 'year-round'
    });
    return result.lastInsertRowid;
  },

  getAll() {
    return db.prepare('SELECT * FROM niches ORDER BY score DESC').all();
  },

  getTop(limit = 10) {
    return db.prepare('SELECT * FROM niches ORDER BY score DESC LIMIT ?').all(limit);
  },

  getByName(name) {
    return db.prepare('SELECT * FROM niches WHERE name = ?').get(name);
  },

  update(id, data) {
    const fields = Object.keys(data).map(k => `${k} = @${k}`).join(', ');
    const stmt = db.prepare(`UPDATE niches SET ${fields}, updated_at = CURRENT_TIMESTAMP WHERE id = @id`);
    return stmt.run({ ...data, id });
  },

  count() {
    return db.prepare('SELECT COUNT(*) as count FROM niches').get().count;
  },

  seedFromDiscovery() {
    // Import and seed from discovery data
    try {
      const files = fs.readdirSync(path.join(__dirname, 'data')).filter(f => f.startsWith('discover-'));
      if (files.length > 0) {
        const data = JSON.parse(fs.readFileSync(path.join(__dirname, 'data', files.sort().pop()), 'utf8'));
        
        const insert = db.prepare(`
          INSERT OR IGNORE INTO niches (name, category, score, competition, demand, avg_price, seasonal)
          VALUES (@name, @category, @score, @competition, @demand, @avgPrice, @seasonal)
        `);

        const insertMany = db.transaction((niches) => {
          for (const n of niches) {
            insert.run({
              name: n.niche,
              category: n.category || 'unknown',
              score: n.score || 0,
              competition: n.competition || 'medium',
              demand: n.demand || 'medium',
              avgPrice: n.avgPrice || 0,
              seasonal: n.seasonalFit || 'year-round'
            });
          }
        });

        insertMany(data);
        console.log(`✅ Seeded ${data.length} niches from discovery`);
      }
    } catch (e) {
      console.log('⚠️ No discovery data to seed');
    }
  }
};

// ============================================
// DESIGN OPERATIONS
// ============================================

const designs = {
  insert(design) {
    const stmt = db.prepare(`
      INSERT INTO designs (niche_id, name, style, model, provider, file_path, file_type)
      VALUES (@nicheId, @name, @style, @model, @provider, @filePath, @fileType)
    `);
    const result = stmt.run({
      nicheId: design.nicheId || null,
      name: design.name || design.filename || 'Unknown',
      style: design.style || 'minimalist',
      model: design.model || 'flux',
      provider: design.provider || 'pollinations',
      filePath: design.filepath || '',
      fileType: design.type || 'image'
    });
    return result.lastInsertRowid;
  },

  getAll() {
    return db.prepare('SELECT * FROM designs ORDER BY created_at DESC').all();
  },

  getById(id) {
    return db.prepare('SELECT * FROM designs WHERE id = ?').get(id);
  },

  getByNiche(nicheId) {
    return db.prepare('SELECT * FROM designs WHERE niche_id = ?').all(nicheId);
  },

  updatePublished(id, platform) {
    return db.prepare('UPDATE designs SET published = 1, platform = ? WHERE id = ?').run(platform, id);
  },

  updateSales(id, count, revenue) {
    return db.prepare('UPDATE designs SET sales_count = ?, revenue = ? WHERE id = ?').run(count, revenue, id);
  },

  count() {
    return db.prepare('SELECT COUNT(*) as count FROM designs').get().count;
  },

  seedFromFiles() {
    // Seed from existing files
    const imagesDir = path.join(__dirname, 'data', 'images');
    const designsDir = path.join(__dirname, 'data', 'designs');

    const insert = db.prepare(`
      INSERT OR IGNORE INTO designs (name, style, model, provider, file_path, file_type)
      VALUES (@name, @style, @model, @provider, @filePath, @fileType)
    `);

    try {
      // AI Images
      if (fs.existsSync(imagesDir)) {
        const files = fs.readdirSync(imagesDir).filter(f => f.endsWith('.jpg') || f.endsWith('.png'));
        files.forEach(f => {
          insert.run({
            name: f,
            style: 'auto',
            model: 'flux',
            provider: 'pollinations',
            filePath: `images/${f}`,
            fileType: 'image'
          });
        });
      }

      // SVG Designs
      if (fs.existsSync(designsDir)) {
        const files = fs.readdirSync(designsDir).filter(f => f.endsWith('.svg'));
        files.forEach(f => {
          insert.run({
            name: f,
            style: 'template',
            model: 'svg',
            provider: 'fallback',
            filePath: `designs/${f}`,
            fileType: 'svg'
          });
        });
      }

      console.log('✅ Seeded designs from files');
    } catch (e) {
      console.log('⚠️ Error seeding designs:', e.message);
    }
  }
};

// ============================================
// SALES OPERATIONS
// ============================================

const sales = {
  insert(sale) {
    const stmt = db.prepare(`
      INSERT INTO sales (design_id, platform, product_type, price, cost, profit, order_id, status)
      VALUES (@designId, @platform, @productType, @price, @cost, @profit, @orderId, @status)
    `);
    return stmt.run({
      designId: sale.designId || null,
      platform: sale.platform || 'manual',
      productType: sale.productType || 't-shirt',
      price: sale.price || 0,
      cost: sale.cost || 0,
      profit: sale.profit || 0,
      orderId: sale.orderId || null,
      status: sale.status || 'completed'
    }).lastInsertRowid;
  },

  getAll() {
    return db.prepare('SELECT * FROM sales ORDER BY sold_at DESC').all();
  },

  getByDesign(designId) {
    return db.prepare('SELECT * FROM sales WHERE design_id = ?').all(designId);
  },

  getTotalRevenue() {
    const result = db.prepare('SELECT SUM(profit) as total FROM sales').get();
    return result.total || 0;
  },

  getTotalSales() {
    return db.prepare('SELECT COUNT(*) as count FROM sales').get().count;
  },

  getByPeriod(startDate, endDate) {
    return db.prepare('SELECT * FROM sales WHERE sold_at BETWEEN ? AND ?').all(startDate, endDate);
  }
};

// ============================================
// ANALYTICS OPERATIONS
// ============================================

const analytics = {
  record(metric, value, previous = 0) {
    const stmt = db.prepare(`
      INSERT INTO analytics (metric, value, previous_value)
      VALUES (@metric, @value, @previous)
    `);
    return stmt.run({ metric, value, previous });
  },

  getLatest(metric) {
    return db.prepare('SELECT * FROM analytics WHERE metric = ? ORDER BY recorded_at DESC LIMIT 1').get(metric);
  },

  getHistory(metric, days = 30) {
    return db.prepare(`
      SELECT * FROM analytics 
      WHERE metric = ? AND recorded_at >= date('now', '-' || ? || ' days')
      ORDER BY recorded_at DESC
    `).all(metric, days);
  },

  updateAll() {
    // Update all key metrics
    const metrics = {
      'total_niches': niches.count(),
      'total_designs': designs.count(),
      'total_sales': sales.getTotalSales(),
      'total_revenue': sales.getTotalRevenue()
    };

    for (const [metric, value] of Object.entries(metrics)) {
      const previous = this.getLatest(metric);
      this.record(metric, value, previous?.value || 0);
    }

    console.log('✅ Analytics updated');
  }
};

// ============================================
// SETTINGS
// ============================================

const settings = {
  get(key) {
    const row = db.prepare('SELECT value FROM settings WHERE key = ?').get(key);
    return row ? row.value : null;
  },

  set(key, value) {
    const stmt = db.prepare(`
      INSERT INTO settings (key, value) VALUES (@key, @value)
      ON CONFLICT(key) DO UPDATE SET value = @value, updated_at = CURRENT_TIMESTAMP
    `);
    return stmt.run({ key, value });
  }
};

// ============================================
// UTILITIES
// ============================================

function getStats() {
  return {
    niches: niches.count(),
    designs: designs.count(),
    sales: sales.getTotalSales(),
    revenue: sales.getTotalRevenue(),
    activeNiches: db.prepare("SELECT COUNT(*) as count FROM niches WHERE status = 'active'").get().count,
    publishedDesigns: db.prepare('SELECT COUNT(*) as count FROM designs WHERE published = 1').get().count
  };
}

function close() {
  db.close();
}

// Initialize
initTables();

// Seed from existing data on first run
if (niches.count() === 0) {
  niches.seedFromDiscovery();
}
if (designs.count() === 0) {
  designs.seedFromFiles();
}

module.exports = {
  db,
  niches,
  designs,
  sales,
  analytics,
  settings,
  getStats,
  close
};