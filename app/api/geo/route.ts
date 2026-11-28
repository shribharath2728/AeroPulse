import { NextRequest, NextResponse } from 'next/server';
import { reverseGeocodePoint } from '../../../lib/reverseGeocode';


export async function POST(req: NextRequest) {
  try {
    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
    }
    const { lat, lon } = (body ?? {}) as { lat?: unknown; lon?: unknown };

    if (typeof lat !== 'number' || typeof lon !== 'number') {
      return NextResponse.json(
        { error: 'Invalid coordinates. lat and lon must be numbers.' },
        { status: 400 }
      );
    }

    if (lat < -90 || lat > 90 || lon < -180 || lon > 180) {
      return NextResponse.json(
        { error: 'Coordinates out of range (-90..90, -180..180).' },
        { status: 400 }
      );
    }

    // Extract client IP safely for rate-limiting
    const forwarded = req.headers.get('x-forwarded-for');
    const clientIp = forwarded ? forwarded.split(',')[0].trim() : '127.0.0.1';

    const result = await reverseGeocodePoint(lat, lon, clientIp);

    return NextResponse.json(result);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    console.error('Error in /api/geo:', err);
    return NextResponse.json(
      { error: 'Internal geocoding error', details: message },
      { status: 500 }
    );
  }
}
