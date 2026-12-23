# YouTube Video Preparation (PREP.md)

This document contains packaging metadata and a walkthrough script to assist in producing a video for the **Gallery Plugin** (`v0.0.34`) in Amplenote.

- **Published Video:** https://youtu.be/lGPqp_AKZe4
- **Install Plugin:** https://www.amplenote.com/plugins/LpRxpXKGkgqC4G1Ba4iV6nDf

---

## 1. Packaging Metadata

### Title Options
*   **Option A (Clear & Direct):** How to Use the Gallery Plugin in Amplenote
*   **Option B (Benefit-driven):** Browse, Filter, and Export Every Image in Amplenote with the Gallery Plugin

### Thumbnail Plan
- **Background:** Use Amplenote's dark mode color (`#1E1E1E`) as the solid background color.
- **Text Formatting:**
  - **"AMPLENOTE PLUGIN:"** must be uppercase, using a vibrant Amplenote blue (`#007AFF`) aligned to the center.
  - **"GALLERY"** should be placed immediately below it in stark white, extra-large, bold typography.
- **Visual/Icon:** Place the official Amplenote logo/icon in the bottom right corner of the thumbnail.

### Description

🖼️ COMPLETE GUIDE TO THE GALLERY PLUGIN FOR AMPLENOTE

A straightforward, fact-based walkthrough of the Gallery plugin for Amplenote. In this video, we cover every feature this plugin offers — from the responsive full-screen image viewer and hierarchical tag tree to caching, Favorites, Hidden and Broken filters, List! Markdown reports, and offline HTML, Markdown, JSON, and CSV exports.

Whether you keep visual reference notes, screenshots, travel logs, or project mood boards in Amplenote, Gallery helps you find and browse every embedded image in one place using your existing image links without duplicating files.

🔗 ESSENTIAL LINKS & RESOURCES
* Install Gallery Plugin: https://www.amplenote.com/plugins/LpRxpXKGkgqC4G1Ba4iV6nDf
* GitHub Repo: https://github.com/krishnakanthb13/anp-08-gallery
* Try Amplenote (Sign Up): https://www.amplenote.com/signup?ref=7JGSMI4H0
* Explore My Amplenote Plugins: https://krishnakanthb13.github.io/A/
* Alternative Plugins Page: https://public.amplenote.com/Y3dy91/krishna-plugins
* Browse Official Amplenote Plugins: https://www.amplenote.com/plugins
* Support My Work & Development: https://krishnakanthb13.github.io/S/

🕒 VIDEO TIMESTAMPS
0:00 - Introduction & Overview
0:29 - Settings & Audit Note
0:50 - Viewer! (Full Screen) & Single-Note Gallery
1:30 - Tag Tree, Search, Themes & Display Controls
2:53 - Lightbox, Favorites, Hidden & Broken Images
3:59 - Caching, Refresh, Clear Cache & Offline Behavior
4:57 - List! Markdown Gallery Reports
5:43 - Download! & Client-Side Exports (HTML, MD, JSON, CSV)
6:42 - Wrap-Up

📋 FEATURE BREAKDOWN

FULL SCREEN VIEWER & SINGLE-NOTE GALLERY
* Viewer! (Full Screen): Opens an interactive full-screen masonry dashboard showing images across your notes.
* Open Images in Gallery: Note-menu shortcut to view only the images inside the active note.
* Natural-Aspect Flex Masonry: Displays tall, wide, and small images at their natural proportions in chunks of 60 cards as you scroll.

FILTERING, SEARCH & THEMES
* Hierarchical Tag Tree: Parses nested `/` tags with image counts, All Images, Untagged, live tag search, and FREE / OR / AND combine modes.
* Source Filters: Toggle between All, Amplenote-hosted, and external images with inline cloud and globe icons.
* On-Demand Search: Click the spyglass icon or press `/` or `Ctrl+F` to filter quickly (`Esc` clears, second `Esc` closes).
* 8 Cycling Themes: 4 light (`light`, `sepia`, `matcha`, `nord-light`) and 4 dark (`midnight`, `nord`, `dracula`, `emerald`) themes toggled with `T`.

LIGHTBOX & CURATION
* Fullscreen Lightbox: Zoom (`+`/`-`/`0`, wheel, double-click), pan, keyboard navigation (`←`/`→`, `Space` slideshow, `I` info panel, `Esc` close), and bottom filmstrip bar.
* Favorites & Hidden Lists: Star favorites or hide individual images; both persist locally in your browser across Refresh and Clear Cache.
* Broken Images: Hidden by default with inline SVG icons, tooltips, a Retry button, and automatic retry when reconnecting online.

