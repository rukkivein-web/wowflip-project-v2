/* ═══════════════════════════════════════════════════════════
   SEARCH.JS - Fuzzy Search & Suggestions
   
   Provides Levenshtein-based fuzzy matching for the item
   search bar and renders the suggestion dropdown.
═══════════════════════════════════════════════════════════ */

/* ── Levenshtein distance (classic DP) ──────────────────── */

function levenshteinDistance(str1, str2) {
    const len1 = str1.length;
    const len2 = str2.length;
    const matrix = [];

    for (let i = 0; i <= len1; i++) matrix[i] = [i];
    for (let j = 0; j <= len2; j++) matrix[0][j] = j;

    for (let i = 1; i <= len1; i++) {
        for (let j = 1; j <= len2; j++) {
            const cost = str1[i - 1] === str2[j - 1] ? 0 : 1;
            matrix[i][j] = Math.min(
                matrix[i - 1][j] + 1,
                matrix[i][j - 1] + 1,
                matrix[i - 1][j - 1] + cost
            );
        }
    }
    return matrix[len1][len2];
}

function similarityScore(str1, str2) {
    const longer  = str1.length >= str2.length ? str1 : str2;
    const shorter = str1.length <  str2.length ? str1 : str2;
    if (longer.length === 0) return 1.0;
    return (longer.length - levenshteinDistance(longer, shorter)) / longer.length;
}

/* ── Scoring tiers ──────────────────────────────────────── */

const SCORE_EXACT     = 1000;
const SCORE_CONTAINS  = 800;
const SCORE_PREFIX    = 700;
const SCORE_SUBSEQ    = 600;

/**
 * Return a numeric relevance score for `query` matched against `text`.
 * Higher = better. Returns 0 when there is no meaningful match.
 */
function fuzzyMatch(query, text) {
    const q = query.toLowerCase().trim();
    const t = text.toLowerCase().trim();

    if (t === q) return SCORE_EXACT;
    if (t.includes(q)) return SCORE_CONTAINS;
    if (t.startsWith(q)) return SCORE_PREFIX;

    // Subsequence match
    let ti = 0, qi = 0, matched = 0;
    while (ti < t.length && qi < q.length) {
        if (t[ti] === q[qi]) { matched++; qi++; }
        ti++;
    }
    if (matched === q.length) {
        return SCORE_SUBSEQ * (matched / t.length);
    }

    // Word-level matching
    const qWords = q.split(/\s+/).filter(Boolean);
    const tWords = t.split(/\s+/).filter(Boolean);
    let wordScore = 0;

    for (const qw of qWords) {
        let best = 0;
        for (const tw of tWords) {
            if (tw === qw)          { best = 100; break; }
            if (tw.startsWith(qw))  { best = Math.max(best, 80); }
            else if (tw.includes(qw)) { best = Math.max(best, 60); }
        }
        wordScore += best;
    }
    const avgWordScore = wordScore / qWords.length;

    // Character-level similarity (only for short strings)
    let charScore = 0;
    if (q.length <= 8 && t.length <= 30) {
        charScore = similarityScore(q, t) * 400;
    }

    return Math.max(avgWordScore, charScore);
}

/* ── Search input & suggestion rendering ────────────────── */

let searchDebounce;

function initializeSearchListeners() {
    const searchInput       = document.getElementById('searchInput');
    const searchSuggestions = document.getElementById('searchSuggestions');

    if (!searchInput || !searchSuggestions) {
        console.error('[search] Search elements not found in DOM');
        return;
    }

    searchInput.addEventListener('input', (e) => {
        clearTimeout(searchDebounce);
        const q = e.target.value.trim();
        if (q.length < 2) {
            searchSuggestions.classList.remove('show');
            return;
        }
        searchDebounce = setTimeout(() => searchItems(q), 300);
    });

    // Close suggestions when clicking outside
    document.addEventListener('click', (e) => {
        if (!e.target.closest('.search-container')) {
            searchSuggestions.classList.remove('show');
        }
    });
}

/* ── Core search logic ──────────────────────────────────── */

const MAX_RESULTS = 15;

async function searchItems(query) {
    if (!query || query.trim().length === 0) {
        document.getElementById('searchSuggestions').classList.remove('show');
        return;
    }

    const lowerQuery = query.toLowerCase().trim();
    const results = [];

    // First pass: fast exact / substring checks
    for (let i = 0; i < state.items.length && results.length < MAX_RESULTS * 3; i++) {
        const item = state.items[i];
        const lowerName = item.name.toLowerCase();

        if (lowerName === lowerQuery) {
            results.push({ item, score: SCORE_EXACT });
        } else if (lowerName.includes(lowerQuery)) {
            results.push({ item, score: SCORE_CONTAINS });
        } else if (lowerName.startsWith(lowerQuery)) {
            results.push({ item, score: SCORE_PREFIX });
        } else if (results.length < MAX_RESULTS) {
            const score = fuzzyMatch(query, item.name);
            if (score > 20) results.push({ item, score });
        }
    }

    const scoredItems = results
        .sort((a, b) => b.score - a.score)
        .slice(0, MAX_RESULTS);

    renderSuggestions(scoredItems);
}

/* ── Suggestion dropdown rendering ──────────────────────── */

function renderSuggestions(scoredItems) {
    const container = document.getElementById('searchSuggestions');

    if (!scoredItems.length) {
        container.innerHTML = '<div class="suggestion-item" style="justify-content:center;color:var(--text-muted);">No items found</div>';
        container.classList.add('show');
        return;
    }

    container.innerHTML = scoredItems.map(({ item }) => {
        const iconHtml = `<div class="suggestion-icon-placeholder" data-item-id="${item.id}" data-media-id="${item.media_id || ''}">
            <div class="placeholder-icon-large" style="width:40px;height:40px;display:flex;">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="#6b7280">
                    <path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zM9 17H7v-7h2v7zm4 0h-2V7h2v10zm4 0h-2v-4h2v4z"/>
                </svg>
            </div>
        </div>`;

        return `<div class="suggestion-item" onclick="selectItem(${item.id})">
            ${iconHtml}
            <div class="suggestion-info">
                <div class="suggestion-name" style="color:${qualityColors[item.quality] || '#ffffff'}">${item.name}</div>
                <div class="suggestion-details">${item.item_class || 'Unknown'} • Level ${item.level || 'N/A'}</div>
            </div>
        </div>`;
    }).join('');

    container.classList.add('show');

    // Lazy-load icons after rendering
    scoredItems.forEach(({ item }) => {
        if (item.media_id) loadIconAsync(item.id, item.media_id);
    });
}

/* ── Item selection ─────────────────────────────────────── */

async function selectItem(itemId) {
    const item = state.items.find(i => i.id === itemId);
    if (!item) return;

    document.getElementById('searchSuggestions').classList.remove('show');
    document.getElementById('searchInput').value = '';

    addTab(item);
}
