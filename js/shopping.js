/** Placeholder: get character names for a server (will be replaced by API call) */
function getServerCharacters(serverId) {
    // TODO: Replace with actual API call - placeholder data for now
    const seed = (serverId * 2654435761) >>> 0;
    const names = ['Thrallmar', 'Sylvanas', 'Arthas', 'Jaina', 'Varian', 'Garrosh'];
    const count = 1 + (seed % 3);
    const result = [];
    for (let i = 0; i < count; i++) {
        result.push(names[(seed + i) % names.length]);
    }
    return result;
}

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
    
    // Auto-open shopping list drawer (mobile: open mobile drawer)
    const isMobile = typeof window !== 'undefined' && window.innerWidth <= 854;
    if (isMobile && typeof openMobileDrawer === 'function') {
        openMobileDrawer('shopping');
    } else {
        const drawer = document.getElementById('drawerShopping');
        const btn = document.getElementById('toggleShopping');
        if (drawer && !drawer.classList.contains('open')) {
            drawer.classList.add('open');
            if (btn) btn.classList.add('active');
            if (typeof syncContentAreaPush === 'function') syncContentAreaPush();
        }
    }
    
};


// Store current sell item info - moved to global scope
if (typeof window.currentSellItem === 'undefined') {
    window.currentSellItem = null;
}

// Sell modal sort state for shopping (scoped to avoid conflicts)
(function() {
    let shoppingSellSortState = 'alpha';
    
    const shoppingSellSortLabels = {
        alpha: 'A-Z',
        alpha_desc: 'Z-A',
        difference: '%'
    };
    
    // Expose to window for shopping sell modal
    window.shoppingSellSort = {
        state: shoppingSellSortState,
        labels: shoppingSellSortLabels,
        setState: function(newState) { shoppingSellSortState = newState; },
        getState: function() { return shoppingSellSortState; }
    };
})();

const sellSortOrder = ['alpha', 'alpha_desc', 'difference'];

window.sellFromShoppingList = function(itemId, serverId) {
    console.log('=== SELL FROM SHOPPING LIST ===');
    console.log('Item ID:', itemId, 'Server ID:', serverId);
    const key = `${itemId}_${serverId}`;
    if (!state.shoppingList[key]) {
        console.error('Item not found in shopping list:', key);
        return;
    }
    
    // Store the item info for later use
    window.currentSellItem = {
        itemId: itemId,
        buyServerId: serverId,
        item: state.shoppingList[key]
    };
    
    // Show server selection modal with only selected servers
    // Search + sort reset before render
    const sellSearchEl = document.getElementById('sellServerSearch');
    if (sellSearchEl) sellSearchEl.value = '';
    window.shoppingSellSort.setState('difference'); // Default: Difference High to Low
    updateSellSortButton();
    renderSellServerSelection();
    openModal('sellServerModal');
};

function cycleSellSort() {
    const currentIndex = sellSortOrder.indexOf(window.shoppingSellSort.getState());
    window.shoppingSellSort.setState(sellSortOrder[(currentIndex + 1) % sellSortOrder.length]);
    updateSellSortButton();
    renderSellServerSelection();
}

function updateSellSortButton() {
    const btn = document.getElementById('sellSortBtn');
    const icon = document.getElementById('sellSortIcon');
    if (btn && icon) {
        const sortState = window.shoppingSellSort.getState();
        if (sortState === 'alpha') icon.src = 'assets/sortaz.svg';
        else if (sortState === 'alpha_desc') icon.src = 'assets/sortza.svg';
        else icon.src = 'assets/profit.svg';
        btn.classList.toggle('active-sort', sortState === 'difference');
    }
}

