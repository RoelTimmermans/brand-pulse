import type {
  AiProvider,
  AnalysisReport,
  BrandPerception,
  ReportLanguage,
  TipItem,
  TopItem,
} from "../types";

interface LlmEnhancementPayload {
  perception: {
    headline: string;
    summary: string;
    perceivedStrengths: string[];
    perceivedRisks: string[];
    promiseVsReality: string;
  };
  tops: TopItem[];
  tips: TipItem[];
}

function buildPrompt(report: AnalysisReport, language: ReportLanguage): string {
  const sampleReviews = report.reviews.slice(0, 60).map((r, idx) => ({
    i: idx + 1,
    rating: r.rating ?? null,
    sentiment: r.sentiment,
    author: r.author ?? null,
    date: r.date ?? null,
    text: `${r.title ? `${r.title}: ` : ""}${r.text}`.slice(0, 320),
  }));

  const langInstruction =
    language === "nl"
      ? "Write all output fields in clear, direct Dutch. Avoid buzzwords, consultant jargon, or em-dashes."
      : "Write all output fields in clear, plain English. Avoid marketing buzzwords or generic filler.";

  return [
    `You are a senior brand & customer insights analyst reviewing real customer feedback for "${report.brandName}".`,
    langInstruction,
    "Base every single claim strictly on the provided reviews and verified metrics. Never invent numbers or quotes.",
    "Return ONLY valid JSON matching this exact shape (no markdown fences, no commentary):",
    JSON.stringify({
      perception: {
        headline: "Short 6-10 word editorial headline",
        summary: "2-3 concrete sentences synthesizing how customers perceive the brand",
        perceivedStrengths: ["3 to 4 crisp brand strengths"],
        perceivedRisks: ["2 to 4 crisp perception risks"],
        promiseVsReality: "1-2 sentences comparing what customers expect vs what happens in practice",
      },
      tops: [
        {
          title: "Short title of strength",
          theme: "Theme name",
          evidenceCount: 3,
          summary: "Concrete explanation of why customers love this",
          quote: "Verbatim short quote from one of the reviews",
          quoteAuthor: "Author name if present or empty string",
          marketingAngle: "Specific way marketing can use this in copy, PDP, or ads",
        },
      ],
      tips: [
        {
          title: "Short title of friction point",
          theme: "Theme name",
          severity: "high | medium | low",
          evidenceCount: 2,
          summary: "Concrete explanation of the recurring issue",
          quote: "Verbatim short quote from a critical review",
          quoteAuthor: "Author name if present or empty string",
          recommendedAction: "Specific operational, UX, or communication fix",
        },
      ],
    }),
    "",
    `Verified metrics (do not contradict): ${JSON.stringify({
      totalReviews: report.stats.totalReviews,
      averageRating: report.stats.averageRating,
      sentimentPercentages: report.stats.sentimentPercentages,
      themes: report.themes.map((t) => ({
        name: t.name,
        mentions: t.mentions,
        positive: t.positive,
        negative: t.negative,
      })),
    })}`,
    "",
    `Reviews (${sampleReviews.length} of ${report.reviews.length}):`,
    JSON.stringify(sampleReviews),
  ].join("\n");
}

function extractJsonObject(raw: string): LlmEnhancementPayload {
  const trimmed = raw.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  const start = trimmed.indexOf("{");
  const end = trimmed.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) {
    throw new Error("AI response did not contain a valid JSON object.");
  }
  return JSON.parse(trimmed.slice(start, end + 1)) as LlmEnhancementPayload;
}

