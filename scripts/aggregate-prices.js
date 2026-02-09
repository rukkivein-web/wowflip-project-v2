/**
 * Aggregates cache/prices_*.json into cache/prices_aggregated.json
 * Run: node scripts/aggregate-prices.js
 */
const fs = require('fs');
const path = require('path');

const CACHE_DIR = path.join(__dirname, '..', 'cache');
const PRICE_FILES = [
  { file: 'prices_silvermoon.json', connected_realm_id: 3391 },
  { file: 'prices_tarren_mill.json', connected_realm_id: 1084 },
  { file: 'prices_twisting_nether.json', connected_realm_id: 3674 }
];

const result = {};

for (const { file, connected_realm_id } of PRICE_FILES) {
  const filePath = path.join(CACHE_DIR, file);
  if (!fs.existsSync(filePath)) {
    console.warn(`Skip ${file}: not found`);
    continue;
  }
  console.log(`Processing ${file}...`);
  const raw = fs.readFileSync(filePath, 'utf8');
  const data = JSON.parse(raw);
  const auctions = data.auctions || [];
  const byItem = {};
  for (const a of auctions) {
    const id = a.id;
    const unitPrice = (a.b != null && a.q > 0) ? Math.floor(a.b / a.q) : null;
    if (unitPrice == null) continue;
    if (!byItem[id]) {
      byItem[id] = { prices: [], count: 0 };
    }
    byItem[id].prices.push(unitPrice);
    byItem[id].count++;
  }
  result[String(connected_realm_id)] = {};
  for (const [itemId, agg] of Object.entries(byItem)) {
    const prices = agg.prices;
    result[String(connected_realm_id)][itemId] = {
      min_price: Math.min(...prices),
      max_price: Math.max(...prices),
      avg_price: Math.floor(prices.reduce((a, b) => a + b, 0) / prices.length),
      listings_count: agg.count
    };
  }
  console.log(`  ${Object.keys(byItem).length} items`);
}

const outPath = path.join(CACHE_DIR, 'prices_aggregated.json');
fs.writeFileSync(outPath, JSON.stringify(result), 'utf8');
console.log(`Written ${outPath}`);
