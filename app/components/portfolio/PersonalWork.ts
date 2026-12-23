import { getAllArtwork, getPlayArtworkOrder } from "@/app/lib/api";
import { orderArtworkContent } from "@/app/lib/orderArtworkContent";

const PersonalWork = async () => {
  const [images, playArtworkOrderObj] = await Promise.all([
    getAllArtwork(),
    getPlayArtworkOrder(),
  ]);

  const order: string[] = [];
  if (Array.isArray(playArtworkOrderObj)) {
    for (const element of playArtworkOrderObj) {
      if (!element || typeof element !== "object") {
        continue;
      }

      const items = element.orderCollection?.items;
      if (!Array.isArray(items)) {
        continue;
      }

      for (const item of items) {
        if (item && typeof item === "object" && typeof item.title === "string") {
          order.push(item.title);
        }
      }
    }
  }

  // Order content based on order array
  const orderedContent = orderArtworkContent(images, order);

  return orderedContent;
}

export default PersonalWork;