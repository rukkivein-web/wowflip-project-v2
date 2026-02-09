/* ═══════════════════════════════════════════════════════════
   TABS.JS - Item Tab Management & Price Display
   
   Manages the tab bar (add / remove / switch), renders
   item showcase + price grid, fetches prices from the API,
   and displays the server-row list with sorting / filtering.
═══════════════════════════════════════════════════════════ */

/* ── Tab CRUD ───────────────────────────────────────────── */

function addTab(item) {
    if (state.currentTabs.find(t => t.id === item.id)) {
        switchToTab(item.id);
        return;
    }
    state.currentTabs.push({ id: item.id, name: item.name, item });
    renderTabs();
    switchToTab(item.id);
    saveToLocalStorage();
}

function removeTab(tabId, event) {
    if (event) event.stopPropagation();

    const index = state.currentTabs.findIndex(t => t.id === tabId);
    if (index === -1) return;

    state.currentTabs.splice(index, 1);

    if (state.activeTabId === tabId) {
        if (state.currentTabs.length > 0) {
            switchToTab(state.currentTabs[Math.max(0, index - 1)].id);
        } else {
            state.activeTabId = null;
            state.currentItem = null;
            document.getElementById('tabContents').innerHTML = `
                <div class="empty-state">
                    <div class="empty-state-icon">🔍</div>
                    <p class="empty-state-text">Search for an item to get started</p>
                </div>`;
        }
    }
    renderTabs();
    saveToLocalStorage();
}

/* ── Tab bar rendering ──────────────────────────────────── */

function renderTabs() {
    const container = document.getElementById('itemTabs');
    if (state.currentTabs.length === 0) { container.innerHTML = ''; return; }

    const count = state.currentTabs.length;
    const maxW  = count < 10 ? Math.floor(100 / count) : 10;

    container.innerHTML = state.currentTabs.map(tab => {
        const qColor = qualityColors[tab.item?.quality] || '#ffffff';
        const active = state.activeTabId === tab.id ? 'active' : '';
        const iconUrl = getCachedIconUrl(tab.item?.media_id);
        const iconContent = iconUrl
            ? `<img src="${iconUrl}" alt="" class="tab-icon-img" onerror="this.style.display='none';">`
            : `<span data-tab-item-id="${tab.item.id}"></span>`;
        return `<button class="tab ${active}"
                    onclick="switchToTab(${tab.id})"
                    style="max-width:${maxW}%;"
                    title="${tab.name}">
            <span class="tab-close" onclick="removeTab(${tab.id}, event)">×</span>
            <span class="tab-icon" style="border-color:${qColor};box-shadow:0 0 4px ${qColor}40;">${iconContent}</span>
            <span class="tab-label">${toEnglishUpperCase(tab.name)}</span>
        </button>`;
    }).join('');

    // Load icons for tabs that don't have them cached
    state.currentTabs.forEach(tab => {
        if (tab.item?.media_id && !getCachedIconUrl(tab.item.media_id)) {
            loadTabIconAsync(tab.item.id, tab.item.media_id);
        }
    });
    if (state.currentPage === 'explorer' && typeof renderExplorerTabs === 'function') renderExplorerTabs();
}

/* ── Tab content (showcase + price grid + server header) ── */

