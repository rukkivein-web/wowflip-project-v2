/* ═══════════════════════════════════════════════════════════
   EXPLORER.JS - Item Explorer Page
   
   Item Explore List with filters, LIST/BUY buttons.
   Shares tabs with TRACKER. Placeholder data until API.
═══════════════════════════════════════════════════════════ */

/* ── Placeholder data ──────────────────────────────────── */

const EXPLORER_PLACEHOLDER_ITEMS = [
    { id: 190324, name: 'Dreaming Glory', level: 70, quality: 'UNCOMMON', media_id: 415599, expansion: 'dragonflight', itemType: 'tradegoods', minPrice: 12500, avgPrice: 13200, dailyRate: 450 },
    { id: 190328, name: 'Hochenblume', level: 70, quality: 'UNCOMMON', media_id: 415600, expansion: 'dragonflight', itemType: 'tradegoods', minPrice: 8300, avgPrice: 9100, dailyRate: 320 },
    { id: 191467, name: 'Resilient Leather', level: 70, quality: 'RARE', media_id: 415601, expansion: 'dragonflight', itemType: 'tradegoods', minPrice: 45000, avgPrice: 48000, dailyRate: 180 },
    { id: 193208, name: 'Spark of Ingenuity', level: 70, quality: 'EPIC', media_id: 415602, expansion: 'dragonflight', itemType: 'tradegoods', minPrice: 250000, avgPrice: 265000, dailyRate: 12 },
    { id: 173204, name: 'Lightless Silk', level: 60, quality: 'RARE', media_id: 415603, expansion: 'shadowlands', itemType: 'tradegoods', minPrice: 12000, avgPrice: 13500, dailyRate: 95 },
    { id: 172230, name: 'Soul Dust', level: 60, quality: 'COMMON', media_id: 415604, expansion: 'shadowlands', itemType: 'tradegoods', minPrice: 450, avgPrice: 520, dailyRate: 1200 },
    { id: 124439, name: 'Wild Steelbloom', level: 50, quality: 'UNCOMMON', media_id: 415605, expansion: 'bfa', itemType: 'tradegoods', minPrice: 890, avgPrice: 950, dailyRate: 340 },
    { id: 124118, name: 'Murlock Scale', level: 45, quality: 'COMMON', media_id: 415606, expansion: 'legion', itemType: 'tradegoods', minPrice: 120, avgPrice: 150, dailyRate: 890 }
];

/* ── Filter & render ───────────────────────────────────── */

/** Format min price input: add . every 3 digits (e.g. 1000000 → 1.000.000) */
function formatExplorerMinPriceInput() {
    const el = document.getElementById('explorerMinPriceFilter');
    if (!el) return;
    const raw = el.value.replace(/[^0-9]/g, '');
    el.value = raw ? raw.replace(/\B(?=(\d{3})+(?!\d))/g, '.') : '';
}

function applyExplorerFilters() {
    const raw = (document.getElementById('explorerMinPriceFilter')?.value || '').replace(/\./g, '');
    const minPrice = parseInt(raw, 10) || 0;
    const dailyRate = parseInt(document.getElementById('explorerDailyRateFilter')?.value || 0) || 0;
    const expansion = document.getElementById('explorerExpansionFilter')?.value || '';
    const itemType = document.getElementById('explorerItemTypeFilter')?.value || '';
    state.explorerFilters = { minPrice, dailyRate, expansion, itemType };
    updateExplorerFilterGrid();
    renderItemExploreList();
}

const EXPANSION_LABELS = { '': 'All', dragonflight: 'Dragonflight', shadowlands: 'Shadowlands', bfa: 'Battle for Azeroth', legion: 'Legion' };
const ITEM_TYPE_LABELS = { '': 'All', armor: 'Armor', weapon: 'Weapon', battlepet: 'Battle Pet', consumable: 'Consumable', tradegoods: 'Trade Goods' };

