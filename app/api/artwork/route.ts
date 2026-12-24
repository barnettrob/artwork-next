import { NextRequest, NextResponse } from "next/server";
import { getArtworkFeedPage } from "@/app/lib/artworkFeed";
import { ARTWORK_PAGE_SIZE } from "@/app/lib/scrollPagination";

export async function GET(request: NextRequest) {
    const feed = request.nextUrl.searchParams.get("feed");
    const offsetValue = request.nextUrl.searchParams.get("offset");
    const offset = Number(offsetValue);

    if (
        (feed !== "play" && feed !== "visual-development") ||
        offsetValue === null ||
        !Number.isSafeInteger(offset) ||
        offset < 0
    ) {
        return NextResponse.json({ error: "Invalid artwork page request." }, { status: 400 });
    }

    const page = await getArtworkFeedPage(feed, offset, ARTWORK_PAGE_SIZE);

    return NextResponse.json({
        ...page,
        hasMore: offset + page.items.length < page.total,
    });
}
