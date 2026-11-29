import React, { useState } from 'react';
import { Users, Home, Bike, Check, ChevronDown } from 'lucide-react';

const HOUSEHOLD_OPTIONS = [
  { id: 'kids_elderly', label: 'Elderly & Children' },
  { id: 'asthma_sensitive', label: 'Asthma Sensitive' },
  { id: 'general_adult', label: 'General Adult' },
];

const HOME_OPTIONS = [
  { id: 'budget_no_purifier', label: 'No Air Purifier' },
  { id: 'apartment_ac_hepa', label: 'AC + HEPA Filter' },
  { id: 'drafty_older_home', label: 'Drafty / Older Home' },
];

const COMMUTE_OPTIONS = [
  { id: 'two_wheeler_walk', label: 'Walk / Two-Wheeler' },
  { id: 'car', label: 'Car (Recirculation)' },
  { id: 'transit_metro', label: 'Metro / Bus' },
  { id: 'work_from_home', label: 'Stay Indoors / WFH' },
];

export default function PersonalizeCard({ profile, onChangeProfile }) {
  const isComplete = Boolean(profile.household && profile.homeSetup && (profile.commute || []).length > 0);
  const [expanded, setExpanded] = useState(!isComplete);

  const activeHousehold = HOUSEHOLD_OPTIONS.find((o) => o.id === profile.household)?.label;
  const activeHome = HOME_OPTIONS.find((o) => o.id === profile.homeSetup)?.label;
  const activeCommute = COMMUTE_OPTIONS.find((o) => o.id === (profile.commute || [])[0])?.label;

  const summaryParts = [activeHousehold, activeHome, activeCommute].filter(Boolean);

  return (
    <section aria-label="Personalize Your Protection" className="card-surface rounded-3xl p-4 sm:p-5 space-y-3 animate-smooth-in">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-sm sm:text-base text-slate-800">
          <span className="font-bold text-orange-600">Your Profile: </span>
          {summaryParts.length > 0 ? (
            <span className="font-semibold">{summaryParts.join(' · ')}</span>
          ) : (
            <span className="text-slate-500">Not set yet — choose your household, home &amp; travel mode</span>
          )}
        </div>
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          aria-expanded={expanded}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-orange-50 hover:bg-orange-100 border border-orange-200 text-orange-700 text-sm font-bold transition cursor-pointer"
        >
          <span>{expanded ? 'Hide Options' : 'Personalize'}</span>
          <ChevronDown className={`w-4 h-4 transition-transform ${expanded ? 'rotate-180' : ''}`} />
        </button>
      </div>

      {expanded && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-orange-100">
          <div className="space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-600">
              <Users className="w-4 h-4 text-orange-500" aria-hidden="true" />
              <span>Household</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {HOUSEHOLD_OPTIONS.map((opt) => {
                const active = profile.household === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onChangeProfile({ ...profile, household: opt.id })}
                    className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-sm font-semibold border transition cursor-pointer ${
                      active
                        ? 'bg-orange-500 text-white border-orange-500 font-bold shadow-sm'
                        : 'bg-white text-slate-700 border-orange-200 hover:bg-orange-50'
                    }`}
                  >
                    {active && <Check className="w-3.5 h-3.5 shrink-0" />}
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-600">
              <Home className="w-4 h-4 text-amber-500" aria-hidden="true" />
              <span>Home Setup</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {HOME_OPTIONS.map((opt) => {
                const active = profile.homeSetup === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onChangeProfile({ ...profile, homeSetup: opt.id })}
                    className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-sm font-semibold border transition cursor-pointer ${
                      active
                        ? 'bg-orange-500 text-white border-orange-500 font-bold shadow-sm'
                        : 'bg-white text-slate-700 border-orange-200 hover:bg-orange-50'
                    }`}
                  >
                    {active && <Check className="w-3.5 h-3.5 shrink-0" />}
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-600">
              <Bike className="w-4 h-4 text-orange-600" aria-hidden="true" />
              <span>Travel Mode</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {COMMUTE_OPTIONS.map((opt) => {
                const active = (profile.commute || [])[0] === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onChangeProfile({ ...profile, commute: [opt.id] })}
                    className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-sm font-semibold border transition cursor-pointer ${
                      active
                        ? 'bg-orange-500 text-white border-orange-500 font-bold shadow-sm'
                        : 'bg-white text-slate-700 border-orange-200 hover:bg-orange-50'
                    }`}
                  >
                    {active && <Check className="w-3.5 h-3.5 shrink-0" />}
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
