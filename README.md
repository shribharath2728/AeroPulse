# AeroPulse — Winter Smog & Urban Air Quality Advisory

AeroPulse is a GenAI-powered assistant that helps families and communities navigate severe winter smog and urban air pollution. It suggests low-emission daily routines, indoor air quality hacks, and sustainable seasonal alternatives tailored to any location and lifestyle profile, while explaining the direct health and emission impact of each choice.

---

## Problem Statement

Urban households face acute health risks from seasonal smog and thermal inversions, yet most air quality apps only display raw numbers without telling people what to *do*. AeroPulse closes that gap: it translates live atmospheric data into concrete, personalized, actionable guidance for four demographic cohorts — General Public, Children & Seniors, Tourists, and Outdoor Workers — with a safety guardrail that ensures AI output never relaxes below physics-based thresholds.

---

## Features

- **Zero-prompt operation** — search any city, paste coordinates, or click the satellite map to get a full advisory instantly.
- **AI-generated action plan** — Groq LLM synthesizes a Daily Routine, Indoor Air Quality Hack, and Seasonal Alternative tailored to the user's household type, home setup, and commute mode.
- **Deterministic safety guardrail** — a physics-based rules engine runs first and clamps all AI verdicts: the AI can only make recommendations *stricter*, never more lenient.
- **Thermal inversion detector** — identifies cold-air trapping events (temperature < 12 °C, wind < 8 km/h) that concentrate ground-level pollutants.
- **24-hour PM₂.₅ forecast chart** — highlights the cleanest daytime window and worst projected hour.
- **7-day outlook** — daily AQI range cards with the best day highlighted.
- **Habit Simulator** — projects personal weekly PM₂.₅ and CO₂ reduction; scales to 50 neighbours for community impact.
- **WhatsApp neighbourhood alert** — one-tap sharing of location-specific guidance.
- **Four demographic cohort advisories** — with expandable numeric rationale per group.
- **Personalized household verdict** — combines household sensitivity, home filtration setup, and commute exposure into a single composite risk summary.
- **10 preset smog-prone cities** — Delhi, Lahore, Beijing, Kraków, Salt Lake City, Santiago, Cairo, Ulaanbaatar, Sarajevo, Bakersfield — loaded with live AQI in one batch request.
- **Responsive dark-mode UI** — glassmorphism cards, severity-keyed accent palette, full keyboard navigation, and ARIA roles throughout.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16 (App Router, Turbopack) |
| Language | TypeScript 5 (strict mode) |
| Styling | Tailwind CSS v4 |
| Map | Leaflet 1.9 (raw, SSR-safe via dynamic import) |
| AI Reasoning | Groq API (OpenAI-compatible, model cascade) |
| Weather & AQI | Open-Meteo (free, no API key required) |
| Geocoding | Open-Meteo Geocoding → Geoapify → LocationIQ → Nominatim (waterfall) |
| Icons | Lucide React |
| Testing | Node.js built-in `node:test` |

---

## Getting Started

### Prerequisites

- Node.js 20 or later
- npm 10 or later

### Installation

```bash
npm install
```

### Environment Variables

Copy `.env.example` to `.env.local` and fill in the values:

```bash
cp .env.example .env.local
```

| Variable | Required | Description |
|---|---|---|
| `GROQ_API_KEY` | Optional | Groq API key. Without it the app falls back to the deterministic rules engine. |
| `GROQ_MODEL` | Optional | Groq model ID (default: `openai/gpt-oss-20b`). |
| `GEOAPIFY_API_KEY` | Optional | Improves reverse geocoding accuracy for map clicks. |
| `LOCATIONIQ_API_KEY` | Optional | Secondary reverse geocoding fallback after Geoapify. |

The app runs fully without any API keys. Groq and the geocoding keys only enhance accuracy.

### Development

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Production Build

```bash
npm run build
npm start
```

### Lint

```bash
npm run lint
```

### Tests

```bash
npm test
```

Tests compile TypeScript to `.test-dist/` and run with the Node.js built-in test runner. No additional test framework is required.

---

## Architecture

```
User interaction (map click / search / preset / geolocation)
  → page.tsx: handleSelectPlace(place)
    → fetchCompleteLocationData()      ← Open-Meteo weather + AQI (parallel)
      → derives cleanWindow, worstHour, 7-day outlook
      → setEnvData
    → advisory pipeline (750 ms debounce)
      → generateDeterministicPlan()   ← instant baseline, set immediately
      → POST /api/advisory
          → validate + sanitize inputs
          → generateDeterministicPlan()   ← server-side baseline
          → check server cache (1 h TTL)
          → Groq model cascade (up to 4 models)
          → mergeSafeGuardrail()          ← enforce verdict strictness
          → cache + return
      → setAdvisoryPlan
```

The UI renders in two phases: the deterministic plan appears instantly, then the Groq-enhanced plan replaces it (or the same deterministic plan stays on cache hit or API failure).

---

## Security

- **Content-Security-Policy** restricts scripts, styles, images, and connections to known origins only.
- **HSTS** with a 2-year max-age and preload.
- **Rate limiting** — 30 req/min per IP on both API routes; global 2,500 req/day cap on reverse geocoding.
- **Input sanitization** — all string fields are stripped of control characters and HTML tags before reaching the AI prompt.
- **Numeric range validation** — all atmospheric values are validated against physical bounds before use.
- **Guardrail** — AI advisory verdicts can only be as strict or stricter than the deterministic baseline.

---

## Data Sources & Attribution

- **Weather & Air Quality**: [Open-Meteo](https://open-meteo.com/) — free, open-source, no API key required.
- **Map Tiles**: [Esri World Imagery](https://www.esri.com/), [OpenStreetMap](https://www.openstreetmap.org/) contributors.
- **Geocoding**: [Open-Meteo Geocoding](https://open-meteo.com/), [Geoapify](https://www.geoapify.com/), [LocationIQ](https://locationiq.com/), [Nominatim / OSM](https://nominatim.org/).
- **AI Reasoning**: [Groq](https://groq.com/).

> **Medical disclaimer**: AeroPulse provides general environmental health guidance based on real-time atmospheric data and is not a substitute for personal medical advice. Consult a healthcare professional for individual health decisions.
