/**
 * Trend Research Module - Fixed Version
 * Auto research trending topics/niches for POD
 */

class TrendResearch {
  constructor() {
    // Pre-defined popular POD niches with keyword research
    this.nicheData = {
      'pet': {
        keywords: ['dog mom', 'cat dad', 'puppy love', 'furbaby', 'rescue dog', 'cat life', 'dog lover', 'adopt dont shop', 'pitbull', 'golden retriever'],
        products: ['t-shirt', 'mug', 'tote bag', 'pillow'],
        seasonal: ['Christmas pet', 'Halloween pet']
      },
      'fitness': {
        keywords: ['gym life', 'fit fam', 'no pain no gain', 'gains', 'workout', 'bodybuilding', 'crossfit', 'yoga', 'marathon', 'personal best'],
        products: ['t-shirt', 'hoodie', 'tank top', 'water bottle'],
        seasonal: ['New Year fitness', 'Summer body']
      },
      'coffee': {
        keywords: ['coffee lover', 'caffeine', 'espresso', 'latte', 'coffee addict', 'need coffee', 'morning coffee', 'coffee first', 'barista', 'coffee break'],
        products: ['mug', 't-shirt', 'tote bag', 'coaster'],
        seasonal: ['Pumpkin spice', 'Holiday coffee']
      },
      'gaming': {
        keywords: ['gamer', 'gaming', 'level up', 'press start', 'pixel', 'retro gaming', 'esports', 'controller', 'pc master race', 'gamer girl'],
        products: ['t-shirt', 'hoodie', 'poster', 'phone case'],
        seasonal: ['Gaming holidays']
      },
      'travel': {
        keywords: ['wanderlust', 'travel', 'adventure', 'explore', 'vacation', 'road trip', 'travelgram', 'passport', 'backpack', 'digital nomad'],
        products: ['t-shirt', 'tote bag', 'pillow', 'sticker'],
        seasonal: ['Summer travel', 'Holiday vacation']
      },
      'food': {
        keywords: ['foodie', 'chef', 'cooking', 'delicious', 'yummy', 'tasty', 'foodporn', 'homemade', 'recipe', 'kitchen'],
        products: ['t-shirt', 'apron', 'mug', 'tote bag'],
        seasonal: ['Thanksgiving', 'BBQ season']
      },
      'music': {
        keywords: ['music lover', 'guitar', 'dj', 'rock', 'hip hop', 'concert', 'vinyl', 'spotify', 'playlist', 'musician'],
        products: ['t-shirt', 'poster', 'tote bag', 'hoodie'],
        seasonal: ['Concert season']
      },
      'nature': {
        keywords: ['nature lover', 'outdoors', 'hiking', 'camping', 'mountains', 'forest', 'sunset', 'wildlife', 'environment', 'green'],
        products: ['t-shirt', 'tote bag', 'poster', 'sticker'],
        seasonal: ['Earth Day', 'Summer camping']
      },
      'quotes': {
        keywords: ['inspire', 'motivation', 'success', 'dream', 'believe', 'positive', 'mindset', 'grind', 'hustle', 'live laugh love'],
        products: ['t-shirt', 'mug', 'poster', 'pillow'],
        seasonal: ['New Year quotes']
      },
      'family': {
        keywords: ['family', 'mom life', 'dad jokes', 'siblings', 'grandma', 'grandpa', 'family reunion', 'mom', 'dad', 'love'],
        products: ['t-shirt', 'mug', 'tote bag', 'pillow'],
        seasonal: ['Mother Day', 'Father Day', 'Christmas']
      },
      'anime': {
        keywords: ['anime', 'manga', 'otaku', 'anime lover', 'japanese', 'naruto', 'one piece', 'dragon ball', 'cosplay', 'weeb'],
        products: ['t-shirt', 'hoodie', 'poster', 'sticker'],
        seasonal: ['Anime conventions']
      },
      'memes': {
        keywords: ['meme', 'memes', 'dank', 'memes daily', 'relatable', 'funny', 'spongebob', 'pepe', 'stonks', 'this is fine'],
        products: ['t-shirt', 'sticker', 'mug', 'poster'],
        seasonal: ['Meme holidays']
      },
      'vintage': {
        keywords: ['retro', 'vintage', '80s', '90s', 'nostalgia', 'vibes', 'throwback', 'classic', 'aesthetic', 'vaporwave'],
        products: ['t-shirt', 'hoodie', 'poster', 'sticker'],
        seasonal: ['Retro waves']
      },
      'science': {
        keywords: ['science', 'physics', 'chemistry', 'biology', 'astronomy', 'space', 'nasa', 'lab', 'nerd', 'geek'],
        products: ['t-shirt', 'mug', 'sticker', 'poster'],
        seasonal: ['Science week']
      },
      'sports': {
        keywords: ['sports', 'football', 'basketball', 'soccer', 'baseball', 'nfl', 'nba', 'mlb', 'team', 'champion'],
        products: ['t-shirt', 'hoodie', 'cap', 'tote bag'],
        seasonal: ['Super Bowl', 'Playoffs']
      }
    };

    this.categories = Object.keys(this.nicheData);
  }

