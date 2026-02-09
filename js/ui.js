/* ═══════════════════════════════════════════════════════════
   UI.JS - Modals, Drawers & Page Navigation
   
   Generic UI helpers that don't belong to a specific feature.
   Drawer toggle cycles through: closed → open → expanded → closed.
═══════════════════════════════════════════════════════════ */

/* ── Custom Dropdown helpers ──────────────────────────── */

function toggleCustomDropdown(ddId) {
    const dd = document.getElementById(ddId);
    if (!dd) return;
    const wasOpen = dd.classList.contains('open');
    // Close all open dropdowns first
    document.querySelectorAll('.custom-dropdown.open').forEach(d => d.classList.remove('open'));
    if (!wasOpen) dd.classList.add('open');
}

function selectDropdownItem(itemEl) {
    const dd = itemEl.closest('.custom-dropdown');
    if (!dd) return;
    const value = itemEl.getAttribute('data-value');
    const label = itemEl.textContent.trim();
    // Update trigger label
    const triggerLabel = dd.querySelector('.dd-label');
    if (triggerLabel) triggerLabel.textContent = label;
    // Update selected state
    dd.querySelectorAll('.custom-dropdown-item').forEach(i => i.classList.remove('selected'));
    itemEl.classList.add('selected');
    // Update hidden select
    const targetId = dd.getAttribute('data-target');
    if (targetId) {
        const sel = document.getElementById(targetId);
        if (sel) { sel.value = value; sel.dispatchEvent(new Event('change')); }
    }
    // Store value on dropdown
    dd.dataset.value = value;
    // Toggle has-selection class (non-empty value = active selection)
    dd.classList.toggle('has-selection', value !== '' && value !== 'all' && value !== 'date');
    // Close
    dd.classList.remove('open');
}

// Close dropdowns when clicking outside
document.addEventListener('click', function(e) {
    if (!e.target.closest('.custom-dropdown')) {
        document.querySelectorAll('.custom-dropdown.open').forEach(d => d.classList.remove('open'));
    }
});

/**
 * Convert a native <select> into a custom dropdown in-place.
 * @param {HTMLSelectElement} selectEl - The select element to convert.
 */
function convertSelectToCustomDropdown(selectEl) {
    if (!selectEl || selectEl.dataset.converted === 'true') return;
    selectEl.dataset.converted = 'true';
    const parent = selectEl.parentElement;
    const ddId = 'dd_' + selectEl.id;
    
    const dd = document.createElement('div');
    dd.className = 'custom-dropdown';
    dd.id = ddId;
    dd.dataset.target = selectEl.id;
    
    // Build trigger
    const selectedOpt = selectEl.options[selectEl.selectedIndex];
    const triggerHtml = `<div class="custom-dropdown-trigger" onclick="toggleCustomDropdown('${ddId}')">
        <span class="dd-label">${selectedOpt ? selectedOpt.textContent : ''}</span>
        <img src="assets/arrowdown.svg" class="dd-arrow" alt="">
    </div>`;
    
    // Build list
    let listItems = '';
    for (const opt of selectEl.options) {
        const sel = opt.value === selectEl.value ? ' selected' : '';
        listItems += `<div class="custom-dropdown-item${sel}" data-value="${opt.value}" onclick="selectDropdownItem(this)">${opt.textContent}</div>`;
    }
    const listHtml = `<div class="custom-dropdown-list">${listItems}</div>`;
    
    dd.innerHTML = triggerHtml + listHtml;
    
    // Toggle has-selection class based on current value
    const val = selectEl.value;
    if (val !== '' && val !== 'all' && val !== 'date') dd.classList.add('has-selection');
    
    // Hide original select and insert dropdown before it
    selectEl.style.display = 'none';
    parent.insertBefore(dd, selectEl);
}

/**
 * Refresh a custom dropdown from its backing <select> after dynamic option changes.
 * Rebuilds the dropdown list items based on current select options.
 */
