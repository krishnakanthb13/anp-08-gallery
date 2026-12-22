(() => {
// anp-08-gallery/lib/constants.js
var SETTINGS_KEYS = {
  AUDIT_UUID: "Gallery_Image_Audit_UUID [Do not Edit!]",
  VIEWER_UUID: "Gallery_Image_Viewer_UUID [Do not Edit!]",
  VIEWER_ALL_IMGS: "Gallery_Image_Viewer_AllImgs [Do not Edit!]"
};
var REPORT_TAG = ["-reports/-image-gallery"];
var AUDIT_NOTE_NAME = "Image Gallery Audit";
var VIEWER_NOTE_NAME = "Gallery: Image Viewer";
var ALL_NOTES_PLACEHOLDER_UUID = "00000000-0000-0000-0000-000000000000";
var IMAGE_RESOLUTION = "300";
var DEFAULT_CAPTION = "No Caption Available or Unable to Fetch.";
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
var TABLE_HEADER = "| Note | Tags | Created | Updated | Images |\n|------|------|---------|---------|--------|\n";

// anp-08-gallery/lib/api.js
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
    } else {
      seen.add(serialized);
      return true;
    }
  });
}
function downloadTextFile(resultText, filename, { YYMMDD, HHMMSS }) {
  const blob = new Blob([resultText], { type: "text/plain;charset=utf-8" });
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = objectUrl;
  link.download = `${YYMMDD}_${HHMMSS}_${filename}`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(objectUrl);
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

// anp-08-gallery/lib/features/listGallery.js
async function listGallery(app) {
  const result = await promptUser(
    app,
    "Select Details on which you want to list of Images (Note: This will not be creating any new Images in Amplenote Domain!, Just uses the URL)",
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
        }
      ]
    }
  );
  if (!result) {
    return;
  }
  const [tagNamesOr, tagNamesAnd, allImages, mdTable, headerSeg] = result;
  if (!tagNamesOr && !tagNamesAnd) {
    showAlert(app, "Note: At least one of Optional Items (Tag OR, Tag AND) must be selected");
    return;
  }
  const notes = await filterNotesByTags(app, tagNamesOr, tagNamesAnd);
  const sections = mdTable ? [`${GALLERY_INTRO}${TABLE_HEADER}`] : [`${GALLERY_INTRO}`];
  if (headerSeg) {
    for (const note of notes) {
      try {
        const noteContent = await getNoteContent(app, note.uuid);
        const { headers, headerImages } = extractHeaderImages(noteContent, allImages);
        const headersToProcess = headers.length ? headers : [{ text: "defaultHeader" }];
        const createdStr = formatDateTime(note.created);
        const updatedStr = formatDateTime(note.updated);
        for (const header of headersToProcess) {
          const headerText = header.text === "defaultHeader" ? note.name : header.text;
          const imagesUnderHeader = headerImages[header.text] || headerImages["defaultHeader"];
          if (imagesUnderHeader.length > 0) {
            const headerLink = header.text === "defaultHeader" ? `[${note.name}](https://www.amplenote.com/notes/${note.uuid})` : `[${note.name}#${headerText}](https://www.amplenote.com/notes/${note.uuid}#${encodeURIComponent(headerText)})`;
            const imageLinks = formatImageLinks(imagesUnderHeader, mdTable);
            if (mdTable) {
              sections.push(`| ${headerLink} | ${note.tags} | ${createdStr} | ${updatedStr} | ${imageLinks} |
`);
            } else {
              sections.push(`
### Header: ${headerLink}
> Tags: ${note.tags}
> Created: ${createdStr}
> Updated: ${updatedStr}

${imageLinks}

${HORIZONTAL_LINE}
						`);
            }
          }
        }
      } catch (err) {
        console.error(`Error processing note: ${note.name}`, err);
        continue;
      }
    }
  } else {
    for (const note of notes) {
      try {
        const noteContent = await getNoteContent(app, note.uuid);
        const images = extractImagesFromContent(noteContent, allImages, "");
        if (images.length > 0) {
          const createdStr = formatDateTime(note.created);
          const updatedStr = formatDateTime(note.updated);
          const imageLinks = formatImageLinks(images, mdTable);
          if (mdTable) {
            sections.push(`| [${note.name}](https://www.amplenote.com/notes/${note.uuid}) | ${note.tags} | ${createdStr} | ${updatedStr} | ${imageLinks} |
`);
          } else {
            sections.push(`
### Note: [${note.name}](https://www.amplenote.com/notes/${note.uuid})
> Tags: ${note.tags}
> Created: ${createdStr}
> Updated: ${updatedStr}

${imageLinks}

${HORIZONTAL_LINE}
                    `);
          }
        }
      } catch (err) {
        console.error(`Error processing note: ${note.name}`, err);
        continue;
      }
    }
  }
  if (mdTable) {
    sections.push(`
${HORIZONTAL_LINE}`);
  }
  const finalResults = sections.join("");
  const { YYMMDD, HHMMSS } = getCurrentDateTime();
  const newNoteName = `Image Gallery List ${YYMMDD}_${HHMMSS}`;
  const noteUUID = await createNote(app, newNoteName, REPORT_TAG);
  await replaceNoteContent(app, noteUUID, finalResults);
  const auditReport = `
- **Gallery Option:** List!, **Inputs:** [Tags(OR): ${tagNamesOr}; Tags(AND): ${tagNamesAnd}; All-Images: ${allImages}; Table: ${mdTable}; HeaderSeg: ${headerSeg}], **Note:** [${newNoteName}](https://www.amplenote.com/notes/${noteUUID}), **At:** ${YYMMDD}_${HHMMSS}.

`;
  await appendAuditReport(app, auditReport);
  await navigateToNote(app, noteUUID);
}

