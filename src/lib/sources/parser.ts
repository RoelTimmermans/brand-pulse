import type { ReviewItem } from "../types";

/**
 * Lightweight RFC-4180 CSV parser supporting quoted fields, embedded commas,
 * escaped double quotes, and both comma and semicolon delimiters.
 */
export function parseCsvRows(input: string): string[][] {
  const cleaned = input.replace(/^\uFEFF/, "").trim();
  if (!cleaned) return [];

  const firstLine = cleaned.split(/\r?\n/, 1)[0] ?? "";
  const commaCount = (firstLine.match(/,/g) ?? []).length;
  const semiCount = (firstLine.match(/;/g) ?? []).length;
  const delimiter = semiCount > commaCount ? ";" : ",";

  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < cleaned.length; i += 1) {
    const ch = cleaned[i];
    const next = cleaned[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      row.push(field.trim());
      field = "";
    } else if (ch === "\n") {
      row.push(field.trim());
      if (row.some((cell) => cell.length > 0)) rows.push(row);
      row = [];
      field = "";
    } else if (ch === "\r") {
      // Ignore CR
    } else {
      field += ch;
    }
  }

  row.push(field.trim());
  if (row.some((cell) => cell.length > 0)) rows.push(row);
  return rows;
}

function findColumnIndex(headers: string[], candidates: string[]): number {
  const normalized = headers.map((h) => h.toLowerCase().replace(/[^a-z0-9]/g, ""));
  for (const candidate of candidates) {
    const exact = normalized.indexOf(candidate);
    if (exact !== -1) return exact;
  }
  for (const candidate of candidates) {
    const partial = normalized.findIndex((h) => h.includes(candidate));
    if (partial !== -1) return partial;
  }
  return -1;
}

function parseRating(raw: unknown): number | undefined {
  if (typeof raw === "number" && Number.isFinite(raw)) {
    if (raw >= 1 && raw <= 5) return Math.round(raw);
    if (raw > 5 && raw <= 10) return Math.max(1, Math.min(5, Math.round(raw / 2)));
    return undefined;
  }
  if (typeof raw !== "string") return undefined;
  const match = /(\d+(?:[.,]\d+)?)/.exec(raw.trim());
  if (!match) return undefined;
  const value = Number(match[1].replace(",", "."));
  if (!Number.isFinite(value)) return undefined;
  if (value >= 1 && value <= 5) return Math.round(value);
  if (value > 5 && value <= 10) return Math.max(1, Math.min(5, Math.round(value / 2)));
  return undefined;
}

function parseDate(raw: unknown): string | undefined {
  if (typeof raw !== "string" || !raw.trim()) return undefined;
  const parsed = new Date(raw.trim());
  if (Number.isNaN(parsed.getTime())) return undefined;
  return parsed.toISOString().slice(0, 10);
}

export function parseCsvReviews(csvText: string): ReviewItem[] {
  const rows = parseCsvRows(csvText);
  if (rows.length < 2) return [];

  const headers = rows[0];
  const textIdx = findColumnIndex(headers, [
    "text",
    "review",
    "body",
    "comment",
    "content",
    "feedback",
    "message",
    "description",
    "opmerking",
    "beoordeling",
  ]);
  const titleIdx = findColumnIndex(headers, ["title", "headline", "subject", "titel", "summary"]);
  const ratingIdx = findColumnIndex(headers, ["rating", "stars", "score", "sterren", "cijfer"]);
  const dateIdx = findColumnIndex(headers, ["date", "createdat", "published", "datum", "timestamp"]);
  const authorIdx = findColumnIndex(headers, ["author", "name", "customer", "user", "reviewer", "naam"]);

  const resolvedTextIdx = textIdx !== -1 ? textIdx : titleIdx !== -1 ? titleIdx : 0;
  const reviews: ReviewItem[] = [];

  for (let i = 1; i < rows.length; i += 1) {
    const row = rows[i];
    const text = (row[resolvedTextIdx] ?? "").trim();
    const title = titleIdx !== -1 && titleIdx !== resolvedTextIdx ? (row[titleIdx] ?? "").trim() : "";
    if (!text && !title) continue;

    reviews.push({
      id: `csv-${i}`,
      author: authorIdx !== -1 ? row[authorIdx]?.trim() || undefined : undefined,
      title: title || undefined,
      text: text || title,
      rating: ratingIdx !== -1 ? parseRating(row[ratingIdx]) : undefined,
      date: dateIdx !== -1 ? parseDate(row[dateIdx]) : undefined,
      source: "csv",
    });
  }

  return reviews;
}

export function parseJsonReviews(jsonText: string): ReviewItem[] {
  const parsed = JSON.parse(jsonText) as unknown;
  const items: unknown[] = Array.isArray(parsed)
    ? parsed
    : parsed && typeof parsed === "object" && Array.isArray((parsed as Record<string, unknown>).reviews)
      ? ((parsed as Record<string, unknown>).reviews as unknown[])
      : [];

  const reviews: ReviewItem[] = [];
  for (let i = 0; i < items.length; i += 1) {
    const entry = items[i];
    if (typeof entry === "string" && entry.trim().length > 0) {
      reviews.push({
        id: `json-${i + 1}`,
        text: entry.trim(),
        source: "json",
      });
      continue;
    }
    if (!entry || typeof entry !== "object") continue;
    const obj = entry as Record<string, unknown>;
    const text = String(
      obj.text ?? obj.review ?? obj.body ?? obj.comment ?? obj.content ?? obj.feedback ?? ""
    ).trim();
    const title = String(obj.title ?? obj.headline ?? "").trim();
    if (!text && !title) continue;

    reviews.push({
      id: `json-${i + 1}`,
      author: typeof obj.author === "string" ? obj.author.trim() : typeof obj.name === "string" ? obj.name.trim() : undefined,
      title: title || undefined,
      text: text || title,
      rating: parseRating(obj.rating ?? obj.stars ?? obj.score),
      date: parseDate(obj.date ?? obj.created_at ?? obj.publishedAt),
      source: "json",
    });
  }

  return reviews;
}

/**
 * Parses pasted plain text reviews. Splits on blank lines or single newlines.
 * Optionally detects leading star ratings like "[5/5]" or "4* - ...".
 */
export function parsePastedReviews(rawText: string): ReviewItem[] {
  const trimmed = rawText.trim();
  if (!trimmed) return [];

  // Try JSON automatically if user pasted JSON
  if (trimmed.startsWith("[") || trimmed.startsWith("{")) {
    try {
      const jsonReviews = parseJsonReviews(trimmed);
      if (jsonReviews.length > 0) return jsonReviews;
    } catch {
      // Fall through to plain text
    }
  }

  const blocks = trimmed.includes("\n\n")
    ? trimmed.split(/\n{2,}/)
    : trimmed.split(/\r?\n/);

  const reviews: ReviewItem[] = [];
  for (const block of blocks) {
    let line = block.replace(/^[-*•]\s+/, "").trim();
    if (line.length < 8) continue;

    let rating: number | undefined;
    const ratingPrefix = /^(?:\[?(\d)\s*\/\s*5\]?|(\d)\s*(?:stars?|sterren|\*))\s*[-:|]?\s*/i.exec(line);
    if (ratingPrefix) {
      const parsed = Number(ratingPrefix[1] ?? ratingPrefix[2]);
      if (parsed >= 1 && parsed <= 5) {
        rating = parsed;
        line = line.slice(ratingPrefix[0].length).trim();
      }
    }

    if (!line) continue;
    reviews.push({
      id: `paste-${reviews.length + 1}`,
      text: line,
      rating,
      source: "paste",
    });
  }

  return reviews;
}