function refreshCustomDropdown(selectEl) {
    if (!selectEl) return;
    const ddId = 'dd_' + selectEl.id;
    let dd = document.getElementById(ddId);
    if (!dd) {
        // Convert for the first time
        convertSelectToCustomDropdown(selectEl);
        return;
    }
    // Rebuild list
    const listEl = dd.querySelector('.custom-dropdown-list');
    if (!listEl) return;
    let listItems = '';
    for (const opt of selectEl.options) {
        const sel = opt.value === selectEl.value ? ' selected' : '';
        listItems += `<div class="custom-dropdown-item${sel}" data-value="${opt.value}" onclick="selectDropdownItem(this)">${opt.textContent}</div>`;
    }
    listEl.innerHTML = listItems;
    // Update trigger label
    const triggerLabel = dd.querySelector('.dd-label');
    const selectedOpt = selectEl.options[selectEl.selectedIndex];
    if (triggerLabel && selectedOpt) triggerLabel.textContent = selectedOpt.textContent;
    // Toggle has-selection class
    const val = selectEl.value;
    dd.classList.toggle('has-selection', val !== '' && val !== 'all' && val !== 'date');
}

/* ── User menu (placeholder) ───────────────────────────── */

function openUserMenu() {
    /* TODO: Open user modal / dropdown */
    console.log('User menu clicked');
}

/* ── Mobile header overlay (below 854px) ───────────────── */

function toggleMobileHeaderOverlay() {
    const overlay = document.getElementById('mobileHeaderOverlay');
    const toggle = document.getElementById('headerMobileToggle');
    if (!overlay || !toggle) return;
    const isOpen = overlay.classList.contains('open');
    if (isOpen) {
        closeMobileHeaderOverlay();
    } else {
        overlay.classList.add('open');
        toggle.classList.add('active');
        /* Explorer mode: move filters into overlay */
        const filterCnt = document.getElementById('explorerFiltersContainer');
        const slot = document.getElementById('mobileOverlayFiltersSlot');
        const filtersSection = document.getElementById('mobileOverlayExplorerFilters');
        if (filterCnt && slot && filtersSection && state.currentPage === 'explorer') {
            slot.appendChild(filterCnt);
            filterCnt.style.display = 'flex';
            filtersSection.style.display = 'block';
        } else if (filtersSection) {
            filtersSection.style.display = 'none';
        }
    }
}

function closeMobileHeaderOverlay() {
    const overlay = document.getElementById('mobileHeaderOverlay');
    const toggle = document.getElementById('headerMobileToggle');
    if (!overlay || !toggle) return;
    overlay.classList.remove('open');
    toggle.classList.remove('active');
    /* Return filters to header */
    const filterCnt = document.getElementById('explorerFiltersContainer');
    const slot = document.getElementById('mobileOverlayFiltersSlot');
    const headerContent = document.querySelector('.header-content');
    const rightGroup = document.querySelector('.header-right-group');
    if (filterCnt && slot && headerContent && rightGroup && filterCnt.parentElement === slot) {
        headerContent.insertBefore(filterCnt, rightGroup);
        if (state.currentPage !== 'explorer') filterCnt.style.display = 'none';
    }
    const filtersSection = document.getElementById('mobileOverlayExplorerFilters');
    if (filtersSection) filtersSection.style.display = 'none';
}

/* ── Mobile drawer (854px altında – tek tam ekran drawer) ─── */

function openMobileDrawer(side) {
    const mobileDrawer = document.getElementById('mobileDrawer');
    const slot = document.getElementById('mobileDrawerSlot');
    const shopDrawer = document.getElementById('drawerShopping');
    const invDrawer = document.getElementById('drawerInventory');
    const shopContainer = document.getElementById('shopping-drawer-container');
    const invContainer = document.getElementById('inventory-drawer-container');
    if (!mobileDrawer || !slot) return;

    /* Return current drawer to its container */
    if (shopDrawer && shopDrawer.parentElement === slot && shopContainer) {
        shopContainer.appendChild(shopDrawer);
    }
    if (invDrawer && invDrawer.parentElement === slot && invContainer) {
        invContainer.appendChild(invDrawer);
    }

    const isShopping = side === 'shopping';
    const drawer = isShopping ? shopDrawer : invDrawer;
    if (drawer) {
        slot.appendChild(drawer);
        drawer.classList.add('open', 'expanded');
        drawer.style.cssText = '';
    }

    mobileDrawer.dataset.side = side;
    mobileDrawer.classList.add('open');

    if (isShopping && typeof renderShoppingList === 'function') renderShoppingList();
    if (!isShopping && typeof renderInventory === 'function') renderInventory();
}

