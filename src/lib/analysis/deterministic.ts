import type {
  AnalysisReport,
  AnalyzedReview,
  BrandPerception,
  ReportLanguage,
  ReviewItem,
  SentimentLabel,
  ThemeBreakdown,
  TimelinePoint,
  TipItem,
  TopItem,
} from "../types";

interface ThemeRule {
  id: string;
  nameEn: string;
  nameNl: string;
  keywords: string[];
  marketingAngleEn: string;
  marketingAngleNl: string;
  actionEn: string;
  actionNl: string;
}

const THEME_RULES: ThemeRule[] = [
  {
    id: "product-quality",
    nameEn: "Product & Quality",
    nameNl: "Product & Kwaliteit",
    keywords: [
      "quality", "taste", "tastes", "flavor", "flavour", "fresh", "roast", "beans", "product",
      "material", "durable", "broken", "defect", "wrong", "grind", "selection", "assortment",
      "kwaliteit", "smaak", "lekker", "heerlijk", "vers", "product", "kapot", "verkeerde",
      "jaargang", "selectie", "assortiment", "wijnen", "wijn", "fles", "flessen", "proefpakket",
      "crema", "aroma", "origin", "vintage", "reliability", "reliable",
    ],
    marketingAngleEn: "Lead product pages and paid social with specific quality proof and verbatim customer phrasing.",
    marketingAngleNl: "Gebruik concrete kwaliteitsdetails en letterlijke klantquotes bovenaan productpagina's en in ads.",
    actionEn: "Audit quality control and fulfillment accuracy on the most cited product issues.",
    actionNl: "Controleer kwaliteitscontrole en orderpicking op de meest genoemde productfouten.",
  },
  {
    id: "delivery-shipping",
    nameEn: "Delivery & Shipping",
    nameNl: "Bezorging & Verzending",
    keywords: [
      "delivery", "shipping", "shipped", "dispatch", "tracking", "late", "delay", "delayed",
      "arrived", "carrier", "courier", "days", "mailbox", "post", "fast delivery",
      "bezorging", "bezorgd", "bezorger", "verzending", "vertraagd", "tijdvak", "pakket",
      "volgende dag", "snel geleverd", "track", "onderweg",
    ],
    marketingAngleEn: "Highlight reliable delivery speed right next to the checkout CTA to remove purchase hesitation.",
    marketingAngleNl: "Benoem betrouwbare levertijd direct naast de bestelknop om twijfel weg te nemen.",
    actionEn: "Fix broken tracking notifications and set clearer delivery expectations at checkout.",
    actionNl: "Verbeter track-and-trace meldingen en communiceer levertijden helderder in de checkout.",
  },
  {
    id: "customer-service",
    nameEn: "Customer Service",
    nameNl: "Klantenservice",
    keywords: [
      "support", "service", "reply", "response", "email", "emails", "chat", "whatsapp",
      "refund", "replacement", "helpful", "rude", "ignored", "waiting", "contact",
      "klantenservice", "reactie", "bericht", "oplossing", "mail", "advies", "geholpen",
    ],
    marketingAngleEn: "Showcase real human support speed as a trust signal on FAQ and checkout pages.",
    marketingAngleNl: "Laat snelle, persoonlijke service zien als vertrouwenssignaal op de checkout- en servicepagina.",
    actionEn: "Lower first-response time and resolve damaged or wrong-item tickets in a single reply.",
    actionNl: "Verkort de eerste reactietijd en los foutleveringen of breuk direct in een reactie op.",
  },
  {
    id: "pricing-value",
    nameEn: "Pricing & Value",
    nameNl: "Prijs & Waarde",
    keywords: [
      "price", "pricing", "pricey", "expensive", "cheap", "cheaper", "worth", "value",
      "fee", "shipping fee", "threshold", "cost", "euro", "discount", "renew",
      "prijs", "prijzig", "duur", "verzendkosten", "gratis verzending", "waarde",
      "korting", "kortingen", "bedrag", "geld",
    ],
    marketingAngleEn: "Frame price against quality and longevity rather than competing on discounts.",
    marketingAngleNl: "Positioneer de prijs rondom kwaliteit en resultaat in plaats van kortingsacties.",
    actionEn: "Review free-shipping thresholds and clarify value per unit or starter bundles.",
    actionNl: "Herzie de drempel voor gratis verzending en maak de waarde per eenheid of instapbundel duidelijker.",
  },
  {
    id: "ux-account",
    nameEn: "Website, App & Account",
    nameNl: "Website, App & Account",
    keywords: [
      "website", "site", "app", "mobile", "checkout", "filter", "filters", "search",
      "account", "subscription", "pause", "cancel", "button", "clunky", "login", "bug", "crash",
      "mobiel", "zoekfunctie", "bestellen", "opnieuw bestellen", "klikken", "abonnement", "pauzeren",
    ],
    marketingAngleEn: "Use the smooth discovery and ordering flow as a conversion hook for first-time buyers.",
    marketingAngleNl: "Benut het makkelijke kiezen en bestellen als drempelverlager voor nieuwe klanten.",
    actionEn: "Simplify self-service account actions (pausing subscriptions, reordering, mobile navigation).",
    actionNl: "Maak zelfbediening in het account eenvoudiger (opnieuw bestellen, abonnement pauzeren, zoeken op mobiel).",
  },
  {
    id: "packaging",
    nameEn: "Packaging & Unboxing",
    nameNl: "Verpakking & Presentatie",
    keywords: [
      "packaging", "box", "bag", "bags", "pouch", "valve", "crushed", "squashed", "damaged",
      "gift", "gifting", "compostable", "sustainable", "card", "brew guide",
      "verpakking", "doos", "wijndoos", "ingepakt", "cadeau", "kaartje", "gesneuveld",
    ],
    marketingAngleEn: "Feature unboxing details and sustainable packaging in retention emails and gift campaigns.",
    marketingAngleNl: "Toon de verzorgde verpakking in cadeau-campagnes en social ads.",
    actionEn: "Reinforce outer shipping cartons so orders arrive gift-ready even in wet transit.",
    actionNl: "Verstevig de verzenddozen zodat pakketten zonder schade en cadeauwaardig aankomen.",
  },
];

