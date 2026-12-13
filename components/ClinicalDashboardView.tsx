"use client";

import React, { useMemo, useState } from "react";
import BodyDashboard3D, { OrganPinId } from "./BodyDashboard3D";
import OrganCardsSection, { EngineAlertItem } from "./OrganCardsSection";

interface ClinicalDashboardViewProps {
  alerts?: EngineAlertItem[];
  onBack?: () => void;
  onStartOver?: () => void;
}

function getAlertBodyImpact(alert: EngineAlertItem): string {
  const hay = `${alert.organ ?? ""} ${alert.title ?? ""} ${alert.message ?? ""}`.toLowerCase();
  if (hay.includes("kidney") || hay.includes("renal") || hay.includes("egfr") || hay.includes("metformin")) {
    return "Body impact & risks: kidney strain, reduced eGFR filtration, fluid/electrolyte shifts, or medication buildup.";
  }
  if (hay.includes("heart") || hay.includes("bp") || hay.includes("blood pressure")) {
    return "Body impact & risks: blood pressure changes, heart strain, palpitations, or circulation issues.";
  }
  if (hay.includes("stomach") || hay.includes("gi") || hay.includes("gastric")) {
    return "Body impact & risks: stomach lining irritation, acidity/reflux, nausea, or GI bleeding risk.";
  }
  if (hay.includes("liver") || hay.includes("hepatic")) {
    return "Body impact & risks: liver enzyme elevation, reduced drug breakdown, or hepatic stress.";
  }
  return "Body impact & risks: potential side effects or organ stress if dose/interactions are not reviewed by a doctor.";
}

export default function ClinicalDashboardView({
  alerts = [],
  onBack,
  onStartOver,
}: ClinicalDashboardViewProps) {
  const [selectedOrgan, setSelectedOrgan] = useState<OrganPinId | null>(null);
  const [is3DFocusMode, setIs3DFocusMode] = useState<boolean>(false);

  const primaryRiskOrgan = useMemo<OrganPinId | null>(() => {
    for (const a of alerts) {
      const hay = `${a.organ ?? ""} ${a.title ?? ""} ${a.message ?? ""}`.toLowerCase();
      if (hay.includes("heart") || hay.includes("bp") || hay.includes("blood pressure")) {
        return "heart";
      }
      if (hay.includes("stomach") || hay.includes("gi") || hay.includes("gastric")) {
        return "stomach";
      }
      if (hay.includes("liver") || hay.includes("hepatic")) {
        return "liver";
      }
      if (
        hay.includes("kidney") ||
        hay.includes("renal") ||
        hay.includes("egfr") ||
        hay.includes("metformin")
      ) {
        return "kidney";
      }
    }
    return null;
  }, [alerts]);

  const handleRiskAndFocusView = () => {
    setIs3DFocusMode(true);
    if (primaryRiskOrgan) {
      setSelectedOrgan(primaryRiskOrgan);
    }
  };

  return (
    <div className="w-full rounded-3xl bg-[#07111F] text-white p-4 md:p-6 space-y-5">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: 3D Anatomy Model */}
        <div
          className={`${
            is3DFocusMode ? "lg:col-span-7 ring-2 ring-rose-500/50" : "lg:col-span-5"
          } rounded-3xl border border-slate-800 bg-slate-950/80 p-4 transition-all duration-200`}
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-cyan-300">
              {is3DFocusMode ? "Risk & Focus View Active" : "Interactive 3D View"}
            </span>
            {is3DFocusMode && (
              <button
                type="button"
                onClick={() => setIs3DFocusMode(false)}
                className="px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white border border-slate-700 cursor-pointer"
              >
                Exit Focus
              </button>
            )}
          </div>

          <BodyDashboard3D
            modelUrl="/models/body.glb"
            selectedOrgan={selectedOrgan}
            onSelectOrgan={setSelectedOrgan}
          />
        </div>

        {/* Right: Engine Red Flags + 2x2 Organ Status Cards */}
        <div
          className={`${
            is3DFocusMode ? "lg:col-span-5" : "lg:col-span-7"
          } space-y-5 transition-all duration-200`}
        >
          <div className="rounded-3xl border border-slate-800 bg-slate-900/90 p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold tracking-wider uppercase text-rose-300">
                Engine Red Flags ({alerts.length})
              </h2>
            </div>

            {alerts.length > 0 ? (
              <div className="space-y-3">
                {alerts.map((alert, idx) => (
                  <div
                    key={alert.id ?? idx}
                    className="rounded-2xl border border-rose-500/60 bg-rose-500/15 p-4"
                  >
                    <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase text-rose-200 bg-rose-500/30 border border-rose-400/50 px-2.5 py-0.5 rounded-full">
                      <span>⚑ RED FLAG</span>
                      <span>• {alert.severity || "HIGH"}</span>
                    </div>
                    <div className="text-lg font-bold text-white mt-2">
                      {alert.title}
                    </div>
                    {alert.medication && (
                      <div className="text-xs text-rose-200 mt-0.5">
                        {alert.medication}
                      </div>
                    )}
                    <p className="text-sm text-slate-200 mt-2">{alert.message}</p>
                    <p className="text-xs text-rose-100 bg-rose-950/60 border border-rose-500/30 rounded-xl p-2.5 mt-2.5">
                      {getAlertBodyImpact(alert)}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-2xl border border-emerald-400/40 bg-emerald-500/15 p-4 text-sm text-emerald-100 space-y-1">
                <p className="font-semibold">
                  ✓ No red flags detected. Heart/BP, Stomach, Liver, and Kidney are green.
                </p>
                <p className="text-xs text-emerald-200/90">
                  Safe from flagged acute organ risks in current inputs — still confirm with a licensed doctor or pharmacist.
                </p>
              </div>
            )}

            {onBack && (
              <div className="mt-4 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={onBack}
                  className="px-4 py-2 rounded-xl bg-white text-slate-950 text-sm font-semibold cursor-pointer"
                >
                  Back & Zoom
                </button>
              </div>
            )}
          </div>

          <OrganCardsSection
            alerts={alerts}
            selectedOrgan={selectedOrgan}
            onSelectOrgan={setSelectedOrgan}
          />
        </div>
      </div>

      {/* Bottom Bar: Risk and Focus View + Start Over */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-900/90 px-4 py-3">
        <button
          type="button"
          onClick={handleRiskAndFocusView}
          className="px-4 py-2.5 rounded-xl bg-rose-500 hover:bg-rose-400 text-white text-sm font-semibold shadow cursor-pointer"
        >
          Risk and Focus View
        </button>

        {onStartOver && (
          <button
            type="button"
            onClick={onStartOver}
            className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-sm font-semibold border border-slate-700 cursor-pointer"
          >
            Start Over
          </button>
        )}
      </div>
    </div>
  );
}