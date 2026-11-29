"""Real-time AQI & smog-free road navigation service."""
from __future__ import annotations

import logging
import math
from typing import Any
import requests

logger = logging.getLogger(__name__)

from config import Config
from services.groq_ai import _call_groq, _parse_json_strict
from services.weather_aqi import get_aqi_band


def _haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    r = 6371.0
    d_lat = math.radians(lat2 - lat1)
    d_lon = math.radians(lon2 - lon1)
    a = (
        math.sin(d_lat / 2) ** 2
        + math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) * math.sin(d_lon / 2) ** 2
    )
    return r * 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))


def _sample_points(coords: list[list[float]], max_samples: int = 4) -> list[tuple[float, float]]:
    """Sample (lat, lon) points evenly along a [lon, lat] GeoJSON coordinate list."""
    if not coords:
        return []
    if len(coords) <= max_samples:
        return [(c[1], c[0]) for c in coords]
    step = (len(coords) - 1) / (max_samples - 1)
    return [(coords[round(i * step)][1], coords[round(i * step)][0]) for i in range(max_samples)]


def _fetch_osrm_routes(o_lat: float, o_lon: float, d_lat: float, d_lon: float, mode: str) -> list[dict[str, Any]]:
    profile = "foot" if mode == "walk" else "bike" if mode == "bike" else "driving"
    url = (
        f"https://router.project-osrm.org/route/v1/{profile}/"
        f"{o_lon},{o_lat};{d_lon},{d_lat}?alternatives=true&overview=full&geometries=geojson&steps=true"
    )
    res = requests.get(url, timeout=8)
    if not res.ok:
        return []
    data = res.json()
    routes = []
    for idx, r in enumerate(data.get("routes", [])[:3]):
        geom = r.get("geometry", {}).get("coordinates", [])
        legs = r.get("legs", [{}])
        road_names = []
        for step in legs[0].get("steps", []):
            name = (step.get("name") or "").strip()
            if name and name not in road_names:
                road_names.append(name)
        routes.append(
            {
                "id": f"route-{idx + 1}",
                "label": f"Route {idx + 1}" + (f" via {', '.join(road_names[:2])}" if road_names else ""),
                "distanceKm": round(float(r.get("distance", 0)) / 1000.0, 2),
                "durationMin": round(float(r.get("duration", 0)) / 60.0, 1),
                "coordinates": geom,  # [lon, lat]
                "roads": road_names[:6],
            }
        )
    return routes


def _batch_aqi_for_points(points: list[tuple[float, float]]) -> list[dict[str, float]]:
    if not points:
        return []
    lats = ",".join(f"{p[0]:.4f}" for p in points)
    lons = ",".join(f"{p[1]:.4f}" for p in points)
    url = f"https://air-quality-api.open-meteo.com/v1/air-quality?latitude={lats}&longitude={lons}&current=us_aqi,pm2_5"
    res = requests.get(url, timeout=8)
    if not res.ok:
        raise RuntimeError(f"Batch AQI fetch failed ({res.status_code})")
    data = res.json()
    items = data if isinstance(data, list) else [data]
    out = []
    for item in items:
        cur = item.get("current", {})
        out.append({"aqi": float(cur.get("us_aqi") or 0), "pm25": float(cur.get("pm_2_5") or 0)})
    return out


