"""AeroPulse Python Flask + Gunicorn REST API server."""
from __future__ import annotations

import time
from collections import OrderedDict
from typing import Any
from flask import Flask, jsonify, request
from flask_cors import CORS

from config import Config
from services.geocoding import reverse_geocode, search_locations
from services.groq_ai import chat_with_weather_bot, generate_realtime_advisory
from services.navigation import analyze_smog_free_route
from services.weather_aqi import fetch_realtime_env

VALID_HOUSEHOLDS = {"general_adult", "kids_elderly", "asthma_sensitive"}
VALID_HOME_SETUPS = {"budget_no_purifier", "apartment_ac_hepa", "drafty_older_home"}
VALID_COMMUTES = {"two_wheeler_walk", "car", "transit_metro", "work_from_home"}


class BoundedCache:
    """Thread-safe-style bounded LRU/TTL cache for API responses."""

    def __init__(self, max_items: int = 300, ttl_sec: int = 900) -> None:
        self._store: OrderedDict[str, tuple[float, Any]] = OrderedDict()
        self._max_items = max_items
        self._ttl_sec = ttl_sec

    def get(self, key: str) -> Any | None:
        entry = self._store.get(key)
        if not entry:
            return None
        ts, val = entry
        if time.time() - ts > self._ttl_sec:
            self._store.pop(key, None)
            return None
        self._store.move_to_end(key)
        return val

    def set(self, key: str, val: Any) -> None:
        if key in self._store:
            self._store.move_to_end(key)
        elif len(self._store) >= self._max_items:
            self._store.popitem(last=False)
        self._store[key] = (time.time(), val)


def _validate_coord(lat_raw: Any, lon_raw: Any) -> tuple[float, float] | None:
    """Parse and validate latitude/longitude coordinates within WGS84 bounds."""
    try:
        lat = float(lat_raw)
        lon = float(lon_raw)
    except (TypeError, ValueError):
        return None
    if not (-90.0 <= lat <= 90.0 and -180.0 <= lon <= 180.0):
        return None
    return lat, lon


def _validate_profile(profile: Any, allow_empty: bool = False) -> dict[str, Any] | None:
    """Validate and normalize user household, homeSetup, and commute preferences."""
    if profile is None and allow_empty:
        return {"household": "unspecified", "homeSetup": "unspecified", "commute": ["unspecified"]}
    if not isinstance(profile, dict):
        return None
    household = profile.get("household")
    home_setup = profile.get("homeSetup")
    commute = profile.get("commute")

    if allow_empty and (household is None and home_setup is None and (not commute or len(commute) == 0)):
        return {"household": "unspecified", "homeSetup": "unspecified", "commute": ["unspecified"]}

    if household is None:
        household = "general_adult"
    if home_setup is None:
        home_setup = "budget_no_purifier"
    if not commute:
        commute = ["two_wheeler_walk"]

    if household not in VALID_HOUSEHOLDS or home_setup not in VALID_HOME_SETUPS:
        return None
    if not isinstance(commute, list) or any(c not in VALID_COMMUTES for c in commute):
        return None
    return {"household": household, "homeSetup": home_setup, "commute": sorted(commute)}