CACHING & OFFLINE BEHAVIOR
* Metadata-Only Cache: Refresh rescans note links and metadata without downloading image files.
* Clear Cache: Wipes only the stored gallery index while keeping your display preferences, Favorites, and Hidden lists.
* Status Popup: Explains scan/cache progress and reports note counts, unreadable notes, or degraded cache warnings.

LIST! MARKDOWN REPORTS
* Creates a summary-enriched gallery note (`-reports/-image-gallery`) with AN/EXT counts and unique tags.
* Supports Document or Table format, optional Header segregation, and optional launch into the Full Screen Viewer.

DOWNLOAD! & CLIENT-SIDE EXPORTS
* Export Scope Toggle: Switch between `All Filtered` and `In View` inside the viewer's Export menu.
* Four Formats: Zero-CDN standalone HTML (with inline SVG favicon), note-grouped JSON, note-grouped CSV, and note-grouped Markdown.

#Amplenote #PKM #Productivity #NoteTaking #ImageGallery #OpenSource #KnowledgeManagement

---

## 2. Gemini 3.8 Flash TTS Director Prompt

Use this block directly in **Google AI Studio** (Speech workspace) with `gemini-3.8-flash-tts` or `gemini-3.8-flash-lite-tts`. For API pipelines, put persona in Voice design and delivery cues in `speech_metadata.style`; keep the `text` field strictly as the verbatim transcript with isolated-line `<long pause>` tags only.

```text
AUDIO PROFILE:
Voice: Professional, friendly software educator with a clear, neutral American accent.
Pacing: Calm, articulate, and steady screencast narration with natural rhythm.

SCENE:
Setting: Quiet recording studio booth, close-mic screencast narration with clean room tone and zero echo.

DIRECTOR'S NOTES:
Keep the delivery conversational, factual, and free of hype.
Pause cleanly between major topics.
Enunciate acronyms such as U-U-I-D, H-T-M-L, J-S-O-N, C-S-V, S-V-G, and U-R-L clearly.
Do not read markdown symbols or raw brackets aloud.

TRANSCRIPT:
Hello everyone! In this video, we are walking through the Gallery plugin for Amplenote, version zero point zero point three four. If you keep screenshots, visual references, travel photos, or project boards across your notes, Gallery gathers all of them into one fast, searchable dashboard -- using your existing image links without duplicating a single file. It is available through the Amplenote Plugin Marketplace, so let us jump straight into its settings and every feature you can use.

<long pause>

First, let us check the configuration. Gallery keeps things SIMPLE with just one setting: Gallery Image Audit U-U-I-D. You do not need to edit it -- the plugin uses it automatically to remember your Image Gallery Audit report note so every viewer launch, list report, and download is logged in one place.

<long pause>

Let us start with the main experience: the Full Screen Viewer. Open Quick Open and choose Viewer Full Screen. Gallery opens a responsive, zero-C-D-N dashboard that displays your images in a natural-aspect masonry grid, so tall, wide, and small images keep their real proportions. To keep large vaults responsive, cards load sixty at a time as you scroll. If you only want to see images from the note you are currently reading, open that note's menu and select Open Images in Gallery.

<long pause>

In short: Viewer Full Screen gives you every image across your notes in a clean masonry layout, while Open Images in Gallery focuses on just the active note.

<long pause>

Next, let us look at filtering, search, and themes inside the viewer. On the left is a collapsible tag tree that organizes nested slash tags with image counts, along with All Images and Untagged views and a live tag search box. At the top of the tree, you can switch between FREE, OR, and AND modes -- FREE is the default single-select mode, while OR and AND let you combine multiple tags. In the toolbar, you can filter by Amplenote-hosted images or external images, marked with subtle cloud and globe icons. Click the spyglass icon -- or press slash, or Control F -- to open the search bar; pressing Escape clears your query, and pressing Escape again closes the bar. You can also toggle captions, lazy loading, and the sidebar, and every display preference is remembered automatically. Pressing T cycles through eight built-in themes -- four light and four dark -- including Clean Daylight, Sepia Parchment, Matcha Latte, Nord Frost, Midnight Slate, Nord Arctic, Dracula Neo, and Emerald Forest.

<long pause>

In short: you have nested tag filters with FREE, OR, and AND modes, instant search, source filters, persistent display toggles, and eight instant light and dark themes.

<long pause>

Clicking any image opens the fullscreen lightbox. You can zoom with plus, minus, zero, the scroll wheel, or double-click, pan around the image, move with the left and right arrow keys, start a slideshow with Space, toggle the info drawer with I, and close with Escape. Along the bottom is a filmstrip bar for jumping between images. Inside the info panel, you get note details, timestamps, and stacked action buttons to Favorite an image, copy its U-R-L, open the source note, or hide and restore it. Favorites and Hidden lists are stored locally in your browser, separate from the gallery cache, so they survive BOTH Refresh and Clear Cache. If an image fails to load, it shows a minimal icon with a tooltip and a Retry button, stays hidden by default behind the Broken counter, and automatically retries once you are back online.

<long pause>

In short: the lightbox adds zoom, pan, slideshow, filmstrip navigation, local Favorites and Hidden curation, and automatic reconnect retry for broken images.

<long pause>

Now let us talk about caching and offline behavior. Clicking Refresh rescans your notes and caches ONLY links and metadata -- never the image files themselves. Whenever the gallery scans, loads from cache, or refreshes, a status popup explains the progress and shows image counts, note counts, and any unreadable notes or storage warnings. While a refresh is actively running, the popup stays locked until it finishes. Clicking Clear Cache removes only the stored index so the next open runs a fresh scan, while keeping your Favorites, Hidden images, and display preferences intact. Because image pixels load directly in your browser, when offline you still get your cached gallery index right away, and any images already in your browser cache continue to display.

<long pause>

In short: caching stores metadata only for fast reloads, Refresh updates the index, Clear Cache resets only the index, and your personal preferences and Favorites stay safe.

<long pause>

Moving on to List! When you run List! from Quick Open, a prompt asks for OR tags, AND tags, whether to include non-Amplenote images, whether to format the output as a Table instead of a Document, whether to group images by Header instead of by Note, and whether to also open the filtered results in the Full Screen Viewer. It creates a new report note tagged under reports and image gallery, complete with a summary line showing total images, Amplenote versus external counts, unique tags, and any unreadable notes.

<long pause>

In short: List! builds a structured Markdown report note grouped by note or header, in Document or Table format, with optional direct launch into the viewer.

<long pause>

Finally, let us look at exporting with Download! and the viewer's Export menu. Running Download! from Quick Open lets you filter by OR tags, AND tags, and external images -- or leave BOTH tag fields empty to export your entire vault. You can pick from four formats: standalone zero-C-D-N H-T-M-L, note-grouped Markdown links, note-grouped J-S-O-N, or note-grouped C-S-V. Inside the Full Screen Viewer, the Export dropdown offers the same four formats plus an Export Scope toggle so you can export either All Filtered images or just the ones currently In View. Press question mark or H anytime in the viewer to open the built-in About and Shortcuts modal.

<long pause>

In short: both Download! and the viewer's Export menu give you standalone H-T-M-L plus note-grouped Markdown, J-S-O-N, and C-S-V exports with live scope control.

<long pause>

That covers every feature of the Gallery plugin version zero point zero point three four for Amplenote. You can check the links in the description for the GitHub repository, documentation, and more Amplenote plugins. Thanks for watching!
```

