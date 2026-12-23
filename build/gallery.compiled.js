(() => {
// anp-08-gallery/lib/constants.js
var SETTINGS_KEYS = {
  AUDIT_UUID: "Gallery_Image_Audit_UUID [Do not Edit!]"
};
var REPORT_TAG = ["-reports/-image-gallery"];
var AUDIT_NOTE_NAME = "Image Gallery Audit";
var AMPLENOTE_IMAGE_HOST = "images.amplenote.com";
var IMAGE_RESOLUTION = "300";
var DEFAULT_CAPTION = "";
var DOWNLOAD_REVOKE_DELAY_MS = 1500;
var SCAN_BATCH_SIZE = 10;
var CACHE_KEYS = {
  GALLERY_DATA: "ANP_Gallery_Cache_v1",
  THEME: "ANP_Gallery_Theme_v1",
  HIDDEN_IMAGES: "ANP_Gallery_Hidden_v1",
  FAVORITE_IMAGES: "ANP_Gallery_Favorites_v1",
  PREFS: "ANP_Gallery_Prefs_v1"
};
var THEMES = [
  { id: "light", name: "Clean Daylight", icon: "\u2600\uFE0F", type: "light" },
  { id: "sepia", name: "Sepia Parchment", icon: "\u{1F4DC}", type: "light" },
  { id: "matcha", name: "Matcha Latte", icon: "\u{1F375}", type: "light" },
  { id: "nord-light", name: "Nord Frost", icon: "\u{1F9CA}", type: "light" },
  { id: "midnight", name: "Midnight Slate", icon: "\u{1F30C}", type: "dark" },
  { id: "nord", name: "Nord Arctic", icon: "\u2744\uFE0F", type: "dark" },
  { id: "dracula", name: "Dracula Neo", icon: "\u{1F9DB}", type: "dark" },
  { id: "emerald", name: "Emerald Forest", icon: "\u{1F332}", type: "dark" }
];
var IMAGE_ID_REGEX = /\/([^/]+)$/;
var getHeaderPattern = () => /^(#{1,3})\s+([^[\n]+)(?:\[[^\]]*\]\([^)]*\))?(?:\s*(.*))?$/gm;
var getImagePattern = (allImages) => allImages ? /!\[.*?\]\((.*?)\)(?:\s*\[\^.*?\])?(?:\n>(?:[ \t]*(.*))?(?:\n>[ \t]*(.*))?)?/g : /!\[.*?\]\((https:\/\/images\.amplenote\.com\/.*?)\)(?:\s*\[\^.*?\])?(?:\n>(?:[ \t]*(.*))?(?:\n>[ \t]*(.*))?)?/g;
var HORIZONTAL_LINE = `

---

`;
var GALLERY_INTRO = `
# Welcome to your Gallery!
## Here you can find all your Photos in your Amplenote Notes.
### Whether you selected Documentation Format or Table Format, your complete list is displayed here.
${HORIZONTAL_LINE}
`;
var TABLE_HEADER = "| Note | Source | Tags | Created | Updated | Images |\n|------|--------|------|---------|---------|--------|\n";

// anp-08-gallery/lib/utils/dateUtils.js
var SHORT_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
function formatDateTime(dateTimeStr) {
  const date = new Date(dateTimeStr);
  if (Number.isNaN(date.getTime())) return "Invalid Date";
  const dd = String(date.getDate()).padStart(2, "0");
  const mmm = SHORT_MONTHS[date.getMonth()];
  const yyyy = date.getFullYear();
  const h24 = date.getHours();
  const ampm = h24 >= 12 ? "PM" : "AM";
  const hh = String(h24 % 12 || 12).padStart(2, "0");
  const mm = String(date.getMinutes()).padStart(2, "0");
  const ss = String(date.getSeconds()).padStart(2, "0");
  return `${dd} ${mmm} ${yyyy} - ${hh}:${mm}:${ss} ${ampm}`;
}
function getCurrentDateTime() {
  const now = /* @__PURE__ */ new Date();
  const pad = (n) => String(n).padStart(2, "0");
  const YYYYMMDD = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}`;
  const HHMMSS = `${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
  return { YYYYMMDD, HHMMSS };
}

// anp-08-gallery/lib/utils/dataUtils.js
function removeDuplicates(array) {
  const seen = /* @__PURE__ */ new Set();
  return array.filter((item) => {
    const key = item && typeof item === "object" && "src" in item && "noteUuid" in item ? `${item.noteUuid}|${item.src}|${item.caption || ""}` : JSON.stringify(item);
    if (seen.has(key)) {
      return false;
    }
    seen.add(key);
    return true;
  });
}
function sanitizeCSVCell(value) {
  if (value === null || value === void 0) return "";
  let str = String(value).trim();
  if (/^[=+\-@\t\r]/.test(str)) {
    str = "'" + str;
  }
  return str.replace(/"/g, '""');
}
function isAmplenoteImage(url) {
  if (typeof url !== "string" || !url) return false;
  try {
    const parsed = new URL(url);
    return parsed.hostname === AMPLENOTE_IMAGE_HOST || parsed.hostname.endsWith(`.${AMPLENOTE_IMAGE_HOST}`);
  } catch {
    return false;
  }
}
function downloadTextFile(resultText, filename, { YYYYMMDD, HHMMSS }, mimeType = "text/plain;charset=utf-8") {
  const blob = new Blob([resultText], { type: mimeType });
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.style.display = "none";
  link.href = objectUrl;
  link.download = `${YYYYMMDD}_${HHMMSS}_${filename}`;
  const container = document.body || document.documentElement;
  container.appendChild(link);
  link.click();
  setTimeout(() => {
    link.remove();
    URL.revokeObjectURL(objectUrl);
  }, DOWNLOAD_REVOKE_DELAY_MS);
}

// anp-08-gallery/lib/utils/cacheUtils.js
var inMemoryGalleryCache = null;
function loadGalleryCache(key = CACHE_KEYS.GALLERY_DATA) {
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
function saveGalleryCache(items, refreshedAt = (/* @__PURE__ */ new Date()).toISOString(), key = CACHE_KEYS.GALLERY_DATA) {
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
function clearGalleryCache(key = CACHE_KEYS.GALLERY_DATA) {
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

// anp-08-gallery/lib/utils/markdownUtils.js
function cleanMarkdown(text) {
  return text.replace(/!?\[[^\]]*\]\([^)]*\)/g, (m) => m.replace(/^!?\[/, "").replace(/\]\(.*\)$/, "")).replace(/[*_~`]/g, "").trim();
}
function stripInlineCodeSpans(text) {
  if (!text.includes("`")) return text;
  let result = "";
  let i = 0;
  const len = text.length;
  while (i < len) {
    const ch = text[i];
    if (ch === "\\" && i + 1 < len && text[i + 1] === "`") {
      result += "\\`";
      i += 2;
      continue;
    }
    if (ch === "`") {
      let tickEnd = i;
      while (tickEnd < len && text[tickEnd] === "`") tickEnd++;
      const tickLen = tickEnd - i;
      let j = tickEnd;
      let closeStart = -1;
      let prevWasNewline = false;
      while (j < len) {
        if (text[j] === "\n") {
          if (prevWasNewline) break;
          prevWasNewline = true;
          j++;
          continue;
        }
        if (text[j] !== " " && text[j] !== "	" && text[j] !== "\r") {
          prevWasNewline = false;
        }
        if (text[j] === "`") {
          let runEnd = j;
          while (runEnd < len && text[runEnd] === "`") runEnd++;
          if (runEnd - j === tickLen) {
            closeStart = j;
            break;
          }
          j = runEnd;
          continue;
        }
        j++;
      }
      if (closeStart !== -1) {
        const closeEnd = closeStart + tickLen;
        result += text.slice(i, closeEnd).replace(/[^\n]/g, " ");
        i = closeEnd;
        continue;
      }
      result += text.slice(i, tickEnd);
      i = tickEnd;
      continue;
    }
    result += ch;
    i++;
  }
  return result;
}
function stripCodeContent(markdown) {
  if (!markdown || typeof markdown !== "string") return "";
  const lines = markdown.split(/\r?\n/);
  const out = [];
  let fenceChar = "";
  let fenceLen = 0;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (fenceChar) {
      const closeMatch = line.match(/^(?:>\s*)* {0,3}(`{3,}|~{3,})[ \t]*$/);
      if (closeMatch && closeMatch[1][0] === fenceChar && closeMatch[1].length >= fenceLen) {
        fenceChar = "";
        fenceLen = 0;
      }
      out.push("");
      continue;
    }
    const openMatch = line.match(/^(?:>\s*)* {0,3}(`{3,}|~{3,})(.*)$/);
    if (openMatch) {
      const marker = openMatch[1];
      const info = openMatch[2];
      if (marker[0] === "~" || !info.includes("`")) {
        fenceChar = marker[0];
        fenceLen = marker.length;
        out.push("");
        continue;
      }
    }
    out.push(line);
  }
  return stripInlineCodeSpans(out.join("\n"));
}
function extractImagesFromContent(noteContent, allImages, defaultCaption = "") {
  const cleanedContent = stripCodeContent(noteContent);
  const markdownImagePattern = getImagePattern(allImages);
  let matches;
  const images = [];
  while ((matches = markdownImagePattern.exec(cleanedContent)) !== null) {
    const url = matches[1];
    const captionParts = [matches[2], matches[3]].map((p) => p ? p.trim() : "").filter(Boolean);
    const caption = captionParts.length ? captionParts.join(" ") : defaultCaption;
    images.push({ url, caption });
  }
  return images;
}
function extractHeaderImages(noteContent, allImages) {
  const cleanedContent = stripCodeContent(noteContent);
  const markdownImagePattern = getImagePattern(allImages);
  const headerPattern = getHeaderPattern();
  let matches;
  const headers = [];
  const headerImages = { defaultHeader: [] };
  let lastProcessedImageIndex = -1;
  let match;
  const headerCounts = {};
  headers.push({ text: "defaultHeader", position: 0 });
  while ((match = headerPattern.exec(cleanedContent)) !== null) {
    let headerText = match[2].trim();
    headerText = cleanMarkdown(headerText);
    headerText = headerText.trim();
    if (headerCounts[headerText]) {
      headerCounts[headerText] += 1;
      const uniqueHeaderText = `${headerText}_${headerCounts[headerText]}`;
      headers.push({ text: uniqueHeaderText, position: match.index });
      headerImages[uniqueHeaderText] = [];
    } else {
      headerCounts[headerText] = 1;
      headers.push({ text: headerText, position: match.index });
      headerImages[headerText] = [];
    }
  }
  let currentIndex = 0;
  let currentHeaderName = "defaultHeader";
  const firstHeaderPosition = headers.length > 0 ? headers[0].position : Infinity;
  while ((matches = markdownImagePattern.exec(cleanedContent)) !== null) {
    const url = matches[1];
    const captionPartsH = [matches[2], matches[3]].map((p) => p ? p.trim() : "").filter(Boolean);
    const caption = captionPartsH.length ? captionPartsH.join(" ") : "";
    const imagePosition = matches.index;
    if (imagePosition <= firstHeaderPosition) {
      if (lastProcessedImageIndex < imagePosition) {
        headerImages["defaultHeader"].push({ url, caption });
        lastProcessedImageIndex = imagePosition;
      }
    } else {
      while (currentIndex < headers.length && imagePosition > headers[currentIndex].position) {
        currentHeaderName = headers[currentIndex].text;
        currentIndex++;
      }
      if (lastProcessedImageIndex < imagePosition) {
        headerImages[currentHeaderName] = headerImages[currentHeaderName] || [];
        headerImages[currentHeaderName].push({ url, caption });
        lastProcessedImageIndex = imagePosition;
      }
    }
  }
  return { headers, headerImages };
}
function formatImageLinks(images, mdTable) {
  if (mdTable) {
    return images.map((image) => {
      const idMatch = image.url.match(IMAGE_ID_REGEX);
      const imageIdentifier = idMatch ? idMatch[1] : "";
      return image.caption ? `![${imageIdentifier}\\|${IMAGE_RESOLUTION}](${image.url})<br>> ${image.caption}` : `![${imageIdentifier}\\|${IMAGE_RESOLUTION}](${image.url})`;
    }).join("<br>");
  }
  return images.map((image) => {
    const idMatch = image.url.match(IMAGE_ID_REGEX);
    const imageIdentifier = idMatch ? idMatch[1] : "";
    return image.caption ? `![${imageIdentifier}\\|${IMAGE_RESOLUTION}](${image.url})
> ${image.caption}

` : `![${imageIdentifier}\\|${IMAGE_RESOLUTION}](${image.url})`;
  }).join(" ");
}

// anp-08-gallery/lib/api.js
function yieldToEventLoop() {
  return new Promise((resolve) => setTimeout(resolve, 0));
}
function setPluginStatus(app, message) {
  if (typeof app?.context?.setStatus === "function") {
    app.context.setStatus(message);
  }
}
async function promptUser(app, message, options) {
  try {
    return await app.prompt(message, options);
  } catch (err) {
    console.error("[Gallery API] promptUser failed:", err);
    throw err;
  }
}
async function showAlert(app, message) {
  try {
    return await app.alert(message);
  } catch (err) {
    console.error("[Gallery API] showAlert failed:", err);
    throw err;
  }
}
async function getNoteContent(app, uuid) {
  if (!uuid || typeof uuid !== "string") {
    throw new Error("[Gallery API] getNoteContent requires a valid note UUID.");
  }
  try {
    return await app.getNoteContent({ uuid });
  } catch (err) {
    console.error(`[Gallery API] getNoteContent failed for UUID ${uuid}:`, err);
    throw err;
  }
}
async function createNote(app, name, tags) {
  try {
    return await app.createNote(name, tags);
  } catch (err) {
    console.error(`[Gallery API] createNote failed for "${name}":`, err);
    throw err;
  }
}
async function replaceNoteContent(app, uuid, content) {
  if (!uuid || typeof uuid !== "string") {
    throw new Error("[Gallery API] replaceNoteContent requires a valid note UUID.");
  }
  try {
    return await app.replaceNoteContent({ uuid }, content);
  } catch (err) {
    console.error(`[Gallery API] replaceNoteContent failed for UUID ${uuid}:`, err);
    throw err;
  }
}
async function insertNoteContent(app, uuid, content) {
  if (!uuid || typeof uuid !== "string") {
    throw new Error("[Gallery API] insertNoteContent requires a valid note UUID.");
  }
  try {
    return await app.insertNoteContent({ uuid }, content);
  } catch (err) {
    console.error(`[Gallery API] insertNoteContent failed for UUID ${uuid}:`, err);
    throw err;
  }
}
async function findNoteByUuid(app, uuid) {
  if (!uuid || typeof uuid !== "string") {
    return null;
  }
  try {
    return await app.findNote({ uuid });
  } catch (err) {
    console.error(`[Gallery API] findNoteByUuid failed for UUID ${uuid}:`, err);
    throw err;
  }
}
async function filterVaultNotes(app) {
  try {
    return await app.filterNotes({ group: "^vault" });
  } catch (err) {
    console.error("[Gallery API] filterVaultNotes failed:", err);
    throw err;
  }
}
function getSetting(app, key) {
  return app?.settings?.[key];
}
async function setSetting(app, key, value) {
  if (typeof app?.setSetting !== "function") {
    console.warn(`[Gallery API] app.setSetting is unavailable; skipping write for "${key}".`);
    return;
  }
  try {
    return await app.setSetting(key, value);
  } catch (err) {
    console.error(`[Gallery API] setSetting failed for key "${key}":`, err);
    throw err;
  }
}
async function navigateToNote(app, uuid) {
  if (!uuid || typeof uuid !== "string") {
    throw new Error("[Gallery API] navigateToNote requires a valid note UUID.");
  }
  try {
    return await app.navigate(`https://www.amplenote.com/notes/${uuid}`);
  } catch (err) {
    console.error(`[Gallery API] navigateToNote failed for UUID ${uuid}:`, err);
    throw err;
  }
}
function getPluginUuid(app) {
  return app?.context?.pluginUUID;
}
function normalizeTagValues(value) {
  const raw = Array.isArray(value) ? value : typeof value === "string" ? [value] : [];
  const tags = [];
  for (const item of raw) {
    if (typeof item !== "string") continue;
    for (const tag of item.split(",").map((part) => part.trim()).filter(Boolean)) {
      if (!tags.includes(tag)) tags.push(tag);
    }
  }
  return tags;
}
async function filterNotesByTags(app, tagNamesOr, tagNamesAnd) {
  const tagsOr = normalizeTagValues(tagNamesOr);
  const tagsAnd = normalizeTagValues(tagNamesAnd);
  try {
    if (tagsOr.length === 0 && tagsAnd.length === 0) {
      return await app.filterNotes({ group: "^vault" });
    }
    const collectNotes = async (tag) => {
      const notes = await app.filterNotes({ tag });
      const byUuid = /* @__PURE__ */ new Map();
      for (const note of notes || []) {
        if (note?.uuid) byUuid.set(note.uuid, note);
      }
      return byUuid;
    };
    let matched = null;
    for (const tag of tagsOr) {
      const notes = await collectNotes(tag);
      if (matched === null) {
        matched = notes;
      } else {
        for (const [uuid, note] of notes) matched.set(uuid, note);
      }
    }
    if (tagsAnd.length > 0) {
      let andMatched = null;
      for (const tag of tagsAnd) {
        const notes = await collectNotes(tag);
        if (andMatched === null) {
          andMatched = notes;
        } else {
          andMatched = new Map([...andMatched].filter(([uuid]) => notes.has(uuid)));
        }
      }
      if (matched === null) {
        matched = andMatched;
      } else {
        matched = new Map([...matched].filter(([uuid]) => andMatched.has(uuid)));
      }
    }
    return matched ? [...matched.values()] : [];
  } catch (err) {
    console.error("[Gallery API] filterNotesByTags failed:", err);
    throw err;
  }
}
async function getOrCreateNoteBySetting(app, settingKey, noteName, tags) {
  const existingUUID = await getSetting(app, settingKey);
  if (existingUUID) {
    const existing = await findNoteByUuid(app, existingUUID);
    if (existing) {
      return existingUUID;
    }
    console.warn(`[Gallery API] Stored UUID for "${settingKey}" did not resolve to a note; recreating.`);
  }
  const newUUID = await createNote(app, noteName, tags);
  if (!newUUID) {
    throw new Error(`[Gallery API] createNote returned no UUID for "${noteName}".`);
  }
  await setSetting(app, settingKey, newUUID);
  return newUUID;
}
async function appendAuditReport(app, reportContent) {
  const auditnoteUUID = await getOrCreateNoteBySetting(
    app,
    SETTINGS_KEYS.AUDIT_UUID,
    AUDIT_NOTE_NAME,
    REPORT_TAG
  );
  await insertNoteContent(app, auditnoteUUID, reportContent);
  return auditnoteUUID;
}
async function openFullScreenViewer(app, initialArgs = {}) {
  if (typeof app?.openEmbed !== "function") {
    throw new Error("Full-screen embed API (app.openEmbed) is unavailable.");
  }
  await app.openEmbed({ view: "fullscreen", ...initialArgs });
  const pluginUUID = getPluginUuid(app);
  if (pluginUUID && typeof app.navigate === "function") {
    try {
      await app.navigate(`https://www.amplenote.com/notes/plugins/${pluginUUID}`);
    } catch (err) {
      console.warn("[Gallery API] Optional navigate after openEmbed failed:", err);
    }
  }
}
async function scanNotesImages(app, options = {}) {
  const { noteUuid = "", tagNamesOr = "", tagNamesAnd = "", allImages = true } = options;
  let notes = [];
  if (noteUuid) {
    const single = await findNoteByUuid(app, noteUuid);
    notes = single ? [single] : [];
  } else if (tagNamesOr || tagNamesAnd) {
    notes = await filterNotesByTags(app, tagNamesOr, tagNamesAnd);
  } else {
    notes = await filterVaultNotes(app);
  }
  const items = [];
  let failedCount = 0;
  for (let i = 0; i < notes.length; i++) {
    const note = notes[i];
    try {
      const noteContent = await getNoteContent(app, note.uuid);
      const images = extractImagesFromContent(noteContent, allImages, DEFAULT_CAPTION);
      if (images.length > 0) {
        const tagsList = Array.isArray(note.tags) ? note.tags : [];
        const noteUrl = `https://www.amplenote.com/notes/${note.uuid}`;
        const createdStr = note.created ? formatDateTime(note.created) : "";
        const updatedStr = note.updated ? formatDateTime(note.updated) : "";
        for (const image of images) {
          const idMatch = image.url.match(IMAGE_ID_REGEX);
          const imageName = idMatch ? idMatch[1] : "";
          const isAmple = isAmplenoteImage(image.url);
          items.push({
            src: image.url,
            caption: image.caption,
            alt: note.name || "Untitled Note",
            noteName: note.name || "Untitled Note",
            noteUuid: note.uuid,
            noteUrl,
            tagsList,
            created: createdStr,
            updated: updatedStr,
            imageName,
            isAmplenote: isAmple
          });
        }
      }
    } catch (err) {
      failedCount += 1;
      console.error("[Gallery API] Error scanning note:", note?.uuid, err);
    }
    if ((i + 1) % SCAN_BATCH_SIZE === 0) {
      await yieldToEventLoop();
    }
  }
  return {
    items: removeDuplicates(items),
    noteCount: notes.length,
    failedCount
  };
}

// anp-08-gallery/lib/features/listGallery.js
function summarizeSources(images) {
  const anCount = images.filter((img) => isAmplenoteImage(img.url)).length;
  const extCount = images.length - anCount;
  if (anCount > 0 && extCount > 0) return `AN (${anCount}), EXT (${extCount})`;
  return anCount > 0 ? "AN" : "EXT";
}
function formatTagsList(tags) {
  if (Array.isArray(tags)) return tags.length ? tags.join(", ") : "\u2014";
  const s = String(tags || "").trim();
  return s || "\u2014";
}
function escapeTableText(text) {
  return String(text || "").replace(/\|/g, "\\|").replace(/\n/g, " ");
}
function escapeAuditText(text) {
  return String(text || "").replace(/([\\[\]()])/g, "\\$1").replace(/\n/g, " ");
}
function escapeLinkText(text) {
  return String(text || "").replace(/([\\[\]])/g, "\\$1").replace(/\n/g, " ");
}
function headerAnchorSlug(headerText) {
  return String(headerText || "").trim().replace(/\s+/g, "_");
}
function formatSectionEntry({ headingPrefix, link, sourceLabel, tags, createdStr, updatedStr, imageLinks, mdTable }) {
  const safeTags = formatTagsList(tags);
  if (mdTable) {
    return `| ${link} | ${sourceLabel} | ${escapeTableText(safeTags)} | ${createdStr} | ${updatedStr} | ${imageLinks} |
`;
  }
  return `
### ${headingPrefix}: ${link}
> Source: ${sourceLabel} | Tags: ${safeTags}
> Created: ${createdStr} | Updated: ${updatedStr}

${imageLinks}

${HORIZONTAL_LINE}`;
}
async function listGallery(app) {
  const result = await promptUser(
    app,
    "Select Details on which you want to list Images (Note: This will not create any new Images in Amplenote Domain \u2014 just uses the URL)",
    {
      inputs: [
        {
          label: "Select Tags [OR] (Each tag is searched separately)",
          type: "tags",
          limit: 10,
          placeholder: "Enter tag/'s' (Max 10)"
        },
        {
          label: "Select Tags [AND] (Combined tag is searched)",
          type: "tags",
          limit: 10,
          placeholder: "Enter tag/'s' (Max 10)"
        },
        {
          label: "Include Non-Amplenote Images (Default: Only Amplenote Images)",
          type: "checkbox"
        },
        {
          label: "Get the details in a Table Format! (Default: Document Format!)",
          type: "checkbox"
        },
        {
          label: "Get finer filtering, by Header Segregation! (Default: Note Segregation!)",
          type: "checkbox"
        },
        {
          label: "Also open filtered results in Full Screen Gallery Viewer",
          type: "checkbox"
        }
      ]
    }
  );
  if (!result) {
    return;
  }
  const [tagNamesOr, tagNamesAnd, allImages, mdTable, headerSeg, openViewer] = result;
  if (!tagNamesOr && !tagNamesAnd) {
    await showAlert(app, "Note: At least one of Optional Items (Tag OR, Tag AND) must be selected");
    return;
  }
  const notes = await filterNotesByTags(app, tagNamesOr, tagNamesAnd);
  const sections = [];
  let totalImages = 0;
  let amplenoteCount = 0;
  let externalCount = 0;
  let matchedNotes = 0;
  let failedNotes = 0;
  const tagSet = /* @__PURE__ */ new Set();
  const recordStats = (note, images) => {
    if (!images.length) return;
    totalImages += images.length;
    for (const img of images) {
      if (isAmplenoteImage(img.url)) amplenoteCount += 1;
      else externalCount += 1;
    }
    for (const t of note.tags || []) tagSet.add(t);
  };
  for (const note of notes) {
    try {
      const noteContent = await getNoteContent(app, note.uuid);
      const createdStr = formatDateTime(note.created);
      const updatedStr = formatDateTime(note.updated);
      if (headerSeg) {
        const { headers, headerImages } = extractHeaderImages(noteContent, allImages);
        const headersToProcess = headers.length ? headers : [{ text: "defaultHeader" }];
        let noteHasImages = false;
        for (const header of headersToProcess) {
          const imagesUnderHeader = headerImages[header.text] || [];
          if (imagesUnderHeader.length === 0) continue;
          noteHasImages = true;
          recordStats(note, imagesUnderHeader);
          const safeNoteName = mdTable ? escapeTableText(escapeLinkText(note.name)) : escapeLinkText(note.name);
          const headerText = header.text === "defaultHeader" ? note.name : header.text;
          const safeHeaderText = mdTable ? escapeTableText(escapeLinkText(headerText)) : escapeLinkText(headerText);
          const link = header.text === "defaultHeader" ? `[${safeNoteName}](https://www.amplenote.com/notes/${note.uuid})` : `[${safeNoteName}#${safeHeaderText}](https://www.amplenote.com/notes/${note.uuid}#${encodeURIComponent(headerAnchorSlug(headerText))})`;
          sections.push(formatSectionEntry({
            headingPrefix: "Header",
            link,
            sourceLabel: summarizeSources(imagesUnderHeader),
            tags: note.tags,
            createdStr,
            updatedStr,
            imageLinks: formatImageLinks(imagesUnderHeader, mdTable),
            mdTable
          }));
        }
        if (noteHasImages) matchedNotes += 1;
      } else {
        const images = extractImagesFromContent(noteContent, allImages, "");
        if (images.length === 0) continue;
        matchedNotes += 1;
        recordStats(note, images);
        const safeNoteName = mdTable ? escapeTableText(escapeLinkText(note.name)) : escapeLinkText(note.name);
        sections.push(formatSectionEntry({
          headingPrefix: "Note",
          link: `[${safeNoteName}](https://www.amplenote.com/notes/${note.uuid})`,
          sourceLabel: summarizeSources(images),
          tags: note.tags,
          createdStr,
          updatedStr,
          imageLinks: formatImageLinks(images, mdTable),
          mdTable
        }));
      }
    } catch (err) {
      failedNotes += 1;
      console.error(`Error processing note: ${note.name}`, err);
    }
  }
  const summaryBlock = `> **Summary:** ${totalImages} image(s) across ${matchedNotes} note(s) \u2014 **AN:** ${amplenoteCount} | **EXT:** ${externalCount} | **Unique Tags:** ${tagSet.size}${failedNotes ? ` | **Unreadable Notes:** ${failedNotes}` : ""}
${HORIZONTAL_LINE}`;
  const bodyPrefix = mdTable ? `${GALLERY_INTRO}${summaryBlock}${TABLE_HEADER}` : `${GALLERY_INTRO}${summaryBlock}`;
  if (mdTable) {
    sections.push(`
${HORIZONTAL_LINE}`);
  }
  const finalResults = bodyPrefix + sections.join("");
  const { YYYYMMDD, HHMMSS } = getCurrentDateTime();
  const newNoteName = `Image Gallery List ${YYYYMMDD}_${HHMMSS}`;
  const noteUUID = await createNote(app, newNoteName, REPORT_TAG);
  await replaceNoteContent(app, noteUUID, finalResults);
  const auditReport = `
- **Gallery Option:** List!, **Inputs:** [Tags(OR): ${escapeAuditText(tagNamesOr)}; Tags(AND): ${escapeAuditText(tagNamesAnd)}; All-Images: ${allImages}; Table: ${mdTable}; HeaderSeg: ${headerSeg}; OpenViewer: ${Boolean(openViewer)}], **Summary:** ${totalImages} images (${matchedNotes} notes${failedNotes ? `, ${failedNotes} unreadable` : ""}), **Note:** [${escapeLinkText(newNoteName)}](https://www.amplenote.com/notes/${noteUUID}), **At:** ${YYYYMMDD}_${HHMMSS}.

`;
  await appendAuditReport(app, auditReport);
  if (openViewer) {
    await openFullScreenViewer(app, { tagNamesOr, tagNamesAnd, allImages });
  } else {
    await navigateToNote(app, noteUUID);
  }
}

// anp-08-gallery/lib/htmlBuilder.js
function escapeJsonForScript(raw) {
  return String(raw).replace(/</g, "\\u003c").replace(/>/g, "\\u003e").replace(/&/g, "\\u0026").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");
}
function buildGalleryHtml(jsonOrItems, options = {}) {
  const {
    view = "standalone",
    refreshedAt = "",
    isEmbed = false,
    title = "Amplenote Gallery",
    loadMode = "",
    noteCount = 0,
    failedCount = 0,
    scanError = "",
    scoped = false,
    cacheDegraded = false
  } = options;
  const rawJson = typeof jsonOrItems === "string" ? jsonOrItems : JSON.stringify(Array.isArray(jsonOrItems) ? jsonOrItems : []);
  const safeJson = escapeJsonForScript(rawJson);
  const safeThemes = escapeJsonForScript(JSON.stringify(THEMES));
  const safeConfig = escapeJsonForScript(
    JSON.stringify({
      view,
      refreshedAt,
      isEmbed,
      loadMode,
      noteCount: Number.isFinite(noteCount) ? noteCount : 0,
      failedCount: Number.isFinite(failedCount) ? failedCount : 0,
      scanError: String(scanError || ""),
      scoped: Boolean(scoped),
      cacheDegraded: Boolean(cacheDegraded),
      themeKey: CACHE_KEYS.THEME,
      hiddenKey: CACHE_KEYS.HIDDEN_IMAGES,
      favoriteKey: CACHE_KEYS.FAVORITE_IMAGES,
      prefsKey: CACHE_KEYS.PREFS
    })
  );
  const safeTitle = String(title).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const scriptClose = "</script>";
  return `<!DOCTYPE html>
<html lang="en" data-theme="midnight">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${safeTitle}</title>
<link rel="icon" type="image/svg+xml" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Cdefs%3E%3ClinearGradient id='g' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0%25' stop-color='%236366f1'/%3E%3Cstop offset='100%25' stop-color='%238b5cf6'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='64' height='64' rx='14' fill='url(%23g)'/%3E%3Ccircle cx='23' cy='23' r='6' fill='%23fde68a'/%3E%3Cpath d='M12 46l13-15 10 11 8-9 9 13z' fill='%23ffffff' fill-opacity='0.95'/%3E%3C/svg%3E">
<style>
:root, [data-theme="midnight"] {
  --bg-primary: #0b0f19; --bg-secondary: #131b2e; --bg-card: #182238;
  --bg-elevated: #1e2a45; --border: #26334f; --text-primary: #f1f5f9;
  --text-muted: #94a3b8; --accent: #38bdf8; --accent-contrast: #0b0f19;
  --danger: #f87171; --badge-an: #0ea5e9; --badge-ext: #f59e0b;
  --shadow: rgba(0, 0, 0, 0.45);
}
[data-theme="light"] {
  --bg-primary: #f8fafc; --bg-secondary: #ffffff; --bg-card: #ffffff;
  --bg-elevated: #f1f5f9; --border: #e2e8f0; --text-primary: #0f172a;
  --text-muted: #64748b; --accent: #2563eb; --accent-contrast: #ffffff;
  --danger: #dc2626; --badge-an: #0284c7; --badge-ext: #d97706;
  --shadow: rgba(15, 23, 42, 0.12);
}
[data-theme="sepia"] {
  --bg-primary: #fbf7ee; --bg-secondary: #f4ede0; --bg-card: #fffdf8;
  --bg-elevated: #eae1d0; --border: #dfd3bd; --text-primary: #3b2f21;
  --text-muted: #78634c; --accent: #b45309; --accent-contrast: #ffffff;
  --danger: #b91c1c; --badge-an: #0369a1; --badge-ext: #b45309;
  --shadow: rgba(59, 47, 33, 0.14);
}
[data-theme="matcha"] {
  --bg-primary: #f6f8f5; --bg-secondary: #edf2eb; --bg-card: #ffffff;
  --bg-elevated: #dce6d8; --border: #cdd9c8; --text-primary: #1f2e1d;
  --text-muted: #5a6d56; --accent: #15803d; --accent-contrast: #ffffff;
  --danger: #b91c1c; --badge-an: #0284c7; --badge-ext: #ca8a04;
  --shadow: rgba(31, 46, 29, 0.12);
}
[data-theme="nord-light"] {
  --bg-primary: #f4f6f9; --bg-secondary: #e9edf2; --bg-card: #ffffff;
  --bg-elevated: #dce3eb; --border: #cfd8e3; --text-primary: #2e3440;
  --text-muted: #616e88; --accent: #0284c7; --accent-contrast: #ffffff;
  --danger: #bf616a; --badge-an: #0284c7; --badge-ext: #d08770;
  --shadow: rgba(46, 52, 64, 0.12);
}
[data-theme="nord"] {
  --bg-primary: #242933; --bg-secondary: #2e3440; --bg-card: #3b4252;
  --bg-elevated: #434c5e; --border: #4c566a; --text-primary: #eceff4;
  --text-muted: #a8b4c9; --accent: #88c0d0; --accent-contrast: #242933;
  --danger: #bf616a; --badge-an: #88c0d0; --badge-ext: #ebcb8b;
  --shadow: rgba(0, 0, 0, 0.38);
}
[data-theme="dracula"] {
  --bg-primary: #1e1f29; --bg-secondary: #282a36; --bg-card: #343746;
  --bg-elevated: #44475a; --border: #4d5168; --text-primary: #f8f8f2;
  --text-muted: #9aa2c4; --accent: #bd93f9; --accent-contrast: #1e1f29;
  --danger: #ff5555; --badge-an: #8be9fd; --badge-ext: #ffb86c;
  --shadow: rgba(0, 0, 0, 0.45);
}
[data-theme="emerald"] {
  --bg-primary: #061e16; --bg-secondary: #0b2e23; --bg-card: #124334;
  --bg-elevated: #185542; --border: #206953; --text-primary: #ecfdf5;
  --text-muted: #86efac; --accent: #34d399; --accent-contrast: #061e16;
  --danger: #f87171; --badge-an: #38bdf8; --badge-ext: #fbbf24;
  --shadow: rgba(0, 0, 0, 0.45);
}

* { box-sizing: border-box; margin: 0; padding: 0; }
.tag-tree, .gallery-pane, .lb-info, .lb-filmstrip, .modal-card {
  scrollbar-width: thin; scrollbar-color: var(--accent) var(--bg-primary);
}
.tag-tree::-webkit-scrollbar, .gallery-pane::-webkit-scrollbar, .lb-info::-webkit-scrollbar, .lb-filmstrip::-webkit-scrollbar, .modal-card::-webkit-scrollbar { width: 8px; height: 8px; }
.tag-tree::-webkit-scrollbar-track, .gallery-pane::-webkit-scrollbar-track, .lb-info::-webkit-scrollbar-track, .lb-filmstrip::-webkit-scrollbar-track, .modal-card::-webkit-scrollbar-track { background: var(--bg-primary); }
.tag-tree::-webkit-scrollbar-thumb, .gallery-pane::-webkit-scrollbar-thumb, .lb-info::-webkit-scrollbar-thumb, .lb-filmstrip::-webkit-scrollbar-thumb, .modal-card::-webkit-scrollbar-thumb { background: var(--border); border-radius: 4px; }
.tag-tree::-webkit-scrollbar-thumb:hover, .gallery-pane::-webkit-scrollbar-thumb:hover, .lb-info::-webkit-scrollbar-thumb:hover, .lb-filmstrip::-webkit-scrollbar-thumb:hover, .modal-card::-webkit-scrollbar-thumb:hover { background: var(--accent); }

html.theme-switching .card,
html.theme-switching .btn,
html.theme-switching .sidebar,
html.theme-switching .media-wrap,
html.theme-switching .badge,
html.theme-switching .thumb {
  transition: none !important;
}

html, body {
  height: 100%; width: 100%; overflow: hidden;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  background: var(--bg-primary); color: var(--text-primary); font-size: 13px;
  -webkit-font-smoothing: antialiased; -moz-osx-font-smoothing: grayscale;
}

.app { display: flex; flex-direction: column; height: 100vh; width: 100%; overflow: hidden; }

.toolbar {
  display: flex; flex-wrap: wrap; align-items: center; gap: 6px;
  padding: 8px 12px; background: var(--bg-secondary);
  border-bottom: 1px solid var(--border); flex-shrink: 0; z-index: 20;
}
.brand { display: flex; align-items: center; gap: 6px; font-weight: 700; font-size: 14px; margin-right: 4px; white-space: nowrap; }
.meta-pill { font-size: 11px; color: var(--text-muted); padding: 2px 8px; border-radius: 999px; background: var(--bg-elevated); white-space: nowrap; font-variant-numeric: tabular-nums; border: 1px solid transparent; }
.spacer { flex: 1; min-width: 8px; }
.toolbar-sep { width: 1px; height: 18px; background: var(--border); flex-shrink: 0; margin: 0 2px; opacity: 0.85; }

.btn {
  display: inline-flex; align-items: center; gap: 4px;
  padding: 5px 9px; border-radius: 6px; border: 1px solid var(--border);
  background: var(--bg-card); color: var(--text-primary);
  font-size: 12px; font-weight: 500; cursor: pointer; white-space: nowrap;
  font-variant-numeric: tabular-nums;
  transition: background 0.14s ease, border-color 0.14s ease, color 0.14s ease, transform 0.1s ease;
}
.btn:hover { border-color: var(--accent); background: var(--bg-elevated); }
.btn.active { background: var(--accent); color: var(--accent-contrast); border-color: var(--accent); }
.btn:focus-visible, .icon-btn:focus-visible, .lb-btn:focus-visible, .lb-nav:focus-visible, .dropdown-item:focus-visible, .thumb:focus-visible, .tree-row:focus-visible {
  outline: 2px solid var(--accent); outline-offset: 2px;
}
.btn-group { display: inline-flex; border-radius: 6px; overflow: hidden; border: 1px solid var(--border); }
.btn-group .btn { border: none; border-radius: 0; border-right: 1px solid var(--border); }
.btn-group .btn:last-child { border-right: none; }

.search-input {
  padding: 5px 9px; border-radius: 6px; border: 1px solid var(--border);
  background: var(--bg-primary); color: var(--text-primary); font-size: 12px; width: 150px;
  transition: border-color 0.14s ease, box-shadow 0.14s ease;
}
.search-input:focus { outline: none; border-color: var(--accent); box-shadow: 0 0 0 2px rgba(56, 189, 248, 0.18); }

.search-bar {
  display: none; align-items: center; gap: 6px;
  padding: 6px 12px; background: var(--bg-secondary);
  border-bottom: 1px solid var(--border); flex-shrink: 0;
  animation: slideDown 0.16s ease both;
}
.search-bar.open { display: flex; }
.search-bar .search-input { flex: 1; width: auto; min-width: 0; }
@keyframes slideDown {
  from { opacity: 0; transform: translateY(-6px); }
  to { opacity: 1; transform: translateY(0); }
}

:root { --accent-soft: color-mix(in srgb, var(--accent) 18%, transparent); }
.btn svg { width: 13px; height: 13px; display: block; flex-shrink: 0; }
.btn:disabled { opacity: 0.48; cursor: not-allowed; pointer-events: none; }

/* Cache / Load Status modal */
.status-modal-card { max-width: 440px; gap: 12px; }
.status-icon-wrap {
  width: 28px; height: 28px; border-radius: 8px;
  display: inline-flex; align-items: center; justify-content: center;
  flex-shrink: 0; background: var(--accent-soft); color: var(--accent);
}
.status-icon-wrap.is-done { background: rgba(52, 211, 153, 0.16); color: #10b981; }
.status-icon-wrap.is-error { background: rgba(248, 113, 113, 0.16); color: var(--danger); }
.status-spinner {
  width: 15px; height: 15px; border-radius: 50%;
  border: 2px solid currentColor; border-top-color: transparent;
  animation: statusSpin 0.85s linear infinite; display: block;
}
@keyframes statusSpin { to { transform: rotate(360deg); } }
.status-message { margin: 0; font-size: 13px; line-height: 1.55; color: var(--text-muted); }
.status-meta {
  font-size: 11px; color: var(--text-primary);
  background: var(--bg-elevated); border: 1px solid var(--border);
  border-radius: 8px; padding: 7px 10px;
}
.status-actions { display: flex; justify-content: flex-end; gap: 8px; padding-top: 4px; }

/* Help / Shortcuts modal */
.modal-backdrop {
  display: none; position: fixed; inset: 0; z-index: 120;
  background: rgba(5, 8, 15, 0.72); backdrop-filter: blur(3px);
  align-items: center; justify-content: center; padding: 16px;
}
.modal-backdrop.open { display: flex; animation: lbZoomIn 0.18s ease both; }
.modal-card {
  width: 100%; max-width: 560px; max-height: 86vh; overflow-y: auto;
  background: var(--bg-secondary); color: var(--text-primary);
  border: 1px solid var(--border); border-radius: 14px;
  box-shadow: 0 20px 50px var(--shadow); padding: 18px 20px;
  display: flex; flex-direction: column; gap: 14px;
}
.modal-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; border-bottom: 1px solid var(--border); padding-bottom: 10px; }
.modal-title { font-size: 15px; font-weight: 700; display: flex; align-items: center; gap: 8px; }
.modal-section-title { font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: var(--text-muted); margin-bottom: 8px; }
.shortcut-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 6px 14px; }
.shortcut-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; font-size: 12px; padding: 3px 0; }
kbd {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 10px; padding: 2px 6px; border-radius: 4px;
  background: var(--bg-elevated); border: 1px solid var(--border);
  color: var(--text-primary); white-space: nowrap;
}
.feature-list { display: flex; flex-direction: column; gap: 10px; font-size: 12px; color: var(--text-muted); line-height: 1.55; }
.feature-list > div { padding-bottom: 9px; border-bottom: 1px solid var(--border); }
.feature-list > div:last-child { padding-bottom: 0; border-bottom: none; }
.feature-list strong { color: var(--text-primary); }

.offline-banner {
  display: none; padding: 6px 12px; font-size: 12px;
  background: rgba(248, 113, 113, 0.16); color: var(--danger);
  border-bottom: 1px solid var(--danger); flex-shrink: 0;
}
.offline-banner.visible { display: flex; align-items: center; justify-content: space-between; gap: 8px; }

.workspace { display: flex; flex: 1; min-height: 0; overflow: hidden; position: relative; }

.sidebar {
  width: 240px; min-width: 200px; max-width: 280px;
  background: var(--bg-secondary); border-right: 1px solid var(--border);
  display: flex; flex-direction: column; overflow: hidden; flex-shrink: 0;
  transition: margin-left 0.18s ease;
}
.sidebar.hidden { display: none; }
.sidebar-header { padding: 8px 10px; border-bottom: 1px solid var(--border); display: flex; flex-direction: column; gap: 6px; flex-shrink: 0; }
.sidebar-row { display: flex; align-items: center; justify-content: space-between; gap: 6px; }
.sidebar-title { font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em; color: var(--text-muted); }
.tag-tree { flex: 1; overflow-y: auto; overscroll-behavior: contain; padding: 6px; }

.tree-row {
  display: flex; align-items: center; gap: 4px;
  padding: 5px 7px; border-radius: 7px; cursor: pointer;
  user-select: none; color: var(--text-primary);
  transition: background 0.12s ease, color 0.12s ease;
}
.tree-row:hover { background: var(--bg-elevated); }
.tree-row.selected { background: var(--accent); color: var(--accent-contrast); font-weight: 600; }
.tree-row.selected .count { background: rgba(255,255,255,0.22); color: inherit; opacity: 1; }
.tree-row .caret { width: 14px; text-align: center; font-size: 10px; opacity: 0.75; flex-shrink: 0; }
.tree-row .label { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.tree-row .count { font-size: 10px; opacity: 0.78; padding: 1px 6px; border-radius: 999px; background: rgba(128,128,128,0.18); flex-shrink: 0; font-variant-numeric: tabular-nums; }

.gallery-pane { flex: 1; min-width: 0; overflow-y: auto; overscroll-behavior: contain; padding: 14px; display: flex; flex-direction: column; gap: 12px; }
.gallery-grid {
  display: flex;
  align-items: flex-start;
  gap: 14px;
  width: 100%;
}
.masonry-col {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.card {
  position: relative; background: var(--bg-card); border: 1px solid var(--border);
  border-radius: 12px; overflow: hidden; display: flex; flex-direction: column;
  width: 100%; min-width: 0;
  transition: transform 0.2s cubic-bezier(0.22, 1, 0.36, 1), border-color 0.18s ease, box-shadow 0.2s ease;
}
.card:hover { transform: translateY(-3px); border-color: var(--accent); box-shadow: 0 12px 26px var(--shadow); }
.card:focus-within { border-color: var(--accent); }
.card.is-hidden { opacity: 0.45; border-style: dashed; }
.card.is-broken {
  background: transparent; border: none; box-shadow: none; border-radius: 0;
  padding: 6px; align-items: center; justify-content: center;
}
.card.is-broken:hover { transform: none; border-color: transparent; box-shadow: none; }
.card.is-broken .card-meta { display: none; }
.card.is-broken .media-wrap {
  background: transparent; min-height: 64px; padding: 6px; overflow: visible;
}
.card.is-broken-hidden { display: none !important; }

.media-wrap {
  position: relative; width: 100%; min-height: 120px;
  background: var(--bg-elevated); overflow: hidden; cursor: pointer;
  display: flex; align-items: center; justify-content: center;
}
.media-wrap.is-loading {
  background: linear-gradient(100deg, var(--bg-elevated) 25%, var(--border) 50%, var(--bg-elevated) 75%);
  background-size: 200% 100%;
  animation: shimmer 1.4s ease-in-out infinite;
}
.media-wrap.is-loaded { min-height: 0; animation: none; background: var(--bg-elevated); }
.media-wrap img {
  max-width: 100%; width: auto; height: auto; display: block;
  object-fit: contain;
  font-size: 0; color: transparent;
  opacity: 0;
  transition: opacity 0.22s ease, transform 0.28s cubic-bezier(0.22, 1, 0.36, 1);
}
.media-wrap img.is-loaded { opacity: 1; }
.card:hover .media-wrap img.is-loaded { transform: scale(1.03); }

.deferred-placeholder {
  position: absolute; inset: 0; display: flex; align-items: center; justify-content: center;
  font-size: 11px; color: var(--text-muted); text-align: center; padding: 8px;
  transition: opacity 0.28s ease; pointer-events: none;
}
.deferred-placeholder.is-hidden { opacity: 0; }

@keyframes shimmer {
  0% { background-position: 200% 0; }
  100% { background-position: -200% 0; }
}

.btn:active, .lb-btn:active, .icon-btn:active { transform: scale(0.95); }

@keyframes cardFadeUp {
  from { opacity: 0; transform: translateY(14px) scale(0.97); }
  to { opacity: 1; transform: translateY(0) scale(1); }
}
@keyframes lbZoomIn {
  from { opacity: 0; transform: scale(0.96); }
  to { opacity: 1; transform: scale(1); }
}
@keyframes imgFadeIn {
  from { opacity: 0.2; }
  to { opacity: 1; }
}
@media (prefers-reduced-motion: reduce) {
  .card, .lightbox.open, .lb-stage img.fade-in, .media-wrap.is-loading, .status-spinner { animation: none !important; transition: none !important; }
  .media-wrap img { opacity: 1; }
}

.broken-card {
  display: inline-flex; flex-direction: column; align-items: center; justify-content: center;
  gap: 4px; padding: 8px; text-align: center; color: var(--danger);
  opacity: 0.85; transition: opacity 0.16s ease, transform 0.16s ease;
}
.broken-card:hover { opacity: 1; transform: scale(1.06); }
.broken-card svg { width: 28px; height: 28px; }
.broken-reason { font-size: 10px; font-weight: 600; color: var(--text-muted); }

.badge {
  display: inline-flex; align-items: center; justify-content: center; gap: 4px;
  padding: 4px 5px; border-radius: 6px; color: #fff;
  box-shadow: 0 2px 6px rgba(0,0,0,0.38);
  font-size: 10px; font-weight: 600;
  transition: transform 0.18s ease, opacity 0.18s ease;
}
.card:hover .badge { transform: scale(1.06); }
.badge svg { width: 12px; height: 12px; display: block; flex-shrink: 0; }
.badge-an { background: rgba(14, 165, 233, 0.92); }
.badge-ext { background: rgba(245, 158, 11, 0.92); }

.card-actions {
  position: absolute; top: 6px; right: 6px; display: flex; gap: 4px;
  opacity: 0; transition: opacity 0.14s ease; z-index: 2;
}
.card:hover .card-actions, .card:focus-within .card-actions, .card.is-favorite .card-actions { opacity: 1; }
.icon-btn {
  width: 24px; height: 24px; border-radius: 5px; border: 1px solid rgba(255,255,255,0.2);
  background: rgba(15, 23, 42, 0.75); color: #fff; font-size: 11px;
  cursor: pointer; display: inline-flex; align-items: center; justify-content: center;
}
.icon-btn:hover { background: var(--accent); color: var(--accent-contrast); }
.icon-btn.is-fav { background: rgba(245, 158, 11, 0.92); color: #fff; border-color: rgba(251, 191, 36, 0.9); }
.icon-btn.is-fav:hover { background: #d97706; color: #fff; }

.card-meta { padding: 7px 9px; display: flex; flex-direction: column; gap: 2px; border-top: 1px solid var(--border); }
.card-meta-row { display: flex; align-items: center; justify-content: space-between; gap: 6px; min-width: 0; }
.card-meta .badge { flex-shrink: 0; padding: 3px 4px; box-shadow: none; }
.card-meta .badge svg { width: 11px; height: 11px; }
.app.hide-captions .card-meta { display: none; }
.card-title { flex: 1; min-width: 0; font-size: 12px; font-weight: 600; letter-spacing: -0.01em; line-height: 1.3; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.card-caption { font-size: 11px; color: var(--text-muted); line-height: 1.35; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; white-space: normal; }

.empty-state {
  padding: 48px 20px; margin: 24px auto; max-width: 420px; text-align: center;
  color: var(--text-muted); display: flex; flex-direction: column; gap: 10px; align-items: center;
  background: var(--bg-secondary); border: 1px dashed var(--border); border-radius: 14px;
}

.footer {
  display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 6px 12px;
  padding: 5px 12px; background: var(--bg-secondary); border-top: 1px solid var(--border);
  font-size: 11px; color: var(--text-muted); flex-shrink: 0;
}
.footer-group { display: inline-flex; align-items: center; gap: 8px; flex-wrap: wrap; min-width: 0; }
.footer .meta-pill { font-size: 10px; padding: 1px 7px; }
.footer a { color: var(--accent); text-decoration: none; white-space: nowrap; }
.footer a:hover { text-decoration: underline; }

/* Dropdown menu */
.dropdown { position: relative; display: inline-block; }
.dropdown-menu {
  display: none; position: absolute; right: 0; top: calc(100% + 4px);
  min-width: 224px; background: var(--bg-card); border: 1px solid var(--border);
  border-radius: 8px; box-shadow: 0 8px 24px var(--shadow); padding: 6px; z-index: 50;
}
.dropdown.open .dropdown-menu { display: flex; flex-direction: column; gap: 2px; animation: slideDown 0.14s ease both; }
.dropdown-scope { display: flex; flex-direction: column; gap: 4px; padding: 2px 2px 4px; }
.dropdown-scope-label { font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em; color: var(--text-muted); padding: 0 2px; }
.dropdown-scope .btn-group { width: 100%; }
.dropdown-scope .btn { flex: 1; justify-content: center; padding: 4px 6px; font-size: 11px; }
.dropdown-sep { height: 1px; background: var(--border); margin: 2px 0 4px; }
.dropdown-item {
  background: none; border: none; color: var(--text-primary); text-align: left;
  padding: 7px 10px; border-radius: 5px; font-size: 12px; cursor: pointer;
}
.dropdown-item:hover { background: var(--bg-elevated); color: var(--accent); }

/* Lightbox */
.lightbox {
  display: none; position: fixed; inset: 0; z-index: 100;
  background: rgba(5, 8, 15, 0.94); color: #f8fafc; flex-direction: column;
}
.lightbox.open { display: flex; animation: lbZoomIn 0.22s cubic-bezier(0.22, 1, 0.36, 1) both; }
.lb-stage img.fade-in { animation: imgFadeIn 0.22s ease; }
.lb-header {
  display: flex; align-items: center; justify-content: space-between; gap: 8px;
  padding: 10px 14px; background: rgba(15, 23, 42, 0.7); border-bottom: 1px solid rgba(255,255,255,0.1);
}
.lb-title { font-size: 13px; font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.lb-controls { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.lb-btn {
  background: rgba(255,255,255,0.1); color: #f8fafc; border: 1px solid rgba(255,255,255,0.18);
  border-radius: 6px; padding: 5px 9px; font-size: 12px; cursor: pointer;
}
.lb-btn:hover, .lb-btn.active { background: var(--accent); color: var(--accent-contrast); border-color: var(--accent); }

.lb-body { display: flex; flex: 1; min-height: 0; position: relative; overflow: hidden; }
.lb-stage {
  flex: 1; display: flex; align-items: center; justify-content: center;
  overflow: hidden; position: relative; user-select: none;
}
.lb-stage img {
  max-width: 96%; max-height: 96%; object-fit: contain;
  border-radius: 6px; box-shadow: 0 24px 64px rgba(0,0,0,0.6);
  transition: transform 0.12s ease; cursor: grab;
}
.lb-stage img.dragging { cursor: grabbing; transition: none; }
.lb-nav {
  position: absolute; top: 50%; transform: translateY(-50%);
  width: 40px; height: 56px; border-radius: 8px; border: 1px solid rgba(255,255,255,0.2);
  background: rgba(15,23,42,0.65); color: #fff; font-size: 20px; cursor: pointer; z-index: 5;
}
.lb-nav:hover { background: var(--accent); color: var(--accent-contrast); }
.lb-prev { left: 12px; }
.lb-next { right: 12px; }

.lb-info {
  width: 280px; background: rgba(15, 23, 42, 0.92); border-left: 1px solid rgba(255,255,255,0.12);
  padding: 14px; overflow-y: auto; display: flex; flex-direction: column; gap: 10px; font-size: 12px;
}
.lb-info.hidden { display: none; }
.info-field { display: flex; flex-direction: column; gap: 2px; }
.lb-actions { display: flex; flex-direction: column; gap: 6px; margin-top: 6px; }
.lb-actions .btn { width: 100%; justify-content: flex-start; }
.info-label { font-size: 10px; text-transform: uppercase; letter-spacing: 0.05em; color: #94a3b8; }
.info-tags { display: flex; flex-wrap: wrap; gap: 4px; }
.info-tag { padding: 2px 6px; border-radius: 4px; background: rgba(255,255,255,0.12); font-size: 11px; }

.lb-filmstrip {
  display: flex; gap: 6px; padding: 8px 12px; overflow-x: auto;
  background: rgba(15, 23, 42, 0.85); border-top: 1px solid rgba(255,255,255,0.1);
  flex-shrink: 0;
}
.thumb {
  width: 48px; height: 36px; border-radius: 4px; overflow: hidden; flex-shrink: 0;
  border: 2px solid transparent; opacity: 0.55; cursor: pointer;
  background: rgba(255,255,255,0.06);
  display: flex; align-items: center; justify-content: center;
  transition: opacity 0.15s ease, border-color 0.15s ease, transform 0.15s ease;
}
.thumb:hover { opacity: 0.9; transform: scale(1.05); }
.thumb img { width: 100%; height: 100%; object-fit: cover; display: block; font-size: 0; color: transparent; }
.thumb.is-broken { color: var(--danger); }
.thumb.is-broken svg { width: 16px; height: 16px; opacity: 0.85; }
.thumb.active { border-color: var(--accent); opacity: 1; box-shadow: 0 0 0 1px var(--accent); }

.scroll-top-btn {
  position: fixed; bottom: 40px; right: 16px; z-index: 40;
  width: 34px; height: 34px; border-radius: 999px;
  border: 1px solid var(--border); background: var(--bg-elevated); color: var(--text-primary);
  box-shadow: 0 6px 18px var(--shadow); cursor: pointer;
  display: inline-flex; align-items: center; justify-content: center;
  opacity: 0; pointer-events: none; transform: translateY(8px);
  transition: opacity 0.18s ease, transform 0.18s ease, background 0.14s ease, border-color 0.14s ease;
}
.scroll-top-btn.visible { opacity: 1; pointer-events: auto; transform: translateY(0); }
.scroll-top-btn:hover { background: var(--accent); color: var(--accent-contrast); border-color: var(--accent); }

.toast {
  position: fixed; bottom: 38px; right: 14px; z-index: 200;
  background: var(--bg-elevated); color: var(--text-primary);
  border: 1px solid var(--accent); border-radius: 8px; padding: 8px 12px;
  font-size: 12px; box-shadow: 0 6px 20px var(--shadow); display: none;
}
.toast.show { display: block; }

.sidebar-backdrop {
  display: none; position: absolute; inset: 0; z-index: 25;
  background: rgba(5, 8, 15, 0.5);
}
.sidebar-backdrop.visible { display: block; }

@media (max-width: 760px) {
  .toolbar { padding: 6px 8px; gap: 5px; }
  .toolbar-sep { display: none; }
  .search-input { width: 100%; order: 10; }
  .sidebar { position: absolute; top: 0; bottom: 0; left: 0; z-index: 30; box-shadow: 4px 0 20px var(--shadow); }
  .lb-body { flex-direction: column; }
  .lb-info { width: 100%; max-height: 44vh; border-left: none; border-top: 1px solid rgba(255,255,255,0.12); }
}

@media (max-width: 560px) {
  .gallery-pane { padding: 8px; }
  .gallery-grid, .masonry-col { gap: 8px; }
  .btn { padding: 4px 7px; font-size: 11px; }
  .meta-pill { font-size: 10px; }
}
</style>
</head>
<body>
<div class="app" id="app">
  <header class="toolbar">
    <span class="brand">
      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="color:var(--accent);flex-shrink:0;"><rect x="3" y="3" width="18" height="18" rx="3"></rect><circle cx="9" cy="9" r="2"></circle><path d="m21 15-4.5-4.5L5 21"></path></svg>
      <span>Gallery</span>
    </span>
    <button class="btn" id="btn-sidebar" title="Toggle Tag Tree">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"></rect><path d="M9 3v18"></path></svg>
      <span>Tags</span>
    </button>
    <button class="btn" id="btn-search" title="Search notes &amp; captions (Shortcut: /)" aria-label="Toggle search">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"></circle><path d="m20 20-3.5-3.5"></path></svg>
    </button>
    <span class="toolbar-sep" aria-hidden="true"></span>
    <div class="btn-group" role="group" aria-label="Source filter">
      <button class="btn active" data-source="all" title="All images">All</button>
      <button class="btn" data-source="an" title="Amplenote-hosted images only" aria-label="Amplenote-hosted images">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"></path></svg>
      </button>
      <button class="btn" data-source="ext" title="External images only" aria-label="External images">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"></circle><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"></path></svg>
      </button>
    </div>
    <span class="toolbar-sep" aria-hidden="true"></span>
    <button class="btn" id="btn-captions" title="Show/Hide card captions">Captions</button>
    <button class="btn" id="btn-favorites" title="Show only favorite images">Favorites (0)</button>
    <button class="btn" id="btn-hidden" title="Show/Hide hidden images">Hidden (0)</button>
    <button class="btn" id="btn-broken" title="Show/Hide broken images (hidden by default)">Broken (0)</button>
    <button class="btn" id="btn-visible-only" title="Load images only when scrolled on screen">Lazy On</button>
    <span class="spacer"></span>
    <button class="btn" id="btn-refresh" style="display:none;" title="Rescan notes and refresh cache">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-2.64-6.36L21 8"></path><path d="M21 3v5h-5"></path></svg>
      <span>Refresh</span>
    </button>
    <button class="btn" id="btn-clear-cache" style="display:none;" title="Clear cached gallery metadata (next open will rescan)">Clear Cache</button>
    <div class="dropdown" id="export-dropdown">
      <button class="btn" id="btn-export" title="Export current gallery images (client-side only)">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12"></path><path d="m7 10 5 5 5-5"></path><path d="M5 21h14"></path></svg>
        <span>Export</span>
      </button>
      <div class="dropdown-menu">
        <div class="dropdown-scope">
          <div class="dropdown-scope-label">Export Scope</div>
          <div class="btn-group" role="group" aria-label="Export scope">
            <button class="btn active" id="exp-scope-filtered" data-export-scope="filtered" title="Export every image matching current filters">All Filtered (0)</button>
            <button class="btn" id="exp-scope-visible" data-export-scope="visible" title="Export only images currently visible in viewport">In View (0)</button>
          </div>
        </div>
        <div class="dropdown-sep"></div>
        <button class="dropdown-item" data-export="html">HTML Gallery (.html)</button>
        <button class="dropdown-item" data-export="json">JSON (.json)</button>
        <button class="dropdown-item" data-export="csv">CSV (.csv)</button>
        <button class="dropdown-item" data-export="md">Markdown (.md)</button>
      </div>
    </div>
    <button class="btn" id="btn-theme" title="Cycle theme (Shortcut: T)">\u{1F30C} Theme</button>
    <button class="btn" id="btn-help" title="About &amp; Shortcuts (Shortcut: ?)" aria-label="About and shortcuts">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"></circle><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"></path><path d="M12 17h.01"></path></svg>
    </button>
  </header>

  <div class="search-bar" id="search-bar">
    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" style="opacity:0.7;flex-shrink:0;"><circle cx="11" cy="11" r="7"></circle><path d="m20 20-3.5-3.5"></path></svg>
    <input class="search-input" id="search-input" type="search" placeholder="Search note titles, captions, tags, filenames\u2026 (Esc to clear / close)" aria-label="Search gallery">
    <button class="btn" id="btn-search-close" title="Clear or close search (Esc)" aria-label="Clear or close search">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18M6 6l12 12"></path></svg>
    </button>
  </div>

  <div class="offline-banner" id="offline-banner">
    <span style="display:inline-flex;align-items:center;gap:6px;">
      <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"></path><path d="M12 9v4M12 17h.01"></path></svg>
      Offline mode \u2014 showing cached gallery data. External images may not load until reconnected.
    </span>
  </div>

  <div class="workspace">
    <div class="sidebar-backdrop" id="sidebar-backdrop"></div>
    <aside class="sidebar" id="sidebar">
      <div class="sidebar-header">
        <div class="sidebar-row">
          <span class="sidebar-title">Tag Tree</span>
          <div class="btn-group" role="group" aria-label="Tag filter mode">
            <button class="btn active" id="btn-tag-free" style="padding:2px 6px;font-size:10px;" title="Single select \u2014 disables OR/AND combining">FREE</button>
            <button class="btn" id="btn-tag-or" style="padding:2px 6px;font-size:10px;" title="Match any selected tag">OR</button>
            <button class="btn" id="btn-tag-and" style="padding:2px 6px;font-size:10px;" title="Match all selected tags">AND</button>
          </div>
        </div>
        <div class="sidebar-row">
          <input class="search-input" id="tag-search" type="search" placeholder="Filter tags..." style="width:100%;">
          <button class="btn" id="btn-clear-tags" title="Clear selected tags" aria-label="Clear selected tags" style="padding:4px 6px;">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18M6 6l12 12"></path></svg>
          </button>
        </div>
      </div>
      <div class="tag-tree" id="tag-tree" role="tree" aria-label="Tag filter tree"></div>
    </aside>

    <main class="gallery-pane" id="gallery-pane">
      <div class="gallery-grid" id="gallery-grid"></div>
      <div class="empty-state" id="empty-state" style="display:none;">
        <svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" style="opacity:0.5;"><rect x="3" y="3" width="18" height="18" rx="3"></rect><circle cx="9" cy="9" r="2"></circle><path d="m21 15-4.5-4.5L5 21"></path></svg>
        <div>No images match the current filters.</div>
        <button class="btn" id="btn-reset-filters">Reset Filters</button>
      </div>
    </main>
  </div>

  <footer class="footer">
    <div class="footer-group">
      <span id="status-text" role="status" aria-live="polite">Ready</span>
      <span class="meta-pill" id="count-pill" aria-live="polite">0 items</span>
    </div>
    <div class="footer-group">
      <span class="meta-pill" id="refresh-pill" style="display:none;"></span>
      <a href="https://public.amplenote.com/LpRxpX/gallery" target="_blank" rel="noopener noreferrer">Amplenote Gallery</a>
    </div>
  </footer>
</div>

<div class="lightbox" id="lightbox" role="dialog" aria-modal="true" aria-label="Image Lightbox">
  <div class="lb-header">
    <span class="lb-title" id="lb-title"></span>
    <div class="lb-controls">
      <span class="meta-pill" id="lb-counter">0 / 0</span>
      <button class="lb-btn" id="lb-zoom-out" title="Zoom out">\u2212</button>
      <button class="lb-btn" id="lb-zoom-reset" title="Reset zoom">100%</button>
      <button class="lb-btn" id="lb-zoom-in" title="Zoom in">+</button>
      <button class="lb-btn" id="lb-slide" title="Slideshow (Space)">\u25B6 Play</button>
      <button class="lb-btn" id="lb-info-btn" title="Info panel (I)">\u2139 Info</button>
      <button class="lb-btn" id="lb-close" title="Close (Esc)">\u2715</button>
    </div>
  </div>
  <div class="lb-body">
    <div class="lb-stage" id="lb-stage">
      <button class="lb-nav lb-prev" id="lb-prev" aria-label="Previous image">\u2039</button>
      <img id="lb-img" alt="">
      <div class="broken-card" id="lb-broken" style="display:none;"></div>
      <button class="lb-nav lb-next" id="lb-next" aria-label="Next image">\u203A</button>
    </div>
    <aside class="lb-info" id="lb-info">
      <div class="info-field"><span class="info-label">Source</span><span id="info-source"></span></div>
      <div class="info-field"><span class="info-label">Note</span><span id="info-note"></span></div>
      <div class="info-field"><span class="info-label">Caption</span><span id="info-caption"></span></div>
      <div class="info-field"><span class="info-label">Tags</span><div class="info-tags" id="info-tags"></div></div>
      <div class="info-field"><span class="info-label">Dimensions</span><span id="info-dims">\u2014</span></div>
      <div class="info-field"><span class="info-label">Created</span><span id="info-created">\u2014</span></div>
      <div class="info-field"><span class="info-label">Updated</span><span id="info-updated">\u2014</span></div>
      <div class="lb-actions">
        <button class="btn" id="lb-fav-btn"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg><span>Favorite</span></button>
        <button class="btn" id="lb-copy-url"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"></path><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"></path></svg><span>Copy URL</span></button>
        <button class="btn" id="lb-open-note"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M15 3h6v6"></path><path d="M10 14 21 3"></path><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path></svg><span>Open Note</span></button>
        <button class="btn" id="lb-hide-btn"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"></path><path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68"></path><path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61"></path><line x1="2" x2="22" y1="2" y2="22"></line></svg><span>Hide</span></button>
      </div>
    </aside>
  </div>
  <div class="lb-filmstrip" id="lb-filmstrip"></div>
</div>

<div class="modal-backdrop" id="help-modal" role="dialog" aria-modal="true" aria-label="About and Shortcuts">
  <div class="modal-card">
    <div class="modal-head">
      <span class="modal-title">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="color:var(--accent);flex-shrink:0;"><circle cx="12" cy="12" r="9"></circle><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"></path><path d="M12 17h.01"></path></svg>
        Amplenote Gallery \u2014 Guide &amp; Shortcuts
      </span>
      <button class="btn" id="btn-help-close" title="Close (Esc)" aria-label="Close help">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18M6 6l12 12"></path></svg>
      </button>
    </div>
    <div>
      <div class="modal-section-title">Keyboard Shortcuts</div>
      <div class="shortcut-grid">
        <div class="shortcut-row"><span>Open / focus search</span><span><kbd>/</kbd> or <kbd>Ctrl+F</kbd></span></div>
        <div class="shortcut-row"><span>Clear search / close bar</span><kbd>Esc</kbd></div>
        <div class="shortcut-row"><span>Cycle 8 themes</span><kbd>T</kbd></div>
        <div class="shortcut-row"><span>Help &amp; shortcuts</span><span><kbd>?</kbd> or <kbd>h</kbd></span></div>
        <div class="shortcut-row"><span>Prev / next image</span><span><kbd>\u2190</kbd> <kbd>\u2192</kbd></span></div>
        <div class="shortcut-row"><span>Slideshow play / pause</span><kbd>Space</kbd></div>
        <div class="shortcut-row"><span>Lightbox info drawer</span><kbd>I</kbd></div>
        <div class="shortcut-row"><span>Zoom image</span><span><kbd>Wheel</kbd> / <kbd>2\xD7 Click</kbd></span></div>
        <div class="shortcut-row"><span>Close lightbox / modal</span><kbd>Esc</kbd></div>
      </div>
    </div>
    <div>
      <div class="modal-section-title">Controls &amp; Features</div>
      <div class="feature-list">
        <div><strong>Cloud / Globe Icons:</strong> Filter between Amplenote-hosted (cloud) and external (globe) images. Icons sit beside the note title below each image so photos stay unobstructed.</div>
        <div><strong>Tag Tree Sidebar:</strong> Collapsible hierarchical <code>/</code> nested tags with <strong>FREE</strong> (default single-select), <strong>OR</strong>, and <strong>AND</strong> modes, live counts, and tag search.</div>
        <div><strong>Favorites / Captions / Hidden / Broken:</strong> Star images to filter them in <strong>Favorites</strong>, toggle the metadata row below images (title, source icon, caption), restore hidden images, or reveal broken images (hidden by default with a Retry action).</div>
        <div><strong>Lazy On / Export:</strong> Loads images as cards scroll into view. <strong>Export</strong> includes an <strong>Export Scope</strong> toggle (<strong>All Filtered</strong> default or <strong>In View</strong>) for HTML, JSON, CSV, and Markdown (100% client-side).</div>
        <div><strong>Cache &amp; Refresh:</strong> Stores <strong>links and metadata only</strong> in browser <code>localStorage</code> (does not download image files). Click <strong>Refresh</strong> to rescan notes; counts and last-refreshed time appear in the footer. <strong>Clear Cache</strong> removes the stored index so the next open rescans (titles/captions of deleted notes persist locally until you Refresh or Clear Cache).</div>
        <div><strong>Code-Safe Scanning:</strong> Ignores image links inside fenced code blocks (<code>&#96;&#96;&#96;</code> / <code>~~~</code>) and inline backtick code spans while keeping Amplenote indented list images.</div>
        <div><strong>Single Setting:</strong> Only <code>Gallery_Image_Audit_UUID [Do not Edit!]</code> is stored in Amplenote plugin settings. Theme, favorites, and hidden images persist locally in your browser.</div>
      </div>
    </div>
  </div>
</div>

<div class="modal-backdrop" id="status-modal" role="dialog" aria-modal="true" aria-labelledby="status-modal-title" style="z-index:140;">
  <div class="modal-card status-modal-card">
    <div class="modal-head">
      <span class="modal-title" id="status-modal-title">
        <span class="status-icon-wrap is-busy" id="status-icon-wrap" aria-hidden="true">
          <span class="status-spinner"></span>
        </span>
        <span id="status-title-text">Loading Gallery\u2026</span>
      </span>
      <button class="btn" id="btn-status-x" title="Close (Esc)" aria-label="Close status dialog" disabled>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18M6 6l12 12"></path></svg>
      </button>
    </div>
    <p class="status-message" id="status-message-text">This process may take some time depending on your system speed and the number of notes in your Amplenote.</p>
    <div class="status-meta" id="status-meta" style="display:none;"></div>
    <div class="status-actions">
      <button class="btn primary" id="btn-status-close" disabled>Please wait\u2026</button>
    </div>
  </div>
</div>

<button class="scroll-top-btn" id="btn-scroll-top" title="Scroll to top" aria-label="Scroll to top">
  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m18 15-6-6-6 6"></path></svg>
</button>
<div class="toast" id="toast" role="status" aria-live="polite"></div>

<script>
const rawItems = ${safeJson};
const THEMES = ${safeThemes};
const CONFIG = ${safeConfig};

const GRID_CHUNK_SIZE = 60;

const state = {
  items: Array.isArray(rawItems) ? rawItems.map((raw, index) => normalizeItem(raw, index)) : [],
  filtered: [],
  visibleSet: new Set(),
  renderedCount: 0,
  cardPool: new Map(),
  selectedTags: new Set(),
  tagMode: "FREE",
  exportScope: "filtered",
  tagSearch: "",
  search: "",
  source: "all",
  showCaptions: true,
  showFavoritesOnly: false,
  showHidden: false,
  showBroken: false,
  visibleOnlyLoad: true,
  sidebarOpen: window.innerWidth > 760,
  expandedNodes: new Set(),
  favoriteUrls: new Set(),
  hiddenUrls: new Set(),
  brokenUrls: new Set(),
  brokenReasons: new Map(),
  tagTreeRoot: null,
  untaggedCount: 0,
  themeIdx: Math.max(0, THEMES.findIndex(t => t.id === "midnight")),
  lbIdx: -1,
  lbRenderToken: 0,
  zoom: 1,
  panX: 0,
  panY: 0,
  slideTimer: null,
  infoOpen: true,
  lastFocusEl: null,
};

function savePrefs() {
  safeStorageSet(CONFIG.prefsKey, JSON.stringify({
    sidebarOpen: state.sidebarOpen,
    showCaptions: state.showCaptions,
    visibleOnlyLoad: state.visibleOnlyLoad,
    tagMode: state.tagMode,
    showBroken: state.showBroken,
  }));
}

function normalizeItem(raw, index = 0) {
  const url = raw.src || raw.href || "";
  const tagsStr = Array.isArray(raw.tagsList) ? raw.tagsList.join(",") : String(raw.tags || "");
  const tagsList = Array.isArray(raw.tagsList)
    ? raw.tagsList.filter(Boolean)
    : tagsStr.split(",").map(t => t.trim()).filter(Boolean);
  let isAmple = Boolean(raw.isAmplenote);
  if (raw.isAmplenote === undefined) {
    try { isAmple = new URL(url).hostname.endsWith("images.amplenote.com"); } catch { isAmple = false; }
  }
  const rawCaption = String(raw.caption || "").trim();
  const caption = rawCaption === "No Caption Available or Unable to Fetch." ? "" : rawCaption;
  const noteName = String(raw.noteName || raw.alt || "Untitled Note");
  const tagsJoined = tagsList.join(",");
  const imageName = String(raw.imageName || "");
  const item = {
    href: url,
    src: url,
    caption,
    alt: String(raw.alt || raw.noteName || "Image"),
    noteName,
    noteUuid: String(raw.noteUuid || ""),
    noteUrl: String(raw.noteUrl || ""),
    tags: tagsJoined,
    tagsList,
    created: String(raw.created || ""),
    updated: String(raw.updated || ""),
    imageName,
    isAmplenote: isAmple,
  };
  Object.defineProperty(item, "_hay", {
    value: (noteName + " " + caption + " " + tagsJoined + " " + imageName).toLowerCase(),
  });
  Object.defineProperty(item, "_key", {
    value: String(raw.noteUuid || "") + "|" + url,
  });
  Object.defineProperty(item, "_uid", {
    value: String(raw.noteUuid || "") + "|" + url + "|" + caption + "|" + index,
  });
  return item;
}

function sanitizeUrl(url) {
  try {
    const parsed = new URL(url, window.location.href);
    if (parsed.protocol === "https:") return parsed.href;
    if (parsed.protocol === "data:" && /^data:image[/]/i.test(parsed.href)) return parsed.href;
  } catch {}
  return "";
}

function urlRejectReason(url) {
  try {
    const parsed = new URL(url, window.location.href);
    if (parsed.protocol === "http:") return "Insecure URL (http)";
  } catch {}
  return "Invalid URL";
}

function safeStorageGet(key) {
  try { return typeof localStorage !== "undefined" ? localStorage.getItem(key) : null; } catch { return null; }
}
function safeStorageSet(key, val) {
  try { if (typeof localStorage !== "undefined") localStorage.setItem(key, val); } catch {}
}

function showToast(msg) {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => el.classList.remove("show"), 2600);
}

function applyTheme(idx) {
  state.themeIdx = ((idx % THEMES.length) + THEMES.length) % THEMES.length;
  const theme = THEMES[state.themeIdx];
  const root = document.documentElement;
  root.classList.add("theme-switching");
  root.setAttribute("data-theme", theme.id);
  document.getElementById("btn-theme").textContent = theme.icon + " " + theme.name;
  safeStorageSet(CONFIG.themeKey, theme.id);
  if (typeof requestAnimationFrame === "function") {
    cancelAnimationFrame(applyTheme._raf1 || 0);
    cancelAnimationFrame(applyTheme._raf2 || 0);
    applyTheme._raf1 = requestAnimationFrame(() => {
      applyTheme._raf2 = requestAnimationFrame(() => root.classList.remove("theme-switching"));
    });
  } else {
    root.classList.remove("theme-switching");
  }
}

function initPreferences() {
  const savedTheme = safeStorageGet(CONFIG.themeKey);
  if (savedTheme) {
    const idx = THEMES.findIndex(t => t.id === savedTheme);
    if (idx >= 0) state.themeIdx = idx;
  }
  applyTheme(state.themeIdx);

  const savedHidden = safeStorageGet(CONFIG.hiddenKey);
  if (savedHidden) {
    try {
      const arr = JSON.parse(savedHidden);
      if (Array.isArray(arr)) arr.forEach(u => migrateLegacyKeys(u).forEach(k => state.hiddenUrls.add(k)));
    } catch {}
  }

  const savedFavs = safeStorageGet(CONFIG.favoriteKey);
  if (savedFavs) {
    try {
      const arr = JSON.parse(savedFavs);
      if (Array.isArray(arr)) arr.forEach(u => migrateLegacyKeys(u).forEach(k => state.favoriteUrls.add(k)));
    } catch {}
  }

  const savedPrefs = safeStorageGet(CONFIG.prefsKey);
  if (savedPrefs) {
    try {
      const prefs = JSON.parse(savedPrefs);
      if (prefs && typeof prefs === "object") {
        if (typeof prefs.sidebarOpen === "boolean") state.sidebarOpen = prefs.sidebarOpen;
        if (typeof prefs.showCaptions === "boolean") state.showCaptions = prefs.showCaptions;
        if (typeof prefs.visibleOnlyLoad === "boolean") state.visibleOnlyLoad = prefs.visibleOnlyLoad;
        if (typeof prefs.tagMode === "string") state.tagMode = prefs.tagMode;
        if (typeof prefs.showBroken === "boolean") state.showBroken = prefs.showBroken;
      }
    } catch {}
  }

  document.getElementById("sidebar").classList.toggle("hidden", !state.sidebarOpen);
  document.getElementById("app").classList.toggle("hide-captions", !state.showCaptions);
  document.getElementById("btn-captions").classList.toggle("active", state.showCaptions);
  const lazyBtn = document.getElementById("btn-visible-only");
  lazyBtn.textContent = state.visibleOnlyLoad ? "Lazy On" : "Load All";
  lazyBtn.classList.toggle("active", state.visibleOnlyLoad);
  document.getElementById("btn-tag-free").classList.toggle("active", state.tagMode === "FREE");
  document.getElementById("btn-tag-or").classList.toggle("active", state.tagMode === "OR");
  document.getElementById("btn-tag-and").classList.toggle("active", state.tagMode === "AND");
  updateFavoritesButton();
  updateHiddenButton();
  updateBrokenButton();
}

function migrateLegacyKeys(stored) {
  if (typeof stored !== "string") return [];
  if (stored.includes("|")) return [stored];
  const matches = state.items.filter(it => it.src === stored);
  return matches.length ? matches.map(it => it._key) : [stored];
}

function updateFavoritesButton() {
  const btn = document.getElementById("btn-favorites");
  btn.textContent = (state.showFavoritesOnly ? "All (Favs)" : "Favorites") + " (" + state.favoriteUrls.size + ")";
  btn.classList.toggle("active", state.showFavoritesOnly);
}

function toggleFavoriteImage(key, cardEl, favBtnEl) {
  let isFav = false;
  if (state.favoriteUrls.has(key)) {
    state.favoriteUrls.delete(key);
    showToast("Removed from favorites");
  } else {
    state.favoriteUrls.add(key);
    isFav = true;
    showToast("Added to favorites");
  }
  safeStorageSet(CONFIG.favoriteKey, JSON.stringify([...state.favoriteUrls]));
  updateFavoritesButton();
  if (cardEl) cardEl.classList.toggle("is-favorite", isFav);
  if (favBtnEl) {
    favBtnEl.classList.toggle("is-fav", isFav);
    favBtnEl.replaceChildren(buildFavoriteIcon(isFav));
    favBtnEl.title = isFav ? "Remove favorite" : "Add to favorites";
    favBtnEl.setAttribute("aria-label", favBtnEl.title);
  }
  if (state.lbIdx >= 0 && state.filtered[state.lbIdx] && state.filtered[state.lbIdx]._key === key) {
    setLbButtonLabel("lb-fav-btn", buildFavoriteIcon(isFav), isFav ? "Favorited" : "Favorite");
  }
  if (state.showFavoritesOnly) applyFilters(false);
}

function updateHiddenButton() {
  const btn = document.getElementById("btn-hidden");
  btn.textContent = (state.showHidden ? "Hide Hidden" : "Hidden") + " (" + state.hiddenUrls.size + ")";
  btn.classList.toggle("active", state.showHidden);
}

function updateBrokenButton() {
  const btn = document.getElementById("btn-broken");
  btn.textContent = (state.showBroken ? "Hide Broken" : "Broken") + " (" + state.brokenUrls.size + ")";
  btn.classList.toggle("active", state.showBroken);
}

function toggleHideImage(key) {
  if (state.hiddenUrls.has(key)) {
    state.hiddenUrls.delete(key);
    showToast("Image restored");
  } else {
    state.hiddenUrls.add(key);
    showToast("Image hidden (toggle Hidden to restore)");
  }
  safeStorageSet(CONFIG.hiddenKey, JSON.stringify([...state.hiddenUrls]));
  updateHiddenButton();
  applyFilters(false);
}

function buildFavoriteIcon(isFav) {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("width", "12");
  svg.setAttribute("height", "12");
  svg.setAttribute("fill", isFav ? "currentColor" : "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "2.1");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  const poly = document.createElementNS(ns, "polygon");
  poly.setAttribute("points", "12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2");
  svg.appendChild(poly);
  return svg;
}

function buildActionIcon(isHidden) {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("width", "12");
  svg.setAttribute("height", "12");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "2.2");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  if (isHidden) {
    const p1 = document.createElementNS(ns, "path");
    p1.setAttribute("d", "M3 12a9 9 0 1 0 2.64-6.36L3 8");
    const p2 = document.createElementNS(ns, "path");
    p2.setAttribute("d", "M3 3v5h5");
    svg.append(p1, p2);
  } else {
    const p = document.createElementNS(ns, "path");
    p.setAttribute("d", "M18 6 6 18M6 6l12 12");
    svg.appendChild(p);
  }
  return svg;
}

function buildLbIcon(kind) {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "2.1");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  const add = (tag, attrs) => {
    const el = document.createElementNS(ns, tag);
    for (const k in attrs) el.setAttribute(k, attrs[k]);
    svg.appendChild(el);
  };
  if (kind === "link") {
    add("path", { d: "M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" });
    add("path", { d: "M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" });
  } else if (kind === "external") {
    add("path", { d: "M15 3h6v6" });
    add("path", { d: "M10 14 21 3" });
    add("path", { d: "M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" });
  } else if (kind === "eye-off") {
    add("path", { d: "M9.88 9.88a3 3 0 1 0 4.24 4.24" });
    add("path", { d: "M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" });
    add("path", { d: "M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61" });
    add("line", { x1: "2", x2: "22", y1: "2", y2: "22" });
  } else {
    add("path", { d: "M2.06 12.35a1 1 0 0 1 0-.7 10.75 10.75 0 0 1 19.88 0 1 1 0 0 1 0 .7 10.75 10.75 0 0 1-19.88 0" });
    add("circle", { cx: "12", cy: "12", r: "3" });
  }
  return svg;
}

function setLbButtonLabel(id, icon, text) {
  const btn = document.getElementById(id);
  if (!btn) return;
  const label = document.createElement("span");
  label.textContent = text;
  btn.replaceChildren(icon, label);
}

function buildSourceBadge(isAmplenote, withLabel) {
  const badge = document.createElement("span");
  badge.className = "badge " + (isAmplenote ? "badge-an" : "badge-ext");
  badge.title = isAmplenote ? "Amplenote-hosted image" : "External image";
  badge.setAttribute("aria-label", badge.title);

  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "2.1");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");

  if (isAmplenote) {
    // Cloud/note icon for Amplenote-hosted images
    const cloud = document.createElementNS(ns, "path");
    cloud.setAttribute("d", "M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z");
    svg.appendChild(cloud);
  } else {
    // Globe icon for external images
    const circle = document.createElementNS(ns, "circle");
    circle.setAttribute("cx", "12"); circle.setAttribute("cy", "12"); circle.setAttribute("r", "9");
    const merid = document.createElementNS(ns, "path");
    merid.setAttribute("d", "M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18");
    svg.append(circle, merid);
  }

  badge.appendChild(svg);
  if (withLabel) {
    badge.appendChild(document.createTextNode(isAmplenote ? "Amplenote" : "External"));
  }
  return badge;
}

function buildBrokenThumbIcon() {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "1.9");
  const rect = document.createElementNS(ns, "rect");
  rect.setAttribute("x", "3"); rect.setAttribute("y", "3");
  rect.setAttribute("width", "18"); rect.setAttribute("height", "18");
  rect.setAttribute("rx", "2");
  const p1 = document.createElementNS(ns, "path");
  p1.setAttribute("d", "M3 16l5-5 4 4 3-3 6 6");
  const p2 = document.createElementNS(ns, "path");
  p2.setAttribute("d", "M4 4l16 16");
  svg.append(rect, p1, p2);
  return svg;
}

function buildBrokenNode(reason, onRetry) {
  const box = document.createElement("div");
  box.className = "broken-card";
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "1.8");
  const rect = document.createElementNS(ns, "rect");
  rect.setAttribute("x", "3"); rect.setAttribute("y", "3");
  rect.setAttribute("width", "18"); rect.setAttribute("height", "18");
  rect.setAttribute("rx", "2");
  const p1 = document.createElementNS(ns, "path");
  p1.setAttribute("d", "M3 16l5-5 4 4 3-3 6 6");
  const p2 = document.createElementNS(ns, "path");
  p2.setAttribute("d", "M4 4l16 16");
  svg.append(rect, p1, p2);
  const label = document.createElement("div");
  label.className = "broken-reason";
  label.textContent = reason;
  box.append(svg, label);
  if (onRetry) {
    const retry = document.createElement("button");
    retry.className = "btn";
    retry.textContent = "Retry";
    retry.style.padding = "2px 8px";
    retry.style.fontSize = "10px";
    retry.addEventListener("click", (e) => { e.stopPropagation(); onRetry(); });
    box.appendChild(retry);
  }
  return box;
}

function formatRefreshLabel(iso) {
  if (!iso) return "";
  try {
    const dt = new Date(iso);
    if (Number.isNaN(dt.getTime())) return "";
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const dd = String(dt.getDate()).padStart(2, "0");
    const mmm = months[dt.getMonth()];
    const yyyy = dt.getFullYear();
    const h24 = dt.getHours();
    const ampm = h24 >= 12 ? "PM" : "AM";
    const hh = String(h24 % 12 || 12).padStart(2, "0");
    const mm = String(dt.getMinutes()).padStart(2, "0");
    const ss = String(dt.getSeconds()).padStart(2, "0");
    return "Refreshed: " + dd + " " + mmm + " " + yyyy + " - " + hh + ":" + mm + ":" + ss + " " + ampm;
  } catch { return ""; }
}

function updateEmbedControls() {
  const canRpc = CONFIG.isEmbed && typeof window.callAmplenotePlugin === "function";
  const refreshBtn = document.getElementById("btn-refresh");
  const clearBtn = document.getElementById("btn-clear-cache");
  const refreshPill = document.getElementById("refresh-pill");

  if (CONFIG.refreshedAt) {
    refreshPill.style.display = "inline-block";
    refreshPill.textContent = formatRefreshLabel(CONFIG.refreshedAt);
  }
  if (canRpc) {
    refreshBtn.style.display = "inline-flex";
    if (clearBtn) clearBtn.style.display = "inline-flex";
  }
}

function updateOfflineBanner() {
  document.getElementById("offline-banner").classList.toggle("visible", !navigator.onLine);
}

// Parse hierarchical "/" tag tree once per dataset update for O(1) filter re-renders
function rebuildTagTreeCache() {
  const root = { name: "", full: "", count: 0, children: new Map() };
  let untaggedCount = 0;

  state.items.forEach(item => {
    if (!item.tagsList.length) {
      untaggedCount++;
      return;
    }
    const seenPaths = new Set();
    item.tagsList.forEach(tag => {
      const parts = tag.split("/").filter(Boolean);
      let node = root;
      let path = "";
      parts.forEach(part => {
        path = path ? path + "/" + part : part;
        if (!node.children.has(part)) {
          node.children.set(part, { name: part, full: path, count: 0, children: new Map() });
        }
        node = node.children.get(part);
        if (!seenPaths.has(path)) {
          node.count++;
          seenPaths.add(path);
        }
      });
    });
  });

  state.tagTreeRoot = root;
  state.untaggedCount = untaggedCount;
}

// Render cached hierarchical tag tree
function renderTagTree() {
  const container = document.getElementById("tag-tree");
  container.replaceChildren();
  const q = state.tagSearch.trim().toLowerCase();
  if (!state.tagTreeRoot) rebuildTagTreeCache();
  const root = state.tagTreeRoot;
  const untaggedCount = state.untaggedCount;

  function addRow(label, count, depth, isSelected, onClick, caretText, onCaret) {
    const row = document.createElement("div");
    row.className = "tree-row" + (isSelected ? " selected" : "");
    row.style.paddingLeft = (6 + depth * 12) + "px";
    row.setAttribute("role", "treeitem");
    row.setAttribute("aria-selected", isSelected ? "true" : "false");
    row.tabIndex = 0;

    const caret = document.createElement("span");
    caret.className = "caret";
    caret.textContent = caretText || "";
    if (onCaret) {
      caret.setAttribute("role", "button");
      caret.setAttribute("aria-label", caretText === "\u25BE" ? "Collapse" : "Expand");
      caret.setAttribute("aria-expanded", caretText === "\u25BE" ? "true" : "false");
      caret.addEventListener("click", (e) => { e.stopPropagation(); onCaret(); });
    }

    const text = document.createElement("span");
    text.className = "label";
    text.textContent = label;
    text.title = label + " (" + count + " images)";

    const cnt = document.createElement("span");
    cnt.className = "count";
    cnt.textContent = String(count);
    cnt.title = count + " images";
    cnt.setAttribute("aria-label", count + " images");

    row.append(caret, text, cnt);
    row.addEventListener("click", onClick);
    row.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onClick(); }
    });
    container.appendChild(row);
  }

  addRow("All Images", state.items.length, 0, state.selectedTags.size === 0, () => {
    state.selectedTags.clear();
    applyFilters();
  });

  if (untaggedCount > 0) {
    addRow("Untagged", untaggedCount, 0, state.selectedTags.has("__untagged__"), () => {
      toggleSelectedTag("__untagged__");
    });
  }

  function walk(node, depth) {
    const sorted = [...node.children.values()].sort((a, b) => a.name.localeCompare(b.name));
    sorted.forEach(child => {
      const hasChildren = child.children.size > 0;
      const matchesSelf = !q || child.full.toLowerCase().includes(q);
      const isExpanded = Boolean(q) || state.expandedNodes.has(child.full);
      const anyChildMatch = q && hasDescendantMatch(child, q);
      if (q && !matchesSelf && !anyChildMatch) return;

      addRow(
        child.name,
        child.count,
        depth,
        state.selectedTags.has(child.full),
        () => toggleSelectedTag(child.full),
        hasChildren ? (isExpanded ? "\u25BE" : "\u25B8") : "",
        hasChildren ? () => {
          if (state.expandedNodes.has(child.full)) state.expandedNodes.delete(child.full);
          else state.expandedNodes.add(child.full);
          renderTagTree();
        } : null
      );
      if (hasChildren && isExpanded) walk(child, depth + 1);
    });
  }

  function hasDescendantMatch(node, query) {
    for (const c of node.children.values()) {
      if (c.full.toLowerCase().includes(query) || hasDescendantMatch(c, query)) return true;
    }
    return false;
  }

  walk(root, 0);
}

function toggleSelectedTag(tagPath) {
  if (state.tagMode === "FREE") {
    if (state.selectedTags.size === 1 && state.selectedTags.has(tagPath)) {
      state.selectedTags.clear();
    } else {
      state.selectedTags.clear();
      state.selectedTags.add(tagPath);
    }
  } else if (state.selectedTags.has(tagPath)) {
    state.selectedTags.delete(tagPath);
  } else {
    state.selectedTags.add(tagPath);
  }
  applyFilters(true);
}

function itemMatchesTag(item, tagPath) {
  if (tagPath === "__untagged__") return item.tagsList.length === 0;
  return item.tagsList.some(t => t === tagPath || t.startsWith(tagPath + "/"));
}

function applyFilters(rebuildTree = true) {
  const q = state.search.trim().toLowerCase();
  const selTags = [...state.selectedTags];

  state.filtered = state.items.filter(item => {
    if (state.showFavoritesOnly && !state.favoriteUrls.has(item._key)) return false;
    if (!state.showHidden && state.hiddenUrls.has(item._key)) return false;
    if (!state.showBroken && state.brokenUrls.has(item._key)) return false;
    if (state.source === "an" && !item.isAmplenote) return false;
    if (state.source === "ext" && item.isAmplenote) return false;
    if (selTags.length > 0) {
      const ok = state.tagMode === "AND"
        ? selTags.every(tp => itemMatchesTag(item, tp))
        : selTags.some(tp => itemMatchesTag(item, tp));
      if (!ok) return false;
    }
    if (q) {
      if (!item._hay.includes(q)) return false;
    }
    return true;
  });

  if (rebuildTree) renderTagTree();
  renderGrid();
}

let io = null;
let sentinelIo = null;
let observedSentinel = null;
function setupObserver() {
  if (io) io.disconnect();
  if (typeof IntersectionObserver === "undefined") return;
  io = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      const card = entry.target;
      const idx = Number(card.dataset.idx);
      if (entry.isIntersecting) {
        state.visibleSet.add(idx);
        const img = card.querySelector("img[data-src]");
        if (img && !img.getAttribute("src")) {
          loadCardImage(card, state.filtered[idx]);
        }
      } else {
        state.visibleSet.delete(idx);
      }
    });
    updateStatus();
  }, { root: document.getElementById("gallery-pane"), rootMargin: "120px" });
}

function observeSentinel() {
  if (typeof IntersectionObserver === "undefined") return;
  const sentinel = document.getElementById("grid-sentinel");
  if (!sentinel) {
    if (sentinelIo) {
      sentinelIo.disconnect();
      sentinelIo = null;
      observedSentinel = null;
    }
    return;
  }
  if (sentinelIo && observedSentinel !== sentinel) {
    sentinelIo.disconnect();
    sentinelIo = null;
    observedSentinel = null;
  }
  if (!sentinelIo) {
    sentinelIo = new IntersectionObserver((entries) => {
      if (entries.some(e => e.isIntersecting)) renderNextChunk();
    }, { root: document.getElementById("gallery-pane"), rootMargin: "600px" });
  }
  if (observedSentinel !== sentinel) {
    sentinelIo.observe(sentinel);
    observedSentinel = sentinel;
  }
}

function observeCard(card) {
  if (io) io.observe(card);
}

function markCardBroken(card, wrap, item, reason) {
  state.brokenUrls.add(item._key);
  state.brokenReasons.set(item._key, reason);
  updateBrokenButton();
  card.classList.add("is-broken");
  if (!state.showBroken) {
    card.classList.add("is-broken-hidden");
  }
  card.dataset.loaded = "broken";
  wrap.classList.remove("is-loading", "is-loaded");
  wrap.title = (item.noteName || "Image") + " \u2014 " + reason;
  wrap.replaceChildren(buildBrokenNode(reason, () => {
    state.brokenUrls.delete(item._key);
    state.brokenReasons.delete(item._key);
    updateBrokenButton();
    card.classList.remove("is-broken", "is-broken-hidden");
    delete card.dataset.loaded;
    wrap.replaceChildren();
    loadCardImage(card, item);
  }));
}

function loadCardImage(card, item, priority) {
  const wrap = card.querySelector(".media-wrap");
  if (!wrap || !item) return;
  if (card.dataset.loaded === "yes" || wrap.querySelector("img[src]")) return;
  const safeUrl = sanitizeUrl(item.src);
  if (!safeUrl) {
    markCardBroken(card, wrap, item, urlRejectReason(item.src));
    return;
  }
  if (state.brokenUrls.has(item._key)) {
    markCardBroken(card, wrap, item, state.brokenReasons.get(item._key) || "Failed to load");
    return;
  }
  const existing = wrap.querySelector("img");
  const img = existing || document.createElement("img");
  img.alt = item.alt;
  img.decoding = "async";
  img.loading = "eager";
  if ("fetchPriority" in img) {
    img.fetchPriority = (priority === "high" || Number(card.dataset.idx) < GRID_CHUNK_SIZE) ? "high" : "auto";
  }
  img.removeAttribute("data-src");

  let settled = false;
  const markLoaded = () => {
    if (settled) return;
    settled = true;
    card.dataset.loaded = "yes";
    if (state.brokenUrls.delete(item._key)) {
      state.brokenReasons.delete(item._key);
      updateBrokenButton();
    }
    card.classList.remove("is-broken", "is-broken-hidden");
    wrap.classList.remove("is-loading");
    wrap.classList.add("is-loaded");
    img.classList.add("is-loaded");
    if (img.naturalWidth > 0 && img.naturalHeight > 0) {
      wrap.style.aspectRatio = img.naturalWidth + " / " + img.naturalHeight;
    }
    const ph = wrap.querySelector(".deferred-placeholder");
    if (ph) {
      ph.classList.add("is-hidden");
      setTimeout(() => ph.remove(), 220);
    }
  };

  img.addEventListener("error", () => {
    if (settled) return;
    settled = true;
    const reason = navigator.onLine ? "Failed to load" : "Offline";
    markCardBroken(card, wrap, item, reason);
  }, { once: true });
  img.addEventListener("load", markLoaded, { once: true });
  img.src = safeUrl;
  if (!existing) wrap.prepend(img);
  if (img.complete && img.naturalWidth > 0) {
    markLoaded();
  } else {
    wrap.classList.add("is-loading");
  }
}

let currentColCount = 0;
let gridCards = [];

function getMasonryColCount() {
  const pane = document.getElementById("gallery-pane");
  const w = (pane && pane.clientWidth) ? pane.clientWidth : (window.innerWidth || 1024);
  if (w <= 340) return 1;
  if (w <= 560) return 2;
  const gap = 14;
  return Math.max(1, Math.floor((w - 28 + gap) / (230 + gap)));
}

function layoutMasonryColumns(force) {
  const grid = document.getElementById("gallery-grid");
  if (!grid) return;
  const colCount = getMasonryColCount();
  if (!force && colCount === currentColCount) return;
  currentColCount = colCount;
  if (!gridCards.length) return;

  const cols = [];
  for (let i = 0; i < colCount; i++) {
    const col = document.createElement("div");
    col.className = "masonry-col";
    cols.push(col);
  }
  gridCards.forEach((card, idx) => {
    cols[idx % colCount].appendChild(card);
  });
  grid.replaceChildren(...cols);
}

function buildCard(item, idx) {
  const isItemFav = state.favoriteUrls.has(item._key);
  const card = document.createElement("article");
  card.className = "card" + (state.hiddenUrls.has(item._key) ? " is-hidden" : "") + (isItemFav ? " is-favorite" : "");
  card.dataset.idx = String(idx);
  card.dataset.itemKey = item._key;

  const actions = document.createElement("div");
  actions.className = "card-actions";
  const favBtn = document.createElement("button");
  favBtn.className = "icon-btn" + (isItemFav ? " is-fav" : "");
  favBtn.appendChild(buildFavoriteIcon(isItemFav));
  favBtn.title = isItemFav ? "Remove favorite" : "Add to favorites";
  favBtn.setAttribute("aria-label", favBtn.title);
  favBtn.addEventListener("click", (e) => { e.stopPropagation(); toggleFavoriteImage(item._key, card, favBtn); });
  const hideBtn = document.createElement("button");
  hideBtn.className = "icon-btn";
  const isItemHidden = state.hiddenUrls.has(item._key);
  hideBtn.appendChild(buildActionIcon(isItemHidden));
  hideBtn.title = isItemHidden ? "Restore image" : "Hide image";
  hideBtn.setAttribute("aria-label", hideBtn.title);
  hideBtn.addEventListener("click", (e) => { e.stopPropagation(); toggleHideImage(item._key); });
  actions.append(favBtn, hideBtn);

  const wrap = document.createElement("div");
  wrap.className = "media-wrap";
  wrap.addEventListener("click", () => {
    const curIdx = Number(card.dataset.idx);
    openLightbox(curIdx);
  });

  if (state.brokenUrls.has(item._key)) {
    markCardBroken(card, wrap, item, state.brokenReasons.get(item._key) || "Failed to load");
  } else if (state.visibleOnlyLoad && typeof IntersectionObserver !== "undefined") {
    const img = document.createElement("img");
    img.setAttribute("data-src", item.src);
    img.alt = item.alt;
    if ("fetchPriority" in img) img.fetchPriority = idx < GRID_CHUNK_SIZE ? "high" : "auto";
    const ph = document.createElement("div");
    ph.className = "deferred-placeholder";
    ph.textContent = "Loading on view\u2026";
    wrap.append(img, ph);
  }

  const meta = document.createElement("div");
  meta.className = "card-meta";
  const metaRow = document.createElement("div");
  metaRow.className = "card-meta-row";
  const titleEl = document.createElement("div");
  titleEl.className = "card-title";
  titleEl.textContent = item.noteName;
  metaRow.append(titleEl, buildSourceBadge(item.isAmplenote, false));
  const capEl = document.createElement("div");
  capEl.className = "card-caption";
  capEl.textContent = item.caption || "";
  if (!item.caption) capEl.style.display = "none";
  meta.append(metaRow, capEl);

  card.append(actions, wrap, meta);
  return card;
}

function refreshCard(card, item, idx) {
  card.dataset.idx = String(idx);
  const isItemFav = state.favoriteUrls.has(item._key);
  card.classList.toggle("is-favorite", isItemFav);
  card.classList.toggle("is-hidden", state.hiddenUrls.has(item._key));
  const wrap = card.querySelector(".media-wrap");
  if (!wrap) return;
  if (state.brokenUrls.has(item._key)) {
    const reason = state.brokenReasons.get(item._key) || "Failed to load";
    if (!card.classList.contains("is-broken")) {
      markCardBroken(card, wrap, item, reason);
    } else {
      card.classList.toggle("is-broken-hidden", !state.showBroken);
      wrap.title = (item.noteName || "Image") + " \u2014 " + reason;
    }
    return;
  }
  if (card.dataset.loaded === "broken" || card.classList.contains("is-broken")) {
    card.classList.remove("is-broken", "is-broken-hidden");
    wrap.replaceChildren();
    wrap.title = "";
    wrap.classList.remove("is-loading", "is-loaded");
    delete card.dataset.loaded;
  }
  if (card.dataset.loaded === "yes" || wrap.querySelector("img[src]")) return;
  if (state.visibleOnlyLoad && typeof IntersectionObserver !== "undefined") {
    let img = wrap.querySelector("img");
    if (!img) {
      img = document.createElement("img");
      const ph = document.createElement("div");
      ph.className = "deferred-placeholder";
      ph.textContent = "Loading on view\u2026";
      wrap.append(img, ph);
    }
    img.setAttribute("data-src", item.src);
    img.alt = item.alt;
  } else {
    wrap.replaceChildren();
  }
}

function appendCardsToGrid(newCards) {
  const grid = document.getElementById("gallery-grid");
  if (!grid || !newCards.length) return;
  const colCount = getMasonryColCount();
  if (colCount !== currentColCount) currentColCount = colCount;
  const cols = Array.from(grid.querySelectorAll(".masonry-col"));
  const startIdx = gridCards.length;
  newCards.forEach((card, i) => {
    const idx = startIdx + i;
    const col = cols.length ? cols[idx % colCount] : null;
    if (col) {
      col.appendChild(card);
    }
    gridCards.push(card);
    observeCard(card);
  });
  ensureSentinel();
}

function ensureSentinel() {
  const pane = document.getElementById("gallery-pane");
  let sentinel = document.getElementById("grid-sentinel");
  if (!sentinel) {
    sentinel = document.createElement("div");
    sentinel.id = "grid-sentinel";
    sentinel.style.height = "1px";
    pane.appendChild(sentinel);
  }
  if (state.renderedCount >= state.filtered.length) {
    sentinel.remove();
  }
  observeSentinel();
  return sentinel;
}

function renderNextChunk() {
  if (state.renderedCount >= state.filtered.length) return;
  const end = Math.min(state.filtered.length, state.renderedCount + GRID_CHUNK_SIZE);
  const newCards = [];
  for (let idx = state.renderedCount; idx < end; idx++) {
    const item = state.filtered[idx];
    let card = state.cardPool.get(item._uid);
    if (card) {
      refreshCard(card, item, idx);
    } else {
      card = buildCard(item, idx);
      state.cardPool.set(item._uid, card);
    }
    newCards.push(card);
  }
  state.renderedCount = end;
  appendCardsToGrid(newCards);
  if (!state.visibleOnlyLoad) {
    newCards.forEach((card) => {
      const item = state.filtered[Number(card.dataset.idx)];
      loadCardImage(card, item);
    });
  }
  updateStatus();
}

function renderGrid() {
  const grid = document.getElementById("gallery-grid");
  const empty = document.getElementById("empty-state");
  const sentinel = document.getElementById("grid-sentinel");
  if (sentinel) sentinel.remove();
  observeSentinel();
  if (io) io.disconnect();
  grid.replaceChildren();
  gridCards = [];
  state.visibleSet.clear();
  state.renderedCount = 0;
  currentColCount = 0;

  document.getElementById("count-pill").textContent = state.filtered.length + " / " + state.items.length;

  if (state.filtered.length === 0) {
    empty.style.display = "flex";
    setupObserver();
    updateStatus();
    return;
  }
  empty.style.display = "none";

  const colCount = getMasonryColCount();
  currentColCount = colCount;
  const cols = [];
  for (let i = 0; i < colCount; i++) {
    const col = document.createElement("div");
    col.className = "masonry-col";
    cols.push(col);
  }
  grid.replaceChildren(...cols);

  setupObserver();
  renderNextChunk();
  updateStatus();
}

function updateStatus() {
  const visCount = state.visibleSet.size;
  const renderedNote = state.renderedCount < state.filtered.length
    ? " (" + state.renderedCount + " rendered, scroll for more)"
    : "";
  document.getElementById("status-text").textContent =
    "Showing " + state.filtered.length + " images (" + visCount + " in viewport)" + renderedNote;
}

// Export helpers (100% client-side, zero backend calls)
function getExportItems(scope) {
  if (scope === "visible") {
    if (state.visibleSet.size === 0) return [];
    return [...state.visibleSet].sort((a, b) => a - b).map(i => state.filtered[i]).filter(Boolean);
  }
  return state.filtered;
}

function sanitizeCSV(val) {
  let s = String(val ?? "").trim();
  if (/^[-=+@\\t\\r]/.test(s)) s = "'" + s;
  return '"' + s.replace(/"/g, '""') + '"';
}

function triggerDownload(content, filename, mime) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.style.display = "none";
  a.href = url;
  a.download = filename;
  (document.body || document.documentElement).appendChild(a);
  a.click();
  setTimeout(() => { a.remove(); URL.revokeObjectURL(url); }, 1500);
}

function groupItemsByNote(items) {
  const map = new Map();
  items.forEach(it => {
    const key = it.noteUuid || it.noteUrl || it.noteName || "Untitled Note";
    if (!map.has(key)) {
      const tagsArr = Array.isArray(it.tagsList) && it.tagsList.length
        ? it.tagsList
        : (it.tags ? String(it.tags).split(",").map(t => t.trim()).filter(Boolean) : []);
      map.set(key, {
        noteName: it.noteName || "Untitled Note",
        noteUuid: it.noteUuid || "",
        noteUrl: it.noteUrl || "",
        noteLink: it.noteUrl ? "[" + (it.noteName || "Untitled Note") + "](" + it.noteUrl + ")" : (it.noteName || "Untitled Note"),
        tags: tagsArr,
        tagsText: tagsArr.length ? tagsArr.join(", ") : "",
        created: it.created || "",
        updated: it.updated || "",
        images: [],
      });
    }
    map.get(key).images.push(it);
  });
  return Array.from(map.values());
}

function handleExport(format) {
  const scope = state.exportScope === "visible" ? "visible" : "filtered";
  const subset = getExportItems(scope);
  if (!subset.length) {
    showToast(scope === "visible" ? "No images in view \u2014 scroll to bring some into view first" : "No images to export");
    return;
  }
  const stamp = new Date().toISOString().replace(/[-:T]/g, "").slice(0, 15);
  const grouped = groupItemsByNote(subset);

  if (format === "json") {
    const payload = grouped.map(g => ({
      noteName: g.noteName,
      noteUuid: g.noteUuid,
      noteUrl: g.noteUrl,
      noteLink: g.noteLink,
      tags: g.tags,
      tagsText: g.tagsText || "Untagged",
      created: g.created,
      updated: g.updated,
      imageCount: g.images.length,
      images: g.images.map(it => ({
        source: it.isAmplenote ? "Amplenote" : "External",
        imageUrl: it.src,
        imageName: it.imageName || "",
        caption: it.caption || "",
      })),
    }));
    triggerDownload(JSON.stringify(payload, null, 2), "gallery_" + stamp + ".json", "application/json;charset=utf-8");
  } else if (format === "csv") {
    const header = "noteName,noteTags,imageIndex,source,noteLink,noteUrl,noteUuid,created,updated,imageUrl,imageName,caption\\n";
    const rows = [];
    grouped.forEach(g => {
      g.images.forEach((it, idx) => {
        rows.push([
          g.noteName, g.tagsText || "Untagged", idx + 1,
          it.isAmplenote ? "Amplenote" : "External",
          g.noteLink, g.noteUrl, g.noteUuid, g.created, g.updated,
          it.src, it.imageName || "", it.caption || "",
        ].map(sanitizeCSV).join(","));
      });
    });
    triggerDownload(header + rows.join("\\n"), "gallery_" + stamp + ".csv", "text/csv;charset=utf-8");
  } else if (format === "md") {
    const sections = grouped.map(g => {
      const heading = "## " + g.noteLink;
      const meta = "> **Tags:** " + (g.tagsText || "Untagged") + " | **Images:** " + g.images.length;
      const imgs = g.images.map(it => {
        const line = "![" + (it.imageName || g.noteName) + "](" + it.src + ")";
        return it.caption ? line + "\\n> " + it.caption : line;
      }).join("\\n\\n");
      return heading + "\\n\\n" + meta + "\\n\\n" + imgs;
    });
    triggerDownload(sections.join("\\n\\n---\\n\\n") + "\\n", "gallery_" + stamp + ".md", "text/markdown;charset=utf-8");
  } else if (format === "html") {
    const safeExportJson = JSON.stringify(subset)
      .replace(/</g, "\\\\u003c")
      .replace(/>/g, "\\\\u003e")
      .replace(/&/g, "\\\\u0026")
      .replace(/\\u2028/g, "\\\\u2028")
      .replace(/\\u2029/g, "\\\\u2029");
    const clonedRoot = document.documentElement.cloneNode(true);
    clonedRoot.querySelectorAll(".open, .show").forEach(el => el.classList.remove("open", "show"));
    const serialized = new XMLSerializer().serializeToString(clonedRoot);
    const htmlCopy = serialized.replace(
      /const rawItems\\s*=\\s*[\\s\\S]*?;\\s*\\r?\\n\\s*const THEMES/,
      "const rawItems = " + safeExportJson + ";\\nconst THEMES"
    );
    triggerDownload("<!DOCTYPE html>\\n" + htmlCopy, "gallery_" + stamp + ".html", "text/html;charset=utf-8");
  }
  const scopeLabel = scope === "visible" ? "in view" : "filtered";
  showToast("Exported " + subset.length + " images (" + scopeLabel + ")");
}

// Lightbox
function openLightbox(idx) {
  if (!state.filtered[idx]) return;
  state.lastFocusEl = document.activeElement;
  state.lbIdx = idx;
  state.zoom = 1; state.panX = 0; state.panY = 0;
  document.getElementById("lightbox").classList.add("open");
  renderLightbox();
  const closeBtn = document.getElementById("lb-close");
  if (closeBtn) closeBtn.focus();
}

function closeLightbox() {
  stopSlideshow();
  document.getElementById("lightbox").classList.remove("open");
  state.lbIdx = -1;
  if (state.lastFocusEl && typeof state.lastFocusEl.focus === "function") {
    state.lastFocusEl.focus();
  }
}

function applyTransform() {
  const img = document.getElementById("lb-img");
  img.style.transform = "translate(" + state.panX + "px, " + state.panY + "px) scale(" + state.zoom + ")";
  document.getElementById("lb-zoom-reset").textContent = Math.round(state.zoom * 100) + "%";
}

function renderLightbox() {
  const item = state.filtered[state.lbIdx];
  if (!item) return;

  document.getElementById("lb-title").textContent = item.noteName + (item.imageName ? " \u2014 " + item.imageName : "");
  document.getElementById("lb-counter").textContent = (state.lbIdx + 1) + " / " + state.filtered.length;

  const img = document.getElementById("lb-img");
  const broken = document.getElementById("lb-broken");
  const safeUrl = sanitizeUrl(item.src);
  const token = ++state.lbRenderToken;
  broken.style.display = "none";
  img.style.display = "block";
  document.getElementById("info-dims").textContent = "\u2014";
  applyTransform();

  const showLbBroken = (reason) => {
    state.brokenUrls.add(item._key);
    state.brokenReasons.set(item._key, reason);
    updateBrokenButton();
    img.style.display = "none";
    img.removeAttribute("src");
    broken.replaceChildren(buildBrokenNode(reason, () => {
      state.brokenUrls.delete(item._key);
      state.brokenReasons.delete(item._key);
      updateBrokenButton();
      renderLightbox();
    }));
    broken.style.display = "flex";
  };

  if (!safeUrl) {
    showLbBroken(urlRejectReason(item.src));
  } else {
    if ("fetchPriority" in img) img.fetchPriority = "high";
    img.onload = () => {
      if (token !== state.lbRenderToken) return;
      if (state.brokenUrls.delete(item._key)) {
        state.brokenReasons.delete(item._key);
        updateBrokenButton();
      }
      document.getElementById("info-dims").textContent = img.naturalWidth + " \xD7 " + img.naturalHeight + " px";
    };
    img.onerror = () => {
      if (token !== state.lbRenderToken) return;
      showLbBroken(navigator.onLine ? "Failed to load image" : "Offline \u2014 unavailable");
    };
    img.src = safeUrl;
    img.alt = item.alt;
    img.classList.remove("fade-in");
    void img.offsetWidth;
    img.classList.add("fade-in");
  }

  document.getElementById("info-source").replaceChildren(buildSourceBadge(item.isAmplenote, true));

  document.getElementById("info-note").textContent = item.noteName;
  document.getElementById("info-caption").textContent = item.caption || "\u2014";
  document.getElementById("info-created").textContent = item.created || "\u2014";
  document.getElementById("info-updated").textContent = item.updated || "\u2014";
  setLbButtonLabel("lb-fav-btn", buildFavoriteIcon(state.favoriteUrls.has(item._key)), state.favoriteUrls.has(item._key) ? "Favorited" : "Favorite");
  setLbButtonLabel("lb-hide-btn", buildLbIcon(state.hiddenUrls.has(item._key) ? "eye" : "eye-off"), state.hiddenUrls.has(item._key) ? "Restore" : "Hide");

  const tagsWrap = document.getElementById("info-tags");
  tagsWrap.replaceChildren();
  (item.tagsList.length ? item.tagsList : ["Untagged"]).forEach(t => {
    const s = document.createElement("span");
    s.className = "info-tag";
    s.textContent = t;
    tagsWrap.appendChild(s);
  });

  document.getElementById("lb-info").classList.toggle("hidden", !state.infoOpen);

  // Render filmstrip around active item
  const strip = document.getElementById("lb-filmstrip");
  strip.replaceChildren();
  const start = Math.max(0, state.lbIdx - 12);
  const end = Math.min(state.filtered.length, state.lbIdx + 13);
  for (let i = start; i < end; i++) {
    const it = state.filtered[i];
    const th = document.createElement("div");
    th.className = "thumb" + (i === state.lbIdx ? " active" : "");
    th.title = it.noteName + (it.imageName ? " \u2014 " + it.imageName : "");

    const markThumbBroken = (reason) => {
      state.brokenUrls.add(it._key);
      state.brokenReasons.set(it._key, reason);
      updateBrokenButton();
      th.classList.add("is-broken");
      th.title = (it.noteName || "Image") + " \u2014 " + reason;
      th.replaceChildren(buildBrokenThumbIcon());
    };

    const tu = sanitizeUrl(it.src);
    if (!tu) {
      markThumbBroken(urlRejectReason(it.src));
    } else if (state.brokenUrls.has(it._key)) {
      markThumbBroken(state.brokenReasons.get(it._key) || "Failed to load");
    } else {
      const ti = document.createElement("img");
      ti.alt = "";
      ti.loading = "lazy";
      ti.decoding = "async";
      ti.addEventListener("error", () => {
        markThumbBroken(navigator.onLine ? "Failed to load" : "Offline");
      }, { once: true });
      ti.src = tu;
      th.appendChild(ti);
    }

    th.addEventListener("click", () => { state.lbIdx = i; state.zoom = 1; state.panX = 0; state.panY = 0; renderLightbox(); });
    strip.appendChild(th);
  }
}

function stepLightbox(delta) {
  if (!state.filtered.length) return;
  state.lbIdx = (state.lbIdx + delta + state.filtered.length) % state.filtered.length;
  state.zoom = 1; state.panX = 0; state.panY = 0;
  renderLightbox();
}

function toggleSlideshow() {
  if (state.slideTimer) {
    stopSlideshow();
  } else {
    state.slideTimer = setInterval(() => stepLightbox(1), 5000);
    document.getElementById("lb-slide").textContent = "\u275A\u275A Pause";
    document.getElementById("lb-slide").classList.add("active");
  }
}
function stopSlideshow() {
  if (state.slideTimer) { clearInterval(state.slideTimer); state.slideTimer = null; }
  const btn = document.getElementById("lb-slide");
  btn.textContent = "\u25B6 Play";
  btn.classList.remove("active");
}

function setSidebarOpen(open) {
  state.sidebarOpen = open;
  document.getElementById("sidebar").classList.toggle("hidden", !open);
  const backdrop = document.getElementById("sidebar-backdrop");
  if (backdrop) backdrop.classList.toggle("visible", open && window.innerWidth <= 760);
  savePrefs();
}

function trapFocus(container, e) {
  const focusables = container.querySelectorAll("button, [href], input, select, textarea, [tabindex]:not([tabindex='-1'])");
  const list = [...focusables].filter(el => !el.disabled && el.offsetParent !== null);
  if (!list.length) return;
  const first = list[0];
  const last = list[list.length - 1];
  if (e.shiftKey && document.activeElement === first) {
    e.preventDefault();
    last.focus();
  } else if (!e.shiftKey && document.activeElement === last) {
    e.preventDefault();
    first.focus();
  }
}

// Wire events
document.getElementById("btn-sidebar").addEventListener("click", () => setSidebarOpen(!state.sidebarOpen));
document.getElementById("sidebar-backdrop").addEventListener("click", () => setSidebarOpen(false));
document.getElementById("btn-captions").addEventListener("click", (e) => {
  state.showCaptions = !state.showCaptions;
  document.getElementById("app").classList.toggle("hide-captions", !state.showCaptions);
  e.currentTarget.classList.toggle("active", state.showCaptions);
  savePrefs();
});
document.getElementById("btn-favorites").addEventListener("click", () => {
  state.showFavoritesOnly = !state.showFavoritesOnly;
  updateFavoritesButton();
  applyFilters(false);
});
document.getElementById("btn-hidden").addEventListener("click", () => {
  state.showHidden = !state.showHidden;
  updateHiddenButton();
  applyFilters(false);
});
document.getElementById("btn-broken").addEventListener("click", () => {
  state.showBroken = !state.showBroken;
  updateBrokenButton();
  savePrefs();
  applyFilters(false);
});
document.getElementById("btn-visible-only").addEventListener("click", (e) => {
  state.visibleOnlyLoad = !state.visibleOnlyLoad;
  e.currentTarget.textContent = state.visibleOnlyLoad ? "Lazy On" : "Load All";
  e.currentTarget.classList.toggle("active", state.visibleOnlyLoad);
  savePrefs();
  renderGrid();
});
document.getElementById("btn-theme").addEventListener("click", () => applyTheme(state.themeIdx + 1));

function setSearchBarOpen(open, focus = true) {
  const bar = document.getElementById("search-bar");
  const btn = document.getElementById("btn-search");
  const input = document.getElementById("search-input");
  bar.classList.toggle("open", open);
  btn.classList.toggle("active", open);
  if (open && focus) {
    setTimeout(() => input.focus(), 10);
  }
}

function clearOrCloseSearch() {
  const input = document.getElementById("search-input");
  if (input.value) {
    input.value = "";
    state.search = "";
    applyFilters(false);
    input.focus();
  } else {
    setSearchBarOpen(false, false);
  }
}

function setHelpOpen(open) {
  document.getElementById("help-modal").classList.toggle("open", open);
}

document.getElementById("btn-search").addEventListener("click", () => {
  const isOpen = document.getElementById("search-bar").classList.contains("open");
  setSearchBarOpen(!isOpen, true);
});
document.getElementById("btn-search-close").addEventListener("click", clearOrCloseSearch);
document.getElementById("btn-help").addEventListener("click", () => {
  const isOpen = document.getElementById("help-modal").classList.contains("open");
  setHelpOpen(!isOpen);
});
document.getElementById("btn-help-close").addEventListener("click", () => setHelpOpen(false));
document.getElementById("help-modal").addEventListener("click", (e) => {
  if (e.target.id === "help-modal") setHelpOpen(false);
});

let searchDebounce = null;
document.getElementById("search-input").addEventListener("input", (e) => {
  clearTimeout(searchDebounce);
  searchDebounce = setTimeout(() => { state.search = e.target.value; applyFilters(false); }, 120);
});
document.getElementById("search-input").addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    e.preventDefault();
    e.stopPropagation();
    clearOrCloseSearch();
  }
});
document.getElementById("tag-search").addEventListener("input", (e) => {
  state.tagSearch = e.target.value;
  renderTagTree();
});
document.getElementById("btn-clear-tags").addEventListener("click", () => {
  state.selectedTags.clear();
  state.tagSearch = "";
  document.getElementById("tag-search").value = "";
  applyFilters();
});
document.getElementById("btn-reset-filters").addEventListener("click", () => {
  state.selectedTags.clear();
  state.search = "";
  state.source = "all";
  document.getElementById("search-input").value = "";
  document.querySelectorAll("[data-source]").forEach(b => b.classList.toggle("active", b.dataset.source === "all"));
  applyFilters();
});
function setTagMode(mode) {
  state.tagMode = mode;
  savePrefs();
  document.getElementById("btn-tag-free").classList.toggle("active", mode === "FREE");
  document.getElementById("btn-tag-or").classList.toggle("active", mode === "OR");
  document.getElementById("btn-tag-and").classList.toggle("active", mode === "AND");
  if (mode === "FREE" && state.selectedTags.size > 1) {
    const last = [...state.selectedTags].pop();
    state.selectedTags.clear();
    state.selectedTags.add(last);
    applyFilters(true);
    return;
  }
  applyFilters(false);
}
document.getElementById("btn-tag-free").addEventListener("click", () => setTagMode("FREE"));
document.getElementById("btn-tag-or").addEventListener("click", () => setTagMode("OR"));
document.getElementById("btn-tag-and").addEventListener("click", () => setTagMode("AND"));
document.querySelectorAll("[data-source]").forEach(btn => {
  btn.addEventListener("click", () => {
    state.source = btn.dataset.source;
    document.querySelectorAll("[data-source]").forEach(b => b.classList.toggle("active", b === btn));
    applyFilters(false);
  });
});

// Export dropdown
const expDrop = document.getElementById("export-dropdown");
function updateExportScopeCounts() {
  const filteredBtn = document.getElementById("exp-scope-filtered");
  const visibleBtn = document.getElementById("exp-scope-visible");
  const inViewCount = state.visibleSet.size;
  filteredBtn.textContent = "All Filtered (" + state.filtered.length + ")";
  visibleBtn.textContent = "In View (" + inViewCount + ")";
  filteredBtn.classList.toggle("active", state.exportScope === "filtered");
  visibleBtn.classList.toggle("active", state.exportScope === "visible");
}
document.getElementById("btn-export").addEventListener("click", (e) => {
  e.stopPropagation();
  const willOpen = !expDrop.classList.contains("open");
  if (willOpen) updateExportScopeCounts();
  expDrop.classList.toggle("open", willOpen);
});
expDrop.querySelectorAll("[data-export-scope]").forEach(btn => {
  btn.addEventListener("click", (e) => {
    e.stopPropagation();
    state.exportScope = btn.dataset.exportScope;
    updateExportScopeCounts();
  });
});
document.addEventListener("click", () => expDrop.classList.remove("open"));
expDrop.querySelectorAll("[data-export]").forEach(item => {
  item.addEventListener("click", () => { expDrop.classList.remove("open"); handleExport(item.dataset.export); });
});

let statusModalBusy = false;

function buildStatusIcon(kind) {
  if (kind === "busy") {
    const sp = document.createElement("span");
    sp.className = "status-spinner";
    return sp;
  }
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("width", "15");
  svg.setAttribute("height", "15");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "2.3");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  if (kind === "done") {
    const poly = document.createElementNS(ns, "polyline");
    poly.setAttribute("points", "20 6 9 17 4 12");
    svg.appendChild(poly);
  } else {
    const c = document.createElementNS(ns, "circle");
    c.setAttribute("cx", "12"); c.setAttribute("cy", "12"); c.setAttribute("r", "9");
    const l1 = document.createElementNS(ns, "line");
    l1.setAttribute("x1", "12"); l1.setAttribute("y1", "8"); l1.setAttribute("x2", "12"); l1.setAttribute("y2", "12");
    const l2 = document.createElementNS(ns, "line");
    l2.setAttribute("x1", "12"); l2.setAttribute("y1", "16"); l2.setAttribute("x2", "12.01"); l2.setAttribute("y2", "16");
    svg.appendChild(c); svg.appendChild(l1); svg.appendChild(l2);
  }
  return svg;
}

function showStatusModal({ state: kind = "busy", title = "", message = "", meta = "" }) {
  const modal = document.getElementById("status-modal");
  const iconWrap = document.getElementById("status-icon-wrap");
  const titleEl = document.getElementById("status-title-text");
  const msgEl = document.getElementById("status-message-text");
  const metaEl = document.getElementById("status-meta");
  const closeBtn = document.getElementById("btn-status-close");
  const xBtn = document.getElementById("btn-status-x");
  if (!modal) return;

  statusModalBusy = kind === "busy";
  iconWrap.className = "status-icon-wrap is-" + kind;
  iconWrap.replaceChildren(buildStatusIcon(kind));
  titleEl.textContent = title;
  msgEl.textContent = message;
  if (meta) {
    metaEl.textContent = meta;
    metaEl.style.display = "block";
  } else {
    metaEl.textContent = "";
    metaEl.style.display = "none";
  }

  closeBtn.disabled = statusModalBusy;
  closeBtn.setAttribute("aria-disabled", String(statusModalBusy));
  closeBtn.textContent = statusModalBusy ? "Please wait\u2026" : "Close";
  xBtn.disabled = statusModalBusy;
  xBtn.setAttribute("aria-disabled", String(statusModalBusy));

  modal.classList.add("open");
  if (!statusModalBusy) {
    closeBtn.focus();
  }
}

function closeStatusModal() {
  if (statusModalBusy) return;
  const modal = document.getElementById("status-modal");
  if (modal) modal.classList.remove("open");
}

document.getElementById("btn-status-close").addEventListener("click", closeStatusModal);
document.getElementById("btn-status-x").addEventListener("click", closeStatusModal);
document.getElementById("status-modal").addEventListener("click", (e) => {
  if (e.target.id === "status-modal") closeStatusModal();
});

// Embed RPC actions
document.getElementById("btn-refresh").addEventListener("click", async () => {
  if (typeof window.callAmplenotePlugin !== "function") return;
  const refreshBtn = document.getElementById("btn-refresh");
  refreshBtn.disabled = true;
  showStatusModal({
    state: "busy",
    title: "Refreshing Gallery Cache\u2026",
    message: "Scanning your Amplenote notes and rebuilding the image cache. This process may take some time depending on your system speed and the number of notes in your Amplenote.",
  });
  try {
    const res = await window.callAmplenotePlugin("refresh");
    if (res && Array.isArray(res.items)) {
      state.items = res.items.map(normalizeItem);
      rebuildTagTreeCache();
      if (res.refreshedAt) {
        CONFIG.refreshedAt = res.refreshedAt;
        const pill = document.getElementById("refresh-pill");
        pill.style.display = "inline-block";
        pill.textContent = formatRefreshLabel(res.refreshedAt);
      }
      state.cardPool.clear();
      applyFilters();
      const noteText = res.noteCount > 0 ? " across " + res.noteCount + " note(s)" : "";
      const failText = res.failedCount > 0 ? " \u2022 " + res.failedCount + " note(s) could not be read" : "";
      const degradedText = res.cacheDegraded ? " \u2022 cache trimmed to fit browser storage" : "";
      const metaText = state.items.length + " image(s)" + noteText + failText + degradedText + (res.refreshedAt ? " \u2022 " + formatRefreshLabel(res.refreshedAt) : "");
      showStatusModal({
        state: "done",
        title: "Refresh Complete",
        message: "Your gallery cache has been updated. Future opens will load faster from cache.",
        meta: metaText,
      });
    } else {
      showStatusModal({
        state: "error",
        title: "Refresh Failed",
        message: "No gallery data was returned from Amplenote. Please try again.",
      });
    }
  } catch (err) {
    showStatusModal({
      state: "error",
      title: "Refresh Failed",
      message: "Could not refresh the gallery cache: " + (err && err.message ? err.message : "check connection") + ".",
    });
  } finally {
    refreshBtn.disabled = false;
  }
});
document.getElementById("btn-clear-cache").addEventListener("click", async () => {
  if (typeof window.callAmplenotePlugin !== "function") return;
  try {
    await window.callAmplenotePlugin("clearCache");
  } catch {}
  showStatusModal({
    state: "done",
    title: "Cache Cleared",
    message: "Stored gallery metadata was cleared. The next open will rescan your notes. Your display preferences were kept. This view still shows the images loaded in this session.",
  });
});
// Lightbox controls
document.getElementById("lb-close").addEventListener("click", closeLightbox);
document.getElementById("lb-prev").addEventListener("click", () => stepLightbox(-1));
document.getElementById("lb-next").addEventListener("click", () => stepLightbox(1));
document.getElementById("lb-zoom-in").addEventListener("click", () => { state.zoom = Math.min(5, state.zoom + 0.25); applyTransform(); });
document.getElementById("lb-zoom-out").addEventListener("click", () => { state.zoom = Math.max(0.5, state.zoom - 0.25); applyTransform(); });
document.getElementById("lb-zoom-reset").addEventListener("click", () => { state.zoom = 1; state.panX = 0; state.panY = 0; applyTransform(); });
document.getElementById("lb-slide").addEventListener("click", toggleSlideshow);
document.getElementById("lb-info-btn").addEventListener("click", () => {
  state.infoOpen = !state.infoOpen;
  document.getElementById("lb-info").classList.toggle("hidden", !state.infoOpen);
});
setLbButtonLabel("lb-copy-url", buildLbIcon("link"), "Copy URL");
setLbButtonLabel("lb-open-note", buildLbIcon("external"), "Open Note");
document.getElementById("lb-copy-url").addEventListener("click", async () => {
  const it = state.filtered[state.lbIdx];
  if (!it) return;
  try { await navigator.clipboard.writeText(it.src); showToast("URL copied"); } catch { showToast("Copy blocked by browser"); }
});
document.getElementById("lb-open-note").addEventListener("click", async () => {
  const it = state.filtered[state.lbIdx];
  if (!it) return;
  if (typeof window.callAmplenotePlugin === "function" && it.noteUuid) {
    try { await window.callAmplenotePlugin("openNote", it.noteUuid); return; } catch {}
  }
  const u = sanitizeUrl(it.noteUrl);
  if (u) window.open(u, "_blank", "noopener,noreferrer");
});
document.getElementById("lb-fav-btn").addEventListener("click", () => {
  const it = state.filtered[state.lbIdx];
  if (!it) return;
  const cardEl = state.cardPool.get(it._uid) || gridCards[state.lbIdx] || null;
  const favBtnEl = cardEl ? cardEl.querySelector(".card-actions .icon-btn") : null;
  toggleFavoriteImage(it._key, cardEl, favBtnEl);
});
document.getElementById("lb-hide-btn").addEventListener("click", () => {
  const it = state.filtered[state.lbIdx];
  if (!it) return;
  toggleHideImage(it._key);
  closeLightbox();
});

// Pan & wheel zoom in lightbox
let dragging = false, dragX = 0, dragY = 0;
const lbImg = document.getElementById("lb-img");
lbImg.addEventListener("dblclick", () => {
  state.zoom = state.zoom > 1 ? 1 : 2;
  state.panX = 0; state.panY = 0;
  applyTransform();
});
lbImg.addEventListener("mousedown", (e) => {
  if (state.zoom <= 1) return;
  dragging = true; dragX = e.clientX - state.panX; dragY = e.clientY - state.panY;
  lbImg.classList.add("dragging");
});
window.addEventListener("mousemove", (e) => {
  if (!dragging) return;
  state.panX = e.clientX - dragX; state.panY = e.clientY - dragY;
  applyTransform();
});
window.addEventListener("mouseup", () => { dragging = false; lbImg.classList.remove("dragging"); });
document.getElementById("lb-stage").addEventListener("wheel", (e) => {
  e.preventDefault();
  const delta = e.deltaY < 0 ? 0.15 : -0.15;
  state.zoom = Math.max(0.5, Math.min(5, state.zoom + delta));
  applyTransform();
}, { passive: false });

// Keyboard shortcuts
document.addEventListener("keydown", (e) => {
  const tag = (e.target && e.target.tagName) || "";
  const inInput = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || (e.target && e.target.isContentEditable);
  const helpOpen = document.getElementById("help-modal").classList.contains("open");
  const lbOpen = document.getElementById("lightbox").classList.contains("open");
  const searchOpen = document.getElementById("search-bar").classList.contains("open");
  const statusOpen = document.getElementById("status-modal").classList.contains("open");
  if (e.key === "Tab") {
    if (statusOpen) { trapFocus(document.getElementById("status-modal"), e); return; }
    if (helpOpen) { trapFocus(document.getElementById("help-modal"), e); return; }
    if (lbOpen) { trapFocus(document.getElementById("lightbox"), e); return; }
  }

  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "f" && !lbOpen) {
    e.preventDefault();
    setSearchBarOpen(true, true);
    return;
  }
  if (e.key === "Escape") {
    const statusOpen = document.getElementById("status-modal").classList.contains("open");
    if (statusOpen) { closeStatusModal(); return; }
    if (helpOpen) { setHelpOpen(false); return; }
    if (lbOpen) { closeLightbox(); return; }
    if (searchOpen) { clearOrCloseSearch(); return; }
  }
  if (inInput) return;

  if (e.key === "/" && !lbOpen) { e.preventDefault(); setSearchBarOpen(true, true); return; }
  if (e.key === "?" || (e.key === "h" && !lbOpen)) { setHelpOpen(!helpOpen); return; }
  if (e.key === "t" || e.key === "T") { applyTheme(state.themeIdx + 1); return; }
  if (!lbOpen) return;
  if (e.key === "ArrowLeft") stepLightbox(-1);
  else if (e.key === "ArrowRight") stepLightbox(1);
  else if (e.key === " ") { e.preventDefault(); toggleSlideshow(); }
  else if (e.key === "i" || e.key === "I") {
    state.infoOpen = !state.infoOpen;
    document.getElementById("lb-info").classList.toggle("hidden", !state.infoOpen);
  }
  else if (e.key === "+" || e.key === "=") { state.zoom = Math.min(5, state.zoom + 0.25); applyTransform(); }
  else if (e.key === "-" || e.key === "_") { state.zoom = Math.max(0.5, state.zoom - 0.25); applyTransform(); }
  else if (e.key === "0") { state.zoom = 1; state.panX = 0; state.panY = 0; applyTransform(); }
});

window.addEventListener("online", () => {
  updateOfflineBanner();
  if (state.brokenUrls.size > 0) {
    state.brokenUrls.clear();
    state.brokenReasons.clear();
    updateBrokenButton();
    applyFilters(false);
    showToast("Back online \u2014 broken images will retry");
  }
});
window.addEventListener("offline", updateOfflineBanner);

let resizeMasonryTimer = null;
function relayoutIfNeeded() {
  layoutMasonryColumns(false);
}
window.addEventListener("resize", () => {
  clearTimeout(resizeMasonryTimer);
  resizeMasonryTimer = setTimeout(relayoutIfNeeded, 120);
}, { passive: true });
if (typeof ResizeObserver === "function") {
  const roPane = document.getElementById("gallery-pane");
  if (roPane) {
    new ResizeObserver(() => {
      clearTimeout(resizeMasonryTimer);
      resizeMasonryTimer = setTimeout(relayoutIfNeeded, 120);
    }).observe(roPane);
  }
}

document.addEventListener("visibilitychange", () => {
  if (document.hidden && state.slideTimer) stopSlideshow();
});

const galleryPaneEl = document.getElementById("gallery-pane");
const scrollTopBtn = document.getElementById("btn-scroll-top");
if (galleryPaneEl && scrollTopBtn) {
  galleryPaneEl.addEventListener("scroll", () => {
    scrollTopBtn.classList.toggle("visible", galleryPaneEl.scrollTop > 320);
  }, { passive: true });
  scrollTopBtn.addEventListener("click", () => {
    galleryPaneEl.scrollTo({ top: 0, behavior: "smooth" });
  });
}

// Init
initPreferences();
rebuildTagTreeCache();
updateEmbedControls();
updateOfflineBanner();
applyFilters();
if (CONFIG.loadMode === "error") {
  showStatusModal({
    state: "error",
    title: "Gallery Scan Failed",
    message: "Could not scan your notes" + (CONFIG.scanError ? ": " + CONFIG.scanError : "") + ". Check your connection and try Refresh.",
    meta: CONFIG.failedCount ? CONFIG.failedCount + " note(s) could not be read" : "",
  });
} else if (CONFIG.loadMode === "scan") {
  const scanCountText = state.items.length + " image(s)" + (CONFIG.noteCount > 0 ? " across " + CONFIG.noteCount + " note(s)" : "");
  const failNote = CONFIG.failedCount > 0 ? " \u2022 " + CONFIG.failedCount + " note(s) could not be read" : "";
  const scanMeta = (CONFIG.refreshedAt ? scanCountText + " \u2022 " + formatRefreshLabel(CONFIG.refreshedAt) : scanCountText) + failNote;
  showStatusModal({
    state: "done",
    title: "Gallery Cache Loaded",
    message: (CONFIG.scoped ? "Scoped scan completed. " : "Initial scan completed. ") + "Loading or refreshing the cache may take some time depending on your system speed and the number of notes in your Amplenote.",
    meta: scanMeta,
  });
} else if (CONFIG.loadMode === "cache") {
  const cacheCountText = state.items.length + " cached image(s)";
  const cacheMeta = CONFIG.refreshedAt ? cacheCountText + " \u2022 " + formatRefreshLabel(CONFIG.refreshedAt) : cacheCountText;
  showStatusModal({
    state: "done",
    title: "Gallery Loaded from Cache",
    message: "Loaded from your saved cache" + (CONFIG.cacheDegraded ? " (trimmed to fit browser storage; a full rescan may be needed next open)" : "") + ". Refreshing or rebuilding the cache may take some time depending on your system speed and the number of notes in your Amplenote.",
    meta: cacheMeta,
  });
}
${scriptClose}
</body>
</html>`;
}

// anp-08-gallery/lib/features/downloadGallery.js
function groupItemsByNote(items) {
  const map = /* @__PURE__ */ new Map();
  for (const it of items) {
    const key = it.noteUuid || it.noteUrl || it.noteName || "Untitled Note";
    if (!map.has(key)) {
      const tagsArr = Array.isArray(it.tagsList) && it.tagsList.length ? it.tagsList : it.tags ? String(it.tags).split(",").map((t) => t.trim()).filter(Boolean) : [];
      const noteName = it.noteName || "Untitled Note";
      const noteUrl = it.noteUrl || "";
      map.set(key, {
        noteName,
        noteUuid: it.noteUuid || "",
        noteUrl,
        noteLink: noteUrl ? `[${noteName}](${noteUrl})` : noteName,
        tags: tagsArr,
        tagsText: tagsArr.length ? tagsArr.join(", ") : "",
        created: it.created || "",
        updated: it.updated || "",
        images: []
      });
    }
    map.get(key).images.push(it);
  }
  return Array.from(map.values());
}
async function downloadGallery(app) {
  const result = await promptUser(
    app,
    "Select Details on which you want to Download Images (Note: Leave both Tag fields empty to include all notes. This will not create any new Images in Amplenote Domain \u2014 just uses the URL)",
    {
      inputs: [
        {
          label: "Select Tags [OR] (Each tag is searched separately)",
          type: "tags",
          limit: 10,
          placeholder: "Enter tag/'s' (Max 10)"
        },
        {
          label: "Select Tags [AND] (Combined tag is searched)",
          type: "tags",
          limit: 10,
          placeholder: "Enter tag/'s' (Max 10)"
        },
        {
          label: "Include Non-Amplenote Images (Default: Only Amplenote Images)",
          type: "checkbox"
        },
        {
          label: "Select the format that you want to download in!",
          type: "radio",
          options: [
            { label: "HTML Gallery Download (Recommended \u2014 Offline & Fast)", value: "html" },
            { label: "Markdown Image Links", value: "markdown" },
            { label: "Image Properties JSON", value: "json" },
            { label: "Image Properties CSV / RAW File", value: "raw" }
          ]
        }
      ]
    }
  );
  if (!result) {
    return;
  }
  const [tagNamesOr, tagNamesAnd, allImages, dwFormat] = result;
  if (!dwFormat) {
    await showAlert(app, "Note: 'Format' must be provided.");
    return;
  }
  const { items, noteCount, failedCount } = await scanNotesImages(app, { tagNamesOr, tagNamesAnd, allImages });
  const grouped = groupItemsByNote(items);
  const timestamp = getCurrentDateTime();
  const { YYYYMMDD, HHMMSS } = timestamp;
  if (dwFormat === "json") {
    const jsonEntries = grouped.map((g) => ({
      noteName: g.noteName,
      noteUuid: g.noteUuid,
      noteUrl: g.noteUrl,
      noteLink: g.noteLink,
      tags: g.tags,
      tagsText: g.tagsText || "Untagged",
      created: g.created,
      updated: g.updated,
      imageCount: g.images.length,
      images: g.images.map((it) => ({
        source: it.isAmplenote ? "Amplenote" : "External",
        imageUrl: it.src,
        imageName: it.imageName || "",
        caption: it.caption || ""
      }))
    }));
    downloadTextFile(
      JSON.stringify(jsonEntries, null, 2),
      "Gallery_JSON.json",
      timestamp,
      "application/json;charset=utf-8"
    );
  } else if (dwFormat === "raw") {
    const header = "noteName,noteTags,imageIndex,source,noteLink,noteUrl,noteUuid,created,updated,imageUrl,imageName,caption\n";
    const rows = [];
    for (const g of grouped) {
      g.images.forEach((it, idx) => {
        rows.push(
          [
            g.noteName,
            g.tagsText || "Untagged",
            idx + 1,
            it.isAmplenote ? "Amplenote" : "External",
            g.noteLink,
            g.noteUrl,
            g.noteUuid,
            g.created,
            g.updated,
            it.src,
            it.imageName || "",
            it.caption || ""
          ].map((v) => `"${sanitizeCSVCell(v)}"`).join(",") + "\n"
        );
      });
    }
    downloadTextFile(header + rows.join(""), "Gallery_Raw_Template.csv", timestamp, "text/csv;charset=utf-8");
  } else if (dwFormat === "markdown") {
    const sections = grouped.map((g) => {
      const heading = `## ${g.noteLink}`;
      const meta = `> **Tags:** ${g.tagsText || "Untagged"} | **Images:** ${g.images.length}`;
      const imgs = g.images.map((it) => {
        const line = `![${it.imageName || g.noteName}](${it.src})`;
        return it.caption ? `${line}
> ${it.caption}` : line;
      }).join("\n\n");
      return `${heading}

${meta}

${imgs}`;
    });
    const md = sections.length ? `${sections.join("\n\n---\n\n")}
` : "";
    downloadTextFile(md, "Gallery_Markdown_Data.md", timestamp, "text/markdown;charset=utf-8");
  } else if (dwFormat === "html") {
    const htmlTemplate = buildGalleryHtml(items, {
      view: "standalone",
      refreshedAt: (/* @__PURE__ */ new Date()).toISOString(),
      isEmbed: false,
      title: `Gallery Export ${YYYYMMDD}_${HHMMSS}`
    });
    downloadTextFile(htmlTemplate, "Gallery_HTML.html", timestamp, "text/html;charset=utf-8");
  }
  const escAudit = (t) => String(t || "").replace(/([\\[\]()])/g, "\\$1").replace(/\n/g, " ");
  const auditReport = `
- **Gallery Option:** Download!, **Inputs:** [Tags(OR): ${escAudit(tagNamesOr)}; Tags(AND): ${escAudit(tagNamesAnd)}; All-Images: ${allImages}; Format: ${dwFormat};], **Summary:** ${items.length} images (${noteCount || 0} notes${failedCount ? `, ${failedCount} unreadable` : ""}), **Filename:** Starts with At => **At:** ${YYYYMMDD}_${HHMMSS}.

`;
  const auditnoteUUID = await appendAuditReport(app, auditReport);
  await navigateToNote(app, auditnoteUUID);
}

// anp-08-gallery/lib/features/viewerGallery.js
function escapeAuditText2(text) {
  return String(text || "").replace(/([\\[\]()])/g, "\\$1").replace(/\n/g, " ");
}
async function openGalleryFullScreen(app, options = {}) {
  setPluginStatus(
    app,
    "Loading gallery\u2026 This may take time based on your system speed and number of notes."
  );
  try {
    try {
      await openFullScreenViewer(app, options);
    } catch (err) {
      console.error("[Gallery] Failed to open Full Screen Viewer:", err);
      await showAlert(app, `Failed to open Gallery Full Screen Viewer: ${err?.message || err}`);
      return;
    }
    try {
      const { YYYYMMDD, HHMMSS } = getCurrentDateTime();
      const scope = options.noteUuid ? `Single Note (${escapeAuditText2(options.noteUuid)})` : "All Notes (Cached)";
      await appendAuditReport(
        app,
        `
- **Gallery Option:** Full Screen Viewer, **Scope:** ${scope}, **At:** ${YYYYMMDD}_${HHMMSS}.
`
      );
    } catch (err) {
      console.error("[Gallery] Viewer opened but audit logging failed:", err);
    }
  } finally {
    setPluginStatus(app, "");
  }
}
function openNoteGalleryFullScreen(app, noteUUID) {
  return openGalleryFullScreen(app, { noteUuid: noteUUID });
}

// anp-08-gallery/lib/features/renderGalleryEmbed.js
async function renderGalleryEmbed(app, args = {}) {
  const normalizeTagArg = (value) => Array.isArray(value) ? value.filter((item) => typeof item === "string").join(",") : typeof value === "string" ? value : "";
  const noteUuid = typeof args?.noteUuid === "string" ? args.noteUuid : "";
  const tagNamesOr = normalizeTagArg(args?.tagNamesOr);
  const tagNamesAnd = normalizeTagArg(args?.tagNamesAnd);
  const allImages = args?.allImages !== false;
  const isScoped = Boolean(noteUuid || tagNamesOr || tagNamesAnd);
  let items = [];
  let refreshedAt = "";
  let noteCount = 0;
  let failedCount = 0;
  let title = "Amplenote Gallery";
  let loadMode = "scan";
  let scanError = "";
  let cacheDegraded = false;
  if (!isScoped && !args?.refresh) {
    const cached = loadGalleryCache();
    if (cached && Array.isArray(cached.items)) {
      items = cached.items;
      refreshedAt = cached.refreshedAt || "";
      return buildGalleryHtml(items, {
        view: "fullscreen",
        refreshedAt,
        isEmbed: true,
        title,
        loadMode: "cache",
        failedCount: cached.failedCount || 0,
        cacheDegraded: Boolean(cached.degraded)
      });
    }
  }
  setPluginStatus(
    app,
    "Scanning notes for gallery images\u2026 This may take time based on your system speed and number of notes."
  );
  try {
    const scanResult = await scanNotesImages(app, { noteUuid, tagNamesOr, tagNamesAnd, allImages });
    items = scanResult.items;
    noteCount = scanResult.noteCount || 0;
    failedCount = scanResult.failedCount || 0;
    refreshedAt = (/* @__PURE__ */ new Date()).toISOString();
    if (!isScoped) {
      const saved = saveGalleryCache(items, refreshedAt);
      cacheDegraded = Boolean(saved.degraded);
    } else if (noteUuid) {
      title = "Note Gallery";
    }
  } catch (err) {
    console.error("[Gallery] renderEmbed scan failed:", err);
    scanError = err?.message || String(err);
    const fallback = loadGalleryCache();
    if (fallback && Array.isArray(fallback.items) && fallback.items.length) {
      items = fallback.items;
      refreshedAt = fallback.refreshedAt || "";
      loadMode = "cache";
      scanError = "";
      cacheDegraded = Boolean(fallback.degraded);
    } else {
      loadMode = "error";
    }
  } finally {
    setPluginStatus(app, "");
  }
  return buildGalleryHtml(items, {
    view: "fullscreen",
    refreshedAt,
    isEmbed: true,
    title,
    loadMode,
    noteCount,
    failedCount,
    scanError,
    scoped: isScoped,
    cacheDegraded
  });
}
async function handleEmbedCall(app, action, payload) {
  if (action === "refresh") {
    setPluginStatus(
      app,
      "Refreshing gallery cache\u2026 This may take time based on your system speed and number of notes."
    );
    try {
      const { items, noteCount, failedCount } = await scanNotesImages(app, { allImages: true });
      const refreshedAt = (/* @__PURE__ */ new Date()).toISOString();
      const saved = saveGalleryCache(items, refreshedAt);
      return { items, refreshedAt, noteCount, failedCount: failedCount || 0, cacheDegraded: Boolean(saved.degraded) };
    } finally {
      setPluginStatus(app, "");
    }
  }
  if (action === "clearCache") {
    clearGalleryCache();
    return { ok: true };
  }
  if (action === "openNote" && typeof payload === "string" && payload) {
    await navigateToNote(app, payload);
    return { ok: true };
  }
  return { ok: false, reason: `Unknown action: ${String(action)}` };
}

// anp-08-gallery/gallery.js
var gallery_default = {
  appOption: {
    "Viewer! (Full Screen)": openGalleryFullScreen,
    "List!": listGallery,
    "Download!": downloadGallery
  },
  noteOption: {
    "Open Images in Gallery": {
      check: async () => true,
      run: openNoteGalleryFullScreen
    }
  },
  renderEmbed: renderGalleryEmbed,
  onEmbedCall: handleEmbedCall
};


return gallery_default;
})()