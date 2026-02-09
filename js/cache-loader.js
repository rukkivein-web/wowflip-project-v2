/* ═══════════════════════════════════════════════════════════
   CACHE-LOADER.JS - Cache'den veri yükleme
   
   USE_CACHE_DATA true olduğunda tüm veriler cache/ klasöründen
   yüklenir. API ve placeholder devre dışı kalır.
═══════════════════════════════════════════════════════════ */

const USE_CACHE_DATA = true;  // false yapınca API/placeholder kullanılır

const CACHE_BASE_URL = 'https://iszjxigmedzwjimuuhdn.supabase.co/storage/v1/object/public/wow-flip';

/** Cache'den yüklenen veriler (lazy) */
let cacheServers = null;
let cacheItems = null;
let cachePricesAggregated = null;

async function fetchCache(path) {
    const r = await fetch(`${CACHE_BASE_URL}/${path}`);
    if (!r.ok) throw new Error(`Cache fetch failed: ${path}`);
    return r.json();
}

async function loadCacheServers() {
    if (cacheServers) return cacheServers;
    const data = await fetchCache('servers.json');
    cacheServers = (data.servers || []).map(s => ({
        ...s,
        connected_realm_id: typeof s.connected_realm_id === 'string' ? parseInt(s.connected_realm_id, 10) : s.connected_realm_id
    }));
    return cacheServers;
}

async function loadCacheItems() {
    if (cacheItems) return cacheItems;
    const raw = await fetchCache('items_cache.json');
    cacheItems = (Array.isArray(raw) ? raw : []).map(it => ({
        id: it.id,
        name: it.name,
        quality: it.quality || 'COMMON',
        level: it.level || 0,
        media_id: it.media_id ?? null,
        item_class: it.item_class,
        item_subclass: it.item_subclass,
        expansion: '',
        itemType: (it.item_subclass || it.item_class || 'consumable').toLowerCase().replace(/\s+/g, ''),
        minPrice: 0,
        avgPrice: 0,
        dailyRate: 0
    }));
    return cacheItems;
}

function aggregatePricesFromRaw(data) {
    const result = {};
    const crid = data.connected_realm_id;
    const auctions = data.auctions || [];
    const byItem = {};
    for (const a of auctions) {
        const unitPrice = (a.b != null && a.q > 0) ? Math.floor(a.b / a.q) : null;
        if (unitPrice == null) continue;
        const id = a.id;
        if (!byItem[id]) byItem[id] = { prices: [], count: 0 };
        byItem[id].prices.push(unitPrice);
        byItem[id].count++;
    }
    result[String(crid)] = {};
    for (const [itemId, agg] of Object.entries(byItem)) {
        const p = agg.prices;
        result[String(crid)][itemId] = {
            min_price: Math.min(...p),
            max_price: Math.max(...p),
            avg_price: Math.floor(p.reduce((a, b) => a + b, 0) / p.length),
            listings_count: agg.count
        };
    }
    return result;
}

async function loadCachePricesAggregated() {
    if (cachePricesAggregated) return cachePricesAggregated;
    try {
        cachePricesAggregated = await fetchCache('prices_aggregated.json');
    } catch (e) {
        console.log('[cache] prices_aggregated.json yok, ham fiyat dosyalarından üretiliyor...');
        try {
            const [sm, tm, tn] = await Promise.all([
                fetchCache('prices_silvermoon.json'),
                fetchCache('prices_tarren_mill.json'),
                fetchCache('prices_twisting_nether.json')
            ]);
            cachePricesAggregated = {};
            for (const data of [sm, tm, tn]) {
                const partial = aggregatePricesFromRaw(data);
                Object.assign(cachePricesAggregated, partial);
            }
        } catch (e2) {
            console.warn('[cache] Fiyat yükleme hatası:', e2);
            cachePricesAggregated = {};
        }
    }
    return cachePricesAggregated;
}

function getCachePricesForItem(itemId, connectedRealmIds) {
    if (!cachePricesAggregated || !Array.isArray(connectedRealmIds)) return [];
    return connectedRealmIds.map(crid => {
        const realmData = cachePricesAggregated[String(crid)];
        const itemData = realmData?.[String(itemId)];
        if (!itemData) return { connected_realm_id: crid, min_price: null, max_price: null, avg_price: null, listings_count: 0, hasPrice: false };
        return {
            connected_realm_id: crid,
            min_price: itemData.min_price,
            max_price: itemData.max_price,
            avg_price: itemData.avg_price,
            listings_count: itemData.listings_count || 0,
            hasPrice: itemData.min_price != null
        };
    });
}

/** Explorer için item'lara min/avg/dailyRate ekle (prices_aggregated'dan) */
function enrichItemsWithPrices(items, pricesAggregated) {
    if (!pricesAggregated || items.length === 0) return items;
    return items.map(it => {
        let minPrice = 0, avgPrice = 0, count = 0;
        for (const realmId of Object.keys(pricesAggregated)) {
            const pd = pricesAggregated[realmId]?.[String(it.id)];
            if (pd?.min_price != null) {
                minPrice = minPrice ? Math.min(minPrice, pd.min_price) : pd.min_price;
                avgPrice += pd.avg_price || pd.min_price;
                count++;
            }
        }
        return {
            ...it,
            minPrice: minPrice || 0,
            avgPrice: count ? Math.floor(avgPrice / count) : 0,
            dailyRate: 0
        };
    });
}
