"use client";

import React, { useState } from "react";
import BodyDashboard3D, { OrganPinId } from "./BodyDashboard3D";
import OrganCardsSection, { EngineAlertItem } from "./OrganCardsSection";

interface ClinicalDashboardViewProps {
  alerts?: EngineAlertItem[];
  onBack?: () => void;
  onStartOver?: () => void;
}

export default function ClinicalDashboardView({
  alerts = [],
  onBack,
  onStartOver,
}: ClinicalDashboardViewProps) {
  const [selectedOrgan, setSelectedOrgan] = useState<OrganPinId | null>(null);

  return (
    <div className="min-h-screen bg-[#07111F] text-white p-4 md:p-6">
      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left / Center: 3D Anatomy Model */}
        <div className="lg:col-span-5 rounded-3xl border border-slate-800 bg-slate-950/70 p-4 backdrop-blur-md">
          <BodyDashboard3D
            modelUrl="/models/body.glb"
            selectedOrgan={selectedOrgan}
            onSelectOrgan={setSelectedOrgan}
          />
        </div>

        {/* Right: Engine Alerts + 2x2 Organ Status Cards */}
        <div className="lg:col-span-7 space-y-5">
          <div className="rounded-3xl border border-slate-800 bg-slate-900/80 p-5 backdrop-blur-md">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold tracking-wider uppercase text-cyan-300">
                Engine Alerts ({alerts.length})
              </h2>
            </div>

            {alerts.length > 0 ? (
              <div className="space-y-3">
                {alerts.map((alert, idx) => (
                  <div
                    key={alert.id ?? idx}
                    className="rounded-2xl border border-amber-400/40 bg-amber-500/10 p-4"
                  >
                    <div className="text-xs font-bold uppercase text-amber-300">
                      {alert.severity || "MODERATE"}
                    </div>
                    <div className="text-lg font-bold text-white mt-1">
                      {alert.title}
                    </div>
                    {alert.medication && (
                      <div className="text-xs text-slate-300 mt-0.5">
                        {alert.medication}
                      </div>
                    )}
                    <p className="text-sm text-slate-200 mt-2">{alert.message}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-400">No active alerts.</p>
            )}

            <div className="mt-4 flex gap-3">
              {onBack && (
                <button
                  type="button"
                  onClick={onBack}
                  className="px-4 py-2 rounded-xl bg-white text-slate-950 text-sm font-semibold cursor-pointer"
                >
                  Back & Zoom
                </button>
              )}
              {onStartOver && (
                <button
                  type="button"
                  onClick={onStartOver}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-white text-sm font-semibold border border-slate-700 cursor-pointer"
                >
                  Start Over
                </button>
              )}
            </div>
          </div>

          <OrganCardsSection
            alerts={alerts}
            selectedOrgan={selectedOrgan}
            onSelectOrgan={setSelectedOrgan}
          />
        </div>
      </div>
    </div>
  );
}