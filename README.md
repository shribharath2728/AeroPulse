# AeroPulse — Real-Time AQI, Weather ChatBot & Smog-Free Navigation

AeroPulse is a GenAI-powered assistant that helps families, elderly residents, and communities navigate severe winter smog and urban air pollution using **real-time** weather, AQI, and road-corridor data (with zero predefined or fixed answers).

## Architecture

- **Backend (`backend/`)**: Python + Flask + **Gunicorn** (`wsgi.py`, `gunicorn.conf.py`)
  - `GET /api/health` — Service & provider status
  - `GET /api/env?lat=&lon=` — Real-time weather & AQI (OpenWeather + Open-Meteo), thermal inversion detection, cleanest daytime window, 24h forecast
  - `GET /api/geocode/search?q=` & `GET /api/geocode/reverse?lat=&lon=` — Geoapify & Open-Meteo geocoding
  - `GET /api/compare?lat1=&lon1=&lat2=&lon2=` — Live 2-location Climate & AQI comparison
  - `POST /api/advisory` — Groq GenAI real-time AQI prediction + low-emission daily routine, indoor air quality hack, and sustainable seasonal alternative
  - `POST /api/chat` — Groq GenAI Weather & Smog ChatBot grounded in live telemetry
  - `POST /api/navigation` — Real-time AQI & smog-free road navigation advisor (OSRM routes + Open-Meteo batch AQI sampling + Groq corridor advice)
- **Frontend (`frontend/`)**: React (JavaScript) + Vite + Tailwind CSS + Leaflet
  - Elderly-friendly high-contrast UI with large typography, 48px+ tap targets, smooth animations, and browser GPS location detection.

## Running Locally

### 1. Backend (Python + Gunicorn)
```bash
cd backend
pip install -r requirements.txt
# Production (Linux/macOS):
gunicorn -c gunicorn.conf.py wsgi:app
# Or on Windows:
python wsgi.py
```

### 2. Frontend (React JavaScript)
```bash
cd frontend
npm install
npm run dev
```

### 3. Backend Tests
```bash
python -m unittest discover -s backend/tests -v
```
