"use client";

import { useState } from "react";
import { ReportView } from "@/components/ReportView";
import { SourceIntake } from "@/components/SourceIntake";
import type {
  AiProvider,
  AnalysisReport,
  ReportLanguage,
  ReviewItem,
} from "@/lib/types";

export default function HomePage() {
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [brandName, setBrandName] = useState("");
  const [sourceLabel, setSourceLabel] = useState("");
  const [language, setLanguage] = useState<ReportLanguage>("en");
  const [provider, setProvider] = useState<AiProvider>("none");
  const [apiKey, setApiKey] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analyzeError, setAnalyzeError] = useState<string | null>(null);
  const [report, setReport] = useState<AnalysisReport | null>(null);

  async function runAnalysis(override?: {
    brandName: string;
    sourceLabel: string;
    reviews: ReviewItem[];
    language?: ReportLanguage;
  }) {
    const targetReviews = override?.reviews ?? reviews;
    const targetBrand = override?.brandName ?? brandName;
    const targetSource = override?.sourceLabel ?? sourceLabel;
    const targetLang = override?.language ?? language;

    if (targetReviews.length === 0) return;
    setIsAnalyzing(true);
    setAnalyzeError(null);

    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          brandName: targetBrand,
          sourceLabel: targetSource,
          reviews: targetReviews,
          language: targetLang,
          provider,
          apiKey: provider === "none" ? undefined : apiKey,
        }),
      });
      const data = (await res.json()) as { report?: AnalysisReport; error?: string };
      if (!res.ok || !data.report) {
        throw new Error(data.error ?? "Analysis failed.");
      }
      setReport(data.report);
    } catch (err) {
      setAnalyzeError(err instanceof Error ? err.message : "Analysis failed.");
    } finally {
      setIsAnalyzing(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-20 bg-[#F7F6F3]/90 backdrop-blur-sm border-b border-[#EAEAEA] no-print">
        <div className="max-w-5xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center justify-center w-7 h-7 rounded-[6px] bg-[#111111] text-white font-mono text-xs font-medium">
              BP
            </span>
            <span className="font-semibold text-sm tracking-tight text-[#111111]">
              Brand Pulse
            </span>
            <span className="hidden sm:inline-block font-mono text-[11px] uppercase tracking-[0.06em] px-2 py-0.5 rounded-full bg-[#EAEAEA] text-[#787774]">
              Open Source
            </span>
          </div>

          <nav className="flex items-center gap-5 text-xs font-medium text-[#787774]">
            <a
              href="https://github.com/RoelTimmermans/brand-pulse"
              target="_blank"
              rel="noreferrer"
              className="hover:text-[#111111] transition-colors"
            >
              GitHub
            </a>
            <a
              href="https://www.roeltimmermans.com"
              target="_blank"
              rel="noreferrer"
              className="hover:text-[#111111] transition-colors"
            >
              roeltimmermans.com
            </a>
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-5 sm:px-8 py-12 sm:py-16 space-y-10">
        {/* Editorial Hero */}
        <section className="max-w-3xl space-y-4 no-print">
          <p className="font-mono text-xs uppercase tracking-[0.08em] text-[#787774]">
            Customer Voice Intelligence
          </p>
          <h1 className="font-editorial text-4xl sm:text-5xl text-[#111111]">
            Turn scattered customer reviews into brand perception, tops, and tips.
          </h1>
          <p className="text-base text-[#2F3437] max-w-2xl">
            Scan public reviews from Trustpilot, Apple App Store, or Reddit, or drop any CSV/JSON export. Get deterministic metrics out of the box for free, with optional AI synthesis using your own key.
          </p>
        </section>

        {/* Source Intake & Settings */}
        <SourceIntake
          reviews={reviews}
          brandName={brandName}
          sourceLabel={sourceLabel}
          language={language}
          provider={provider}
          apiKey={apiKey}
          isAnalyzing={isAnalyzing}
          onDataLoaded={(payload) => {
            setBrandName(payload.brandName);
            setSourceLabel(payload.sourceLabel);
            setReviews(payload.reviews);
            // Auto-select Dutch report language for the Dutch demo dataset
            const nextLang = payload.sourceLabel.includes("(NL)") ? "nl" : language;
            if (nextLang !== language) setLanguage(nextLang);
            // Automatically run deterministic report when loading a demo for instant gratification
            if (payload.sourceLabel.startsWith("Demo dataset")) {
              void runAnalysis({ ...payload, language: nextLang });
            }
          }}
          onBrandNameChange={setBrandName}
          onLanguageChange={setLanguage}
          onProviderChange={setProvider}
          onApiKeyChange={setApiKey}
          onAnalyze={() => void runAnalysis()}
        />

        {analyzeError && (
          <div className="rounded-[6px] bg-[#FDEBEC] border border-[#F3D1D3] px-4 py-3 text-sm text-[#9F2F2D] no-print">
            {analyzeError}
          </div>
        )}

        {/* Report Output */}
        {report && <ReportView report={report} />}
      </main>

      {/* Footer */}
      <footer className="border-t border-[#EAEAEA] py-8 mt-12 no-print">
        <div className="max-w-5xl mx-auto px-5 sm:px-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-[#787774]">
          <p>
            Brand Pulse (MIT Licensed). Built by{" "}
            <a
              href="https://www.roeltimmermans.com"
              target="_blank"
              rel="noreferrer"
              className="text-[#111111] underline underline-offset-4"
            >
              Roel Timmermans
            </a>
            .
          </p>
          <p className="font-mono">Deterministic metrics first. Optional BYOK AI.</p>
        </div>
      </footer>
    </div>
  );
}
