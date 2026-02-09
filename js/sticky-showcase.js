/* ═══════════════════════════════════════════════════════════
   STICKY-SHOWCASE.JS - Sticky Item Showcase on Scroll
   
   When the user scrolls past the item showcase, a compact
   sticky header appears showing item info, prices, and
   mini tab toggles.  Performance-safe: uses rAF throttling,
   MutationObserver (no deprecated DOM events), and avoids
   monkey-patching native prototypes.
═══════════════════════════════════════════════════════════ */

let stickyContainer  = null;
let originalShowcase = null;
let showcaseData     = null;

/* ── Create / get the sticky DOM element ────────────────── */

function createStickyContainer() {
    if (!stickyContainer) {
        stickyContainer = document.createElement('div');
        stickyContainer.className = 'item-showcase-sticky';
        stickyContainer.innerHTML = '<div class="item-showcase-sticky-inner"></div>';
        document.body.appendChild(stickyContainer);
    }
    return stickyContainer;
}

/* ── Extract data from the full-size showcase ───────────── */

function updateStickyContent(showcase) {
    if (!showcase) return;

    const icon        = showcase.querySelector('.item-icon-large, .placeholder-icon-large');
    const iconSrc     = icon?.tagName === 'IMG' ? icon.src : null;
    const iconStyle   = icon?.getAttribute('style') || '';
    const isPlaceholder = icon?.classList.contains('placeholder-icon-large');

    const nameEl  = showcase.querySelector('.item-name');
    const statsEl = showcase.querySelector('.item-stats');

    // Gather current price-grid values
    const prices = { minPrice: null, maxPrice: null, avgPrice: null, profit: null };
    const priceGrid = document.querySelector('.price-grid');
    if (priceGrid) {
        priceGrid.querySelectorAll('.price-stat').forEach(stat => {
            const label = stat.querySelector('.price-label')?.textContent?.trim() || '';
            const value = stat.querySelector('.price-value')?.textContent?.trim();
            if (value && value !== '-') {
                if (label.includes('MIN'))    prices.minPrice = value;
                else if (label.includes('MAX')) prices.maxPrice = value;
                else if (label.includes('AVG')) prices.avgPrice = value;
                else if (label.includes('PROFIT')) prices.profit = value;
            }
        });
    }

    showcaseData = {
        iconSrc, iconStyle, isPlaceholder,
        name: nameEl?.textContent || '',
        nameStyle: nameEl?.getAttribute('style') || '',
        stats: statsEl?.innerHTML || '',
        prices
    };
}

/* ── Render the sticky bar content ──────────────────────── */

const FALLBACK_SVG = `<svg width="24" height="24" viewBox="0 0 24 24" fill="#6b7280">
    <path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zM9 17H7v-7h2v7zm4 0h-2V7h2v10zm4 0h-2v-4h2v4z"/>
</svg>`;

function renderStickyContent() {
    if (!stickyContainer || !showcaseData) return;
    const inner = stickyContainer.querySelector('.item-showcase-sticky-inner');
    if (!inner) return;

    // Icon
    const iconHtml = showcaseData.iconSrc
        ? `<img src="${showcaseData.iconSrc}" class="item-icon-small" style="${showcaseData.iconStyle}">`
        : `<div class="placeholder-icon-small" style="${showcaseData.iconStyle}">${FALLBACK_SVG}</div>`;

    // Price badges only (no ID, RANK, ILEVEL in sticky bar)
    const { minPrice, maxPrice, avgPrice, profit } = showcaseData.prices || {};
    let statsHtml = '';
    if (minPrice && minPrice !== '-') statsHtml += `<span class="price-badge-small"><span class="price-label">Min:</span><span class="price-value">${minPrice}</span></span>`;
    if (maxPrice && maxPrice !== '-') statsHtml += `<span class="price-badge-small"><span class="price-label">Max:</span><span class="price-value">${maxPrice}</span></span>`;
    if (avgPrice && avgPrice !== '-') statsHtml += `<span class="price-badge-small"><span class="price-label">Avg:</span><span class="price-value">${avgPrice}</span></span>`;
    if (profit   && profit   !== '-') statsHtml += `<span class="price-badge-small profit"><span class="price-label">Profit:</span><span class="price-value">${profit}</span></span>`;

    // Mini tab toggles: icon + first letter of item name
    const tabs     = state.currentTabs || [];
    const activeId = state.activeTabId;
    const tabsHtml = tabs.length ? tabs.map(tab => {
        const active = tab.id === activeId;
        const name = tab.item?.name || '?';
        const firstLetter = (name.charAt(0) || '?').toUpperCase();
        const itemId = tab.item?.id ?? tab.id;
        const iconUrl = typeof getCachedIconUrl === 'function' ? getCachedIconUrl(tab.item?.media_id) : null;
        const iconHtml = iconUrl
            ? `<img src="${iconUrl}" alt="" class="mini-tab-icon" onerror="this.style.display='none'">`
            : (tab.item?.media_id ? `<span data-tab-item-id="${itemId}" class="mini-tab-icon-wrap"></span>` : '');
        if (tab.item?.media_id && !iconUrl && typeof loadTabIconAsync === 'function') {
            loadTabIconAsync(itemId, tab.item.media_id);
        }
        return `<span class="mini-tab-toggle ${active ? 'active' : ''}"
            onclick="switchToTab(${tab.id})" title="${name}"
            style="cursor:pointer;border-radius:4px;
                   background:${active ? 'rgba(255,128,0,0.15)' : 'rgba(0,0,0,0.2)'};
                   border:1px solid ${active ? 'rgba(255,128,0,0.4)' : 'rgba(255,255,255,0.054)'};
                   transition:all .2s ease;display:inline-flex;align-items:center;justify-content:center;gap:0.15rem;padding:0.2rem 0.35rem;line-height:1;">
            ${iconHtml}<span class="mini-tab-letter">${firstLetter}</span></span>`;
    }).join('') : '';

    inner.innerHTML = `
        ${iconHtml}
        <div class="item-info-small">
            <h3 class="item-name-small" style="${showcaseData.nameStyle}">${showcaseData.name}</h3>
            <div class="item-stats-small">${statsHtml}</div>
        </div>
        ${tabsHtml ? `<div class="item-tabs-small">${tabsHtml}</div>` : ''}`;
}

