import {
    listGallery,
    downloadGallery,
    viewerGallery,
    renderGalleryEmbed,
} from "./lib/features/index.js";

export default {
    appOption: {
        "List!": listGallery,
        "Download!": downloadGallery,
        "Viewer!": viewerGallery,
    },
    renderEmbed: renderGalleryEmbed,
};