function updateExplorerFilterGrid() {
    const { minPrice: stateMinPrice, dailyRate, expansion, itemType } = state.explorerFilters || {};
    const minEl = document.getElementById('explorerFilterMinPrice');
    const dailyEl = document.getElementById('explorerFilterDailyRate');
    const expEl = document.getElementById('explorerFilterExpansion');
    const typesEl = document.getElementById('explorerFilterTypes');
    /* MIN PRICE: show filter input value (what user entered), not list item min price */
    const raw = (document.getElementById('explorerMinPriceFilter')?.value || '').replace(/\./g, '');
    const minPriceFromInput = parseInt(raw, 10) || 0;
    const minPriceToShow = minPriceFromInput || stateMinPrice || 0;
    if (minEl) minEl.innerHTML = minPriceToShow > 0 ? (typeof formatGold === 'function' ? formatGold(minPriceToShow) : String(minPriceToShow)) : '-';
    if (dailyEl) dailyEl.textContent = dailyRate > 0 ? String(dailyRate) : 'All';
    if (expEl) expEl.textContent = EXPANSION_LABELS[expansion] || expansion || 'All';
    if (typesEl) typesEl.textContent = ITEM_TYPE_LABELS[itemType] || itemType || 'All';
}

function getFilteredExplorerItems() {
    const { minPrice = 0, dailyRate = 0, expansion = '', itemType = '' } = state.explorerFilters || {};
    const source = ((typeof USE_CACHE_DATA !== 'undefined' && USE_CACHE_DATA) || (typeof USE_PLACEHOLDER_DATA !== 'undefined' && USE_PLACEHOLDER_DATA)) && state.items?.length > 0 ? state.items : EXPLORER_PLACEHOLDER_ITEMS;
    let items = source.filter(item => {
        if (minPrice > 0 && (item.minPrice || 0) < minPrice) return false;
        if (dailyRate > 0 && (item.dailyRate || 0) < dailyRate) return false;
        if (expansion && item.expansion !== expansion) return false;
        if (itemType && item.itemType !== itemType) return false;
        return true;
    });

    // Apply sorting
    const cfg = state.explorerSortConfig;
    if (cfg && cfg.column) {
        items = [...items].sort((a, b) => {
            let valA, valB;
            switch (cfg.column) {
                case 'name':
                    valA = (a.name || '').toLowerCase();
                    valB = (b.name || '').toLowerCase();
                    return cfg.direction === 'asc' ? valA.localeCompare(valB) : valB.localeCompare(valA);
                case 'minPrice':
                    valA = a.minPrice ?? 0; valB = b.minPrice ?? 0; break;
                case 'maxPrice':
                    valA = (a.avgPrice ? a.avgPrice * 1.1 : a.minPrice) ?? 0;
                    valB = (b.avgPrice ? b.avgPrice * 1.1 : b.minPrice) ?? 0; break;
                case 'avgPrice':
                    valA = a.avgPrice ?? 0; valB = b.avgPrice ?? 0; break;
                case 'profit':
                    valA = (a.avgPrice && a.minPrice) ? (a.avgPrice - a.minPrice) / a.avgPrice * 100 : 0;
                    valB = (b.avgPrice && b.minPrice) ? (b.avgPrice - b.minPrice) / b.avgPrice * 100 : 0; break;
                case 'dailyRate':
                    valA = a.dailyRate ?? 0; valB = b.dailyRate ?? 0; break;
                default: return 0;
            }
            return cfg.direction === 'asc' ? valA - valB : valB - valA;
        });
    }

    return items;
}

/** Format price for explorer rows - uses global formatGold (expects copper) with coin icon */
function formatExplorerGold(value) {
    if (value == null || isNaN(value)) return '-';
    return typeof formatGold === 'function' ? formatGold(Math.floor(value)) : String(Math.floor(value));
}

/** Sort explorer list by column */
function sortExplorerList(column) {
    if (!state.explorerSortConfig) state.explorerSortConfig = { column: null, direction: 'asc' };
    const cfg = state.explorerSortConfig;
    cfg.direction = cfg.column === column ? (cfg.direction === 'asc' ? 'desc' : 'asc') : 'asc';
    cfg.column = column;
    saveToLocalStorage();
    renderItemExploreList();
}

