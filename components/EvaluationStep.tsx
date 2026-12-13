'use client';

import {
  AlertOctagon, AlertTriangle, ArrowLeft, ArrowRight, ArrowUpRight, Check,
  CheckCircle2, ChevronRight, CopyCheck, Info, Loader2, ShieldAlert, User,
} from 'lucide-react';
import { AGE_GROUP_OPTIONS, FOCUS_AREA_OPTIONS } from '@/lib/presets';
import { FocusArea, PatientIntake, RiskEvaluation } from '@/lib/types';

interface EvaluationStepProps {
  intake: PatientIntake;
  evaluation: RiskEvaluation;
  focusArea: FocusArea;
  isGenerating: boolean;
  apiError: string | null;
  onSelectFocus: (focus: FocusArea) => void;
  onBack: () => void;
  onGenerateBrief: () => void;
}

function Sparkline({ color = '#5a8f6e', points = [60, 40, 55, 35, 50, 30, 45] }: { color?: string; points?: number[] }) {
  const w = 120, h = 44, min = Math.min(...points), max = Math.max(...points), range = max - min || 1;
  const coords = points.map((v, i) => `${(i / (points.length - 1)) * w},${h - ((v - min) / range) * (h - 8) - 4}`).join(' ');
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="h-10 w-full">
      <polyline points={coords} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={coords.split(' ').at(-1)!.split(',')[0]} cy={coords.split(' ').at(-1)!.split(',')[1]} r="3" fill={color} />
    </svg>
  );
}