---

## 3. Walkthrough Script (Fact-Based & User-Focused)

### Introduction & Overview (0:00)
Hello everyone! In this video, we are walking through the **Gallery** plugin for Amplenote (`v0.0.34`). If you keep screenshots, visual references, travel photos, or project boards across your notes, Gallery gathers all of them into one fast, searchable dashboard — using your existing image links without duplicating a single file. It is available through the Amplenote Plugin Marketplace, so let's jump straight into its settings and every feature you can use.

### Settings & Audit Note (0:35)
Gallery keeps things simple with just **1 setting**:
- **`Gallery_Image_Audit_UUID [Do not Edit!]`** — Used automatically by the plugin to remember your `Image Gallery Audit` report note so every viewer launch, `List!` report, and `Download!` export is logged in one place. You do not need to edit it.

### Viewer! (Full Screen) & Single-Note Gallery (1:00)
Open Quick Open (`Ctrl+O` / `Cmd+O`) and choose **`Viewer! (Full Screen)`**. Gallery opens a responsive, zero-CDN dashboard that displays your images in a natural-aspect masonry grid so tall, wide, and small images keep their real proportions. To keep large vaults responsive, cards load **60 at a time** as you scroll.

If you only want to see images from the note you are currently reading, open that note's menu and select **`Open Images in Gallery`**.

**TL;DR:** `Viewer! (Full Screen)` shows every image across your notes in a clean masonry layout, while `Open Images in Gallery` focuses on just the active note.

### Tag Tree, Search, Themes & Display Controls (2:15)
- **Hierarchical Tag Tree:** Collapsible left sidebar that organizes nested `/` tags with image counts, plus **All Images**, **Untagged**, and a live tag search box.
- **Tag Combine Modes:** Switch between **`FREE`** (default single-select), **`OR`**, and **`AND`** modes at the top of the tree.
- **Source Filters:** Filter by Amplenote-hosted or external images, marked with subtle inline cloud and globe icons.
- **On-Demand Search:** Click the spyglass icon (or press `/` / `Ctrl+F`) to open the search bar; `Esc` clears your query, and a second `Esc` closes the bar.
- **Persistent Display Toggles:** Toggle captions, lazy loading, and the sidebar — every preference is remembered automatically.
- **8 Cycling Themes:** Press **`T`** to cycle through 4 light (`Clean Daylight`, `Sepia Parchment`, `Matcha Latte`, `Nord Frost`) and 4 dark (`Midnight Slate`, `Nord Arctic`, `Dracula Neo`, `Emerald Forest`) themes.

