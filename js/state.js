/* ═══════════════════════════════════════════════════════════
   STATE.JS - Centralised Application State
   
   Holds the single mutable state object for the entire app.
   Provides load / save helpers that serialise to localStorage.
   
   IMPORTANT: This module must NOT touch the DOM.  DOM updates
   that reflect loaded state belong in init.js (or the module
   that owns the relevant UI).
═══════════════════════════════════════════════════════════ */

/** Master state – every module reads / writes through this object */
let state = {
    // Navigation
    currentPage: 'trader',

    // Data from API
    items: [],
    servers: [],

    // Server selection
    selectedServers: [],
    tempSelectedServers: [],

    // Current item & tabs
    currentItem: null,
    currentTabs: [],
    activeTabId: null,

    // Persistent collections
    inventory: {},
    shoppingList: {},
    priceCache: {},

    // Settings - Tracker
    safePricePercent: 20,
    showSafePrice: true,
    showDifferenceColumn: true,
    showNeutralServers: true,
    profitThreshold: 15,
    serverRowHeight: 70,
    showBulkPurchase: true,

    // Settings - Display
    pricesInKFormat: false,

    // Settings - Explorer
    explorerShowItemIcon: true,
    explorerShowAvgPrice: true,
    explorerShowMaxPrice: true,
    explorerShowProfit: true,
    explorerClickOpensNewTab: false,

    // Sort preferences
    sortConfig: {},
    explorerSortConfig: { column: null, direction: 'asc' },
    shoppingSortBy: 'date',
    inventorySortBy: 'date',

    // Explorer
    explorerSelectedItem: null,
    explorerFilters: { minPrice: 0, dailyRate: 0, expansion: '', itemType: '' },

    // Server region (EU / US)
    serverRegion: 'eu',

    // Sync mode
    syncMode: false,

    // Account (placeholder – will be loaded from account API)
    accountCredit: 0,

    // Drawer open/expanded state (persisted)
    drawerShoppingOpen: false,
    drawerShoppingExpanded: false,
    drawerInventoryOpen: false,
    drawerInventoryExpanded: false,

    // Responsive overrides (auto-hidden columns)
    _responsiveOverrides: {}
};

/* ── Persistence keys that are saved / loaded ────────────── */
const STORAGE_KEY = 'wowAHState';

const PERSISTED_KEYS = [
    'currentPage',
    'explorerShowItemIcon',
    'explorerShowAvgPrice',
    'explorerShowMaxPrice',
    'explorerShowProfit',
    'explorerClickOpensNewTab',
    'serverRegion',
    'selectedServers',
    'tempSelectedServers',
    'inventory',
    'shoppingList',
    'priceCache',
    'safePricePercent',
    'showSafePrice',
    'showDifferenceColumn',
    'showNeutralServers',
    'profitThreshold',
    'serverRowHeight',
    'showBulkPurchase',
    'pricesInKFormat',
    'shoppingSortBy',
    'inventorySortBy',
    'currentTabs',
    'activeTabId',
    'sortConfig',
    'explorerSortConfig',
    'syncMode',
    'drawerShoppingOpen',
    'drawerShoppingExpanded',
    'drawerInventoryOpen',
    'drawerInventoryExpanded'
];

/**
 * Load persisted state from localStorage into `state`.
 * Only overwrites keys that exist in the saved data.
 * Does NOT touch the DOM – call applyStateToDOM() separately.
 */
function loadFromLocalStorage() {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return;

    try {
        const parsed = JSON.parse(saved);

        // Restore each persisted key (fall back to current default)
        PERSISTED_KEYS.forEach(key => {
            if (parsed[key] !== undefined) {
                state[key] = parsed[key];
            }
        });

        // Legacy key migration: profitableThreshold -> profitThreshold
        if (parsed.profitableThreshold && !parsed.profitThreshold) {
            state.profitThreshold = parsed.profitableThreshold;
        }

        // Legacy migration: hideNeutralServers -> showNeutralServers (inverted)
        if (parsed.hideNeutralServers !== undefined && parsed.showNeutralServers === undefined) {
            state.showNeutralServers = !parsed.hideNeutralServers;
        }

        // Clear explorer green glow on page load
        if (state.currentTabs && Array.isArray(state.currentTabs)) {
            state.currentTabs.forEach(tab => { delete tab._explorerAdded; });
        }
    } catch (e) {
        console.error('[state] Error loading from localStorage:', e);
    }
}

/**
 * Persist the current state to localStorage.
 * Only the keys in PERSISTED_KEYS are written.
 */
function saveToLocalStorage() {
    try {
        const toSave = {};
        PERSISTED_KEYS.forEach(key => { toSave[key] = state[key]; });
        localStorage.setItem(STORAGE_KEY, JSON.stringify(toSave));
    } catch (e) {
        console.error('[state] Error saving to localStorage:', e);
    }
}

/**
 * Apply loaded state values to their matching DOM elements.
 * Call this AFTER the HTML templates have been injected.
 */
function applyStateToDOM() {
    const setVal  = (id, val) => { const el = document.getElementById(id); if (el) el.value   = val; };
    const setChk  = (id, val) => { const el = document.getElementById(id); if (el) el.checked = val; };

    setVal('safePricePercent', state.safePricePercent);
    setChk('showSafePrice',   state.showSafePrice);
    setChk('showDifferenceColumn', state.showDifferenceColumn);
    setChk('showNeutralServers', state.showNeutralServers);
    setVal('profitThreshold',  state.profitThreshold);
    setVal('shoppingSort',     state.shoppingSortBy);
    setVal('inventorySort',    state.inventorySortBy);
    setChk('explorerShowItemIcon', state.explorerShowItemIcon);
    setChk('explorerShowAvgPrice', state.explorerShowAvgPrice);
    setChk('explorerShowMaxPrice', state.explorerShowMaxPrice);
    setChk('explorerShowProfit',   state.explorerShowProfit);
    setChk('explorerClickOpensNewTab', state.explorerClickOpensNewTab);
    setChk('showBulkPurchase', state.showBulkPurchase);
    setChk('pricesInKFormat', state.pricesInKFormat);

    // Sync toggle
    const syncToggle = document.getElementById('syncToggle');
    if (syncToggle) syncToggle.checked = state.syncMode;
    updateSyncDisplay();
}
