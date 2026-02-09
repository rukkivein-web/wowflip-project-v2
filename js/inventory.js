window.addToInventory = function(itemId, serverId) {
    console.log('=== ADD TO INVENTORY ===');
    console.log('Item ID:', itemId, 'Server ID:', serverId);
    
    const key = `${itemId}_${serverId}`;
    const item = state.items.find(i => i.id === itemId);
    const server = state.servers.find(s => s.id === serverId);
    
    console.log('Found item:', item);
    console.log('Found server:', server);
    
    if (!item) {
        console.error('Item not found! ID:', itemId);
        console.log('Available items:', state.items.length);
        alert('Error: Item not found');
        return;
    }
    
    if (!server) {
        console.error('Server not found! ID:', serverId);
        console.log('Available servers:', state.servers.length);
        console.log('Looking for server with id:', serverId);
        alert('Error: Server not found');
        return;
    }

    // Get current price data for this item AT TIME OF ADDITION
    const cacheKey = `${itemId}_${state.selectedServers.join(',')}`;
    const cachedData = state.priceCache[cacheKey];
    
    let purchasePrice = 0;
    let minServerPrice = 0;
    let avgServerPrice = 0;
    let diffPercent = 0;
    
    if (cachedData && Array.isArray(cachedData)) {
        const priceData = cachedData;
        
        // Find price for this specific server
        const serverPrice = priceData.find(p => p.server_id === serverId || p.connected_realm_id === server.connected_realm_id);
        if (serverPrice) {
            purchasePrice = serverPrice.min_price || 0;
            
            // Calculate min and avg prices across all servers
            const allPrices = priceData.filter(p => p.min_price).map(p => p.min_price);
            if (allPrices.length > 0) {
                minServerPrice = Math.min(...allPrices);
                avgServerPrice = allPrices.reduce((sum, p) => sum + p, 0) / allPrices.length;
                diffPercent = avgServerPrice > 0 ? ((purchasePrice - avgServerPrice) / avgServerPrice * 100) : 0;
            }
        }
    }

    if (!state.inventory[key]) {
        state.inventory[key] = {
            item: item,
            server: server,
            quantity: 0,
            // Store snapshot of prices at time of addition
            purchasePrice: purchasePrice,           // Price on this server when added
            minServerPrice: minServerPrice,         // Minimum price across all servers when added
            avgServerPrice: avgServerPrice,         // Average price across all servers when added
            diffPercent: diffPercent,               // Difference % from average when added
            addedAt: Date.now()                     // Timestamp when added
        };
    } else {
        // Don't update prices - keep original purchase prices
        // Only update if prices weren't set before
        if (!state.inventory[key].purchasePrice) {
            state.inventory[key].purchasePrice = purchasePrice;
            state.inventory[key].minServerPrice = minServerPrice;
            state.inventory[key].avgServerPrice = avgServerPrice;
            state.inventory[key].diffPercent = diffPercent;
            state.inventory[key].addedAt = Date.now();
        }
    }
    
    state.inventory[key].quantity++;
    
    console.log('=== INVENTORY UPDATED ===');
    console.log('Updated inventory key:', key);
    console.log('Purchase price:', purchasePrice);
    console.log('Min server price:', minServerPrice);
    console.log('Avg server price:', avgServerPrice);
    console.log('Diff percent:', diffPercent.toFixed(1) + '%');
    console.log('New quantity:', state.inventory[key].quantity);
    console.log('Inventory item data:', state.inventory[key]);
    console.log('Total inventory items:', Object.keys(state.inventory).length);
    console.log('=========================');
    
    saveToLocalStorage();
    updateInventoryFilter();
    renderInventory();
    
    // Trigger tint speedup animation
    
    // Auto-open inventory drawer (mobile: open mobile drawer)
    const isMobile = typeof window !== 'undefined' && window.innerWidth <= 854;
    if (isMobile && typeof openMobileDrawer === 'function') {
        openMobileDrawer('inventory');
    } else {
        const drawer = document.getElementById('drawerInventory');
        if (drawer && !drawer.classList.contains('open')) {
            toggleDrawer('inventory');
        }
    }
    
    // Smooth glass ripple effect: row → list → drawer
    const inventoryList = document.getElementById('inventoryList');
    
};