**TL;DR:** Nested tag filters (`FREE` / `OR` / `AND`), instant search, source filters, persistent display toggles, and 8 instant light and dark themes.

### Lightbox, Favorites, Hidden & Broken Images (3:20)
Clicking any image opens the fullscreen lightbox:
- **Navigation & Zoom:** Zoom (`+`/`-`/`0`, scroll wheel, double-click), pan, arrow keys (`←`/`→`), slideshow (`Space`), info drawer (`I`), close (`Esc`), and a bottom filmstrip bar.
- **Info Panel Actions:** Stacked buttons to **Favorite**, **Copy URL**, **Open Note**, or **Hide** / **Restore** an image.
- **Local Persistence:** Favorites and Hidden lists are stored locally in your browser, separate from the gallery cache, so they survive both **Refresh** and **Clear Cache**.
- **Broken Images:** Failed images display a minimal icon with a tooltip and a **Retry** button, stay hidden by default behind the **Broken** counter, and automatically retry once you are back online.

**TL;DR:** The lightbox adds zoom, pan, slideshow, filmstrip navigation, local Favorites and Hidden curation, and automatic reconnect retry for broken images.

### Caching, Refresh, Clear Cache & Offline Behavior (4:15)
- **Refresh:** Rescans your notes and caches **links and metadata only** — never image files.
- **Status Popup:** Shows progress, image counts, note counts, and any unreadable notes or storage warnings. It stays locked while a refresh is actively running and unlocks when done (or on error).
- **Clear Cache:** Removes only the stored index so the next open runs a fresh scan, while keeping your Favorites, Hidden images, and display preferences intact.
- **Offline Behavior:** You still get the cached index immediately; images already in your browser cache continue to display.

**TL;DR:** Caching stores metadata only for fast reloads, **Refresh** updates the index, **Clear Cache** resets only the index, and your preferences and Favorites stay safe.

### List! Markdown Gallery Reports (5:05)
Run **`List!`** from Quick Open to configure:
- OR tags and AND tags
- Include non-Amplenote images (checkbox)
- Table Format vs. Document Format
- Header Segregation vs. Note Segregation
- Also open filtered results in Full Screen Gallery Viewer

It creates a new report note under `-reports/-image-gallery` with a summary line showing total images, Amplenote vs. external counts, unique tags, and any unreadable notes.

**TL;DR:** `List!` builds a structured Markdown report note grouped by note or header, in Document or Table format, with optional direct launch into the viewer.

### Download! & Client-Side Exports (5:55)
- **`Download!`** from Quick Open filters by OR tags, AND tags, and external images — or leave both tag fields empty to export your entire vault.
- **4 Formats:** Standalone zero-CDN **HTML**, note-grouped **Markdown**, note-grouped **JSON**, and note-grouped **CSV**.
- **In-Viewer Export Menu:** Same 4 formats plus an **Export Scope** toggle (`All Filtered` or `In View`).
- **About & Shortcuts Modal:** Press `?` or `H` anytime inside the viewer.

**TL;DR:** Both `Download!` and the viewer's Export menu give you standalone HTML plus note-grouped Markdown, JSON, and CSV exports with live scope control.

### Wrap-Up (6:45)
That covers every feature of the Gallery plugin (`v0.0.34`) for Amplenote. Check the links in the description for the GitHub repository, documentation, and more Amplenote plugins. Thanks for watching!

---

## 4. (Optional) Maintainer Code Walkthrough

If producing a separate developer-focused video, cover:
- **Structure:** Thin entry point (`gallery.js`), exclusive `app.*` boundary (`lib/api.js`), fresh regex factories and single setting key (`lib/constants.js`), pure helpers (`lib/utils/`), zero-CDN HTML engine (`lib/htmlBuilder.js`), and focused handlers (`lib/features/`).
- **Key Mechanics:** True tag-by-tag AND intersection + OR union in `filterNotesByTags()`, `QuotaExceededError` trimmed cache fallback (`degraded: true`), chunked 60-card sentinel rendering with pooled card reuse (`_uid`), focus trapping and `aria-live` accessibility, and Markdown escaping for `List!`/`Download!`.
- **Build & Verification:** `node esbuild.js 08` produces the `154,348`-byte IIFE bundle (`build/gallery.compiled.js`). Test suite runs 8 suites / 95 tests (`--experimental-vm-modules --testEnvironment=jsdom`), including `test/runtime.test.js` jsdom execution checks.