def create_app() -> Flask:
    app = Flask(__name__)
    origins = [o.strip() for o in Config.CORS_ORIGINS.split(",") if o.strip()]
    CORS(app, resources={r"/api/*": {"origins": origins or "*"}})

    advisory_cache = BoundedCache(max_items=300, ttl_sec=1800)
    rate_map: OrderedDict[str, list[float]] = OrderedDict()

    def is_rate_limited(ip: str, limit: int = 40) -> bool:
        now = time.time()
        stamps = [t for t in rate_map.get(ip, []) if now - t < 60.0]
        if len(stamps) >= limit:
            rate_map[ip] = stamps
            return True
        if len(rate_map) >= 1000 and ip not in rate_map:
            rate_map.popitem(last=False)
        stamps.append(now)
        rate_map[ip] = stamps
        return False

    @app.after_request
    def add_security_headers(response):
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        response.headers["Permissions-Policy"] = "geolocation=(self), microphone=(), camera=()"
        response.headers["Content-Security-Policy"] = "default-src 'none'; frame-ancestors 'none'"
        return response

    @app.get("/api/health")
    def health():
        return jsonify(
            {
                "status": "ok",
                "service": "AeroPulse Python Gunicorn API",
                "groqConfigured": bool(Config.GROQ_API_KEY),
                "geoapifyConfigured": bool(Config.GEOAPIFY_API_KEY),
                "openWeatherConfigured": bool(Config.OPENWEATHER_API_KEY),
            }
        )

    @app.get("/api/geocode/search")
    def geocode_search():
        q = request.args.get("q", "").strip()
        if len(q) < 2:
            return jsonify({"results": []})
        try:
            return jsonify({"results": search_locations(q)})
        except Exception as exc:
            return jsonify({"error": str(exc)}), 502

    @app.get("/api/geocode/reverse")
    def geocode_reverse():
        coords = _validate_coord(request.args.get("lat"), request.args.get("lon"))
        if not coords:
            return jsonify({"error": "Invalid lat/lon coordinates"}), 400
        return jsonify(reverse_geocode(*coords))

    @app.get("/api/env")
    def get_env():
        coords = _validate_coord(request.args.get("lat"), request.args.get("lon"))
        if not coords:
            return jsonify({"error": "Invalid lat/lon coordinates"}), 400
        try:
            return jsonify(fetch_realtime_env(*coords))
        except Exception as exc:
            return jsonify({"error": f"Failed to fetch live weather/AQI: {exc}"}), 502

    @app.get("/api/compare")
    def compare_locations():
        c1 = _validate_coord(request.args.get("lat1"), request.args.get("lon1"))
        c2 = _validate_coord(request.args.get("lat2"), request.args.get("lon2"))
        if not c1 or not c2:
            return jsonify({"error": "Valid lat1/lon1 and lat2/lon2 are required"}), 400
        try:
            env1 = fetch_realtime_env(*c1)
            env2 = fetch_realtime_env(*c2)
            aqi_diff = env1["airQuality"]["aqi"] - env2["airQuality"]["aqi"]
            temp_diff = round(env1["weather"]["temperature"] - env2["weather"]["temperature"], 1)
            return jsonify(
                {
                    "location1": env1,
                    "location2": env2,
                    "comparison": {
                        "aqiDifference": aqi_diff,
                        "cleanerLocation": 2 if aqi_diff > 0 else 1 if aqi_diff < 0 else 0,
                        "temperatureDifferenceC": temp_diff,
                    },
                }
            )
        except Exception as exc:
            return jsonify({"error": f"Comparison fetch failed: {exc}"}), 502

    @app.post("/api/advisory")
    def post_advisory():
        ip = (request.headers.get("X-Forwarded-For") or request.remote_addr or "127.0.0.1").split(",")[0].strip()
        if is_rate_limited(ip):
            return jsonify({"error": "Rate limit exceeded. Please wait a moment."}), 429

        body = request.get_json(silent=True)
        if not isinstance(body, dict):
            return jsonify({"error": "Invalid JSON body"}), 400

        place = body.get("place")
        raw_profile = body.get("profile")
        profile = _validate_profile(raw_profile, allow_empty=True) if raw_profile is not None else None
        if not isinstance(place, dict) or not profile:
            return jsonify({"error": "Missing or invalid place/profile"}), 400

        coords = _validate_coord(place.get("lat"), place.get("lon"))
        if not coords:
            return jsonify({"error": "Invalid place coordinates"}), 400

        safe_place = {
            "name": str(place.get("name", "Selected Location"))[:80],
            "region": str(place.get("region", ""))[:60],
            "country": str(place.get("country", ""))[:60],
            "lat": coords[0],
            "lon": coords[1],
        }
        env_data = body.get("env")
        if not isinstance(env_data, dict):
            try:
                env_data = fetch_realtime_env(*coords)
            except Exception as exc:
                return jsonify({"error": str(exc)}), 502

        cache_key = f"{coords[0]:.2f}_{coords[1]:.2f}_{profile['household']}_{profile['homeSetup']}_{'-'.join(profile['commute'])}"
        cached = advisory_cache.get(cache_key)
        if cached:
            res = jsonify(cached)
            res.headers["X-Cache"] = "HIT"
            return res

        try:
            plan = generate_realtime_advisory(safe_place, env_data, profile)
            advisory_cache.set(cache_key, plan)
            res = jsonify(plan)
            res.headers["X-Cache"] = "MISS"
            return res
        except Exception as exc:
            return jsonify({"error": f"GenAI advisory error: {exc}"}), 503

    @app.post("/api/chat")
    def post_chat():
        ip = (request.headers.get("X-Forwarded-For") or request.remote_addr or "127.0.0.1").split(",")[0].strip()
        if is_rate_limited(ip):
            return jsonify({"error": "Rate limit exceeded."}), 429

        body = request.get_json(silent=True)
        if not isinstance(body, dict):
            return jsonify({"error": "Invalid JSON body"}), 400

        message = str(body.get("message", "")).strip()
        place = body.get("place")
        profile = _validate_profile(body.get("profile"), allow_empty=True) or {
            "household": "unspecified",
            "homeSetup": "unspecified",
            "commute": ["unspecified"],
        }
        if not message or not isinstance(place, dict):
            return jsonify({"error": "Message and place are required"}), 400

        coords = _validate_coord(place.get("lat"), place.get("lon"))
        if not coords:
            return jsonify({"error": "Invalid coordinates"}), 400

        env_data = body.get("env")
        if not isinstance(env_data, dict):
            env_data = fetch_realtime_env(*coords)

        try:
            result = chat_with_weather_bot(message, body.get("history") or [], {**place, "lat": coords[0], "lon": coords[1]}, env_data, profile)
            return jsonify(result)
        except Exception as exc:
            return jsonify({"error": f"ChatBot error: {exc}"}), 503

    @app.post("/api/navigation")
    def post_navigation():
        body = request.get_json(silent=True)
        if not isinstance(body, dict):
            return jsonify({"error": "Invalid JSON body"}), 400

        origin = body.get("origin")
        destination = body.get("destination")
        mode = str(body.get("mode", "drive"))
        if mode not in {"drive", "walk", "bike"}:
            mode = "drive"
        if not isinstance(origin, dict) or not isinstance(destination, dict):
            return jsonify({"error": "Origin and destination are required"}), 400

        o_coords = _validate_coord(origin.get("lat"), origin.get("lon"))
        d_coords = _validate_coord(destination.get("lat"), destination.get("lon"))
        if not o_coords or not d_coords:
            return jsonify({"error": "Invalid origin or destination coordinates"}), 400

        try:
            data = analyze_smog_free_route(
                {"name": str(origin.get("name", "Origin"))[:80], "lat": o_coords[0], "lon": o_coords[1]},
                {"name": str(destination.get("name", "Destination"))[:80], "lat": d_coords[0], "lon": d_coords[1]},
                mode=mode,
            )
            return jsonify(data)
        except Exception as exc:
            return jsonify({"error": f"Navigation error: {exc}"}), 502

    return app


app = create_app()
