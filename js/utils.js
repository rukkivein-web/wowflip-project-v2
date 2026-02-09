/* ═══════════════════════════════════════════════════════════
   UTILS.JS - Pure Utility / Helper Functions
   
   Stateless helpers used across multiple modules.
   No side-effects, no DOM mutations, no state dependencies.
═══════════════════════════════════════════════════════════ */

/* ── Gold coin (shared asset) ───────────────────────────── */
const GOLD_COIN_SVG = `<img src="${GOLD_COIN_ASSET}" class="gold-icon" alt="">`;

/**
 * Format a copper value as a gold display with coin icon.
 * When state.pricesInKFormat is true: 10000 -> 10K, 100000 -> 100K, 1000000 -> 1M
 * @param {number|null|undefined} copper
 * @returns {string} HTML string
 */
function formatGold(copper) {
    if (copper == null) {
        return '<span style="color: var(--text-muted); font-style: italic;">No listings</span>';
    }
    const gold = Math.floor(copper / 10000);
    let text;
    if (typeof state !== 'undefined' && state.pricesInKFormat) {
        if (gold >= 1000000) {
            text = (gold / 1000000).toFixed(1).replace(/\.0$/, '') + 'M';
        } else if (gold >= 1000) {
            text = (gold / 1000).toFixed(1).replace(/\.0$/, '') + 'K';
        } else {
            text = gold.toLocaleString();
        }
    } else {
        text = gold.toLocaleString();
    }
    return `<span class="gold-display"><span class="gold-amount">${text}</span>${GOLD_COIN_SVG}</span>`;
}

/* ── Turkish → English upper-case mapping ──────────────── */
const TURKISH_MAP = {
    'ı': 'i', 'İ': 'I',
    'ş': 's', 'Ş': 'S',
    'ğ': 'g', 'Ğ': 'G',
    'ü': 'u', 'Ü': 'U',
    'ö': 'o', 'Ö': 'O',
    'ç': 'c', 'Ç': 'C'
};

/**
 * Convert a string to uppercase with proper Turkish → English char mapping.
 * @param {string} str
 * @returns {string}
 */
function toEnglishUpperCase(str) {
    return str.split('').map(ch => TURKISH_MAP[ch] || ch).join('').toUpperCase();
}

/* ── Total-value style tiers (grey → green → lime → orange) */

/**
 * Return dynamic border / glow / text styles for a total-value
 * display based on the copper amount.
 * @param {number} copperValue
 * @returns {{borderColor:string, boxShadow:string, textColor:string, textShadow:string}}
 */
function getTotalValueStyle(copperValue) {
    if (!copperValue || copperValue === 0) {
        return {
            borderColor: 'rgba(255, 255, 255, 0.06)',
            boxShadow: '2px 2px 6px rgba(0, 0, 0, 0.3), -2px -2px 6px rgba(255, 255, 255, 0.02)',
            textColor: 'var(--text-muted)',
            textShadow: 'none'
        };
    }

    const gold = Math.floor(copperValue / 10000);

    // Colour tier endpoints (RGB)
    const TIERS = [
        { threshold: 0,      rgb: [156, 163, 175] },  // grey
        { threshold: 333333, rgb: [30, 255, 0]    },  // uncommon green
        { threshold: 666666, rgb: [190, 227, 41]   },  // lime green
        { threshold: 999999, rgb: [255, 128, 0]    }   // orange
    ];

    // Find which tier we're in
    let startRGB, endRGB, t, glowBase;
    for (let i = TIERS.length - 1; i >= 0; i--) {
        if (gold >= TIERS[i].threshold || i === 0) {
            const next = TIERS[Math.min(i + 1, TIERS.length - 1)];
            startRGB   = TIERS[i].rgb;
            endRGB     = next.rgb;
            const range = next.threshold - TIERS[i].threshold || 1;
            t          = Math.min((gold - TIERS[i].threshold) / range, 1);
            glowBase   = 15 + i * 5;
            break;
        }
    }

    const glowIntensity = glowBase + t * 5;
    const r = Math.round(startRGB[0] + (endRGB[0] - startRGB[0]) * t);
    const g = Math.round(startRGB[1] + (endRGB[1] - startRGB[1]) * t);
    const b = Math.round(startRGB[2] + (endRGB[2] - startRGB[2]) * t);

    return {
        borderColor: `rgb(${r}, ${g}, ${b})`,
        boxShadow:   `2px 2px 6px rgba(0, 0, 0, 0.3), -2px -2px 6px rgba(255, 255, 255, 0.02), 0 0 ${glowIntensity}px rgba(${r}, ${g}, ${b}, 0.5)`,
        textColor:   `rgb(${r}, ${g}, ${b})`,
        textShadow:  `0 0 ${Math.round(glowIntensity * 0.7)}px rgba(${r}, ${g}, ${b}, 0.4)`
    };
}