function closeMobileDrawer() {
    const mobileDrawer = document.getElementById('mobileDrawer');
    const slot = document.getElementById('mobileDrawerSlot');
    const shopDrawer = document.getElementById('drawerShopping');
    const invDrawer = document.getElementById('drawerInventory');
    const shopContainer = document.getElementById('shopping-drawer-container');
    const invContainer = document.getElementById('inventory-drawer-container');

    mobileDrawer?.classList.remove('open');
    document.getElementById('toggleShopping')?.classList.remove('active');
    document.getElementById('toggleInventory')?.classList.remove('active');

    if (shopDrawer && shopDrawer.parentElement === slot && shopContainer) {
        shopContainer.appendChild(shopDrawer);
        shopDrawer.classList.remove('open', 'expanded');
    }
    if (invDrawer && invDrawer.parentElement === slot && invContainer) {
        invContainer.appendChild(invDrawer);
        invDrawer.classList.remove('open', 'expanded');
    }
}

function switchMobileDrawerTab(side) {
    openMobileDrawer(side);
}

/** Mobilde (854px) tam ekran drawer, aksi halde normal drawer */
function handleDrawerToggle(side) {
    if (typeof window !== 'undefined' && window.innerWidth <= 854) {
        const mobileDrawer = document.getElementById('mobileDrawer');
        const isOpen = mobileDrawer?.classList.contains('open');
        const currentInSlot = document.getElementById('mobileDrawerSlot')?.querySelector('.drawer');
        const isSameSide = (side === 'shopping' && currentInSlot?.id === 'drawerShopping') ||
                          (side === 'inventory' && currentInSlot?.id === 'drawerInventory');
        if (isOpen && isSameSide) {
            closeMobileDrawer();
            document.getElementById('toggleShopping')?.classList.remove('active');
            document.getElementById('toggleInventory')?.classList.remove('active');
        } else {
            openMobileDrawer(side);
            document.getElementById('toggleShopping')?.classList.toggle('active', side === 'shopping');
            document.getElementById('toggleInventory')?.classList.toggle('active', side === 'inventory');
        }
    } else {
        toggleDrawer(side);
    }
}

/* ── Modal helpers ──────────────────────────────────────── */

function openModal(id) {
    document.getElementById(id)?.classList.add('show');
}

function closeModal(id) {
    document.getElementById(id)?.classList.remove('show');
}

/* ── Drawer toggle (3-state cycle) ──────────────────────── */

/** Sync push classes to all content-areas based on current drawer state */
function syncContentAreaPush() {
    const areas = document.querySelectorAll('.content-area');
    const shopDrawer = document.getElementById('drawerShopping');
    const invDrawer  = document.getElementById('drawerInventory');
    const shopOpen   = shopDrawer?.classList.contains('open');
    const shopExp    = shopDrawer?.classList.contains('expanded');
    const invOpen    = invDrawer?.classList.contains('open');
    const invExp     = invDrawer?.classList.contains('expanded');

    areas.forEach(el => {
        el.classList.remove('push-right', 'push-right-expanded', 'push-left', 'push-left-expanded');
        if (shopExp) el.classList.add('push-right-expanded');
        else if (shopOpen) el.classList.add('push-right');
        if (invExp) el.classList.add('push-left-expanded');
        else if (invOpen) el.classList.add('push-left');
    });

    if (typeof adjustStickyContainerMargins === 'function') {
        requestAnimationFrame(() => adjustStickyContainerMargins());
    }
}

function toggleDrawer(side) {
    const isShopping      = side === 'shopping';
    const drawer          = document.getElementById(isShopping ? 'drawerShopping' : 'drawerInventory');
    const btn             = document.getElementById(isShopping ? 'toggleShopping' : 'toggleInventory');
    const renderFn        = isShopping ? (typeof renderShoppingList === 'function' ? renderShoppingList : null)
                                       : (typeof renderInventory    === 'function' ? renderInventory    : null);

    const isOpen     = drawer.classList.contains('open');
    const isExpanded = drawer.classList.contains('expanded');

    if (!isOpen) {
        drawer.classList.add('open');
        btn.classList.add('active');
        if (isShopping) { state.drawerShoppingOpen = true; state.drawerShoppingExpanded = false; }
        else { state.drawerInventoryOpen = true; state.drawerInventoryExpanded = false; }
        if (renderFn) renderFn();
    } else if (!isExpanded) {
        drawer.classList.add('expanded');
        if (renderFn) renderFn();
        if (isShopping) state.drawerShoppingExpanded = true;
        else state.drawerInventoryExpanded = true;
    } else {
        drawer.classList.remove('open', 'expanded');
        btn.classList.remove('active');
        if (isShopping) { state.drawerShoppingOpen = false; state.drawerShoppingExpanded = false; }
        else { state.drawerInventoryOpen = false; state.drawerInventoryExpanded = false; }
    }

    saveToLocalStorage();
    syncContentAreaPush();

    if (typeof adjustStickyContainerMargins === 'function') {
        setTimeout(adjustStickyContainerMargins, 400);
    }
}