const POSITIVE_WORDS = new Set([
  "great", "excellent", "amazing", "awesome", "love", "loved", "best", "fresh", "fast",
  "smooth", "clean", "reliable", "helpful", "thoughtful", "worth", "favorite", "favourite",
  "rich", "bright", "super", "recommend", "recommended", "happy", "perfect", "spot",
  "top", "topselectie", "snel", "snelle", "heerlijk", "heerlijke", "fijn", "fijne",
  "prachtige", "stevige", "netjes", "duidelijke", "makkelijk", "eerlijk", "betrouwbare",
  "uitstekend", "handig", "verzorgd", "favoriete", "aanraders", "goede", "prima", "raak",
]);

const NEGATIVE_WORDS = new Set([
  "bad", "terrible", "awful", "worst", "slow", "late", "delay", "delayed", "broken",
  "wrong", "crushed", "squashed", "torn", "damaged", "hard", "difficult", "clunky",
  "expensive", "pricey", "hesitate", "zero", "never", "rude", "ignored", "404",
  "charged", "embarrassing", "disappointed", "missing", "bug", "crash", "crashes",
  "slecht", "traag", "vertraagd", "vervelend", "verkeerde", "kapot", "kapotte",
  "gesneuveld", "jammer", "lastig", "duur", "hoge", "teleurgesteld", "niet", "geen",
  "pas", "te veel", "onduidelijk",
]);

const STOP_WORDS = new Set([
  // English
  "the", "and", "for", "that", "this", "with", "have", "from", "they", "your", "were",
  "been", "their", "what", "when", "where", "which", "while", "about", "after", "again",
  "also", "because", "could", "would", "should", "there", "these", "those", "very",
  "just", "only", "still", "into", "over", "more", "most", "some", "than", "then",
  "them", "really", "actually", "every", "once", "here", "even", "much", "well",
  "first", "second", "third", "time", "days", "three", "four", "five",
  // Dutch
  "een", "het", "van", "dat", "met", "voor", "maar", "niet", "zijn", "ook", "naar",
  "bij", "uit", "nog", "wel", "dan", "als", "wat", "was", "heb", "heeft", "had",
  "mijn", "je", "ik", "we", "ze", "dit", "die", "deze", "waar", "toch", "alleen",
  "meer", "weer", "twee", "vier", "zes", "keer", "echt", "hele", "heel", "elke",
  "door", "over", "zonder", "vanaf", "binnen", "onder", "tussen", "waardoor", "pas",
]);

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s'-]/gu, " ")
    .split(/\s+/)
    .filter((token) => token.length >= 3);
}

