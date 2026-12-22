const STYLES = {
    bgStart: "#89f7fe",
    bgEnd: "#66a6ff",
    accent: "#0056b3",
    accentText: "#ffffff",
    footerText: "#000000",
    footerLink: "#ffeb3b",
    shadow: "rgba(0, 0, 0, 0.2)",
};

/**
 * Build the standalone UIkit HTML gallery document from a serialized JSON array.
 * Used by both Download! (HTML export) and renderEmbed (in-note viewer).
 * @param {string} jsonTemplate - JSON.stringify'd array of { href, src, caption, alt, tags }
 * @returns {string}
 */
export function buildGalleryHtml(jsonTemplate) {
    // Prevent </script> breakout and unsafe HTML/JS line separators when embedding JSON in <script>
    const safeJsonTemplate = String(jsonTemplate)
        .replace(/</g, "\\u003c")
        .replace(/>/g, "\\u003e")
        .replace(/&/g, "\\u0026")
        .replace(/\u2028/g, "\\u2028")
        .replace(/\u2029/g, "\\u2029");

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
