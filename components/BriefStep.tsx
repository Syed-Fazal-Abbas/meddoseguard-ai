'use client';

import { useState } from 'react';
import {
  AlertOctagon,
  ArrowLeft,
  CheckSquare,
  ChevronRight,
  ClipboardList,
  Cpu,
  Moon,
  Printer,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Square,
  Sun,
  Sunrise,
  User,
} from 'lucide-react';
import { CLINICAL_DISCLAIMER } from '@/lib/clinical-engine';
import { AGE_GROUP_OPTIONS, CONDITION_OPTIONS, FOCUS_AREA_OPTIONS } from '@/lib/presets';
import { ClinicalBrief, FocusArea, PatientIntake, RiskEvaluation, ScheduleSlotItem } from '@/lib/types';

interface BriefStepProps {
  intake: PatientIntake;
  evaluation: RiskEvaluation;
  focusArea: FocusArea;
  brief: ClinicalBrief;
  onBackToEvaluation: () => void;
  onStartNew: () => void;
}

function cleanPrintText(input: string): string {
  return input
    .replace(/\$\(([^)]+)\)\$/g, '($1)')
    .replace(/\$([^$]+)\$/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractPatientNameFromNotes(notes: string): string {
  if (!notes) return 'Patient';
  const match = notes.match(/Patient:\s*([^|]+)/i);
  if (match && match[1]) {
    const val = match[1].trim();
    if (val) return val;
  }
  return 'Patient';
}

function extractAgeFromNotes(notes: string, fallbackAgeLabel: string): string {
  if (!notes) return fallbackAgeLabel;
  const match = notes.match(/Age:\s*([^|]+)/i);
  if (match && match[1] && match[1].trim()) {
    return `${match[1].trim()} (${fallbackAgeLabel})`;
  }
  return fallbackAgeLabel;
}

function Sparkline({ color = '#5a8f6e', points = [60, 40, 55, 35, 50, 30, 45] }: { color?: string; points?: number[] }) {
  const w = 120,
    h = 44,
    min = Math.min(...points),
    max = Math.max(...points),
    range = max - min || 1;
  const coords = points
    .map((v, i) => `${(i / (points.length - 1)) * w},${h - ((v - min) / range) * (h - 8) - 4}`)
    .join(' ');
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="h-10 w-full">
      <polyline points={coords} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={coords.split(' ').at(-1)!.split(',')[0]} cy={coords.split(' ').at(-1)!.split(',')[1]} r="3" fill={color} />
    </svg>
  );
}