/** Build explorer grid columns based on visible columns. Optional rowH for compact layouts (rowH<50). */
function buildExplorerGridColumns(rowH) {
    const showMax = state.explorerShowMaxPrice;
    const showAvg = state.explorerShowAvgPrice;
    const showProfit = state.explorerShowProfit;
    const compact = (rowH || 70) < 50;
    const hideActions = (rowH || 70) < 40;
    const itemMin = compact ? '70px' : '100px';
    const priceMin = compact ? '44px' : '58px';
    const rateMin = compact ? '36px' : '48px';
    const actMin = compact ? '40px' : '64px';
    let cols = `minmax(${itemMin}, 2.2fr)`; // ITEM (always)
    cols += ` minmax(${priceMin}, 1.2fr)`; // MIN PRICE (always)
    if (showMax) cols += ` minmax(${priceMin}, 1.2fr)`;
    if (showAvg) cols += ` minmax(${priceMin}, 1.2fr)`;
    if (showProfit) cols += ` minmax(44px, 0.45fr)`;
    cols += ` minmax(${rateMin}, 0.8fr)`; // DAILY RATE (always)
    if (!hideActions) cols += ` minmax(${actMin}, 1.3fr)`; // ACTIONS
    return cols;
}

function renderItemExploreList() {
    const container = document.getElementById('itemExploreList');
    if (!container) return;

    const rowH = state.serverRowHeight || 70;
    const hideActions = rowH < 40;
    // Update header visibility & grid
    const headerEl = document.getElementById('explorerListHeader');
    if (headerEl) {
        const gridCols = buildExplorerGridColumns(rowH);
        headerEl.style.gridTemplateColumns = gridCols;
        const actionsH = document.getElementById('explorerActionsHeader');
        if (actionsH) actionsH.style.display = hideActions ? 'none' : '';
        // Toggle column visibility in header
        const maxH = document.getElementById('explorerMaxHeader');
        const avgH = document.getElementById('explorerAvgHeader');
        const profitH = document.getElementById('explorerProfitHeader');
        if (maxH) maxH.style.display = state.explorerShowMaxPrice ? '' : 'none';
        if (avgH) avgH.style.display = state.explorerShowAvgPrice ? '' : 'none';
        if (profitH) profitH.style.display = state.explorerShowProfit ? '' : 'none';
        // Update sort indicators
        updateExplorerSortIndicators();
    }

    const items = getFilteredExplorerItems();
    const showIcon = state.explorerShowItemIcon && rowH >= 40;
    const { scale, gap } = typeof computeRowScale === 'function' ? computeRowScale(rowH) : { scale: 1, gap: 0.7 };
    const expScale = rowH < 50 ? Math.max(0.28, rowH / 70) : scale;
    const pad = `${(0.35 * expScale).toFixed(2)}rem ${(0.5 * expScale).toFixed(2)}rem`;
    /* Explorer buttons: daraltılmış, küçük yazı, yükseklik aynı */
    const expBtnPd = `${(0.4 * scale).toFixed(2)}rem ${(0.5 * scale).toFixed(2)}rem`;
    const expBtnFs = `${Math.max(0.62, 0.72 * scale).toFixed(2)}rem`;
    const btnBr = `${Math.max(3, Math.round(8 * scale))}px`;
    const btnLh = 'line-height:1;';
    const txtFs = '0.9rem';
    const iconSize = Math.max(12, Math.round(32 * expScale));
    const gapV = `${gap}rem`;
    const gridCols = buildExplorerGridColumns(rowH);
    const rowGap = `${Math.max(0.2, 0.4 * expScale)}rem`;
    const baseStyle = `grid-template-columns:${gridCols};height:${rowH}px;min-height:${rowH}px;padding:${pad};margin-bottom:${gapV};gap:${rowGap};`;

    if (items.length === 0) {
        container.innerHTML = '<div class="empty-state-small"><div class="empty-state-small-icon">📋</div><p>No items match filters</p></div>';
        return;
    }

    container.innerHTML = items.map(item => {
        const qColor = qualityColors[item.quality] || '#ffffff';
        const iconUrl = showIcon && item.media_id ? getCachedIconUrl(item.media_id) : null;
        const iconHtml = showIcon
            ? (iconUrl
                ? `<span class="item-explore-icon" style="width:${iconSize}px;height:${iconSize}px;min-width:${Math.min(iconSize, 16)}px;min-height:${Math.min(iconSize, 16)}px;border:1px solid ${qColor}"><img src="${iconUrl}" alt="" class="item-explore-icon-img" onerror="this.parentElement.innerHTML='?'"></span>`
                : `<span class="item-explore-icon item-explore-icon-placeholder" style="width:${iconSize}px;height:${iconSize}px;min-width:${Math.min(iconSize, 16)}px;min-height:${Math.min(iconSize, 16)}px;border:1px solid ${qColor}" data-explorer-item-id="${item.id}" data-explorer-media-id="${item.media_id || ''}"></span>`)
            : '';
        const maxPrice = item.avgPrice ? Math.floor(item.avgPrice * 1.1) : item.minPrice;
        const profitPct = (item.avgPrice && item.minPrice) ? (((item.avgPrice - item.minPrice) / item.avgPrice * 100).toFixed(1) + '%') : '-';
        const profitClass = (item.avgPrice && item.minPrice) ? (item.avgPrice > item.minPrice ? 'profit-positive' : 'profit-negative') : '';
        const compactAttr = rowH < 50 ? ' data-compact="1"' : '';
        return `<div class="item-explore-row"${compactAttr} data-item-id="${item.id}" style="${baseStyle}" onclick="explorerRowClick(${item.id}, event)" onauxclick="explorerRowAuxClick(${item.id}, event)">
            <div class="item-explore-open-bar" onclick="explorerOpenFromBar(${item.id}); event.stopPropagation();"></div>
            <div class="item-explore-name" style="font-size:${txtFs};" title="${item.name}">${iconHtml}<span class="item-explore-ilevel-badge">ILVL:${item.level || 0}</span><span class="item-explore-name-text">${item.name}</span></div>
            <div class="item-explore-price" style="font-size:${txtFs};"><div class="price-inner-container">${formatExplorerGold(item.minPrice)}</div></div>
            ${state.explorerShowMaxPrice ? `<div class="item-explore-price item-explore-max" style="font-size:${txtFs};"><div class="price-inner-container">${formatExplorerGold(maxPrice)}</div></div>` : ''}
            ${state.explorerShowAvgPrice ? `<div class="item-explore-price item-explore-avg" style="font-size:${txtFs};"><div class="price-inner-container">${formatExplorerGold(item.avgPrice)}</div></div>` : ''}
            ${state.explorerShowProfit ? `<div class="item-explore-profit item-explore-profit-col ${profitClass}" style="font-size:${txtFs};">${profitPct}</div>` : ''}
            <div class="item-explore-rate" style="font-size:${txtFs};">${item.dailyRate || 0}</div>
            ${hideActions ? '' : `<div class="item-explore-actions">
                ${state.explorerClickOpensNewTab ? '' : `<button class="btn explorer-btn-newtab" onclick="explorerAddToList(${item.id}); event.stopPropagation();" style="padding:${expBtnPd};font-size:${expBtnFs};border-radius:${btnBr};${btnLh}">TAB</button>`}
                <button class="btn explorer-btn-fastbuy" onclick="explorerBuyCheapest(${item.id}); event.stopPropagation();" style="padding:${expBtnPd};font-size:${expBtnFs};border-radius:${btnBr};${btnLh}">BUY</button>
            </div>`}
        </div>`;
    }).join('');

    items.forEach(item => {
        if (showIcon && item.media_id && !getCachedIconUrl(item.media_id)) {
            loadExplorerRowIconAsync(item.id, item.media_id);
        }
    });
}