function renderSellServerSelection() {
    const container = document.getElementById('sellServerSelection');
    if (!container || !window.currentSellItem) {
        console.error('Sell server selection container not found or no item selected');
        return;
    }
    
    // Get only the selected servers (limited to those selected in SERVER SELECT)
    const selectedServerIds = [...new Set(state.selectedServers.map(connectedRealmId => {
        return state.servers
            .filter(s => s.connected_realm_id === connectedRealmId)
            .map(s => s.id);
    }).flat())];
    
    let selectedServers = state.servers.filter(s => selectedServerIds.includes(s.id));
    
    if (selectedServers.length === 0) {
        container.innerHTML = '<div class="loading">No servers selected</div>';
        return;
    }

    // Get current prices for this item (for diff % calculation)
    const cacheKey = `${window.currentSellItem.itemId}_${state.selectedServers.join(',')}`;
    const cachedPrices = state.priceCache[cacheKey];

    // Build a diffMap: server_id → difference value
    const diffMap = {};
    if (cachedPrices && Array.isArray(cachedPrices)) {
        cachedPrices.forEach(p => {
            if (p.server_id && p.difference !== undefined) {
                diffMap[p.server_id] = p.difference;
            }
        });
    }

    // Sort
    const currentSortState = window.shoppingSellSort.getState();
    if (currentSortState === 'alpha') {
        selectedServers.sort((a, b) => a.name.localeCompare(b.name));
    } else if (currentSortState === 'alpha_desc') {
        selectedServers.sort((a, b) => b.name.localeCompare(a.name));
    } else if (currentSortState === 'difference') {
        selectedServers.sort((a, b) => {
            const diffA = diffMap[a.id] || 0;
            const diffB = diffMap[b.id] || 0;
            return diffB - diffA;
        });
    }

    // Search filter
    const searchQuery = document.getElementById('sellServerSearch')?.value.toLowerCase().trim() || '';
    if (searchQuery) {
        selectedServers = selectedServers.filter(s => s.name.toLowerCase().includes(searchQuery));
    }

    if (selectedServers.length === 0) {
        container.innerHTML = '<div class="loading" style="color: var(--text-muted);">No servers match your search</div>';
        return;
    }
    
    container.innerHTML = selectedServers.map(server => {
        let differenceText = '';
        if (cachedPrices && Array.isArray(cachedPrices)) {
            const serverPrice = cachedPrices.find(p => p.server_id === server.id);
            if (serverPrice && serverPrice.difference !== undefined) {
                const diffColor = serverPrice.difference >= 0 ? 'var(--success)' : 'var(--danger)';
                differenceText = `<span style="color: ${diffColor}; margin-left: 0.5rem; font-size: 0.85rem;">(${serverPrice.difference >= 0 ? '+' : ''}${serverPrice.difference}%)</span>`;
            }
        }
        
        const maxQuantity = window.currentSellItem.item.quantity || 1;

        // Placeholder character names (will come from API later)
        const charNames = getServerCharacters(server.id);
        const charDisplay = charNames.length > 0 ? charNames.slice(0, 3).join(', ') : '';
        const charFull = charNames.join(', ');
        const charHtml = charDisplay
            ? `<span class="sell-server-chars" title="${charFull}">${charDisplay}${charNames.length > 3 ? '...' : ''}</span>`
            : '';
        
        return `
        <div class="server-checkbox sell-server-row">
            <label class="sell-server-name">
                <span>${server.name}${differenceText}</span>
                ${charHtml}
            </label>
            <div class="sell-qty-group">
                <input type="number" 
                       id="qty_${server.id}" 
                       min="0" 
                       max="${maxQuantity}" 
                       value="0" 
                       class="sell-qty-input"
                       oninput="this.value = Math.max(0, Math.min(${maxQuantity}, parseInt(this.value) || 0))">
                <button class="btn sell-all-btn" onclick="setAllForServer(${server.id}, ${maxQuantity})">ALL</button>
                <span class="sell-qty-max">/ ${maxQuantity}</span>
            </div>
        </div>
        `;
    }).join('');
}

/** When clicking ALL on a server, reset all others to 0 and set this one to max */
window.setAllForServer = function(serverId, maxQuantity) {
    const container = document.getElementById('sellServerSelection');
    if (!container) return;
    container.querySelectorAll('input[id^="qty_"]').forEach(input => {
        const id = input.id.replace('qty_', '');
        input.value = String(id === String(serverId) ? maxQuantity : 0);
    });
};

function filterSellServers() {
    renderSellServerSelection();
}