// anp-08-gallery/lib/htmlBuilder.js
var STYLES = {
  bgStart: "#89f7fe",
  bgEnd: "#66a6ff",
  accent: "#0056b3",
  accentText: "#ffffff",
  footerText: "#000000",
  footerLink: "#ffeb3b",
  shadow: "rgba(0, 0, 0, 0.2)"
};
function buildGalleryHtml(jsonTemplate) {
  const safeJsonTemplate = String(jsonTemplate).replace(/</g, "\\u003c").replace(/>/g, "\\u003e").replace(/&/g, "\\u0026").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");
  return `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Image Gallery</title>
    <!-- UIkit CSS -->
    <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/uikit@3.21.9/dist/css/uikit.min.css" integrity="sha384-DoOyh/xGd0lpfrJhveU/Vr66r0D4OTk0Cr3yLunwlt0IuMBUIZp1d2kiuRJw9Tg8" crossorigin="anonymous" />
    <!-- UIkit JS -->
    <script src="https://cdn.jsdelivr.net/npm/uikit@3.21.9/dist/js/uikit.min.js" integrity="sha384-tkWMqWQ0YMPWAdBUCaWGtenWX1h2aYpliVVVEA28X6VUcBx8ADYmmkmPur5MWA8k" crossorigin="anonymous"></script>
    <script src="https://cdn.jsdelivr.net/npm/uikit@3.21.9/dist/js/uikit-icons.min.js" integrity="sha384-m7ADpdVgk+bd9ETlkfrdV3dhmSLQnCpFAWKdENV9H7UcfbcWh+gci+V5z57yA39W" crossorigin="anonymous"></script>
    <style>
        /* Base layout & typography */
        body {
            font-family: sans-serif;
            background: linear-gradient(135deg, ${STYLES.bgStart} 0%, ${STYLES.bgEnd} 100%);
            padding: 20px;
        }

        /* Container for the images */
        .gallery-container {
            display: flex;
            flex-wrap: wrap;
            justify-content: center;
            gap: 15px;
        }

        /* Image container */
        .gallery-container .uk-inline {
            overflow: hidden;
            border-radius: 10px;
            transition: transform 0.15s ease, box-shadow 0.15s ease;
            display: flex;
            align-items: center;
            justify-content: center;
            height: auto;
        }

        /* Hover effect for images */
        .gallery-container .uk-inline:hover {
            transform: scale(1.05);
            box-shadow: 0 4px 15px ${STYLES.shadow};
        }

        /* Image styles */
        .gallery-container img {
            border-radius: 10px;
            max-width: 100%;
            height: auto;
            display: block;
        }

        /* Tag buttons container */
        .tag-buttons {
            text-align: center;
            margin-bottom: 20px;
        }

        /* Button styles */
        .tag-buttons button {
            margin: 5px;
            transition: background-color 0.15s ease, color 0.15s ease, transform 0.15s ease;
        }

        /* Button hover effect */
        .uk-button:hover {
            background-color: ${STYLES.accent};
            color: ${STYLES.accentText};
            transform: scale(1.05);
        }

        .uk-button.active {
            background-color: ${STYLES.accent};
            color: ${STYLES.accentText};
        }

        /* Footer styles */
        footer {
            position: fixed;
            left: 0;
            bottom: 0;
            width: 100%;
            padding: 10px;
            text-align: left;
            margin: 0;
            background: none;
            color: ${STYLES.footerText};
            font-size: 14px;
        }

        footer a {
            color: ${STYLES.footerLink};
            text-decoration: none;
        }

        footer a:hover {
            text-decoration: underline;
        }
    </style>
</head>
<body>

<div class="uk-h3 uk-text-center"></div>
<div class="tag-buttons" id="tag-buttons">
    <!-- Tag buttons will be injected here -->
</div>
<div id="gallery" class="gallery-container" uk-lightbox="animation: scale; autoplay: true; autoplay-interval: 7000; pause-on-hover: true; velocity: 3">
    <!-- Images will be injected here -->
</div>

<footer>
    <p>&copy; BKK 2024 | <a href="https://public.amplenote.com/LpRxpX/gallery" target="_blank" rel="noopener noreferrer">Open Source</a></p>
</footer>

<script>
// JSON data
const jsonData =
${safeJsonTemplate}
;

const FALLBACK_IMAGE_URL = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='64' height='64' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='8' fill='%23e2e8f0'/%3E%3Cpath d='M16 44l10-12 8 9 6-7 8 10H16z' fill='%2394a3b8'/%3E%3Ccircle cx='24' cy='24' r='5' fill='%2394a3b8'/%3E%3C/svg%3E";

// Only allow http/https URLs to prevent javascript:/data: injection
function sanitizeUrl(url) {
    try {
        const parsed = new URL(url, window.location.href);
        if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
            return parsed.href;
        }
    } catch {
        // Invalid URL falls through to fallback
    }
    return FALLBACK_IMAGE_URL;
}

// Function to populate the gallery safely without innerHTML
function populateGallery(data) {
    const gallery = document.getElementById('gallery');
    gallery.replaceChildren(); // Clear existing content
    data.forEach(item => {
        const div = document.createElement('div');
        div.classList.add('uk-inline');

        const link = document.createElement('a');
        link.href = sanitizeUrl(item.href);
        link.setAttribute('data-caption', String(item.caption ?? ''));

        const img = document.createElement('img');
        img.src = sanitizeUrl(item.src);
        img.alt = String(item.alt ?? '');
        img.style.width = '100%';
        img.style.maxWidth = '300px';
        img.style.height = 'auto';
        img.style.objectFit = 'cover';
        img.addEventListener('error', () => {
            if (img.src !== FALLBACK_IMAGE_URL) {
                img.src = FALLBACK_IMAGE_URL;
            }
        });

        link.appendChild(img);
        div.appendChild(link);
        gallery.appendChild(div);
    });
}

// Function to create and update tag buttons safely without innerHTML
function updateTagButtons(data) {
    const tagsSet = new Set();
    const tagsSetD = new Set();

    // Collect all unique tag strings
    data.forEach(item => {
        tagsSetD.add(item.tags.trim());
    });

    // If there's only one unique tag string, skip creating the buttons
    if (tagsSetD.size <= 1) {
        return;
    }

    // Collect all unique tags
    data.forEach(item => {
        item.tags.split(',').map(tag => tag.trim()).forEach(tag => tagsSet.add(tag));
    });

    const tagButtons = document.getElementById('tag-buttons');
    tagButtons.replaceChildren(); // Clear existing buttons

    // Create tag buttons ensuring uniqueness
    tagsSet.forEach(tag => {
        const button = document.createElement('button');
        button.className = 'uk-button uk-button-default uk-button-small';

        const icon = document.createElement('span');
        icon.className = 'uk-margin-small-right';
        icon.setAttribute('uk-icon', 'icon: hashtag;');

        button.appendChild(icon);
        button.appendChild(document.createTextNode(tag));
        button.dataset.tag = tag; // Store tag in data attribute
        button.addEventListener('click', () => toggleTagFilter(button, tag));
        tagButtons.appendChild(button);
    });
}

// Function to toggle filter and button active state
function toggleTagFilter(button, tag) {
    const isActive = button.classList.contains('uk-button-primary');

    if (isActive) {
        button.classList.remove('uk-button-primary');
        button.classList.add('uk-button-default');

        // If no other buttons are active, show all images
        if (document.querySelectorAll('#tag-buttons .uk-button-primary').length === 0) {
            populateGallery(jsonData);
        } else {
            filterGallery(); // Apply the current active filters
        }
    } else {
        document.querySelectorAll('#tag-buttons button').forEach(btn => {
            btn.classList.remove('uk-button-primary');
            btn.classList.add('uk-button-default');
        });
        button.classList.add('uk-button-primary');
        button.classList.remove('uk-button-default');
        filterByTag(tag);
    }
}

// Function to filter images by tag
function filterByTag(tag) {
    const filteredData = jsonData.filter(item => {
        const tags = item.tags.split(',').map(t => t.trim());
        return tags.includes(tag);
    });
    populateGallery(filteredData);
}

// Function to filter the gallery based on selected tags
function filterGallery() {
    const activeTags = Array.from(document.querySelectorAll('#tag-buttons .uk-button-primary'))
                            .map(button => button.dataset.tag);

    // If no tags are selected, show all images
    if (activeTags.length === 0) {
        populateGallery(jsonData);
        return;
    }

    const filteredData = jsonData.filter(item => {
        const tags = item.tags.split(',').map(t => t.trim());
        return activeTags.some(tag => tags.includes(tag));
    });
    
    populateGallery(filteredData);
}

// Initial setup
updateTagButtons(jsonData);
populateGallery(jsonData);

</script>

</body>
</html>
`;
}

