/* ═══════════════════════════════════════════════════════════
   SERVERS.JS - Server Selection Modal
   
   Renders the checkbox list inside the Servers modal,
   handles filter / select-all / apply logic.
   Server IDs ↔ connected_realm_ids mapping lives here.
═══════════════════════════════════════════════════════════ */

/** Filter toggle state (not persisted) */
if (typeof showSelectedOnly === 'undefined') {
    window.showSelectedOnly = false;
}

/** Server sort state */
window.serverSortMode = 'alpha'; // 'alpha' | 'alpha_desc' | 'population'

/** Placeholder population data */
function getServerPopulation(serverId) {
    // Deterministic pseudo-random population from server ID
    const seed = (serverId * 2654435761) >>> 0;
    return 1000 + (seed % 29001); // 1000 to 30000
}

function getPopulationLabel(pop) {
    if (pop >= 20000) return 'High';
    if (pop >= 10000) return 'Medium';
    return 'Low';
}

/* ── Search filter ──────────────────────────────────────── */

function filterServers() {
    const query = document.getElementById('serverSearch').value.toLowerCase();
    document.getElementById('serverSelection').querySelectorAll('.server-checkbox').forEach(el => {
        const label = el.querySelector('.server-name-label')?.textContent.toLowerCase() || el.querySelector('label').textContent.toLowerCase();
        el.style.display = label.includes(query) ? 'flex' : 'none';
    });
}

/* ── Show selected / all toggle ─────────────────────────── */

function toggleShowSelected() {
    window.showSelectedOnly = !window.showSelectedOnly;
    const btns = [document.getElementById('showSelectedBtn'), document.getElementById('showSelectedBtn2')];
    btns.forEach(btn => {
        if (btn) {
            btn.textContent = window.showSelectedOnly ? 'SHOW ALL' : 'SHOW SELECTED';
            btn.classList.toggle('active-sort', window.showSelectedOnly);
        }
    });
    renderServerSelection();
}

/* ── Server sort toggle ─────────────────────────────────── */

function cycleServerSort() {
    const order = ['alpha', 'alpha_desc', 'population'];
    const idx = order.indexOf(window.serverSortMode);
    window.serverSortMode = order[(idx + 1) % order.length];
    const iconEl = document.getElementById('serverSortIcon');
    if (iconEl) {
        if (window.serverSortMode === 'alpha') iconEl.src = 'assets/sortaz.svg';
        else if (window.serverSortMode === 'alpha_desc') iconEl.src = 'assets/sortza.svg';
        else iconEl.src = 'assets/population.svg';
    }
    const btn = document.getElementById('serverSortBtn');
    if (btn) btn.classList.toggle('active-sort', window.serverSortMode === 'population');
    renderServerSelection();
}

/* ── Render server checkboxes ───────────────────────────── */

function renderServerSelection() {
    const container = document.getElementById('serverSelection');
    if (state.servers.length === 0) {
        container.innerHTML = '<div class="loading">Loading servers...</div>';
        return;
    }

    let sorted = [...state.servers];
    
    // Sort
    if (window.serverSortMode === 'population') {
        sorted.sort((a, b) => getServerPopulation(b.id) - getServerPopulation(a.id));
    } else if (window.serverSortMode === 'alpha_desc') {
        sorted.sort((a, b) => b.name.localeCompare(a.name));
    } else {
        sorted.sort((a, b) => a.name.localeCompare(b.name));
    }

    if (window.showSelectedOnly) {
        sorted = sorted.filter(s => state.tempSelectedServers.includes(s.id));
    }

    container.innerHTML = sorted.map(s => {
        const checked = state.tempSelectedServers.includes(s.id) ? 'checked' : '';
        const pop = getServerPopulation(s.id);
        const popLabel = getPopulationLabel(pop);
        const popClass = pop >= 20000 ? 'pop-high' : pop >= 10000 ? 'pop-medium' : 'pop-low';
        return `<div class="server-checkbox">
            <input type="checkbox" id="server_${s.id}" value="${s.id}" ${checked} onchange="toggleTempServer(${s.id})">
            <label for="server_${s.id}" class="server-name-label">${s.name}</label>
            <span class="server-population ${popClass}">
                <span class="pop-tag">${popLabel}</span>
                <span class="pop-number">${pop.toLocaleString()}</span>
            </span>
        </div>`;
    }).join('');
}

function sortServers() { renderServerSelection(); }

/* ── Selection helpers ──────────────────────────────────── */

function toggleTempServer(serverId) {
    const idx = state.tempSelectedServers.indexOf(serverId);
    if (idx > -1) state.tempSelectedServers.splice(idx, 1);
    else          state.tempSelectedServers.push(serverId);
}

function selectAllServers() {
    state.tempSelectedServers = state.servers.map(s => s.id);
    renderServerSelection();
}

function deselectAllServers() {
    state.tempSelectedServers = [];
    renderServerSelection();
}

/* ── Apply & persist ────────────────────────────────────── */

function applyServerSelection() {
    const realmIds = state.tempSelectedServers.map(id => {
        const srv = state.servers.find(s => s.id === id);
        return srv ? srv.connected_realm_id : null;
    }).filter(Boolean);

    state.selectedServers = [...new Set(realmIds)];
    state.priceCache = {};

    saveToLocalStorage();
    closeModal('serversModal');

    state.currentTabs.forEach(tab => loadPrices(tab.item, tab.id));
}

/* ── Region switch (EU / US) ────────────────────────────── */

function switchServerRegion(region) {
    document.getElementById('serverTabEU')?.classList.toggle('active', region === 'eu');
    document.getElementById('serverTabUS')?.classList.toggle('active', region === 'us');
    loadServersByRegion(region).then(() => {
        renderServerSelection();
    });
}

/* ── Modal init (restore temp selection from saved servers) */

function initServersModal() {
    document.getElementById('serverTabEU')?.classList.toggle('active', state.serverRegion === 'eu');
    document.getElementById('serverTabUS')?.classList.toggle('active', state.serverRegion === 'us');
    [document.getElementById('showSelectedBtn'), document.getElementById('showSelectedBtn2')].forEach(btn => {
        if (btn) { btn.textContent = 'SHOW SELECTED'; btn.classList.remove('active-sort'); }
    });

    window.serverSortMode = 'alpha';
    const iconEl = document.getElementById('serverSortIcon');
    if (iconEl) iconEl.src = 'assets/sortaz.svg';

    state.tempSelectedServers = [];
    state.selectedServers.forEach(crid => {
        state.servers
            .filter(s => s.connected_realm_id === crid)
            .forEach(s => state.tempSelectedServers.push(s.id));
    });
    renderServerSelection();
}