async function renderTabContent(tab) {
    const item       = tab.item;
    const iconUrl    = await getItemIconUrl(item);
    const qColor     = qualityColors[item.quality] || '#ffffff';
    const iconStyle  = `border-color:${qColor};box-shadow:0 0 12px ${qColor}40, 0 4px 16px rgba(0,0,0,0.8);`;

    const fallbackSvg = `<svg width="40" height="40" viewBox="0 0 24 24" fill="#6b7280">
        <path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zM9 17H7v-7h2v7zm4 0h-2V7h2v10zm4 0h-2v-4h2v4z"/>
    </svg>`;

    const iconHtml = iconUrl
        ? `<img src="${iconUrl}" class="item-icon-large" style="${iconStyle}" onerror="this.style.display='none';this.nextElementSibling.style.display='flex';">
           <div class="placeholder-icon-large" style="display:none;${iconStyle}">${fallbackSvg}</div>`
        : `<div class="placeholder-icon-large" style="${iconStyle}">${fallbackSvg}</div>`;

    // Dynamic grid-template-columns for the server-list header
    const rowH = state.serverRowHeight || 70;
    const gridCols = buildGridColumns(rowH);
    const compact = rowH < 40;

    const flags = getEffectiveColumnFlags();

    const backBtn = state._fromExplorer
        ? `<button class="tracker-back-to-explorer" onclick="backToExplorer(event)" title="Back to Explorer">
            <img src="assets/arrowup.svg" alt="" class="tracker-back-arrow">
           </button>`
        : '';

    return `
        <div class="item-showcase">
            ${backBtn}
            ${iconHtml}
            <div class="item-info">
                <h3 class="item-name" style="color:${qColor}">${item.name}</h3>
                <div class="item-stats">
                    <span class="item-stat">ID: ${item.id}</span>
                    <span class="item-stat">RANK: ${item.quality || 'COMMON'}</span>
                    <span class="item-stat">ILEVEL: ${item.level || 'N/A'}</span>
                </div>
            </div>
        </div>

        <div class="price-grid">
            <div class="price-stat"><div class="price-label">MIN PRICE</div><div class="price-value price-value-left" id="minPrice-${tab.id}">-</div></div>
            <div class="price-stat"><div class="price-label">MAX PRICE</div><div class="price-value price-value-left" id="maxPrice-${tab.id}">-</div></div>
            <div class="price-stat"><div class="price-label">AVG PRICE</div><div class="price-value price-value-left" id="avgPrice-${tab.id}">-</div></div>
            <div class="price-stat"><div class="price-label">PROFIT RATE</div><div class="price-value price-value-left" id="profitRate-${tab.id}">-</div></div>
        </div>

        <div class="server-list-header" style="grid-template-columns:${gridCols};">
            <div class="sortable" onclick="sortServerList(${tab.id},'name')">SERVER <span class="sort-indicator" id="sort-name-${tab.id}"></span></div>
            <div class="sortable" onclick="sortServerList(${tab.id},'minPrice')" style="justify-content:center;">MIN PRICE <span class="sort-indicator" id="sort-minPrice-${tab.id}"></span></div>
            ${flags.showSafePrice ? '<div style="text-align:center;">SAFE PRICE</div>' : ''}
            ${flags.showDifferenceColumn ? '<div style="text-align:center;">DIFFERENCE</div>' : ''}
            ${compact ? '' : `<div style="text-align:right;padding-right:0.5rem;">${flags.showBulkPurchase ? 'QTY / ' : ''}BUY</div>`}
        </div>

        <div id="serverList-${tab.id}">
            ${state.selectedServers.length === 0
                ? '<div class="empty-state-small"><div class="empty-state-small-icon">🌐</div><p>Select servers to see prices</p></div>'
                : '<div class="loading">Loading prices...</div>'}
        </div>`;
}

/** Responsive thresholds for hiding tracker columns */
const TRACKER_HIDE_ORDER = [
    { key: 'showBulkPurchase', threshold: 1300 },
    { key: 'showDifferenceColumn', threshold: 1350 },
    { key: 'showSafePrice', threshold: 1400 }
];

/** Effective column visibility: hide optional cols in low res so BUY button fits */
function getEffectiveColumnFlags() {
    const width = window.innerWidth;
    const result = {
        showSafePrice: state.showSafePrice,
        showDifferenceColumn: state.showDifferenceColumn,
        showBulkPurchase: state.showBulkPurchase
    };
    
    TRACKER_HIDE_ORDER.forEach(({ key, threshold }) => {
        if (width < threshold) {
            result[key] = false;
        }
    });
    
    return result;
}

