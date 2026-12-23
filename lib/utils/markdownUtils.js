import {
    IMAGE_ID_REGEX,
    IMAGE_RESOLUTION,
    getHeaderPattern,
    getImagePattern,
} from "../constants.js";

/**
 * Clean up additional Markdown formatting characters from header text.
 * @param {string} text
 * @returns {string}
 */
export function cleanMarkdown(text) {
    return text
        .replace(/!?\[[^\]]*\]\([^)]*\)/g, (m) => m.replace(/^!?\[/, "").replace(/\]\(.*\)$/, ""))
        .replace(/[*_~`]/g, "")
        .trim();
}

/**
 * Remove inline code spans (single or multi-backtick) from a non-fenced text chunk.
 * Respects backslash-escaped backticks outside code spans and preserves newlines.
 * @param {string} text
 * @returns {string}
 */
function stripInlineCodeSpans(text) {
    if (!text.includes("`")) return text;
    let result = "";
    let i = 0;
    const len = text.length;

    while (i < len) {
        const ch = text[i];

        // Skip backslash-escaped character outside an inline code span
        if (ch === "\\" && i + 1 < len && text[i + 1] === "`") {
            result += "\\`";
            i += 2;
            continue;
        }

        if (ch === "`") {
            // Count length of opening backtick run
            let tickEnd = i;
            while (tickEnd < len && text[tickEnd] === "`") tickEnd++;
            const tickLen = tickEnd - i;

            // Look for matching closing run of exact length tickLen before a blank line
            let j = tickEnd;
            let closeStart = -1;
            let prevWasNewline = false;
            while (j < len) {
                if (text[j] === "\n") {
                    if (prevWasNewline) break; // Paragraph break — unclosed span
                    prevWasNewline = true;
                    j++;
                    continue;
                }
                if (text[j] !== " " && text[j] !== "\t" && text[j] !== "\r") {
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
                // Replace span contents with spaces/newlines to preserve line structure
                const closeEnd = closeStart + tickLen;
                result += text.slice(i, closeEnd).replace(/[^\n]/g, " ");
                i = closeEnd;
                continue;
            }

            // No matching closing run; emit literal backticks
            result += text.slice(i, tickEnd);
            i = tickEnd;
            continue;
        }

        result += ch;
        i++;
    }

    return result;
}

/**
 * Strip Markdown / Amplenote fenced code blocks (``` and ~~~) and inline code spans
 * while preserving line breaks so image captions and header positions remain accurate.
 * Intentionally does NOT strip 4-space indented lines, since Amplenote uses indentation
 * for nested lists and tasks.
 * @param {string} markdown
 * @returns {string}
 */
export function stripCodeContent(markdown) {
    if (!markdown || typeof markdown !== "string") return "";

    const lines = markdown.split(/\r?\n/);
    const out = [];
    let fenceChar = "";
    let fenceLen = 0;

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];

        if (fenceChar) {
            // Check for closing fence (optional blockquote prefix + 0-3 spaces + >= fenceLen chars + trailing whitespace)
            const closeMatch = line.match(/^(?:>\s*)* {0,3}(`{3,}|~{3,})[ \t]*$/);
            if (closeMatch && closeMatch[1][0] === fenceChar && closeMatch[1].length >= fenceLen) {
                fenceChar = "";
                fenceLen = 0;
            }
            out.push("");
            continue;
        }

        // Check for opening fence (optional blockquote prefix + 0-3 spaces + 3+ backticks or tildes)
        const openMatch = line.match(/^(?:>\s*)* {0,3}(`{3,}|~{3,})(.*)$/);
        if (openMatch) {
            const marker = openMatch[1];
            const info = openMatch[2];
            // Per CommonMark, backtick fence info strings cannot contain backticks
            // (otherwise it's an inline code span like ```foo``` on a single line).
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

/**
 * Extract image URLs and captions from note content.
 * @param {string} noteContent
 * @param {boolean} allImages
 * @param {string} [defaultCaption=""]
 * @returns {Array<{ url: string, caption: string }>}
 */
export function extractImagesFromContent(noteContent, allImages, defaultCaption = "") {
    const cleanedContent = stripCodeContent(noteContent);
    const markdownImagePattern = getImagePattern(allImages);
    let matches;
    const images = [];

    while ((matches = markdownImagePattern.exec(cleanedContent)) !== null) {
        const url = matches[1];
        const captionParts = [matches[2], matches[3]].map((p) => (p ? p.trim() : "")).filter(Boolean);
        const caption = captionParts.length ? captionParts.join(" ") : defaultCaption;
        images.push({ url, caption });
    }

    return images;
}

/**
 * Extract headers (H1–H3) and associate images with each header based on position.
 * @param {string} noteContent
 * @param {boolean} allImages
 * @returns {{ headers: Array<{ text: string, position?: number }>, headerImages: Record<string, Array<{ url: string, caption: string }>> }}
 */
export function extractHeaderImages(noteContent, allImages) {
    const cleanedContent = stripCodeContent(noteContent);
    const markdownImagePattern = getImagePattern(allImages);
    const headerPattern = getHeaderPattern();

    let matches;
    const headers = [];
    const headerImages = { defaultHeader: [] };
    let lastProcessedImageIndex = -1;

    // Extract headers from note content and handle duplicates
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

    // Extract images and categorize them based on their position relative to headers
    let currentIndex = 0;
    let currentHeaderName = "defaultHeader";
    const firstHeaderPosition = headers.length > 0 ? headers[0].position : Infinity;

    while ((matches = markdownImagePattern.exec(cleanedContent)) !== null) {
        const url = matches[1];
        const captionPartsH = [matches[2], matches[3]].map((p) => (p ? p.trim() : "")).filter(Boolean);
        const caption = captionPartsH.length ? captionPartsH.join(" ") : '';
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

/**
 * Format an array of image objects as Markdown links for table or document mode.
 * @param {Array<{ url: string, caption: string }>} images
 * @param {boolean} mdTable
 * @returns {string}
 */
export function formatImageLinks(images, mdTable) {
    if (mdTable) {
        return images.map(image => {
            const idMatch = image.url.match(IMAGE_ID_REGEX);
            const imageIdentifier = idMatch ? idMatch[1] : '';
            return image.caption
                ? `![${imageIdentifier}\\|${IMAGE_RESOLUTION}](${image.url})<br>> ${image.caption}`
                : `![${imageIdentifier}\\|${IMAGE_RESOLUTION}](${image.url})`;
        }).join("<br>");
    }

    return images.map(image => {
        const idMatch = image.url.match(IMAGE_ID_REGEX);
        const imageIdentifier = idMatch ? idMatch[1] : '';
        return image.caption
            ? `![${imageIdentifier}\\|${IMAGE_RESOLUTION}](${image.url})\n> ${image.caption}\n\n`
            : `![${imageIdentifier}\\|${IMAGE_RESOLUTION}](${image.url})`;
    }).join(" ");
}
