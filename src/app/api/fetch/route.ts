import { NextResponse } from "next/server";
import { fetchAppStoreReviews, searchAppStore } from "@/lib/sources/appstore";
import { fetchRedditMentions } from "@/lib/sources/reddit";
import { fetchTrustpilotReviews } from "@/lib/sources/trustpilot";

interface FetchRequestBody {
  source?: "trustpilot" | "appstore" | "appstore-search" | "reddit";
  query?: string;
  country?: string;
  pages?: number;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as FetchRequestBody;
    const source = body.source;
    const query = typeof body.query === "string" ? body.query.trim() : "";

    if (!source || !query) {
      return NextResponse.json(
        { error: "Provide both a source and a query or domain." },
        { status: 400 }
      );
    }

    if (source === "trustpilot") {
      const result = await fetchTrustpilotReviews(query, body.pages ?? 3);
      return NextResponse.json({
        brandName: result.brandName,
        sourceLabel: `Trustpilot (${result.domain})`,
        reviews: result.reviews,
      });
    }

    if (source === "appstore-search") {
      const hits = await searchAppStore(query, body.country ?? "us");
      return NextResponse.json({ hits });
    }

    if (source === "appstore") {
      const country = body.country ?? "us";
      const result = await fetchAppStoreReviews(query, country, body.pages ?? 2);
      return NextResponse.json({
        brandName: `App ${result.appId}`,
        sourceLabel: `Apple App Store (${country.toUpperCase()} / ${result.appId})`,
        reviews: result.reviews,
      });
    }

    if (source === "reddit") {
      const result = await fetchRedditMentions(query, 40);
      return NextResponse.json({
        brandName: result.brandName,
        sourceLabel: `Reddit public search ("${result.brandName}")`,
        reviews: result.reviews,
      });
    }

    return NextResponse.json({ error: "Unsupported review source." }, { status: 400 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to fetch reviews.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