/* ── Page switching ─────────────────────────────────────── */

function switchPage(page) {
    state.currentPage = page;
    saveToLocalStorage();

    const toggle = (id, active) => {
        const el = document.getElementById(id);
        if (el) el.classList.toggle('active', active);
    };

    toggle('traderPage',   page === 'trader');
    toggle('explorerPage', page === 'explorer');

    document.querySelector('.header')?.classList.toggle('explorer-mode', page === 'explorer');

    // Update bottom bar page toggle
    const explorerBtn = document.getElementById('bottomBarExplorer');
    const trackerBtn = document.getElementById('bottomBarTracker');
    if (explorerBtn) explorerBtn.classList.toggle('active', page === 'explorer');
    if (trackerBtn) trackerBtn.classList.toggle('active', page === 'trader');

    const searchCnt = document.getElementById('trackerSearchContainer');
    const filterCnt = document.getElementById('explorerFiltersContainer');
    if (searchCnt) searchCnt.style.display = page === 'trader' ? '' : 'none';
    if (filterCnt) filterCnt.style.display = page === 'explorer' ? 'flex' : 'none';

    /* Mobile overlay: filtre bölümünü güncelle – overlay açıksa filtreleri taşı/geri al */
    const filtersSection = document.getElementById('mobileOverlayExplorerFilters');
    const overlay = document.getElementById('mobileHeaderOverlay');
    const slot = document.getElementById('mobileOverlayFiltersSlot');
    const headerContent = document.querySelector('.header-content');
    const rightGroup = document.querySelector('.header-right-group');
    if (filtersSection && overlay?.classList.contains('open') && filterCnt && slot && headerContent && rightGroup) {
        if (page === 'explorer') {
            if (filterCnt.parentElement !== slot) {
                slot.appendChild(filterCnt);
                filterCnt.style.display = 'flex';
            }
            filtersSection.style.display = 'block';
        } else {
            filtersSection.style.display = 'none';
            if (filterCnt.parentElement === slot) {
                headerContent.insertBefore(filterCnt, rightGroup);
            }
            filterCnt.style.display = 'none';
        }
    }

    // Clear explorer green frames when leaving explorer
    if (page === 'trader') {
        state.currentTabs.forEach(tab => { delete tab._explorerAdded; });
    }
    if (page === 'explorer') {
        state._fromExplorer = false;
        if (typeof updateExplorerFilterGrid === 'function') updateExplorerFilterGrid();
    }

    if (typeof renderExplorerContent === 'function') renderExplorerContent();
    if (page === 'trader' && typeof renderTabs === 'function') renderTabs();
    if (page === 'trader' && state.activeTabId && typeof switchToTab === 'function') {
        switchToTab(state.activeTabId);
    }
    syncContentAreaPush();
    if (typeof applyExplorerResponsive === 'function' && page === 'explorer') applyExplorerResponsive();
}


/* ── Sync Mode Toggle ──────────────────────────────────── */

