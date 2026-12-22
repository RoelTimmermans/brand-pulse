"use client";

import { useState, type ChangeEvent } from "react";
import { DEMO_DATASETS } from "@/lib/sources/demo";
import { parseCsvReviews, parseJsonReviews, parsePastedReviews } from "@/lib/sources/parser";
import type {
  AiProvider,
  AppStoreSearchHit,
  ReportLanguage,
  ReviewItem,
} from "@/lib/types";

type SourceTab = "trustpilot" | "appstore" | "reddit" | "upload";

interface SourceIntakeProps {
  reviews: ReviewItem[];
  brandName: string;
  sourceLabel: string;
  language: ReportLanguage;
  provider: AiProvider;
  apiKey: string;
  isAnalyzing: boolean;
  onDataLoaded: (payload: {
    brandName: string;
    sourceLabel: string;
    reviews: ReviewItem[];
  }) => void;
  onBrandNameChange: (name: string) => void;
  onLanguageChange: (lang: ReportLanguage) => void;
  onProviderChange: (provider: AiProvider) => void;
  onApiKeyChange: (key: string) => void;
  onAnalyze: () => void;
}

export function SourceIntake({
  reviews,
  brandName,
  sourceLabel,
  language,
  provider,
  apiKey,
  isAnalyzing,
  onDataLoaded,
  onBrandNameChange,
  onLanguageChange,
  onProviderChange,
  onApiKeyChange,
  onAnalyze,
}: SourceIntakeProps) {
  const [activeTab, setActiveTab] = useState<SourceTab>("trustpilot");
  const [trustpilotInput, setTrustpilotInput] = useState("");
  const [trustpilotPages, setTrustpilotPages] = useState(3);

  const [appSearchTerm, setAppSearchTerm] = useState("");
  const [appCountry, setAppCountry] = useState("nl");
  const [appHits, setAppHits] = useState<AppStoreSearchHit[]>([]);
  const [appIdInput, setAppIdInput] = useState("");

  const [redditBrand, setRedditBrand] = useState("");
  const [pasteInput, setPasteInput] = useState("");

  const [isFetching, setIsFetching] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function handleTrustpilotFetch() {
    if (!trustpilotInput.trim()) return;
    setIsFetching(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const res = await fetch("/api/fetch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          source: "trustpilot",
          query: trustpilotInput.trim(),
          pages: trustpilotPages,
        }),
      });
      const data = (await res.json()) as {
        brandName?: string;
        sourceLabel?: string;
        reviews?: ReviewItem[];
        error?: string;
      };
      if (!res.ok || !data.reviews) {
        throw new Error(data.error ?? "Could not fetch Trustpilot reviews.");
      }
      onDataLoaded({
        brandName: data.brandName ?? trustpilotInput.trim(),
        sourceLabel: data.sourceLabel ?? "Trustpilot",
        reviews: data.reviews,
      });
      setStatusMessage(`Loaded ${data.reviews.length} public Trustpilot reviews.`);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Failed to fetch Trustpilot reviews.");
    } finally {
      setIsFetching(false);
    }
  }

  async function handleAppStoreSearch() {
    if (!appSearchTerm.trim()) return;
    setIsFetching(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const res = await fetch("/api/fetch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          source: "appstore-search",
          query: appSearchTerm.trim(),
          country: appCountry,
        }),
      });
      const data = (await res.json()) as { hits?: AppStoreSearchHit[]; error?: string };
      if (!res.ok) throw new Error(data.error ?? "App Store search failed.");
      setAppHits(data.hits ?? []);
      if (!data.hits || data.hits.length === 0) {
        setStatusMessage("No apps found for this query. Try another search term or country.");
      }
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "App Store search failed.");
    } finally {
      setIsFetching(false);
    }
  }

  async function handleAppStoreFetch(targetId: string, targetName?: string) {
    if (!targetId.trim()) return;
    setIsFetching(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const res = await fetch("/api/fetch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          source: "appstore",
          query: targetId.trim(),
          country: appCountry,
          pages: 2,
        }),
      });
      const data = (await res.json()) as {
        brandName?: string;
        sourceLabel?: string;
        reviews?: ReviewItem[];
        error?: string;
      };
      if (!res.ok || !data.reviews) {
        throw new Error(data.error ?? "Could not fetch App Store reviews.");
      }
      onDataLoaded({
        brandName: targetName || data.brandName || `App ${targetId}`,
        sourceLabel: data.sourceLabel ?? "Apple App Store",
        reviews: data.reviews,
      });
      setStatusMessage(`Loaded ${data.reviews.length} public App Store reviews.`);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Failed to fetch App Store reviews.");
    } finally {
      setIsFetching(false);
    }
  }

  async function handleRedditFetch() {
    if (!redditBrand.trim()) return;
    setIsFetching(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const res = await fetch("/api/fetch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          source: "reddit",
          query: redditBrand.trim(),
        }),
      });
      const data = (await res.json()) as {
        brandName?: string;
        sourceLabel?: string;
        reviews?: ReviewItem[];
        error?: string;
      };
      if (!res.ok || !data.reviews) {
        throw new Error(data.error ?? "Could not fetch Reddit discussions.");
      }
      onDataLoaded({
        brandName: data.brandName ?? redditBrand.trim(),
        sourceLabel: data.sourceLabel ?? "Reddit",
        reviews: data.reviews,
      });
      setStatusMessage(`Loaded ${data.reviews.length} public Reddit posts.`);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Failed to fetch Reddit discussions.");
    } finally {
      setIsFetching(false);
    }
  }

  async function handleFileUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const content = await file.text();
      const lower = file.name.toLowerCase();
      const parsed = lower.endsWith(".json")
        ? parseJsonReviews(content)
        : lower.endsWith(".csv")
          ? parseCsvReviews(content)
          : parsePastedReviews(content);

      if (parsed.length === 0) {
        throw new Error("No reviews could be parsed from this file. Check column headers (text/review, rating, date).");
      }

      const inferredName = file.name.replace(/\.(csv|json|txt)$/i, "").replace(/[-_]+/g, " ");
      onDataLoaded({
        brandName: brandName || inferredName,
        sourceLabel: `File (${file.name})`,
        reviews: parsed,
      });
      setStatusMessage(`Parsed ${parsed.length} reviews from ${file.name}.`);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Could not read file.");
    } finally {
      event.target.value = "";
    }
  }

  function handlePasteImport() {
    setErrorMessage(null);
    setStatusMessage(null);
    const parsed = parsePastedReviews(pasteInput);
    if (parsed.length === 0) {
      setErrorMessage("Paste at least one review (one per line or separated by blank lines).");
      return;
    }
    onDataLoaded({
      brandName: brandName || "Pasted Brand",
      sourceLabel: "Pasted text",
      reviews: parsed,
    });
    setStatusMessage(`Imported ${parsed.length} pasted reviews.`);
  }

  function loadDemo(demoId: string) {
    const dataset = DEMO_DATASETS.find((d) => d.id === demoId);
    if (!dataset) return;
    setErrorMessage(null);
    onDataLoaded({
      brandName: dataset.brandName,
      sourceLabel: `Demo dataset (${dataset.label})`,
      reviews: dataset.reviews,
    });
    setStatusMessage(`Loaded ${dataset.reviews.length} sample reviews for ${dataset.brandName}.`);
  }

  const tabs: { id: SourceTab; label: string; badge: string }[] = [
    { id: "trustpilot", label: "Trustpilot", badge: "Free public" },
    { id: "appstore", label: "App Store", badge: "Free RSS" },
    { id: "reddit", label: "Reddit", badge: "Free JSON" },
    { id: "upload", label: "Upload / Paste", badge: "CSV / JSON" },
  ];

  return (
    <section className="card-flat p-6 sm:p-8 no-print">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between border-b border-[#EAEAEA] pb-6">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.06em] text-[#787774]">
            Step 1 / Collect Reviews
          </p>
          <h2 className="font-editorial text-2xl sm:text-3xl text-[#111111] mt-1">
            Pick a free public source or drop an export
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-[#787774]">Try instant demo:</span>
          {DEMO_DATASETS.map((demo) => (
            <button
              key={demo.id}
              type="button"
              onClick={() => loadDemo(demo.id)}
              className="btn-secondary px-3 py-1.5 text-xs font-medium cursor-pointer"
            >
              {demo.label}
            </button>
          ))}
        </div>
      </div>

      {/* Source Tabs */}
      <div className="flex flex-wrap gap-2 mt-6" role="tablist">
        {tabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                setActiveTab(tab.id);
                setErrorMessage(null);
              }}
              className={`px-3.5 py-2 text-sm rounded-[6px] border transition-colors cursor-pointer flex items-center gap-2 ${
                active
                  ? "bg-[#111111] text-white border-[#111111]"
                  : "bg-[#FBFBFA] text-[#2F3437] border-[#EAEAEA] hover:bg-[#F7F6F3]"
              }`}
            >
              <span className="font-medium">{tab.label}</span>
              <span
                className={`font-mono text-[10px] uppercase tracking-[0.05em] px-1.5 py-0.5 rounded-full ${
                  active ? "bg-white/15 text-white" : "bg-[#EAEAEA] text-[#787774]"
                }`}
              >
                {tab.badge}
              </span>
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      <div className="mt-6">
        {activeTab === "trustpilot" && (
          <div className="space-y-3">
            <label className="block text-sm font-medium text-[#111111]">
              Company domain or Trustpilot review URL
            </label>
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={trustpilotInput}
                onChange={(e) => setTrustpilotInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleTrustpilotFetch()}
                placeholder="e.g. coolblue.nl or https://www.trustpilot.com/review/patagonia.com"
                className="flex-1 bg-[#FBFBFA] border border-[#EAEAEA] rounded-[6px] px-3.5 py-2.5 text-sm text-[#111111] placeholder:text-[#787774] focus:outline-none focus:border-[#111111]"
              />
              <select
                value={trustpilotPages}
                onChange={(e) => setTrustpilotPages(Number(e.target.value))}
                aria-label="Pages to scan"
                className="bg-[#FBFBFA] border border-[#EAEAEA] rounded-[6px] px-3 py-2.5 text-sm text-[#111111] focus:outline-none focus:border-[#111111]"
              >
                <option value={1}>1 page (~20 reviews)</option>
                <option value={3}>3 pages (~60 reviews)</option>
                <option value={5}>5 pages (~100 reviews)</option>
              </select>
              <button
                type="button"
                onClick={handleTrustpilotFetch}
                disabled={isFetching || !trustpilotInput.trim()}
                className="btn-primary px-5 py-2.5 text-sm font-medium disabled:opacity-50 cursor-pointer"
              >
                {isFetching ? "Scanning..." : "Fetch Reviews"}
              </button>
            </div>
            <p className="text-xs text-[#787774]">
              Reads publicly visible Trustpilot pages directly server-side with no paid scraping API.
            </p>
          </div>
        )}

        {activeTab === "appstore" && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-[1fr_110px_auto] gap-3">
              <input
                type="text"
                value={appSearchTerm}
                onChange={(e) => setAppSearchTerm(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleAppStoreSearch()}
                placeholder="Search an iOS app name (e.g. Bunq, Bol, Notion, Strava)"
                className="bg-[#FBFBFA] border border-[#EAEAEA] rounded-[6px] px-3.5 py-2.5 text-sm text-[#111111] placeholder:text-[#787774] focus:outline-none focus:border-[#111111]"
              />
              <select
                value={appCountry}
                onChange={(e) => setAppCountry(e.target.value)}
                aria-label="App Store country"
                className="bg-[#FBFBFA] border border-[#EAEAEA] rounded-[6px] px-3 py-2.5 text-sm text-[#111111] focus:outline-none focus:border-[#111111]"
              >
                <option value="nl">NL</option>
                <option value="us">US</option>
                <option value="gb">UK</option>
                <option value="de">DE</option>
                <option value="be">BE</option>
                <option value="fr">FR</option>
              </select>
              <button
                type="button"
                onClick={handleAppStoreSearch}
                disabled={isFetching || !appSearchTerm.trim()}
                className="btn-primary px-5 py-2.5 text-sm font-medium disabled:opacity-50 cursor-pointer"
              >
                {isFetching ? "Searching..." : "Search Apps"}
              </button>
            </div>

            {appHits.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {appHits.map((hit) => (
                  <button
                    key={hit.appId}
                    type="button"
                    onClick={() => handleAppStoreFetch(hit.appId, hit.name)}
                    className="text-left p-3 rounded-[6px] border border-[#EAEAEA] bg-[#FBFBFA] hover:bg-[#F7F6F3] hover:border-[#D4D4D2] transition-colors flex items-center justify-between gap-3 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#111111] truncate">{hit.name}</p>
                      <p className="text-xs text-[#787774] truncate">{hit.developer}</p>
                    </div>
                    <span className="font-mono text-xs text-[#111111] shrink-0">
                      {hit.rating ? `${hit.rating}/5` : "Load"}
                    </span>
                  </button>
                ))}
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-3 pt-2 border-t border-[#EAEAEA]">
              <input
                type="text"
                value={appIdInput}
                onChange={(e) => setAppIdInput(e.target.value)}
                placeholder="Or paste an Apple App ID / App Store URL directly"
                className="flex-1 bg-[#FBFBFA] border border-[#EAEAEA] rounded-[6px] px-3.5 py-2 text-sm text-[#111111] placeholder:text-[#787774] focus:outline-none focus:border-[#111111]"
              />
              <button
                type="button"
                onClick={() => handleAppStoreFetch(appIdInput)}
                disabled={isFetching || !appIdInput.trim()}
                className="btn-secondary px-4 py-2 text-sm font-medium disabled:opacity-50 cursor-pointer"
              >
                Load by ID
              </button>
            </div>
          </div>
        )}

        {activeTab === "reddit" && (
          <div className="space-y-3">
            <label className="block text-sm font-medium text-[#111111]">
              Brand or product name to scan on Reddit
            </label>
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={redditBrand}
                onChange={(e) => setRedditBrand(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleRedditFetch()}
                placeholder="e.g. VanMoof, Oura Ring, Sonos, Linear"
                className="flex-1 bg-[#FBFBFA] border border-[#EAEAEA] rounded-[6px] px-3.5 py-2.5 text-sm text-[#111111] placeholder:text-[#787774] focus:outline-none focus:border-[#111111]"
              />
              <button
                type="button"
                onClick={handleRedditFetch}
                disabled={isFetching || !redditBrand.trim()}
                className="btn-primary px-5 py-2.5 text-sm font-medium disabled:opacity-50 cursor-pointer"
              >
                {isFetching ? "Scanning..." : "Scan Discussions"}
              </button>
            </div>
            <p className="text-xs text-[#787774]">
              Uses Reddit&apos;s free public JSON search endpoint for candid customer experiences from the past year.
            </p>
          </div>
        )}

        {activeTab === "upload" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-3">
              <label className="block text-sm font-medium text-[#111111]">
                Upload CSV or JSON export
              </label>
              <label className="flex flex-col items-center justify-center border border-dashed border-[#D4D4D2] rounded-[8px] bg-[#FBFBFA] hover:bg-[#F7F6F3] p-6 text-center cursor-pointer transition-colors">
                <span className="text-sm font-medium text-[#111111]">
                  Choose .csv, .json, or .txt file
                </span>
                <span className="text-xs text-[#787774] mt-1">
                  Auto-detects columns like text/review, rating/stars, date, and author (Trustpilot, Kiyoh, Shopify, Google Business).
                </span>
                <input
                  type="file"
                  accept=".csv,.json,.txt"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>
            </div>

            <div className="space-y-3">
              <label className="block text-sm font-medium text-[#111111]">
                Or paste raw reviews
              </label>
              <textarea
                rows={4}
                value={pasteInput}
                onChange={(e) => setPasteInput(e.target.value)}
                placeholder={"5/5 Fast delivery and great quality.\n2/5 Support took 4 days to reply."}
                className="w-full bg-[#FBFBFA] border border-[#EAEAEA] rounded-[6px] p-3 text-sm text-[#111111] placeholder:text-[#787774] focus:outline-none focus:border-[#111111]"
              />
              <button
                type="button"
                onClick={handlePasteImport}
                disabled={!pasteInput.trim()}
                className="btn-secondary px-4 py-2 text-sm font-medium disabled:opacity-50 cursor-pointer"
              >
                Import Pasted Text
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Feedback banners */}
      {errorMessage && (
        <div className="mt-5 rounded-[6px] bg-[#FDEBEC] border border-[#F3D1D3] px-4 py-3 text-sm text-[#9F2F2D]">
          {errorMessage}
        </div>
      )}
      {statusMessage && !errorMessage && (
        <div className="mt-5 rounded-[6px] bg-[#EDF3EC] border border-[#D4E4D2] px-4 py-3 text-sm text-[#346538]">
          {statusMessage}
        </div>
      )}

      {/* Step 2: Configure & Run Analysis */}
      <div className="mt-8 pt-6 border-t border-[#EAEAEA] space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.06em] text-[#787774]">
              Step 2 / Analyze
            </p>
            <p className="text-sm text-[#2F3437] mt-0.5">
              {reviews.length > 0 ? (
                <>
                  Ready with{" "}
                  <span className="font-mono font-medium text-[#111111]">
                    {reviews.length} reviews
                  </span>{" "}
                  from <span className="text-[#111111]">{sourceLabel}</span>.
                </>
              ) : (
                "Load reviews above or pick a demo dataset to generate your Brand Pulse report."
              )}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block text-xs font-mono uppercase tracking-[0.05em] text-[#787774] mb-1.5">
              Brand Name
            </label>
            <input
              type="text"
              value={brandName}
              onChange={(e) => onBrandNameChange(e.target.value)}
              placeholder="Brand name"
              className="w-full bg-[#FBFBFA] border border-[#EAEAEA] rounded-[6px] px-3 py-2 text-sm text-[#111111] focus:outline-none focus:border-[#111111]"
            />
          </div>

          <div>
            <label className="block text-xs font-mono uppercase tracking-[0.05em] text-[#787774] mb-1.5">
              Report Language
            </label>
            <select
              value={language}
              onChange={(e) => onLanguageChange(e.target.value as ReportLanguage)}
              className="w-full bg-[#FBFBFA] border border-[#EAEAEA] rounded-[6px] px-3 py-2 text-sm text-[#111111] focus:outline-none focus:border-[#111111]"
            >
              <option value="en">English</option>
              <option value="nl">Nederlands</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-mono uppercase tracking-[0.05em] text-[#787774] mb-1.5">
              Analysis Engine
            </label>
            <select
              value={provider}
              onChange={(e) => onProviderChange(e.target.value as AiProvider)}
              className="w-full bg-[#FBFBFA] border border-[#EAEAEA] rounded-[6px] px-3 py-2 text-sm text-[#111111] focus:outline-none focus:border-[#111111]"
            >
              <option value="none">Local Deterministic (Free, no key)</option>
              <option value="gemini">AI Enhanced: Google Gemini (Free tier)</option>
              <option value="openai">AI Enhanced: OpenAI (gpt-4o-mini)</option>
              <option value="anthropic">AI Enhanced: Anthropic (Claude Haiku)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-mono uppercase tracking-[0.05em] text-[#787774] mb-1.5">
              {provider === "none" ? "API Key (Not needed)" : "API Key (Session only)"}
            </label>
            <input
              type="password"
              value={apiKey}
              onChange={(e) => onApiKeyChange(e.target.value)}
              disabled={provider === "none"}
              placeholder={
                provider === "none"
                  ? "100% free local engine"
                  : "Optional if set in .env.local"
              }
              className="w-full bg-[#FBFBFA] border border-[#EAEAEA] rounded-[6px] px-3 py-2 text-sm text-[#111111] placeholder:text-[#787774] disabled:opacity-50 focus:outline-none focus:border-[#111111]"
            />
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-1">
          <p className="text-xs text-[#787774]">
            Metrics are always calculated deterministically. Optional AI keys are sent per request and never stored.
          </p>
          <button
            type="button"
            onClick={onAnalyze}
            disabled={isAnalyzing || reviews.length === 0}
            className="btn-primary px-6 py-2.5 text-sm font-medium disabled:opacity-40 cursor-pointer shrink-0"
          >
            {isAnalyzing ? "Generating Report..." : "Generate Brand Pulse Report"}
          </button>
        </div>
      </div>
    </section>
  );
}
