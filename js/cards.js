/* ═══════════════════════════════════════════════════════════
   CARDS.JS - Shared Card Rendering Module
   
   Single source of truth for all list card HTML generation.
   Shopping items, inventory items, and their placeholders
   all use the same HTML structure per type, guaranteeing
   pixel-perfect alignment via CSS Grid.
   
   ARCHITECTURE:
   ┌─────────────────────────────────────────────────────┐
   │  Shopping Card Grid (5 columns):                    │
   │  [close] [icon] [info] [qty] [action]               │
   │                                                     │
   │  Inventory Card Grid (4 columns):                   │
   │  [icon] [info] [qty] [action]                       │
   └─────────────────────────────────────────────────────┘
   
   Both real items and placeholder skeletons produce the
   same number of children in the same order, so CSS Grid
   aligns them identically.
═══════════════════════════════════════════════════════════ */

/**
 * Render a shopping list item card.
 * @param {Object} opts
 * @param {string} opts.key           - Unique key (itemId_serverId)
 * @param {string} opts.name          - Item name
 * @param {number} opts.quality       - Item quality (0-8)
 * @param {string} opts.iconUrl       - Full icon URL (or null)
 * @param {string} opts.qualityColor  - Hex color for quality border
 * @param {string} opts.serverInfo    - Server name or "N server(s)"
 * @param {string} opts.priceHtml     - Formatted price HTML
 * @param {number} opts.quantity      - Item quantity
 * @param {string} opts.sellHtml      - Sell button HTML (or empty)
 * @param {string} opts.closeHtml     - Close button HTML (or empty)
 * @returns {string} HTML string
 */
function renderShoppingCard(opts) {
    const iconHtml = opts.iconUrl
        ? `<img src="${opts.iconUrl}" alt="${opts.name}" class="shopping-icon" style="border-color: ${opts.qualityColor}; box-shadow: 0 0 8px ${opts.qualityColor}40, 2px 2px 6px rgba(0, 0, 0, 0.3);">`
        : `<div class="placeholder-icon-inv" style="border-color: ${opts.qualityColor}; box-shadow: 0 0 8px ${opts.qualityColor}40, 2px 2px 6px rgba(0, 0, 0, 0.3);">📦</div>`;

    const dataAttr = opts.tooltipData ? ` data-tooltip-servers='${opts.tooltipData}'` : '';
    return `<div class="shopping-item"${dataAttr}>
        ${iconHtml}
        ${opts.closeHtml || ''}
        <div class="shopping-item-info">
            <div class="shopping-item-name quality-${opts.quality}">${opts.name}</div>
            <div class="shopping-item-details-line">
                <span class="shopping-item-server">${opts.serverInfo}</span>
                <span class="shopping-item-details-sep"> • </span>
                <span class="shopping-item-gold">${opts.priceHtml}</span>
            </div>
        </div>
        <div class="inventory-quantity">×${opts.quantity}</div>
        ${opts.sellHtml || '<span class="shopping-action-spacer"></span>'}
    </div>`;
}

/**
 * Render a shopping placeholder skeleton card.
 * Same 5-child structure as renderShoppingCard.
 * @param {number} opacity - Card opacity (0-1)
 * @param {number} [zIndex=0] - Z-index
 * @returns {string} HTML string
 */
function renderShoppingPlaceholder(opacity, zIndex = 0) {
    return `<div class="placeholder-item shopping-placeholder-item" style="opacity: ${opacity}; z-index: ${zIndex};">
        <div class="placeholder-close-slot"></div>
        <div class="placeholder-slot"></div>
        <div class="placeholder-item-info">
            <div class="placeholder-text placeholder-name"></div>
            <div class="placeholder-text placeholder-details"></div>
            <div class="placeholder-gold"></div>
        </div>
        <div class="placeholder-quantity"></div>
        <div class="placeholder-button"></div>
    </div>`;
}