window.soldItem = function(itemId, serverId) {
    console.log('=== SOLD ITEM ===');
    console.log('Item ID:', itemId, 'Server ID:', serverId);
    const key = `${itemId}_${serverId}`;
    if (!state.inventory[key]) {
        console.error('Item not found in inventory:', key);
        return;
    }
    
    state.inventory[key].quantity--;
    console.log('Decreased quantity for', key, 'to', state.inventory[key].quantity);
    
    if (state.inventory[key].quantity <= 0) {
        delete state.inventory[key];
        console.log('Removed item from inventory:', key);
    }
    
    saveToLocalStorage();
    updateInventoryFilter();
    renderInventory();
};

/* ─── SHOPPING LIST ─── */
window.addToShoppingList = async function(itemId, serverId, price) {
    console.log('=== ADD TO SHOPPING LIST ===');
    console.log('Item ID:', itemId, 'Server ID:', serverId, 'Price:', price);
    
    const key = `${itemId}_${serverId}`;
    const item = state.items.find(i => i.id === itemId);
    const server = state.servers.find(s => s.id === serverId);
    
    console.log('Found item:', item);
    console.log('Found server:', server);
    
    if (!item) {
        console.error('Item not found! ID:', itemId);
        alert('Error: Item not found');
        return;
    }
    
    if (!server) {
        console.error('Server not found! ID:', serverId);
        alert('Error: Server not found');
        return;
    }
    
    // Get icon URL from API
    let iconUrl = null;
    try {
        iconUrl = await getItemIconUrl(item);
        console.log('Icon URL fetched:', iconUrl);
    } catch (error) {
        console.error('Error fetching icon:', error);
    }
    
    if (!state.shoppingList[key]) {
        state.shoppingList[key] = {
            item: {
                id: item.id,
                name: item.name,
                icon: item.icon,           // Icon string (if available)
                iconUrl: iconUrl,          // Full icon URL
                quality: item.quality,
                media_id: item.media_id    // For future reference
            },
            server: {
                id: server.id,
                name: server.name,
                connected_realm_id: server.connected_realm_id
            },
            price: price,
            quantity: 0,
            addedAt: Date.now()
        };
    }
    
    state.shoppingList[key].quantity++;
    
    console.log('=== SHOPPING LIST UPDATED ===');
    console.log('Updated shopping list key:', key);
    console.log('Price:', price);
    console.log('Icon URL:', iconUrl);
    console.log('New quantity:', state.shoppingList[key].quantity);
    console.log('Total shopping list items:', Object.keys(state.shoppingList).length);
    console.log('=========================');
    
    saveToLocalStorage();
    updateShoppingFilter();
    renderShoppingList();
    
    // Trigger tint speedup animation
    
    // Auto-open shopping list drawer
    const drawer = document.getElementById('drawerShopping');
    const btn = document.getElementById('toggleShopping');
    if (!drawer.classList.contains('open')) {
        drawer.classList.add('open');
        btn.classList.add('active');
        if (typeof syncContentAreaPush === 'function') syncContentAreaPush();
    }
    
};


// Store current sell item info
let currentSellItem = null;

// Server selection filter state
let showSelectedOnly = false;

// Sell modal sort state for inventory (scoped to avoid conflicts)
(function() {
    let inventorySellSortState = 'alpha';
    
    const inventorySellSortLabels = {
        alpha: 'A-Z',
        alpha_desc: 'Z-A',
        difference: '%'
    };
    
    // Expose to window for inventory sell modal
    window.inventorySellSort = {
        state: inventorySellSortState,
        labels: inventorySellSortLabels,
        setState: function(newState) { inventorySellSortState = newState; },
        getState: function() { return inventorySellSortState; }
    };
})();

function updateInventoryFilter() {
    const filter = document.getElementById('inventoryFilter');
    if (!filter) {
        console.error('Inventory filter element not found');
        return;
    }
    
    const currentValue = filter.value;
    const serverSet = new Set();
    
    // Collect unique server IDs from inventory
    Object.values(state.inventory).forEach(inv => {
        if (inv && inv.server && inv.server.id) {
            serverSet.add(inv.server.id);
        }
    });
    
    // Always include "All Servers" option
    filter.innerHTML = '<option value="all">All Servers</option>';
    
    // Add individual server options
    Array.from(serverSet).forEach(serverId => {
        const server = state.servers.find(s => s.id === serverId);
        if (server) {
            filter.innerHTML += `<option value="${serverId}">${server.name}</option>`;
        }
    });
    
    // Restore previous selection if it still exists
    if (currentValue && (currentValue === 'all' || serverSet.has(parseInt(currentValue)))) {
        filter.value = currentValue;
    } else {
        filter.value = 'all';
    }

    // Rebuild custom dropdown if exists
    if (typeof refreshCustomDropdown === 'function') refreshCustomDropdown(filter);
}

