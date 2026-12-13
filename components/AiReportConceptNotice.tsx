"use client";

import React from "react";

interface AiReportConceptNoticeProps {
  reportNotes: string;
  onReportNotesChange: (value: string) => void;
  selectedTests?: string[];
  onBack?: () => void;
  onNext: () => void;
}

export default function AiReportConceptNotice({
  reportNotes,
  onReportNotesChange,
  selectedTests = [],
  onBack,
  onNext,
}: AiReportConceptNoticeProps) {
  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-amber-300/80 bg-amber-50/80 p-4 text-sm text-slate-800 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-semibold text-slate-900">
            AI Report Image Analysis — Core Idea &amp; Model Status
          </h3>
          <span className="rounded-full bg-amber-200/90 px-2.5 py-0.5 text-xs font-medium text-amber-950">
            Paid Credits Required for Vision Model
          </span>
        </div>

        <p className="mt-2 leading-relaxed text-slate-700">
          Our core idea for MedDoseGuard is for AI to analyze uploaded clinical
          reports and charts, extract key metrics, and highlight potential risk
          flags before medication review. Free vision endpoints are unavailable,
          while the active provider model requires paid account credits—so we are
          continuing smoothly via manual{" "}
          <span className="font-semibold text-slate-900">Report notes</span>{" "}
          and <span className="font-semibold text-slate-900">Next</span>.
        </p>

        {selectedTests.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-medium text-slate-600">
              Selected focus:
            </span>
            {selectedTests.map((test) => (
              <span
                key={test}
                className="rounded-md bg-white/90 px-2 py-0.5 text-xs font-medium text-slate-700 ring-1 ring-amber-300/70"
              >
                {test}
              </span>
            ))}
          </div>
        )}
      </div>

      <div>
        <label
          htmlFor="report-notes-input"
          className="mb-1.5 block text-sm font-medium text-slate-700"
        >
          Report notes (e.g., eGFR 52, HbA1c 7.4%, BP 145/90)...
        </label>
        <textarea
          id="report-notes-input"
          rows={4}
          value={reportNotes}
          onChange={(e) => onReportNotesChange(e.target.value)}
          placeholder="Report notes (e.g., eGFR 52, HbA1c 7.4%, BP 145/90)..."
          className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none"
        />
      </div>

      <div className="flex items-center justify-between pt-2">
        {onBack ? (
          <button
            type="button"
            onClick={onBack}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
          >
            &larr; Back
          </button>
        ) : (
          <div />
        )}

        <button
          type="button"
          onClick={onNext}
          className="rounded-lg bg-teal-700 px-5 py-2 text-sm font-medium text-white transition hover:bg-teal-800"
        >
          Next &rarr;
        </button>
      </div>
    </div>
  );
}