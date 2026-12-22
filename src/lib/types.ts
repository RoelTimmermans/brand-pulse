export type ReviewSource =
  | "trustpilot"
  | "appstore"
  | "reddit"
  | "csv"
  | "json"
  | "paste"
  | "demo";

export type SentimentLabel = "positive" | "neutral" | "negative";

export type AiProvider = "none" | "gemini" | "openai" | "anthropic";

export type ReportLanguage = "en" | "nl";

export interface ReviewItem {
  id: string;
  author?: string;
  title?: string;
  text: string;
  rating?: number; // 1 to 5
  date?: string; // ISO date string YYYY-MM-DD when available
  source: ReviewSource;
  url?: string;
}

export interface AnalyzedReview extends ReviewItem {
  sentiment: SentimentLabel;
  sentimentScore: number; // -1 to 1
  themes: string[];
}

export interface ThemeBreakdown {
  id: string;
  name: string;
  mentions: number;
  positive: number;
  neutral: number;
  negative: number;
  averageRating: number | null;
  sentimentBalance: number; // -100 to 100
}

export interface TopItem {
  title: string;
  theme: string;
  evidenceCount: number;
  summary: string;
  quote: string;
  quoteAuthor?: string;
  marketingAngle: string;
}

export interface TipItem {
  title: string;
  theme: string;
  severity: "high" | "medium" | "low";
  evidenceCount: number;
  summary: string;
  quote: string;
  quoteAuthor?: string;
  recommendedAction: string;
}

export interface BrandPerception {
  headline: string;
  summary: string;
  perceivedStrengths: string[];
  perceivedRisks: string[];
  promiseVsReality: string;
  keyWords: { word: string; count: number }[];
}

export interface TimelinePoint {
  period: string; // YYYY-MM
  count: number;
  averageRating: number | null;
  positiveShare: number; // 0 to 100
}

export interface AnalysisReport {
  brandName: string;
  sourceLabel: string;
  analyzedAt: string;
  mode: "deterministic" | "ai-enhanced";
  provider?: Exclude<AiProvider, "none">;
  language: ReportLanguage;
  stats: {
    totalReviews: number;
    ratedReviews: number;
    averageRating: number | null;
    ratingDistribution: Record<1 | 2 | 3 | 4 | 5, number>;
    sentimentCounts: {
      positive: number;
      neutral: number;
      negative: number;
    };
    sentimentPercentages: {
      positive: number;
      neutral: number;
      negative: number;
    };
    netSentimentScore: number; // -100 to 100
  };
  perception: BrandPerception;
  themes: ThemeBreakdown[];
  tops: TopItem[];
  tips: TipItem[];
  timeline: TimelinePoint[];
  reviews: AnalyzedReview[];
}

export interface AppStoreSearchHit {
  appId: string;
  name: string;
  developer: string;
  rating: number | null;
  reviewCount: number | null;
  iconUrl?: string;
}