// anp-08-gallery/lib/features/downloadGallery.js
async function downloadGallery(app) {
  const result = await promptUser(
    app,
    "Select Details on which you want to Download Images (Note: This will not be creating any new Images in Amplenote Domain!, Just uses the URL)",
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
            { label: "HTML Gallery Download (Recommended)", value: "html" },
            { label: "Markdown Image Links", value: "markdown" },
            { label: "Image Properties JSON", value: "json" },
            { label: "Image Properties RAW File", value: "raw" }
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
  const notes = await filterNotesByTags(app, tagNamesOr, tagNamesAnd);
  const resultsArray = [];
  const resultsArray2 = [];
  const rawLines = [];
  const markdownLines = [];
  for (const note of notes) {
    try {
      const noteContent = await getNoteContent(app, note.uuid);
      const images = extractImagesFromContent(noteContent, allImages, DEFAULT_CAPTION);
      if (images.length > 0) {
        const tagsJoined = note.tags.join(",");
        const noteUrl = `https://www.amplenote.com/notes/${note.uuid}`;
        const noteLink = `[${note.name}](${noteUrl})`;
        const createdStr = formatDateTime(note.created);
        const updatedStr = formatDateTime(note.updated);
        for (const image of images) {
          const idMatch = image.url.match(IMAGE_ID_REGEX);
          const imageIdentifier = idMatch ? idMatch[1] : "";
          const resultEntry = {
            notetags: tagsJoined,
            notelink: noteLink,
            noteurl: noteUrl,
            notename: note.name,
            noteuuid: note.uuid,
            notecreated: createdStr,
            noteupdated: updatedStr,
            imageurl: image.url,
            imagename: imageIdentifier,
            caption: image.caption
          };
          resultsArray.push(resultEntry);
          if (dwFormat === "raw") {
            rawLines.push(
              `${resultEntry.notetags},${resultEntry.notelink},${resultEntry.noteurl},${resultEntry.notename},${resultEntry.noteuuid},${resultEntry.notecreated},${resultEntry.noteupdated},${resultEntry.imageurl},${resultEntry.imagename},${resultEntry.caption}
`
            );
          } else if (dwFormat === "markdown") {
            markdownLines.push(`'![${resultEntry.imagename}](${resultEntry.imageurl})',
`);
          } else if (dwFormat === "html") {
            resultsArray2.push({
              href: image.url,
              src: image.url,
              caption: `${image.caption}<br>Notename: ${note.name}, Tags: (${tagsJoined}), UUID: ${note.uuid}`,
              alt: note.name,
              tags: tagsJoined
            });
          }
        }
      }
    } catch (err) {
      console.error("Error while processing note:", note, err);
      continue;
    }
  }
  const timestamp = getCurrentDateTime();
  const { YYMMDD, HHMMSS } = timestamp;
  if (dwFormat === "json") {
    const deduplicatedArray = removeDuplicates(resultsArray);
    const jsonTemplate = JSON.stringify(deduplicatedArray, null, 2);
    downloadTextFile(jsonTemplate, "Gallery_JSON.json", timestamp);
  } else if (dwFormat === "raw") {
    downloadTextFile(rawLines.join(""), "Gallery_Raw_Template.txt", timestamp);
  } else if (dwFormat === "markdown") {
    downloadTextFile(markdownLines.join(""), "Gallery_Markdown_Data.txt", timestamp);
  } else if (dwFormat === "html") {
    const deduplicatedArray2 = removeDuplicates(resultsArray2);
    const jsonTemplate2 = JSON.stringify(deduplicatedArray2, null, 2);
    const htmlTemplate = buildGalleryHtml(jsonTemplate2);
    downloadTextFile(htmlTemplate, "Gallery_HTML.html", timestamp);
  }
  const auditReport = `
- **Gallery Option:** Download!, **Inputs:** [Tags(OR): ${tagNamesOr}; Tags(AND): ${tagNamesAnd}; All-Images: ${allImages}; Format: ${dwFormat};], **Filename:** Starts with At => **At:** ${YYMMDD}_${HHMMSS}.

`;
  const auditnoteUUID = await appendAuditReport(app, auditReport);
  await navigateToNote(app, auditnoteUUID);
}

// anp-08-gallery/lib/features/viewerGallery.js
async function viewerGallery(app) {
  const result = await promptUser(
    app,
    "Select one option, (If you are selecting Single Note, select the specific note with images.)",
    {
      inputs: [
        {
          label: "Select any one of the Collection Option",
          type: "radio",
          options: [
            { label: "All the Notes", value: 1 },
            { label: "Single Note", value: 2 }
          ]
        },
        { label: "Select the Note", type: "note" }
      ]
    }
  );
  if (!result) {
    return;
  }
  const [noteOrAll, noteDetails] = result;
  if (!noteOrAll || noteOrAll === 2 && !noteDetails) {
    showAlert(app, "Note: 'Collection Option' is mandatory, and if 'Collection Option' is 'Single Note', 'Note' must also be provided.");
    return;
  }
  const { YYMMDD, HHMMSS } = getCurrentDateTime();
  const noteUUID = await getOrCreateNoteBySetting(
    app,
    SETTINGS_KEYS.VIEWER_UUID,
    VIEWER_NOTE_NAME,
    REPORT_TAG
  );
  const auditnoteUUID = await getOrCreateNoteBySetting(
    app,
    SETTINGS_KEYS.AUDIT_UUID,
    AUDIT_NOTE_NAME,
    REPORT_TAG
  );
  const pluginUUID = getPluginUuid(app);
  if (noteOrAll === 1) {
    await setSetting(app, SETTINGS_KEYS.VIEWER_ALL_IMGS, `${noteOrAll},${ALL_NOTES_PLACEHOLDER_UUID}`);
    const auditReport = `
- **Gallery Option:** Viewer!, **Inputs:** All Notes Images:, **Note:** [${VIEWER_NOTE_NAME}](https://www.amplenote.com/notes/${noteUUID}), **At:** ${YYMMDD}_${HHMMSS}.
	`;
    await insertNoteContent(app, auditnoteUUID, auditReport);
    await replaceNoteContent(app, noteUUID, `<object data="plugin://${pluginUUID}" data-aspect-ratio="1" />`);
    await navigateToNote(app, noteUUID);
  }
  if (noteOrAll === 2) {
    await setSetting(app, SETTINGS_KEYS.VIEWER_ALL_IMGS, `${noteOrAll},${noteDetails.uuid}`);
    const auditReport = `
- **Gallery Option:** Viewer!, **Inputs:** Single Note Images:, **Note:** [${noteDetails.name}](https://www.amplenote.com/notes/${noteDetails.uuid}), **At:** ${YYMMDD}_${HHMMSS}.
	`;
    await insertNoteContent(app, auditnoteUUID, auditReport);
    await insertNoteContent(app, noteDetails.uuid, `<object data="plugin://${pluginUUID}" data-aspect-ratio="1" />`);
    await navigateToNote(app, noteDetails.uuid);
  }
}

// anp-08-gallery/lib/features/renderGalleryEmbed.js
async function renderGalleryEmbed(app, ...args) {
  const storedValue = getSetting(app, SETTINGS_KEYS.VIEWER_ALL_IMGS);
  const singleNoteuuid = typeof storedValue === "string" ? storedValue.split(",")[1]?.trim() : "";
  const notesByGroup2 = await findNoteByUuid(app, singleNoteuuid);
  const notes = notesByGroup2 ? [notesByGroup2] : await filterVaultNotes(app);
  const resultsArray2 = [];
  for (const note of notes) {
    try {
      const noteContent = await getNoteContent(app, note.uuid);
      const allImages = true;
      const images = extractImagesFromContent(noteContent, allImages, DEFAULT_CAPTION);
      if (images.length > 0) {
        for (const image of images) {
          resultsArray2.push({
            href: image.url,
            src: image.url,
            caption: `${image.caption}<br>Notename: ${note.name}, Tags: (${note.tags.join(",")}), UUID: ${note.uuid}`,
            alt: note.name,
            tags: `${note.tags.join(",")}`
          });
        }
      }
    } catch (err) {
      console.error("Error while processing note:", note, err);
      continue;
    }
  }
  const deduplicatedArray2 = removeDuplicates(resultsArray2);
  const jsonTemplate2 = JSON.stringify(deduplicatedArray2, null, 2);
  return buildGalleryHtml(jsonTemplate2);
}

// anp-08-gallery/gallery.js
var gallery_default = {
  appOption: {
    "List!": listGallery,
    "Download!": downloadGallery,
    "Viewer!": viewerGallery
  },
  renderEmbed: renderGalleryEmbed
};


return gallery_default;
})()