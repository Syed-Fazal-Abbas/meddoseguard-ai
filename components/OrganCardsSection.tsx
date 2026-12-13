"use client";

import React from "react";

export type OrganId = "heart" | "stomach" | "liver" | "kidney";

export interface EngineAlertItem {
  id?: string;
  organ?: string;
  title: string;
  medication?: string;
  severity?: "LOW" | "MODERATE" | "HIGH" | string;
  message: string;
}

interface OrganCardsSectionProps {
  alerts?: EngineAlertItem[];
  selectedOrgan?: OrganId | null;
  onSelectOrgan?: (organ: OrganId) => void;
}

const ORGAN_INSIGHTS: Record<
  OrganId,
  {
    riskImpact: string;
    safeFrom: string;
  }
> = {
  heart: {
    riskImpact:
      "Possible body impact & risks: blood pressure fluctuations, palpitations, fluid overload, or cardiovascular strain.",
    safeFrom:
      "Safe from major acute BP/cardiac strain flags right now — clear of flagged heart or blood pressure risks.",
  },
  stomach: {
    riskImpact:
      "Possible body impact & risks: acidity, nausea, gastritis, stomach lining irritation, or GI bleeding risk.",
    safeFrom:
      "Safe from flagged gastric irritation, severe acidity, or GI distress alerts in current inputs.",
  },
  liver: {
    riskImpact:
      "Possible body impact & risks: liver enzyme stress, reduced medication metabolism, or hepatic overload.",
    safeFrom:
      "Safe from flagged liver stress, hepatic overload, or drug-clearance warnings right now.",
  },
  kidney: {
    riskImpact:
      "Possible body impact & risks: reduced filtration (lower eGFR), fluid/electrolyte imbalance, or medication buildup/toxicity.",
    safeFrom:
      "Safe from flagged kidney filtration/renal stress alerts right now — no active renal risk flag detected.",
  },
};

function OrganSvg({ organ }: { organ: OrganId }) {
  switch (organ) {
    case "heart":
      return (
        <svg viewBox="0 0 24 24" className="w-6 h-6 fill-current" aria-hidden="true">
          <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
        </svg>
      );
    case "stomach":
      return (
        <svg viewBox="0 0 24 24" className="w-6 h-6 fill-current" aria-hidden="true">
          <path d="M15.5 4c-1.9 0-3.5 1.3-3.9 3.1-.3 1.4-1.4 2.4-2.8 2.6C6.1 10 4 12.3 4 15.1 4 18.4 6.7 21 10 21h2.5c3.6 0 6.5-2.9 6.5-6.5V9.5C19 6.5 17.5 4 15.5 4zm1.5 10.5c0 2.5-2 4.5-4.5 4.5H10c-2.2 0-4-1.8-4-4 0-1.9 1.4-3.5 3.3-3.8 2.2-.3 4-1.9 4.5-4.1.2-.8.9-1.1 1.7-1.1.8 0 1.5 1.4 1.5 3.5v5z" />
        </svg>
      );
    case "liver":
      return (
        <svg viewBox="0 0 24 24" className="w-6 h-6 fill-current" aria-hidden="true">
          <path d="M3 8.5C3 6.6 4.6 5 6.5 5h9.2c3 0 5.3 2.4 5.3 5.3 0 2.1-1.2 4-3.1 4.8l-7.6 3.3C7.2 19.7 3 17.4 3 14V8.5z" />
        </svg>
      );
    case "kidney":
      return (
        <svg viewBox="0 0 24 24" className="w-6 h-6 fill-current" aria-hidden="true">
          <path d="M8.5 3C5.5 3 3 5.7 3 9c0 2.2 1.1 4.1 2.7 5.2-.9 1.1-1.4 2.5-1.4 4 0 2.1 1.7 3.8 3.8 3.8 1.8 0 3.3-1.2 3.7-2.9.2.1.5.1.7.1s.5 0 .7-.1c.4 1.7 1.9 2.9 3.7 2.9 2.1 0 3.8-1.7 3.8-3.8 0-1.5-.5-2.9-1.4-4C20.9 13.1 22 11.2 22 9c0-3.3-2.5-6-5.5-6-2.3 0-4.2 1.4-5 3.4-.8-2-2.7-3.4-5-3.4z" />
        </svg>
      );
  }
}

