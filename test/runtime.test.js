/**
 * @jest-environment jsdom
 */
import { describe, it, expect, afterEach, beforeAll } from "@jest/globals";
import { TextEncoder, TextDecoder } from "node:util";
import { buildGalleryHtml } from "../lib/htmlBuilder.js";

let JSDOM;

beforeAll(async () => {
    if (typeof globalThis.TextEncoder === "undefined") globalThis.TextEncoder = TextEncoder;
    if (typeof globalThis.TextDecoder === "undefined") globalThis.TextDecoder = TextDecoder;
    const mod = await import("jsdom");
    JSDOM = mod.JSDOM || mod.default?.JSDOM;
});

const ioInstances = [];

class FakeIntersectionObserver {
    constructor(callback, options = {}) {
        this.callback = callback;
        this.options = options;
        this.targets = new Set();
        ioInstances.push(this);
    }
    observe(target) {
        this.targets.add(target);
    }
    unobserve(target) {
        this.targets.delete(target);
    }
    disconnect() {
        this.targets.clear();
    }
    trigger(isIntersecting = true) {
        this.callback([...this.targets].map((target) => ({ isIntersecting, target })));
    }
}

function makeItems(count) {
    return Array.from({ length: count }, (_, i) => ({
        src: `https://images.amplenote.com/${i}.png`,
        noteUuid: "n1",
        noteName: "Note",
        caption: `cap ${i}`,
        tagsList: ["t"],
        isAmplenote: true,
    }));
}

function boot(html) {
    ioInstances.length = 0;
    return new JSDOM(html, {
        runScripts: "dangerously",
        url: "https://amplenote.com/",
        beforeParse(window) {
            window.IntersectionObserver = FakeIntersectionObserver;
            window.setTimeout = (fn, ms, ...args) => {
                const timer = setTimeout(fn, ms, ...args);
                if (timer && typeof timer.unref === "function") timer.unref();
                return timer;
            };
        },
    });
}

describe("buildGalleryHtml — runtime behavior (jsdom)", () => {
    let dom;
    afterEach(() => {
        if (dom) dom.window.close();
        dom = null;
    });

    it("loads subsequent grid chunks when the scroll sentinel intersects", () => {
        dom = boot(buildGalleryHtml(makeItems(130), { view: "fullscreen", isEmbed: true }));
        const { document } = dom.window;

        expect(document.querySelectorAll("#gallery-grid .card")).toHaveLength(60);
        const sentinelIo = ioInstances.find((io) => io.options.rootMargin === "600px");
        const sentinel = document.getElementById("grid-sentinel");
        expect(sentinelIo).toBeTruthy();
        expect(sentinel).toBeTruthy();
        expect(sentinelIo.targets.has(sentinel)).toBe(true);

        sentinelIo.trigger(true);
        expect(document.querySelectorAll("#gallery-grid .card")).toHaveLength(120);

        sentinelIo.trigger(true);
        expect(document.querySelectorAll("#gallery-grid .card")).toHaveLength(130);
        expect(document.getElementById("grid-sentinel")).toBeNull();
    });

    it("self-heals a broken card on reconnect in Lazy On mode", () => {
        dom = boot(buildGalleryHtml(makeItems(3), { view: "fullscreen", isEmbed: true }));
        const { window } = dom;
        const { document } = window;

        const cardIo = ioInstances.find((io) => io.options.rootMargin === "120px");
        expect(cardIo).toBeTruthy();
        cardIo.trigger(true);

        const firstCard = document.querySelector('#gallery-grid .card[data-item-key="n1|https://images.amplenote.com/0.png"]');
        expect(firstCard).toBeTruthy();
        const img = firstCard.querySelector(".media-wrap img");
        expect(img.getAttribute("src")).toBe("https://images.amplenote.com/0.png");

        img.dispatchEvent(new window.Event("error"));
        expect(firstCard.classList.contains("is-broken")).toBe(true);
        expect(firstCard.classList.contains("is-broken-hidden")).toBe(true);

        window.dispatchEvent(new window.Event("online"));

        const healedCard = document.querySelector('#gallery-grid .card[data-item-key="n1|https://images.amplenote.com/0.png"]');
        expect(healedCard).toBeTruthy();
        expect(healedCard.classList.contains("is-broken")).toBe(false);
        expect(healedCard.classList.contains("is-broken-hidden")).toBe(false);
        expect(healedCard.querySelector(".media-wrap img[data-src]")).toBeTruthy();
    });

    it("renders same-URL items with different captions in one note as distinct cards", () => {
        const items = [
            { src: "https://images.amplenote.com/dup.png", noteUuid: "n1", noteName: "Note", caption: "First" },
            { src: "https://images.amplenote.com/dup.png", noteUuid: "n1", noteName: "Note", caption: "Second" },
        ];
        dom = boot(buildGalleryHtml(items, { view: "fullscreen", isEmbed: true }));
        const cards = dom.window.document.querySelectorAll("#gallery-grid .card");
        expect(cards).toHaveLength(2);
        expect(cards[0].dataset.idx).toBe("0");
        expect(cards[1].dataset.idx).toBe("1");
    });

    it("Clear Cache preserves stored display preferences", async () => {
        dom = boot(buildGalleryHtml(makeItems(1), { view: "fullscreen", isEmbed: true }));
        const { window } = dom;
        const { document } = window;
        window.callAmplenotePlugin = async () => ({ ok: true });
        window.localStorage.setItem("ANP_Gallery_Prefs_v1", JSON.stringify({ sidebarOpen: false, showCaptions: false }));

        document.getElementById("btn-clear-cache").click();
        await new Promise((resolve) => setTimeout(resolve, 0));

        const saved = window.localStorage.getItem("ANP_Gallery_Prefs_v1");
        expect(saved).toBeTruthy();
        expect(JSON.parse(saved)).toEqual({ sidebarOpen: false, showCaptions: false });
    });
});
