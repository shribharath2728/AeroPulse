"""Unit and endpoint tests for AeroPulse Python Flask + Gunicorn backend."""
import json
import sys
import unittest
from pathlib import Path
from unittest.mock import patch

BACKEND_DIR = Path(__file__).resolve().parent.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app import create_app  # noqa: E402
from config import Config  # noqa: E402
from services.weather_aqi import check_inversion_trap, compute_indian_naqi, get_aqi_band, get_indian_naqi_band  # noqa: E402
from services.geocoding import parse_coordinates  # noqa: E402

SAMPLE_ENV = {
    "weather": {
        "temperature": 9.2,
        "apparentTemp": 7.8,
        "humidity": 78,
        "windSpeed": 4.0,
        "weatherCode": 45,
        "condition": "Foggy Inversion",
        "icon": "🌫️",
        "provider": "Open-Meteo",
    },
    "airQuality": {
        "aqi": 215,
        "pm25": 140.0,
        "pm10": 195.0,
        "co": 850.0,
        "no2": 55.0,
        "ozone": 26.0,
        "band": get_aqi_band(215),
    },
    "inversion": check_inversion_trap(9.2, 4.0),
    "seasonal": {"hemisphere": "Northern Hemisphere", "season": "Winter", "isCold": True, "isHot": False},
    "cleanWindow": {"startHour": 13, "endHour": 16, "avgAqi": 150, "avgPm25": 88.0, "timeRangeLabel": "13:00 – 16:00"},
    "worstHour": {"timeLabel": "07:00", "aqi": 260, "pm25": 170.0},
    "hourly24h": [{"time": "2026-11-28T00:00", "hourLabel": "00:00", "aqi": 215, "pm25": 140.0}],
    "timezone": "Asia/Kolkata",
    "fetchedAt": "2026-11-28T00:00:00+00:00",
}

VALID_PLACE = {"name": "Delhi", "region": "Delhi", "country": "India", "lat": 28.6139, "lon": 77.209}
VALID_PROFILE = {"household": "kids_elderly", "homeSetup": "budget_no_purifier", "commute": ["two_wheeler_walk"]}