function confirmSellToInventory() {
    if (!window.currentSellItem) {
        console.error('No current sell item');
        return;
    }
    
    const buyKey = `${window.currentSellItem.itemId}_${window.currentSellItem.buyServerId}`;
    const shoppingItem = state.shoppingList[buyKey];
    
    if (!shoppingItem) {
        console.error('Shopping item not found:', buyKey);
        return;
    }
    
    // Get selected servers and their quantities
    const selectedServerIds = [...new Set(state.selectedServers.map(connectedRealmId => {
        return state.servers
            .filter(s => s.connected_realm_id === connectedRealmId)
            .map(s => s.id);
    }).flat())];
    
    const distributions = [];
    let totalDistributed = 0;
    
    selectedServerIds.forEach(serverId => {
        const input = document.getElementById(`qty_${serverId}`);
        if (input) {
            const qty = parseInt(input.value) || 0;
            if (qty > 0) {
                distributions.push({ serverId, quantity: qty });
                totalDistributed += qty;
            }
        }
    });
    
    // Validation
    if (totalDistributed === 0) {
        alert('Please enter at least 1 item to sell');
        return;
    }
    
    if (totalDistributed > shoppingItem.quantity) {
        alert(`Total quantity (${totalDistributed}) exceeds available items (${shoppingItem.quantity})`);
        return;
    }
    
    console.log('=== DISTRIBUTING ITEMS TO INVENTORY ===');
    console.log('Total in shopping list:', shoppingItem.quantity);
    console.log('Total being distributed:', totalDistributed);
    console.log('Distributions:', distributions);
    
    // Get cached price data
    const cacheKey = `${window.currentSellItem.itemId}_${state.selectedServers.join(',')}`;
    const cachedData = state.priceCache[cacheKey];
    
    // Process each distribution
    distributions.forEach(({ serverId, quantity }) => {
        const sellServer = state.servers.find(s => s.id === serverId);
        if (!sellServer) {
            console.error('Sell server not found:', serverId);
            return;
        }
        
        // Calculate prices for this server
        let purchasePrice = shoppingItem.price;
        let minServerPrice = shoppingItem.price;
        let avgServerPrice = shoppingItem.price;
        let diffPercent = 0;
        
        if (cachedData && Array.isArray(cachedData)) {
            const sellServerData = cachedData.find(p => 
                p.server_id === serverId || 
                p.connected_realm_id === sellServer.connected_realm_id
            );
            
            if (sellServerData) {
                if (sellServerData.difference !== undefined) {
                    diffPercent = sellServerData.difference;
                }
                purchasePrice = Math.floor(shoppingItem.price * (1 + diffPercent / 100));
                
                const allPrices = cachedData.filter(p => p.min_price).map(p => p.min_price);
                if (allPrices.length > 0) {
                    avgServerPrice = allPrices.reduce((sum, p) => sum + p, 0) / allPrices.length;
                }
            }
        }
        
        // Add to inventory
        const invKey = `${window.currentSellItem.itemId}_${serverId}`;
        if (!state.inventory[invKey]) {
            state.inventory[invKey] = {
                item: {
                    id: shoppingItem.item.id,
                    name: shoppingItem.item.name,
                    icon: shoppingItem.item.icon,
                    iconUrl: shoppingItem.item.iconUrl,
                    quality: shoppingItem.item.quality,
                    media_id: shoppingItem.item.media_id
                },
                server: {
                    id: sellServer.id,
                    name: sellServer.name,
                    connected_realm_id: sellServer.connected_realm_id
                },
                quantity: 0,
                purchasePrice: purchasePrice,
                minServerPrice: minServerPrice,
                avgServerPrice: avgServerPrice,
                diffPercent: diffPercent,
                addedAt: Date.now()
            };
        }
        
        state.inventory[invKey].quantity += quantity;
        
        console.log(`Added ${quantity} × ${shoppingItem.item.name} to ${sellServer.name}`);
        console.log(`  Diff: ${diffPercent}%, Purchase Price: ${purchasePrice}`);
    });
    
    // Update or remove from shopping list
    if (totalDistributed === shoppingItem.quantity) {
        // All items distributed - remove from shopping list
        delete state.shoppingList[buyKey];
        console.log('All items distributed - removed from shopping list');
    } else {
        // Some items remaining - update quantity
        state.shoppingList[buyKey].quantity -= totalDistributed;
        console.log(`${shoppingItem.quantity - totalDistributed} items remaining in shopping list`);
    }
    
    saveToLocalStorage();
    updateInventoryFilter();
    renderInventory();
    updateShoppingFilter();
    renderShoppingList();
    
    closeModal('sellServerModal');
    window.currentSellItem = null;
    
    // Auto-open inventory drawer if it's not already open
    const inventoryDrawer = document.getElementById('drawerInventory');
    if (inventoryDrawer && !inventoryDrawer.classList.contains('open')) {
        toggleDrawer('inventory');
    }
    
    console.log('Distribution completed successfully');
}

