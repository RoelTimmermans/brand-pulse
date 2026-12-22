import { NextResponse } from "next/server";
import { analyzeReviewsDeterministic } from "@/lib/analysis/deterministic";
import { enhanceReportWithAi, resolveApiKey } from "@/lib/analysis/llm";
import type { AiProvider, ReportLanguage, ReviewItem } from "@/lib/types";

interface AnalyzeRequestBody {
  brandName?: string;
  sourceLabel?: string;
  reviews?: ReviewItem[];
  language?: ReportLanguage;
  provider?: AiProvider;
  apiKey?: string;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as AnalyzeRequestBody;
    const rawReviews = Array.isArray(body.reviews) ? body.reviews : [];

    const reviews: ReviewItem[] = rawReviews
      .filter((r) => r && typeof r.text === "string" && r.text.trim().length > 0)
      .slice(0, 500)
      .map((r, idx) => ({
        id: typeof r.id === "string" && r.id ? r.id : `rev-${idx + 1}`,
        author: typeof r.author === "string" ? r.author.trim().slice(0, 120) : undefined,
        title: typeof r.title === "string" ? r.title.trim().slice(0, 240) : undefined,
        text: r.text.trim().slice(0, 3000),
        rating:
          typeof r.rating === "number" && r.rating >= 1 && r.rating <= 5
            ? Math.round(r.rating)
            : undefined,
        date: typeof r.date === "string" ? r.date.slice(0, 10) : undefined,
        source: r.source ?? "paste",
        url: typeof r.url === "string" ? r.url : undefined,
      }));

    if (reviews.length === 0) {
      return NextResponse.json(
        { error: "Add at least one review before running an analysis." },
        { status: 400 }
      );
    }

    const brandName = (body.brandName ?? "Selected Brand").trim().slice(0, 100) || "Selected Brand";
    const sourceLabel = (body.sourceLabel ?? "Uploaded reviews").trim().slice(0, 140);
    const language: ReportLanguage = body.language === "nl" ? "nl" : "en";
    const provider: AiProvider =
      body.provider === "gemini" || body.provider === "openai" || body.provider === "anthropic"
        ? body.provider
        : "none";

    const baseReport = analyzeReviewsDeterministic({
      brandName,
      sourceLabel,
      reviews,
      language,
    });

    if (provider === "none") {
      return NextResponse.json({ report: baseReport });
    }

    const apiKey = resolveApiKey(provider, body.apiKey);
    if (!apiKey) {
      return NextResponse.json(
        {
          error: `No API key provided for ${provider}. Paste a key in the UI, configure ${provider.toUpperCase()}_API_KEY, or switch to Local Deterministic mode (100% free).`,
        },
        { status: 400 }
      );
    }

    const enhanced = await enhanceReportWithAi({
      baseReport,
      provider,
      apiKey,
    });

    return NextResponse.json({ report: enhanced });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Analysis failed.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