async function callGemini(prompt: string, apiKey: string): Promise<string> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(
    apiKey
  )}`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.2,
        responseMimeType: "application/json",
      },
    }),
    signal: AbortSignal.timeout(30_000),
  });
  if (!res.ok) {
    throw new Error(`Gemini API returned status ${res.status}. Check your API key and quota.`);
  }
  const data = (await res.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error("Gemini API returned an empty response.");
  return text;
}

async function callOpenAi(prompt: string, apiKey: string): Promise<string> {
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: "gpt-4o-mini",
      temperature: 0.2,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: "You return strictly valid JSON with no extra text." },
        { role: "user", content: prompt },
      ],
    }),
    signal: AbortSignal.timeout(30_000),
  });
  if (!res.ok) {
    throw new Error(`OpenAI API returned status ${res.status}. Check your API key and quota.`);
  }
  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const text = data.choices?.[0]?.message?.content;
  if (!text) throw new Error("OpenAI API returned an empty response.");
  return text;
}

async function callAnthropic(prompt: string, apiKey: string): Promise<string> {
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: "claude-3-5-haiku-latest",
      max_tokens: 2048,
      temperature: 0.2,
      messages: [{ role: "user", content: prompt }],
    }),
    signal: AbortSignal.timeout(30_000),
  });
  if (!res.ok) {
    throw new Error(`Anthropic API returned status ${res.status}. Check your API key and quota.`);
  }
  const data = (await res.json()) as {
    content?: Array<{ type?: string; text?: string }>;
  };
  const text = data.content?.find((c) => c.type === "text")?.text;
  if (!text) throw new Error("Anthropic API returned an empty response.");
  return text;
}

export function resolveApiKey(provider: Exclude<AiProvider, "none">, userKey?: string): string | null {
  const trimmed = userKey?.trim();
  if (trimmed) return trimmed;
  if (provider === "gemini") return process.env.GEMINI_API_KEY?.trim() || null;
  if (provider === "openai") return process.env.OPENAI_API_KEY?.trim() || null;
  if (provider === "anthropic") return process.env.ANTHROPIC_API_KEY?.trim() || null;
  return null;
}

export async function enhanceReportWithAi(params: {
  baseReport: AnalysisReport;
  provider: Exclude<AiProvider, "none">;
  apiKey: string;
}): Promise<AnalysisReport> {
  const prompt = buildPrompt(params.baseReport, params.baseReport.language);

  let rawText: string;
  if (params.provider === "gemini") {
    rawText = await callGemini(prompt, params.apiKey);
  } else if (params.provider === "openai") {
    rawText = await callOpenAi(prompt, params.apiKey);
  } else {
    rawText = await callAnthropic(prompt, params.apiKey);
  }

  const parsed = extractJsonObject(rawText);

  const mergedPerception: BrandPerception = {
    headline: parsed.perception?.headline || params.baseReport.perception.headline,
    summary: parsed.perception?.summary || params.baseReport.perception.summary,
    perceivedStrengths:
      Array.isArray(parsed.perception?.perceivedStrengths) && parsed.perception.perceivedStrengths.length > 0
        ? parsed.perception.perceivedStrengths.slice(0, 5)
        : params.baseReport.perception.perceivedStrengths,
    perceivedRisks:
      Array.isArray(parsed.perception?.perceivedRisks) && parsed.perception.perceivedRisks.length > 0
        ? parsed.perception.perceivedRisks.slice(0, 5)
        : params.baseReport.perception.perceivedRisks,
    promiseVsReality: parsed.perception?.promiseVsReality || params.baseReport.perception.promiseVsReality,
    keyWords: params.baseReport.perception.keyWords,
  };

  const validTops =
    Array.isArray(parsed.tops) && parsed.tops.length > 0
      ? parsed.tops.slice(0, 5).map((item) => ({
          title: item.title || "Strength",
          theme: item.theme || "General",
          evidenceCount: Number(item.evidenceCount) || 1,
          summary: item.summary || "",
          quote: item.quote || "",
          quoteAuthor: item.quoteAuthor || undefined,
          marketingAngle: item.marketingAngle || "",
        }))
      : params.baseReport.tops;

  const validTips =
    Array.isArray(parsed.tips) && parsed.tips.length > 0
      ? parsed.tips.slice(0, 5).map((item) => ({
          title: item.title || "Improvement",
          theme: item.theme || "General",
          severity: item.severity === "high" || item.severity === "medium" || item.severity === "low" ? item.severity : "medium",
          evidenceCount: Number(item.evidenceCount) || 1,
          summary: item.summary || "",
          quote: item.quote || "",
          quoteAuthor: item.quoteAuthor || undefined,
          recommendedAction: item.recommendedAction || "",
        }))
      : params.baseReport.tips;

  return {
    ...params.baseReport,
    mode: "ai-enhanced",
    provider: params.provider,
    perception: mergedPerception,
    tops: validTops,
    tips: validTips,
  };
}
