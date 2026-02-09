/* ═══════════════════════════════════════════════════════════
   SETTINGS.JS - Settings Modal & Cache Management
   
   Opens the settings modal, saves user preferences,
   handles live preview of server-row height, and provides
   cache / tab clearing actions.
═══════════════════════════════════════════════════════════ */

/* ── Open modal (pre-fill form from state) ──────────────── */

function openSettingsModal() {
    const setVal = (id, v) => { const el = document.getElementById(id); if (el) el.value   = v; };
    const setChk = (id, v) => { const el = document.getElementById(id); if (el) el.checked = v; };

    setChk('explorerShowItemIcon', state.explorerShowItemIcon);
    setChk('explorerShowAvgPrice',  state.explorerShowAvgPrice);
    setChk('explorerShowMaxPrice',  state.explorerShowMaxPrice);
    setChk('explorerShowProfit',   state.explorerShowProfit);
    setChk('explorerClickOpensNewTab', state.explorerClickOpensNewTab);
    setVal('safePricePercent',    state.safePricePercent);
    setChk('showSafePrice',       state.showSafePrice);
    setChk('showDifferenceColumn', state.showDifferenceColumn);
    setChk('showNeutralServers',  state.showNeutralServers);
    setChk('showBulkPurchase',    state.showBulkPurchase);
    setChk('pricesInKFormat',     state.pricesInKFormat);
    setVal('profitThreshold',     state.profitThreshold);
    setVal('serverRowHeight',     state.serverRowHeight || 70);
    updateRowHeightPreview();

    // Reset to first tab
    switchSettingsTab('explorer');

    openModal('settingsModal');
}

/* ── Row-height live preview ────────────────────────────── */

function updateRowHeightPreview() {
    const slider = document.getElementById('serverRowHeight');
    if (!slider) return;
    const value = parseInt(slider.value);
    const label = document.getElementById('rowHeightValue');
    if (label) label.textContent = value + 'px';

    const { scale } = typeof computeRowScale === 'function'
        ? computeRowScale(value)
        : { scale: 1 };
    const txtScale = Math.max(0.78, scale);
    const textFs = `${(0.95 * txtScale).toFixed(2)}rem`;
    const btnPd = `${(0.4 * scale).toFixed(2)}rem ${(1.0 * scale).toFixed(2)}rem`;
    const btnFs = `${Math.max(0.7, 0.85 * scale).toFixed(2)}rem`;
    const btnBr = `${Math.max(3, Math.round(8 * scale))}px`;

    const previewRow    = document.querySelector('.preview-row');
    const previewServer = previewRow?.querySelector('.preview-server');
    const previewPrice  = previewRow?.querySelector('.preview-price');
    const previewBuy    = previewRow?.querySelector('.preview-buy-btn');
    const previewIconWrap = previewRow?.querySelector('.preview-icon');
    const previewIcon   = previewRow?.querySelector('.preview-icon-img');
    const compact = value < 40;
    if (previewRow) {
        previewRow.style.height = value + 'px';
        previewRow.style.gridTemplateColumns = compact ? '2fr 1.2fr' : 'auto 2fr 1.2fr auto';
    }
    if (previewIconWrap) previewIconWrap.style.display = compact ? 'none' : '';
    if (previewBuy)    previewBuy.style.display = compact ? 'none' : '';
    if (previewServer) previewServer.style.fontSize = textFs;
    if (previewPrice)  previewPrice.style.fontSize  = textFs;
    if (previewBuy) {
        previewBuy.style.padding = btnPd;
        previewBuy.style.fontSize = btnFs;
        previewBuy.style.borderRadius = btnBr;
    }
    const iconBoxSize = Math.max(20, Math.round(32 * scale));
    const iconSize = Math.max(14, Math.round(iconBoxSize * 0.9)); /* 10% smaller */
    if (previewIconWrap) {
        previewIconWrap.style.width = iconBoxSize + 'px';
        previewIconWrap.style.height = iconBoxSize + 'px';
        previewIconWrap.style.minWidth = iconBoxSize + 'px';
        previewIconWrap.style.minHeight = iconBoxSize + 'px';
    }
    if (previewIcon) {
        previewIcon.style.width = iconSize + 'px';
        previewIcon.style.height = iconSize + 'px';
    }
}

/* ── Save all settings ──────────────────────────────────── */

function saveSettings() {
    const safePct = parseInt(document.getElementById('safePricePercent').value);
    const profThr = parseInt(document.getElementById('profitThreshold').value);
    const rowH    = parseInt(document.getElementById('serverRowHeight').value);

    if (isNaN(safePct) || safePct < 0) { alert('Safe Price % must be 0 or greater'); return; }
    if (isNaN(profThr) || profThr < 0) { alert('Profit Threshold % must be 0 or greater'); return; }

    state.safePricePercent    = safePct;
    state.showSafePrice       = document.getElementById('showSafePrice').checked;
    state.showDifferenceColumn = document.getElementById('showDifferenceColumn').checked;
    state.showNeutralServers  = document.getElementById('showNeutralServers').checked;
    state.showBulkPurchase    = document.getElementById('showBulkPurchase')?.checked ?? true;
    state.explorerShowProfit  = document.getElementById('explorerShowProfit')?.checked ?? true;
    state.explorerShowMaxPrice = document.getElementById('explorerShowMaxPrice')?.checked ?? true;
    state.explorerShowItemIcon = document.getElementById('explorerShowItemIcon')?.checked ?? true;
    state.explorerShowAvgPrice = document.getElementById('explorerShowAvgPrice')?.checked ?? true;
    state.explorerClickOpensNewTab = document.getElementById('explorerClickOpensNewTab')?.checked ?? false;
    state.profitThreshold     = profThr;
    state.serverRowHeight     = rowH;
    state.pricesInKFormat     = document.getElementById('pricesInKFormat')?.checked ?? false;
    saveToLocalStorage();

    applyServerRowHeight();
    reRenderActiveTab();
    if (state.currentPage === 'explorer' && typeof renderItemExploreList === 'function') renderItemExploreList();
    closeModal('settingsModal');
}