function scoreReview(review: ReviewItem): { sentiment: SentimentLabel; score: number } {
  const tokens = tokenize(`${review.title ?? ""} ${review.text}`);
  let pos = 0;
  let neg = 0;
  for (const token of tokens) {
    if (POSITIVE_WORDS.has(token)) pos += 1;
    if (NEGATIVE_WORDS.has(token)) neg += 1;
  }

  const lexicalScore = pos + neg > 0 ? (pos - neg) / (pos + neg) : 0;

  // Rating is the strongest ground truth when present; lexical score breaks ties on 3-star or unrated items.
  if (typeof review.rating === "number") {
    const ratingScore = (review.rating - 3) / 2; // -1 to 1
    const combined = Number((ratingScore * 0.75 + lexicalScore * 0.25).toFixed(2));
    if (review.rating >= 4) return { sentiment: "positive", score: Math.max(0.25, combined) };
    if (review.rating <= 2) return { sentiment: "negative", score: Math.min(-0.25, combined) };
    if (combined >= 0.25) return { sentiment: "positive", score: combined };
    if (combined <= -0.25) return { sentiment: "negative", score: combined };
    return { sentiment: "neutral", score: combined };
  }

  const score = Number(lexicalScore.toFixed(2));
  if (score >= 0.2) return { sentiment: "positive", score };
  if (score <= -0.2) return { sentiment: "negative", score };
  return { sentiment: "neutral", score };
}

function detectThemes(review: ReviewItem, language: ReportLanguage): string[] {
  const haystack = `${review.title ?? ""} ${review.text}`.toLowerCase();
  const matched: string[] = [];

  for (const rule of THEME_RULES) {
    const hit = rule.keywords.some((kw) => haystack.includes(kw));
    if (hit) {
      matched.push(language === "nl" ? rule.nameNl : rule.nameEn);
    }
  }

  if (matched.length === 0) {
    matched.push(language === "nl" ? "Algemene ervaring" : "General Experience");
  }
  return matched;
}

function extractKeyWords(reviews: AnalyzedReview[]): { word: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const review of reviews) {
    const uniqueTokens = new Set(tokenize(`${review.title ?? ""} ${review.text}`));
    for (const token of uniqueTokens) {
      if (STOP_WORDS.has(token) || /^\d+$/.test(token)) continue;
      counts.set(token, (counts.get(token) ?? 0) + 1);
    }
  }
  return [...counts.entries()]
    .filter(([, count]) => count >= 2)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 12)
    .map(([word, count]) => ({ word, count }));
}

function buildTimeline(reviews: AnalyzedReview[]): TimelinePoint[] {
  const buckets = new Map<string, AnalyzedReview[]>();
  for (const review of reviews) {
    if (!review.date || review.date.length < 7) continue;
    const period = review.date.slice(0, 7);
    const list = buckets.get(period) ?? [];
    list.push(review);
    buckets.set(period, list);
  }

  return [...buckets.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([period, items]) => {
      const rated = items.filter((r) => typeof r.rating === "number");
      const avg =
        rated.length > 0
          ? Number((rated.reduce((sum, r) => sum + (r.rating ?? 0), 0) / rated.length).toFixed(2))
          : null;
      const positiveShare = Math.round(
        (items.filter((r) => r.sentiment === "positive").length / items.length) * 100
      );
      return { period, count: items.length, averageRating: avg, positiveShare };
    });
}

function shortenQuote(text: string, maxLen = 200): string {
  const cleaned = text.replace(/\s+/g, " ").trim();
  if (cleaned.length <= maxLen) return cleaned;
  return `${cleaned.slice(0, maxLen - 1).trimEnd()}...`;
}