async function toggleSyncMode() {
    const toggle = document.getElementById('syncToggle');
    state.syncMode = toggle?.checked || false;
    
    // Remember drawer open/expanded state before swapping HTML
    const shopDrawer = document.getElementById('drawerShopping');
    const invDrawer = document.getElementById('drawerInventory');
    const shopWasOpen = shopDrawer?.classList.contains('open') || false;
    const shopWasExpanded = shopDrawer?.classList.contains('expanded') || false;
    const invWasOpen = invDrawer?.classList.contains('open') || false;
    const invWasExpanded = invDrawer?.classList.contains('expanded') || false;
    
    saveToLocalStorage();
    updateSyncDisplay();
    // Swap drawer HTML based on sync mode
    const shoppingPath = state.syncMode ? 'html/syncdrawer-shopping.html' : 'html/drawer-shopping.html';
    const inventoryPath = state.syncMode ? 'html/syncdrawer-inventory.html' : 'html/drawer-inventory.html';
    try {
        const [shopping, inventory] = await Promise.all([
            fetch(shoppingPath).then(r => r.text()),
            fetch(inventoryPath).then(r => r.text())
        ]);
        const sc = document.getElementById('shopping-drawer-container');
        const ic = document.getElementById('inventory-drawer-container');
        if (sc) sc.innerHTML = shopping;
        if (ic) ic.innerHTML = inventory;
        
        // Restore drawer open/expanded state
        const newShopDrawer = document.getElementById('drawerShopping');
        const newInvDrawer = document.getElementById('drawerInventory');
        const shopBtn = document.getElementById('toggleShopping');
        const invBtn = document.getElementById('toggleInventory');
        state.drawerShoppingOpen = shopWasOpen;
        state.drawerShoppingExpanded = shopWasOpen && shopWasExpanded;
        state.drawerInventoryOpen = invWasOpen;
        state.drawerInventoryExpanded = invWasOpen && invWasExpanded;
        if (newShopDrawer && shopWasOpen) {
            newShopDrawer.classList.add('open');
            if (shopBtn) shopBtn.classList.add('active');
            if (shopWasExpanded) newShopDrawer.classList.add('expanded');
        }
        if (newInvDrawer && invWasOpen) {
            newInvDrawer.classList.add('open');
            if (invBtn) invBtn.classList.add('active');
            if (invWasExpanded) newInvDrawer.classList.add('expanded');
        }
        saveToLocalStorage();
        
        // Reposition drawers below header
        if (typeof setDrawerPosition === 'function') setDrawerPosition();
        
        // Re-render all data (data is shared between sync/non-sync modes)
        if (typeof updateShoppingFilter === 'function') updateShoppingFilter();
        if (typeof renderShoppingList === 'function') renderShoppingList();
        if (typeof updateInventoryFilter === 'function') updateInventoryFilter();
        if (typeof renderInventory === 'function') renderInventory();

        // Convert sort selects to custom dropdowns after drawer swap
        ['inventorySort', 'shoppingSort'].forEach(id => {
            const sel = document.getElementById(id);
            if (sel && typeof convertSelectToCustomDropdown === 'function') {
                sel.dataset.converted = ''; // reset so it can be re-converted
                convertSelectToCustomDropdown(sel);
            }
        });
        
        // Sync content area push
        syncContentAreaPush();
    } catch (e) { console.error('[ui] drawer swap error:', e); }
}

function updateSyncDisplay() {
    const textEl = document.getElementById('syncToggleText');
    const toggle = document.getElementById('syncToggle');
    if (textEl) textEl.textContent = state.syncMode ? 'SYNC ON' : 'SYNC OFF';
    if (toggle) toggle.checked = state.syncMode;
}

/* ── Settings Tabs ─────────────────────────────────────── */

function switchSettingsTab(tab) {
    ['explorer', 'tracker'].forEach(t => {
        const tabBtn = document.getElementById(`settingsTab${t.charAt(0).toUpperCase() + t.slice(1)}`);
        const content = document.getElementById(`settingsContent${t.charAt(0).toUpperCase() + t.slice(1)}`);
        if (tabBtn) tabBtn.classList.toggle('active', t === tab);
        if (content) content.style.display = t === tab ? '' : 'none';
    });
    // Common settings always visible (no toggle needed)
}

/* ── Tooltip for truncated names ───────────────────────── */

document.addEventListener('mouseover', function(e) {
    const el = e.target.closest('.tab-label, .item-explore-name-text, .shopping-item-name, .inventory-item-name');
    if (el && el.scrollWidth > el.clientWidth) {
        el.title = el.textContent;
    }
});

/* ═══════════════════════════════════════════════════════════
   MINI CARD HOVER TOOLTIP - Expanded card with all server prices
═══════════════════════════════════════════════════════════ */

