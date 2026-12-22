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
  HIDDEN_IMAGES: "ANP_Gallery_Hidden_v1"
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
var getImagePattern = (allImages) => allImages ? /!\[.*?\]\((.*?)\)(?:\s*\[\^.*?\])?(?:\n>\s*(.*))?/g : /!\[.*?\]\((https:\/\/images\.amplenote\.com\/.*?)\)(?:\s*\[\^.*?\])?(?:\n>\s*(.*))?/g;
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
function formatDateTime(dateTimeStr) {
  const date = new Date(dateTimeStr);
  return date.toLocaleString();
}
function getCurrentDateTime() {
  const now = /* @__PURE__ */ new Date();
  const YYMMDD = now.toLocaleDateString("en-GB").split("/").reverse().join("");
  const HHMMSS = now.toLocaleTimeString("en-GB", { hour12: false }).replace(/:/g, "");
  return { YYMMDD, HHMMSS };
}

// anp-08-gallery/lib/utils/dataUtils.js
function removeDuplicates(array) {
  const seen = /* @__PURE__ */ new Set();
  return array.filter((item) => {
    const serialized = JSON.stringify(item);
    if (seen.has(serialized)) {
      return false;
    }
    seen.add(serialized);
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
function downloadTextFile(resultText, filename, { YYMMDD, HHMMSS }, mimeType = "text/plain;charset=utf-8") {
  const blob = new Blob([resultText], { type: mimeType });
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.style.display = "none";
  link.href = objectUrl;
  link.download = `${YYMMDD}_${HHMMSS}_${filename}`;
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
    console.warn("[Gallery Cache] Failed to write localStorage:", err);
  }
  return payload;
}

// anp-08-gallery/lib/utils/markdownUtils.js
function cleanMarkdown(text) {
  return text.replace(/[*_~`![\]()+\-.#@={}^]/g, "").trim();
}
function extractImagesFromContent(noteContent, allImages, defaultCaption = "") {
  const markdownImagePattern = getImagePattern(allImages);
  let matches;
  const images = [];
  while ((matches = markdownImagePattern.exec(noteContent)) !== null) {
    const url = matches[1];
    const caption = matches[2] ? matches[2].trim() : defaultCaption;
    images.push({ url, caption });
  }
  return images;
}
function extractHeaderImages(noteContent, allImages) {
  const markdownImagePattern = getImagePattern(allImages);
  const headerPattern = getHeaderPattern();
  let matches;
  const headers = [];
  const headerImages = { defaultHeader: [] };
  let lastProcessedImageIndex = -1;
  let match;
  const headerCounts = {};
  headers.push({ text: "defaultHeader", position: 0 });
  while ((match = headerPattern.exec(noteContent)) !== null) {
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
  while ((matches = markdownImagePattern.exec(noteContent)) !== null) {
    const url = matches[1];
    const caption = matches[2] ? matches[2].trim() : "";
    const imagePosition = matches.index;
    if (imagePosition < firstHeaderPosition) {
      if (lastProcessedImageIndex < imagePosition) {
        headerImages["defaultHeader"].push({ url, caption });
        lastProcessedImageIndex = imagePosition;
      }
    }
    if (imagePosition > firstHeaderPosition) {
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
  if (typeof app?.context?.statusMessage === "function") {
    app.context.statusMessage(message);
  } else if (typeof app?.status === "function") {
    app.status(message);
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
    return null;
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
async function filterNotesByTags(app, tagNamesOr, tagNamesAnd) {
  const tagsArray = tagNamesOr ? tagNamesOr.split(",").map((tag) => tag.trim()).filter(Boolean) : [];
  const filteredNotes = [];
  try {
    if (tagsArray.length > 0 || tagNamesAnd) {
      for (const tag of tagsArray) {
        const notesByTag = await app.filterNotes({ tag });
        filteredNotes.push(...notesByTag);
      }
      if (tagNamesAnd) {
        const notesByGroup = await app.filterNotes({ tag: tagNamesAnd });
        filteredNotes.push(...notesByGroup);
      }
    } else {
      const notesByGroup = await app.filterNotes({ group: "^vault" });
      filteredNotes.push(...notesByGroup);
    }
  } catch (err) {
    console.error("[Gallery API] filterNotesByTags failed:", err);
    throw err;
  }
  return [...new Set(filteredNotes)];
}
async function getOrCreateNoteBySetting(app, settingKey, noteName, tags) {
  const existingUUID = await getSetting(app, settingKey);
  if (existingUUID) {
    return existingUUID;
  }
  const newUUID = await createNote(app, noteName, tags);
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
      await app.navigate(`https://www.amplenote.com/notes/${pluginUUID}`);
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
        const tagsJoined = tagsList.join(",");
        const noteUrl = `https://www.amplenote.com/notes/${note.uuid}`;
        const createdStr = note.created ? formatDateTime(note.created) : "";
        const updatedStr = note.updated ? formatDateTime(note.updated) : "";
        for (const image of images) {
          const idMatch = image.url.match(IMAGE_ID_REGEX);
          const imageName = idMatch ? idMatch[1] : "";
          const isAmple = isAmplenoteImage(image.url);
          items.push({
            href: image.url,
            src: image.url,
            caption: image.caption,
            alt: note.name || "Untitled Note",
            noteName: note.name || "Untitled Note",
            noteUuid: note.uuid,
            noteUrl,
            tags: tagsJoined,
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
function formatSectionEntry({ headingPrefix, link, sourceLabel, tags, createdStr, updatedStr, imageLinks, mdTable }) {
  if (mdTable) {
    return `| ${link} | ${sourceLabel} | ${tags} | ${createdStr} | ${updatedStr} | ${imageLinks} |
`;
  }
  return `
### ${headingPrefix}: ${link}
> Source: ${sourceLabel} | Tags: ${tags}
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
    showAlert(app, "Note: At least one of Optional Items (Tag OR, Tag AND) must be selected");
    return;
  }
  const notes = await filterNotesByTags(app, tagNamesOr, tagNamesAnd);
  const sections = [];
  let totalImages = 0;
  let amplenoteCount = 0;
  let externalCount = 0;
  let matchedNotes = 0;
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
          const imagesUnderHeader = headerImages[header.text] || headerImages["defaultHeader"];
          if (imagesUnderHeader.length === 0) continue;
          noteHasImages = true;
          recordStats(note, imagesUnderHeader);
          const headerText = header.text === "defaultHeader" ? note.name : header.text;
          const link = header.text === "defaultHeader" ? `[${note.name}](https://www.amplenote.com/notes/${note.uuid})` : `[${note.name}#${headerText}](https://www.amplenote.com/notes/${note.uuid}#${encodeURIComponent(headerText)})`;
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
        sections.push(formatSectionEntry({
          headingPrefix: "Note",
          link: `[${note.name}](https://www.amplenote.com/notes/${note.uuid})`,
          sourceLabel: summarizeSources(images),
          tags: note.tags,
          createdStr,
          updatedStr,
          imageLinks: formatImageLinks(images, mdTable),
          mdTable
        }));
      }
    } catch (err) {
      console.error(`Error processing note: ${note.name}`, err);
    }
  }
  const summaryBlock = `> **Summary:** ${totalImages} image(s) across ${matchedNotes} note(s) \u2014 **AN:** ${amplenoteCount} | **EXT:** ${externalCount} | **Unique Tags:** ${tagSet.size}
${HORIZONTAL_LINE}`;
  const bodyPrefix = mdTable ? `${GALLERY_INTRO}${summaryBlock}${TABLE_HEADER}` : `${GALLERY_INTRO}${summaryBlock}`;
  if (mdTable) {
    sections.push(`
${HORIZONTAL_LINE}`);
  }
  const finalResults = bodyPrefix + sections.join("");
  const { YYMMDD, HHMMSS } = getCurrentDateTime();
  const newNoteName = `Image Gallery List ${YYMMDD}_${HHMMSS}`;
  const noteUUID = await createNote(app, newNoteName, REPORT_TAG);
  await replaceNoteContent(app, noteUUID, finalResults);
  const auditReport = `
- **Gallery Option:** List!, **Inputs:** [Tags(OR): ${tagNamesOr}; Tags(AND): ${tagNamesAnd}; All-Images: ${allImages}; Table: ${mdTable}; HeaderSeg: ${headerSeg}; OpenViewer: ${Boolean(openViewer)}], **Summary:** ${totalImages} images (${matchedNotes} notes), **Note:** [${newNoteName}](https://www.amplenote.com/notes/${noteUUID}), **At:** ${YYMMDD}_${HHMMSS}.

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
    title = "Amplenote Gallery"
  } = options;
  const rawJson = typeof jsonOrItems === "string" ? jsonOrItems : JSON.stringify(Array.isArray(jsonOrItems) ? jsonOrItems : []);
  const safeJson = escapeJsonForScript(rawJson);
  const safeThemes = escapeJsonForScript(JSON.stringify(THEMES));
  const safeConfig = escapeJsonForScript(
    JSON.stringify({
      view,
      refreshedAt,
      isEmbed,
      themeKey: CACHE_KEYS.THEME,
      hiddenKey: CACHE_KEYS.HIDDEN_IMAGES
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

* { box-sizing: border-box; margin: 0; padding: 0; scrollbar-width: thin; scrollbar-color: var(--accent) var(--bg-primary); }
*::-webkit-scrollbar { width: 8px; height: 8px; }
*::-webkit-scrollbar-track { background: var(--bg-primary); }
*::-webkit-scrollbar-thumb { background: var(--border); border-radius: 4px; }
*::-webkit-scrollbar-thumb:hover { background: var(--accent); }

html, body {
  height: 100%; width: 100%; overflow: hidden;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  background: var(--bg-primary); color: var(--text-primary); font-size: 13px;
}

.app { display: flex; flex-direction: column; height: 100vh; width: 100%; overflow: hidden; }

.toolbar {
  display: flex; flex-wrap: wrap; align-items: center; gap: 6px;
  padding: 8px 12px; background: var(--bg-secondary);
  border-bottom: 1px solid var(--border); flex-shrink: 0; z-index: 20;
}
.brand { display: flex; align-items: center; gap: 6px; font-weight: 700; font-size: 14px; margin-right: 4px; white-space: nowrap; }
.meta-pill { font-size: 11px; color: var(--text-muted); padding: 2px 7px; border-radius: 999px; background: var(--bg-elevated); white-space: nowrap; }
.spacer { flex: 1; min-width: 8px; }

.btn {
  display: inline-flex; align-items: center; gap: 4px;
  padding: 5px 9px; border-radius: 6px; border: 1px solid var(--border);
  background: var(--bg-card); color: var(--text-primary);
  font-size: 12px; cursor: pointer; white-space: nowrap;
  transition: background 0.15s, border-color 0.15s, transform 0.1s;
}
.btn:hover { border-color: var(--accent); background: var(--bg-elevated); }
.btn.active { background: var(--accent); color: var(--accent-contrast); border-color: var(--accent); }
.btn-group { display: inline-flex; border-radius: 6px; overflow: hidden; border: 1px solid var(--border); }
.btn-group .btn { border: none; border-radius: 0; border-right: 1px solid var(--border); }
.btn-group .btn:last-child { border-right: none; }

.search-input {
  padding: 5px 9px; border-radius: 6px; border: 1px solid var(--border);
  background: var(--bg-primary); color: var(--text-primary); font-size: 12px; width: 150px;
}
.search-input:focus { outline: none; border-color: var(--accent); }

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

.btn svg { width: 13px; height: 13px; display: block; flex-shrink: 0; }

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
.modal-section-title { font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: var(--text-muted); margin-bottom: 6px; }
.shortcut-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 6px 14px; }
.shortcut-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; font-size: 12px; padding: 3px 0; }
kbd {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 10px; padding: 2px 6px; border-radius: 4px;
  background: var(--bg-elevated); border: 1px solid var(--border);
  color: var(--text-primary); white-space: nowrap;
}
.feature-list { display: flex; flex-direction: column; gap: 5px; font-size: 12px; color: var(--text-muted); line-height: 1.45; }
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
  padding: 4px 6px; border-radius: 5px; cursor: pointer;
  user-select: none; color: var(--text-primary);
}
.tree-row:hover { background: var(--bg-elevated); }
.tree-row.selected { background: var(--accent); color: var(--accent-contrast); font-weight: 600; }
.tree-row .caret { width: 14px; text-align: center; font-size: 10px; opacity: 0.75; flex-shrink: 0; }
.tree-row .label { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.tree-row .count { font-size: 10px; opacity: 0.75; padding: 0 5px; border-radius: 999px; background: rgba(128,128,128,0.18); }

.gallery-pane { flex: 1; min-width: 0; overflow-y: auto; overscroll-behavior: contain; padding: 12px; display: flex; flex-direction: column; gap: 12px; }
.gallery-grid {
  column-width: 230px;
  column-gap: 14px;
}

.card {
  position: relative; background: var(--bg-card); border: 1px solid var(--border);
  border-radius: 12px; overflow: hidden; display: inline-flex; flex-direction: column;
  width: 100%; margin-bottom: 14px; break-inside: avoid;
  content-visibility: auto; contain-intrinsic-size: 260px;
  animation: cardFadeUp 0.36s cubic-bezier(0.22, 1, 0.36, 1) both;
  transition: transform 0.22s cubic-bezier(0.22, 1, 0.36, 1), border-color 0.2s ease, box-shadow 0.22s ease;
}
.card:hover { transform: translateY(-4px) scale(1.015); border-color: var(--accent); box-shadow: 0 12px 28px var(--shadow); }
.card.is-hidden { opacity: 0.45; border-style: dashed; }
.card.is-broken {
  background: transparent; border: none; box-shadow: none; border-radius: 0;
  padding: 6px; align-items: center; justify-content: center; min-height: 64px;
}
.card.is-broken:hover { transform: none; border-color: transparent; box-shadow: none; }
.card.is-broken .card-meta, .card.is-broken .card-badges { display: none; }
.card.is-broken .media-wrap {
  background: transparent; min-height: 0; overflow: visible;
}
.card.is-broken-hidden { display: none !important; }

.media-wrap {
  position: relative; width: 100%; min-height: 140px;
  background: var(--bg-elevated); overflow: hidden; cursor: pointer;
  display: flex; align-items: center; justify-content: center;
  transition: min-height 0.35s cubic-bezier(0.22, 1, 0.36, 1);
}
.media-wrap.is-loading {
  background: linear-gradient(100deg, var(--bg-elevated) 25%, var(--border) 50%, var(--bg-elevated) 75%);
  background-size: 200% 100%;
  animation: shimmer 1.4s ease-in-out infinite;
}
.media-wrap.is-loaded { min-height: 0; animation: none; background: var(--bg-elevated); }
.media-wrap img {
  width: 100%; height: auto; display: block;
  font-size: 0; color: transparent;
  opacity: 0;
  transition: opacity 0.42s cubic-bezier(0.22, 1, 0.36, 1), transform 0.35s cubic-bezier(0.22, 1, 0.36, 1);
}
.media-wrap img.is-loaded { opacity: 1; }
.card:hover .media-wrap img.is-loaded { transform: scale(1.04); }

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
  from { opacity: 0.2; transform: scale(0.985); }
  to { opacity: 1; transform: scale(1); }
}
@media (prefers-reduced-motion: reduce) {
  .card, .lightbox.open, .lb-stage img.fade-in, .media-wrap.is-loading { animation: none !important; transition: none !important; }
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

.card-badges { position: absolute; top: 6px; left: 6px; display: flex; gap: 4px; z-index: 2; }
.badge {
  display: inline-flex; align-items: center; justify-content: center; gap: 4px;
  padding: 4px 5px; border-radius: 6px; color: #fff;
  box-shadow: 0 2px 6px rgba(0,0,0,0.38);
  backdrop-filter: blur(4px);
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
.card:hover .card-actions { opacity: 1; }
.icon-btn {
  width: 24px; height: 24px; border-radius: 5px; border: 1px solid rgba(255,255,255,0.2);
  background: rgba(15, 23, 42, 0.75); color: #fff; font-size: 11px;
  cursor: pointer; display: inline-flex; align-items: center; justify-content: center;
}
.icon-btn:hover { background: var(--accent); color: var(--accent-contrast); }

.card-meta { padding: 7px 9px; display: flex; flex-direction: column; gap: 2px; border-top: 1px solid var(--border); }
.app.hide-captions .card-meta { display: none; }
.card-title { font-size: 12px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.card-caption { font-size: 11px; color: var(--text-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

.empty-state { padding: 48px 16px; text-align: center; color: var(--text-muted); display: flex; flex-direction: column; gap: 8px; align-items: center; }

.footer {
  display: flex; align-items: center; justify-content: space-between; gap: 8px;
  padding: 5px 12px; background: var(--bg-secondary); border-top: 1px solid var(--border);
  font-size: 11px; color: var(--text-muted); flex-shrink: 0;
}
.footer a { color: var(--accent); text-decoration: none; }
.footer a:hover { text-decoration: underline; }

/* Dropdown menu */
.dropdown { position: relative; display: inline-block; }
.dropdown-menu {
  display: none; position: absolute; right: 0; top: calc(100% + 4px);
  min-width: 190px; background: var(--bg-card); border: 1px solid var(--border);
  border-radius: 8px; box-shadow: 0 8px 24px var(--shadow); padding: 4px; z-index: 50;
}
.dropdown.open .dropdown-menu { display: flex; flex-direction: column; gap: 2px; }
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
.lb-stage img.fade-in { animation: imgFadeIn 0.25s cubic-bezier(0.22, 1, 0.36, 1) both; }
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
.thumb.active { border-color: var(--accent); opacity: 1; }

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
  .search-input { width: 100%; order: 10; }
  .sidebar { position: absolute; top: 0; bottom: 0; left: 0; z-index: 30; box-shadow: 4px 0 20px var(--shadow); }
  .lb-body { flex-direction: column; }
  .lb-info { width: 100%; max-height: 44vh; border-left: none; border-top: 1px solid rgba(255,255,255,0.12); }
}

@media (max-width: 560px) {
  .gallery-pane { padding: 8px; }
  .gallery-grid { column-count: 2; column-gap: 8px; }
  .card { margin-bottom: 8px; }
  .btn { padding: 4px 7px; font-size: 11px; }
  .meta-pill { font-size: 10px; }
}

@media (max-width: 340px) {
  .gallery-grid { column-count: 1; }
}
</style>
</head>
<body>
<div class="app" id="app">
  <header class="toolbar">
    <span class="brand">\u{1F5BC}\uFE0F Gallery</span>
    <button class="btn" id="btn-sidebar" title="Toggle Tag Tree">\u2630 Tags</button>
    <button class="btn" id="btn-search" title="Search notes &amp; captions (Shortcut: /)" aria-label="Toggle search">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"></circle><path d="m20 20-3.5-3.5"></path></svg>
    </button>
    <div class="btn-group" role="group" aria-label="Source filter">
      <button class="btn active" data-source="all" title="All images">All</button>
      <button class="btn" data-source="an" title="Amplenote-hosted images only" aria-label="Amplenote-hosted images">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"></path></svg>
      </button>
      <button class="btn" data-source="ext" title="External images only" aria-label="External images">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"></circle><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"></path></svg>
      </button>
    </div>
    <button class="btn" id="btn-captions" title="Show/Hide card captions">Captions</button>
    <button class="btn" id="btn-hidden" title="Show/Hide hidden images">Hidden (0)</button>
    <button class="btn" id="btn-broken" title="Show/Hide broken images (hidden by default)">Broken (0)</button>
    <button class="btn" id="btn-visible-only" title="Load images only when scrolled on screen">Lazy On</button>
    <span class="spacer"></span>
    <span class="meta-pill" id="count-pill">0 items</span>
    <span class="meta-pill" id="refresh-pill" style="display:none;"></span>
    <button class="btn" id="btn-refresh" style="display:none;" title="Rescan notes and refresh cache">\u21BB Refresh</button>
    <div class="dropdown" id="export-dropdown">
      <button class="btn" id="btn-export" title="Export visible images (client-side only)">\u2B07 Export</button>
      <div class="dropdown-menu">
        <button class="dropdown-item" data-export="html-visible">HTML (On-Screen Visible)</button>
        <button class="dropdown-item" data-export="html-filtered">HTML (All Filtered)</button>
        <button class="dropdown-item" data-export="json-visible">JSON (On-Screen Visible)</button>
        <button class="dropdown-item" data-export="csv-visible">CSV (On-Screen Visible)</button>
        <button class="dropdown-item" data-export="md-visible">Markdown (On-Screen Visible)</button>
      </div>
    </div>
    <button class="btn" id="btn-theme" title="Cycle theme (Shortcut: T)">\u{1F30C} Theme</button>
    <button class="btn" id="btn-help" title="About &amp; Shortcuts (Shortcut: ?)" aria-label="About and shortcuts">?</button>
  </header>

  <div class="search-bar" id="search-bar">
    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" style="opacity:0.7;flex-shrink:0;"><circle cx="11" cy="11" r="7"></circle><path d="m20 20-3.5-3.5"></path></svg>
    <input class="search-input" id="search-input" type="search" placeholder="Search note titles, captions, tags, filenames\u2026 (Esc to clear / close)" aria-label="Search gallery">
    <button class="btn" id="btn-search-close" title="Clear or close search (Esc)">\u2715</button>
  </div>

  <div class="offline-banner" id="offline-banner">
    <span>\u26A0 Offline mode \u2014 showing cached gallery data. External images may not load until reconnected.</span>
  </div>

  <div class="workspace">
    <div class="sidebar-backdrop" id="sidebar-backdrop"></div>
    <aside class="sidebar" id="sidebar">
      <div class="sidebar-header">
        <div class="sidebar-row">
          <span class="sidebar-title">Tag Tree</span>
          <div class="btn-group">
            <button class="btn active" id="btn-tag-or" style="padding:2px 6px;font-size:10px;">OR</button>
            <button class="btn" id="btn-tag-and" style="padding:2px 6px;font-size:10px;">AND</button>
          </div>
        </div>
        <div class="sidebar-row">
          <input class="search-input" id="tag-search" type="search" placeholder="Filter tags..." style="width:100%;">
          <button class="btn" id="btn-clear-tags" title="Clear selected tags" style="padding:4px 6px;">\u2715</button>
        </div>
      </div>
      <div class="tag-tree" id="tag-tree"></div>
    </aside>

    <main class="gallery-pane" id="gallery-pane">
      <div class="gallery-grid" id="gallery-grid"></div>
      <div class="empty-state" id="empty-state" style="display:none;">
        <div>No images match the current filters.</div>
        <button class="btn" id="btn-reset-filters">Reset Filters</button>
      </div>
    </main>
  </div>

  <footer class="footer">
    <span id="status-text">Ready</span>
    <span><a href="https://public.amplenote.com/LpRxpX/gallery" target="_blank" rel="noopener noreferrer">Amplenote Gallery</a></span>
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
      <div class="info-field" style="flex-direction:row;gap:6px;margin-top:6px;">
        <button class="btn" id="lb-copy-url">Copy URL</button>
        <button class="btn" id="lb-open-note">Open Note</button>
        <button class="btn" id="lb-hide-btn">Hide</button>
      </div>
    </aside>
  </div>
  <div class="lb-filmstrip" id="lb-filmstrip"></div>
</div>

<div class="modal-backdrop" id="help-modal" role="dialog" aria-modal="true" aria-label="About and Shortcuts">
  <div class="modal-card">
    <div class="modal-head">
      <span class="modal-title">\u2139\uFE0F Amplenote Gallery \u2014 Guide &amp; Shortcuts</span>
      <button class="btn" id="btn-help-close" title="Close (Esc)">\u2715</button>
    </div>
    <div>
      <div class="modal-section-title">Keyboard Shortcuts</div>
      <div class="shortcut-grid">
        <div class="shortcut-row"><span>Open / focus search</span><span><kbd>/</kbd> or <kbd>Ctrl+F</kbd></span></div>
        <div class="shortcut-row"><span>Clear search / close bar</span><kbd>Esc</kbd></div>
        <div class="shortcut-row"><span>Cycle 8 themes</span><kbd>T</kbd></div>
        <div class="shortcut-row"><span>Help &amp; shortcuts</span><kbd>?</kbd></div>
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
        <div><strong>Cloud / Globe Icons:</strong> Filter between Amplenote-hosted (cloud) and external (globe) images.</div>
        <div><strong>Tag Tree Sidebar:</strong> Collapsible hierarchical <code>/</code> nested tags with OR/AND matching, counts, and live search.</div>
        <div><strong>Captions / Hidden / Broken:</strong> Toggle card captions, restore hidden images, or reveal broken images (hidden by default as lightweight icons with Retry).</div>
        <div><strong>Lazy On / Export:</strong> Loads images only when scrolled on screen and exports visible or filtered sets as HTML, JSON, CSV, or Markdown (100% client-side).</div>
        <div><strong>Cache &amp; Refresh:</strong> Opens instantly from browser <code>localStorage</code> cache; click <strong>\u21BB Refresh</strong> to rescan all notes.</div>
        <div><strong>Single Setting:</strong> Only <code>Gallery_Image_Audit_UUID [Do not Edit!]</code> is stored in Amplenote plugin settings. Theme and hidden images persist locally in your browser.</div>
      </div>
    </div>
  </div>
</div>

<div class="toast" id="toast"></div>

<script>
const rawItems = ${safeJson};
const THEMES = ${safeThemes};
const CONFIG = ${safeConfig};

const state = {
  items: Array.isArray(rawItems) ? rawItems.map(normalizeItem) : [],
  filtered: [],
  visibleSet: new Set(),
  selectedTags: new Set(),
  tagMode: "OR",
  tagSearch: "",
  search: "",
  source: "all",
  showCaptions: true,
  showHidden: false,
  showBroken: false,
  visibleOnlyLoad: true,
  sidebarOpen: window.innerWidth > 760,
  expandedNodes: new Set(),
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
};

function normalizeItem(raw) {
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
  return {
    href: url,
    src: url,
    caption,
    alt: String(raw.alt || raw.noteName || "Image"),
    noteName: String(raw.noteName || raw.alt || "Untitled Note"),
    noteUuid: String(raw.noteUuid || ""),
    noteUrl: String(raw.noteUrl || ""),
    tags: tagsList.join(","),
    tagsList,
    created: String(raw.created || ""),
    updated: String(raw.updated || ""),
    imageName: String(raw.imageName || ""),
    isAmplenote: isAmple,
  };
}

function sanitizeUrl(url) {
  try {
    const parsed = new URL(url, window.location.href);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") return parsed.href;
  } catch {}
  return "";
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
  document.documentElement.setAttribute("data-theme", theme.id);
  document.getElementById("btn-theme").textContent = theme.icon + " " + theme.name;
  safeStorageSet(CONFIG.themeKey, theme.id);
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
      if (Array.isArray(arr)) arr.forEach(u => state.hiddenUrls.add(u));
    } catch {}
  }

  document.getElementById("sidebar").classList.toggle("hidden", !state.sidebarOpen);
  updateHiddenButton();
  updateBrokenButton();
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

function toggleHideImage(url) {
  if (state.hiddenUrls.has(url)) {
    state.hiddenUrls.delete(url);
    showToast("Image restored");
  } else {
    state.hiddenUrls.add(url);
    showToast("Image hidden (toggle Hidden to restore)");
  }
  safeStorageSet(CONFIG.hiddenKey, JSON.stringify([...state.hiddenUrls]));
  updateHiddenButton();
  applyFilters();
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
  try { return "Refreshed: " + new Date(iso).toLocaleTimeString(); } catch { return ""; }
}

function updateEmbedControls() {
  const canRpc = CONFIG.isEmbed && typeof window.callAmplenotePlugin === "function";
  const refreshBtn = document.getElementById("btn-refresh");
  const refreshPill = document.getElementById("refresh-pill");

  if (CONFIG.refreshedAt) {
    refreshPill.style.display = "inline-block";
    refreshPill.textContent = formatRefreshLabel(CONFIG.refreshedAt);
  }
  if (canRpc) {
    refreshBtn.style.display = "inline-flex";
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

    const caret = document.createElement("span");
    caret.className = "caret";
    caret.textContent = caretText || "";
    if (onCaret) {
      caret.addEventListener("click", (e) => { e.stopPropagation(); onCaret(); });
    }

    const text = document.createElement("span");
    text.className = "label";
    text.textContent = label;
    text.title = label;

    const cnt = document.createElement("span");
    cnt.className = "count";
    cnt.textContent = String(count);

    row.append(caret, text, cnt);
    row.addEventListener("click", onClick);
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
  if (state.selectedTags.has(tagPath)) state.selectedTags.delete(tagPath);
  else state.selectedTags.add(tagPath);
  applyFilters();
}

function itemMatchesTag(item, tagPath) {
  if (tagPath === "__untagged__") return item.tagsList.length === 0;
  return item.tagsList.some(t => t === tagPath || t.startsWith(tagPath + "/"));
}

function applyFilters() {
  const q = state.search.trim().toLowerCase();
  const selTags = [...state.selectedTags];

  state.filtered = state.items.filter(item => {
    if (!state.showHidden && state.hiddenUrls.has(item.src)) return false;
    if (!state.showBroken && state.brokenUrls.has(item.src)) return false;
    if (state.source === "an" && !item.isAmplenote) return false;
    if (state.source === "ext" && item.isAmplenote) return false;
    if (selTags.length > 0) {
      const ok = state.tagMode === "AND"
        ? selTags.every(tp => itemMatchesTag(item, tp))
        : selTags.some(tp => itemMatchesTag(item, tp));
      if (!ok) return false;
    }
    if (q) {
      const hay = (item.noteName + " " + item.caption + " " + item.tags + " " + item.imageName).toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  renderTagTree();
  renderGrid();
}

let io = null;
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

function markCardBroken(card, wrap, item, reason) {
  state.brokenUrls.add(item.src);
  state.brokenReasons.set(item.src, reason);
  updateBrokenButton();
  card.classList.add("is-broken");
  if (!state.showBroken) {
    card.classList.add("is-broken-hidden");
  }
  wrap.classList.remove("is-loading", "is-loaded");
  wrap.title = (item.noteName || "Image") + " \u2014 " + reason;
  wrap.replaceChildren(buildBrokenNode(reason, () => {
    state.brokenUrls.delete(item.src);
    state.brokenReasons.delete(item.src);
    updateBrokenButton();
    card.classList.remove("is-broken", "is-broken-hidden");
    wrap.replaceChildren();
    loadCardImage(card, item);
  }));
}

function loadCardImage(card, item) {
  const wrap = card.querySelector(".media-wrap");
  if (!wrap || !item) return;
  const safeUrl = sanitizeUrl(item.src);
  if (!safeUrl) {
    markCardBroken(card, wrap, item, "Invalid URL");
    return;
  }
  if (state.brokenUrls.has(item.src)) {
    markCardBroken(card, wrap, item, state.brokenReasons.get(item.src) || "Failed to load");
    return;
  }
  wrap.classList.add("is-loading");
  const existing = wrap.querySelector("img");
  const img = existing || document.createElement("img");
  img.alt = item.alt;
  img.decoding = "async";
  img.loading = "lazy";

  const markLoaded = () => {
    requestAnimationFrame(() => {
      state.brokenUrls.delete(item.src);
      state.brokenReasons.delete(item.src);
      updateBrokenButton();
      card.classList.remove("is-broken", "is-broken-hidden");
      wrap.classList.remove("is-loading");
      wrap.classList.add("is-loaded");
      img.classList.add("is-loaded");
      const ph = wrap.querySelector(".deferred-placeholder");
      if (ph) {
        ph.classList.add("is-hidden");
        setTimeout(() => ph.remove(), 300);
      }
    });
  };

  img.addEventListener("error", () => {
    const reason = navigator.onLine ? "Failed to load" : "Offline";
    markCardBroken(card, wrap, item, reason);
  }, { once: true });
  img.addEventListener("load", markLoaded, { once: true });
  img.src = safeUrl;
  if (!existing) wrap.prepend(img);
  if (img.complete && img.naturalWidth > 0) markLoaded();
}

function renderGrid() {
  const grid = document.getElementById("gallery-grid");
  const empty = document.getElementById("empty-state");
  grid.replaceChildren();
  state.visibleSet.clear();
  setupObserver();

  document.getElementById("count-pill").textContent = state.filtered.length + " / " + state.items.length;

  if (state.filtered.length === 0) {
    empty.style.display = "flex";
    updateStatus();
    return;
  }
  empty.style.display = "none";

  const frag = document.createDocumentFragment();
  state.filtered.forEach((item, idx) => {
    const card = document.createElement("article");
    card.className = "card" + (state.hiddenUrls.has(item.src) ? " is-hidden" : "");
    card.dataset.idx = String(idx);
    card.style.animationDelay = Math.min(idx * 28, 320) + "ms";

    const badges = document.createElement("div");
    badges.className = "card-badges";
    badges.appendChild(buildSourceBadge(item.isAmplenote, false));

    const actions = document.createElement("div");
    actions.className = "card-actions";
    const hideBtn = document.createElement("button");
    hideBtn.className = "icon-btn";
    hideBtn.textContent = state.hiddenUrls.has(item.src) ? "\u21BA" : "\u2715";
    hideBtn.title = state.hiddenUrls.has(item.src) ? "Restore image" : "Hide image";
    hideBtn.addEventListener("click", (e) => { e.stopPropagation(); toggleHideImage(item.src); });
    actions.appendChild(hideBtn);

    const wrap = document.createElement("div");
    wrap.className = "media-wrap";
    wrap.addEventListener("click", () => openLightbox(idx));

    if (state.brokenUrls.has(item.src)) {
      markCardBroken(card, wrap, item, state.brokenReasons.get(item.src) || "Failed to load");
    } else if (state.visibleOnlyLoad && typeof IntersectionObserver !== "undefined") {
      const img = document.createElement("img");
      img.setAttribute("data-src", item.src);
      img.alt = item.alt;
      const ph = document.createElement("div");
      ph.className = "deferred-placeholder";
      ph.textContent = "Loading on view\u2026";
      wrap.append(img, ph);
    } else {
      loadCardImage(card, item);
    }

    const meta = document.createElement("div");
    meta.className = "card-meta";
    const titleEl = document.createElement("div");
    titleEl.className = "card-title";
    titleEl.textContent = item.noteName;
    const capEl = document.createElement("div");
    capEl.className = "card-caption";
    capEl.textContent = item.caption || "";
    if (!item.caption) capEl.style.display = "none";
    meta.append(titleEl, capEl);

    card.append(badges, actions, wrap, meta);
    frag.appendChild(card);
  });

  grid.appendChild(frag);
  if (io) {
    grid.querySelectorAll(".card").forEach(c => io.observe(c));
  }
  updateStatus();
}

function updateStatus() {
  const visCount = state.visibleSet.size || state.filtered.length;
  document.getElementById("status-text").textContent =
    "Showing " + state.filtered.length + " images (" + visCount + " in viewport)";
}

// Export helpers (100% client-side, zero backend calls)
function getExportItems(scope) {
  if (scope === "visible" && state.visibleSet.size > 0) {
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

function handleExport(mode) {
  const isVisible = mode.endsWith("-visible");
  const subset = getExportItems(isVisible ? "visible" : "filtered");
  if (!subset.length) { showToast("No images to export"); return; }
  const stamp = new Date().toISOString().replace(/[-:T]/g, "").slice(0, 15);

  if (mode.startsWith("json")) {
    triggerDownload(JSON.stringify(subset, null, 2), "gallery_" + stamp + ".json", "application/json;charset=utf-8");
  } else if (mode.startsWith("csv")) {
    const header = "noteName,source,tags,created,updated,imageUrl,imageName,caption\\n";
    const rows = subset.map(it => [
      it.noteName, it.isAmplenote ? "Amplenote" : "External", it.tags,
      it.created, it.updated, it.src, it.imageName, it.caption
    ].map(sanitizeCSV).join(",")).join("\\n");
    triggerDownload(header + rows, "gallery_" + stamp + ".csv", "text/csv;charset=utf-8");
  } else if (mode.startsWith("md")) {
    const md = subset.map(it => "![" + (it.imageName || it.noteName) + "](" + it.src + ")").join("\\n");
    triggerDownload(md, "gallery_" + stamp + ".md", "text/markdown;charset=utf-8");
  } else if (mode.startsWith("html")) {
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
  showToast("Exported " + subset.length + " images");
}

// Lightbox
function openLightbox(idx) {
  if (!state.filtered[idx]) return;
  state.lbIdx = idx;
  state.zoom = 1; state.panX = 0; state.panY = 0;
  document.getElementById("lightbox").classList.add("open");
  renderLightbox();
}

function closeLightbox() {
  stopSlideshow();
  document.getElementById("lightbox").classList.remove("open");
  state.lbIdx = -1;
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
    state.brokenUrls.add(item.src);
    state.brokenReasons.set(item.src, reason);
    updateBrokenButton();
    img.style.display = "none";
    img.removeAttribute("src");
    broken.replaceChildren(buildBrokenNode(reason, () => {
      state.brokenUrls.delete(item.src);
      state.brokenReasons.delete(item.src);
      updateBrokenButton();
      renderLightbox();
    }));
    broken.style.display = "flex";
  };

  if (!safeUrl) {
    showLbBroken("Invalid URL");
  } else {
    img.onload = () => {
      if (token !== state.lbRenderToken) return;
      state.brokenUrls.delete(item.src);
      state.brokenReasons.delete(item.src);
      updateBrokenButton();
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
  document.getElementById("lb-hide-btn").textContent = state.hiddenUrls.has(item.src) ? "Restore" : "Hide";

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
      state.brokenUrls.add(it.src);
      state.brokenReasons.set(it.src, reason);
      updateBrokenButton();
      th.classList.add("is-broken");
      th.title = (it.noteName || "Image") + " \u2014 " + reason;
      th.replaceChildren(buildBrokenThumbIcon());
    };

    const tu = sanitizeUrl(it.src);
    if (!tu) {
      markThumbBroken("Invalid URL");
    } else if (state.brokenUrls.has(it.src)) {
      markThumbBroken(state.brokenReasons.get(it.src) || "Failed to load");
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
}

// Wire events
document.getElementById("btn-sidebar").addEventListener("click", () => setSidebarOpen(!state.sidebarOpen));
document.getElementById("sidebar-backdrop").addEventListener("click", () => setSidebarOpen(false));
document.getElementById("btn-captions").addEventListener("click", (e) => {
  state.showCaptions = !state.showCaptions;
  document.getElementById("app").classList.toggle("hide-captions", !state.showCaptions);
  e.currentTarget.classList.toggle("active", state.showCaptions);
});
document.getElementById("btn-hidden").addEventListener("click", () => {
  state.showHidden = !state.showHidden;
  updateHiddenButton();
  applyFilters();
});
document.getElementById("btn-broken").addEventListener("click", () => {
  state.showBroken = !state.showBroken;
  updateBrokenButton();
  applyFilters();
});
document.getElementById("btn-visible-only").addEventListener("click", (e) => {
  state.visibleOnlyLoad = !state.visibleOnlyLoad;
  e.currentTarget.textContent = state.visibleOnlyLoad ? "Lazy On" : "Load All";
  e.currentTarget.classList.toggle("active", state.visibleOnlyLoad);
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
    applyFilters();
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
  searchDebounce = setTimeout(() => { state.search = e.target.value; applyFilters(); }, 120);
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
document.getElementById("btn-tag-or").addEventListener("click", () => {
  state.tagMode = "OR";
  document.getElementById("btn-tag-or").classList.add("active");
  document.getElementById("btn-tag-and").classList.remove("active");
  applyFilters();
});
document.getElementById("btn-tag-and").addEventListener("click", () => {
  state.tagMode = "AND";
  document.getElementById("btn-tag-and").classList.add("active");
  document.getElementById("btn-tag-or").classList.remove("active");
  applyFilters();
});
document.querySelectorAll("[data-source]").forEach(btn => {
  btn.addEventListener("click", () => {
    state.source = btn.dataset.source;
    document.querySelectorAll("[data-source]").forEach(b => b.classList.toggle("active", b === btn));
    applyFilters();
  });
});

// Export dropdown
const expDrop = document.getElementById("export-dropdown");
document.getElementById("btn-export").addEventListener("click", (e) => {
  e.stopPropagation();
  expDrop.classList.toggle("open");
});
document.addEventListener("click", () => expDrop.classList.remove("open"));
expDrop.querySelectorAll("[data-export]").forEach(item => {
  item.addEventListener("click", () => { expDrop.classList.remove("open"); handleExport(item.dataset.export); });
});

// Embed RPC actions
document.getElementById("btn-refresh").addEventListener("click", async () => {
  if (typeof window.callAmplenotePlugin !== "function") return;
  showToast("Refreshing gallery from notes\u2026");
  try {
    const res = await window.callAmplenotePlugin("refresh");
    if (res && Array.isArray(res.items)) {
      state.items = res.items.map(normalizeItem);
      rebuildTagTreeCache();
      if (res.refreshedAt) {
        CONFIG.refreshedAt = res.refreshedAt;
        document.getElementById("refresh-pill").textContent = formatRefreshLabel(res.refreshedAt);
      }
      applyFilters();
      showToast("Refreshed (" + state.items.length + " images)");
    }
  } catch (err) {
    showToast("Refresh failed: " + (err && err.message ? err.message : "check connection"));
  }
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
document.getElementById("lb-hide-btn").addEventListener("click", () => {
  const it = state.filtered[state.lbIdx];
  if (!it) return;
  toggleHideImage(it.src);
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
  const inInput = tag === "INPUT" || tag === "TEXTAREA";
  const helpOpen = document.getElementById("help-modal").classList.contains("open");
  const lbOpen = document.getElementById("lightbox").classList.contains("open");
  const searchOpen = document.getElementById("search-bar").classList.contains("open");

  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "f" && !lbOpen) {
    e.preventDefault();
    setSearchBarOpen(true, true);
    return;
  }
  if (e.key === "Escape") {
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
});

window.addEventListener("online", updateOfflineBanner);
window.addEventListener("offline", updateOfflineBanner);

// Init
document.getElementById("btn-captions").classList.add("active");
document.getElementById("btn-visible-only").classList.add("active");
initPreferences();
rebuildTagTreeCache();
updateEmbedControls();
updateOfflineBanner();
applyFilters();
${scriptClose}
</body>
</html>`;
}

// anp-08-gallery/lib/features/downloadGallery.js
async function downloadGallery(app) {
  const result = await promptUser(
    app,
    "Select Details on which you want to Download Images (Note: This will not create any new Images in Amplenote Domain \u2014 just uses the URL)",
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
  if (!tagNamesOr && !tagNamesAnd || !dwFormat) {
    showAlert(app, "Note: At least one of Optional Items ('Tag OR', 'Tag AND') must be selected and 'Format' must be provided.");
    return;
  }
  const { items } = await scanNotesImages(app, { tagNamesOr, tagNamesAnd, allImages });
  const timestamp = getCurrentDateTime();
  const { YYMMDD, HHMMSS } = timestamp;
  if (dwFormat === "json") {
    const jsonEntries = items.map((it) => ({
      notetags: it.tags,
      source: it.isAmplenote ? "Amplenote" : "External",
      notelink: `[${it.noteName}](${it.noteUrl})`,
      noteurl: it.noteUrl,
      notename: it.noteName,
      noteuuid: it.noteUuid,
      notecreated: it.created,
      noteupdated: it.updated,
      imageurl: it.src,
      imagename: it.imageName,
      caption: it.caption
    }));
    downloadTextFile(
      JSON.stringify(jsonEntries, null, 2),
      "Gallery_JSON.json",
      timestamp,
      "application/json;charset=utf-8"
    );
  } else if (dwFormat === "raw") {
    const header = "notetags,source,notelink,noteurl,notename,noteuuid,notecreated,noteupdated,imageurl,imagename,caption\n";
    const rows = items.map(
      (it) => [
        it.tags,
        it.isAmplenote ? "Amplenote" : "External",
        `[${it.noteName}](${it.noteUrl})`,
        it.noteUrl,
        it.noteName,
        it.noteUuid,
        it.created,
        it.updated,
        it.src,
        it.imageName,
        it.caption
      ].map((v) => `"${sanitizeCSVCell(v)}"`).join(",") + "\n"
    );
    downloadTextFile(header + rows.join(""), "Gallery_Raw_Template.csv", timestamp, "text/csv;charset=utf-8");
  } else if (dwFormat === "markdown") {
    const md = items.map((it) => `![${it.imageName || it.noteName}](${it.src})
`).join("");
    downloadTextFile(md, "Gallery_Markdown_Data.md", timestamp, "text/markdown;charset=utf-8");
  } else if (dwFormat === "html") {
    const htmlTemplate = buildGalleryHtml(items, {
      view: "standalone",
      refreshedAt: (/* @__PURE__ */ new Date()).toISOString(),
      isEmbed: false,
      title: `Gallery Export ${YYMMDD}_${HHMMSS}`
    });
    downloadTextFile(htmlTemplate, "Gallery_HTML.html", timestamp, "text/html;charset=utf-8");
  }
  const auditReport = `
- **Gallery Option:** Download!, **Inputs:** [Tags(OR): ${tagNamesOr}; Tags(AND): ${tagNamesAnd}; All-Images: ${allImages}; Format: ${dwFormat};], **Filename:** Starts with At => **At:** ${YYMMDD}_${HHMMSS}.

`;
  const auditnoteUUID = await appendAuditReport(app, auditReport);
  await navigateToNote(app, auditnoteUUID);
}

// anp-08-gallery/lib/features/viewerGallery.js
async function openGalleryFullScreen(app, options = {}) {
  try {
    await openFullScreenViewer(app, options);
    const { YYMMDD, HHMMSS } = getCurrentDateTime();
    const scope = options.noteUuid ? `Single Note (${options.noteUuid})` : "All Notes (Cached)";
    await appendAuditReport(
      app,
      `
- **Gallery Option:** Full Screen Viewer, **Scope:** ${scope}, **At:** ${YYMMDD}_${HHMMSS}.
`
    );
  } catch (err) {
    console.error("[Gallery] Failed to open Full Screen Viewer:", err);
    await showAlert(app, `Failed to open Gallery Full Screen Viewer: ${err?.message || err}`);
  }
}
function openNoteGalleryFullScreen(app, noteUUID) {
  return openGalleryFullScreen(app, { noteUuid: noteUUID });
}

// anp-08-gallery/lib/features/renderGalleryEmbed.js
async function renderGalleryEmbed(app, args = {}) {
  const noteUuid = typeof args?.noteUuid === "string" ? args.noteUuid : "";
  const tagNamesOr = typeof args?.tagNamesOr === "string" ? args.tagNamesOr : "";
  const tagNamesAnd = typeof args?.tagNamesAnd === "string" ? args.tagNamesAnd : "";
  const allImages = args?.allImages !== false;
  const isScoped = Boolean(noteUuid || tagNamesOr || tagNamesAnd);
  let items = [];
  let refreshedAt = "";
  let title = "Amplenote Gallery";
  if (!isScoped && !args?.refresh) {
    const cached = loadGalleryCache();
    if (cached && Array.isArray(cached.items)) {
      items = cached.items;
      refreshedAt = cached.refreshedAt || "";
      return buildGalleryHtml(items, { view: "fullscreen", refreshedAt, isEmbed: true, title });
    }
  }
  setPluginStatus(app, "Scanning notes for gallery images\u2026");
  try {
    const scanResult = await scanNotesImages(app, { noteUuid, tagNamesOr, tagNamesAnd, allImages });
    items = scanResult.items;
    refreshedAt = (/* @__PURE__ */ new Date()).toISOString();
    if (!isScoped) {
      saveGalleryCache(items, refreshedAt);
    } else if (noteUuid) {
      title = "Note Gallery";
    }
  } catch (err) {
    console.error("[Gallery] renderEmbed scan failed:", err);
    const fallback = loadGalleryCache();
    if (fallback) {
      items = fallback.items;
      refreshedAt = fallback.refreshedAt || "";
    }
  } finally {
    setPluginStatus(app, "");
  }
  return buildGalleryHtml(items, { view: "fullscreen", refreshedAt, isEmbed: true, title });
}
async function handleEmbedCall(app, action, payload) {
  if (action === "refresh") {
    setPluginStatus(app, "Refreshing gallery cache\u2026");
    try {
      const { items } = await scanNotesImages(app, { allImages: true });
      const refreshedAt = (/* @__PURE__ */ new Date()).toISOString();
      saveGalleryCache(items, refreshedAt);
      return { items, refreshedAt };
    } finally {
      setPluginStatus(app, "");
    }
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
    "Gallery (Full Screen)": openGalleryFullScreen,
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