function ScheduleRow({ item, idx }: { item: ScheduleSlotItem; idx: number }) {
  return (
    <div className="flex items-center gap-3 rounded-[14px] p-3 hover:bg-[#f7f9f8]">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#e4ebe6] font-mono text-xs font-bold text-[#3d6b4f]">
        {String(idx + 1).padStart(2, '0')}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-[#1a2318]">{item.medication}</p>
        <p className="truncate text-[11px] text-[#9aaa9e]">{item.timingNote}</p>
      </div>
      <span className="shrink-0 rounded-full bg-[#eef5f1] px-2 py-0.5 text-[10px] font-bold text-[#3d6b4f]">
        {item.withFood}
      </span>
    </div>
  );
}

export function BriefStep({ intake, evaluation, focusArea, brief, onBackToEvaluation, onStartNew }: BriefStepProps) {
  const [checked, setChecked] = useState<Record<number, boolean>>({});
  const toggle = (i: number) => setChecked((p) => ({ ...p, [i]: !p[i] }));

  const ageLabel = AGE_GROUP_OPTIONS.find((a) => a.value === intake.ageGroup)?.label ?? intake.ageGroup;
  const condLabels = intake.conditions.map((c) => CONDITION_OPTIONS.find((o) => o.id === c)?.label ?? c);
  const focusTitle = FOCUS_AREA_OPTIONS.find((f) => f.id === focusArea)?.title ?? focusArea;
  const scoreColor = evaluation.riskLevel === 'High' ? '#e11d48' : evaluation.riskLevel === 'Moderate' ? '#d97706' : '#3d6b4f';

  const allScheduleItems: ScheduleSlotItem[] = [
    ...brief.dailySchedule.morning,
    ...brief.dailySchedule.afternoon,
    ...brief.dailySchedule.eveningNight,
  ];

  const clarityScore = Math.max(5, 100 - evaluation.riskScore);
  const highAlertsCount = evaluation.alerts.filter((a) => a.severity === 'high').length;
  const cleanSummary = cleanPrintText(brief.plainLanguageSummary);

  const patientNameDisplay = extractPatientNameFromNotes(intake.notes);
  const patientAgeDisplay = extractAgeFromNotes(intake.notes, ageLabel);
  const safetyStatusLabel =
    evaluation.riskLevel === 'High'
      ? 'HIGH RISK — PROMPT CLINICIAN REVIEW NEEDED'
      : evaluation.riskLevel === 'Moderate'
      ? 'MODERATE CAUTION — MONITOR & REVIEW WITH DOCTOR'
      : 'RELATIVELY SAFE — ROUTINE CLINICIAN CHECK';

  const scheduleGroups = [
    { title: 'MORNING SCHEDULE', items: brief.dailySchedule.morning },
    { title: 'AFTERNOON SCHEDULE', items: brief.dailySchedule.afternoon },
    { title: 'EVENING / NIGHT SCHEDULE', items: brief.dailySchedule.eveningNight },
  ];

  return (
    <div>
      <style jsx global>{`
        .incident-pdf-sheet {
          display: none;
        }

        @media print {
          @page {
            size: A4 portrait;
            margin: 12mm;
          }

          html,
          body {
            background: #ffffff !important;
            color: #141b17 !important;
            margin: 0 !important;
            padding: 0 !important;
            width: 100% !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }

          .screen-brief-ui,
          .no-print {
            display: none !important;
          }

          .incident-pdf-sheet {
            display: block !important;
            width: 100% !important;
            background: #ffffff !important;
            color: #141b17 !important;
            font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
          }

          .incident-pdf-sheet * {
            box-sizing: border-box !important;
            overflow-wrap: anywhere !important;
            word-break: break-word !important;
          }

          .pdf-table {
            width: 100% !important;
            border-collapse: collapse !important;
            table-layout: fixed !important;
          }

          .pdf-block {
            break-inside: avoid !important;
            page-break-inside: avoid !important;
          }

          .pdf-row {
            break-inside: avoid !important;
            page-break-inside: avoid !important;
          }
        }
      `}</style>

      {/* ═══ SCREEN VIEW ═══ */}
      <div className="screen-brief-ui">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-[#1a2318] sm:text-3xl">Actionable Clinical Brief</h2>
            <p className="mt-0.5 text-sm text-[#6b7f70]">
              Focus: {focusTitle} • Generated {new Date(brief.generatedAt).toLocaleTimeString()}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={onBackToEvaluation}
              className="inline-flex items-center gap-1.5 rounded-full bg-white/80 px-3.5 py-2 text-xs font-semibold text-[#1a2318] shadow-2xs ring-1 ring-white/80 transition hover:bg-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Change Focus
            </button>
            <button
              onClick={onStartNew}
              className="inline-flex items-center gap-1.5 rounded-full bg-white/80 px-3.5 py-2 text-xs font-semibold text-[#1a2318] shadow-2xs ring-1 ring-white/80 transition hover:bg-white"
            >
              <RotateCcw className="h-3.5 w-3.5" /> New Assessment
            </button>
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#1f3d2c] px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-[#2a4a35]"
            >
              <Printer className="h-3.5 w-3.5" /> Print / Save PDF
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[300px_1fr_280px] xl:grid-cols-[320px_1fr_300px]">
          {/* LEFT COLUMN */}
          <div className="flex flex-col gap-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col justify-between rounded-[18px] bg-white p-4 shadow-[0_2px_8px_-2px_rgba(20,40,25,0.07)]">
                <div className="flex items-start justify-between gap-1">
                  <span className="text-xs font-semibold text-[#6b7f70]">Risk Score</span>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      evaluation.riskLevel === 'High'
                        ? 'bg-rose-100 text-rose-800'
                        : evaluation.riskLevel === 'Moderate'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-emerald-100 text-emerald-800'
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        evaluation.riskLevel === 'High'
                          ? 'bg-rose-500'
                          : evaluation.riskLevel === 'Moderate'
                          ? 'bg-amber-500'
                          : 'bg-emerald-500'
                      }`}
                    />
                    {evaluation.riskLevel}
                  </span>
                </div>
                <Sparkline
                  color={scoreColor}
                  points={[20, 35, 28, 45, evaluation.riskScore * 0.7, evaluation.riskScore * 0.85, evaluation.riskScore]}
                />
                <div className="flex items-baseline gap-1">
                  <span className="text-2xl font-bold tracking-tight text-[#1a2318]">{evaluation.riskScore}</span>
                  <span className="text-xs font-semibold text-[#9aaa9e]">/ 100</span>
                </div>
              </div>
              <div className="flex flex-col justify-between rounded-[18px] bg-white p-4 shadow-[0_2px_8px_-2px_rgba(20,40,25,0.07)]">
                <div className="flex items-start justify-between gap-1">
                  <span className="text-xs font-semibold text-[#6b7f70]">Points Found</span>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      brief.generatedBy === 'openrouter-ai'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-[#e4ebe6] text-[#3d6b4f]'
                    }`}
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    {brief.generatedBy === 'openrouter-ai' ? 'AI' : 'Rule'}
                  </span>
                </div>
                <Sparkline
                  color="#5a8f6e"
                  points={[
                    1,
                    2,
                    3,
                    brief.focusedGuidancePoints.length * 2,
                    brief.focusedGuidancePoints.length * 3,
                    brief.clinicianQuestions.length * 2,
                    brief.clinicianQuestions.length * 3,
                  ]}
                />
                <div className="flex items-baseline gap-1">
                  <span className="text-2xl font-bold tracking-tight text-[#1a2318]">
                    {brief.focusedGuidancePoints.length + brief.clinicianQuestions.length}
                  </span>
                  <span className="text-xs font-semibold text-[#9aaa9e]">actions</span>
                </div>
              </div>
            </div>

            <div className="rounded-[18px] bg-white p-4 shadow-[0_2px_8px_-2px_rgba(20,40,25,0.07)]">
              <div className="flex items-center gap-3">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#e4ebe6] text-[#3d6b4f]">
                  <User className="h-7 w-7" />
                </div>
                <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
                  <div>
                    <p className="text-[10px] font-semibold uppercase text-[#9aaa9e]">Age Group</p>
                    <p className="font-bold text-[#1a2318]">{ageLabel}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-semibold uppercase text-[#9aaa9e]">Focus</p>
                    <p className="truncate font-bold text-[#1a2318]">{focusTitle.split(' ')[0]}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-semibold uppercase text-[#9aaa9e]">Conditions</p>
                    <p className="font-bold text-[#1a2318]">
                      {condLabels.length === 0 ? 'None' : condLabels.join(', ').slice(0, 20)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] font-semibold uppercase text-[#9aaa9e]">Meds</p>
                    <p className="font-bold text-[#1a2318]">{evaluation.medicationCount}</p>
                  </div>
                </div>
              </div>

              <div className="mt-4 flex items-center gap-2 rounded-xl bg-[#f0f4f1] px-3 py-2.5">
                {brief.generatedBy === 'openrouter-ai' ? (
                  <Sparkles className="h-4 w-4 text-[#3d6b4f]" />
                ) : (
                  <Cpu className="h-4 w-4 text-[#9aaa9e]" />
                )}
                <div className="min-w-0">
                  <p className="text-[11px] font-bold text-[#1a2318]">
                    {brief.generatedBy === 'openrouter-ai' ? 'AI-Synthesized Brief' : 'Rule-Based Fallback'}
                  </p>
                  {brief.modelUsed && <p className="truncate text-[10px] text-[#9aaa9e]">{brief.modelUsed}</p>}
                </div>
              </div>
            </div>

            <div className="rounded-[18px] bg-white p-4 shadow-[0_2px_8px_-2px_rgba(20,40,25,0.07)]">
              <div className="flex items-start justify-between">
                <span className="text-xs font-semibold text-[#6b7f70]">Safety Clarity Score</span>
                <span className="text-[11px] font-semibold text-[#9aaa9e]">{evaluation.riskLevel} Risk</span>
              </div>
              <div className="mt-3 flex items-baseline gap-1.5">
                <span className="text-3xl font-bold tracking-tight text-[#1a2318]">{100 - evaluation.riskScore}</span>
                <span className="text-sm font-semibold text-[#9aaa9e]">/ 100 clarity</span>
              </div>
              <div className="mt-3 h-3 w-full overflow-hidden rounded-full bg-[#e4ebe6]">
                <div
                  className="h-full rounded-full bg-[#3d6b4f] transition-all duration-500"
                  style={{ width: `${clarityScore}%` }}
                />
              </div>
            </div>
          </div>

          {/* CENTER COLUMN */}
          <div className="flex flex-col gap-4">
            <div className="relative min-h-[280px] overflow-hidden rounded-[22px] bg-gradient-to-br from-[#2a4a35] via-[#1f3d2c] to-[#163024] p-6 text-white shadow-[0_4px_24px_-6px_rgba(20,40,25,0.25)]">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#a8d4b4]">
                Step 3 • Clinical Brief Summary
              </p>
              <h3 className="mt-1 text-xl font-bold">Medication Safety Plan</h3>
              <p className="mt-1 text-xs text-[#8bbfa0]">Focus: {focusTitle}</p>

              <p className="mt-5 text-sm leading-relaxed text-[#d4edd8]">{brief.plainLanguageSummary}</p>

              <div className="absolute right-5 bottom-5 flex flex-col gap-2 opacity-60">
                {brief.redFlagWarnings.slice(0, 3).map((_, i) => (
                  <div key={i} className="flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-rose-400" />
                    <span className="text-[10px] font-semibold">Red Flag {i + 1}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex-1 rounded-[22px] bg-white p-5 shadow-[0_2px_8px_-2px_rgba(20,40,25,0.07)]">
              <div className="mb-4 flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold text-[#1a2318]">Daily Medication Schedule</h3>
                  <p className="text-xs text-[#6b7f70]">Morning · Afternoon · Evening Routine</p>
                </div>
                <div className="flex items-center gap-1.5">
                  <Sunrise className="h-4 w-4 text-amber-500" />
                  <Sun className="h-4 w-4 text-sky-500" />
                  <Moon className="h-4 w-4 text-indigo-500" />
                </div>
              </div>

              {brief.dailySchedule.morning.length > 0 && (
                <div className="mb-3">
                  <p className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#9aaa9e]">
                    <Sunrise className="h-3.5 w-3.5 text-amber-500" /> Morning
                  </p>
                  {brief.dailySchedule.morning.map((item, i) => (
                    <ScheduleRow key={item.medication + i} item={item} idx={i} />
                  ))}
                </div>
              )}
              {brief.dailySchedule.afternoon.length > 0 && (
                <div className="mb-3">
                  <p className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#9aaa9e]">
                    <Sun className="h-3.5 w-3.5 text-sky-500" /> Afternoon
                  </p>
                  {brief.dailySchedule.afternoon.map((item, i) => (
                    <ScheduleRow key={item.medication + i} item={item} idx={i} />
                  ))}
                </div>
              )}
              {brief.dailySchedule.eveningNight.length > 0 && (
                <div>
                  <p className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#9aaa9e]">
                    <Moon className="h-3.5 w-3.5 text-indigo-500" /> Evening / Night
                  </p>
                  {brief.dailySchedule.eveningNight.map((item, i) => (
                    <ScheduleRow key={item.medication + i} item={item} idx={i} />
                  ))}
                </div>
              )}
              {allScheduleItems.length === 0 && (
                <p className="py-6 text-center text-sm text-[#9aaa9e]">No medications scheduled across the day.</p>
              )}
            </div>
          </div>

          {/* RIGHT COLUMN */}
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1.5 rounded-full bg-white/70 px-3.5 py-2 text-xs font-semibold text-[#1a2318] shadow-2xs">
                <ShieldAlert className="h-3.5 w-3.5 text-[#3d6b4f]" /> Brief Ready
              </div>
              <button
                onClick={() => window.print()}
                className="flex items-center gap-1.5 rounded-full bg-[#1f3d2c] px-3.5 py-2 text-xs font-bold text-white shadow-sm"
              >
                <Printer className="h-3 w-3" /> Print
              </button>
            </div>

            <div className="rounded-[22px] bg-white p-4 shadow-[0_2px_8px_-2px_rgba(20,40,25,0.07)]">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-sm font-bold text-[#1a2318]">Focused Guidance</h3>
                <span className="flex cursor-pointer items-center gap-1 text-xs font-semibold text-[#3d6b4f] hover:underline">
                  All <ChevronRight className="h-3.5 w-3.5" />
                </span>
              </div>
              <div className="space-y-2.5">
                {brief.focusedGuidancePoints.slice(0, 4).map((point, i) => (
                  <div
                    key={i}
                    className={`rounded-[14px] p-3 ${
                      point.priority === 'High'
                        ? 'bg-rose-50'
                        : point.priority === 'Moderate'
                        ? 'bg-amber-50'
                        : 'bg-[#f0f4f1]'
                    }`}
                  >
                    <div className="mb-1 flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-[#1a2318]">{point.heading}</span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          point.priority === 'High'
                            ? 'bg-rose-100 text-rose-800'
                            : point.priority === 'Moderate'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-white text-[#3d6b4f] ring-1 ring-[#c8dcc8]'
                        }`}
                      >
                        {point.priority}
                      </span>
                    </div>
                    <p className="text-[11px] leading-relaxed text-[#6b7f70]">
                      {point.detail.slice(0, 90)}
                      {point.detail.length > 90 ? '…' : ''}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-[22px] bg-white p-4 shadow-[0_2px_8px_-2px_rgba(20,40,25,0.07)]">
              <div className="mb-2 flex items-center justify-between">
                <h3 className="text-sm font-bold text-[#1a2318]">Red-Flag Warnings</h3>
                <span className="h-3 w-3 rounded-full bg-rose-500" />
              </div>
              <p className="text-xs text-[#6b7f70]">Seek prompt medical care if you notice:</p>
              <div className="mt-3 space-y-1.5">
                {brief.redFlagWarnings.slice(0, 3).map((w, i) => (
                  <div key={i} className="flex items-start gap-2 text-[11px] text-[#1a2318]">
                    <AlertOctagon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-500" />
                    <span className="leading-snug">{w}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-[22px] bg-white p-4 shadow-[0_2px_8px_-2px_rgba(20,40,25,0.07)]">
              <div className="mb-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ClipboardList className="h-4 w-4 text-[#3d6b4f]" />
                  <h3 className="text-sm font-bold text-[#1a2318]">Ask Your Doctor</h3>
                </div>
                <span className="text-[11px] text-[#9aaa9e]">Tap to check off</span>
              </div>
              <div className="space-y-2">
                {brief.clinicianQuestions.map((q, i) => {
                  const isChecked = Boolean(checked[i]);
                  return (
                    <button
                      key={i}
                      type="button"
                      onClick={() => toggle(i)}
                      className={`flex w-full items-start gap-2.5 rounded-[14px] p-3 text-left text-xs transition ${
                        isChecked
                          ? 'bg-[#eef5f1] text-[#9aaa9e] line-through'
                          : 'bg-[#f0f4f1] text-[#1a2318] hover:bg-[#e4ebe6]'
                      }`}
                    >
                      {isChecked ? (
                        <CheckSquare className="mt-0.5 h-4 w-4 shrink-0 text-[#3d6b4f]" />
                      ) : (
                        <Square className="mt-0.5 h-4 w-4 shrink-0 text-[#9aaa9e]" />
                      )}
                      <span className="leading-relaxed">{q}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {[
                {
                  num: '01',
                  label: `${highAlertsCount} High`,
                  color: 'bg-rose-50 text-rose-800',
                  icon: '⚠',
                },
                {
                  num: '02',
                  label: `${evaluation.duplicates.length} Dupes`,
                  color: 'bg-amber-50 text-amber-800',
                  icon: '⊕',
                },
                {
                  num: '03',
                  label: `${allScheduleItems.length} Doses`,
                  color: 'bg-[#eef5f1] text-[#3d6b4f]',
                  icon: '◷',
                },
              ].map((card) => (
                <div key={card.num} className={`flex flex-col rounded-[18px] p-3 ${card.color}`}>
                  <span className="font-mono text-[10px] font-bold opacity-60">{card.num}</span>
                  <div className="mt-2 flex h-9 w-full items-center justify-center rounded-xl bg-white/50 text-lg">
                    {card.icon}
                  </div>
                  <p className="mt-2 text-[11px] font-bold leading-tight">{card.label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* ═══ CLEAN FORMAL MEDICAL SAFETY REPORT PRINT SHEET ═══ */}
      <div className="incident-pdf-sheet">
        {/* Top Banner */}
        <div className="pdf-block" style={{ borderBottom: '2px solid #8c2d3b', paddingBottom: '8px' }}>
          <div style={{ fontSize: '9px', fontWeight: 700, letterSpacing: '0.16em', color: '#8c2d3b' }}>
            CONFIDENTIAL • PATIENT MEDICATION SAFETY REVIEW
          </div>
          <h1 style={{ fontSize: '21px', fontWeight: 800, color: '#141b17', margin: '3px 0 2px 0' }}>
            Medical Medication Safety Report
          </h1>
          <p style={{ fontSize: '10.5px', fontStyle: 'italic', color: '#56655c', margin: 0 }}>
            Structured medication safety, risk clarity, schedule, and consultation checklist
          </p>
        </div>

        {/* Report Metadata Row */}
        <table
          className="pdf-table pdf-block"
          style={{
            marginTop: '8px',
            borderTop: '1px solid #d6dfd9',
            borderBottom: '1px solid #d6dfd9',
            background: '#f8faf9',
          }}
        >
          <tbody>
            <tr>
              <td style={{ width: '34%', padding: '7px 8px', verticalAlign: 'top' }}>
                <div style={{ fontSize: '8.5px', fontWeight: 700, color: '#68776e', textTransform: 'uppercase' }}>
                  REPORT DATE &amp; TIME
                </div>
                <div style={{ fontSize: '11px', fontWeight: 700, color: '#141b17', marginTop: '2px' }}>
                  {new Date(brief.generatedAt).toLocaleString()}
                </div>
              </td>
              <td style={{ width: '33%', padding: '7px 8px', verticalAlign: 'top' }}>
                <div style={{ fontSize: '8.5px', fontWeight: 700, color: '#68776e', textTransform: 'uppercase' }}>
                  ASSESSMENT FOCUS
                </div>
                <div style={{ fontSize: '11px', fontWeight: 700, color: '#141b17', marginTop: '2px' }}>
                  {focusTitle}
                </div>
              </td>
              <td style={{ width: '33%', padding: '7px 8px', verticalAlign: 'top' }}>
                <div style={{ fontSize: '8.5px', fontWeight: 700, color: '#68776e', textTransform: 'uppercase' }}>
                  GENERATION MODE
                </div>
                <div style={{ fontSize: '11px', fontWeight: 700, color: '#141b17', marginTop: '2px' }}>
                  {brief.generatedBy === 'openrouter-ai' ? 'AI-Synthesized Brief' : 'Rule-Based Engine'}
                </div>
              </td>
            </tr>
          </tbody>
        </table>

        {/* Patient & Regimen Details */}
        <div className="pdf-block" style={{ marginTop: '10px', borderBottom: '1px solid #dde4df', paddingBottom: '8px' }}>
          <div
            style={{
              fontSize: '10px',
              fontWeight: 800,
              letterSpacing: '0.12em',
              color: '#1f3d2c',
              textTransform: 'uppercase',
              marginBottom: '6px',
            }}
          >
            PATIENT &amp; REGIMEN DETAILS
          </div>
          <table className="pdf-table">
            <tbody>
              <tr>
                <td style={{ width: '25%', padding: '3px 8px 3px 0', verticalAlign: 'top' }}>
                  <div style={{ fontSize: '8.5px', fontWeight: 700, color: '#68776e' }}>PATIENT NAME</div>
                  <div style={{ fontSize: '11px', fontWeight: 700, color: '#141b17' }}>{patientNameDisplay}</div>
                </td>
                <td style={{ width: '25%', padding: '3px 8px', verticalAlign: 'top' }}>
                  <div style={{ fontSize: '8.5px', fontWeight: 700, color: '#68776e' }}>AGE / GROUP</div>
                  <div style={{ fontSize: '11px', fontWeight: 700, color: '#141b17' }}>{patientAgeDisplay}</div>
                </td>
                <td style={{ width: '25%', padding: '3px 8px', verticalAlign: 'top' }}>
                  <div style={{ fontSize: '8.5px', fontWeight: 700, color: '#68776e' }}>ACTIVE MEDICINES</div>
                  <div style={{ fontSize: '11px', fontWeight: 700, color: '#141b17' }}>
                    {evaluation.medicationCount} Products
                  </div>
                </td>
                <td style={{ width: '25%', padding: '3px 0 3px 8px', verticalAlign: 'top' }}>
                  <div style={{ fontSize: '8.5px', fontWeight: 700, color: '#68776e' }}>SYMPTOM BURDEN</div>
                  <div style={{ fontSize: '11px', fontWeight: 700, color: '#141b17' }}>{intake.symptomBurden} / 5</div>
                </td>
              </tr>
              <tr>
                <td colSpan={4} style={{ padding: '6px 0 2px 0', verticalAlign: 'top' }}>
                  <div style={{ fontSize: '8.5px', fontWeight: 700, color: '#68776e' }}>REPORTED CONDITIONS / DISEASES</div>
                  <div style={{ fontSize: '11px', fontWeight: 600, color: '#141b17', marginTop: '1px' }}>
                    {condLabels.length === 0 ? 'None reported' : condLabels.join(', ')}
                  </div>
                </td>
              </tr>
              <tr>
                <td colSpan={4} style={{ padding: '5px 0 0 0', verticalAlign: 'top' }}>
                  <div style={{ fontSize: '8.5px', fontWeight: 700, color: '#68776e' }}>MEDICATIONS LIST</div>
                  <div style={{ fontSize: '10.5px', color: '#212b25', marginTop: '1px' }}>
                    {intake.medications.length > 0 ? intake.medications.join(', ') : 'None listed'}
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Patient Safety vs Risk Status */}
        <div className="pdf-block" style={{ marginTop: '10px', borderBottom: '1px solid #dde4df', paddingBottom: '8px' }}>
          <div
            style={{
              fontSize: '10px',
              fontWeight: 800,
              letterSpacing: '0.12em',
              color: '#1f3d2c',
              textTransform: 'uppercase',
              marginBottom: '6px',
            }}
          >
            PATIENT SAFETY VS. RISK STATUS
          </div>
          <div
            style={{
              padding: '7px 10px',
              borderRadius: '6px',
              border: '1px solid #cfd9d2',
              background: '#f5f9f6',
              fontSize: '11px',
              fontWeight: 800,
              color: '#141b17',
            }}
          >
            {safetyStatusLabel}
          </div>
          <table className="pdf-table" style={{ marginTop: '7px' }}>
            <tbody>
              <tr>
                <td style={{ width: '34%', paddingRight: '8px', verticalAlign: 'top' }}>
                  <div style={{ fontSize: '8.5px', fontWeight: 700, color: '#5c6b62' }}>SAFETY CLARITY SCORE</div>
                  <div style={{ fontSize: '13px', fontWeight: 800, color: '#286442', marginTop: '1px' }}>
                    {clarityScore}% Safe / Clear
                  </div>
                </td>
                <td style={{ width: '33%', padding: '0 6px', verticalAlign: 'top' }}>
                  <div style={{ fontSize: '8.5px', fontWeight: 700, color: '#5c6b62' }}>POLYPHARMACY RISK SCORE</div>
                  <div style={{ fontSize: '13px', fontWeight: 800, color: '#8c2d3b', marginTop: '1px' }}>
                    {evaluation.riskScore} / 100 ({evaluation.riskLevel})
                  </div>
                </td>
                <td style={{ width: '33%', paddingLeft: '8px', verticalAlign: 'top' }}>
                  <div style={{ fontSize: '8.5px', fontWeight: 700, color: '#5c6b62' }}>ALERTS &amp; DUPLICATES</div>
                  <div style={{ fontSize: '11.5px', fontWeight: 700, color: '#141b17', marginTop: '2px' }}>
                    {highAlertsCount} High Alert • {evaluation.duplicates.length} Duplicates
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Type of Review & Clinical Checks */}
        <div className="pdf-block" style={{ marginTop: '10px', borderBottom: '1px solid #dde4df', paddingBottom: '8px' }}>
          <div
            style={{
              fontSize: '10px',
              fontWeight: 800,
              letterSpacing: '0.12em',
              color: '#1f3d2c',
              textTransform: 'uppercase',
              marginBottom: '6px',
            }}
          >
            TYPE OF REVIEW &amp; CLINICAL CHECKS
          </div>
          <table className="pdf-table">
            <tbody>
              <tr>
                <td style={{ width: '34%', fontSize: '10.5px', paddingRight: '6px' }}>
                  <strong>{focusArea === 'interaction_risks' ? '☑' : '☐'}</strong> Drug Interaction &amp; Duplication Check
                </td>
                <td style={{ width: '33%', fontSize: '10.5px', padding: '0 6px' }}>
                  <strong>{focusArea === 'timing_food_rules' ? '☑' : '☐'}</strong> Daily Timing &amp; Food Spacing Rules
                </td>
                <td style={{ width: '33%', fontSize: '10.5px', paddingLeft: '6px' }}>
                  <strong>{focusArea === 'side_effect_monitoring' ? '☑' : '☐'}</strong> Side-Effect &amp; Organ Monitoring
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Clinical Safety Summary */}
        <div className="pdf-block" style={{ marginTop: '10px', borderBottom: '1px solid #dde4df', paddingBottom: '8px' }}>
          <div
            style={{
              fontSize: '10px',
              fontWeight: 800,
              letterSpacing: '0.12em',
              color: '#1f3d2c',
              textTransform: 'uppercase',
              marginBottom: '4px',
            }}
          >
            DESCRIPTION &amp; CLINICAL SAFETY SUMMARY
          </div>
          <p style={{ fontSize: '11px', lineHeight: 1.45, color: '#1c2620', margin: 0 }}>{cleanSummary}</p>
        </div>

        {/* Daily Medication Schedule (Full-width clean rows so medicines read easily) */}
        <div className="pdf-block" style={{ marginTop: '10px', borderBottom: '1px solid #dde4df', paddingBottom: '8px' }}>
          <div
            style={{
              fontSize: '10px',
              fontWeight: 800,
              letterSpacing: '0.12em',
              color: '#1f3d2c',
              textTransform: 'uppercase',
              marginBottom: '6px',
            }}
          >
            DAILY MEDICATION SCHEDULE
          </div>

          {scheduleGroups.map((group) => (
            <div key={group.title} style={{ marginBottom: '7px' }}>
              <div
                style={{
                  fontSize: '9.5px',
                  fontWeight: 800,
                  color: '#1f3d2c',
                  background: '#f2f6f4',
                  padding: '4px 8px',
                  borderRadius: '4px',
                  marginBottom: '4px',
                }}
              >
                {group.title} ({group.items.length})
              </div>
              {group.items.length === 0 ? (
                <div style={{ fontSize: '10px', color: '#78877e', paddingLeft: '8px' }}>None scheduled</div>
              ) : (
                group.items.map((m, idx) => (
                  <div
                    key={idx}
                    className="pdf-row"
                    style={{
                      border: '1px solid #e4ebe6',
                      borderRadius: '5px',
                      padding: '5px 8px',
                      marginBottom: '4px',
                      background: '#ffffff',
                    }}
                  >
                    <div style={{ fontSize: '10.5px', fontWeight: 700, color: '#141b17' }}>
                      {cleanPrintText(m.medication)}{' '}
                      <span style={{ fontSize: '9.5px', fontWeight: 700, color: '#2b6343' }}>
                        — {cleanPrintText(m.withFood)}
                      </span>
                    </div>
                    <div style={{ fontSize: '10px', lineHeight: 1.35, color: '#47564d', marginTop: '1px' }}>
                      {cleanPrintText(m.timingNote)}
                    </div>
                  </div>
                ))
              )}
            </div>
          ))}
        </div>

        {/* Focused Guidance & Findings */}
        <div className="pdf-block" style={{ marginTop: '10px', borderBottom: '1px solid #dde4df', paddingBottom: '8px' }}>
          <div
            style={{
              fontSize: '10px',
              fontWeight: 800,
              letterSpacing: '0.12em',
              color: '#1f3d2c',
              textTransform: 'uppercase',
              marginBottom: '6px',
            }}
          >
            FOCUSED GUIDANCE &amp; FINDINGS
          </div>
          {brief.focusedGuidancePoints.map((pt, idx) => (
            <div
              key={idx}
              className="pdf-row"
              style={{
                border: '1px solid #dfe7e1',
                borderRadius: '6px',
                padding: '6px 8px',
                marginBottom: '5px',
                background: '#fcfdfd',
              }}
            >
              <div style={{ fontSize: '10.5px', fontWeight: 700, color: '#141b17' }}>
                {cleanPrintText(pt.heading)}{' '}
                <span style={{ fontSize: '9px', fontWeight: 700, color: '#2b6343' }}>[{pt.priority}]</span>
              </div>
              <div style={{ fontSize: '10px', lineHeight: 1.35, color: '#39473f', marginTop: '2px' }}>
                {cleanPrintText(pt.detail)}
              </div>
            </div>
          ))}
        </div>

        {/* Red-Flag Warnings */}
        <div className="pdf-block" style={{ marginTop: '10px', borderBottom: '1px solid #dde4df', paddingBottom: '8px' }}>
          <div
            style={{
              fontSize: '10px',
              fontWeight: 800,
              letterSpacing: '0.12em',
              color: '#8c2d3b',
              textTransform: 'uppercase',
              marginBottom: '5px',
            }}
          >
            RED-FLAG WARNINGS
          </div>
          <div style={{ border: '1px solid #eccfd5', borderRadius: '6px', padding: '7px 9px', background: '#fffafa' }}>
            <div style={{ fontSize: '10px', fontWeight: 700, color: '#7d2432', marginBottom: '4px' }}>
              Seek prompt medical care if you notice any of the following:
            </div>
            {brief.redFlagWarnings.map((w, idx) => (
              <div key={idx} className="pdf-row" style={{ fontSize: '10px', lineHeight: 1.35, color: '#27171b', marginBottom: '3px' }}>
                <strong>•</strong> {cleanPrintText(w)}
              </div>
            ))}
          </div>
        </div>

        {/* Questions for Physician / Pharmacist */}
        <div className="pdf-block" style={{ marginTop: '10px' }}>
          <div
            style={{
              fontSize: '10px',
              fontWeight: 800,
              letterSpacing: '0.12em',
              color: '#1f3d2c',
              textTransform: 'uppercase',
              marginBottom: '5px',
            }}
          >
            QUESTIONS FOR PHYSICIAN / PHARMACIST
          </div>
          {brief.clinicianQuestions.map((q, idx) => (
            <div
              key={idx}
              className="pdf-row"
              style={{
                border: '1px solid #dfe7e1',
                borderRadius: '5px',
                padding: '5px 8px',
                marginBottom: '4px',
                background: '#fafcfb',
                fontSize: '10px',
                lineHeight: 1.35,
                color: '#18211b',
              }}
            >
              <strong>☐</strong> {cleanPrintText(q)}
            </div>
          ))}
        </div>

        {/* Full Clinical Disclaimer */}
        <div
          className="pdf-block"
          style={{
            marginTop: '10px',
            borderTop: '1px solid #d6dfd9',
            paddingTop: '6px',
            fontSize: '9px',
            lineHeight: 1.35,
            color: '#55645b',
          }}
        >
          {cleanPrintText(CLINICAL_DISCLAIMER)}
        </div>
      </div>
    </div>
  );
}