function updateExplorerSortIndicators() {
    const cfg = state.explorerSortConfig;
    document.querySelectorAll('#explorerListHeader .explorer-sort-indicator').forEach(el => {
        el.textContent = '';
    });
    if (cfg?.column) {
        const el = document.getElementById(`explorer-sort-${cfg.column}`);
        if (el) el.textContent = cfg.direction === 'asc' ? '▲' : '▼';
    }
}

/* ── Row click: OPEN bar → tracker, rest → details ──────── */

function explorerOpenFromBar(itemId) {
    const item = (state.items?.find(i => i.id === itemId)) || EXPLORER_PLACEHOLDER_ITEMS.find(i => i.id === itemId);
    if (!item) return;
    if (state.explorerClickOpensNewTab) {
        explorerAddToList(itemId);
        return;
    }
    if (!state.items.find(i => i.id === itemId)) {
        state.items.push({ id: item.id, name: item.name, quality: item.quality, level: item.level, media_id: item.media_id ?? null });
    }
    const fullItem = state.items.find(i => i.id === itemId);
    if (typeof addTab === 'function') addTab(fullItem);
    state._fromExplorer = true;
    switchPage('trader');
}

function explorerRowClick(itemId, event) {
    if (event.button !== 0) return; /* left click only */
    if (event.target.closest('button')) return;
    if (event.target.closest('.item-explore-open-bar')) return;

    const item = (state.items?.find(i => i.id === itemId)) || EXPLORER_PLACEHOLDER_ITEMS.find(i => i.id === itemId);
    if (!item) return;

    if (state.explorerClickOpensNewTab) {
        explorerAddToList(itemId);
        return;
    }

    if (!state.items.find(i => i.id === itemId)) {
        state.items.push({ id: item.id, name: item.name, quality: item.quality, level: item.level, media_id: item.media_id ?? null });
    }
    const fullItem = state.items.find(i => i.id === itemId);
    if (typeof addTab === 'function') addTab(fullItem);
    state._fromExplorer = true;
    switchPage('trader');
}

