"""Groq GenAI service for real-time AQI prediction, action recommendations, and Weather Chatbot.
Zero predefined or fixed answers: every response is synthesized live from real-time data.
"""
from __future__ import annotations

import json
import re
from typing import Any
import requests

from config import Config

GROQ_URL = "https://api.groq.com/openai/v1/chat/completions"


def _candidate_models() -> list[str]:
    models = [Config.GROQ_MODEL, "openai/gpt-oss-20b", "openai/gpt-oss-120b", "qwen/qwen3.8-27b"]
    seen: list[str] = []
    for m in models:
        if m and m not in seen:
            seen.append(m)
    return seen


def _call_groq(messages: list[dict[str, str]], json_mode: bool = False, temperature: float = 0.4) -> tuple[str, str]:
    if not Config.GROQ_API_KEY:
        raise RuntimeError("GROQ_API_KEY is not configured in .env.local")

    last_err = "Unknown Groq error"
    for model in _candidate_models():
        payload: dict[str, Any] = {
            "model": model,
            "messages": messages,
            "temperature": temperature,
            "max_tokens": 4096,
        }
        if json_mode:
            payload["response_format"] = {"type": "json_object"}

        try:
            res = requests.post(
                GROQ_URL,
                headers={
                    "Content-Type": "application/json",
                    "Authorization": f"Bearer {Config.GROQ_API_KEY}",
                },
                json=payload,
                timeout=15,
            )
            if res.status_code == 401:
                raise RuntimeError("Groq authentication failed (HTTP 401). Check GROQ_API_KEY in .env.local and restart the backend.")
            if res.status_code == 429:
                last_err = f"Rate limit (429) on {model}"
                continue
            if not res.ok:
                last_err = f"Groq {model} returned HTTP {res.status_code}"
                continue

            content = (res.json().get("choices") or [{}])[0].get("message", {}).get("content", "").strip()
            if not content:
                last_err = f"Empty content from {model}"
                continue
            return content, model
        except requests.RequestException as exc:
            last_err = str(exc)

    raise RuntimeError(f"Groq AI request failed: {last_err}")


def _parse_json_strict(raw: str) -> dict[str, Any]:
    try:
        return json.loads(raw)
    except json.JSONDecodeError:
        cleaned = re.sub(r"```json|```", "", raw, flags=re.IGNORECASE).strip()
        return json.loads(cleaned)


def generate_realtime_advisory(
    place: dict[str, Any],
    env_data: dict[str, Any],
    profile: dict[str, Any],
) -> dict[str, Any]:
    """Generate real-time AQI prediction and tailored family/community recommendations via Groq."""
    w = env_data["weather"]
    aq = env_data["airQuality"]
    inv = env_data["inversion"]
    sea = env_data["seasonal"]
    clean = env_data["cleanWindow"]
    worst = env_data["worstHour"]
    hourly_sample = env_data.get("hourly24h", [])[:12]

    prompt = f"""You are AeroPulse, a real-time GenAI environmental health & winter smog assistant for families and communities.
Analyze the live data below and return STRICT JSON ONLY (no markdown). Do NOT use generic canned templates; tailor every sentence to {place.get('name')} and its live numbers.

LIVE REAL-TIME TELEMETRY:
- Location: {place.get('name')}, {place.get('region', '')}, {place.get('country', '')} ({place['lat']:.4f}, {place['lon']:.4f})
- Season & Hemisphere: {sea['hemisphere']}, {sea['season']}
- Weather: {w['condition']}, {w['temperature']}°C (feels like {w['apparentTemp']}°C), Humidity {w['humidity']}%, Wind {w['windSpeed']} km/h
- Thermal Inversion: {'ACTIVE' if inv['isActive'] else 'Inactive'} ({inv['explanation']})
- Air Quality: US EPA AQI {aq['aqi']} ({aq['band']['label']}), Indian NAQI {aq.get('indianAqi', {}).get('aqi', 'N/A')} ({aq.get('indianAqi', {}).get('band', {}).get('label', '')}), PM2.5 {aq['pm25']} µg/m³, PM10 {aq['pm10']} µg/m³, O3 {aq['ozone']} µg/m³, NO2 {aq['no2']} µg/m³, CO {aq['co']} µg/m³
- Cleanest Low-AQI Window: {clean['timeRangeLabel']} (avg AQI {clean['avgAqi']})
- Peak Pollution Hour: {worst['timeLabel']} (AQI {worst['aqi']})
- Next 12h Hourly AQI Curve: {json.dumps(hourly_sample)}

USER PROFILE:
- Household: {profile.get('household', 'general_adult')}
- Home Setup: {profile.get('homeSetup', 'budget_no_purifier')}
- Commute: {', '.join(profile.get('commute', ['two_wheeler_walk']))}

REQUIRED JSON SCHEMA:
{{
  "summary": "2-sentence clear, elderly-friendly summary citing {place.get('name')} and exact AQI/temp numbers",
  "aqiPrediction": {{
    "next6hTrend": "improving" | "worsening" | "stable",
    "predictedPeakAqi": number,
    "explanation": "Plain-language explanation of how wind/inversion/temperature will shift AQI over the next 6-12 hours. IMPORTANT: Only call the trend 'improving' if AQI drops into a healthier severity tier or drops by >=15 points; if it stays in the same severity band (e.g., 238 to 235), call it 'stable' and note the minor dip."
  }},
  "verdicts": [
    {{"group": "general", "groupLabel": "General Public", "status": "advisable" | "caution" | "not_advisable", "actionLine": "string", "rationale": "string with numbers"}},
    {{"group": "vulnerable", "groupLabel": "Elderly & Children", "status": "advisable" | "caution" | "not_advisable", "actionLine": "string", "rationale": "string with numbers"}},
    {{"group": "workers", "groupLabel": "Outdoor Workers & Exercise", "status": "advisable" | "caution" | "not_advisable", "actionLine": "string", "rationale": "string with numbers"}}
  ],
  "routine": {{
    "title": "Low-Emission Daily Routine for {place.get('name')}",
    "body": "Specific actionable routine using cleanest window {clean['timeRangeLabel']} and commute mode",
    "healthImpactPercent": integer 5..90,
    "emissionCo2Kg": number 0.1..6.0,
    "impactExplanation": "Clear explanation of how this choice cuts PM2.5 inhalation and CO2"
  }},
  "indoor": {{
    "title": "Indoor Air Quality Hack for {place.get('name')}",
    "body": "Specific indoor hack matched to {profile.get('homeSetup')} and {w['humidity']}% humidity",
    "healthImpactPercent": integer 5..90,
    "emissionCo2Kg": number 0.1..6.0,
    "impactExplanation": "Clear explanation of indoor PM2.5 reduction"
  }},
  "seasonal": {{
    "title": "Sustainable {sea['season']} Alternative",
    "body": "Specific sustainable heating/cooling/cooking/waste choice for {w['temperature']}°C in {place.get('name')}",
    "healthImpactPercent": integer 5..90,
    "emissionCo2Kg": number 0.1..6.0,
    "impactExplanation": "Clear explanation of community smog and CO2 reduction"
  }}
}}"""

    raw, model_used = _call_groq(
        [
            {"role": "system", "content": "You are AeroPulse, a real-time weather and AQI health advisor. Respond with valid JSON only."},
            {"role": "user", "content": prompt},
        ],
        json_mode=True,
        temperature=0.4,
    )
    parsed = _parse_json_strict(raw)
    for key in ("summary", "aqiPrediction", "verdicts", "routine", "indoor", "seasonal"):
        if key not in parsed:
            raise RuntimeError(f"Incomplete Groq advisory JSON (missing {key})")

    # Single Source of Truth guard: reconcile AI predictedPeakAqi & trend against live AQI & 24h forecast
    actual_peak = max(int(aq["aqi"]), int(worst["aqi"]))
    pred = parsed.get("aqiPrediction") or {}
    try:
        ai_peak = int(round(float(pred.get("predictedPeakAqi", actual_peak))))
    except (TypeError, ValueError):
        ai_peak = actual_peak
    if abs(ai_peak - actual_peak) > 25:
        pred["predictedPeakAqi"] = actual_peak
    else:
        pred["predictedPeakAqi"] = ai_peak

    delta = pred["predictedPeakAqi"] - int(aq["aqi"])
    if abs(delta) < 15:
        pred["next6hTrend"] = "stable"
    elif delta >= 15:
        pred["next6hTrend"] = "worsening"
    else:
        pred["next6hTrend"] = "improving"
    parsed["aqiPrediction"] = pred

    parsed["model"] = model_used
    parsed["source"] = "AeroPulse AI"
    return parsed