/* ── Individual live-save toggles (called from onchange) ── */

function saveSafePriceSettings() {
    state.showSafePrice = document.getElementById('showSafePrice').checked;
    saveToLocalStorage();
    reRenderActiveTab();
}

function saveDifferenceSettings() {
    state.showDifferenceColumn = document.getElementById('showDifferenceColumn').checked;
    saveToLocalStorage();
    reRenderActiveTab();
}

function saveExplorerShowIcon() {
    state.explorerShowItemIcon = document.getElementById('explorerShowItemIcon').checked;
    saveToLocalStorage();
    if (state.currentPage === 'explorer' && typeof renderItemExploreList === 'function') renderItemExploreList();
}

function saveExplorerShowAvgPrice() {
    state.explorerShowAvgPrice = document.getElementById('explorerShowAvgPrice').checked;
    saveToLocalStorage();
    if (state.currentPage === 'explorer' && typeof renderItemExploreList === 'function') renderItemExploreList();
}

function saveExplorerShowMaxPrice() {
    state.explorerShowMaxPrice = document.getElementById('explorerShowMaxPrice')?.checked ?? true;
    saveToLocalStorage();
    if (state.currentPage === 'explorer' && typeof renderItemExploreList === 'function') renderItemExploreList();
}

function saveExplorerShowProfit() {
    state.explorerShowProfit = document.getElementById('explorerShowProfit').checked;
    saveToLocalStorage();
    if (state.currentPage === 'explorer' && typeof renderItemExploreList === 'function') renderItemExploreList();
}

function saveExplorerClickOpensNewTab() {
    state.explorerClickOpensNewTab = document.getElementById('explorerClickOpensNewTab')?.checked ?? false;
    saveToLocalStorage();
    if (state.currentPage === 'explorer' && typeof renderItemExploreList === 'function') renderItemExploreList();
}

function saveNeutralServersSettings() {
    state.showNeutralServers = document.getElementById('showNeutralServers').checked;
    saveToLocalStorage();
    reRenderActiveTab();
}

function saveBulkPurchaseSettings() {
    state.showBulkPurchase = document.getElementById('showBulkPurchase')?.checked ?? true;
    saveToLocalStorage();
    reRenderActiveTab();
}

function savePricesInKFormat() {
    state.pricesInKFormat = document.getElementById('pricesInKFormat')?.checked ?? false;
    saveToLocalStorage();
    reRenderActiveTab();
    if (state.currentPage === 'explorer' && typeof renderItemExploreList === 'function') renderItemExploreList();
    renderInventory();
    renderShoppingList();
}

function saveSafePricePercent() {
    const v = parseInt(document.getElementById('safePricePercent').value);
    if (isNaN(v) || v < 0 || v > 100) { alert('Please enter a value between 0 and 100'); return; }

    state.safePricePercent = v;
    saveToLocalStorage();

    // Refresh all tabs from cache
    state.currentTabs.forEach(tab => {
        const key = `${tab.item.id}_${state.selectedServers.join(',')}`;
        if (state.priceCache[key]) displayPrices(state.priceCache[key], tab.id);
    });
    closeModal('settingsModal');
}

/* ── Apply row height to existing rows ──────────────────── */

function applyServerRowHeight() {
    const h = state.serverRowHeight || 70;
    const { gap } = typeof computeRowScale === 'function'
        ? computeRowScale(h)
        : { gap: 0.7 };

    document.querySelectorAll('.server-row, .item-explore-row').forEach(row => {
        row.style.height = h + 'px';
        row.style.minHeight = h + 'px';
        row.style.marginBottom = gap + 'rem';
    });
}

/* ── Cache / tab management ─────────────────────────────── */

function clearCache() {
    if (!confirm('This will clear all inventory, shopping list, price data, and icon cache. Server and item data will be preserved. Continue?')) return;

    state.inventory = {};
    state.shoppingList = {};
    state.priceCache = {};
    iconCache = {};
    saveToLocalStorage();
    saveIconCache();

    updateInventoryFilter();
    renderInventory();
    updateShoppingFilter();
    renderShoppingList();

    alert('Cache cleared successfully!');
}

function closeAllTabs() {
    if (state.currentTabs.length === 0) return;
    if (!confirm('This will close all open tabs. Continue?')) return;

    state.currentTabs = [];
    state.activeTabId = null;
    state.currentItem = null;
    state.sortConfig  = {};
    saveToLocalStorage();

    renderTabs();
    document.getElementById('tabContents').innerHTML = `
        <div class="empty-state">
            <div class="empty-state-icon">🔍</div>
            <p class="empty-state-text">Search for an item to get started</p>
        </div>`;

    closeModal('settingsModal');
}

/* ── Helper: re-render the currently active tab ─────────── */

function reRenderActiveTab() {
    if (state.activeTabId != null) switchToTab(state.activeTabId);
}