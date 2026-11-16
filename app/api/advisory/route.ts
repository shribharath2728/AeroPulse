import { NextResponse } from "next/server";
import { generateGeminiAdvisory } from "@/lib/advisory-engine";
import { CityLocation, LifestyleProfile, LiveAirQualityData, LiveWeatherData } from "@/types/aeropulse";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      location,
      weather,
      airQuality,
      profile,
    }: {
      location: CityLocation;
      weather: LiveWeatherData;
      airQuality: LiveAirQualityData;
      profile: LifestyleProfile;
    } = body;

    if (!location || !weather || !airQuality || !profile) {
      return NextResponse.json(
        { error: "Missing required fields: location, weather, airQuality, profile" },
        { status: 400 }
      );
    }

    const advisory = await generateGeminiAdvisory(location, weather, airQuality, profile);

    return NextResponse.json(advisory);
  } catch (error: any) {
    console.error("API /api/advisory error:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to generate advisory" },
      { status: 500 }
    );
  }
}
