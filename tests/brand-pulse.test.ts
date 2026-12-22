import { describe, expect, it } from "vitest";
import { analyzeReviewsDeterministic } from "@/lib/analysis/deterministic";
import { reportToMarkdown } from "@/lib/analysis/markdown";
import { parseAppStoreRssFeed, normalizeAppId } from "@/lib/sources/appstore";
import { DEMO_DATASETS } from "@/lib/sources/demo";
import { parseCsvReviews, parseJsonReviews, parsePastedReviews } from "@/lib/sources/parser";
import {
  extractTrustpilotReviewsFromHtml,
  normalizeTrustpilotDomain,
} from "@/lib/sources/trustpilot";

describe("review parsers", () => {
  it("parses CSV exports with semicolon or comma delimiters", () => {
    const csv = [
      "author;rating;date;review",
      'Sander;5;2026-10-01;"Snelle bezorging en heerlijke wijn"',
      'Anouk;2;2026-10-05;"Klantenservice reageerde traag"',
    ].join("\n");

    const parsed = parseCsvReviews(csv);
    expect(parsed).toHaveLength(2);
    expect(parsed[0].author).toBe("Sander");
    expect(parsed[0].rating).toBe(5);
    expect(parsed[1].rating).toBe(2);
  });

  it("parses JSON review arrays and objects", () => {
    const json = JSON.stringify({
      reviews: [
        { author: "Alex", stars: 5, body: "Great quality beans and fast shipping." },
        { author: "Kim", rating: 1, text: "Box arrived damaged and support was slow." },
      ],
    });
    const parsed = parseJsonReviews(json);
    expect(parsed).toHaveLength(2);
    expect(parsed[0].rating).toBe(5);
    expect(parsed[1].text).toContain("damaged");
  });

  it("parses pasted plain text with optional star prefixes", () => {
    const raw = [
      "5/5 Fast shipping and crisp packaging.",
      "2* Tracking link was broken for three days.",
    ].join("\n");
    const parsed = parsePastedReviews(raw);
    expect(parsed).toHaveLength(2);
    expect(parsed[0].rating).toBe(5);
    expect(parsed[1].rating).toBe(2);
  });
});

describe("public source extractors", () => {
  it("normalizes Trustpilot domains and URLs", () => {
    expect(normalizeTrustpilotDomain("https://www.trustpilot.com/review/coolblue.nl?page=2")).toBe(
      "coolblue.nl"
    );
    expect(normalizeTrustpilotDomain("www.patagonia.com")).toBe("patagonia.com");
    expect(normalizeTrustpilotDomain("not a domain")).toBeNull();
  });

  it("extracts Trustpilot reviews from __NEXT_DATA__ HTML", () => {
    const html = `<html><head><script id="__NEXT_DATA__" type="application/json">${JSON.stringify({
      props: {
        pageProps: {
          reviews: [
            {
              id: "r1",
              title: "Super fast",
              text: "Arrived next day in great shape.",
              rating: 5,
              dates: { publishedDate: "2026-11-01T10:00:00Z" },
              consumer: { displayName: "Bram" },
            },
          ],
        },
      },
    })}</script></head></html>`;

    const reviews = extractTrustpilotReviewsFromHtml(html, "example.nl");
    expect(reviews).toHaveLength(1);
    expect(reviews[0].rating).toBe(5);
    expect(reviews[0].date).toBe("2026-11-01");
  });

  it("parses Apple App Store RSS JSON feed and app IDs", () => {
    expect(normalizeAppId("https://apps.apple.com/nl/app/example/id123456789")).toBe("123456789");
    const reviews = parseAppStoreRssFeed({
      feed: {
        entry: [
          {
            id: { label: "a1" },
            author: { name: { label: "Nadia" } },
            title: { label: "Smooth app" },
            content: { label: "Works reliably and login is fast." },
            "im:rating": { label: "5" },
            updated: { label: "2026-11-12T08:00:00Z" },
          },
        ],
      },
    });
    expect(reviews).toHaveLength(1);
    expect(reviews[0].rating).toBe(5);
  });
});

describe("deterministic analyzer & markdown export", () => {
  it("generates accurate stats, tops, tips, and markdown for demo data", () => {
    const demo = DEMO_DATASETS[0];
    const report = analyzeReviewsDeterministic({
      brandName: demo.brandName,
      sourceLabel: "Demo",
      reviews: demo.reviews,
      language: "en",
    });

    expect(report.stats.totalReviews).toBe(demo.reviews.length);
    expect(report.stats.averageRating).toBeGreaterThan(3);
    expect(report.tops.length).toBeGreaterThan(0);
    expect(report.tips.length).toBeGreaterThan(0);
    expect(report.themes.length).toBeGreaterThan(0);

    const md = reportToMarkdown(report);
    expect(md).toContain(`# Brand Pulse: ${demo.brandName}`);
    expect(md).toContain("## 3. Tops");
    expect(md).toContain("## 4. Tips");
  });

  it("supports Dutch demo analysis cleanly", () => {
    const demoNl = DEMO_DATASETS[1];
    const report = analyzeReviewsDeterministic({
      brandName: demoNl.brandName,
      sourceLabel: "Demo NL",
      reviews: demoNl.reviews,
      language: "nl",
    });

    expect(report.language).toBe("nl");
    expect(report.perception.summary).toContain(demoNl.brandName);
    expect(report.tops.length).toBeGreaterThan(0);
    expect(report.tips.length).toBeGreaterThan(0);
  });
});
