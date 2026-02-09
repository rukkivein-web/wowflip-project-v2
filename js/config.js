/* ═══════════════════════════════════════════════════════════
   CONFIG.JS - Application Constants & Configuration
   
   Single source of truth for all configuration values.
   Nothing here is mutable at runtime.
═══════════════════════════════════════════════════════════ */

const API_BASE = 'http://localhost:5000/api';
const GOLD_COIN_ASSET = 'assets/gold-coin.svg';

/** WoW item quality colours keyed by quality name (API returns these strings) */
const qualityColors = {
    'POOR':      '#9d9d9d',
    'COMMON':    '#ffffff',
    'UNCOMMON':  '#1eff00',
    'RARE':      '#0070dd',
    'EPIC':      '#a335ee',
    'LEGENDARY': '#ff8000',
    'ARTIFACT':  '#e6cc80',
    'HEIRLOOM':  '#00ccff'
};
