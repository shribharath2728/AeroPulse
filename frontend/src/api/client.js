/**
 * REST API client connecting React frontend to Python Gunicorn backend.
 */
async function requestJson(url, options = {}) {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export function searchLocations(query) {
  return requestJson(`/api/geocode/search?q=${encodeURIComponent(query)}`);
}

export function reverseGeocode(lat, lon) {
  return requestJson(`/api/geocode/reverse?lat=${lat}&lon=${lon}`);
}

export function fetchLiveEnv(lat, lon) {
  return requestJson(`/api/env?lat=${lat}&lon=${lon}`);
}

export function fetchAdvisory(place, profile, env) {
  return requestJson('/api/advisory', {
    method: 'POST',
    body: JSON.stringify({ place, profile, env }),
  });
}

export function sendChatMessage(message, history, place, profile, env) {
  return requestJson('/api/chat', {
    method: 'POST',
    body: JSON.stringify({ message, history, place, profile, env }),
  });
}

export function compareTwoLocations(lat1, lon1, lat2, lon2) {
  return requestJson(`/api/compare?lat1=${lat1}&lon1=${lon1}&lat2=${lat2}&lon2=${lon2}`);
}

export function fetchSmogFreeRoute(origin, destination, mode = 'drive') {
  return requestJson('/api/navigation', {
    method: 'POST',
    body: JSON.stringify({ origin, destination, mode }),
  });
}