/** Build the CSS grid-template-columns string for server rows/header.
 *  When rowH < 40, omits the BUY column (icons/buttons hidden in compact mode). */
function buildGridColumns(rowH) {
    const { showSafePrice, showDifferenceColumn, showBulkPurchase } = getEffectiveColumnFlags();
    const compact = (rowH || 70) < 40;
    const base = `minmax(120px,2fr) minmax(90px,1.3fr) ${showSafePrice ? 'minmax(90px,1.3fr) ' : ''}${showDifferenceColumn ? 'minmax(70px,1fr) ' : ''}`;
    if (compact) return base.trim();
    return base + `minmax(${showBulkPurchase ? '130px' : '64px'},1.2fr)`;
}

/* ── Tab switching ──────────────────────────────────────── */

async function switchToTab(tabId) {
    state.activeTabId = tabId;
    const tab = state.currentTabs.find(t => t.id === tabId);
    if (!tab) return;

    state.currentItem = tab.item;
    renderTabs();

    const container = document.getElementById('tabContents');
    container.innerHTML = await renderTabContent(tab);

    updateRefreshCooldownBadge();

    if (state.selectedServers.length > 0) {
        await loadPrices(tab.item, tabId);
    }
    saveToLocalStorage();
}

/* ═══════════════════════════════════════════════════════════
   SORTING
═══════════════════════════════════════════════════════════ */

function sortServerList(tabId, column) {
    if (!state.sortConfig[tabId]) {
        state.sortConfig[tabId] = { column: null, direction: 'asc' };
    }
    const cfg = state.sortConfig[tabId];
    cfg.direction = cfg.column === column ? (cfg.direction === 'asc' ? 'desc' : 'asc') : 'asc';
    cfg.column = column;
    saveToLocalStorage();

    const tab = state.currentTabs.find(t => t.id === tabId);
    if (tab) {
        const cacheKey = `${tab.item.id}_${state.selectedServers.join(',')}`;
        if (state.priceCache[cacheKey]) displayPrices(state.priceCache[cacheKey], tabId);
    }
}

function applySorting(prices, tabId) {
    const cfg = state.sortConfig[tabId];
    if (!cfg || !cfg.column) return prices;

    const { column, direction } = cfg;
    const sorted = [...prices].sort((a, b) => {
        let valA, valB;
        switch (column) {
            case 'name':
                valA = (a.server_name || '').toLowerCase();
                valB = (b.server_name || '').toLowerCase();
                return direction === 'asc' ? valA.localeCompare(valB) : valB.localeCompare(valA);
            case 'minPrice':
                valA = a.min_price ?? Infinity;
                valB = b.min_price ?? Infinity;
                break;
            case 'safePrice':
                valA = a.min_price != null ? a.min_price * (1 + state.safePricePercent / 100) : Infinity;
                valB = b.min_price != null ? b.min_price * (1 + state.safePricePercent / 100) : Infinity;
                break;
            case 'difference': {
                const avg = calcAvgPrice(prices);
                valA = a.min_price != null ? ((a.min_price - avg) / avg) * 100 : Infinity;
                valB = b.min_price != null ? ((b.min_price - avg) / avg) * 100 : Infinity;
                break;
            }
            default: return 0;
        }
        return direction === 'asc' ? valA - valB : valB - valA;
    });
    return sorted;
}

function updateSortIndicators(tabId) {
    ['name', 'minPrice', 'safePrice', 'difference'].forEach(col => {
        const el = document.getElementById(`sort-${col}-${tabId}`);
        if (el) el.textContent = '';
    });
    const cfg = state.sortConfig[tabId];
    if (cfg?.column) {
        const el = document.getElementById(`sort-${cfg.column}-${tabId}`);
        if (el) el.textContent = cfg.direction === 'asc' ? '▲' : '▼';
    }
}

/* ═══════════════════════════════════════════════════════════
   PRICE LOADING & DISPLAY
═══════════════════════════════════════════════════════════ */

