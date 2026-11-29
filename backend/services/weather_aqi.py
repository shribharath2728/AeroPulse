"""Real-time weather, air quality, thermal inversion, and forecast service."""
from __future__ import annotations

from datetime import datetime, timezone
from typing import Any
import requests

from config import Config

AQI_BANDS = [
    ("good", "Good", 0, 50, "#10B981", "Air quality is satisfactory with little or no risk."),
    ("moderate", "Moderate", 51, 100, "#F59E0B", "Acceptable air quality; unusually sensitive people should take care."),
    ("unhealthy_sensitive", "Unhealthy for Sensitive", 101, 150, "#F97316", "Sensitive groups (elderly, children, asthma) may experience symptoms."),
    ("unhealthy", "Unhealthy", 151, 200, "#EF4444", "Everyone may begin to experience respiratory effects."),
    ("severe", "Very Unhealthy / Severe", 201, 300, "#BE123C", "Health alert: elevated respiratory risk for all residents."),
    ("hazardous", "Hazardous", 301, 500, "#7C3AED", "Emergency conditions: avoid all outdoor exertion."),
]

WMO_LABELS = {
    0: ("Sunny & Clear", "☀️"),
    1: ("Mainly Clear", "🌤️"),
    2: ("Partly Cloudy", "⛅"),
    3: ("Overcast", "☁️"),
    45: ("Foggy Inversion", "🌫️"),
    48: ("Rime Fog", "🌫️"),
    51: ("Light Drizzle", "🌦️"),
    53: ("Moderate Drizzle", "🌦️"),
    55: ("Dense Drizzle", "🌧️"),
    61: ("Light Rain", "🌧️"),
    63: ("Moderate Rain", "🌧️"),
    65: ("Heavy Rain", "🌧️"),
    71: ("Light Snow", "❄️"),
    73: ("Moderate Snow", "❄️"),
    75: ("Heavy Snow", "❄️"),
    80: ("Rain Showers", "🌦️"),
    95: ("Thunderstorm", "⛈️"),
}


def get_aqi_band(aqi: int | float) -> dict[str, Any]:
    val = int(round(aqi))
    for key, label, low, high, color, desc in AQI_BANDS:
        if val <= high:
            return {"key": key, "label": label, "min": low, "max": high, "color": color, "description": desc}
    key, label, low, high, color, desc = AQI_BANDS[-1]
    return {"key": key, "label": label, "min": low, "max": high, "color": color, "description": desc}


INDIAN_NAQI_BANDS = [
    ("good", "Good", 0, 50, "#10B981"),
    ("satisfactory", "Satisfactory", 51, 100, "#84CC16"),
    ("moderate", "Moderate", 101, 200, "#F59E0B"),
    ("poor", "Poor", 201, 300, "#F97316"),
    ("very_poor", "Very Poor", 301, 400, "#EF4444"),
    ("severe", "Severe", 401, 500, "#BE123C"),
]

_PM25_IN_BP = [
    (0, 30, 0, 50),
    (30, 60, 51, 100),
    (60, 90, 101, 200),
    (90, 120, 201, 300),
    (120, 250, 301, 400),
    (250, 500, 401, 500),
]

_PM10_IN_BP = [
    (0, 50, 0, 50),
    (50, 100, 51, 100),
    (100, 250, 101, 200),
    (250, 350, 201, 300),
    (350, 430, 301, 400),
    (430, 600, 401, 500),
]


def _sub_index(conc: float, breakpoints: list[tuple[int, int, int, int]]) -> float:
    c = max(0.0, conc)
    for c_lo, c_hi, i_lo, i_hi in breakpoints:
        if c <= c_hi:
            return ((i_hi - i_lo) / (c_hi - c_lo)) * (c - c_lo) + i_lo
    return 500.0


def compute_indian_naqi(pm25: float, pm10: float) -> int:
    """Compute Indian National Air Quality Index (CPCB) from PM2.5 and PM10 (µg/m³)."""
    return int(round(max(_sub_index(pm25, _PM25_IN_BP), _sub_index(pm10, _PM10_IN_BP))))


