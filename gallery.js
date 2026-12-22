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
