import type { ReviewItem } from "../types";

const DOMAIN_REGEX = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/i;

export function normalizeTrustpilotDomain(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  let candidate = trimmed;

  // Handle full Trustpilot URLs like https://www.trustpilot.com/review/example.com
  const tpMatch = /trustpilot\.[a-z.]+\/review\/([^/?#]+)/i.exec(trimmed);
  if (tpMatch && tpMatch[1]) {
    candidate = tpMatch[1];
  } else if (/^https?:\/\//i.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      candidate = parsed.hostname;
    } catch {
      return null;
    }
  } else {
    candidate = trimmed.split("/")[0] ?? "";
  }

  candidate = candidate.replace(/^www\./i, "").toLowerCase().trim();
  if (!DOMAIN_REGEX.test(candidate)) return null;
  return candidate;
}

interface NextDataReview {
  id?: string;
  title?: string;
  text?: string;
  rating?: number;
  dates?: {
    publishedDate?: string;
    experiencedDate?: string;
  };
  consumer?: {
    displayName?: string;
  };
}

interface JsonLdReview {
  "@type"?: string;
  headline?: string;
  reviewBody?: string;
  datePublished?: string;
  author?: { name?: string } | string;
  reviewRating?: { ratingValue?: number | string };
}

function toIsoDate(raw?: string): string | undefined {
  if (!raw) return undefined;
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return undefined;
  return parsed.toISOString().slice(0, 10);
}

/**
 * Extracts reviews from Trustpilot HTML via __NEXT_DATA__ first, falling back to JSON-LD.
 * Exported separately so it can be unit-tested offline without network access.
 */
export function extractTrustpilotReviewsFromHtml(html: string, domain: string): ReviewItem[] {
  const reviews: ReviewItem[] = [];
  const seen = new Set<string>();

  const nextDataMatch = /<script id="__NEXT_DATA__" type="application\/json">([\s\S]*?)<\/script>/i.exec(html);
  if (nextDataMatch && nextDataMatch[1]) {
    try {
      const data = JSON.parse(nextDataMatch[1]) as {
        props?: { pageProps?: { reviews?: NextDataReview[] } };
      };
      const items = data?.props?.pageProps?.reviews ?? [];
      for (const item of items) {
        const text = (item.text ?? "").trim();
        const title = (item.title ?? "").trim();
        if (!text && !title) continue;
        const id = item.id ?? `${domain}-${reviews.length + 1}`;
        if (seen.has(id)) continue;
        seen.add(id);

        const rating =
          typeof item.rating === "number" && item.rating >= 1 && item.rating <= 5
            ? Math.round(item.rating)
            : undefined;

        reviews.push({
          id: `tp-${id}`,
          author: item.consumer?.displayName?.trim() || undefined,
          title: title || undefined,
          text: text || title,
          rating,
          date: toIsoDate(item.dates?.publishedDate ?? item.dates?.experiencedDate),
          source: "trustpilot",
          url: `https://www.trustpilot.com/review/${domain}`,
        });
      }
    } catch {
      // Fall through to JSON-LD extraction
    }
  }

  if (reviews.length > 0) return reviews;

  // Fallback: JSON-LD script blocks
  const ldRegex = /<script[^>]+type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi;
  let match: RegExpExecArray | null;
  while ((match = ldRegex.exec(html)) !== null) {
    try {
      const parsed = JSON.parse(match[1]) as unknown;
      const nodes: JsonLdReview[] = [];
      const collect = (node: unknown) => {
        if (!node || typeof node !== "object") return;
        if (Array.isArray(node)) {
          node.forEach(collect);
          return;
        }
        const record = node as Record<string, unknown>;
        if (record["@type"] === "Review") {
          nodes.push(record as JsonLdReview);
        }
        if (Array.isArray(record["@graph"])) {
          record["@graph"].forEach(collect);
        }
        if (Array.isArray(record.review)) {
          record.review.forEach(collect);
        }
      };
      collect(parsed);

      for (const node of nodes) {
        const body = (node.reviewBody ?? "").trim();
        const headline = (node.headline ?? "").trim();
        if (!body && !headline) continue;
        const key = `${headline}::${body.slice(0, 60)}`;
        if (seen.has(key)) continue;
        seen.add(key);

        const rawRating = Number(node.reviewRating?.ratingValue);
        const rating =
          Number.isFinite(rawRating) && rawRating >= 1 && rawRating <= 5
            ? Math.round(rawRating)
            : undefined;

        const author =
          typeof node.author === "string"
            ? node.author.trim()
            : node.author?.name?.trim();

        reviews.push({
          id: `tp-ld-${reviews.length + 1}`,
          author: author || undefined,
          title: headline || undefined,
          text: body || headline,
          rating,
          date: toIsoDate(node.datePublished),
          source: "trustpilot",
          url: `https://www.trustpilot.com/review/${domain}`,
        });
      }
    } catch {
      // Ignore invalid JSON-LD block
    }
  }

  return reviews;
}

export async function fetchTrustpilotReviews(
  domainInput: string,
  maxPages = 3
): Promise<{ brandName: string; domain: string; reviews: ReviewItem[] }> {
  const domain = normalizeTrustpilotDomain(domainInput);
  if (!domain) {
    throw new Error("Enter a valid domain (for example: coolblue.nl) or Trustpilot review URL.");
  }

  const pagesToFetch = Math.min(Math.max(1, maxPages), 5);
  const collected: ReviewItem[] = [];
  const seenIds = new Set<string>();

  for (let page = 1; page <= pagesToFetch; page += 1) {
    const url =
      page === 1
        ? `https://www.trustpilot.com/review/${encodeURIComponent(domain)}`
        : `https://www.trustpilot.com/review/${encodeURIComponent(domain)}?page=${page}`;

    const response = await fetch(url, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
        Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "en-US,en;q=0.9,nl;q=0.8",
      },
      signal: AbortSignal.timeout(12_000),
    });

    if (response.status === 404) {
      if (page === 1) {
        throw new Error(`No public Trustpilot page found for "${domain}".`);
      }
      break;
    }

    if (!response.ok) {
      if (page === 1) {
        throw new Error(
          `Trustpilot returned status ${response.status}. You can always export or paste reviews in the Upload / Paste tab.`
        );
      }
      break;
    }

    const html = await response.text();
    const pageReviews = extractTrustpilotReviewsFromHtml(html, domain);
    if (pageReviews.length === 0) break;

    let addedOnPage = 0;
    for (const review of pageReviews) {
      if (!seenIds.has(review.id)) {
        seenIds.add(review.id);
        collected.push(review);
        addedOnPage += 1;
      }
    }
    if (addedOnPage === 0) break;
  }

  if (collected.length === 0) {
    throw new Error(
      `No public reviews could be read for "${domain}". The site may block automated fetches or have no reviews yet. Use Upload / Paste as a fallback.`
    );
  }

  return {
    brandName: domain.replace(/\.[a-z]{2,}$/i, "").replace(/^./, (c) => c.toUpperCase()),
    domain,
    reviews: collected,
  };
}
