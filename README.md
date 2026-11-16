# AeroPulse — Automated Winter Smog & Community Advisory

> **A modern, zero-prompt atmospheric decision engine synthesizing live Open-Meteo meteorological & air quality feeds with Google Gemini GenAI reasoning to deliver structured, demographic-tailored winter smog guidance, group travel verdicts, and community impact metrics.**

---

## 🌪️ The Problem & Core Concept

During winter across major urban basins (such as Northern India, Pakistan, Central China, Central Europe, and the American Midwest), **radiation temperature inversions** trap particulate matter (PM2.5, PM10) close to ground level under calm wind conditions. 

Most air quality apps merely display a passive number (e.g. "AQI 340") without answering the critical daily human questions:
- *Is it safe for my asthmatic child to go to school sports today?*
- *When is the thermal inversion lid lifting so I can safely open windows for ventilation?*
- *If I don't own an expensive air purifier, what physical wet-sealing techniques can protect our lungs?*
- *How much personal particulate inhalation and neighborhood CO₂ do our daily choices prevent?*

**AeroPulse solves this with a Zero-Prompt Automated Decision Engine.** Users do not type prompts or converse with a bot. Instead, searching any city or clicking lifestyle profile pills instantly triggers automated atmospheric physics analysis and GenAI clinical reasoning.

---

## 🌟 Key Application Architecture & Features

### 1. Zero-Prompt Automated Decision Engine
- **No Chatbot UI:** No typing questions or conversational chat loops.
- **Dynamic Profile Pills:**
  - **Household:** `General Adult` | `Kids & Elderly` | `Asthma / Respiratory Sensitive`
  - **Home Setup:** `Budget / No Purifier` | `Apartment with AC / HEPA` | `Drafty / Older Home`
  - **Daily Commute:** `Two-Wheeler / Walk` | `Car` | `Public Transit / Metro` | `Work From Home`
- Toggling any pill automatically synthesizes new, customized guidance without needing manual form submissions.

### 2. Live API Integration (Open-Meteo — Zero API Key Needed)
Works globally right out of the box with zero setup:
- **Geocoding & Autocomplete:** `https://geocoding-api.open-meteo.com/v1/search?name={QUERY}&count=6`
- **Live Weather Data:** `https://api.open-meteo.com/v1/forecast?latitude={LAT}&longitude={LON}&current=temperature_2m,relative_humidity_2m,apparent_temperature,wind_speed_10m,weather_code`
- **Live Air Quality & Smog Data:** `https://air-quality-api.open-meteo.com/v1/air-quality?latitude={LAT}&longitude={LON}&current=us_aqi,pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,ozone&hourly=pm2_5,us_aqi`
- **1-Click Test Presets:** High-smog test hubs (**New Delhi**, **Lahore**, **Beijing**, **Patna**, **Chennai**) plus clean baseline controls (**Helsinki**).

### 3. Section A: Live Smog & Weather Snapshot (The Weather Layer)
- Dynamic US AQI hero meter with color-coded severity aura (Emerald, Amber, Orange, Crimson, Violet).
- Real-time **PM2.5**, **PM10**, **Temperature**, **Relative Humidity**, and **Wind Speed**.
- **Inversion Trap Indicator:** Specifically calculated from cold surface temperatures and calm winds (< 8 km/h). Explains the boundary layer physics trapping particulate plumes within street breathing zones.
- **24-Hour Diurnal PM2.5 Curve & Ventilation Window:** Visualizes diurnal smog peaks versus the solar convection dispersion window (1:00 PM – 3:30 PM).

### 4. Section B: "Is It Advisable to Visit?" Group Verdict Matrix
Automated 4-card travel and activity matrix tailored to live atmospheric telemetry:
1. **General Public / Healthy Adults** (e.g. *Advisable with N95 mask / Limit outdoor stay to 45 mins*)
2. **Children & Senior Citizens** (e.g. *Not Advisable — High risk of acute airway irritation*)
3. **Tourists & Sightseers** (e.g. *Reschedule open-air monuments; stick to indoor venues*)
4. **Outdoor Workers & Athletes** (e.g. *Avoid strenuous cardio; shift activity to midday dispersion window*)

### 5. Section C: Automated Resident Adaptation Plan (GenAI Powered)
Calls `/api/advisory` (powered by Google Gemini API via structured JSON output, with a deterministic epidemiological fallback engine):
1. **Low-Emission Daily Routine:** Commute routing, plume avoidance, and departure shift tailored to that city's diurnal inversion curve.
2. **Indoor Air Quality (IAQ) Hack:** Practical, budget-matched indoor steps (e.g. rolled damp towel door threshold sealing and wet-mopping for *Budget / No Purifier*; optimal ventilation windows).
3. **Sustainable Winter Alternative:** Cleaner swaps for heating, cooking, and bio-safety.

### 6. Section D: Direct Impact Breakdown & Habit Simulator
- **Direct Impact Badges** on every action card:
  - *Personal Health Impact* (e.g. "Cuts personal PM2.5 inhalation by ~74% today")
  - *Emission Reduction* (e.g. "Prevents ~2.4 kg CO₂ & localized exhaust surge")
- **Interactive Habit Checklist:** Toggle adoption of any habit to immediately update the live **Weekly Household & Community Impact Meter** (cumulative PM2.5 avoided in µg, weekly CO₂ abated in kg, and clean lung recovery hours).
- **Neighborhood Scale Multiplier:** Projects the collective impact if 100 households adopt the plan.
- **Copy Neighborhood WhatsApp Alert:** One-click pre-formatted community bulletin complete with emojis, localized metrics, ventilation hours, and building safety tips ready to paste into residential WhatsApp or Telegram groups.

---

## 🛠️ Tech Stack

- **Framework:** Next.js 14 (App Router)
- **Language:** TypeScript
- **Styling:** Tailwind CSS (Dark atmospheric aesthetic with responsive glassmorphism)
- **Icons:** Lucide React (`lucide-react`)
- **APIs:** Open-Meteo Free APIs (Weather, Air Quality, Geocoding)
- **GenAI Layer:** Google Gemini API via Next.js Route Handler `/api/advisory` (with an epidemiological deterministic fallback engine)

---

## 🚀 Getting Started

### 1. Clone & Install Dependencies
```bash
git clone <repo-url>
cd Obscare
npm install
```

### 2. Environment Configuration (Optional)
The application works **100% out of the box** using its built-in atmospheric science engine even without an API key!

To enable live Google Gemini reasoning, add your API key to `.env.local`:
```bash
cp .env.example .env.local
```
Inside `.env.local`:
```env
GEMINI_API_KEY=your_gemini_api_key_here
```

### 3. Run Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

### 4. Build for Production
```bash
npm run build
npm run start
```

---

## 🔬 Atmospheric Inversion Physics Reference

A radiation inversion occurs when:
1. Longwave radiation from the Earth's surface during clear, calm winter nights cools the ground faster than the overlying air.
2. Surface temperature drops below the air temperature at 150m–300m, establishing a positive vertical thermal gradient ($dT/dz > 0$).
3. When surface horizontal wind speeds are sluggish ($< 8\text{ km/h}$), turbulence and convective mixing are suppressed.
4. Particulate mass from vehicular exhaust, solid fuel heating, and road dust is mechanically sealed beneath this thermal cap, causing PM2.5 levels to surge until solar radiation warms the ground during the midday window ($12:30\text{ PM} - 3:30\text{ PM}$).

AeroPulse detects and calculates this condition automatically, advising citizens exactly when it is safe to open windows, commute, or exercise.
