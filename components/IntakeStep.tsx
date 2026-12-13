'use client';

import { useState } from 'react';
import {
  ArrowRight, Check, ChevronRight, Pill, Plus, Search, Sparkles, User, X,
} from 'lucide-react';
import { AGE_GROUP_OPTIONS, CLINICAL_PRESETS, CONDITION_OPTIONS, LIKERT_BURDEN_OPTIONS, QUICK_SELECT_MEDICATIONS } from '@/lib/presets';
import { ConditionId, PatientIntake, RiskEvaluation } from '@/lib/types';

interface IntakeStepProps {
  intake: PatientIntake;
  evaluation: RiskEvaluation;
  activePresetId: string | null;
  onUpdateIntake: (next: PatientIntake) => void;
  onApplyPreset: (id: string) => void;
  onContinue: () => void;
}

/* Tiny sparkline SVG */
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

/* Small metric card matching reference left column top two cards */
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
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />{badge}
          </span>
        )}
      </div>
      <div className="my-1">
        <Sparkline color={sparkColor ?? '#5a8f6e'} points={sparkPoints} />
      </div>
      <div className="flex items-baseline gap-1">
        <span className="text-2xl font-bold tracking-tight text-[#1a2318]">{value}</span>
        {unit && <span className="text-xs font-semibold text-[#9aaa9e]">{unit}</span>}
      </div>
    </div>
  );
}