function explorerRowAuxClick(itemId, event) {
    if (event.button !== 1) return; /* middle click only */
    event.preventDefault();
    const item = (state.items?.find(i => i.id === itemId)) || EXPLORER_PLACEHOLDER_ITEMS.find(i => i.id === itemId);
    if (!item) return;

    if (state.explorerClickOpensNewTab) {
        explorerAddToList(itemId);
        return;
    }

    if (!state.items.find(i => i.id === itemId)) {
        state.items.push({ id: item.id, name: item.name, quality: item.quality, level: item.level, media_id: item.media_id ?? null });
    }
    const fullItem = state.items.find(i => i.id === itemId);
    if (typeof addTab === 'function') addTab(fullItem);
    const tab = state.currentTabs.find(t => t.id === itemId);
    if (tab) tab._explorerAdded = true;
    state._fromExplorer = true;
    switchPage('trader');
}

/* ── Selection & showcase ──────────────────────────────── */

async function selectExplorerItem(itemId) {
    const item = (state.items?.find(i => i.id === itemId)) || EXPLORER_PLACEHOLDER_ITEMS.find(i => i.id === itemId);
    if (!item) return;

    state.explorerSelectedItem = item;

    const placeholder = document.getElementById('explorerPlaceholderIcon');
    const loadingEl = document.getElementById('explorerLoadingIndicator');
    if (placeholder) {
        placeholder.classList.add('loading');
        if (loadingEl) loadingEl.style.display = 'block';
    }

    // Simulate load
    await new Promise(r => setTimeout(r, 600));

    updateExplorerShowcase(item);
    renderItemExploreList();

    if (placeholder) {
        placeholder.classList.remove('loading');
        if (loadingEl) loadingEl.style.display = 'none';
    }
    if (item.media_id && !getCachedIconUrl(item.media_id) && typeof getItemIconUrl === 'function') {
        getItemIconUrl(item).then(() => updateExplorerShowcase(item));
    }
}

function explorerOpenSelected() {
    if (!state.explorerSelectedItem) return;
    const itemId = state.explorerSelectedItem.id;
    if (!state.items.find(i => i.id === itemId)) {
        state.items.push({
            id: state.explorerSelectedItem.id,
            name: state.explorerSelectedItem.name,
            quality: state.explorerSelectedItem.quality,
            level: state.explorerSelectedItem.level,
            media_id: state.explorerSelectedItem.media_id ?? null
        });
    }
    const fullItem = state.items.find(i => i.id === itemId);
    if (typeof addTab === 'function') addTab(fullItem);
    state._fromExplorer = true;
    switchPage('trader');
}

