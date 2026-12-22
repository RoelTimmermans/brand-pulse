import type { AppStoreSearchHit, ReviewItem } from "../types";

const COUNTRY_REGEX = /^[a-z]{2}$/i;
const APP_ID_REGEX = /^\d{5,15}$/;

export function normalizeAppId(input: string): string | null {
  const trimmed = input.trim();
  if (APP_ID_REGEX.test(trimmed)) return trimmed;
  const urlMatch = /\/id(\d{5,15})/i.exec(trimmed);
  return urlMatch?.[1] ?? null;
}

export async function searchAppStore(
  term: string,
  country = "us"
): Promise<AppStoreSearchHit[]> {
  const cleanTerm = term.trim();
  if (!cleanTerm) return [];
  const safeCountry = COUNTRY_REGEX.test(country) ? country.toLowerCase() : "us";

  const url = `https://itunes.apple.com/search?term=${encodeURIComponent(
    cleanTerm
  )}&country=${safeCountry}&entity=software&limit=6`;

  const response = await fetch(url, {
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(10_000),
  });

  if (!response.ok) {
    throw new Error(`App Store search failed with status ${response.status}.`);
  }

  const data = (await response.json()) as {
    results?: Array<{
      trackId?: number;
      trackName?: string;
      artistName?: string;
      averageUserRating?: number;
      userRatingCount?: number;
      artworkUrl60?: string;
    }>;
  };

  return (data.results ?? [])
    .filter((item) => item.trackId && item.trackName)
    .map((item) => ({
      appId: String(item.trackId),
      name: item.trackName ?? "Unknown App",
      developer: item.artistName ?? "",
      rating: typeof item.averageUserRating === "number" ? Number(item.averageUserRating.toFixed(2)) : null,
      reviewCount: typeof item.userRatingCount === "number" ? item.userRatingCount : null,
      iconUrl: item.artworkUrl60,
    }));
}

interface AppleRssEntry {
  id?: { label?: string };
  author?: { name?: { label?: string } };
  title?: { label?: string };
  content?: { label?: string };
  "im:rating"?: { label?: string };
  updated?: { label?: string };
  link?: { attributes?: { href?: string } };
}

export function parseAppStoreRssFeed(payload: unknown): ReviewItem[] {
  const feed = (payload as { feed?: { entry?: AppleRssEntry[] | AppleRssEntry } })?.feed;
  const rawEntries = feed?.entry;
  if (!rawEntries) return [];

  const entries = Array.isArray(rawEntries) ? rawEntries : [rawEntries];
  const reviews: ReviewItem[] = [];

  for (const entry of entries) {
    const text = entry.content?.label?.trim() ?? "";
    const title = entry.title?.label?.trim() ?? "";
    if (!text && !title) continue;

    const rawRating = Number(entry["im:rating"]?.label);
    const rating =
      Number.isFinite(rawRating) && rawRating >= 1 && rawRating <= 5
        ? Math.round(rawRating)
        : undefined;

    const rawDate = entry.updated?.label;
    const parsedDate = rawDate ? new Date(rawDate) : null;
    const date =
      parsedDate && !Number.isNaN(parsedDate.getTime())
        ? parsedDate.toISOString().slice(0, 10)
        : undefined;

    reviews.push({
      id: `appstore-${entry.id?.label ?? reviews.length + 1}`,
      author: entry.author?.name?.label?.trim() || undefined,
      title: title || undefined,
      text: text || title,
      rating,
      date,
      source: "appstore",
      url: entry.link?.attributes?.href,
    });
  }

  return reviews;
}

export async function fetchAppStoreReviews(
  appIdInput: string,
  country = "us",
  maxPages = 2
): Promise<{ appId: string; reviews: ReviewItem[] }> {
  const appId = normalizeAppId(appIdInput);
  if (!appId) {
    throw new Error("Enter a valid numeric Apple App Store ID or App Store URL.");
  }
  const safeCountry = COUNTRY_REGEX.test(country) ? country.toLowerCase() : "us";
  const pages = Math.min(Math.max(1, maxPages), 4);

  const collected: ReviewItem[] = [];
  const seen = new Set<string>();

  for (let page = 1; page <= pages; page += 1) {
    const url = `https://itunes.apple.com/${safeCountry}/rss/customerreviews/page=${page}/id=${appId}/sortby=mostrecent/json`;
    const response = await fetch(url, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(10_000),
    });

    if (!response.ok) {
      if (page === 1) {
        throw new Error(`Apple App Store RSS returned status ${response.status}.`);
      }
      break;
    }

    const payload = (await response.json()) as unknown;
    const items = parseAppStoreRssFeed(payload);
    if (items.length === 0) break;

    for (const item of items) {
      if (!seen.has(item.id)) {
        seen.add(item.id);
        collected.push(item);
      }
    }
  }

  if (collected.length === 0) {
    throw new Error(`No public App Store reviews found for ID ${appId} in country "${safeCountry.toUpperCase()}".`);
  }

  return { appId, reviews: collected };
}