def get_indian_naqi_band(naqi: int | float) -> dict[str, Any]:
    val = int(round(naqi))
    for key, label, low, high, color in INDIAN_NAQI_BANDS:
        if val <= high:
            return {"key": key, "label": label, "min": low, "max": high, "color": color}
    key, label, low, high, color = INDIAN_NAQI_BANDS[-1]
    return {"key": key, "label": label, "min": low, "max": high, "color": color}


def check_inversion_trap(temp_c: float, wind_kmh: float) -> dict[str, Any]:
    active = temp_c < 12.0 and wind_kmh < 8.0
    explanation = (
        f"Active thermal inversion ({temp_c:.1f}°C, stagnant wind {wind_kmh:.1f} km/h): "
        "cold dense air is trapped under warmer air aloft, sealing smog near ground level."
        if active
        else f"No thermal inversion trap ({temp_c:.1f}°C, wind {wind_kmh:.1f} km/h): surface air dispersion is active."
    )
    return {"isActive": active, "temp": round(temp_c, 1), "windSpeed": round(wind_kmh, 1), "explanation": explanation}


def get_seasonal_context(lat: float, temp_c: float) -> dict[str, Any]:
    month = datetime.now(timezone.utc).month
    northern = lat >= 0
    if month in (12, 1, 2):
        season = "Winter" if northern else "Summer"
    elif month in (3, 4, 5):
        season = "Spring" if northern else "Autumn"
    elif month in (6, 7, 8):
        season = "Summer" if northern else "Winter"
    else:
        season = "Autumn" if northern else "Spring"
    return {
        "hemisphere": "Northern Hemisphere" if northern else "Southern Hemisphere",
        "season": season,
        "isCold": temp_c < 10.0,
        "isHot": temp_c > 28.0,
    }


def _fetch_openweather_supplement(lat: float, lon: float) -> dict[str, Any] | None:
    if not Config.OPENWEATHER_API_KEY:
        return None
    try:
        url = (
            f"https://api.openweathermap.org/data/2.5/weather"
            f"?lat={lat}&lon={lon}&units=metric&appid={Config.OPENWEATHER_API_KEY}"
        )
        res = requests.get(url, timeout=5)
        if res.ok:
            return res.json()
    except requests.RequestException:
        return None
    return None


