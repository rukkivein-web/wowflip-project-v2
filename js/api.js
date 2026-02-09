/* ═══════════════════════════════════════════════════════════
   API.JS - Data Fetching & Icon Cache
   
   All network requests go through this module.
   Icon URLs are cached in localStorage to avoid repeat fetches.
═══════════════════════════════════════════════════════════ */

const ICON_CACHE_KEY = 'wowAHIconCache';

/** In-memory icon cache (media_id → icon URL) */
let iconCache = {};

/* ── Icon cache persistence ─────────────────────────────── */

function loadIconCache() {
    try {
        const saved = localStorage.getItem(ICON_CACHE_KEY);
        if (saved) {
            iconCache = JSON.parse(saved);
            console.log(`✓ Loaded ${Object.keys(iconCache).length} cached icons`);
        }
    } catch (e) {
        console.error('[api] Error loading icon cache:', e);
        iconCache = {};
    }
}

function saveIconCache() {
    try {
        localStorage.setItem(ICON_CACHE_KEY, JSON.stringify(iconCache));
    } catch (e) {
        console.error('[api] Error saving icon cache:', e);
        if (e.name === 'QuotaExceededError') {
            console.warn('[api] Icon cache full, clearing...');
            iconCache = {};
            localStorage.removeItem(ICON_CACHE_KEY);
        }
    }
}

/* ── Shared fetch helper ────────────────────────────────── */

/**
 * Fetch JSON from the API. Throws on non-OK responses.
 * @param {string} path  - Path relative to API_BASE (e.g. '/servers')
 * @returns {Promise<any>}
 */
async function apiFetch(path) {
    const response = await fetch(`${API_BASE}${path}`);
    if (!response.ok) throw new Error(`HTTP ${response.status} for ${path}`);
    return response.json();
}

/* ── Data loaders ───────────────────────────────────────── */

async function loadServers(region) {
    const r = region || state.serverRegion || 'eu';
    if (typeof USE_CACHE_DATA !== 'undefined' && USE_CACHE_DATA) {
        state.servers = await loadCacheServers();
        console.log(`✓ [Cache] ${state.servers.length} servers loaded`);
        return;
    }
    if (typeof USE_PLACEHOLDER_DATA !== 'undefined' && USE_PLACEHOLDER_DATA) {
        state.servers = r === 'us' ? (PLACEHOLDER_SERVERS_US || []) : (PLACEHOLDER_SERVERS_EU || []);
        console.log(`✓ [Placeholder] ${state.servers.length} servers loaded (${r})`);
        return;
    }
    try {
        const data = await apiFetch(`/servers?region=${r}`);
        state.servers = data.servers || [];
        console.log(`✓ ${state.servers.length} servers loaded (${r})`);
    } catch (e) {
        console.error('[api] Error loading servers:', e);
        if (r === 'us') state.servers = [];
    }
}

async function loadServersByRegion(region) {
    state.serverRegion = region;
    await loadServers(region);
}

async function loadItems() {
    if (typeof USE_CACHE_DATA !== 'undefined' && USE_CACHE_DATA) {
        state.items = await loadCacheItems();
        const prices = await loadCachePricesAggregated();
        state.items = enrichItemsWithPrices(state.items, prices);
        console.log(`✓ [Cache] ${state.items.length} items loaded`);
        return;
    }
    if (typeof USE_PLACEHOLDER_DATA !== 'undefined' && USE_PLACEHOLDER_DATA) {
        state.items = (PLACEHOLDER_ITEMS || []).map(it => ({
            ...it,
            media_id: it.media_id ?? it.media?.id ?? null
        }));
        console.log(`✓ [Placeholder] ${state.items.length} items loaded`);
        return;
    }
    try {
        const raw = await apiFetch('/items');
        state.items = (raw || []).map(it => ({
            ...it,
            media_id: it.media_id ?? it.media?.id ?? null
        }));
        console.log(`✓ ${state.items.length} items loaded`);
    } catch (e) {
        console.error('[api] Error loading items:', e);
    }
}

/* ── Icon fetching ──────────────────────────────────────── */

/**
 * Load an icon asynchronously and update its DOM placeholder.
 * Used by search suggestions where items are rendered before
 * their icons are available.
 */
async function loadIconAsync(itemId, mediaId) {
    if (!mediaId) return;
    if ((typeof USE_CACHE_DATA !== 'undefined' && USE_CACHE_DATA) || (typeof USE_PLACEHOLDER_DATA !== 'undefined' && USE_PLACEHOLDER_DATA)) return;

    if (iconCache[mediaId]) {
        updateIconInDOM(itemId, iconCache[mediaId]);
        return;
    }

    try {
        const data = await apiFetch(`/item-icon/${mediaId}`);
        if (data.icon_url) {
            iconCache[mediaId] = data.icon_url;
            saveIconCache();
            updateIconInDOM(itemId, data.icon_url);
        }
    } catch (_) {
        // Silently fail – icon is decorative
    }
}

/**
 * Get an icon URL for an item, fetching from API if not cached.
 * @param {Object} item - Must have .media_id
 * @returns {Promise<string|null>}
 */
async function getItemIconUrl(item) {
    if (!item?.media_id) return null;
    if ((typeof USE_CACHE_DATA !== 'undefined' && USE_CACHE_DATA) || (typeof USE_PLACEHOLDER_DATA !== 'undefined' && USE_PLACEHOLDER_DATA)) return null;
    if (iconCache[item.media_id]) return iconCache[item.media_id];

    try {
        const data = await apiFetch(`/item-icon/${item.media_id}`);
        if (data.icon_url) {
            iconCache[item.media_id] = data.icon_url;
            saveIconCache();
            return data.icon_url;
        }
    } catch (e) {
        console.error('[api] Error fetching icon:', e);
    }
    return null;
}