def analyze_smog_free_route(
    origin: dict[str, Any],
    destination: dict[str, Any],
    mode: str = "drive",
) -> dict[str, Any]:
    """Evaluate real-time road corridors between origin and destination and recommend the lowest-AQI route."""
    o_lat, o_lon = float(origin["lat"]), float(origin["lon"])
    d_lat, d_lon = float(destination["lat"]), float(destination["lon"])

    routes = _fetch_osrm_routes(o_lat, o_lon, d_lat, d_lon, mode)
    if not routes:
        # Direct corridor fallback if OSRM cannot route across water/unmapped area
        mid_lat, mid_lon = (o_lat + d_lat) / 2.0, (o_lon + d_lon) / 2.0
        dist = round(_haversine_km(o_lat, o_lon, d_lat, d_lon), 2)
        routes = [
            {
                "id": "route-1",
                "label": "Direct Corridor",
                "distanceKm": dist,
                "durationMin": round(dist * (12 if mode == "walk" else 2.2), 1),
                "coordinates": [[o_lon, o_lat], [mid_lon, mid_lat], [d_lon, d_lat]],
                "roads": ["Primary Corridor"],
            }
        ]

    all_samples: list[tuple[float, float]] = []
    route_sample_slices: list[tuple[int, int]] = []
    for r in routes:
        pts = _sample_points(r["coordinates"], max_samples=4)
        start = len(all_samples)
        all_samples.extend(pts)
        route_sample_slices.append((start, len(all_samples)))

    aqi_readings = _batch_aqi_for_points(all_samples)

    evaluated = []
    for r, (start, end) in zip(routes, route_sample_slices):
        slice_vals = aqi_readings[start:end]
        avg_aqi = round(sum(x["aqi"] for x in slice_vals) / max(len(slice_vals), 1))
        max_aqi = round(max((x["aqi"] for x in slice_vals), default=0))
        avg_pm25 = round(sum(x["pm25"] for x in slice_vals) / max(len(slice_vals), 1), 1)
        evaluated.append(
            {
                "id": r["id"],
                "label": r["label"],
                "distanceKm": r["distanceKm"],
                "durationMin": r["durationMin"],
                "avgAqi": avg_aqi,
                "maxAqi": max_aqi,
                "avgPm25": avg_pm25,
                "band": get_aqi_band(avg_aqi),
                "roads": r["roads"],
                "coordinates": [[c[1], c[0]] for c in r["coordinates"]],  # [lat, lon] for Leaflet
            }
        )

    evaluated.sort(key=lambda x: (x["avgAqi"], x["maxAqi"], x["durationMin"]))
    best = evaluated[0]
    worst = evaluated[-1]
    pm25_saved_pct = (
        round(((worst["avgPm25"] - best["avgPm25"]) / worst["avgPm25"]) * 100)
        if worst["avgPm25"] > 0 and worst["avgPm25"] > best["avgPm25"]
        else 0
    )

    ai_guidance = {
        "headline": f"Take {best['label']} (Avg AQI {best['avgAqi']})",
        "guidance": f"This road corridor has an average PM2.5 of {best['avgPm25']} µg/m³ over {best['distanceKm']} km.",
        "precaution": "Use cabin air recirculation if driving, or wear an N95 mask if walking/cycling.",
    }
    if Config.GROQ_API_KEY:
        try:
            prompt = f"""You are AeroPulse Clean Air Route Advisor. Based on REAL-TIME road AQI sampling from {origin.get('name')} to {destination.get('name')} (mode: {mode}), give concise, elderly-friendly clean air route advice in JSON:
Routes evaluated: {[{k: v for k, v in r.items() if k != 'coordinates'} for r in evaluated]}
Return JSON ONLY:
{{"headline": "short recommended road title", "guidance": "2 clear sentences comparing the cleanest road vs smoggy alternatives with exact AQI/PM2.5", "precaution": "1 clear sentence on mask/cabin recirculation/timing"}}"""
            raw, _ = _call_groq(
                [
                    {"role": "system", "content": "Respond with valid JSON only."},
                    {"role": "user", "content": prompt},
                ],
                json_mode=True,
                temperature=0.3,
            )
            parsed = _parse_json_strict(raw)
            if parsed.get("headline") and parsed.get("guidance"):
                ai_guidance = parsed
        except (RuntimeError, ValueError, TypeError, KeyError) as exc:
            logger.warning("Route AI advice fallback: %s", exc)

    return {
        "origin": origin,
        "destination": destination,
        "mode": mode,
        "recommendedRouteId": best["id"],
        "pm25ReductionVsWorstPct": pm25_saved_pct,
        "routes": evaluated,
        "aiAdvice": ai_guidance,
    }
