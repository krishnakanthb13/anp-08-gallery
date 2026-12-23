import { CACHE_KEYS } from "../constants.js";

let inMemoryGalleryCache = null;

/**
 * Read cached gallery items and last-refreshed timestamp from memory or localStorage.
 * @param {string} [key=CACHE_KEYS.GALLERY_DATA]
 * @returns {{ items: Array, refreshedAt: string }|null}
 */
export function loadGalleryCache(key = CACHE_KEYS.GALLERY_DATA) {
    if (inMemoryGalleryCache && key === CACHE_KEYS.GALLERY_DATA) {
        return inMemoryGalleryCache;
    }
    try {
        if (typeof globalThis.localStorage !== "undefined") {
            const raw = globalThis.localStorage.getItem(key);
            if (!raw) return null;
            const parsed = JSON.parse(raw);
            if (parsed && Array.isArray(parsed.items)) {
                if (key === CACHE_KEYS.GALLERY_DATA) {
                    inMemoryGalleryCache = parsed;
                }
                return parsed;
            }
        }
    } catch (err) {
        console.warn("[Gallery Cache] Failed to read localStorage:", err);
    }
    return null;
}

/**
 * Save gallery items and timestamp to both in-memory cache and localStorage.
 * On a localStorage quota failure, retries once with a trimmed payload
 * (dropping `tagsList`/`href`) and flags `degraded: true` on the returned payload.
 * @param {Array} items
 * @param {string} [refreshedAt]
 * @param {string} [key=CACHE_KEYS.GALLERY_DATA]
 * @returns {{ items: Array, refreshedAt: string, degraded?: boolean }}
 */
export function saveGalleryCache(items, refreshedAt = new Date().toISOString(), key = CACHE_KEYS.GALLERY_DATA) {
    const payload = { items: Array.isArray(items) ? items : [], refreshedAt };
    if (key === CACHE_KEYS.GALLERY_DATA) {
        inMemoryGalleryCache = payload;
    }
    try {
        if (typeof globalThis.localStorage !== "undefined") {
            globalThis.localStorage.setItem(key, JSON.stringify(payload));
        }
    } catch (err) {
        const isQuota = err && (err.name === "QuotaExceededError" || err.code === 22 || err.code === 1014);
        if (isQuota) {
            try {
                const trimmed = payload.items.map((it) => {
                    const slim = { ...it };
                    delete slim.tagsList;
                    delete slim.href;
                    return slim;
                });
                globalThis.localStorage.setItem(key, JSON.stringify({ items: trimmed, refreshedAt, degraded: true }));
                payload.degraded = true;
            } catch (retryErr) {
                console.warn("[Gallery Cache] Cache exceeds localStorage quota; keeping in-memory only:", retryErr);
                payload.degraded = true;
            }
        } else {
            console.warn("[Gallery Cache] Failed to write localStorage:", err);
        }
    }
    return payload;
}

/**
 * Clear in-memory and persistent gallery cache.
 * @param {string} [key=CACHE_KEYS.GALLERY_DATA]
 */
export function clearGalleryCache(key = CACHE_KEYS.GALLERY_DATA) {
    if (key === CACHE_KEYS.GALLERY_DATA) {
        inMemoryGalleryCache = null;
    }
    try {
        if (typeof globalThis.localStorage !== "undefined") {
            globalThis.localStorage.removeItem(key);
        }
    } catch (err) {
        console.warn("[Gallery Cache] Failed to clear localStorage:", err);
    }
}