function updateExplorerShowcase(item) {
    const qColor = qualityColors[item.quality] || '#ffffff';
    const iconUrl = item.media_id ? getCachedIconUrl(item.media_id) : null;
    const iconEl = document.getElementById('explorerPlaceholderIcon');
    if (iconEl) {
        const iconStyle = `border-color:${qColor};box-shadow:0 0 12px ${qColor}40, 0 4px 16px rgba(0,0,0,0.8);`;
        const fallbackSvg = `<svg width="40" height="40" viewBox="0 0 24 24" fill="#6b7280"><path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zM9 17H7v-7h2v7zm4 0h-2V7h2v10zm4 0h-2v-4h2v4z"/></svg>`;
        const iconContent = iconUrl
            ? `<img src="${iconUrl}" alt="" class="item-icon-large" style="${iconStyle}" onerror="this.style.display='none';this.nextElementSibling.style.display='flex'"><div class="placeholder-icon-large" style="display:none;${iconStyle}">${fallbackSvg}</div>`
            : `<div class="placeholder-icon-large" style="${iconStyle}">${fallbackSvg}</div>`;
        iconEl.innerHTML = `<div class="explorer-loading-indicator" id="explorerLoadingIndicator" style="display:none"></div>${iconContent}`;
    }
    const nameEl = document.getElementById('explorerItemName');
    if (nameEl) {
        nameEl.textContent = item.name;
        nameEl.style.color = qColor;
        nameEl.classList.remove('placeholder-name');
    }
    const statsEl = document.getElementById('explorerItemStats');
    if (statsEl) statsEl.innerHTML = `<span class="item-stat">ID: ${item.id}</span><span class="item-stat">RANK: ${item.quality || 'COMMON'}</span><span class="item-stat">ILEVEL: ${item.level || 'N/A'}</span>`;
    const minEl = document.getElementById('explorerMinPrice');
    const maxEl = document.getElementById('explorerMaxPrice');
    const avgEl = document.getElementById('explorerAvgPrice');
    const profitEl = document.getElementById('explorerProfitRate');
    if (minEl) minEl.innerHTML = formatExplorerGold(item.minPrice);
    if (maxEl) maxEl.innerHTML = formatExplorerGold(item.avgPrice ? item.avgPrice * 1.1 : item.minPrice);
    if (avgEl) avgEl.innerHTML = formatExplorerGold(item.avgPrice);
    if (profitEl) profitEl.textContent = item.avgPrice ? (((item.avgPrice - item.minPrice) / item.avgPrice * 100).toFixed(0) + '%') : '-';
}

function resetExplorerShowcase() {
    const iconEl = document.getElementById('explorerPlaceholderIcon');
    if (iconEl) {
        const fallbackSvg = `<svg width="40" height="40" viewBox="0 0 24 24" fill="#6b7280"><path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zM9 17H7v-7h2v7zm4 0h-2V7h2v10zm4 0h-2v-4h2v4z"/></svg>`;
        iconEl.innerHTML = `<div class="explorer-loading-indicator" id="explorerLoadingIndicator"></div><div class="placeholder-icon-large" style="border-color:rgba(255,255,255,0.1);box-shadow:0 0 12px rgba(255,255,255,0.05), 0 4px 16px rgba(0,0,0,0.8);">${fallbackSvg}</div>`;
    }
    const nameEl = document.getElementById('explorerItemName');
    if (nameEl) {
        nameEl.textContent = 'Select an item';
        nameEl.classList.add('placeholder-name');
    }
    const statsEl = document.getElementById('explorerItemStats');
    if (statsEl) statsEl.innerHTML = '<span class="item-stat">ID: -</span><span class="item-stat">RANK: -</span><span class="item-stat">ILEVEL: -</span>';
    ['explorerMinPrice','explorerMaxPrice','explorerAvgPrice','explorerProfitRate'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.textContent = '-';
    });
}

/* ── LIST & BUY ────────────────────────────────────────── */

function explorerAddToList(itemId) {
    const item = EXPLORER_PLACEHOLDER_ITEMS.find(i => i.id === itemId) || state.items?.find(i => i.id === itemId);
    if (!item) return;
    if (!state.items.find(i => i.id === itemId)) {
        state.items.push({ id: item.id, name: item.name, quality: item.quality, level: item.level, media_id: item.media_id ?? null });
    }
    const fullItem = state.items.find(i => i.id === itemId);
    if (typeof addTab === 'function') addTab(fullItem);
    // Mark tab as explorer-added (green frame)
    const tab = state.currentTabs.find(t => t.id === itemId);
    if (tab) tab._explorerAdded = true;
    // Stay on explorer page, re-render tabs to show green frame
    if (typeof renderExplorerTabs === 'function') renderExplorerTabs();
    if (typeof renderTabs === 'function') renderTabs();
}

