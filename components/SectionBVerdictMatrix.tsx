"use client";

import React from "react";
import {
  Users,
  Baby,
  Compass,
  Activity,
  Clock,
  ShieldCheck,
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  Stethoscope,
} from "lucide-react";
import { VisitAdvisoryItem } from "@/types/aeropulse";

interface SectionBVerdictMatrixProps {
  verdicts: VisitAdvisoryItem[];
  cityName: string;
}

const GROUP_ICONS: Record<string, React.ElementType> = {
  general: Users,
  children_seniors: Baby,
  tourists: Compass,
  outdoor_workers: Activity,
};

export const SectionBVerdictMatrix: React.FC<SectionBVerdictMatrixProps> = ({
  verdicts,
  cityName,
}) => {
  const getVerdictStyle = (verdict: VisitAdvisoryItem["verdict"]) => {
    switch (verdict) {
      case "Advisable":
        return {
          badgeClass: "bg-emerald-500/20 text-emerald-300 border-emerald-500/40",
          borderClass: "border-emerald-500/30 hover:border-emerald-500/50",
          iconBg: "bg-emerald-500/20 text-emerald-400",
          StatusIcon: CheckCircle2,
        };
      case "Caution":
        return {
          badgeClass: "bg-amber-500/20 text-amber-300 border-amber-500/40",
          borderClass: "border-amber-500/30 hover:border-amber-500/50",
          iconBg: "bg-amber-500/20 text-amber-400",
          StatusIcon: AlertTriangle,
        };
      case "Not Advisable":
        return {
          badgeClass: "bg-rose-500/20 text-rose-300 border-rose-500/40",
          borderClass: "border-rose-500/30 hover:border-rose-500/50",
          iconBg: "bg-rose-500/20 text-rose-400",
          StatusIcon: AlertTriangle,
        };
      case "Strictly Avoid":
      default:
        return {
          badgeClass: "bg-purple-900/40 text-purple-200 border-purple-500/50",
          borderClass: "border-purple-500/40 hover:border-purple-500/60",
          iconBg: "bg-purple-500/20 text-purple-300",
          StatusIcon: AlertOctagon,
        };
    }
  };

  return (
    <section className="w-full space-y-4">
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800/80 pb-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-cyan-400 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4" /> Section B
            </span>
            <span className="text-slate-500">|</span>
            <h2 className="text-lg sm:text-xl font-bold text-white">
              &quot;Is It Advisable to Visit?&quot; Group Verdict Matrix
            </h2>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Real-time automated epidemiological travel & activity assessments for {cityName}
          </p>
        </div>
        <div className="text-[11px] text-slate-400 flex items-center gap-2">
          <span className="inline-block w-2 h-2 rounded-full bg-cyan-400" />
          <span>4 Population Cohorts Synthesized</span>
        </div>
      </div>

      {/* 4-Card Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {verdicts.map((item) => {
          const Icon = GROUP_ICONS[item.id] || Users;
          const styles = getVerdictStyle(item.verdict);
          const StatusIcon = styles.StatusIcon;

          return (
            <div
              key={item.id}
              className={`rounded-2xl p-5 glass-panel border transition-all duration-300 flex flex-col justify-between shadow-lg hover:shadow-cyan-950/20 ${styles.borderClass}`}
            >
              <div className="space-y-3.5">
                {/* Card Top: Icon & Verdict Badge */}
                <div className="flex items-start justify-between gap-2">
                  <div className={`p-2.5 rounded-xl ${styles.iconBg}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <div
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold border flex items-center gap-1.5 shrink-0 ${styles.badgeClass}`}
                  >
                    <StatusIcon className="w-3.5 h-3.5" />
                    <span>{item.verdict}</span>
                  </div>
                </div>

                {/* Cohort Name & Sub-badge */}
                <div>
                  <h3 className="text-sm font-bold text-white leading-snug">
                    {item.groupName}
                  </h3>
                  <div className="text-xs font-medium text-cyan-300 mt-1">
                    {item.verdictBadge}
                  </div>
                </div>

                {/* Summary */}
                <p className="text-xs text-slate-300 leading-relaxed border-t border-slate-800/80 pt-2.5">
                  {item.summary}
                </p>

                {/* Clinical / Medical Rationale */}
                <div className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800/90 space-y-1">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                    <Stethoscope className="w-3 h-3 text-rose-400" />
                    <span>Medical Rationale</span>
                  </div>
                  <p className="text-[11px] text-slate-300 leading-relaxed">
                    {item.medicalRationale}
                  </p>
                </div>
              </div>

              {/* Bottom: Safe Timing Window & Key Action */}
              <div className="mt-4 pt-3 border-t border-slate-800/90 space-y-2">
                <div className="flex items-center gap-1.5 text-xs text-slate-400">
                  <Clock className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                  <span className="font-semibold text-slate-300">Safe Window:</span>
                  <span className="text-slate-200 truncate">{item.safeWindow}</span>
                </div>

                <div className="text-[11px] text-cyan-300/90 font-medium bg-cyan-950/30 border border-cyan-900/50 p-2 rounded-lg">
                  👉 {item.keyAction}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