/* Progress-bar card — matches reference "Steps Tracker" card */
function ProgressCard({ label, value, max, current, unit, sublabel }: {
  label: string; value: number; max: number; current: string; unit: string; sublabel: string;
}) {
  const pct = Math.min(100, Math.max(5, (value / max) * 100));
  return (
    <div className="rounded-[18px] bg-white p-4 shadow-[0_2px_8px_-2px_rgba(20,40,25,0.07)]">
      <div className="flex items-start justify-between">
        <span className="text-xs font-semibold text-[#6b7f70]">{label}</span>
        <span className="text-[11px] font-semibold text-[#9aaa9e]">{sublabel}</span>
      </div>
      <div className="mt-3 flex items-baseline gap-1.5">
        <span className="text-3xl font-bold tracking-tight text-[#1a2318]">{current}</span>
        <span className="text-sm font-semibold text-[#9aaa9e]">{unit}</span>
      </div>
      <div className="mt-3 h-3 w-full overflow-hidden rounded-full bg-[#e4ebe6]">
        <div
          className="h-full rounded-full bg-[#3d6b4f] transition-all duration-500"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

export function IntakeStep({ intake, evaluation, activePresetId, onUpdateIntake, onApplyPreset, onContinue }: IntakeStepProps) {
  const [customInput, setCustomInput] = useState('');
  const [catIdx, setCatIdx] = useState(0);

  const toggleCondition = (id: ConditionId) => {
    const has = intake.conditions.includes(id);
    onUpdateIntake({ ...intake, conditions: has ? intake.conditions.filter(c => c !== id) : [...intake.conditions, id] });
  };
  const toggleMed = (med: string) => {
    const has = intake.medications.some(m => m.toLowerCase() === med.toLowerCase());
    onUpdateIntake({ ...intake, medications: has ? intake.medications.filter(m => m.toLowerCase() !== med.toLowerCase()) : [...intake.medications, med] });
  };
  const addCustom = () => {
    const t = customInput.trim();
    if (!t || intake.medications.some(m => m.toLowerCase() === t.toLowerCase())) { setCustomInput(''); return; }
    onUpdateIntake({ ...intake, medications: [...intake.medications, t] });
    setCustomInput('');
  };
  const removeMed = (med: string) => onUpdateIntake({ ...intake, medications: intake.medications.filter(m => m !== med) });

  const riskScore = evaluation.riskScore;
  const alertCount = evaluation.alerts.length;
  const scoreColor = evaluation.riskLevel === 'High' ? '#e11d48' : evaluation.riskLevel === 'Moderate' ? '#d97706' : '#3d6b4f';

  return (
    <div>
      {/* Page heading */}
      <div className="mb-5">
        <h2 className="text-2xl font-bold text-[#1a2318] sm:text-3xl">Medication Safety Intake</h2>
        <p className="mt-0.5 text-sm text-[#6b7f70]">Today&apos;s clinical safety overview</p>
      </div>

      {/* ── 3-COLUMN BENTO GRID ── */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[300px_1fr_280px] xl:grid-cols-[320px_1fr_300px]">

        {/* ═══ LEFT COLUMN ═══ */}
        <div className="flex flex-col gap-4">
          {/* Two top metric cards (matches reference Blood Status cards) */}
          <div className="grid grid-cols-2 gap-3">
            <MetricCard
              label="Risk Score"
              value={riskScore}
              unit="/ 100"
              badge={evaluation.riskLevel}
              badgeColor={evaluation.riskLevel === 'High' ? 'bg-rose-100 text-rose-800' : evaluation.riskLevel === 'Moderate' ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'}
              sparkColor={scoreColor}
              sparkPoints={[20, 35, 28, 45, riskScore * 0.7, riskScore * 0.85, riskScore]}
            />
            <MetricCard
              label="Interactions"
              value={alertCount}
              unit="alerts"
              badge={alertCount === 0 ? 'Clear' : 'Review'}
              badgeColor={alertCount === 0 ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}
              sparkColor={alertCount > 2 ? '#e11d48' : '#5a8f6e'}
              sparkPoints={[5, 8, alertCount * 10, alertCount * 15, alertCount * 12, alertCount * 18, alertCount * 20]}
            />
          </div>

          {/* Patient profile card (matches reference profile card) */}
          <div className="rounded-[18px] bg-white p-4 shadow-[0_2px_8px_-2px_rgba(20,40,25,0.07)]">
            <div className="flex items-center gap-3">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#e4ebe6] text-[#3d6b4f]">
                <User className="h-7 w-7" />
              </div>
              <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
                <div>
                  <p className="text-[10px] font-semibold uppercase text-[#9aaa9e]">Age Group</p>
                  <p className="font-bold text-[#1a2318]">{AGE_GROUP_OPTIONS.find(a => a.value === intake.ageGroup)?.label ?? intake.ageGroup}</p>
                </div>
                <div>
                  <p className="text-[10px] font-semibold uppercase text-[#9aaa9e]">Active Meds</p>
                  <p className="font-bold text-[#1a2318]">{intake.medications.length}</p>
                </div>
                <div>
                  <p className="text-[10px] font-semibold uppercase text-[#9aaa9e]">Conditions</p>
                  <p className="font-bold text-[#1a2318]">{intake.conditions.length === 0 ? 'None' : intake.conditions.length}</p>
                </div>
                <div>
                  <p className="text-[10px] font-semibold uppercase text-[#9aaa9e]">Burden</p>
                  <p className="font-bold text-[#1a2318]">{intake.symptomBurden} / 5</p>
                </div>
              </div>
            </div>

            {/* Age group selection */}
            <div className="mt-4">
              <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[#9aaa9e]">Age Group</p>
              <div className="grid grid-cols-2 gap-1.5">
                {AGE_GROUP_OPTIONS.map(opt => {
                  const sel = intake.ageGroup === opt.value;
                  return (
                    <button key={opt.value} type="button" onClick={() => onUpdateIntake({ ...intake, ageGroup: opt.value })}
                      className={`rounded-xl px-2.5 py-1.5 text-xs font-semibold transition ${sel ? 'bg-[#1f3d2c] text-white' : 'bg-[#f0f4f1] text-[#3a4a3e] hover:bg-[#e4ebe6]'}`}>
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Conditions */}
            <div className="mt-4">
              <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[#9aaa9e]">Conditions</p>
              <div className="space-y-1.5">
                {CONDITION_OPTIONS.map(cond => {
                  const sel = intake.conditions.includes(cond.id);
                  return (
                    <button key={cond.id} type="button" onClick={() => toggleCondition(cond.id)}
                      className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold transition ${sel ? 'bg-[#1f3d2c] text-white' : 'bg-[#f0f4f1] text-[#3a4a3e] hover:bg-[#e4ebe6]'}`}>
                      <span>{cond.label}</span>
                      {sel && <Check className="h-3.5 w-3.5" />}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Safety readiness progress card (matches Steps Tracker) */}
          <ProgressCard
            label="Screening Readiness"
            sublabel={`${intake.medications.length} items`}
            value={intake.medications.length === 0 ? 0 : Math.min(100, 30 + intake.medications.length * 12 + intake.conditions.length * 8)}
            max={100}
            current={intake.medications.length === 0 ? '0' : String(Math.min(100, 30 + intake.medications.length * 12 + intake.conditions.length * 8))}
            unit="% ready"
          />
        </div>

        {/* ═══ CENTER COLUMN ═══ */}
        <div className="flex flex-col gap-4">
          {/* Large focal card — Clinical Presets + Medication input (matches central 3D card) */}
          <div className="relative min-h-[340px] overflow-hidden rounded-[22px] bg-gradient-to-br from-[#2a4a35] via-[#1f3d2c] to-[#163024] p-5 text-white shadow-[0_4px_24px_-6px_rgba(20,40,25,0.25)]">
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#a8d4b4]">Step 1 • Preset Scenarios</p>
                <h3 className="mt-0.5 text-lg font-bold">Start with a Clinical Case</h3>
                <p className="mt-0.5 text-xs text-[#8bbfa0]">Or build your own regimen below</p>
              </div>
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-[#c8e6a8]">
                <Sparkles className="h-4 w-4" />
              </span>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {CLINICAL_PRESETS.map((preset, idx) => {
                const isSelected = activePresetId === preset.id;
                return (
                  <button key={preset.id} type="button" onClick={() => onApplyPreset(preset.id)}
                    className={`group flex items-center gap-3 rounded-[16px] p-3 text-left transition-all ${isSelected ? 'bg-[#c8e6a8]/20 ring-2 ring-[#c8e6a8]/50' : 'bg-white/8 hover:bg-white/12'}`}>
                    <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold ${isSelected ? 'bg-[#c8e6a8] text-[#1f3d2c]' : 'bg-white/15 text-white'}`}>
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold">{preset.title}</p>
                      <p className="mt-0.5 truncate text-[11px] text-[#8bbfa0]">{preset.badge}</p>
                    </div>
                    {isSelected && <Check className="ml-auto h-4 w-4 shrink-0 text-[#c8e6a8]" />}
                  </button>
                );
              })}
            </div>

            {/* Callout dots (like body map callouts in reference) */}
            <div className="absolute right-4 bottom-4 flex flex-col gap-2 opacity-40">
              {['Interaction Risk', 'Duplicate Therapy', 'Timing Alert'].map((label) => (
                <div key={label} className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-[#c8e6a8]" />
                  <span className="text-[10px] font-semibold text-white">{label}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Medication & Supplement Schedule card (matches reference Upcoming Workouts) */}
          <div className="flex-1 rounded-[22px] bg-white p-5 shadow-[0_2px_8px_-2px_rgba(20,40,25,0.07)]">
            <div className="mb-4 flex items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-[#1a2318]">Active Medicines &amp; Supplements</h3>
                <p className="text-xs text-[#6b7f70]">Your Scheduled Regimen Items</p>
              </div>
              <button type="button" className="flex items-center gap-1 text-xs font-semibold text-[#3d6b4f] hover:underline">
                View All <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* Category filter pills */}
            <div className="mb-3 flex flex-wrap gap-1.5">
              {QUICK_SELECT_MEDICATIONS.map((g, i) => (
                <button key={g.category} type="button" onClick={() => setCatIdx(i)}
                  className={`rounded-full px-3 py-1 text-[11px] font-semibold transition ${catIdx === i ? 'bg-[#1f3d2c] text-white' : 'bg-[#f0f4f1] text-[#4a5a4e] hover:bg-[#e4ebe6]'}`}>
                  {g.category}
                </button>
              ))}
            </div>

            {/* Medication list items (matches reference workout rows) */}
            <div className="space-y-2">
              {QUICK_SELECT_MEDICATIONS[catIdx].items.map((med, i) => {
                const isAdded = intake.medications.some(m => m.toLowerCase() === med.toLowerCase());
                return (
                  <button key={med} type="button" onClick={() => toggleMed(med)}
                    className={`flex w-full items-center gap-3 rounded-[14px] p-3 text-left transition-all ${isAdded ? 'bg-[#eef5f1]' : 'hover:bg-[#f7f9f8]'}`}>
                    <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-bold ${isAdded ? 'bg-[#1f3d2c] text-[#c8e6a8]' : 'bg-[#f0f4f1] text-[#3d6b4f]'}`}>
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className="truncate text-sm font-semibold text-[#1a2318]">{med}</p>
                      <p className="text-[11px] text-[#9aaa9e]">{isAdded ? 'In regimen' : 'Tap to add'}</p>
                    </div>
                    <div className="text-right">
                      {isAdded ? (
                        <Check className="h-4 w-4 text-[#3d6b4f]" />
                      ) : (
                        <Plus className="h-4 w-4 text-[#9aaa9e]" />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Custom add bar */}
            <div className="mt-3 flex gap-2">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#9aaa9e]" />
                <input type="text" value={customInput} onChange={e => setCustomInput(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addCustom(); } }}
                  placeholder="Add custom medicine or supplement…"
                  className="w-full rounded-full bg-[#f0f4f1] py-2.5 pr-3 pl-9 text-xs text-[#1a2318] placeholder:text-[#9aaa9e] focus:bg-white focus:ring-2 focus:ring-[#3d6b4f]/20 focus:outline-none" />
              </div>
              <button type="button" onClick={addCustom} disabled={!customInput.trim()}
                className="rounded-full bg-[#1f3d2c] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#2a4a35] disabled:opacity-40">
                Add
              </button>
            </div>

            {/* Selected regimen pills */}
            {intake.medications.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {intake.medications.map(med => (
                  <span key={med} className="inline-flex items-center gap-1 rounded-full bg-[#eef5f1] py-1 pr-1.5 pl-3 text-[11px] font-semibold text-[#1f3d2c] ring-1 ring-[#c8dcc8]/60">
                    {med}
                    <button type="button" onClick={() => removeMed(med)} aria-label={`Remove ${med}`}
                      className="flex h-4 w-4 items-center justify-center rounded-full bg-[#d4e8d4]/80 hover:bg-rose-100 hover:text-rose-700">
                      <X className="h-2.5 w-2.5" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* ═══ RIGHT COLUMN ═══ */}
        <div className="flex flex-col gap-4">
          {/* Focus step selectors (matches reference Date + Weekly pill selectors) */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5 rounded-full bg-white/70 px-3.5 py-2 text-xs font-semibold text-[#1a2318] shadow-2xs">
              <Pill className="h-3.5 w-3.5 text-[#3d6b4f]" />
              <span>Patient Safety Mode</span>
            </div>
            <button type="button"
              className="flex items-center gap-1.5 rounded-full bg-[#1f3d2c] px-3.5 py-2 text-xs font-bold text-white shadow-sm">
              <span>Start Intake</span>
            </button>
          </div>

          {/* Symptom burden — matches reference Today's Activity + day pills */}
          <div className="rounded-[22px] bg-white p-4 shadow-[0_2px_8px_-2px_rgba(20,40,25,0.07)]">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#1a2318]">Symptom Burden</h3>
              <span className="text-xs font-semibold text-[#9aaa9e]">1–5 Scale</span>
            </div>
            {/* Sparkline trend */}
            <Sparkline color="#5a8f6e" points={[1, 2, 2, 3, intake.symptomBurden, intake.symptomBurden, intake.symptomBurden]} />
            {/* Day-pill row (matches S M T W T F S) */}
            <div className="mt-3 grid grid-cols-5 gap-1.5">
              {LIKERT_BURDEN_OPTIONS.map(opt => {
                const sel = intake.symptomBurden === opt.value;
                return (
                  <button key={opt.value} type="button" onClick={() => onUpdateIntake({ ...intake, symptomBurden: opt.value })}
                    className={`flex flex-col items-center rounded-xl py-2 transition ${sel ? 'bg-[#1f3d2c] text-white' : 'bg-[#f0f4f1] text-[#4a5a4e] hover:bg-[#e4ebe6]'}`}>
                    <span className="text-sm font-bold">{opt.value}</span>
                    <span className="text-[9px] font-semibold opacity-80">{opt.label.slice(0, 3)}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Interaction preview card (matches Heart-rate Activity) */}
          <div className="rounded-[22px] bg-white p-4 shadow-[0_2px_8px_-2px_rgba(20,40,25,0.07)]">
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#1a2318]">Safety Preview</h3>
              <span className={`h-3 w-3 rounded-full ${evaluation.riskLevel === 'High' ? 'bg-rose-500' : evaluation.riskLevel === 'Moderate' ? 'bg-amber-400' : 'bg-[#3d6b4f]'}`} />
            </div>
            <p className="text-xs text-[#6b7f70]">Deterministic risk engine result</p>
            <p className="mt-3 text-[11px] text-[#9aaa9e]">Polypharmacy risk score</p>
            <div className="flex items-baseline gap-1">
              <span className="text-4xl font-bold tracking-tight text-[#1a2318]">{evaluation.riskScore}</span>
              <span className="text-sm text-[#9aaa9e]">/ 100</span>
            </div>
          </div>

          {/* Numbered preset quick-access cards (matches reference 01 02 03 supplement cards) */}
          <div className="grid grid-cols-3 gap-2">
            {CLINICAL_PRESETS.slice(0, 3).map((preset, idx) => {
              const isSelected = activePresetId === preset.id;
              return (
                <button key={preset.id} type="button" onClick={() => onApplyPreset(preset.id)}
                  className={`flex flex-col rounded-[18px] p-3 text-left transition-all ${isSelected ? 'bg-[#1f3d2c] text-white' : 'bg-white text-[#1a2318] shadow-[0_2px_8px_-2px_rgba(20,40,25,0.07)] hover:shadow-md'}`}>
                  <span className={`font-mono text-[11px] font-bold ${isSelected ? 'text-[#c8e6a8]' : 'text-[#9aaa9e]'}`}>0{idx + 1}</span>
                  <div className="mt-2 flex h-9 w-full items-center justify-center rounded-xl bg-[#c8e6a8]/20">
                    <Pill className={`h-5 w-5 ${isSelected ? 'text-[#c8e6a8]' : 'text-[#3d6b4f]'}`} />
                  </div>
                  <p className="mt-2 line-clamp-2 text-[11px] font-semibold leading-tight">{preset.badge}</p>
                </button>
              );
            })}
          </div>

          {/* Clinical notes + CTA */}
          <div className="rounded-[22px] bg-white p-4 shadow-[0_2px_8px_-2px_rgba(20,40,25,0.07)]">
            <label htmlFor="notes" className="mb-1.5 block text-xs font-bold text-[#6b7f70]">Clinical Notes (Optional)</label>
            <textarea id="notes" rows={3} value={intake.notes}
              onChange={e => onUpdateIntake({ ...intake, notes: e.target.value })}
              placeholder="Symptoms, timing habits, questions for your doctor…"
              className="w-full resize-none rounded-xl bg-[#f0f4f1] px-3 py-2.5 text-xs text-[#1a2318] placeholder:text-[#9aaa9e] focus:bg-white focus:ring-2 focus:ring-[#3d6b4f]/20 focus:outline-none" />
            <button type="button" disabled={intake.medications.length === 0} onClick={onContinue}
              className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#1f3d2c] px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#2a4a35] disabled:cursor-not-allowed disabled:opacity-40">
              Evaluate Regimen Risk <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