function completeSellToInventory(sellServerId) {
    if (!window.currentSellItem) {
        console.error('No current sell item');
        return;
    }
    
    const buyKey = `${window.currentSellItem.itemId}_${window.currentSellItem.buyServerId}`;
    const shoppingItem = state.shoppingList[buyKey];
    
    if (!shoppingItem) {
        console.error('Shopping item not found:', buyKey);
        return;
    }
    
    // Get the sell server info
    const sellServer = state.servers.find(s => s.id === sellServerId);
    if (!sellServer) {
        console.error('Sell server not found:', sellServerId);
        return;
    }
    
    // Get current price data for this item
    const cacheKey = `${window.currentSellItem.itemId}_${state.selectedServers.join(',')}`;
    const cachedData = state.priceCache[cacheKey];
    
    // CRITICAL: minServerPrice should be the SHOPPING LIST price (original buy price)
    // This is the baseline for profit calculation
    let purchasePrice = shoppingItem.price;  // Original buy price
    let minServerPrice = shoppingItem.price; // THIS IS THE KEY: Use shopping list price as minimum
    let avgServerPrice = shoppingItem.price; // Default to buy price
    let diffPercent = 0;                     // Default to 0
    
    // Get sell server's difference from cache
    // Note: cachedData is directly an array, not { servers: [...] }
    if (cachedData && Array.isArray(cachedData)) {
        const priceData = cachedData;
        
        // Find price for the sell server - try both server_id and connected_realm_id
        const sellServerData = priceData.find(p => 
            p.server_id === sellServerId || 
            p.connected_realm_id === sellServer.connected_realm_id
        );
        
        if (sellServerData) {
            // diffPercent for sell server - this is what we add to profit
            if (sellServerData.difference !== undefined) {
                diffPercent = sellServerData.difference;
            }
            
            // Purchase price = buy price + (buy price * difference %)
            // This represents what we paid initially plus the expected profit
            purchasePrice = Math.floor(shoppingItem.price * (1 + diffPercent / 100));
            
            // For avgServerPrice, calculate from all servers (for reference only)
            const allPrices = priceData.filter(p => p.min_price).map(p => p.min_price);
            if (allPrices.length > 0) {
                avgServerPrice = allPrices.reduce((sum, p) => sum + p, 0) / allPrices.length;
            }
        } else {
            console.warn('⚠️ Sell server data not found in cache for server ID:', sellServerId);
            console.log('Available server IDs in cache:', priceData.map(p => p.server_id));
        }
    } else {
        console.warn('⚠️ No cached price data found for item:', window.currentSellItem.itemId);
    }
    
    console.log('=== SELLING ITEM TO INVENTORY ===');
    console.log('Original buy price (from shopping list):', shoppingItem.price);
    console.log('Buy server:', shoppingItem.server.name);
    console.log('Sell server:', sellServer.name);
    console.log('Sell server ID:', sellServerId);
    console.log('Sell server connected_realm_id:', sellServer.connected_realm_id);
    console.log('Cache key:', cacheKey);
    console.log('Cached data exists:', !!cachedData);
    console.log('Cached data is array:', Array.isArray(cachedData));
    if (cachedData && Array.isArray(cachedData)) {
        console.log('Cached servers count:', cachedData.length);
        console.log('All cached server data:', cachedData.map(s => ({
            server_id: s.server_id,
            connected_realm_id: s.connected_realm_id,
            server_name: s.server_name,
            difference: s.difference
        })));
    }
    console.log('Sell server difference:', diffPercent, '%');
    console.log('Min server price (baseline for value calc):', minServerPrice);
    console.log('Purchase price (for display):', purchasePrice);
    console.log('Expected total value contribution:', 
        (shoppingItem.quantity * minServerPrice * (1 + diffPercent / 100)).toFixed(0));
    console.log('Formula: quantity × minServerPrice × (1 + diffPercent/100)');
    console.log('Formula:', shoppingItem.quantity, '×', minServerPrice, '× (1 +', diffPercent, '/ 100)');
    
    // Add to inventory with proper price structure
    const invKey = `${window.currentSellItem.itemId}_${sellServerId}`;
    if (!state.inventory[invKey]) {
        state.inventory[invKey] = {
            item: {
                id: shoppingItem.item.id,
                name: shoppingItem.item.name,
                icon: shoppingItem.item.icon,
                iconUrl: shoppingItem.item.iconUrl,  // Copy icon URL
                quality: shoppingItem.item.quality,
                media_id: shoppingItem.item.media_id
            },
            server: {
                id: sellServer.id,
                name: sellServer.name,
                connected_realm_id: sellServer.connected_realm_id
            },
            quantity: 0,
            // Store snapshot of prices
            purchasePrice: purchasePrice,           // Buy price + profit margin
            minServerPrice: minServerPrice,         // Minimum price across all servers
            avgServerPrice: avgServerPrice,         // Average price across all servers
            diffPercent: diffPercent,               // Difference % from average
            addedAt: Date.now()                     // Timestamp
        };
    }
    
    // Add the quantity from shopping list
    state.inventory[invKey].quantity += shoppingItem.quantity;
    
    console.log('=== INVENTORY ITEM CREATED ===');
    console.log('Inventory key:', invKey);
    console.log('Full inventory item:', state.inventory[invKey]);
    console.log('Value calculation: quantity * minServerPrice * (1 + diffPercent/100)');
    console.log('Value calculation:', shoppingItem.quantity, '*', minServerPrice, '* (1 +', diffPercent, '/ 100)');
    console.log('Total value contribution:', 
        (shoppingItem.quantity * minServerPrice * (1 + diffPercent / 100)).toFixed(0), 'copper');
    console.log('============================');
    
    // Remove from shopping list
    delete state.shoppingList[buyKey];
    
    saveToLocalStorage();
    updateInventoryFilter();
    renderInventory();
    updateShoppingFilter();
    renderShoppingList();
    
    // Close modal and clear current item
    closeModal('sellServerModal');
    window.currentSellItem = null;
    
    // Auto-open inventory drawer and match shopping drawer's expansion state
    const inventoryDrawer = document.getElementById('drawerInventory');
    const inventoryBtn = document.getElementById('toggleInventory');
    const shoppingDrawer = document.getElementById('drawerShopping');
    
    // Open inventory if not already open
    if (!inventoryDrawer.classList.contains('open')) {
        inventoryDrawer.classList.add('open');
        inventoryBtn.classList.add('active');
    }
    
    // Match shopping drawer's expansion state
    if (shoppingDrawer.classList.contains('expanded')) {
        inventoryDrawer.classList.add('expanded');
    } else {
        inventoryDrawer.classList.remove('expanded');
    }
    if (typeof syncContentAreaPush === 'function') syncContentAreaPush();
    
    console.log('Item successfully moved to inventory on', sellServer.name);
}

