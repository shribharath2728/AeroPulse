import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AeroPulse — Automated Winter Smog & Community Advisory",
  description:
    "Zero-prompt automated decision engine synthesizing live Open-Meteo weather and air quality with Gemini GenAI reasoning to deliver actionable winter smog guidance, group visit verdicts, and resident impact metrics.",
  keywords: [
    "AeroPulse",
    "Winter Smog Advisory",
    "Air Quality Index",
    "AQI",
    "PM2.5",
    "Thermal Inversion Trap",
    "Community Advisory",
    "GenAI Decision Engine",
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-[#070b14] text-slate-100 antialiased selection:bg-cyan-500/30 selection:text-cyan-200">
        <div className="fixed inset-0 pointer-events-none -z-10 overflow-hidden">
          {/* Subtle atmospheric ambient glows */}
          <div className="absolute -top-40 -left-40 w-96 h-96 bg-cyan-600/10 rounded-full blur-3xl atmospheric-glow" />
          <div className="absolute top-1/3 -right-40 w-96 h-96 bg-amber-600/10 rounded-full blur-3xl atmospheric-glow" style={{ animationDelay: "3s" }} />
          <div className="absolute -bottom-40 left-1/3 w-[30rem] h-[30rem] bg-indigo-600/10 rounded-full blur-3xl atmospheric-glow" style={{ animationDelay: "5s" }} />
        </div>
        {children}
      </body>
    </html>
  );
}