async function renderInventory() {
    const container = document.getElementById('inventoryList');
    const totalValueContainer = document.getElementById('inventoryTotalValue');
    const filterElement = document.getElementById('inventoryFilter');
    const stackElement = document.getElementById('stackItems');
    
    if (!container || !totalValueContainer || !filterElement || !stackElement) {
        console.error('Required inventory elements not found');
        return;
    }
    
    const filterValue = filterElement.value;
    const stackEnabled = stackElement.checked;
    
    let items = Object.entries(state.inventory).filter(([, inv]) => {
        return inv && inv.server && inv.item;
    });
    
    // Filter by server
    if (filterValue !== 'all') {
        items = items.filter(([, inv]) => {
            return inv.server && inv.server.id === parseInt(filterValue);
        });
    }

    // Sort items
    const sortBy = state.inventorySortBy || 'date';
    switch(sortBy) {
        case 'server':
            items.sort((a, b) => a[1].server.name.localeCompare(b[1].server.name));
            break;
        case 'server-desc':
            items.sort((a, b) => b[1].server.name.localeCompare(a[1].server.name));
            break;
        case 'item':
            items.sort((a, b) => a[1].item.name.localeCompare(b[1].item.name));
            break;
        case 'item-desc':
            items.sort((a, b) => b[1].item.name.localeCompare(a[1].item.name));
            break;
        case 'price':
            items.sort((a, b) => (a[1].purchasePrice || a[1].minServerPrice) - (b[1].purchasePrice || b[1].minServerPrice));
            break;
        case 'price-desc':
            items.sort((a, b) => (b[1].purchasePrice || b[1].minServerPrice) - (a[1].purchasePrice || a[1].minServerPrice));
            break;
        case 'date':
        default:
            items.sort((a, b) => (b[1].addedAt || 0) - (a[1].addedAt || 0));
            break;
    }

    if (items.length === 0) {
        totalValueContainer.className = 'inventory-total-value empty-value';
        totalValueContainer.style.removeProperty('border');
        totalValueContainer.style.removeProperty('box-shadow');
        const amountEl = totalValueContainer.querySelector('.total-value-amount');
        amountEl.innerHTML = formatGold(0);
        amountEl.style.removeProperty('color');
        amountEl.style.removeProperty('text-shadow');
        
        // Generate placeholders even when empty (using shared cards.js)
        const drawerEmpty = document.getElementById('drawerInventory');
        const isExpandedEmpty = drawerEmpty?.classList.contains('expanded') || false;
        const placeholdersHtml = generatePlaceholders(0, 'inventory', isExpandedEmpty);
        
        container.innerHTML = `
            <div class="empty-state-small">
                <div class="empty-state-small-icon">📦</div>
                <p>No items in inventory</p>
            </div>` + placeholdersHtml;
        return;
    }

    let displayItems = items;
    
    // Stack items if enabled
    if (stackEnabled) {
        const stacked = {};
        items.forEach(([, inv]) => {
            const id = inv.item.id;
            if (!stacked[id]) {
                stacked[id] = {
                    item: inv.item,
                    quantity: 0,
                    servers: []
                };
            }
            stacked[id].quantity += inv.quantity;
            if (!stacked[id].servers.includes(inv.server.name)) {
                stacked[id].servers.push(inv.server.name);
            }
        });
        
        displayItems = Object.entries(stacked).map(([id, data]) => [
            `stacked_${id}`,
            {
                item: data.item,
                server: { id: null, name: `${data.servers.length} server${data.servers.length > 1 ? 's' : ''}`, connected_realm_id: null },
                quantity: data.quantity,
                isStacked: true
            }
        ]);
    }

    const itemsHtml = await Promise.all(displayItems.map(async ([, inv]) => {
        let iconUrl = null;
        
        if (inv.item.iconUrl) {
            iconUrl = inv.item.iconUrl;
        } else if (inv.item.icon && typeof inv.item.icon === 'string') {
            iconUrl = `https://wow.zamimg.com/images/wow/icons/large/${inv.item.icon}.jpg`;
        } else if (inv.item.media_id) {
            iconUrl = await getItemIconUrl(inv.item);
        }
        
        const qualityColor = qualityColors[inv.item.quality] || '#ffffff';
        const iconHtml = iconUrl ?
            `<img src="${iconUrl}" class="inventory-icon" style="border-color: ${qualityColor}; box-shadow: 0 0 8px ${qualityColor}40, 2px 2px 6px rgba(0, 0, 0, 0.3);" onerror="this.style.display='none';">` :
            `<div class="placeholder-icon-inv" style="border-color: ${qualityColor}; box-shadow: 0 0 8px ${qualityColor}40, 2px 2px 6px rgba(0, 0, 0, 0.3);">📦</div>`;

        const soldDisabled = inv.isStacked;
        const sellPrice = inv.purchasePrice || inv.minServerPrice;
        
        // Hide SOLD button when sync mode is on
        const actionHtml = state.syncMode
            ? ''
            : `<button class="btn btn-sold"
                    onclick="soldItem(${inv.item.id}, ${inv.server.id || 0})"
                    ${soldDisabled ? 'disabled' : ''}>SOLD</button>`;
        
        // Build tooltip data for this card
        const tooltipServers = [{ name: inv.server.name, price: sellPrice, qty: inv.quantity }];
        const tooltipData = JSON.stringify(tooltipServers).replace(/'/g, '&#39;');

        return renderInventoryCard({
            name: inv.item.name,
            quality: inv.item.quality,
            iconHtml: iconHtml,
            serverName: inv.server.name,
            priceHtml: formatGold(sellPrice),
            quantity: inv.quantity,
            actionHtml: actionHtml,
            tooltipData: tooltipData
        });
    }));
    
    // Calculate total value
    let totalValue = 0;
    items.forEach(([key, inv]) => {
        if (inv.minServerPrice && inv.diffPercent !== undefined) {
            const itemValue = inv.quantity * inv.minServerPrice * (1 + (inv.diffPercent / 100));
            totalValue += itemValue;
        }
    });
    
    // Update total value container
    const style = getTotalValueStyle(totalValue);
    if (totalValue === 0) {
        totalValueContainer.className = 'inventory-total-value empty-value';
        totalValueContainer.style.removeProperty('border');
        totalValueContainer.style.removeProperty('box-shadow');
    } else {
        // Remove empty-value class, use only base class (no tier classes)
        totalValueContainer.className = 'inventory-total-value';
        
        // Apply smooth gradient styles directly
        totalValueContainer.style.border = `2px solid ${style.borderColor}`;
        totalValueContainer.style.boxShadow = style.boxShadow;
    }
    
    const amountEl = totalValueContainer.querySelector('.total-value-amount');
    amountEl.innerHTML = formatGold(totalValue);
    if (totalValue > 0) {
        amountEl.style.color = style.textColor;
        amountEl.style.textShadow = style.textShadow;
    } else {
        amountEl.style.removeProperty('color');
        amountEl.style.removeProperty('text-shadow');
    }
    
    // Add placeholders after real items (using shared cards.js)
    const drawerInv = document.getElementById('drawerInventory');
    const isExpandedInv = drawerInv?.classList.contains('expanded') || false;
    const placeholdersHtml = generatePlaceholders(displayItems.length, 'inventory', isExpandedInv);
    
    container.innerHTML = itemsHtml.join('') + placeholdersHtml;
}

// NOTE: generatePlaceholders() is now in cards.js (shared module)

function changeInventorySort() {
    const sortSelect = document.getElementById('inventorySort');
    state.inventorySortBy = sortSelect.value;
    saveToLocalStorage();
    renderInventory();
}

document.addEventListener('DOMContentLoaded', () => {
    const inventoryFilter = document.getElementById('inventoryFilter');
    if (inventoryFilter) {
        inventoryFilter.addEventListener('change', renderInventory);
    }
    
    const inventorySort = document.getElementById('inventorySort');
    if (inventorySort) {
        inventorySort.addEventListener('change', changeInventorySort);
    }
});