export default function OrganCardsSection({
  alerts = [],
  selectedOrgan = null,
  onSelectOrgan,
}: OrganCardsSectionProps) {
  const getOrganAlert = (organ: OrganId) => {
    return alerts.find((a) => {
      const hay = `${a.organ ?? ""} ${a.title ?? ""} ${a.message ?? ""}`.toLowerCase();
      if (organ === "heart") {
        return hay.includes("heart") || hay.includes("bp") || hay.includes("blood pressure");
      }
      if (organ === "stomach") {
        return hay.includes("stomach") || hay.includes("gi") || hay.includes("gastric");
      }
      if (organ === "liver") {
        return hay.includes("liver") || hay.includes("hepatic");
      }
      if (organ === "kidney") {
        return (
          hay.includes("kidney") ||
          hay.includes("renal") ||
          hay.includes("egfr") ||
          hay.includes("metformin")
        );
      }
      return false;
    });
  };

  const baseCards: Array<{
    id: OrganId;
    title: string;
    defaultSubtitle: string;
    defaultPill: string;
  }> = [
    {
      id: "heart",
      title: "Heart / BP",
      defaultSubtitle: "No linked alert",
      defaultPill: "Optimal - No Alerts",
    },
    {
      id: "stomach",
      title: "Stomach",
      defaultSubtitle: "No linked alert",
      defaultPill: "Active Monitoring",
    },
    {
      id: "liver",
      title: "Liver",
      defaultSubtitle: "No linked alert",
      defaultPill: "Healthy function",
    },
    {
      id: "kidney",
      title: "Kidney",
      defaultSubtitle: "No linked alert",
      defaultPill: "Normal eGFR range",
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      {baseCards.map((card) => {
        const matchedAlert = getOrganAlert(card.id);
        const isRedFlag = Boolean(matchedAlert);
        const isSelected = selectedOrgan === card.id;
        const insight = ORGAN_INSIGHTS[card.id];

        const subtitle = isRedFlag
          ? matchedAlert?.severity
            ? `Red Flag • ${matchedAlert.severity.toUpperCase()}`
            : "Red Flag Alert"
          : card.defaultSubtitle;

        const pillLabel = isRedFlag
          ? matchedAlert?.medication
            ? `Red Flag: ${matchedAlert.medication}`
            : matchedAlert?.title || "Risk Flag Detected"
          : card.defaultPill;

        return (
          <button
            key={card.id}
            type="button"
            onClick={() => onSelectOrgan?.(card.id)}
            className={`text-left relative rounded-2xl p-4 border transition-all duration-200 backdrop-blur-md cursor-pointer flex flex-col justify-between ${
              isRedFlag
                ? "bg-gradient-to-br from-rose-600/30 via-red-950/65 to-slate-950/95 border-rose-500/80 shadow-[0_0_24px_rgba(244,63,94,0.22)]"
                : "bg-gradient-to-br from-emerald-500/20 via-teal-950/50 to-slate-900/95 border-emerald-400/45 shadow-[0_0_20px_rgba(16,185,129,0.14)]"
            } ${isSelected ? "ring-2 ring-white/90 scale-[1.01]" : "hover:brightness-105"}`}
          >
            <div>
              <div className="flex items-start justify-between mb-3">
                <div
                  className={`w-12 h-12 rounded-full flex items-center justify-center border ${
                    isRedFlag
                      ? "bg-rose-500/25 border-rose-400/60 text-rose-200"
                      : "bg-emerald-400/20 border-emerald-300/45 text-emerald-200"
                  }`}
                >
                  <OrganSvg organ={card.id} />
                </div>

                {isRedFlag ? (
                  <span
                    className="px-2.5 py-1 rounded-full bg-rose-500 text-white border border-rose-300/70 flex items-center gap-1 text-[11px] font-bold tracking-wide shadow"
                    title="Red Flag"
                  >
                    <span>⚑</span>
                    <span>RED FLAG</span>
                  </span>
                ) : (
                  <span
                    className="w-7 h-7 rounded-full bg-emerald-400 text-slate-950 flex items-center justify-center text-xs font-bold shadow"
                    title="Normal / Safe"
                  >
                    ✓
                  </span>
                )}
              </div>

              <h3 className="text-lg font-bold text-white tracking-tight">
                {card.title}
              </h3>
              <p
                className={`text-xs mt-0.5 mb-2 ${
                  isRedFlag ? "text-rose-200 font-semibold" : "text-emerald-200/90"
                }`}
              >
                {subtitle}
              </p>

              <p
                className={`text-[11px] leading-relaxed mb-3 ${
                  isRedFlag ? "text-rose-100/95" : "text-emerald-100/90"
                }`}
              >
                {isRedFlag ? insight.riskImpact : insight.safeFrom}
              </p>
            </div>

            <div
              className={`w-full py-2 px-3 rounded-xl text-xs font-semibold text-center border truncate ${
                isRedFlag
                  ? "bg-rose-500/25 border-rose-400/60 text-rose-100"
                  : "bg-emerald-500/15 border-emerald-400/35 text-emerald-100"
              }`}
            >
              {isRedFlag ? `⚑ ${pillLabel}` : `✓ ${pillLabel}`}
            </div>
          </button>
        );
      })}
    </div>
  );
}