(function() {
    let tooltipEl = null;
    let hideTimeout = null;

    function createTooltip() {
        if (tooltipEl) return tooltipEl;
        tooltipEl = document.createElement('div');
        tooltipEl.className = 'card-hover-tooltip';
        tooltipEl.style.display = 'none';
        document.body.appendChild(tooltipEl);
        tooltipEl.addEventListener('mouseenter', () => { clearTimeout(hideTimeout); });
        tooltipEl.addEventListener('mouseleave', () => { hideTooltip(); });
        return tooltipEl;
    }

    function hideTooltip() {
        if (tooltipEl) tooltipEl.style.display = 'none';
    }

    function buildTooltipContent(card) {
        const nameEl = card.querySelector('.shopping-item-name, .inventory-item-name');
        const name = nameEl ? nameEl.textContent : 'Unknown';
        const qualityClass = nameEl ? nameEl.className.split(' ').find(c => c.startsWith('quality-')) : '';

        // Read server data from card's data attribute
        const rawData = card.getAttribute('data-tooltip-servers');
        let servers = [];
        if (rawData) {
            try { servers = JSON.parse(rawData); } catch(e) {}
        }

        let rowsHtml = '';
        if (servers.length > 0) {
            servers.forEach(s => {
                const goldHtml = (s.price != null && typeof formatGold === 'function')
                    ? formatGold(s.price)
                    : '<span class="tooltip-server-price">-</span>';
                rowsHtml += `<div class="tooltip-server-row">
                    <span class="tooltip-server-name">${s.name}</span>
                    <span class="tooltip-server-sep"> - </span>
                    ${goldHtml}
                </div>`;
            });
        } else {
            rowsHtml = '<div class="tooltip-no-data">No server data</div>';
        }

        return `<div class="tooltip-header">
            <span class="tooltip-item-name ${qualityClass}">${name}</span>
        </div>
        <div class="tooltip-server-list">${rowsHtml}</div>`;
    }

    function showTooltip(card) {
        const tip = createTooltip();
        tip.innerHTML = buildTooltipContent(card);

        // Position below the card
        const rect = card.getBoundingClientRect();
        tip.style.display = 'block';
        tip.style.left = rect.left + 'px';
        tip.style.top = (rect.bottom + 4) + 'px';
        tip.style.minWidth = rect.width + 'px';

        // Adjust if off-screen bottom
        requestAnimationFrame(() => {
            const tipRect = tip.getBoundingClientRect();
            if (tipRect.bottom > window.innerHeight) {
                tip.style.top = (rect.top - tipRect.height - 4) + 'px';
            }
            // Adjust if off-screen right
            if (tipRect.right > window.innerWidth) {
                tip.style.left = (window.innerWidth - tipRect.width - 8) + 'px';
            }
        });
    }

    document.addEventListener('mouseenter', function(e) {
        // Don't show tooltip when hovering over buttons – cardın her yeri tooltip verir, butonlar hariç
        if (e.target.closest('button, .btn, .btn-sell, .btn-sold, .shopping-item-close, .sell-all-btn, .bulk-qty-btn')) return;
        const card = e.target.closest('.shopping-item:not(.placeholder-item), .inventory-item:not(.placeholder-item)');
        if (card) {
            clearTimeout(hideTimeout);
            showTooltip(card);
        }
    }, true);

    document.addEventListener('mouseleave', function(e) {
        const card = e.target.closest('.shopping-item:not(.placeholder-item), .inventory-item:not(.placeholder-item)');
        if (card) {
            hideTimeout = setTimeout(hideTooltip, 200);
        }
    }, true);
})();

/* ─── REFRESH INFO TOOLTIP (above header/drawers) ───────── */

(function() {
    let tipEl = null;
    let hideT = null;

    function getTip() {
        if (!tipEl) {
            tipEl = document.createElement('div');
            tipEl.className = 'refresh-info-tooltip';
            document.body.appendChild(tipEl);
            tipEl.addEventListener('mouseenter', () => clearTimeout(hideT));
            tipEl.addEventListener('mouseleave', () => hide());
        }
        return tipEl;
    }

    function hide() {
        if (tipEl) tipEl.style.display = 'none';
    }

    document.addEventListener('mouseenter', function(e) {
        const icon = e.target.closest('.item-showcase-info-icon[data-tooltip]');
        if (!icon) return;
        clearTimeout(hideT);
        const text = icon.getAttribute('data-tooltip');
        if (!text) return;
        const tip = getTip();
        tip.textContent = text;
        tip.style.display = 'block';
        const rect = icon.getBoundingClientRect();
        tip.style.left = Math.max(8, rect.left + (rect.width / 2) - 170) + 'px';
        tip.style.top = (rect.bottom + 8) + 'px';
        requestAnimationFrame(() => {
            const tr = tip.getBoundingClientRect();
            if (tr.right > window.innerWidth - 8) tip.style.left = (window.innerWidth - tr.width - 8) + 'px';
            if (tr.left < 8) tip.style.left = '8px';
        });
    }, true);

    document.addEventListener('mouseleave', function(e) {
        const icon = e.target.closest('.item-showcase-info-icon[data-tooltip]');
        if (icon && !tipEl?.contains(e.relatedTarget)) hideT = setTimeout(hide, 150);
    }, true);
})();
