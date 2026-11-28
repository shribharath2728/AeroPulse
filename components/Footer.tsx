'use client';

import React from 'react';
import { ExternalLink } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="mt-8 sm:mt-12 border-t border-slate-800/80 bg-slate-950/80 backdrop-blur-xl text-slate-400 text-xs py-6 sm:py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
        {/* Left: Brand & Medical Disclaimer */}
        <div className="space-y-1 text-center md:text-left">
          <p className="font-semibold text-slate-300">
            AeroPulse &mdash; Automated Smog & Community Health Advisory Engine
          </p>
          <p className="text-[11px] text-slate-500 max-w-xl">
            <strong>Disclaimer:</strong> This application provides automated environmental exposure guidance and community mitigation projections based on meteorological and air quality models. It is not personal medical advice. Individuals with chronic cardiorespiratory conditions should consult qualified physicians.
          </p>
        </div>

        {/* Right: Data Attributions */}
        <div className="flex flex-wrap items-center justify-center md:justify-end gap-x-4 gap-y-1 text-[11px] text-slate-500">
          <span>
            Data:{' '}
            <a
              href="https://open-meteo.com"
              target="_blank"
              rel="noopener noreferrer"
              className="text-slate-400 hover:text-white underline underline-offset-2 inline-flex items-center gap-0.5"
            >
              Open-Meteo <ExternalLink className="w-2.5 h-2.5" />
            </a>
          </span>
          <span>
            Map Imagery:{' '}
            <a
              href="https://www.esri.com"
              target="_blank"
              rel="noopener noreferrer"
              className="text-slate-400 hover:text-white underline underline-offset-2"
            >
              Esri World Imagery
            </a>
          </span>
          <span>
            Map Data:{' '}
            <a
              href="https://www.openstreetmap.org"
              target="_blank"
              rel="noopener noreferrer"
              className="text-slate-400 hover:text-white underline underline-offset-2"
            >
              OSM &amp; Geoapify
            </a>
          </span>
          <span>
            Reasoning:{' '}
            <a
              href="https://groq.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-slate-400 hover:text-white underline underline-offset-2"
            >
              Groq
            </a>
          </span>
        </div>
      </div>
    </footer>
  );
}