def fetch_realtime_env(lat: float, lon: float) -> dict[str, Any]:
    """Fetch real-time weather, air quality, and 24h/7d forecast from Open-Meteo + optional OpenWeather."""
    weather_url = (
        f"https://api.open-meteo.com/v1/forecast?latitude={lat}&longitude={lon}"
        "&current=temperature_2m,relative_humidity_2m,apparent_temperature,wind_speed_10m,weather_code"
        "&hourly=temperature_2m,wind_speed_10m&timezone=auto&forecast_days=7"
    )
    aqi_url = (
        f"https://air-quality-api.open-meteo.com/v1/air-quality?latitude={lat}&longitude={lon}"
        "&current=us_aqi,pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,ozone"
        "&hourly=pm2_5,us_aqi&timezone=auto&forecast_days=7"
    )

    w_res = requests.get(weather_url, timeout=8)
    a_res = requests.get(aqi_url, timeout=8)
    if not w_res.ok or not a_res.ok:
        raise RuntimeError(f"Upstream weather/AQI service error ({w_res.status_code}/{a_res.status_code})")

    w_data = w_res.json()
    a_data = a_res.json()
    owm_data = _fetch_openweather_supplement(lat, lon)

    w_cur = w_data.get("current", {})
    a_cur = a_data.get("current", {})

    temp = float(owm_data["main"]["temp"]) if owm_data and "main" in owm_data else float(w_cur.get("temperature_2m", 20.0))
    apparent = float(owm_data["main"]["feels_like"]) if owm_data and "main" in owm_data else float(w_cur.get("apparent_temperature", temp))
    humidity = float(owm_data["main"]["humidity"]) if owm_data and "main" in owm_data else float(w_cur.get("relative_humidity_2m", 50.0))
    wind = float(owm_data["wind"]["speed"]) * 3.6 if owm_data and "wind" in owm_data else float(w_cur.get("wind_speed_10m", 6.0))
    w_code = int(w_cur.get("weather_code", 0))
    w_label, w_icon = WMO_LABELS.get(w_code, ("Fair", "🌤️"))
    if owm_data and owm_data.get("weather"):
        w_label = owm_data["weather"][0].get("description", w_label).title()

    aqi = int(round(a_cur.get("us_aqi") or 0))
    pm25 = round(float(a_cur.get("pm2_5") or 0.0), 1)
    pm10 = round(float(a_cur.get("pm10") or 0.0), 1)
    co = round(float(a_cur.get("carbon_monoxide") or 0.0), 1)
    no2 = round(float(a_cur.get("nitrogen_dioxide") or 0.0), 1)
    ozone = round(float(a_cur.get("ozone") or 0.0), 1)
    indian_naqi = compute_indian_naqi(pm25, pm10)

    h_time = a_data.get("hourly", {}).get("time", [])
    h_aqi = a_data.get("hourly", {}).get("us_aqi", [])
    h_pm25 = a_data.get("hourly", {}).get("pm2_5", [])

    clean_window = _derive_clean_window(h_time, h_aqi, h_pm25)
    worst_hour = _derive_worst_hour(h_time, h_aqi, h_pm25)
    hourly_24h = [
        {
            "time": h_time[i],
            "hourLabel": h_time[i][11:16] if len(h_time[i]) >= 16 else h_time[i],
            "aqi": int(round(h_aqi[i] or 0)),
            "pm25": round(float(h_pm25[i] or 0.0), 1),
        }
        for i in range(min(len(h_time), 24))
    ]

    return {
        "weather": {
            "temperature": round(temp, 1),
            "apparentTemp": round(apparent, 1),
            "humidity": round(humidity),
            "windSpeed": round(wind, 1),
            "weatherCode": w_code,
            "condition": w_label,
            "icon": w_icon,
            "provider": "OpenWeather + Open-Meteo" if owm_data else "Open-Meteo",
        },
        "airQuality": {
            "aqi": aqi,
            "band": get_aqi_band(aqi),
            "indianAqi": {
                "aqi": indian_naqi,
                "band": get_indian_naqi_band(indian_naqi),
            },
            "pm25": pm25,
            "pm10": pm10,
            "co": co,
            "no2": no2,
            "ozone": ozone,
        },
        "inversion": check_inversion_trap(temp, wind),
        "seasonal": get_seasonal_context(lat, temp),
        "cleanWindow": clean_window,
        "worstHour": worst_hour,
        "hourly24h": hourly_24h,
        "timezone": w_data.get("timezone", "auto"),
        "fetchedAt": datetime.now(timezone.utc).isoformat(),
    }


def _derive_clean_window(times: list[str], aqis: list[Any], pm25s: list[Any]) -> dict[str, Any]:
    best_avg = float("inf")
    best_start, best_end, best_pm = 11, 14, 0.0
    limit = min(len(times) - 2, 24)
    for i in range(max(0, limit)):
        try:
            hour = int(times[i][11:13])
        except (ValueError, IndexError):
            continue
        if 6 <= hour <= 19:
            vals = [float(aqis[i] or 0), float(aqis[i + 1] or 0), float(aqis[i + 2] or 0)]
            avg = sum(vals) / 3.0
            if avg < best_avg:
                best_avg = avg
                best_start = hour
                best_end = hour + 3
                best_pm = (float(pm25s[i] or 0) + float(pm25s[i + 1] or 0) + float(pm25s[i + 2] or 0)) / 3.0
    if best_avg == float("inf"):
        best_avg = float(aqis[0] or 0) if aqis else 0.0
    return {
        "startHour": best_start,
        "endHour": best_end,
        "avgAqi": int(round(best_avg)),
        "avgPm25": round(best_pm, 1),
        "timeRangeLabel": f"{best_start:02d}:00 – {best_end:02d}:00",
    }


def _derive_worst_hour(times: list[str], aqis: list[Any], pm25s: list[Any]) -> dict[str, Any]:
    worst_aqi = -1.0
    worst_idx = 0
    for i in range(min(len(times), 24)):
        val = float(aqis[i] or 0)
        if val > worst_aqi:
            worst_aqi = val
            worst_idx = i
    label = times[worst_idx][11:16] if worst_idx < len(times) and len(times[worst_idx]) >= 16 else "00:00"
    pm_val = float(pm25s[worst_idx] or 0) if worst_idx < len(pm25s) else 0.0
    return {"timeLabel": label, "aqi": int(round(max(worst_aqi, 0))), "pm25": round(pm_val, 1)}