/** Helper: average min_price across servers that have listings */
function calcAvgPrice(servers) {
    const withPrice = servers.filter(s => s.hasPrice);
    if (withPrice.length === 0) return 0;
    return Math.floor(withPrice.reduce((sum, s) => sum + s.min_price, 0) / withPrice.length);
}

async function loadPrices(item, tabId) {
    const el = document.getElementById(`serverList-${tabId}`);
    if (el) el.innerHTML = '<div class="loading">Loading prices...</div>';

    const cacheKey = `${item.id}_${state.selectedServers.join(',')}`;
    if (state.priceCache[cacheKey]) {
        displayPrices(state.priceCache[cacheKey], tabId);
        return true;
    }

    if (typeof USE_CACHE_DATA !== 'undefined' && USE_CACHE_DATA && typeof getCachePricesForItem === 'function') {
        const prices = getCachePricesForItem(item.id, state.selectedServers);
        displayPrices(prices, tabId);
        return true;
    }
    if (typeof USE_PLACEHOLDER_DATA !== 'undefined' && USE_PLACEHOLDER_DATA && typeof getPlaceholderPrices === 'function') {
        const prices = getPlaceholderPrices(item.id, state.selectedServers);
        displayPrices(prices, tabId);
        return true;
    }

    try {
        const r = await fetch(`${API_BASE}/prices`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ item_id: item.id, server_ids: state.selectedServers })
        });
        const prices = await r.json();
        displayPrices(prices, tabId);
        return true;
    } catch (e) {
        console.error('[tabs] Error loading prices:', e);
        if (el) el.innerHTML = '<div class="empty-state-small"><div class="empty-state-small-icon">⚠️</div><p>Failed to load prices</p></div>';
        return false;
    }
}

/* ── Display prices ─────────────────────────────────────── */

function displayPrices(prices, tabId) {
    const tab = state.currentTabs.find(t => t.id === tabId);
    if (!tab) return;

    // Determine whether data is already enriched (from cache)
    const isEnriched = prices.length > 0 && prices[0].hasOwnProperty('server_name');
    let completeList;

    if (isEnriched) {
        completeList = prices;
    } else {
        // Raw API data → enrich with server metadata
        const priceMap = {};
        prices.forEach(p => { priceMap[String(p.connected_realm_id)] = p; });

        let serverIds = state.tempSelectedServers?.length
            ? state.tempSelectedServers
            : state.selectedServers.flatMap(crid =>
                state.servers.filter(s => s.connected_realm_id === crid).map(s => s.id));

        completeList = serverIds.map(sid => {
            const srv = state.servers.find(s => s.id === sid);
            if (!srv) return null;
            const pd = priceMap[String(srv.connected_realm_id)];
            return {
                server_id: sid,
                connected_realm_id: srv.connected_realm_id,
                server_name: srv.name,
                min_price: pd?.min_price ?? null,
                max_price: pd?.max_price ?? null,
                avg_price: pd?.avg_price ?? null,
                listings_count: pd?.listings_count ?? 0,
                hasPrice: !!(pd && pd.min_price != null)
            };
        }).filter(Boolean);
    }

    // Stats (only servers with prices)
    const withPrices = completeList.filter(s => s.hasPrice);
    if (withPrices.length === 0) {
        const el = document.getElementById(`serverList-${tabId}`);
        if (el) el.innerHTML = '<div class="empty-state-small"><div class="empty-state-small-icon">📭</div><p>No listings found on any selected server</p></div>';
        return;
    }

    const allPrices  = withPrices.map(s => s.min_price);
    const minPrice   = Math.min(...allPrices);
    const maxPrice   = Math.max(...allPrices);
    const avgPrice   = Math.floor(allPrices.reduce((a, b) => a + b, 0) / allPrices.length);
    const profitPct  = minPrice > 0 ? ((maxPrice - minPrice) / minPrice * 100).toFixed(1) : 0;

    // Add difference % to each entry
    const enriched = completeList.map(s => {
        if (s.hasPrice) {
            return { ...s, difference: parseFloat(((s.min_price - avgPrice) / avgPrice * 100).toFixed(1)) };
        }
        return s;
    });

    // Cache enriched data
    const cacheKey = `${tab.item.id}_${state.selectedServers.join(',')}`;
    state.priceCache[cacheKey] = enriched;
    saveToLocalStorage();

    // Update stat displays
    const set = (id, html) => { const e = document.getElementById(id); if (e) e.innerHTML = html; };
    set(`minPrice-${tabId}`,   formatGold(minPrice));
    set(`maxPrice-${tabId}`,   formatGold(maxPrice));
    set(`avgPrice-${tabId}`,   formatGold(avgPrice));
    set(`profitRate-${tabId}`, `<span class="profit-percent">${profitPct}%</span>`);

    // Sort & filter
    let sorted = [...applySorting(withPrices, tabId), ...completeList.filter(s => !s.hasPrice)];

    if (!state.showNeutralServers) {
        const thr = state.profitThreshold || 15;
        sorted = sorted.filter(p => {
            if (!p.hasPrice) return false;
            return Math.abs((p.min_price - avgPrice) / avgPrice * 100) >= thr;
        });
    }

    updateSortIndicators(tabId);
    renderServerRows(sorted, tabId, tab, avgPrice);
}

