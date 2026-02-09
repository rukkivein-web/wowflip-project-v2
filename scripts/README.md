# Scripts

## aggregate-prices.js

Önbellek fiyat dosyalarını (cache/prices_*.json) tek bir özet dosyaya dönüştürür.

**Kullanım:**
```bash
node scripts/aggregate-prices.js
```

Çıktı: `cache/prices_aggregated.json`

Cache modunda (USE_CACHE_DATA=true) fiyatlar bu dosyadan okunur.