  /**
   * Get trending by category (using local data)
   */
  async getTrendingByCategory(category) {
    const data = this.nicheData[category];
    if (!data) {
      return { category, keywords: [], error: 'Unknown category' };
    }

    return {
      category,
      keywords: data.keywords.map((kw, i) => ({
        query: kw,
        trend: 100 - (i * 5) // Simulated trend score
      })),
      products: data.products,
      seasonal: data.seasonal,
      timestamp: new Date().toISOString()
    };
  }

  /**
   * Scan multiple niches
   */
  async scanNiches(categories = null) {
    const cats = categories || this.categories;
    const results = [];

    console.log(`🔍 Scanning ${cats.length} niches for trends...\n`);

    for (const cat of cats) {
      console.log(`  Checking: ${cat}...`);
      const result = await this.getTrendingByCategory(cat);
      results.push(result);
    }

    return this.analyzeResults(results);
  }

  /**
   * Analyze and rank niches
   */
  analyzeResults(results) {
    const ranked = results.map(r => ({
      niche: r.category,
      keywordCount: r.keywords.length,
      topKeywords: r.keywords.slice(0, 5).map(k => k.query),
      products: r.products,
      seasonal: r.seasonal || [],
      score: r.keywords.length + (r.seasonal?.length || 0) * 2
    })).sort((a, b) => b.score - a.score);

    return {
      topNiches: ranked.slice(0, 5),
      allNiches: ranked,
      analyzedAt: new Date().toISOString()
    };
  }

  /**
   * Generate report
   */
  generateReport(analysis) {
    console.log('\n📊 TREND RESEARCH REPORT\n');
    console.log('═'.repeat(50));
    
    analysis.topNiches.forEach((niche, i) => {
      console.log(`\n${i + 1}. ${niche.niche.toUpperCase()} (Score: ${niche.score})`);
      console.log(`   Keywords: ${niche.topKeywords.join(', ')}`);
      console.log(`   Products: ${niche.products.join(', ')}`);
      if (niche.seasonal.length) {
        console.log(`   Seasonal: ${niche.seasonal.join(', ')}`);
      }
    });
    
    console.log('\n' + '═'.repeat(50));
    console.log(`\nAnalyzed at: ${analysis.analyzedAt}`);
    
    return analysis;
  }

  /**
   * Get keywords for a specific niche
   */
  getKeywordsForNiche(niche) {
    const data = this.nicheData[niche];
    return data ? data.keywords : [];
  }
}

module.exports = TrendResearch;

// Run if called directly
if (require.main === module) {
  const trend = new TrendResearch();
  
  trend.getTrendingByCategory('pet').then(result => {
    console.log(JSON.stringify(result, null, 2));
  });
}