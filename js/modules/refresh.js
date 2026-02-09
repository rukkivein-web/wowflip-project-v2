/* ═══════════════════════════════════════════════════════════
   REFRESH MODULE - Refresh cooldown, credit badge, messages
   Depends: tabs (loadPrices), state, saveToLocalStorage
═══════════════════════════════════════════════════════════ */

const REFRESH_COOLDOWN_SEC = 30;

let refreshCooldownInterval = null;
let refreshMessageHideTimeout = null;
let refreshMessageClearTimeout = null;

function priceDataSignature(data) {
    if (!data || !Array.isArray(data)) return '';
    return data
        .map(s => `${s.connected_realm_id ?? s.server_id}:${s.min_price ?? ''}`)
        .sort()
        .join('|');
}

function getRefreshIds() {
    const isExplorer = state.currentPage === 'explorer';
    return {
        badge: isExplorer ? 'explorerRefreshCooldownBadge' : 'refreshCooldownBadge',
        btn: isExplorer ? 'explorerRefreshBtn' : 'refreshBtn',
        message: isExplorer ? 'explorerRefreshMessage' : 'refreshMessage'
    };
}

function updateRefreshCreditBadge() {
    const els = ['refreshCreditBadge', 'explorerRefreshCreditBadge'].map(id => document.getElementById(id)).filter(Boolean);
    const credits = (state.accountCredit ?? 0);
    els.forEach(el => { el.textContent = `${credits} credits left.`; });
}

window.setAccountCredit = function(credits) {
    state.accountCredit = credits;
    updateRefreshCreditBadge();
};

function updateRefreshCooldownBadge() {
    const badges = ['refreshCooldownBadge', 'explorerRefreshCooldownBadge'].map(id => document.getElementById(id)).filter(Boolean);
    const btns = ['refreshBtn', 'explorerRefreshBtn'].map(id => document.getElementById(id)).filter(Boolean);
    if (badges.length === 0) return;

    const now = Date.now();
    const until = state.refreshCooldownUntil || 0;

    if (until <= now && state.refreshDataArrived !== false) {
        badges.forEach(b => { b.textContent = ''; b.style.display = 'none'; });
        btns.forEach(b => {
            b.disabled = false;
            b.classList.remove('refresh-cooldown-active', 'refresh-updating');
            const icon = b.querySelector('.item-showcase-refresh-icon');
            if (icon) icon.src = icon.src.replace(/refresh-gray\.svg/, 'refresh.svg');
        });
        if (refreshCooldownInterval) {
            clearInterval(refreshCooldownInterval);
            refreshCooldownInterval = null;
        }
        return;
    }

    const left = Math.ceil((until - now) / 1000);
    const isUpdating = state.refreshDataArrived === false;
    const displayText = isUpdating ? 'Updating...' : `${String(Math.floor(left / 60)).padStart(2, '0')}:${String(left % 60).padStart(2, '0')} cooldown.`;
    badges.forEach(b => { b.textContent = displayText; b.style.display = 'inline-block'; });
    btns.forEach(b => {
        b.disabled = true;
        b.classList.add('refresh-cooldown-active');
        if (isUpdating) b.classList.add('refresh-updating');
        else b.classList.remove('refresh-updating');
        const icon = b.querySelector('.item-showcase-refresh-icon');
        if (icon) icon.src = icon.src.replace(/refresh\.svg/, 'refresh-gray.svg');
    });

    if (!refreshCooldownInterval) {
        refreshCooldownInterval = setInterval(updateRefreshCooldownBadge, 1000);
    }
}

function showRefreshMessage(text) {
    if (refreshMessageHideTimeout) clearTimeout(refreshMessageHideTimeout);
    if (refreshMessageClearTimeout) clearTimeout(refreshMessageClearTimeout);

    const els = ['refreshMessage', 'explorerRefreshMessage'].map(id => document.getElementById(id)).filter(Boolean);
    if (els.length === 0) return;

    els.forEach(el => {
        el.textContent = text;
        el.classList.remove('visible');
    });
    requestAnimationFrame(() => {
        requestAnimationFrame(() => {
            els.forEach(el => el.classList.add('visible'));
        });
    });

    refreshMessageHideTimeout = setTimeout(() => {
        els.forEach(el => el.classList.remove('visible'));
        refreshMessageClearTimeout = setTimeout(() => {
            els.forEach(el => { el.textContent = ''; });
            refreshMessageClearTimeout = null;
        }, 1100);
        refreshMessageHideTimeout = null;
    }, 2000);
}

async function refreshCurrentItem() {
    if (!state.currentItem || !state.activeTabId) {
        showRefreshMessage('Select an item first.');
        return;
    }
    if (state.selectedServers.length === 0) {
        showRefreshMessage('Select servers first.');
        return;
    }

    const now = Date.now();
    if (state.refreshCooldownUntil && state.refreshCooldownUntil > now) return;

    const cacheKey = `${state.currentItem.id}_${state.selectedServers.join(',')}`;
    const oldData = state.priceCache[cacheKey] || null;
    const oldSig = priceDataSignature(oldData);

    delete state.priceCache[cacheKey];
    saveToLocalStorage();

    state.refreshDataArrived = false;
    updateRefreshCooldownBadge();

    const ok = await loadPrices(state.currentItem, state.activeTabId);

    const newData = state.priceCache[cacheKey] || null;
    const newSig = priceDataSignature(newData);
    const dataChanged = oldSig !== newSig;

    state.refreshDataArrived = true;
    state.refreshCooldownUntil = Date.now() + REFRESH_COOLDOWN_SEC * 1000;
    updateRefreshCooldownBadge();

    if (ok) {
        showRefreshMessage(dataChanged ? 'Data updated.' : 'Data unchanged, your credit has been refunded.');
    } else {
        if (oldData) state.priceCache[cacheKey] = oldData;
        showRefreshMessage('Refresh failed. Check API.');
    }
}

window.refreshCurrentItem = refreshCurrentItem;