export function analyzeReviewsDeterministic(params: {
  brandName: string;
  sourceLabel: string;
  reviews: ReviewItem[];
  language?: ReportLanguage;
}): AnalysisReport {
  const language: ReportLanguage = params.language ?? "en";
  const analyzed: AnalyzedReview[] = params.reviews.map((item) => {
    const { sentiment, score } = scoreReview(item);
    const themes = detectThemes(item, language);
    return {
      ...item,
      sentiment,
      sentimentScore: score,
      themes,
    };
  });

  const total = analyzed.length;
  const ratingDistribution: Record<1 | 2 | 3 | 4 | 5, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  let ratingSum = 0;
  let ratedCount = 0;

  let positive = 0;
  let neutral = 0;
  let negative = 0;

  for (const r of analyzed) {
    if (typeof r.rating === "number" && r.rating >= 1 && r.rating <= 5) {
      const star = Math.round(r.rating) as 1 | 2 | 3 | 4 | 5;
      ratingDistribution[star] += 1;
      ratingSum += star;
      ratedCount += 1;
    }
    if (r.sentiment === "positive") positive += 1;
    else if (r.sentiment === "negative") negative += 1;
    else neutral += 1;
  }

  const averageRating = ratedCount > 0 ? Number((ratingSum / ratedCount).toFixed(2)) : null;
  const posPct = total > 0 ? Math.round((positive / total) * 100) : 0;
  const negPct = total > 0 ? Math.round((negative / total) * 100) : 0;
  const neuPct = Math.max(0, 100 - posPct - negPct);
  const netSentimentScore = posPct - negPct;

  // Theme aggregation
  const themeMap = new Map<string, AnalyzedReview[]>();
  for (const r of analyzed) {
    for (const theme of r.themes) {
      const list = themeMap.get(theme) ?? [];
      list.push(r);
      themeMap.set(theme, list);
    }
  }

  const themes: ThemeBreakdown[] = [...themeMap.entries()]
    .map(([name, items]) => {
      const rule = THEME_RULES.find((t) => t.nameEn === name || t.nameNl === name);
      const tPos = items.filter((i) => i.sentiment === "positive").length;
      const tNeu = items.filter((i) => i.sentiment === "neutral").length;
      const tNeg = items.filter((i) => i.sentiment === "negative").length;
      const rated = items.filter((i) => typeof i.rating === "number");
      const avg =
        rated.length > 0
          ? Number((rated.reduce((s, i) => s + (i.rating ?? 0), 0) / rated.length).toFixed(2))
          : null;
      const balance = Math.round(((tPos - tNeg) / items.length) * 100);
      return {
        id: rule?.id ?? "general",
        name,
        mentions: items.length,
        positive: tPos,
        neutral: tNeu,
        negative: tNeg,
        averageRating: avg,
        sentimentBalance: balance,
      };
    })
    .sort((a, b) => b.mentions - a.mentions);

  // Build Tops (strongest themes with positive evidence)
  const tops: TopItem[] = themes
    .filter((t) => t.positive > 0)
    .sort((a, b) => b.positive - a.positive || b.sentimentBalance - a.sentimentBalance)
    .slice(0, 4)
    .map((theme) => {
      const rule = THEME_RULES.find((r) => r.id === theme.id);
      const matchingPos = analyzed
        .filter((r) => r.sentiment === "positive" && r.themes.includes(theme.name))
        .sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0) || b.text.length - a.text.length);
      const sample = matchingPos[0];

      return {
        title: theme.name,
        theme: theme.name,
        evidenceCount: theme.positive,
        summary:
          language === "nl"
            ? `${theme.positive} van de ${theme.mentions} vermeldingen over ${theme.name.toLowerCase()} zijn positief (${Math.round(
                (theme.positive / theme.mentions) * 100
              )}%).`
            : `${theme.positive} of ${theme.mentions} mentions of ${theme.name.toLowerCase()} are positive (${Math.round(
                (theme.positive / theme.mentions) * 100
              )}%).`,
        quote: sample ? shortenQuote(sample.text) : "",
        quoteAuthor: sample?.author,
        marketingAngle:
          language === "nl"
            ? rule?.marketingAngleNl ?? "Gebruik deze klantquotes als sociaal bewijs op je landingspagina's."
            : rule?.marketingAngleEn ?? "Use these customer quotes as social proof on landing pages.",
      };
    });

  // Build Tips (themes with negative friction, sorted by negative count)
  const tips: TipItem[] = themes
    .filter((t) => t.negative > 0)
    .sort((a, b) => b.negative - a.negative || a.sentimentBalance - b.sentimentBalance)
    .slice(0, 4)
    .map((theme) => {
      const rule = THEME_RULES.find((r) => r.id === theme.id);
      const matchingNeg = analyzed
        .filter((r) => r.sentiment === "negative" && r.themes.includes(theme.name))
        .sort((a, b) => (a.rating ?? 3) - (b.rating ?? 3) || b.text.length - a.text.length);
      const sample = matchingNeg[0];
      const negRatio = theme.negative / total;
      const severity: TipItem["severity"] =
        theme.negative >= 3 || negRatio >= 0.2
          ? "high"
          : theme.negative >= 2 || negRatio >= 0.1
            ? "medium"
            : "low";

      return {
        title: theme.name,
        theme: theme.name,
        severity,
        evidenceCount: theme.negative,
        summary:
          language === "nl"
            ? `${theme.negative} negatieve reviews wijzen op frictie rond ${theme.name.toLowerCase()}.`
            : `${theme.negative} negative reviews point to recurring friction around ${theme.name.toLowerCase()}.`,
        quote: sample ? shortenQuote(sample.text) : "",
        quoteAuthor: sample?.author,
        recommendedAction:
          language === "nl"
            ? rule?.actionNl ?? "Onderzoek de oorzaak van deze klachten en stel een directe verbeteractie op."
            : rule?.actionEn ?? "Investigate root causes behind these complaints and ship a targeted fix.",
      };
    });

  const topStrengthNames = tops.slice(0, 3).map((t) => t.theme);
  const topRiskNames = tips.slice(0, 3).map((t) => t.theme);

  const headline =
    language === "nl"
      ? netSentimentScore >= 40
        ? `Sterke merkperceptie met gerichte groeikansen`
        : netSentimentScore >= 10
          ? `Overwegend positief, maar zichtbare operationele frictie`
          : `Gemengde tot kritische merkperceptie vraagt directe focus`
      : netSentimentScore >= 40
        ? `Strong brand perception with clear levers to scale`
        : netSentimentScore >= 10
          ? `Mostly positive reception, held back by operational friction`
          : `Mixed to critical brand perception requires immediate attention`;

  const summary =
    language === "nl"
      ? `Op basis van ${total} geanalyseerde reviews scoort ${params.brandName} ${posPct}% positief en ${negPct}% negatief${
          averageRating !== null ? ` (gemiddeld ${averageRating}/5)` : ""
        }. Klanten waarderen vooral ${topStrengthNames.join(", ") || "de kernkwaliteit"}, terwijl klachten zich concentreren rond ${
          topRiskNames.join(", ") || "losse incidenten"
        }.`
      : `Across ${total} analyzed reviews, ${params.brandName} trends ${posPct}% positive and ${negPct}% negative${
          averageRating !== null ? ` (${averageRating}/5 average rating)` : ""
        }. Customers most consistently praise ${topStrengthNames.join(", ") || "core quality"}, while friction concentrates around ${
          topRiskNames.join(", ") || "isolated issues"
        }.`;

  const promiseVsReality =
    language === "nl"
      ? topRiskNames.length > 0 && topStrengthNames.length > 0
        ? `De kernbelofte rond ${topStrengthNames[0].toLowerCase()} wordt waargemaakt, maar de klantervaring lekt vertrouwen weg bij ${topRiskNames[0].toLowerCase()}.`
        : `De reviews tonen een consistent beeld zonder grote kloof tussen verwachting en praktijk.`
      : topRiskNames.length > 0 && topStrengthNames.length > 0
        ? `The core brand promise around ${topStrengthNames[0].toLowerCase()} holds up well, but trust leaks during ${topRiskNames[0].toLowerCase()}.`
        : `Reviews indicate consistent alignment between brand promise and day-to-day delivery.`;

  const perception: BrandPerception = {
    headline,
    summary,
    perceivedStrengths: topStrengthNames,
    perceivedRisks: topRiskNames,
    promiseVsReality,
    keyWords: extractKeyWords(analyzed),
  };

  return {
    brandName: params.brandName,
    sourceLabel: params.sourceLabel,
    analyzedAt: new Date().toISOString(),
    mode: "deterministic",
    language,
    stats: {
      totalReviews: total,
      ratedReviews: ratedCount,
      averageRating,
      ratingDistribution,
      sentimentCounts: { positive, neutral, negative },
      sentimentPercentages: { positive: posPct, neutral: neuPct, negative: negPct },
      netSentimentScore,
    },
    perception,
    themes,
    tops,
    tips,
    timeline: buildTimeline(analyzed),
    reviews: analyzed,
  };
}