window.updateShoppingFilter = function() {
    const filter = document.getElementById('shoppingFilter');
    if (!filter) {
        console.error('Shopping filter element not found');
        return;
    }
    
    const currentValue = filter.value;
    const serverSet = new Set();
    
    // Collect unique server IDs from shopping list
    Object.values(state.shoppingList).forEach(item => {
        if (item && item.server && item.server.id) {
            serverSet.add(item.server.id);
        }
    });
    
    console.log('Shopping list servers:', Array.from(serverSet));
    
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
    if (currentValue && filter.querySelector(`option[value="${currentValue}"]`)) {
        filter.value = currentValue;
    }

    // Rebuild custom dropdown if exists
    if (typeof refreshCustomDropdown === 'function') refreshCustomDropdown(filter);
}

function renderShoppingList() {
    const container = document.getElementById('shoppingList');
    const totalValueContainer = document.getElementById('shoppingTotalValue');
    if (!container || !totalValueContainer) {
        console.error('Shopping list container not found');
        return;
    }

    const filterValue = document.getElementById('shoppingFilter')?.value || 'all';
    const stackItems = document.getElementById('stackShoppingItems')?.checked || false;
    const sortBy = state.shoppingSortBy || 'date';
    
    let items = Object.entries(state.shoppingList)
        .filter(([key, item]) => filterValue === 'all' || item.server.id === parseInt(filterValue));
    
    // Sort based on selected option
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
            items.sort((a, b) => a[1].price - b[1].price);
            break;
        case 'price-desc':
            items.sort((a, b) => b[1].price - a[1].price);
            break;
        case 'date':
        default:
            items.sort((a, b) => b[1].addedAt - a[1].addedAt);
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
        
        const drawer = document.getElementById('drawerShopping');
        const isExpanded = drawer?.classList.contains('expanded') || false;
        const placeholdersHtml = generatePlaceholders(0, 'shopping', isExpanded);
        
        container.innerHTML = `
            <div class="empty-state-small">
                <div class="empty-state-small-icon">🛒</div>
                <p>No items in shopping list</p>
            </div>` + placeholdersHtml;
        return;
    }
    
    // Stack items if enabled
    if (stackItems) {
        const stackedMap = {};
        items.forEach(([key, item]) => {
            const stackKey = `${item.item.id}`;
            if (!stackedMap[stackKey]) {
                stackedMap[stackKey] = {
                    ...item,
                    quantity: 0,
                    totalPrice: 0,
                    servers: []
                };
            }
            stackedMap[stackKey].quantity += item.quantity;
            stackedMap[stackKey].totalPrice += item.price * item.quantity;
            stackedMap[stackKey].servers.push({
                server: item.server,
                price: item.price,
                quantity: item.quantity
            });
        });
        
        items = Object.entries(stackedMap).map(([stackKey, item]) => {
            const avgPrice = Math.floor(item.totalPrice / item.quantity);
            const minPrice = Math.min(...item.servers.map(s => s.price));
            return [stackKey, {
                ...item,
                price: minPrice, // Use minimum price for display
                isStacked: true
            }];
        });
    }
    
    let totalValue = 0;
    
    const itemsHtml = items.map(([key, item]) => {
        const iconUrl = item.item.iconUrl || 
            (item.item.icon ? `https://wow.zamimg.com/images/wow/icons/large/${item.item.icon}.jpg` : null);
        
        const itemValue = item.price * item.quantity;
        totalValue += itemValue;
        
        const serverInfo = item.isStacked 
            ? `${item.servers.length} servers` 
            : item.server.name;
        
        const sellBtnLabel = state.syncMode ? 'SIGN' : 'SELL';
        const sellBtnClass = state.syncMode ? 'btn-sell btn-sign' : 'btn-sell';
        const sellHtml = item.isStacked
            ? ''
            : `<button class="${sellBtnClass}" onclick="window.sellFromShoppingList(${item.item.id}, ${item.server.id})">${sellBtnLabel}</button>`;
        
        const removeKey = item.isStacked ? null : `${item.item.id}_${item.server.id}`;
        const closeHtml = item.isStacked
            ? ''
            : `<button class="shopping-item-close" onclick="removeFromShoppingList('${removeKey}')">×</button>`;
        
        const qualityColor = qualityColors[item.item.quality] || '#ffffff';
        
        // Build tooltip data: server(s) + prices for this card
        let tooltipServers = [];
        if (item.isStacked && item.servers) {
            tooltipServers = item.servers.map(s => ({
                name: s.server.name,
                price: s.price,
                qty: s.quantity
            }));
        } else if (item.server) {
            tooltipServers = [{ name: item.server.name, price: item.price, qty: item.quantity }];
        }
        const tooltipData = JSON.stringify(tooltipServers).replace(/'/g, '&#39;');

        return renderShoppingCard({
            key: key,
            name: item.item.name,
            quality: item.item.quality,
            iconUrl: iconUrl,
            qualityColor: qualityColor,
            serverInfo: serverInfo,
            priceHtml: formatGold(item.price),
            quantity: item.quantity,
            sellHtml: sellHtml,
            closeHtml: closeHtml,
            tooltipData: tooltipData
        });
    });
    
    // Update total value container with smooth gradient interpolation
    const style = getTotalValueStyle(totalValue);
    if (totalValue === 0) {
        totalValueContainer.className = 'inventory-total-value empty-value';
        totalValueContainer.style.removeProperty('border');
        totalValueContainer.style.removeProperty('box-shadow');
        // Remove any inline color/shadow from amount element
        const amountEl = totalValueContainer.querySelector('.total-value-amount');
        if (amountEl) {
            amountEl.style.removeProperty('color');
            amountEl.style.removeProperty('text-shadow');
        }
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
    
    // Generate placeholders after real items using shared cards.js module
    const drawer = document.getElementById('drawerShopping');
    const isExpanded = drawer?.classList.contains('expanded') || false;
    const placeholdersHtml = generatePlaceholders(items.length, 'shopping', isExpanded);
    
    container.innerHTML = itemsHtml.join('') + placeholdersHtml;
}

function removeFromShoppingList(key) {
    if (!key || !state.shoppingList[key]) return;
    delete state.shoppingList[key];
    saveToLocalStorage();
    updateShoppingFilter();
    renderShoppingList();
}

function changeShoppingSort() {
    const sortSelect = document.getElementById('shoppingSort');
    state.shoppingSortBy = sortSelect.value;
    saveToLocalStorage();
    renderShoppingList();
}

document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('shoppingFilter')?.addEventListener('change', renderShoppingList);
    document.getElementById('shoppingSort')?.addEventListener('change', changeShoppingSort);
});
