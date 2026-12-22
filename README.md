# Brand Pulse

An open-source web app that scans and analyzes customer reviews to generate a structured **Brand Perception**, **Sentiment**, **Tops** (what works & copy gold), and **Tips** (friction & action plan) report.

Zero CLI required for day-to-day use. Works 100% free out of the box with a deterministic engine, and optionally enhances insights using your own AI API key (Google Gemini free tier, OpenAI, or Anthropic).

Built by [Roel Timmermans](https://www.roeltimmermans.com) | MIT License

---

## Why Brand Pulse?

Customer reviews hold the exact language buyers use to describe your brand, along with the operational leaks costing you retention. Yet most review tools lock basic sentiment and theme summaries behind expensive enterprise plans.

Brand Pulse follows a **deterministic-first** architecture:
- All review counts, star distributions, sentiment ratios, and theme totals are calculated deterministically in code (zero LLM math hallucinations).
- Optional AI synthesis (Bring Your Own Key) adds deeper brand perception summaries, "promise vs. reality" framing, marketing copy angles, and prioritized action items.

---

## Free & Open Input Sources

Everything runs from the web UI with no paid scraping APIs:

1. **Trustpilot (Public Pages):** Enter any domain (e.g. `coolblue.nl`) or Trustpilot URL to scan publicly visible reviews server-side.
2. **Apple App Store (Official Free RSS):** Search any iOS app by name and country, or paste an App ID, to pull recent public reviews.
3. **Reddit (Public JSON Search):** Scan candid customer discussions from the past year for any brand or product.
4. **Universal Upload / Paste:** Drag and drop any `.csv`, `.json`, or `.txt` export (Trustpilot, Kiyoh, Shopify, Google Business, Reviews.io, Zendesk), or paste raw reviews directly.
5. **Built-in Demo Datasets:** Test the full report in one click (both English and Dutch datasets included).

---

## Quick Start (Web App)

### Option 1: Deploy to Vercel (No local setup)

Fork this repository and import it into Vercel. No environment variables are required to start using Brand Pulse.

### Option 2: Run Locally

```bash
git clone https://github.com/RoelTimmermans/brand-pulse.git
cd brand-pulse
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Optional AI Enhancement (BYOK)

Brand Pulse works completely without an API key. If you want deeper qualitative synthesis:

- Pick **Google Gemini** (free tier available via Google AI Studio), **OpenAI**, or **Anthropic** in the web UI and paste your key for the current session (never stored or logged).
- Or configure defaults in `.env.local` using `.env.example`.

---

## Export & Reporting

- **Copy Markdown / Download `.md`:** Ready to paste into Notion, Slack, GitHub, or leadership updates.
- **Print / Save PDF:** Clean editorial print stylesheet built in.
- **Evidence Explorer:** Filter every underlying review by sentiment, theme, or keyword to verify every insight.

---

## Scripts

```bash
npm run dev        # Start local web app
npm run build      # Production build
npm run typecheck  # TypeScript strict check
npm run lint       # ESLint check
npm test           # Run Vitest unit tests
```

---

## Nederlands

**Brand Pulse** is een open-source webapp om klantreviews (via Trustpilot, Apple App Store, Reddit of CSV/JSON-exports) om te zetten naar een concreet overzicht van merkperceptie, sentiment, **Tops** (sterke punten en klantquotes voor marketing) en **Tips** (frictie en verbeteracties). Werkt standaard gratis en zonder API-key, met optionele AI-verdieping via je eigen sleutel.

Gemaakt door [Roel Timmermans](https://www.roeltimmermans.com/nl/). MIT-licentie.
