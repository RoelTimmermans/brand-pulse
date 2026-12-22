"use client";

import { useMemo, useState } from "react";
import { reportToMarkdown } from "@/lib/analysis/markdown";
import type { AnalysisReport, SentimentLabel } from "@/lib/types";

interface ReportViewProps {
  report: AnalysisReport;
}

export function ReportView({ report }: ReportViewProps) {
  const [sentimentFilter, setSentimentFilter] = useState<"all" | SentimentLabel>("all");
  const [themeFilter, setThemeFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [copied, setCopied] = useState(false);

  const isNl = report.language === "nl";

  const filteredReviews = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return report.reviews.filter((review) => {
      if (sentimentFilter !== "all" && review.sentiment !== sentimentFilter) return false;
      if (themeFilter !== "all" && !review.themes.includes(themeFilter)) return false;
      if (q) {
        const hay = `${review.title ?? ""} ${review.text} ${review.author ?? ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [report.reviews, sentimentFilter, themeFilter, searchQuery]);

  async function handleCopyMarkdown() {
    const md = reportToMarkdown(report);
    await navigator.clipboard.writeText(md);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function handleDownloadMarkdown() {
    const md = reportToMarkdown(report);
    const slug = report.brandName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "brand";
    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `brand-pulse-${slug}.md`;
    link.click();
    URL.revokeObjectURL(url);
  }

  const maxRatingBucket = Math.max(
    1,
    report.stats.ratingDistribution[5],
    report.stats.ratingDistribution[4],
    report.stats.ratingDistribution[3],
    report.stats.ratingDistribution[2],
    report.stats.ratingDistribution[1]
  );

  return (
    <div className="space-y-8">
      {/* Top Export & Metadata Strip */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[11px] uppercase tracking-[0.06em] px-2.5 py-1 rounded-full bg-[#E1F3FE] text-[#1F6C9F]">
              {report.mode === "ai-enhanced"
                ? `AI Enhanced (${report.provider})`
                : "Deterministic Engine"}
            </span>
            <span className="font-mono text-xs text-[#787774]">
              {report.sourceLabel}
            </span>
          </div>
          <h2 className="font-editorial text-3xl sm:text-4xl text-[#111111] mt-2">
            {report.brandName}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2 no-print">
          <button
            type="button"
            onClick={handleCopyMarkdown}
            className="btn-secondary px-3.5 py-2 text-xs font-medium cursor-pointer"
          >
            {copied ? "Copied Markdown" : "Copy Markdown"}
          </button>
          <button
            type="button"
            onClick={handleDownloadMarkdown}
            className="btn-secondary px-3.5 py-2 text-xs font-medium cursor-pointer"
          >
            Download .md
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="btn-primary px-3.5 py-2 text-xs font-medium cursor-pointer"
          >
            Print / PDF
          </button>
        </div>
      </div>

      {/* Bento Row 1: Brand Perception + KPI Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <article className="card-flat p-6 sm:p-8 lg:col-span-8 flex flex-col justify-between gap-6">
          <div className="space-y-3">
            <p className="font-mono text-xs uppercase tracking-[0.06em] text-[#787774]">
              {isNl ? "Merkperceptie" : "Brand Perception"}
            </p>
            <h3 className="font-editorial text-2xl sm:text-3xl text-[#111111]">
              {report.perception.headline}
            </h3>
            <p className="text-[15px] text-[#2F3437] leading-relaxed">
              {report.perception.summary}
            </p>
          </div>

          <div className="rounded-[6px] bg-[#FBFBFA] border border-[#EAEAEA] p-4">
            <p className="font-mono text-[11px] uppercase tracking-[0.06em] text-[#787774]">
              {isNl ? "Belofte vs. praktijk" : "Promise vs. Reality"}
            </p>
            <p className="text-sm text-[#111111] mt-1">
              {report.perception.promiseVsReality}
            </p>
          </div>

          {report.perception.keyWords.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-mono text-[11px] uppercase tracking-[0.05em] text-[#787774] mr-1">
                {isNl ? "Kernwoorden:" : "Recurring terms:"}
              </span>
              {report.perception.keyWords.slice(0, 10).map((kw) => (
                <span
                  key={kw.word}
                  className="font-mono text-xs px-2.5 py-0.5 rounded-full bg-[#F7F6F3] border border-[#EAEAEA] text-[#2F3437]"
                >
                  {kw.word} <span className="text-[#787774]">({kw.count})</span>
                </span>
              ))}
            </div>
          )}
        </article>

        {/* KPI Bento Stack */}
        <div className="lg:col-span-4 grid grid-cols-2 gap-4">
          <div className="card-flat p-5 flex flex-col justify-between">
            <span className="font-mono text-[11px] uppercase tracking-[0.06em] text-[#787774]">
              {isNl ? "Reviews" : "Reviews"}
            </span>
            <p className="font-mono text-3xl font-medium text-[#111111] mt-3">
              {report.stats.totalReviews}
            </p>
            <span className="text-xs text-[#787774] mt-1">
              {report.stats.ratedReviews} {isNl ? "met sterren" : "with star rating"}
            </span>
          </div>

          <div className="card-flat p-5 flex flex-col justify-between">
            <span className="font-mono text-[11px] uppercase tracking-[0.06em] text-[#787774]">
              {isNl ? "Gemiddelde" : "Avg Rating"}
            </span>
            <p className="font-mono text-3xl font-medium text-[#111111] mt-3">
              {report.stats.averageRating !== null ? report.stats.averageRating.toFixed(1) : "N/A"}
            </p>
            <span className="text-xs text-[#787774] mt-1">
              {report.stats.averageRating !== null ? "out of 5.0" : "unrated source"}
            </span>
          </div>

          <div className="card-flat p-5 flex flex-col justify-between">
            <span className="font-mono text-[11px] uppercase tracking-[0.06em] text-[#787774]">
              {isNl ? "Positief" : "Positive"}
            </span>
            <p className="font-mono text-3xl font-medium text-[#346538] mt-3">
              {report.stats.sentimentPercentages.positive}%
            </p>
            <span className="text-xs text-[#787774] mt-1">
              {report.stats.sentimentCounts.positive} {isNl ? "reviews" : "reviews"}
            </span>
          </div>

          <div className="card-flat p-5 flex flex-col justify-between">
            <span className="font-mono text-[11px] uppercase tracking-[0.06em] text-[#787774]">
              {isNl ? "Negatief" : "Negative"}
            </span>
            <p className="font-mono text-3xl font-medium text-[#9F2F2D] mt-3">
              {report.stats.sentimentPercentages.negative}%
            </p>
            <span className="text-xs text-[#787774] mt-1">
              Net {report.stats.netSentimentScore > 0 ? "+" : ""}
              {report.stats.netSentimentScore}
            </span>
          </div>
        </div>
      </div>

      {/* Bento Row 2: Sentiment Bar + Rating Distribution + Theme Matrix */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="card-flat p-6 lg:col-span-5 space-y-6">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.06em] text-[#787774]">
              {isNl ? "Sentimentverdeling" : "Sentiment Split"}
            </p>
            <div className="mt-3 flex h-3 w-full overflow-hidden rounded-full bg-[#EAEAEA]">
              <div
                style={{ width: `${report.stats.sentimentPercentages.positive}%` }}
                className="bg-[#346538]"
              />
              <div
                style={{ width: `${report.stats.sentimentPercentages.neutral}%` }}
                className="bg-[#D5C38A]"
              />
              <div
                style={{ width: `${report.stats.sentimentPercentages.negative}%` }}
                className="bg-[#9F2F2D]"
              />
            </div>
            <div className="mt-3 flex items-center justify-between text-xs font-mono">
              <span className="text-[#346538]">
                POS {report.stats.sentimentPercentages.positive}%
              </span>
              <span className="text-[#956400]">
                NEU {report.stats.sentimentPercentages.neutral}%
              </span>
              <span className="text-[#9F2F2D]">
                NEG {report.stats.sentimentPercentages.negative}%
              </span>
            </div>
          </div>

          {report.stats.ratedReviews > 0 && (
            <div className="pt-5 border-t border-[#EAEAEA] space-y-2.5">
              <p className="font-mono text-xs uppercase tracking-[0.06em] text-[#787774]">
                {isNl ? "Sterverdeling" : "Star Distribution"}
              </p>
              {([5, 4, 3, 2, 1] as const).map((star) => {
                const count = report.stats.ratingDistribution[star];
                const width = Math.round((count / maxRatingBucket) * 100);
                return (
                  <div key={star} className="flex items-center gap-3 text-xs font-mono">
                    <span className="w-8 text-[#2F3437]">{star}★</span>
                    <div className="flex-1 h-2 rounded-full bg-[#F7F6F3] overflow-hidden">
                      <div
                        style={{ width: `${width}%` }}
                        className="h-full bg-[#111111]"
                      />
                    </div>
                    <span className="w-8 text-right text-[#787774]">{count}</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="card-flat p-6 lg:col-span-7">
          <p className="font-mono text-xs uppercase tracking-[0.06em] text-[#787774]">
            {isNl ? "Thema-analyse" : "Theme Sentiment Matrix"}
          </p>
          <div className="mt-4 divide-y divide-[#EAEAEA]">
            {report.themes.map((theme) => {
              const posW = Math.round((theme.positive / theme.mentions) * 100);
              const negW = Math.round((theme.negative / theme.mentions) * 100);
              return (
                <div
                  key={theme.name}
                  className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#111111]">{theme.name}</p>
                    <p className="font-mono text-xs text-[#787774]">
                      {theme.mentions} {isNl ? "vermeldingen" : "mentions"}
                      {theme.averageRating !== null ? ` · ${theme.averageRating}/5` : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 sm:w-64">
                    <div className="flex-1 flex h-2 rounded-full overflow-hidden bg-[#F7F6F3]">
                      <div style={{ width: `${posW}%` }} className="bg-[#346538]" />
                      <div style={{ width: `${negW}%` }} className="bg-[#9F2F2D]" />
                    </div>
                    <span
                      className={`font-mono text-xs w-12 text-right ${
                        theme.sentimentBalance >= 20
                          ? "text-[#346538]"
                          : theme.sentimentBalance <= -10
                            ? "text-[#9F2F2D]"
                            : "text-[#956400]"
                      }`}
                    >
                      {theme.sentimentBalance > 0 ? "+" : ""}
                      {theme.sentimentBalance}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bento Row 3: Tops vs Tips */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* TOPS */}
        <section className="card-flat p-6 sm:p-8 space-y-6">
          <div className="flex items-center justify-between border-b border-[#EAEAEA] pb-4">
            <div>
              <span className="font-mono text-[11px] uppercase tracking-[0.06em] px-2.5 py-1 rounded-full bg-[#EDF3EC] text-[#346538]">
                Tops
              </span>
              <h3 className="font-editorial text-2xl text-[#111111] mt-2">
                {isNl ? "Wat werkt & copy-goud" : "What works & copy gold"}
              </h3>
            </div>
            <span className="font-mono text-xs text-[#787774]">
              {report.tops.length} {isNl ? "patronen" : "patterns"}
            </span>
          </div>

          {report.tops.length === 0 ? (
            <p className="text-sm text-[#787774]">
              {isNl ? "Geen sterke positieve patronen gevonden." : "No strong positive patterns detected."}
            </p>
          ) : (
            <div className="space-y-6">
              {report.tops.map((top, index) => (
                <div
                  key={`${top.title}-${index}`}
                  className="pb-6 border-b border-[#EAEAEA] last:border-b-0 last:pb-0 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <h4 className="text-base font-semibold text-[#111111]">{top.title}</h4>
                    <span className="font-mono text-[11px] px-2 py-0.5 rounded-full bg-[#EDF3EC] text-[#346538] shrink-0">
                      {top.evidenceCount} {isNl ? "x genoemd" : "mentions"}
                    </span>
                  </div>
                  <p className="text-sm text-[#2F3437]">{top.summary}</p>
                  {top.quote && (
                    <blockquote className="pl-4 border-l-2 border-[#346538]/40 font-editorial italic text-[17px] text-[#111111]">
                      &ldquo;{top.quote}&rdquo;
                      {top.quoteAuthor && (
                        <footer className="not-italic font-mono text-[11px] text-[#787774] mt-1">
                          {top.quoteAuthor}
                        </footer>
                      )}
                    </blockquote>
                  )}
                  <p className="text-xs text-[#2F3437] bg-[#FBFBFA] border border-[#EAEAEA] rounded-[6px] px-3 py-2">
                    <span className="font-mono uppercase tracking-[0.05em] text-[#787774] mr-1.5">
                      {isNl ? "Marketing:" : "Use in copy:"}
                    </span>
                    {top.marketingAngle}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* TIPS */}
        <section className="card-flat p-6 sm:p-8 space-y-6">
          <div className="flex items-center justify-between border-b border-[#EAEAEA] pb-4">
            <div>
              <span className="font-mono text-[11px] uppercase tracking-[0.06em] px-2.5 py-1 rounded-full bg-[#FDEBEC] text-[#9F2F2D]">
                Tips
              </span>
              <h3 className="font-editorial text-2xl text-[#111111] mt-2">
                {isNl ? "Frictie & concrete acties" : "Friction & action plan"}
              </h3>
            </div>
            <span className="font-mono text-xs text-[#787774]">
              {report.tips.length} {isNl ? "aandachtspunten" : "priorities"}
            </span>
          </div>

          {report.tips.length === 0 ? (
            <p className="text-sm text-[#787774]">
              {isNl ? "Geen terugkerende klachten gevonden." : "No recurring friction points detected."}
            </p>
          ) : (
            <div className="space-y-6">
              {report.tips.map((tip, index) => (
                <div
                  key={`${tip.title}-${index}`}
                  className="pb-6 border-b border-[#EAEAEA] last:border-b-0 last:pb-0 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <h4 className="text-base font-semibold text-[#111111]">{tip.title}</h4>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span
                        className={`font-mono text-[11px] uppercase px-2 py-0.5 rounded-full ${
                          tip.severity === "high"
                            ? "bg-[#FDEBEC] text-[#9F2F2D]"
                            : tip.severity === "medium"
                              ? "bg-[#FBF3DB] text-[#956400]"
                              : "bg-[#F7F6F3] text-[#787774]"
                        }`}
                      >
                        {tip.severity}
                      </span>
                      <span className="font-mono text-[11px] text-[#787774]">
                        ({tip.evidenceCount})
                      </span>
                    </div>
                  </div>
                  <p className="text-sm text-[#2F3437]">{tip.summary}</p>
                  {tip.quote && (
                    <blockquote className="pl-4 border-l-2 border-[#9F2F2D]/40 font-editorial italic text-[17px] text-[#111111]">
                      &ldquo;{tip.quote}&rdquo;
                      {tip.quoteAuthor && (
                        <footer className="not-italic font-mono text-[11px] text-[#787774] mt-1">
                          {tip.quoteAuthor}
                        </footer>
                      )}
                    </blockquote>
                  )}
                  <p className="text-xs text-[#2F3437] bg-[#FBFBFA] border border-[#EAEAEA] rounded-[6px] px-3 py-2">
                    <span className="font-mono uppercase tracking-[0.05em] text-[#787774] mr-1.5">
                      {isNl ? "Actie:" : "Action:"}
                    </span>
                    {tip.recommendedAction}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Review Explorer */}
      <section className="card-flat p-6 sm:p-8 no-print">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-[#EAEAEA]">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.06em] text-[#787774]">
              {isNl ? "Bronverificatie" : "Evidence Explorer"}
            </p>
            <h3 className="font-editorial text-2xl text-[#111111] mt-1">
              {filteredReviews.length} {isNl ? "van" : "of"} {report.reviews.length}{" "}
              {isNl ? "reviews" : "reviews"}
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(["all", "positive", "neutral", "negative"] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setSentimentFilter(s)}
                className={`px-3 py-1.5 text-xs font-mono uppercase rounded-[6px] border cursor-pointer ${
                  sentimentFilter === s
                    ? "bg-[#111111] text-white border-[#111111]"
                    : "bg-[#FBFBFA] text-[#2F3437] border-[#EAEAEA]"
                }`}
              >
                {s}
              </button>
            ))}

            <select
              value={themeFilter}
              onChange={(e) => setThemeFilter(e.target.value)}
              aria-label="Filter by theme"
              className="bg-[#FBFBFA] border border-[#EAEAEA] rounded-[6px] px-2.5 py-1.5 text-xs text-[#111111]"
            >
              <option value="all">{isNl ? "Alle thema's" : "All themes"}</option>
              {report.themes.map((t) => (
                <option key={t.name} value={t.name}>
                  {t.name}
                </option>
              ))}
            </select>

            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={isNl ? "Zoek in reviews..." : "Search reviews..."}
              className="bg-[#FBFBFA] border border-[#EAEAEA] rounded-[6px] px-3 py-1.5 text-xs text-[#111111] placeholder:text-[#787774] focus:outline-none focus:border-[#111111]"
            />
          </div>
        </div>

        <div className="divide-y divide-[#EAEAEA] max-h-[540px] overflow-y-auto">
          {filteredReviews.slice(0, 80).map((review) => (
            <div key={review.id} className="py-4 space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className={`font-mono text-[10px] uppercase tracking-[0.05em] px-2 py-0.5 rounded-full ${
                      review.sentiment === "positive"
                        ? "bg-[#EDF3EC] text-[#346538]"
                        : review.sentiment === "negative"
                          ? "bg-[#FDEBEC] text-[#9F2F2D]"
                          : "bg-[#FBF3DB] text-[#956400]"
                    }`}
                  >
                    {review.sentiment}
                  </span>
                  {typeof review.rating === "number" && (
                    <span className="font-mono text-xs text-[#111111]">
                      {review.rating}/5
                    </span>
                  )}
                  {review.author && (
                    <span className="text-xs font-medium text-[#2F3437]">
                      {review.author}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  {review.themes.map((theme) => (
                    <span
                      key={theme}
                      className="font-mono text-[10px] px-2 py-0.5 rounded-full bg-[#F7F6F3] text-[#787774]"
                    >
                      {theme}
                    </span>
                  ))}
                  {review.date && (
                    <span className="font-mono text-[11px] text-[#787774]">
                      {review.date}
                    </span>
                  )}
                </div>
              </div>
              {review.title && (
                <p className="text-sm font-semibold text-[#111111]">{review.title}</p>
              )}
              <p className="text-sm text-[#2F3437]">{review.text}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
