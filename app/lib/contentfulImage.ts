/**
 * Returns a resized, compressed version of a Contentful image URL using the
 * Contentful Images API. Used for <video poster> images, which don't go through
 * next/image and would otherwise download the full-size original upload.
 * Non-Contentful URLs (e.g. local defaults) and URLs that already carry
 * query parameters are returned unchanged.
 */
export const optimizeContentfulImageUrl = (
    url: string | null | undefined,
    width = 1080,
    originalWidth?: number | null,
    quality = 75
) => {
    if (!url) {
        return "";
    }

    try {
        const parsedUrl = new URL(url.startsWith("//") ? `https:${url}` : url);
        if (parsedUrl.hostname !== "images.ctfassets.net" || parsedUrl.search !== "") {
            return url;
        }

        // Never ask Contentful to upscale beyond the original upload.
        const targetWidth = originalWidth && originalWidth > 0 ? Math.min(width, originalWidth) : width;
        parsedUrl.searchParams.set("w", String(Math.round(targetWidth)));
        parsedUrl.searchParams.set("q", String(quality));
        parsedUrl.searchParams.set("fm", "webp");
        return parsedUrl.toString();
    } catch {
        return url;
    }
};
