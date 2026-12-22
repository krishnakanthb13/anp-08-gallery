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
 * @param {Array} items
 * @param {string} [refreshedAt]
 * @param {string} [key=CACHE_KEYS.GALLERY_DATA]
 * @returns {{ items: Array, refreshedAt: string }}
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
        console.warn("[Gallery Cache] Failed to write localStorage:", err);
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