/* ── Server row rendering ───────────────────────────────── */

function renderServerRows(sortedPrices, tabId, tab, avgPrice) {
    const el = document.getElementById(`serverList-${tabId}`);
    if (!el) return;

    const rowH = state.serverRowHeight || 70;
    const { scale, gap } = computeRowScale(rowH);
    const gridCols = buildGridColumns(rowH);
    const compact = rowH < 40;
    const { showSafePrice, showDifferenceColumn } = getEffectiveColumnFlags();

    // Text uses a separate, less aggressive scale so it stays readable.
    // Minimum text scale 0.78 → 0.95 * 0.78 ≈ 0.74rem ≈ 11.8px
    const txtScale = Math.max(0.78, scale);

    const pad   = `${(0.7 * scale).toFixed(2)}rem ${(1.2 * scale).toFixed(2)}rem`;
    const btnPd = `${(0.4 * scale).toFixed(2)}rem ${(1.0 * scale).toFixed(2)}rem`;
    const btnFs = `${Math.max(0.7, 0.85 * scale).toFixed(2)}rem`;
    const txtFs = `${(0.95 * txtScale).toFixed(2)}rem`;
    const btnBr = `${Math.max(3, Math.round(8 * scale))}px`;
    const btnWp = `${(0.4 * scale).toFixed(2)}rem`;
    const gapV  = `${gap}rem`;
    const btnLh = 'line-height:1;';

    const showBulk = getEffectiveColumnFlags().showBulkPurchase;

    el.innerHTML = sortedPrices.map(p => {
        const baseStyle = `grid-template-columns:${gridCols};height:${rowH}px;padding:${pad};margin-bottom:${gapV};`;

        if (!p.hasPrice || p.min_price == null) {
            return `<div class="server-row no-listing" style="${baseStyle}">
                <div class="server-name" style="font-size:${txtFs};" title="${p.server_name}">${p.server_name}</div>
                <div class="server-price" style="font-size:${txtFs};"><div class="price-inner-container"><span style="color:var(--text-muted);font-style:italic;">No listings</span></div></div>
                ${showSafePrice ? `<div class="server-price" style="font-size:${txtFs};"><div class="price-inner-container"><span style="color:var(--text-muted);font-style:italic;">No listings</span></div></div>` : ''}
                ${showDifferenceColumn ? `<div class="server-difference" style="font-size:${txtFs};">-</div>` : ''}
                ${compact ? '' : `<div style="display:flex;justify-content:flex-end;align-items:center;gap:0.25rem;padding-right:${btnWp};">
                    <button class="btn buy-btn" disabled style="opacity:0.3;padding:${btnPd};font-size:${btnFs};border-radius:${btnBr};${btnLh}">BUY</button>
                </div>`}
            </div>`;
        }

        const safePrice = Math.floor(p.min_price * (1 + state.safePricePercent / 100));
        const diffPct   = ((p.min_price - avgPrice) / avgPrice * 100).toFixed(1);
        const threshold = state.profitThreshold || 15;
        const rowClass  = diffPct < -threshold ? 'profitable' : diffPct > threshold ? 'unprofitable' : '';

        const bulkHtml = showBulk && !compact ? `<div class="bulk-qty-input" style="margin-right:0.25rem;">
                <button class="bulk-qty-btn bulk-qty-dec" onclick="adjustBulkQty(${p.server_id}, -1, event)"><img src="assets/arrowleft.svg" class="bulk-arrow" alt=""></button>
                <span class="bulk-qty-value" id="bulkQty-${p.server_id}">1</span>
                <button class="bulk-qty-btn bulk-qty-inc" onclick="adjustBulkQty(${p.server_id}, 1, event)"><img src="assets/arrowright.svg" class="bulk-arrow" alt=""></button>
            </div>` : '';

        const actionsHtml = compact ? '' : `<div style="display:flex;justify-content:flex-end;align-items:center;padding-right:${btnWp};">
                ${bulkHtml}
                <button class="btn buy-btn" style="padding:${btnPd};font-size:${btnFs};border-radius:${btnBr};${btnLh}" onclick="buyBulk(${tab.item.id},${p.server_id},${p.min_price})">BUY</button>
            </div>`;

        return `<div class="server-row ${rowClass}" style="${baseStyle}">
            <div class="server-name" style="font-size:${txtFs};" title="${p.server_name}">${p.server_name}</div>
            <div class="server-price" style="font-size:${txtFs};"><div class="price-inner-container">${formatGold(p.min_price)}</div></div>
            ${showSafePrice ? `<div class="server-price" style="font-size:${txtFs};"><div class="price-inner-container">${formatGold(safePrice)}</div></div>` : ''}
            ${showDifferenceColumn ? `<div class="server-difference ${diffPct >= 0 ? 'difference-positive' : 'difference-negative'}" style="font-size:${txtFs};">${diffPct >= 0 ? '+' : ''}${diffPct}%</div>` : ''}
            ${actionsHtml}
        </div>`;
    }).join('');
}