function MetricCard({ label, value, unit, badge, badgeColor, sparkPoints, sparkColor }: {
  label: string; value: string | number; unit?: string;
  badge?: string; badgeColor?: string; sparkPoints?: number[]; sparkColor?: string;
}) {
  return (
    <div className="flex flex-col justify-between rounded-[18px] bg-white p-4 shadow-[0_2px_8px_-2px_rgba(20,40,25,0.07)]">
      <div className="flex items-start justify-between gap-2">
        <span className="text-xs font-semibold text-[#6b7f70]">{label}</span>
        {badge && (
          <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${badgeColor ?? 'bg-emerald-100 text-emerald-800'}`}>
            <span className={`h-1.5 w-1.5 rounded-full ${badgeColor?.includes('rose') ? 'bg-rose-500' : badgeColor?.includes('amber') ? 'bg-amber-500' : 'bg-emerald-500'}`} />
            {badge}
          </span>
        )}
      </div>
      <div className="my-1"><Sparkline color={sparkColor ?? '#5a8f6e'} points={sparkPoints} /></div>
      <div className="flex items-baseline gap-1">
        <span className="text-2xl font-bold tracking-tight text-[#1a2318]">{value}</span>
        {unit && <span className="text-xs font-semibold text-[#9aaa9e]">{unit}</span>}
      </div>
    </div>
  );
}

function ProgressCard({ label, value, sublabel }: { label: string; value: number; sublabel: string }) {
  return (
    <div className="rounded-[18px] bg-white p-4 shadow-[0_2px_8px_-2px_rgba(20,40,25,0.07)]">
      <div className="flex items-start justify-between">
        <span className="text-xs font-semibold text-[#6b7f70]">{label}</span>
        <span className="text-[11px] font-semibold text-[#9aaa9e]">{sublabel}</span>
      </div>
      <div className="mt-3 flex items-baseline gap-1.5">
        <span className="text-3xl font-bold tracking-tight text-[#1a2318]">{value}</span>
        <span className="text-sm font-semibold text-[#9aaa9e]">/ 100</span>
      </div>
      <div className="mt-3 h-3 w-full overflow-hidden rounded-full bg-[#e4ebe6]">
        <div className={`h-full rounded-full transition-all duration-500 ${value >= 65 ? 'bg-rose-500' : value >= 35 ? 'bg-amber-400' : 'bg-[#3d6b4f]'}`}
          style={{ width: `${Math.max(5, value)}%` }} />
      </div>
    </div>
  );
}

export function EvaluationStep({ intake, evaluation, focusArea, isGenerating, apiError, onSelectFocus, onBack, onGenerateBrief }: EvaluationStepProps) {
  const ageLabel = AGE_GROUP_OPTIONS.find(a => a.value === intake.ageGroup)?.label ?? intake.ageGroup;
  const scoreColor = evaluation.riskLevel === 'High' ? '#e11d48' : evaluation.riskLevel === 'Moderate' ? '#d97706' : '#3d6b4f';

  /* Body system exposure (drives central SVG callouts) */
  const alertText = evaluation.alerts.map(a => `${a.title} ${a.mechanism}`.toLowerCase()).join(' ');
  const systems = [
    { id: 'kidney', label: 'Kidney', x: 158, y: 220, flagged: alertText.includes('kidney') || alertText.includes('renal') || intake.conditions.includes('kidney_impairment') },
    { id: 'gi', label: 'GI / Stomach', x: 148, y: 258, flagged: alertText.includes('stomach') || alertText.includes('gi ') || intake.conditions.includes('acidity_gastritis') },
    { id: 'bleed', label: 'Bleeding Risk', x: 112, y: 192, flagged: alertText.includes('bleed') || alertText.includes('anticoagulant') },
    { id: 'cv', label: 'Cardiovascular', x: 148, y: 165, flagged: alertText.includes('blood pressure') || intake.conditions.includes('hypertension') },
    { id: 'liver', label: 'Liver / APAP', x: 155, y: 240, flagged: alertText.includes('acetaminophen') || alertText.includes('hepatic') },
    { id: 'glucose', label: 'Glucose / DM', x: 118, y: 265, flagged: intake.conditions.includes('diabetes') || alertText.includes('hypoglycemia') },
  ];
  const flaggedSystems = systems.filter(s => s.flagged);
  const clearSystems = systems.filter(s => !s.flagged);

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-[#1a2318] sm:text-3xl">Risk Evaluation</h2>
          <p className="mt-0.5 text-sm text-[#6b7f70]">{ageLabel} • {evaluation.medicationCount} items • Burden {intake.symptomBurden}/5</p>
        </div>
        <button type="button" onClick={onBack} disabled={isGenerating}
          className="inline-flex items-center gap-2 rounded-full bg-white/80 px-4 py-2 text-xs font-semibold text-[#1a2318] shadow-2xs ring-1 ring-white/80 transition hover:bg-white disabled:opacity-50">
          <ArrowLeft className="h-3.5 w-3.5" /> Edit Regimen
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[300px_1fr_280px] xl:grid-cols-[320px_1fr_300px]">

        {/* ═══ LEFT COLUMN ═══ */}
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-3">
            <MetricCard label="Risk Score" value={evaluation.riskScore} unit="/ 100"
              badge={evaluation.riskLevel}
              badgeColor={evaluation.riskLevel === 'High' ? 'bg-rose-100 text-rose-800' : evaluation.riskLevel === 'Moderate' ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'}
              sparkColor={scoreColor}
              sparkPoints={[10, 25, 20, 40, evaluation.riskScore * 0.6, evaluation.riskScore * 0.8, evaluation.riskScore]} />
            <MetricCard label="Alerts" value={evaluation.alerts.length} unit="flags"
              badge={evaluation.alerts.length === 0 ? 'Clear' : 'Review'}
              badgeColor={evaluation.alerts.length === 0 ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}
              sparkColor={evaluation.alerts.length > 2 ? '#e11d48' : '#5a8f6e'}
              sparkPoints={[0, 1, evaluation.alerts.length * 8, evaluation.alerts.length * 12, evaluation.alerts.length * 10, evaluation.alerts.length * 14, evaluation.alerts.length * 16]} />
          </div>

          {/* Patient profile */}
          <div className="rounded-[18px] bg-white p-4 shadow-[0_2px_8px_-2px_rgba(20,40,25,0.07)]">
            <div className="flex items-center gap-3">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#e4ebe6] text-[#3d6b4f]">
                <User className="h-7 w-7" />
              </div>
              <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
                <div>
                  <p className="text-[10px] font-semibold uppercase text-[#9aaa9e]">Age</p>
                  <p className="font-bold text-[#1a2318]">{ageLabel}</p>
                </div>
                <div>
                  <p className="text-[10px] font-semibold uppercase text-[#9aaa9e]">Meds</p>
                  <p className="font-bold text-[#1a2318]">{evaluation.medicationCount}</p>
                </div>
                <div>
                  <p className="text-[10px] font-semibold uppercase text-[#9aaa9e]">Duplicates</p>
                  <p className="font-bold text-[#1a2318]">{evaluation.duplicates.length}</p>
                </div>
                <div>
                  <p className="text-[10px] font-semibold uppercase text-[#9aaa9e]">Conditions</p>
                  <p className="font-bold text-[#1a2318]">{intake.conditions.length}</p>
                </div>
              </div>
            </div>

            {/* Score breakdown */}
            {evaluation.scoreBreakdown.length > 0 && (
              <div className="mt-4">
                <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[#9aaa9e]">Score Factors</p>
                <div className="space-y-2">
                  {evaluation.scoreBreakdown.map((item, i) => (
                    <div key={item.label} className="flex items-center justify-between gap-2 rounded-xl bg-[#f0f4f1] px-3 py-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-mono text-[10px] font-bold text-[#9aaa9e]">0{i + 1}</span>
                        <span className="truncate text-[11px] font-semibold text-[#1a2318]">{item.label}</span>
                      </div>
                      <span className="shrink-0 rounded-full bg-[#1f3d2c] px-2 py-0.5 text-[10px] font-bold text-white">+{item.points}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Duplicate therapy section */}
            {evaluation.duplicates.length > 0 && (
              <div className="mt-4">
                <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[#9aaa9e]">Duplicate Therapies</p>
                <div className="space-y-2">
                  {evaluation.duplicates.map(dup => (
                    <div key={dup.id} className="rounded-xl border border-rose-200 bg-rose-50/70 p-2.5">
                      <div className="flex items-center gap-1.5">
                        <CopyCheck className="h-3.5 w-3.5 text-rose-600" />
                        <span className="text-[11px] font-bold text-rose-900">{dup.therapeuticClass}</span>
                      </div>
                      <p className="mt-1 text-[10px] leading-relaxed text-rose-700">{dup.explanation}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Risk progress bar */}
          <ProgressCard label="Polypharmacy Risk Score" value={evaluation.riskScore}
            sublabel={`${evaluation.riskLevel} Risk`} />
        </div>

        {/* ═══ CENTER COLUMN ═══ */}
        <div className="flex flex-col gap-4">
          {/* Large focal card — SVG body-system exposure map (matches reference 3D body card) */}
          <div className="relative min-h-[340px] overflow-hidden rounded-[22px] bg-gradient-to-br from-[#2a4a35] via-[#1f3d2c] to-[#163024] text-white shadow-[0_4px_24px_-6px_rgba(20,40,25,0.25)]">
            <div className="absolute top-5 left-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#a8d4b4]">Step 2 • System Exposure Map</p>
              <h3 className="mt-0.5 text-lg font-bold">Drug Interaction Overview</h3>
              <p className="mt-0.5 text-xs text-[#8bbfa0]">Organ systems flagged by your regimen</p>
            </div>

            {/* SVG body outline with callout dots */}
            <svg viewBox="0 0 320 420" className="mx-auto h-[340px] w-auto opacity-90">
              {/* Simple body outline */}
              <ellipse cx="160" cy="62" rx="34" ry="38" fill="none" stroke="#4a7c5f" strokeWidth="2" opacity="0.6" />
              <line x1="160" y1="100" x2="160" y2="230" stroke="#4a7c5f" strokeWidth="2" opacity="0.5" />
              <line x1="160" y1="115" x2="110" y2="195" stroke="#4a7c5f" strokeWidth="2" opacity="0.5" />
              <line x1="160" y1="115" x2="210" y2="195" stroke="#4a7c5f" strokeWidth="2" opacity="0.5" />
              <line x1="160" y1="230" x2="135" y2="340" stroke="#4a7c5f" strokeWidth="2" opacity="0.5" />
              <line x1="160" y1="230" x2="185" y2="340" stroke="#4a7c5f" strokeWidth="2" opacity="0.5" />

              {/* Flagged system callout dots with labels */}
              {flaggedSystems.map(sys => (
                <g key={sys.id}>
                  <circle cx={sys.x} cy={sys.y} r="7" fill="#e11d48" opacity="0.9" />
                  <circle cx={sys.x} cy={sys.y} r="12" fill="#e11d48" opacity="0.2" />
                  <line x1={sys.x + 14} y1={sys.y} x2={sys.x + 36} y2={sys.y} stroke="#e11d48" strokeWidth="1" opacity="0.7" />
                  <rect x={sys.x + 37} y={sys.y - 10} width={sys.label.length * 6.5} height="20" rx="10" fill="rgba(0,0,0,0.5)" />
                  <text x={sys.x + 43} y={sys.y + 4} fontSize="10" fill="white" fontWeight="600">{sys.label}</text>
                </g>
              ))}
              {clearSystems.map(sys => (
                <g key={sys.id}>
                  <circle cx={sys.x} cy={sys.y} r="5" fill="#3d6b4f" opacity="0.6" />
                  <line x1={sys.x + 7} y1={sys.y} x2={sys.x + 28} y2={sys.y} stroke="#4a7c5f" strokeWidth="1" opacity="0.5" />
                  <text x={sys.x + 30} y={sys.y + 4} fontSize="10" fill="#8bbfa0" fontWeight="500">{sys.label}</text>
                </g>
              ))}
            </svg>

            {/* Legend bottom */}
            <div className="absolute right-4 bottom-4 flex flex-col gap-1.5">
              <div className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-rose-500" /><span className="text-[11px] text-white">Flagged System</span></div>
              <div className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-[#3d6b4f]" /><span className="text-[11px] text-[#8bbfa0]">Clear</span></div>
            </div>
          </div>

          {/* Interactions & Alerts list card (matches Upcoming Workouts) */}
          <div className="flex-1 rounded-[22px] bg-white p-5 shadow-[0_2px_8px_-2px_rgba(20,40,25,0.07)]">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-[#1a2318]">Interactions &amp; Contraindications</h3>
                <p className="text-xs text-[#6b7f70]">Deterministic Safety Alerts</p>
              </div>
              <button type="button" className="flex items-center gap-1 text-xs font-semibold text-[#3d6b4f] hover:underline">
                All Alerts <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>

            {evaluation.alerts.length === 0 ? (
              <div className="flex items-center gap-3 rounded-[14px] bg-[#eef5f1] p-4 text-sm text-[#1f3d2c]">
                <CheckCircle2 className="h-5 w-5 shrink-0 text-[#3d6b4f]" />
                <span>No rule-based alerts detected among recognized medications.</span>
              </div>
            ) : (
              <div className="space-y-2">
                {evaluation.alerts.map((alert, i) => {
                  const isHigh = alert.severity === 'high';
                  const isMod = alert.severity === 'moderate';
                  return (
                    <div key={alert.id} className={`flex items-start gap-3 rounded-[14px] p-3 ${isHigh ? 'bg-rose-50' : isMod ? 'bg-amber-50' : 'bg-[#f0f4f1]'}`}>
                      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-bold ${isHigh ? 'bg-rose-100 text-rose-700' : isMod ? 'bg-amber-100 text-amber-700' : 'bg-[#e4ebe6] text-[#3d6b4f]'}`}>
                        {String(i + 1).padStart(2, '0')}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-xs font-bold text-[#1a2318]">{alert.title}</p>
                          <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${isHigh ? 'bg-rose-100 text-rose-800' : isMod ? 'bg-amber-100 text-amber-800' : 'bg-[#e4ebe6] text-[#3d6b4f]'}`}>
                            {alert.severity}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11px] text-[#6b7f70]">{alert.category}</p>
                        <p className="mt-1 text-[11px] leading-relaxed text-[#4a5a4e]">{alert.guidance}</p>
                      </div>
                      <div className="text-right text-[11px] font-semibold text-[#9aaa9e] whitespace-nowrap">
                        {isHigh ? <AlertOctagon className="h-4 w-4 text-rose-500" /> : isMod ? <AlertTriangle className="h-4 w-4 text-amber-500" /> : <Info className="h-4 w-4 text-[#3d6b4f]" />}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {evaluation.unrecognizedMedications.length > 0 && (
              <p className="mt-3 text-[11px] text-[#9aaa9e]">
                Custom items not in local catalog: {evaluation.unrecognizedMedications.join(', ')} — verify with your pharmacist.
              </p>
            )}
          </div>
        </div>

        {/* ═══ RIGHT COLUMN ═══ */}
        <div className="flex flex-col gap-4">
          {/* Focus mode selector pills (like Date + Weekly in reference) */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5 rounded-full bg-white/70 px-3.5 py-2 text-xs font-semibold text-[#1a2318] shadow-2xs">
              <ShieldAlert className="h-3.5 w-3.5 text-[#3d6b4f]" />
              <span>Focus Mode</span>
            </div>
            <button type="button" className="flex items-center gap-1.5 rounded-full bg-[#1f3d2c] px-3.5 py-2 text-xs font-bold text-white shadow-sm">
              Confirm Focus <ArrowUpRight className="h-3 w-3" />
            </button>
          </div>

          {/* Focus area selection (matches Today's Activity + day pills) */}
          <div className="rounded-[22px] bg-white p-4 shadow-[0_2px_8px_-2px_rgba(20,40,25,0.07)]">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#1a2318]">Primary Focus Area</h3>
              <span className="text-xs font-semibold text-[#9aaa9e]">Step 2 Confirm</span>
            </div>
            <div className="space-y-2">
              {FOCUS_AREA_OPTIONS.map((opt, idx) => {
                const sel = focusArea === opt.id;
                return (
                  <button key={opt.id} type="button" onClick={() => onSelectFocus(opt.id)}
                    className={`flex w-full items-center gap-3 rounded-[14px] p-3 text-left transition-all ${sel ? 'bg-[#1f3d2c] text-white' : 'bg-[#f0f4f1] text-[#1a2318] hover:bg-[#e4ebe6]'}`}>
                    <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-mono text-xs font-bold ${sel ? 'bg-[#c8e6a8] text-[#1f3d2c]' : 'bg-white text-[#3d6b4f]'}`}>
                      0{idx + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold">{opt.title}</p>
                      <p className={`mt-0.5 text-[10px] leading-snug ${sel ? 'text-[#a8d4b4]' : 'text-[#9aaa9e]'}`}>{opt.subtitle.slice(0, 60)}…</p>
                    </div>
                    {sel && <Check className="h-4 w-4 shrink-0 text-[#c8e6a8]" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Interaction severity highlight (matches Heart-rate Activity) */}
          <div className="rounded-[22px] bg-white p-4 shadow-[0_2px_8px_-2px_rgba(20,40,25,0.07)]">
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#1a2318]">Risk Severity</h3>
              <span className={`h-3 w-3 rounded-full ${evaluation.riskLevel === 'High' ? 'bg-rose-500' : evaluation.riskLevel === 'Moderate' ? 'bg-amber-400' : 'bg-[#3d6b4f]'}`} />
            </div>
            <p className="text-xs text-[#6b7f70]">Highest severity detected</p>
            <p className="mt-1 text-[11px] text-[#9aaa9e]">Polypharmacy score</p>
            <div className="flex items-baseline gap-1.5">
              <span className={`text-4xl font-bold tracking-tight ${evaluation.riskLevel === 'High' ? 'text-rose-600' : evaluation.riskLevel === 'Moderate' ? 'text-amber-600' : 'text-[#1a2318]'}`}>
                {evaluation.riskScore}
              </span>
              <span className="text-sm text-[#9aaa9e]">pts</span>
            </div>
          </div>

          {/* Numbered alert cards at bottom (matches 01 02 03 supplement cards) */}
          <div className="grid grid-cols-3 gap-2">
            {(['High', 'Moderate', 'Low'] as const).map((sev, idx) => {
              const count = evaluation.alerts.filter(a => a.severity === sev.toLowerCase() as 'high' | 'moderate' | 'low').length;
              return (
                <div key={sev} className="flex flex-col rounded-[18px] bg-white p-3 shadow-[0_2px_8px_-2px_rgba(20,40,25,0.07)]">
                  <span className="font-mono text-[11px] font-bold text-[#9aaa9e]">0{idx + 1}</span>
                  <div className="mt-2 flex h-9 w-full items-center justify-center rounded-xl bg-[#f0f4f1]">
                    {sev === 'High' ? <AlertOctagon className="h-5 w-5 text-rose-500" /> : sev === 'Moderate' ? <AlertTriangle className="h-5 w-5 text-amber-500" /> : <Info className="h-5 w-5 text-[#3d6b4f]" />}
                  </div>
                  <p className="mt-2 text-xs font-bold text-[#1a2318]">{count}</p>
                  <p className="text-[10px] text-[#9aaa9e]">{sev}</p>
                </div>
              );
            })}
          </div>

          {/* Generate Brief CTA */}
          {apiError && <p className="rounded-2xl bg-rose-100 px-3 py-2 text-xs font-medium text-rose-900">{apiError}</p>}
          <button type="button" onClick={onGenerateBrief} disabled={isGenerating}
            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#1f3d2c] px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#2a4a35] disabled:cursor-wait disabled:opacity-80">
            {isGenerating ? (<><Loader2 className="h-4 w-4 animate-spin" />Generating Brief…</>) : (<>Confirm &amp; Generate Brief <ArrowRight className="h-4 w-4" /></>)}
          </button>
        </div>
      </div>
    </div>
  );
}
