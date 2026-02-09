/* ═══════════════════════════════════════════════════════════
   INIT.JS - Application Entry Point
   
   Bootstraps the app on DOMContentLoaded:
     1. Load persisted state + icon cache
     2. Fetch servers & items from API
     3. Reflect state into the DOM (settings, sort selects)
     4. Set up search, drawers, pages, tabs
     5. Show scrollbars after a short delay
═══════════════════════════════════════════════════════════ */

async function initializeApp() {
    console.log('Initializing app...');

    // 1. Restore persisted data
    loadFromLocalStorage();
    loadIconCache();

    // 2. Fetch server + item lists in parallel
    await Promise.all([loadServers(), loadItems()]);

    // 2a. Cache/Placeholder mode: varsayılan server seçimi (hiç seçili yoksa)
    const useLocalData = (typeof USE_CACHE_DATA !== 'undefined' && USE_CACHE_DATA) || (typeof USE_PLACEHOLDER_DATA !== 'undefined' && USE_PLACEHOLDER_DATA);
    if (useLocalData && state.servers.length > 0 && state.selectedServers.length === 0) {
        const priceRealmIds = [3391, 1084, 3674];
        const serverWithPrices = state.servers.find(s => priceRealmIds.includes(Number(s.connected_realm_id))) || state.servers[0];
        state.selectedServers = [serverWithPrices.connected_realm_id];
        const firstOfRealm = state.servers.find(s => s.connected_realm_id === serverWithPrices.connected_realm_id);
        state.tempSelectedServers = firstOfRealm ? [firstOfRealm.id] : [state.servers[0].id];
        saveToLocalStorage();
    }

    // 3. Reflect loaded state into form elements
    applyStateToDOM();

    // 4. Wire up search input listeners
    initializeSearchListeners();

    // 5. Restore active page (also sets header search/filters)
    switchPage(state.currentPage);

    // 5a. Refresh credit badge (placeholder – API’den gelecek)
    if (useLocalData) {
        state.accountCredit = 5;
    }
    if (typeof updateRefreshCreditBadge === 'function') updateRefreshCreditBadge();

    // 6. Position drawers below header & sync content-area push
    setDrawerPosition();
    if (typeof syncContentAreaPush === 'function') syncContentAreaPush();

    // 6b. Restore drawer open/expanded state (854px üstü – mobilde tam ekran drawer kullanılır)
    const isMobile = typeof window !== 'undefined' && window.innerWidth <= 854;
    if (!isMobile) {
        const shopDrawer = document.getElementById('drawerShopping');
        const invDrawer = document.getElementById('drawerInventory');
        const shopBtn = document.getElementById('toggleShopping');
        const invBtn = document.getElementById('toggleInventory');
        if (shopDrawer && state.drawerShoppingOpen) {
            shopDrawer.classList.add('open');
            if (shopBtn) shopBtn.classList.add('active');
            if (state.drawerShoppingExpanded) shopDrawer.classList.add('expanded');
        }
        if (invDrawer && state.drawerInventoryOpen) {
            invDrawer.classList.add('open');
            if (invBtn) invBtn.classList.add('active');
            if (state.drawerInventoryExpanded) invDrawer.classList.add('expanded');
        }
    }
    if (typeof syncContentAreaPush === 'function') syncContentAreaPush();
    let resizeTicking = false;
    window.addEventListener('resize', () => {
        setDrawerPosition();
        if (typeof syncContentAreaPush === 'function') syncContentAreaPush();
        if (!resizeTicking) {
            resizeTicking = true;
            requestAnimationFrame(() => {
                const tab = state.currentTabs.find(t => t.id === state.activeTabId);
                if (tab && typeof displayPrices === 'function') {
                    const cacheKey = `${tab.item.id}_${state.selectedServers.join(',')}`;
                    if (state.priceCache[cacheKey]) displayPrices(state.priceCache[cacheKey], state.activeTabId);
                }
                // Explorer responsive
                if (typeof applyExplorerResponsive === 'function' && state.currentPage === 'explorer') {
                    applyExplorerResponsive();
                }
                resizeTicking = false;
            });
        }
    });

    // 7. Rebuild temp server selection from saved connected_realm_ids
    if (state.tempSelectedServers.length === 0 && state.selectedServers.length > 0) {
        state.tempSelectedServers = [];
        state.selectedServers.forEach(crid => {
            state.servers
                .filter(s => s.connected_realm_id === crid)
                .forEach(s => state.tempSelectedServers.push(s.id));
        });
        saveToLocalStorage();
    }

    // 8. Server selection UI
    if (typeof renderServerSelection === 'function') {
        renderServerSelection();
    }

    // 9. Render side-panel lists
    updateInventoryFilter();
    renderInventory();
    updateShoppingFilter();
    renderShoppingList();

    // 9a. Explorer min price: auto-format with . every 3 digits
    document.getElementById('explorerMinPriceFilter')?.addEventListener('input', function() {
        if (typeof formatExplorerMinPriceInput === 'function') formatExplorerMinPriceInput();
    });

    // 9b. Convert drawer sort selects to custom dropdowns
    ['inventorySort', 'shoppingSort'].forEach(id => {
        const sel = document.getElementById(id);
        if (sel && typeof convertSelectToCustomDropdown === 'function') {
            convertSelectToCustomDropdown(sel);
        }
    });

    // 10. Restore open tabs
    if (state.currentTabs.length > 0) {
        renderTabs();
        if (state.activeTabId) {
            const active = state.currentTabs.find(t => t.id === state.activeTabId);
            if (active) switchToTab(state.activeTabId);
        }
    }

    // 11. Reveal scrollbars after initial paint
    setTimeout(() => document.body.classList.add('scrollbars-visible'), 1500);

    // 12. Low resolution info popup (once per session when width < 1200px)
    if (window.innerWidth < 1200) {
        if (!sessionStorage.getItem('lowResWarningShown')) {
            sessionStorage.setItem('lowResWarningShown', '1');
            const showLowResModal = () => {
                const el = document.getElementById('lowResModal');
                if (el && typeof openModal === 'function') {
                    openModal('lowResModal');
                } else {
                    setTimeout(showLowResModal, 200);
                }
            };
            setTimeout(showLowResModal, 1000);
        }
    }

    console.log('App initialized successfully');
    return Promise.resolve();
}

/* ── Drawer positioning ─────────────────────────────────── */

function setDrawerPosition() {
    const header = document.querySelector('.header');
    const slot = document.getElementById('mobileDrawerSlot');
    const drawers = document.querySelectorAll('.drawer');
    const isMobile = typeof window !== 'undefined' && window.innerWidth <= 854;
    drawers.forEach(d => {
        if (isMobile && slot && slot.contains(d)) return; /* Mobil slot içindeki drawer'ı atla */
        if (header) {
            d.style.top = header.offsetHeight + 'px';
        }
    });
}

/* ── Go ─────────────────────────────────────────────────── */
/* initializeApp is called by the HTML loader after all components are loaded */
