import type { ReviewItem } from "../types";

interface RedditListing {
  data?: {
    children?: Array<{
      data?: {
        id?: string;
        title?: string;
        selftext?: string;
        author?: string;
        subreddit?: string;
        created_utc?: number;
        permalink?: string;
      };
    }>;
  };
}

export async function fetchRedditMentions(
  brandQuery: string,
  limit = 40
): Promise<{ brandName: string; reviews: ReviewItem[] }> {
  const cleanQuery = brandQuery.trim();
  if (cleanQuery.length < 2 || cleanQuery.length > 100) {
    throw new Error("Enter a brand name between 2 and 100 characters.");
  }

  const safeLimit = Math.min(Math.max(10, limit), 75);
  const url = `https://www.reddit.com/search.json?q=${encodeURIComponent(
    `${cleanQuery} review OR experience`
  )}&sort=relevance&t=year&limit=${safeLimit}`;

  const response = await fetch(url, {
    headers: {
      "User-Agent": "BrandPulseOpenSource/1.0 (https://github.com/RoelTimmermans/brand-pulse)",
      Accept: "application/json",
    },
    signal: AbortSignal.timeout(10_000),
  });

  if (!response.ok) {
    throw new Error(
      `Reddit returned status ${response.status}. Try again shortly or use Upload / Paste.`
    );
  }

  const payload = (await response.json()) as RedditListing;
  const children = payload.data?.children ?? [];
  const reviews: ReviewItem[] = [];

  for (const child of children) {
    const post = child.data;
    if (!post) continue;
    const title = (post.title ?? "").trim();
    const body = (post.selftext ?? "").trim();
    const combined = body ? `${title}. ${body}` : title;
    if (combined.length < 20) continue;

    const date =
      typeof post.created_utc === "number"
        ? new Date(post.created_utc * 1000).toISOString().slice(0, 10)
        : undefined;

    reviews.push({
      id: `reddit-${post.id ?? reviews.length + 1}`,
      author: post.author ? `u/${post.author} (r/${post.subreddit ?? "reddit"})` : undefined,
      title: title || undefined,
      text: combined.slice(0, 1500),
      date,
      source: "reddit",
      url: post.permalink ? `https://www.reddit.com${post.permalink}` : undefined,
    });
  }

  if (reviews.length === 0) {
    throw new Error(`No public Reddit discussions found for "${cleanQuery}".`);
  }

  return { brandName: cleanQuery, reviews };
}