/* ── Scroll handler ─────────────────────────────────────── */

const HEADER_HEIGHT = 90;
const SCROLL_THRESHOLD = 250;

function handleShowcaseScroll() {
    originalShowcase = document.querySelector('.page-content.active .item-showcase');
    if (!originalShowcase) {
        if (stickyContainer) stickyContainer.classList.remove('visible');
        return;
    }

    createStickyContainer();
    const rect = originalShowcase.getBoundingClientRect();
    const isOut = rect.bottom < (HEADER_HEIGHT - SCROLL_THRESHOLD);

    if (isOut) {
        if (!stickyContainer.classList.contains('visible')) {
            updateStickyContent(originalShowcase);
            renderStickyContent();
        }
        stickyContainer.classList.add('visible');
    } else {
        stickyContainer.classList.remove('visible');
    }
}

/* ── Margin syncing with content area ───────────────────── */

function adjustStickyContainerMargins() {
    if (!stickyContainer) return;
    const contentArea = document.querySelector('.page-content.active .content-area');
    if (!contentArea) return;

    const styles = window.getComputedStyle(contentArea);
    stickyContainer.style.marginLeft  = styles.marginLeft;
    stickyContainer.style.marginRight = styles.marginRight;

    // Force repaint
    stickyContainer.style.opacity = '0.99';
    requestAnimationFrame(() => { stickyContainer.style.opacity = ''; });
}

window.adjustStickyContainerMargins = adjustStickyContainerMargins;

/* ── Bootstrap listeners ────────────────────────────────── */

document.addEventListener('DOMContentLoaded', () => {
    // Throttled scroll via rAF
    let ticking = false;
    window.addEventListener('scroll', () => {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(() => {
            handleShowcaseScroll();
            adjustStickyContainerMargins();
            ticking = false;
        });
    });

    handleShowcaseScroll();
    adjustStickyContainerMargins();

    // Watch content-area class/style changes for drawer transitions
    const contentArea = document.querySelector('.content-area');
    if (contentArea) {
        new MutationObserver(adjustStickyContainerMargins)
            .observe(contentArea, { attributes: true, attributeFilter: ['class', 'style'] });

        contentArea.addEventListener('transitionend', e => {
            if (e.propertyName === 'margin-left' || e.propertyName === 'margin-right') {
                adjustStickyContainerMargins();
            }
        });
    }

    // Watch tab-contents for price updates
    const tabContents = document.getElementById('tabContents');
    if (tabContents) {
        new MutationObserver(() => {
            const showcase = document.querySelector('.item-showcase');
            if (showcase && stickyContainer?.classList.contains('visible')) {
                updateStickyContent(showcase);
                renderStickyContent();
            }
        }).observe(tabContents, { childList: true, subtree: true, characterData: true });
    }
});

// NOTE: The original code monkey-patched EventTarget.prototype.addEventListener
// and wrapped switchToTab. Both patterns have been removed for safety.
// The MutationObserver on tabContents already covers price/tab updates.