/** Replace a placeholder element in the DOM with the loaded icon */
function updateIconInDOM(itemId, iconUrl) {
    const placeholder = document.querySelector(`[data-item-id="${itemId}"]`);
    if (placeholder && iconUrl) {
        placeholder.innerHTML = `<img src="${iconUrl}" class="suggestion-icon" style="width:40px;height:40px;border-radius:6px;" onerror="this.style.display='none';">`;
    }
}

/** Get cached icon URL by media_id (sync). Returns null if not cached. */
function getCachedIconUrl(mediaId) {
    return (mediaId && iconCache[mediaId]) ? iconCache[mediaId] : null;
}

/** Replace tab icon placeholder with loaded icon (20x20) - updates all tab instances (tracker + explorer) */
function updateTabIconInDOM(itemId, iconUrl) {
    if (!iconUrl) return;
    document.querySelectorAll(`[data-tab-item-id="${itemId}"]`).forEach(placeholder => {
        placeholder.innerHTML = `<img src="${iconUrl}" alt="" class="tab-icon-img" onerror="this.style.display='none';">`;
    });
}

/** Replace explorer row icon placeholder with loaded icon */
function updateExplorerRowIconInDOM(itemId, mediaId, iconUrl) {
    const placeholder = document.querySelector(`[data-explorer-item-id="${itemId}"][data-explorer-media-id="${mediaId}"]`);
    if (placeholder && iconUrl) {
        placeholder.innerHTML = `<img src="${iconUrl}" alt="" class="item-explore-icon-img" onerror="this.parentElement.innerHTML='?'">`;
        placeholder.classList.remove('item-explore-icon-placeholder');
    }
}

/** Load icon for explorer row and update DOM when ready */
async function loadExplorerRowIconAsync(itemId, mediaId) {
    if (!mediaId) return;
    if ((typeof USE_CACHE_DATA !== 'undefined' && USE_CACHE_DATA) || (typeof USE_PLACEHOLDER_DATA !== 'undefined' && USE_PLACEHOLDER_DATA)) return;
    if (iconCache[mediaId]) {
        updateExplorerRowIconInDOM(itemId, mediaId, iconCache[mediaId]);
        return;
    }
    try {
        const data = await apiFetch(`/item-icon/${mediaId}`);
        if (data.icon_url) {
            iconCache[mediaId] = data.icon_url;
            saveIconCache();
            updateExplorerRowIconInDOM(itemId, mediaId, data.icon_url);
        }
    } catch (_) { /* decorative */ }
}

/** Load icon for tab bar and update DOM when ready */
async function loadTabIconAsync(itemId, mediaId) {
    if (!mediaId) return;
    if ((typeof USE_CACHE_DATA !== 'undefined' && USE_CACHE_DATA) || (typeof USE_PLACEHOLDER_DATA !== 'undefined' && USE_PLACEHOLDER_DATA)) return;
    if (iconCache[mediaId]) {
        updateTabIconInDOM(itemId, iconCache[mediaId]);
        return;
    }
    try {
        const data = await apiFetch(`/item-icon/${mediaId}`);
        if (data.icon_url) {
            iconCache[mediaId] = data.icon_url;
            saveIconCache();
            updateTabIconInDOM(itemId, data.icon_url);
        }
    } catch (_) { /* decorative */ }
}

/* ── Price fetching ─────────────────────────────────────── */

/**
 * Fetch prices for an item across all selected servers.
 * Results are cached in state.priceCache.
 * @param {number} itemId
 * @param {boolean} [bypassCache] - If true, always fetch from API (for refresh)
 * @returns {Promise<Array|null>}
 */
async function fetchPrices(itemId, bypassCache) {
    if (state.selectedServers.length === 0) return null;

    const cacheKey = `${itemId}_${state.selectedServers.join(',')}`;
    if (!bypassCache && state.priceCache[cacheKey]) return state.priceCache[cacheKey];

    if (typeof USE_PLACEHOLDER_DATA !== 'undefined' && USE_PLACEHOLDER_DATA && typeof getPlaceholderPrices === 'function') {
        const priceData = getPlaceholderPrices(itemId, state.selectedServers);
        const enrichedData = priceData.map(p => {
            const server = state.servers.find(s => s.connected_realm_id === p.connected_realm_id);
            return {
                ...p,
                server_id:   server?.id || p.connected_realm_id,
                server_name: server?.name || `Server ${p.connected_realm_id}`
            };
        });
        if (!bypassCache) {
            state.priceCache[cacheKey] = enrichedData;
            saveToLocalStorage();
        }
        return enrichedData;
    }

    try {
        const connectedRealmIds = state.selectedServers.join(',');
        const data = await apiFetch(`/prices/${itemId}?connected_realm_ids=${connectedRealmIds}`);
        const priceData = data.prices || [];

        const enrichedData = priceData.map(p => {
            const server = state.servers.find(s => s.connected_realm_id === p.connected_realm_id);
            return {
                ...p,
                server_id:   server?.id || p.connected_realm_id,
                server_name: server?.name || `Server ${p.connected_realm_id}`
            };
        });

        if (!bypassCache) {
            state.priceCache[cacheKey] = enrichedData;
            saveToLocalStorage();
        }
        return enrichedData;
    } catch (e) {
        console.error('[api] Error fetching prices:', e);
        return null;
    }
}
