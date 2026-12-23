/**
 * Gallery Plugin (`anp-08-gallery`)
 *
 * Collects, caches, lists, exports, and interactively views images embedded
 * across Amplenote notes using existing image URLs without duplicating media.
 *
 * Exports:
 * - `appOption`: `Viewer! (Full Screen)`, `List!`, `Download!`
 * - `noteOption`: `Open Images in Gallery`
 * - `renderEmbed`: Cache-first interactive HTML gallery embed
 * - `onEmbedCall`: RPC bridge (`refresh`, `clearCache`, `openNote`)
 */
import {
    listGallery,
    downloadGallery,
    openGalleryFullScreen,
    openNoteGalleryFullScreen,
    renderGalleryEmbed,
    handleEmbedCall,
} from "./lib/features/index.js";

export default {
    appOption: {
        "Viewer! (Full Screen)": openGalleryFullScreen,
        "List!": listGallery,
        "Download!": downloadGallery,
    },
    noteOption: {
        "Open Images in Gallery": {
            check: async () => true,
            run: openNoteGalleryFullScreen,
        },
    },
    renderEmbed: renderGalleryEmbed,
    onEmbedCall: handleEmbedCall,
};
