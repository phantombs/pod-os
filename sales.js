/**
 * POD Sales Module - Direct Import
 * ================================
 */

const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, 'data');

class SalesTracker {
  constructor() {
    this.sales = [];
    this.loadSales();
  }

  loadSales() {
    try {
      const file = path.join(DATA_DIR, 'sales.json');
      if (fs.existsSync(file)) {
        this.sales = JSON.parse(fs.readFileSync(file, 'utf8'));
      }
    } catch (e) {
      this.sales = [];
    }
  }

  getAll() {
    return this.sales.sort((a, b) => new Date(b.soldAt) - new Date(a.soldAt));
  }

  getTotals() {
    const totalRevenue = this.sales.reduce((sum, s) => sum + (s.price || 0), 0);
    const totalCost = this.sales.reduce((sum, s) => sum + (s.cost || 0), 0);
    const totalProfit = this.sales.reduce((sum, s) => sum + (s.profit || 0), 0);
    const totalSales = this.sales.length;

    return {
      totalRevenue: totalRevenue.toFixed(2),
      totalCost: totalCost.toFixed(2),
      totalProfit: totalProfit.toFixed(2),
      totalSales,
      avgOrderValue: totalSales > 0 ? (totalRevenue / totalSales).toFixed(2) : 0,
      avgProfit: totalSales > 0 ? (totalProfit / totalSales).toFixed(2) : 0
    };
  }

  getByPlatform() {
    const platforms = {};
    this.sales.forEach(s => {
      if (!platforms[s.platform]) {
        platforms[s.platform] = { sales: 0, revenue: 0, profit: 0 };
      }
      platforms[s.platform].sales++;
      platforms[s.platform].revenue += s.price || 0;
      platforms[s.platform].profit += s.profit || 0;
    });
    return platforms;
  }
}

module.exports = { SalesTracker };