class AeroPulseBackendTests(unittest.TestCase):
    def setUp(self) -> None:
        self.app = create_app()
        self.client = self.app.test_client()

    def test_health_and_security_headers(self) -> None:
        res = self.client.get("/api/health")
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.headers.get("X-Content-Type-Options"), "nosniff")
        self.assertEqual(res.headers.get("X-Frame-Options"), "DENY")
        data = res.get_json()
        self.assertEqual(data["status"], "ok")

    def test_weather_and_geo_helpers(self) -> None:
        self.assertTrue(check_inversion_trap(10.0, 5.0)["isActive"])
        self.assertFalse(check_inversion_trap(15.0, 5.0)["isActive"])
        self.assertEqual(get_aqi_band(42)["key"], "good")
        self.assertEqual(get_aqi_band(240)["key"], "severe")
        self.assertEqual(compute_indian_naqi(25.0, 40.0), 42)
        self.assertEqual(get_indian_naqi_band(150)["label"], "Moderate")
        self.assertEqual(parse_coordinates("28.61, 77.20"), (28.61, 77.20))
        self.assertIsNone(parse_coordinates("99.0, 77.20"))

    def test_env_validation(self) -> None:
        res = self.client.get("/api/env?lat=95&lon=77")
        self.assertEqual(res.status_code, 400)

    def test_advisory_validation_and_no_fixed_fallback(self) -> None:
        res = self.client.post("/api/advisory", json={"place": VALID_PLACE})
        self.assertEqual(res.status_code, 400)

        prev = Config.GROQ_API_KEY
        Config.GROQ_API_KEY = ""
        try:
            res2 = self.client.post("/api/advisory", json={"place": VALID_PLACE, "profile": VALID_PROFILE, "env": SAMPLE_ENV})
            self.assertEqual(res2.status_code, 503)
        finally:
            Config.GROQ_API_KEY = prev

    def test_advisory_groq_and_cache(self) -> None:
        mock_ai = {
            "summary": "Delhi AQI 215 with winter inversion.",
            "aqiPrediction": {"next6hTrend": "worsening", "predictedPeakAqi": 250, "explanation": "Stagnant wind traps smog."},
            "verdicts": [{"group": "vulnerable", "groupLabel": "Elderly & Children", "status": "not_advisable", "actionLine": "Stay indoors", "rationale": "AQI 215"}],
            "routine": {"title": "Midday Walk", "body": "Use 13:00-16:00.", "healthImpactPercent": 60, "emissionCo2Kg": 1.5, "impactExplanation": "Cuts PM2.5."},
            "indoor": {"title": "Wet Mop & Seal", "body": "Seal sills.", "healthImpactPercent": 50, "emissionCo2Kg": 0.4, "impactExplanation": "Cuts indoor soot."},
            "seasonal": {"title": "Clean Heating", "body": "Avoid biomass.", "healthImpactPercent": 45, "emissionCo2Kg": 3.2, "impactExplanation": "Cuts CO2."},
            "model": "openai/gpt-oss-20b",
            "source": "AeroPulse AI",
        }
        with patch("app.generate_realtime_advisory", return_value=mock_ai) as mock_fn:
            r1 = self.client.post("/api/advisory", json={"place": VALID_PLACE, "profile": VALID_PROFILE, "env": SAMPLE_ENV})
            self.assertEqual(r1.status_code, 200)
            self.assertEqual(r1.headers.get("X-Cache"), "MISS")

            r2 = self.client.post("/api/advisory", json={"place": VALID_PLACE, "profile": VALID_PROFILE, "env": SAMPLE_ENV})
            self.assertEqual(r2.status_code, 200)
            self.assertEqual(r2.headers.get("X-Cache"), "HIT")
            self.assertEqual(mock_fn.call_count, 1)

    def test_ai_prediction_single_source_of_truth_guard(self) -> None:
        from services.groq_ai import generate_realtime_advisory

        mild_env = json.loads(json.dumps(SAMPLE_ENV))
        mild_env["airQuality"]["aqi"] = 55
        mild_env["airQuality"]["band"] = get_aqi_band(55)
        mild_env["worstHour"] = {"timeLabel": "19:00", "aqi": 89, "pm25": 30.0}

        hallucinated = {
            "summary": "Karavilai AQI is 55.",
            "aqiPrediction": {"next6hTrend": "improving", "predictedPeakAqi": 238, "explanation": "Test"},
            "verdicts": [{"group": "general", "groupLabel": "General Public", "status": "advisable", "actionLine": "Ok", "rationale": "AQI 55"}],
            "routine": {"title": "Walk", "body": "Walk.", "healthImpactPercent": 20, "emissionCo2Kg": 1.0, "impactExplanation": "Clean."},
            "indoor": {"title": "Air", "body": "Open.", "healthImpactPercent": 20, "emissionCo2Kg": 0.5, "impactExplanation": "Fresh."},
            "seasonal": {"title": "Fan", "body": "Use fan.", "healthImpactPercent": 15, "emissionCo2Kg": 1.2, "impactExplanation": "Low CO2."},
        }
        with patch("services.groq_ai._call_groq", return_value=(json.dumps(hallucinated), "openai/gpt-oss-20b")):
            result = generate_realtime_advisory({"name": "Karavilai", "lat": 8.2, "lon": 77.3}, mild_env, VALID_PROFILE)
            self.assertEqual(result["aqiPrediction"]["predictedPeakAqi"], 89)
            self.assertEqual(result["aqiPrediction"]["next6hTrend"], "worsening")

    def test_chat_endpoint(self) -> None:
        with patch("app.chat_with_weather_bot", return_value={"reply": "AQI is 215 in Delhi. Stay indoors.", "model": "openai/gpt-oss-20b"}):
            res = self.client.post(
                "/api/chat",
                json={"message": "Can my parents walk?", "place": VALID_PLACE, "profile": VALID_PROFILE, "env": SAMPLE_ENV},
            )
            self.assertEqual(res.status_code, 200)
            self.assertIn("215", res.get_json()["reply"])

            # Works with empty/unset profile (location-only)
            res_no_prof = self.client.post(
                "/api/chat",
                json={"message": "How is the weather?", "place": VALID_PLACE, "profile": {"household": None, "homeSetup": None, "commute": []}, "env": SAMPLE_ENV},
            )
            self.assertEqual(res_no_prof.status_code, 200)

    def test_compare_endpoint(self) -> None:
        env2 = json.loads(json.dumps(SAMPLE_ENV))
        env2["airQuality"]["aqi"] = 45
        env2["weather"]["temperature"] = 24.0
        with patch("app.fetch_realtime_env", side_effect=[SAMPLE_ENV, env2]):
            res = self.client.get("/api/compare?lat1=28.61&lon1=77.20&lat2=8.18&lon2=77.41")
            self.assertEqual(res.status_code, 200)
            data = res.get_json()
            self.assertEqual(data["comparison"]["cleanerLocation"], 2)
            self.assertEqual(data["comparison"]["aqiDifference"], 170)

    def test_navigation_endpoint(self) -> None:
        mock_nav = {
            "origin": VALID_PLACE,
            "destination": {"name": "Noida", "lat": 28.5355, "lon": 77.391},
            "mode": "drive",
            "recommendedRouteId": "route-1",
            "pm25ReductionVsWorstPct": 22,
            "routes": [{"id": "route-1", "label": "Route 1", "avgAqi": 180, "avgPm25": 95.0}],
            "aiAdvice": {"headline": "Take Route 1", "guidance": "22% lower PM2.5", "precaution": "Use cabin recirculation."},
        }
        with patch("app.analyze_smog_free_route", return_value=mock_nav):
            res = self.client.post(
                "/api/navigation",
                json={"origin": VALID_PLACE, "destination": {"name": "Noida", "lat": 28.5355, "lon": 77.391}, "mode": "drive"},
            )
            self.assertEqual(res.status_code, 200)
            self.assertEqual(res.get_json()["recommendedRouteId"], "route-1")


    def test_security_headers_csp_and_permissions(self):
        resp = self.client.get("/api/health")
        self.assertEqual(resp.status_code, 200)
        self.assertIn("Permissions-Policy", resp.headers)
        self.assertEqual(resp.headers.get("Content-Security-Policy"), "default-src 'none'; frame-ancestors 'none'")

    def test_bounded_cache_eviction(self):
        from app import BoundedCache
        cache = BoundedCache(max_items=2, ttl_sec=60)
        cache.set("a", 1)
        cache.set("b", 2)
        cache.set("c", 3)
        self.assertIsNone(cache.get("a"))
        self.assertEqual(cache.get("b"), 2)
        self.assertEqual(cache.get("c"), 3)

    def test_invalid_profile_and_coords_rejected(self):
        resp = self.client.post(
            "/api/advisory",
            json={
                "lat": 200,
                "lon": 77.2,
                "profile": {"household": "invalid_group"},
            },
        )
        self.assertEqual(resp.status_code, 400)


if __name__ == "__main__":
    unittest.main()