/**
 * Compute a UI scale factor and gap for the given row height.
 * The scale is derived so that content (padding + button) always
 * fits inside the row.  At 70px (default) scale = 1.
 * @returns {{scale:number, gap:number}}
 */
function computeRowScale(rowH) {
    // scale = rowH / 70 gives a linear mapping where 70px → 1.0
    // Clamp between 0.40 (≈28px) and 1.5 (≈105px)
    const scale = Math.max(0.40, Math.min(1.5, rowH / 70));

    let gap;
    if (rowH < 50) {
        const reduction = Math.floor((50 - rowH) / 5) * 0.0625;
        gap = Math.max(0.15, 0.7 - reduction);
    } else {
        gap = 0.7;
    }
    return { scale, gap };
}

/* ── Bulk purchase helpers ──────────────────────────────── */

function adjustBulkQty(serverId, delta, event) {
    if (event) event.stopPropagation();
    const el = document.getElementById(`bulkQty-${serverId}`);
    if (!el) return;
    let val = parseInt(el.textContent) || 1;
    val = Math.max(1, val + delta);
    el.textContent = val;
}

function buyBulk(itemId, serverId, price) {
    const el = document.getElementById(`bulkQty-${serverId}`);
    const qty = el ? parseInt(el.textContent) || 1 : 1;
    for (let i = 0; i < qty; i++) {
        window.addToShoppingList(itemId, serverId, price);
    }
}

/* Refresh logic moved to js/modules/refresh.js */