function explorerBuyCheapest(itemId) {
    const item = (state.items?.find(i => i.id === itemId)) || EXPLORER_PLACEHOLDER_ITEMS.find(i => i.id === itemId);
    if (!item) return;
    if (state.servers.length === 0) {
        alert('Select servers first');
        return;
    }
    if (!state.items.find(i => i.id === itemId)) {
        state.items.push({ id: item.id, name: item.name, quality: item.quality, media_id: item.media_id ?? null });
    }
    const server = state.servers[0];
    if (typeof addToShoppingList === 'function') {
        addToShoppingList(item.id, server.id, item.minPrice);
    }
}

/* ── Tabs (shared with TRACKER) ────────────────────────── */

function renderExplorerTabs() {
    const container = document.getElementById('itemTabsExplorer');
    if (!container) return;
    if (state.currentTabs.length === 0) {
        container.innerHTML = '';
        return;
    }
    const count = state.currentTabs.length;
    const maxW = count < 10 ? Math.floor(100 / count) : 10;
    container.innerHTML = state.currentTabs.map(tab => {
        const qColor = qualityColors[tab.item?.quality] || '#ffffff';
        const isExplorerAdded = tab._explorerAdded ? true : false;
        const borderColor = isExplorerAdded ? 'var(--success)' : qColor;
        const tabGlow = isExplorerAdded ? `border-color:var(--success);box-shadow:0 0 6px var(--success), 0 0 14px rgba(16,185,129,0.45);` : '';
        const boxShadow = isExplorerAdded ? '0 0 8px var(--success), 0 0 16px rgba(16,185,129,0.5)' : `0 0 4px ${qColor}40`;
        const iconUrl = getCachedIconUrl(tab.item?.media_id);
        const iconContent = iconUrl ? `<img src="${iconUrl}" alt="" class="tab-icon-img" onerror="this.style.display='none';">` : `<span data-tab-item-id="${tab.item?.id || ''}"></span>`;
        return `<button class="tab${isExplorerAdded ? ' explorer-added' : ''}" onclick="explorerTabClick(${tab.id})" style="max-width:${maxW}%;${tabGlow}" title="${tab.item?.name || ''}">
            <span class="tab-close" onclick="removeTab(${tab.id}, event)">×</span>
            <span class="tab-icon" style="border-color:${borderColor};box-shadow:${boxShadow};">${iconContent}</span>
            <span class="tab-label">${(tab.item?.name || '').toUpperCase()}</span>
        </button>`;
    }).join('');

    state.currentTabs.forEach(tab => {
        if (tab.item?.media_id && !getCachedIconUrl(tab.item.media_id)) {
            loadTabIconAsync(tab.item.id, tab.item.media_id);
        }
    });
}

/** Click a tab in explorer mode → switch to tracker page with that tab active */
function explorerTabClick(tabId) {
    state.activeTabId = tabId;
    state._fromExplorer = true;
    switchPage('trader');
}

/** Back to explorer from tracker (when came from explorer via OPEN) */
function backToExplorer(event) {
    if (event) event.stopPropagation();
    state._fromExplorer = false;
    switchPage('explorer');
}

function renderExplorerContent() {
    if (state.currentPage !== 'explorer') return;
    renderExplorerTabs();
    renderItemExploreList();
    if (typeof updateExplorerFilterGrid === 'function') updateExplorerFilterGrid();
}

/* ── Responsive column hiding for explorer ────────────── */

/** Explorer columns auto-hide priority: fast buy > avg price > max price > profit > daily rate */
function applyExplorerResponsive() {
    const width = window.innerWidth;
    // Thresholds for hiding columns (smallest first to hide)
    const hideOrder = [
        { key: 'explorerShowProfit', threshold: 1600 },
        { key: 'explorerShowMaxPrice', threshold: 1500 },
        { key: 'explorerShowAvgPrice', threshold: 1400 }
    ];
    
    let changed = false;
    hideOrder.forEach(({ key, threshold }) => {
        if (width < threshold) {
            if (!state._responsiveOverrides[key]) {
                state._responsiveOverrides[key] = state[key]; // save original
                state[key] = false;
                changed = true;
            }
        } else {
            if (state._responsiveOverrides[key] !== undefined) {
                state[key] = state._responsiveOverrides[key]; // restore original
                delete state._responsiveOverrides[key];
                changed = true;
            }
        }
    });
    
    if (changed && state.currentPage === 'explorer') {
        renderItemExploreList();
    }
}
