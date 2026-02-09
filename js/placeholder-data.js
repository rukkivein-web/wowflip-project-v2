/* ═══════════════════════════════════════════════════════════
   PLACEHOLDER-DATA.JS - Demo/Placeholder Data (API yokken)
   
   USE_PLACEHOLDER_DATA true olduğunda tüm API verileri
   buradaki placeholder ile doldurulur.
═══════════════════════════════════════════════════════════ */

/** Sadece USE_CACHE_DATA false ise kullanılır */
const USE_PLACEHOLDER_DATA = (typeof USE_CACHE_DATA === 'undefined' || !USE_CACHE_DATA);

const PLACEHOLDER_SERVERS_EU = [
    { id: 5001, name: 'Silvermoon', connected_realm_id: 5001 },
    { id: 5002, name: 'Stormrage', connected_realm_id: 5002 },
    { id: 5003, name: 'Outland', connected_realm_id: 5003 },
    { id: 5004, name: 'Draenor', connected_realm_id: 5004 },
    { id: 5005, name: 'Twisting Nether', connected_realm_id: 5005 },
    { id: 5006, name: 'Argent Dawn', connected_realm_id: 5006 },
    { id: 5007, name: 'Defias Brotherhood', connected_realm_id: 5007 },
    { id: 5008, name: 'Ravencrest', connected_realm_id: 5008 },
];

const PLACEHOLDER_SERVERS_US = [
    { id: 6001, name: 'Illidan', connected_realm_id: 6001 },
    { id: 6002, name: 'Area 52', connected_realm_id: 6002 },
    { id: 6003, name: 'Stormrage', connected_realm_id: 6003 },
    { id: 6004, name: 'Tichondrius', connected_realm_id: 6004 },
];

const PLACEHOLDER_ITEMS = [
    { id: 190324, name: 'Dreaming Glory', level: 70, quality: 'UNCOMMON', media_id: 415599, expansion: 'dragonflight', itemType: 'tradegoods', minPrice: 12500, avgPrice: 13200, dailyRate: 450 },
    { id: 190328, name: 'Hochenblume', level: 70, quality: 'UNCOMMON', media_id: 415600, expansion: 'dragonflight', itemType: 'tradegoods', minPrice: 8300, avgPrice: 9100, dailyRate: 320 },
    { id: 191467, name: 'Resilient Leather', level: 70, quality: 'RARE', media_id: 415601, expansion: 'dragonflight', itemType: 'tradegoods', minPrice: 45000, avgPrice: 48000, dailyRate: 180 },
    { id: 193208, name: 'Spark of Ingenuity', level: 70, quality: 'EPIC', media_id: 415602, expansion: 'dragonflight', itemType: 'tradegoods', minPrice: 250000, avgPrice: 265000, dailyRate: 12 },
    { id: 173204, name: 'Lightless Silk', level: 60, quality: 'RARE', media_id: 415603, expansion: 'shadowlands', itemType: 'tradegoods', minPrice: 12000, avgPrice: 13500, dailyRate: 95 },
    { id: 172230, name: 'Soul Dust', level: 60, quality: 'COMMON', media_id: 415604, expansion: 'shadowlands', itemType: 'tradegoods', minPrice: 450, avgPrice: 520, dailyRate: 1200 },
    { id: 124439, name: 'Wild Steelbloom', level: 50, quality: 'UNCOMMON', media_id: 415605, expansion: 'bfa', itemType: 'tradegoods', minPrice: 890, avgPrice: 950, dailyRate: 340 },
    { id: 124118, name: 'Murlock Scale', level: 45, quality: 'COMMON', media_id: 415606, expansion: 'legion', itemType: 'tradegoods', minPrice: 120, avgPrice: 150, dailyRate: 890 },
    { id: 152576, name: 'Tidespray Linen', level: 50, quality: 'COMMON', media_id: 415607, expansion: 'bfa', itemType: 'tradegoods', minPrice: 1800, avgPrice: 2100, dailyRate: 560 },
    { id: 152541, name: 'Coastal Healing Potion', level: 50, quality: 'UNCOMMON', media_id: 415608, expansion: 'bfa', itemType: 'consumable', minPrice: 3400, avgPrice: 3800, dailyRate: 120 },
    { id: 168589, name: 'Zin\'anthid', level: 60, quality: 'RARE', media_id: 415609, expansion: 'bfa', itemType: 'tradegoods', minPrice: 8500, avgPrice: 9200, dailyRate: 200 },
    { id: 170554, name: 'Vigil\'s Torch', level: 60, quality: 'EPIC', media_id: 415610, expansion: 'shadowlands', itemType: 'consumable', minPrice: 45000, avgPrice: 50000, dailyRate: 45 },
];

/** Deterministic placeholder prices from itemId + connected_realm_id */
function getPlaceholderPrices(itemId, connectedRealmIds) {
    if (!Array.isArray(connectedRealmIds) || connectedRealmIds.length === 0) return [];
    const seed = (itemId * 31 + connectedRealmIds.join('').split('').reduce((a, c) => a + c.charCodeAt(0), 0)) >>> 0;
    return connectedRealmIds.map((crid, i) => {
        const s = (seed + crid * 17 + i * 97) >>> 0;
        const base = 500 + (s % 150000);
        const min_price = base;
        const max_price = base + (s % 5000);
        const avg_price = Math.floor((min_price + max_price) / 2);
        return {
            connected_realm_id: crid,
            min_price,
            max_price,
            avg_price,
            listings_count: 10 + (s % 90)
        };
    });
}
