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
    return text.replace(/[*_~`![\]()+\-.#@={}^]/g, "").trim();
}

/**
 * Extract image URLs and captions from note content.
 * @param {string} noteContent
 * @param {boolean} allImages
 * @param {string} [defaultCaption=""]
 * @returns {Array<{ url: string, caption: string }>}
 */
export function extractImagesFromContent(noteContent, allImages, defaultCaption = "") {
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

/**
 * Extract headers (H1–H3) and associate images with each header based on position.
 * @param {string} noteContent
 * @param {boolean} allImages
 * @returns {{ headers: Array<{ text: string, position?: number }>, headerImages: Record<string, Array<{ url: string, caption: string }>> }}
 */
export function extractHeaderImages(noteContent, allImages) {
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

    // Extract images and categorize them based on their position relative to headers
    let currentIndex = 0;
    let currentHeaderName = "defaultHeader";
    const firstHeaderPosition = headers.length > 0 ? headers[0].position : Infinity;

    while ((matches = markdownImagePattern.exec(noteContent)) !== null) {
        const url = matches[1];
        const caption = matches[2] ? matches[2].trim() : '';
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
