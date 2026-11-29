"""Geoapify + Open-Meteo forward and reverse geocoding service."""
from __future__ import annotations

import re
from typing import Any
import requests

from config import Config

COORD_RE = re.compile(r"^\s*(-?\d+(?:\.\d+)?)\s*[,\s]\s*(-?\d+(?:\.\d+)?)\s*$")


def parse_coordinates(query: str) -> tuple[float, float] | None:
    match = COORD_RE.match(query or "")
    if not match:
        return None
    lat, lon = float(match.group(1)), float(match.group(2))
    if -90 <= lat <= 90 and -180 <= lon <= 180:
        return lat, lon
    return None


def search_locations(query: str) -> list[dict[str, Any]]:
    """Forward geocode using Geoapify (primary when key is set) or Open-Meteo Geocoding."""
    trimmed = (query or "").strip()
    if len(trimmed) < 2:
        return []

    coords = parse_coordinates(trimmed)
    if coords:
        lat, lon = coords
        return [
            {
                "name": f"Coordinates ({lat:.2f}, {lon:.2f})",
                "region": "Direct Input",
                "country": "Custom Point",
                "lat": lat,
                "lon": lon,
                "provider": "coordinates",
            }
        ]

    if Config.GEOAPIFY_API_KEY:
        try:
            url = "https://api.geoapify.com/v1/geocode/autocomplete"
            res = requests.get(
                url,
                params={"text": trimmed, "limit": 6, "apiKey": Config.GEOAPIFY_API_KEY},
                timeout=6,
            )
            if res.ok:
                features = res.json().get("features", [])
                results = []
                for feat in features:
                    props = feat.get("properties", {})
                    name = props.get("city") or props.get("town") or props.get("village") or props.get("name") or props.get("formatted")
                    if not name:
                        continue
                    results.append(
                        {
                            "name": name,
                            "region": props.get("state") or props.get("county") or "",
                            "country": props.get("country") or "",
                            "lat": float(props["lat"]),
                            "lon": float(props["lon"]),
                            "provider": "Geoapify",
                        }
                    )
                if results:
                    return results[:5]
        except requests.RequestException:
            pass

    res = requests.get(
        "https://geocoding-api.open-meteo.com/v1/search",
        params={"name": trimmed, "count": 6, "language": "en", "format": "json"},
        timeout=6,
    )
    if not res.ok:
        raise RuntimeError(f"Geocoding service failed with status {res.status_code}")

    raw = res.json().get("results") or []
    return [
        {
            "name": item.get("name", ""),
            "region": item.get("admin1") or item.get("admin2") or "",
            "country": item.get("country") or "",
            "lat": float(item["latitude"]),
            "lon": float(item["longitude"]),
            "provider": "Open-Meteo",
        }
        for item in raw[:5]
    ]


def reverse_geocode(lat: float, lon: float) -> dict[str, Any]:
    """Reverse geocode coordinates using Geoapify (primary) or OpenStreetMap Nominatim."""
    if Config.GEOAPIFY_API_KEY:
        try:
            res = requests.get(
                "https://api.geoapify.com/v1/geocode/reverse",
                params={"lat": lat, "lon": lon, "apiKey": Config.GEOAPIFY_API_KEY},
                timeout=6,
            )
            if res.ok:
                features = res.json().get("features", [])
                if features:
                    props = features[0].get("properties", {})
                    city = props.get("city") or props.get("town") or props.get("village") or props.get("suburb") or props.get("county")
                    return {
                        "name": city or f"Point ({lat:.2f}, {lon:.2f})",
                        "region": props.get("state") or "",
                        "country": props.get("country") or "",
                        "lat": lat,
                        "lon": lon,
                        "provider": "Geoapify",
                    }
        except requests.RequestException:
            pass

    try:
        res = requests.get(
            "https://nominatim.openstreetmap.org/reverse",
            params={"lat": lat, "lon": lon, "format": "jsonv2"},
            headers={"User-Agent": "AeroPulse-WeatherAQI/2.0"},
            timeout=6,
        )
        if res.ok:
            data = res.json()
            addr = data.get("address", {})
            city = addr.get("city") or addr.get("town") or addr.get("village") or addr.get("suburb") or addr.get("county")
            return {
                "name": city or f"Point ({lat:.2f}, {lon:.2f})",
                "region": addr.get("state") or "",
                "country": addr.get("country") or "",
                "lat": lat,
                "lon": lon,
                "provider": "OpenStreetMap",
            }
    except requests.RequestException:
        pass

    return {
        "name": f"Location ({lat:.2f}, {lon:.2f})",
        "region": "",
        "country": "",
        "lat": lat,
        "lon": lon,
        "provider": "coordinates",
    }