def chat_with_weather_bot(
    user_message: str,
    history: list[dict[str, str]],
    place: dict[str, Any],
    env_data: dict[str, Any],
    profile: dict[str, Any],
) -> dict[str, Any]:
    """Real-time Groq Weather & AQI Chatbot grounded in live environmental telemetry."""
    w = env_data["weather"]
    aq = env_data["airQuality"]
    inv = env_data["inversion"]
    clean = env_data["cleanWindow"]
    worst = env_data["worstHour"]

    system_prompt = f"""You are AeroPulse Assistant — a friendly, clear, elderly-accessible Weather, AQI & Winter Smog Chatbot.
You MUST answer using ONLY the real-time telemetry below (no made-up or fixed answers). Keep sentences short, warm, and easy to read. Always explain the direct health or emission impact of choices.

LIVE CONTEXT FOR {place.get('name')} ({place['lat']:.3f}, {place['lon']:.3f}):
- Weather: {w['condition']}, {w['temperature']}°C (Feels like {w['apparentTemp']}°C), Humidity {w['humidity']}%, Wind {w['windSpeed']} km/h
- US EPA AQI: {aq['aqi']} ({aq['band']['label']}) | Indian NAQI: {aq.get('indianAqi', {}).get('aqi', 'N/A')} ({aq.get('indianAqi', {}).get('band', {}).get('label', '')}) | PM2.5: {aq['pm25']} µg/m³ | PM10: {aq['pm10']} µg/m³ | O3: {aq['ozone']} µg/m³ | NO2: {aq['no2']} µg/m³
- Thermal Inversion: {'ACTIVE' if inv['isActive'] else 'Inactive'} — {inv['explanation']}
- Lowest-AQI Window: {clean['timeRangeLabel']} (avg AQI {clean['avgAqi']})
- Peak Smog Hour: {worst['timeLabel']} (AQI {worst['aqi']})
- User Profile: Household={profile.get('household')}, Home={profile.get('homeSetup')}, Commute={', '.join(profile.get('commute', []))}"""

    messages: list[dict[str, str]] = [{"role": "system", "content": system_prompt}]
    for item in history[-6:]:
        role = item.get("role", "user")
        content = str(item.get("content", "")).strip()
        if role in ("user", "assistant") and content:
            messages.append({"role": role, "content": content[:800]})
    messages.append({"role": "user", "content": user_message.strip()[:800]})

    reply, model_used = _call_groq(messages, json_mode=False, temperature=0.45)
    return {"reply": reply, "model": model_used}
