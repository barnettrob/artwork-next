import { getAllArtwork, getAllArtworkByCategory, getPlayArtworkOrder } from "./api";
import { orderArtworkContent } from "./orderArtworkContent";

export type ArtworkFeed = "play" | "visual-development";

export async function getArtworkFeedPage(
    feed: ArtworkFeed,
    offset: number,
    limit: number
) {
    let artwork;

    if (feed === "play") {
        const [allArtwork, playArtworkOrder] = await Promise.all([
            getAllArtwork(),
            getPlayArtworkOrder(),
        ]);
        const order: string[] = [];

        if (Array.isArray(playArtworkOrder)) {
            for (const element of playArtworkOrder) {
                const items = element?.orderCollection?.items;
                if (!Array.isArray(items)) {
                    continue;
                }

                for (const item of items) {
                    if (typeof item?.title === "string") {
                        order.push(item.title);
                    }
                }
            }
        }

        artwork = orderArtworkContent(Array.isArray(allArtwork) ? allArtwork : [], order);
    } else {
        const categoryArtwork = await getAllArtworkByCategory("Visual Development");
        artwork = Array.isArray(categoryArtwork) ? categoryArtwork : [];
    }

    return {
        items: artwork.slice(offset, offset + limit),
        total: artwork.length,
    };
}