/**
 * Render an inventory item card.
 * @param {Object} opts
 * @param {string} opts.name          - Item name
 * @param {number} opts.quality       - Item quality
 * @param {string} opts.iconHtml      - Complete icon HTML (img or placeholder-icon-inv)
 * @param {string} opts.serverName    - Server name
 * @param {string} opts.priceHtml     - Formatted price HTML
 * @param {number} opts.quantity      - Item quantity
 * @param {string} opts.actionHtml    - Action button HTML (SOLD, etc.)
 * @returns {string} HTML string
 */
function renderInventoryCard(opts) {
    const dataAttr = opts.tooltipData ? ` data-tooltip-servers='${opts.tooltipData}'` : '';
    return `<div class="inventory-item"${dataAttr}>
        ${opts.iconHtml}
        <div class="inventory-item-info">
            <div class="inventory-item-name quality-${opts.quality}">${opts.name}</div>
            <div class="inventory-item-details-line">
                <span class="inventory-item-server">${opts.serverName}</span>
                <span class="inventory-item-details-sep"> • </span>
                <span class="inventory-item-gold">${opts.priceHtml}</span>
            </div>
        </div>
        <div class="inventory-quantity">${opts.quantity}x</div>
        ${opts.actionHtml}
    </div>`;
}

/**
 * Render an inventory placeholder skeleton card.
 * Same 4-child structure as renderInventoryCard.
 * @param {number} opacity - Card opacity (0-1)
 * @param {number} [zIndex=0] - Z-index
 * @returns {string} HTML string
 */
function renderInventoryPlaceholder(opacity, zIndex = 0) {
    return `<div class="inventory-item placeholder-item" style="opacity: ${opacity}; z-index: ${zIndex};">
        <div class="placeholder-icon"></div>
        <div class="inventory-item-info">
            <div class="placeholder-text placeholder-name"></div>
            <div class="inventory-item-details-line">
                <div class="placeholder-text placeholder-details"></div>
            </div>
            <div class="placeholder-gold"></div>
        </div>
        <div class="placeholder-quantity"></div>
        <div class="placeholder-button"></div>
    </div>`;
}

/**
 * Generate a set of placeholder cards with decreasing opacity.
 * @param {number} currentItemCount - Number of real items already rendered
 * @param {'shopping'|'inventory'} type - Card type
 * @param {boolean} isExpanded - Whether the drawer is in expanded (2-column) mode
 * @returns {string} Combined HTML of all visible placeholders
 */
function generatePlaceholders(currentItemCount, type, isExpanded) {
    const ITEMS_PER_ROW = isExpanded ? 2 : 1;
    const MAX_ROWS = 5;
    const OPACITY_DECREASE = 0.20;
    const renderFn = type === 'shopping' ? renderShoppingPlaceholder : renderInventoryPlaceholder;

    const allPlaceholders = [];

    // Main rows with decreasing opacity
    for (let row = 0; row < MAX_ROWS; row++) {
        const opacity = Math.max(0.2, 1.0 - (row * OPACITY_DECREASE));
        if (opacity < 0.2) break;

        for (let col = 0; col < ITEMS_PER_ROW; col++) {
            allPlaceholders.push(renderFn(opacity, 0));
        }
    }

    // Final row at 5% opacity
    for (let col = 0; col < ITEMS_PER_ROW; col++) {
        allPlaceholders.push(renderFn(0.05, 0));
    }

    // Only show placeholders for slots not occupied by real items.
    const inner = allPlaceholders.slice(currentItemCount).join('');

    // Expanded mode: output placeholders as direct grid children so they fill
    // cells (0,1), (1,0), (1,1)... alongside items. No wrapper — avoids empty
    // cell to the right of the first item.
    // Mini mode: wrap in fade-zone for flex + overflow clipping.
    return isExpanded ? inner : `<div class="placeholder-fade-zone">${inner}</div>`;
}

/* clipPlaceholderZone removed — CSS flex: 1 1 0px + margin-bottom
   now handles sizing automatically without JS measurement. */
