import { NextRequest, NextResponse } from "next/server";
import { getVisualDevelopmentPage } from "@/app/lib/api";
import { VISUAL_DEVELOPMENT_PAGE_SIZE } from "@/app/lib/scrollPagination";

export async function GET(request: NextRequest) {
    const slug = request.nextUrl.searchParams.get("slug");
    const offsetValue = request.nextUrl.searchParams.get("offset");
    const offset = Number(offsetValue);

    if (!slug || offsetValue === null || !Number.isSafeInteger(offset) || offset < 0) {
        return NextResponse.json({ error: "Invalid visual development page request." }, { status: 400 });
    }

    const page = await getVisualDevelopmentPage(slug, offset, VISUAL_DEVELOPMENT_PAGE_SIZE);
    if (!page || !Array.isArray(page.items) || typeof page.total !== "number") {
        return NextResponse.json({ error: "Visual development content could not be loaded." }, { status: 502 });
    }

    return NextResponse.json({
        items: page.items,
        total: page.total,
        hasMore: offset + page.items.length < page.total,
    });
}
