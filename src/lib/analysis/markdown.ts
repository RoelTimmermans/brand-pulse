import type { AnalysisReport } from "../types";

export function reportToMarkdown(report: AnalysisReport): string {
  const isNl = report.language === "nl";
  const lines: string[] = [];

  lines.push(`# Brand Pulse: ${report.brandName}`);
  lines.push("");
  lines.push(
    isNl
      ? `Bron: ${report.sourceLabel} | Reviews: ${report.stats.totalReviews} | Analyse: ${
          report.mode === "ai-enhanced" ? `AI (${report.provider})` : "Deterministisch (lokaal)"
        } | Datum: ${report.analyzedAt.slice(0, 10)}`
      : `Source: ${report.sourceLabel} | Reviews: ${report.stats.totalReviews} | Mode: ${
          report.mode === "ai-enhanced" ? `AI (${report.provider})` : "Deterministic (local)"
        } | Date: ${report.analyzedAt.slice(0, 10)}`
  );
  lines.push("");

  lines.push(isNl ? "## 1. Merkperceptie" : "## 1. Brand Perception");
  lines.push("");
  lines.push(`**${report.perception.headline}**`);
  lines.push("");
  lines.push(report.perception.summary);
  lines.push("");
  lines.push(
    `${isNl ? "**Belofte vs. praktijk:**" : "**Promise vs. reality:**"} ${report.perception.promiseVsReality}`
  );
  lines.push("");

  lines.push(isNl ? "## 2. Kerncijfers & Sentiment" : "## 2. Key Metrics & Sentiment");
  lines.push("");
  lines.push(`- ${isNl ? "Aantal reviews" : "Reviews analyzed"}: **${report.stats.totalReviews}**`);
  if (report.stats.averageRating !== null) {
    lines.push(
      `- ${isNl ? "Gemiddelde score" : "Average rating"}: **${report.stats.averageRating} / 5** (${report.stats.ratedReviews} ${
        isNl ? "beoordeeld" : "rated"
      })`
    );
  }
  lines.push(
    `- ${isNl ? "Sentiment" : "Sentiment"}: **${report.stats.sentimentPercentages.positive}%** ${
      isNl ? "positief" : "positive"
    } / **${report.stats.sentimentPercentages.neutral}%** ${isNl ? "neutraal" : "neutral"} / **${
      report.stats.sentimentPercentages.negative
    }%** ${isNl ? "negatief" : "negative"}`
  );
  lines.push(`- Net Sentiment Score: **${report.stats.netSentimentScore > 0 ? "+" : ""}${report.stats.netSentimentScore}**`);
  lines.push("");

  if (report.themes.length > 0) {
    lines.push(isNl ? "### Thema-overzicht" : "### Theme Breakdown");
    lines.push("");
    lines.push(
      isNl
        ? "| Thema | Vermeldingen | Positief | Neutraal | Negatief | Balans |"
        : "| Theme | Mentions | Positive | Neutral | Negative | Balance |"
    );
    lines.push("|---|---:|---:|---:|---:|---:|");
    for (const theme of report.themes) {
      lines.push(
        `| ${theme.name} | ${theme.mentions} | ${theme.positive} | ${theme.neutral} | ${theme.negative} | ${
          theme.sentimentBalance > 0 ? "+" : ""
        }${theme.sentimentBalance} |`
      );
    }
    lines.push("");
  }

  lines.push(isNl ? "## 3. Tops (Wat werkt & copy-goud)" : "## 3. Tops (What Works & Copy Gold)");
  lines.push("");
  if (report.tops.length === 0) {
    lines.push(isNl ? "_Geen sterke positieve patronen gevonden._" : "_No strong positive patterns detected._");
  } else {
    for (const top of report.tops) {
      lines.push(`### ${top.title} (${top.evidenceCount})`);
      lines.push(top.summary);
      if (top.quote) {
        lines.push(`> "${top.quote}"${top.quoteAuthor ? ` (${top.quoteAuthor})` : ""}`);
      }
      lines.push(`- **${isNl ? "Marketing-invalshoek" : "Marketing angle"}:** ${top.marketingAngle}`);
      lines.push("");
    }
  }

  lines.push(isNl ? "## 4. Tips (Frictie & verbeterpunten)" : "## 4. Tips (Friction & Action Plan)");
  lines.push("");
  if (report.tips.length === 0) {
    lines.push(isNl ? "_Geen terugkerende klachten gevonden._" : "_No recurring friction points detected._");
  } else {
    for (const tip of report.tips) {
      lines.push(`### ${tip.title} [${tip.severity.toUpperCase()}] (${tip.evidenceCount})`);
      lines.push(tip.summary);
      if (tip.quote) {
        lines.push(`> "${tip.quote}"${tip.quoteAuthor ? ` (${tip.quoteAuthor})` : ""}`);
      }
      lines.push(`- **${isNl ? "Aanbevolen actie" : "Recommended action"}:** ${tip.recommendedAction}`);
      lines.push("");
    }
  }

  lines.push("---");
  lines.push("Generated with [Brand Pulse](https://github.com/RoelTimmermans/brand-pulse) by [Roel Timmermans](https://www.roeltimmermans.com)");

  return lines.join("\n");
}
