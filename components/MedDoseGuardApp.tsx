'use client';

import { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Bell,
  FileText,
  LayoutDashboard,
  RotateCcw,
  Search,
  ShieldCheck,
  ShieldPlus,
  UserCheck,
  X,
} from 'lucide-react';
import { BriefStep } from '@/components/BriefStep';
import { EvaluationStep } from '@/components/EvaluationStep';
import GuidedPatientFlow, { GuidedIntakePayload } from '@/components/GuidedPatientFlow';
import { CLINICAL_DISCLAIMER, evaluatePolypharmacyRisk } from '@/lib/clinical-engine';
import { CLINICAL_PRESETS } from '@/lib/presets';
import { ClinicalBrief, ConditionId, FocusArea, PatientIntake } from '@/lib/types';

const INITIAL_INTAKE: PatientIntake = {
  ageGroup: '45-64',
  conditions: [],
  medications: [],
  symptomBurden: 2,
  notes: '',
};

const VALID_CONDITIONS: ConditionId[] = [
  'hypertension',
  'diabetes',
  'kidney_impairment',
  'acidity_gastritis',
];

function toValidConditionIds(rawConditions: string[]): ConditionId[] {
  const mapped: ConditionId[] = [];
  for (const item of rawConditions) {
    const normalized = item.toLowerCase().trim();
    let matched: ConditionId | undefined;

    if (VALID_CONDITIONS.includes(normalized as ConditionId)) {
      matched = normalized as ConditionId;
    } else if (normalized.includes('hypertension') || normalized.includes('bp')) {
      matched = 'hypertension';
    } else if (normalized.includes('diabet')) {
      matched = 'diabetes';
    } else if (normalized.includes('kidney') || normalized.includes('renal')) {
      matched = 'kidney_impairment';
    } else if (normalized.includes('acidity') || normalized.includes('gastritis')) {
      matched = 'acidity_gastritis';
    }

    if (matched && !mapped.includes(matched)) {
      mapped.push(matched);
    }
  }
  return mapped;
}

function mapAgeToAgeGroup(age: number | ''): PatientIntake['ageGroup'] {
  if (age === '' || Number.isNaN(Number(age))) return '45-64';
  const numericAge = Number(age);
  if (numericAge < 18) return '18-44';
  if (numericAge <= 44) return '18-44';
  if (numericAge <= 64) return '45-64';
  return '65+';
}

function mapGuidedPayloadToIntake(
  payload: GuidedIntakePayload & { gender?: string },
  currentIntake: PatientIntake
): PatientIntake {
  const parts: string[] = [];
  if (payload.patientName) parts.push(`Patient: ${payload.patientName}`);
  if (payload.age !== '') parts.push(`Age: ${payload.age}`);
  if (payload.gender) parts.push(`Gender: ${payload.gender}`);
  if (payload.diseases.length > 0) {
    parts.push(`Conditions/Notes: ${payload.diseases.join(', ')}`);
  }
  if (payload.reportsAndTests.hasReports) {
    if (payload.reportsAndTests.selectedTests.length > 0) {
      parts.push(`Tests: ${payload.reportsAndTests.selectedTests.join(', ')}`);
    }
    if (payload.reportsAndTests.reportNotes) {
      parts.push(`Notes: ${payload.reportsAndTests.reportNotes}`);
    }
    if (payload.reportsAndTests.reportFileName) {
      parts.push(`File: ${payload.reportsAndTests.reportFileName}`);
    }
  } else {
    parts.push('Reports: None');
  }

  return {
    ...currentIntake,
    ageGroup: mapAgeToAgeGroup(payload.age),
    conditions: toValidConditionIds(payload.diseases),
    medications: payload.medicines,
    notes: parts.join(' | '),
  };
}

function mapPriority(severity?: string): 'High' | 'Moderate' | 'Low' {
  if (severity === 'high') return 'High';
  if (severity === 'moderate') return 'Moderate';
  return 'Low';
}

function buildFallbackBrief(
  patientName: string,
  intake: PatientIntake,
  focusArea: FocusArea,
  evaluation: ReturnType<typeof evaluatePolypharmacyRisk>,
  generatedAt: string = '2026-01-01T00:00:00.000Z'
): ClinicalBrief {
  const meds =
    intake.medications.length > 0
      ? intake.medications
      : ['Current prescribed regimen'];

  const morningItems = meds
    .filter((_, idx) => idx % 3 === 0)
    .map((m) => ({
      medication: m,
      timingNote: 'Confirm morning dose and spacing with clinician',
      withFood: 'Check meal rule',
    }));

  const afternoonItems = meds
    .filter((_, idx) => idx % 3 === 1)
    .map((m) => ({
      medication: m,
      timingNote: 'Verify midday dose and monitor tolerance',
      withFood: 'With or after food',
    }));

  const eveningNightItems = meds
    .filter((_, idx) => idx % 3 === 2)
    .map((m) => ({
      medication: m,
      timingNote: 'Confirm evening/bedtime dose with clinician',
      withFood: 'As advised',
    }));

  const focusedGuidancePoints =
    evaluation.alerts.length > 0
      ? evaluation.alerts.map((a) => ({
          heading: a.title,
          detail: a.guidance,
          priority: mapPriority(a.severity),
        }))
      : [
          {
            heading: 'Regimen & Focus Review',
            detail: `Review ${meds.join(', ')} for ${focusArea.replace('_', ' ')} and timing consistency with a clinician or pharmacist.`,
            priority: 'Low' as const,
          },
          {
            heading: 'Lab & Symptom Check',
            detail: `Confirm recent test/report context and current symptom burden (${intake.symptomBurden}/5) during consultation.`,
            priority: 'Low' as const,
          },
        ];

  const redFlagWarnings =
    evaluation.alerts.length > 0
      ? evaluation.alerts.map((a) => `${a.title}: ${a.guidance}`)
      : [
          'Seek prompt medical evaluation if unexpected dizziness, severe weakness, unusual bleeding, or worsening symptoms occur.',
        ];

  return {
    generatedAt,
    generatedBy: 'rule-engine',
    plainLanguageSummary: `Summary for ${patientName} (${intake.ageGroup}) reviewing ${intake.medications.length} medication(s) under ${focusArea.replace('_', ' ')}. ${
      evaluation.alerts.length > 0
        ? `${evaluation.alerts.length} rule alert(s) were flagged for discussion with your doctor or pharmacist.`
        : 'No high-severity rule alerts were triggered; confirm exact doses, timing, and lab context with your doctor or pharmacist.'
    }`,
    dailySchedule: {
      morning: morningItems,
      afternoon: afternoonItems,
      eveningNight: eveningNightItems,
    },
    focusedGuidancePoints,
    redFlagWarnings,
    clinicianQuestions: [
      'Are all current medications and doses still needed together?',
      'Should any medication timing, food rule, or lab check be adjusted?',
      'Which symptoms should prompt an earlier follow-up?',
    ],
  } as unknown as ClinicalBrief;
}

export function MedDoseGuardApp() {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [intake, setIntake] = useState<PatientIntake>(INITIAL_INTAKE);
  const [patientName, setPatientName] = useState<string>('Patient');
  const [patientGender, setPatientGender] = useState<string>('');
  const [activePresetId, setActivePresetId] = useState<string | null>(null);
  const [focusArea, setFocusArea] = useState<FocusArea>('interaction_risks');
  const [brief, setBrief] = useState<ClinicalBrief | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [showNotifications, setShowNotifications] = useState<boolean>(false);

  const evaluation = useMemo(() => evaluatePolypharmacyRisk(intake), [intake]);

  const handleApplyPreset = (presetId: string) => {
    const preset = CLINICAL_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setIntake({
      ...preset.intake,
      conditions: toValidConditionIds(preset.intake.conditions),
      medications: [...preset.intake.medications],
    });
    setActivePresetId(preset.id);
    setBrief(null);
    setApiError(null);
    setShowNotifications(false);
  };

  const handleReset = () => {
    setIntake(INITIAL_INTAKE);
    setPatientName('Patient');
    setPatientGender('');
    setActivePresetId(null);
    setFocusArea('interaction_risks');
    setBrief(null);
    setApiError(null);
    setShowNotifications(false);
    setStep(1);
  };

  const handleGuidedComplete = (payload: GuidedIntakePayload & { gender?: string }) => {
    if (payload.patientName) setPatientName(payload.patientName);
    if (payload.gender) setPatientGender(payload.gender);
    const mapped = mapGuidedPayloadToIntake(payload, intake);
    setIntake(mapped);
    setActivePresetId(null);
    setBrief(null);
    setApiError(null);
  };

  const handleGuidedProceedToRisk = (payload: GuidedIntakePayload & { gender?: string }) => {
    if (payload.patientName) setPatientName(payload.patientName);
    if (payload.gender) setPatientGender(payload.gender);
    const mapped = mapGuidedPayloadToIntake(payload, intake);
    setIntake(mapped);
    setActivePresetId(null);
    setBrief(null);
    setApiError(null);
    setShowNotifications(false);
    if (mapped.medications.length > 0) {
      setStep(2);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleGenerateBrief = async () => {
    setIsGenerating(true);
    setApiError(null);
    setShowNotifications(false);
    const nowIso = new Date().toISOString();
    try {
      const response = await fetch('/api/clinical-brief', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ intake, focusArea }),
      });
      const data = (await response.json()) as { brief?: ClinicalBrief; error?: string };
      if (!response.ok || !data.brief) {
        setBrief(buildFallbackBrief(patientName, intake, focusArea, evaluation, nowIso));
        setStep(3);
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      setBrief(data.brief);
      setStep(3);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch {
      setBrief(buildFallbackBrief(patientName, intake, focusArea, evaluation, nowIso));
      setStep(3);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setIsGenerating(false);
    }
  };

  const goToStep = (s: 1 | 2 | 3) => {
    setShowNotifications(false);
    if (s === 3 && !brief) {
      setBrief(buildFallbackBrief(patientName, intake, focusArea, evaluation, new Date().toISOString()));
    }
    setStep(s);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const activeBrief =
    brief ?? buildFallbackBrief(patientName, intake, focusArea, evaluation);

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-hidden bg-[#cdd6cf] p-2 sm:p-4 lg:p-6 text-[#1a2318]">
      <style jsx global>{`
        .custom-h-scroll::-webkit-scrollbar {
          height: 10px;
        }
        .custom-h-scroll::-webkit-scrollbar-track {
          background: #dfe7e1;
          border-radius: 9999px;
        }
        .custom-h-scroll::-webkit-scrollbar-thumb {
          background: #2f543e;
          border-radius: 9999px;
          border: 2px solid #dfe7e1;
        }
        .custom-h-scroll::-webkit-scrollbar-thumb:hover {
          background: #1f3d2c;
        }
      `}</style>

      <div className="mx-auto w-full max-w-[1440px] overflow-x-clip rounded-2xl sm:rounded-[28px] border border-white/80 bg-[#d6ddd8] shadow-[0_24px_60px_-20px_rgba(20,40,25,0.22)]">
        <div className="flex w-full max-w-full flex-col lg:flex-row">
          {/* DESKTOP LEFT MEDICAL DASHBOARD SIDEBAR */}
          <aside className="no-print hidden w-64 shrink-0 flex-col justify-between border-r border-[#c3cfc6] bg-[#edf2ee] p-5 lg:flex">
            <div className="space-y-6">
              <div className="flex items-center gap-2.5 px-1">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#1f3d2c] text-[#c8e6a8] shadow-xs">
                  <ShieldPlus className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-bold tracking-tight text-[#1a2318]">
                    MedDoseGuard<span className="text-[#3d6b4f]"> AI</span>
                  </p>
                  <p className="text-[11px] text-[#5a6b60]">Clinical Safety Suite</p>
                </div>
              </div>

              <nav className="space-y-1">
                <p className="px-2 text-[10px] font-semibold uppercase tracking-wider text-[#627368]">
                  Workspace
                </p>
                <button
                  type="button"
                  onClick={() => goToStep(1)}
                  className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-semibold transition ${
                    step === 1
                      ? 'bg-[#1f3d2c] text-[#c8e6a8] shadow-2xs'
                      : 'text-[#344239] hover:bg-[#dfe8e1]'
                  }`}
                >
                  <LayoutDashboard className="h-4 w-4" />
                  Guided Intake & Flags
                </button>

                <button
                  type="button"
                  onClick={() => goToStep(2)}
                  className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-semibold transition ${
                    step === 2
                      ? 'bg-[#1f3d2c] text-[#c8e6a8] shadow-2xs'
                      : 'text-[#344239] hover:bg-[#dfe8e1]'
                  }`}
                >
                  <Activity className="h-4 w-4" />
                  Risk & Focus View
                </button>

                <button
                  type="button"
                  onClick={() => goToStep(3)}
                  className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-semibold transition ${
                    step === 3
                      ? 'bg-[#1f3d2c] text-[#c8e6a8] shadow-2xs'
                      : 'text-[#344239] hover:bg-[#dfe8e1]'
                  }`}
                >
                  <FileText className="h-4 w-4" />
                  Clinical Brief
                </button>
              </nav>

              <div className="space-y-2">
                <p className="px-2 text-[10px] font-semibold uppercase tracking-wider text-[#627368]">
                  Sample Regimens
                </p>
                <div className="space-y-1.5">
                  {CLINICAL_PRESETS.slice(0, 3).map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => handleApplyPreset(preset.id)}
                      className={`w-full rounded-xl border px-3 py-2 text-left text-[11px] font-medium transition ${
                        activePresetId === preset.id
                          ? 'border-[#1f3d2c] bg-[#dce8df] text-[#1f3d2c] font-semibold'
                          : 'border-[#d3ddd6] bg-white/75 text-[#3e4d43] hover:bg-white'
                      }`}
                    >
                      {preset.title}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="rounded-2xl bg-[#1f3d2c] p-4 text-[#e8f3eb] shadow-sm">
              <div className="flex items-center gap-2 text-xs font-bold text-[#c8e6a8]">
                <ShieldCheck className="h-4 w-4" />
                AI Safety Assistant
              </div>
              <p className="mt-1.5 text-[11px] leading-relaxed text-[#c6d8cc]">
                Checks regimen flags, highlights alerts, and prepares clear doctor discussion points.
              </p>
            </div>
          </aside>

          {/* MAIN CONTENT AREA */}
          <div className="flex w-full min-w-0 flex-1 flex-col">
            {/* TOP BAR */}
            <header className="no-print relative z-20 flex w-full flex-wrap items-center justify-between gap-2.5 border-b border-[#c5d0c8] bg-[#e6ede8] px-3.5 py-3 sm:px-5 sm:py-3.5">
              <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2 sm:gap-3">
                <div className="flex items-center gap-1.5 lg:hidden">
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#1f3d2c] text-[#c8e6a8]">
                    <ShieldPlus className="h-4 w-4" />
                  </div>
                  <span className="text-xs font-bold tracking-tight text-[#1a2318]">
                    MedDoseGuard<span className="text-[#3d6b4f]"> AI</span>
                  </span>
                </div>

                <div className="flex min-w-0 flex-1 items-center gap-2 rounded-full border border-white/80 bg-white/75 px-3 py-1.5 text-xs text-[#4a5a4e] shadow-2xs sm:max-w-[240px] sm:flex-initial">
                  <Search className="h-3.5 w-3.5 shrink-0 text-[#5b6e61]" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search view or filter..."
                    className="w-full min-w-0 bg-transparent text-xs text-[#1a2318] outline-none"
                  />
                </div>

                <div className="flex w-full items-center justify-between gap-1 rounded-full bg-[#d3ded6] p-1 text-xs font-semibold sm:w-auto sm:justify-start lg:hidden">
                  <button
                    type="button"
                    onClick={() => goToStep(1)}
                    className={`flex-1 rounded-full px-3 py-1.5 text-center sm:flex-initial ${
                      step === 1 ? 'bg-[#1f3d2c] text-[#c8e6a8]' : 'text-[#344239]'
                    }`}
                  >
                    Intake
                  </button>
                  <button
                    type="button"
                    onClick={() => goToStep(2)}
                    className={`flex-1 rounded-full px-3 py-1.5 text-center sm:flex-initial ${
                      step === 2 ? 'bg-[#1f3d2c] text-[#c8e6a8]' : 'text-[#344239]'
                    }`}
                  >
                    Risk
                  </button>
                  <button
                    type="button"
                    onClick={() => goToStep(3)}
                    className={`flex-1 rounded-full px-3 py-1.5 text-center sm:flex-initial ${
                      step === 3 ? 'bg-[#1f3d2c] text-[#c8e6a8]' : 'text-[#344239]'
                    }`}
                  >
                    Brief
                  </button>
                </div>
              </div>

              <div className="relative flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={handleReset}
                  className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-full border border-white/80 bg-white/75 text-[#344239] transition hover:bg-white"
                  title="Reset"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={() => setShowNotifications((prev) => !prev)}
                  className="relative flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-full border border-white/80 bg-white/75 text-[#344239] transition hover:bg-white"
                  title="Safety Alerts & Notifications"
                >
                  <Bell className="h-4 w-4" />
                  {evaluation.alerts.length > 0 && (
                    <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-rose-500" />
                  )}
                </button>

                {showNotifications && (
                  <div className="absolute top-11 right-0 z-50 w-[min(20rem,calc(100vw-2rem))] rounded-2xl border border-[#c8d4cb] bg-white p-4 shadow-xl">
                    <div className="flex items-center justify-between border-b border-[#edf2ee] pb-2">
                      <div>
                        <p className="text-xs font-bold text-[#1a2318]">Regimen Safety Alerts</p>
                        <p className="text-[10px] text-[#6b7f70]">
                          Risk: {evaluation.riskScore}/100 ({evaluation.riskLevel}) • {evaluation.alerts.length} alert(s)
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowNotifications(false)}
                        className="rounded-lg p-1 text-[#6b7f70] hover:bg-[#f0f4f1]"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="mt-2.5 max-h-60 space-y-2 overflow-y-auto">
                      {evaluation.alerts.length === 0 ? (
                        <p className="rounded-xl bg-[#f4f7f5] p-3 text-xs text-[#4a5a4e]">
                          No active safety alerts right now. Add medications or select a sample regimen to check flags.
                        </p>
                      ) : (
                        evaluation.alerts.map((alert, idx) => (
                          <div
                            key={idx}
                            className="rounded-xl border border-[#eceff0] bg-[#fafcfb] p-2.5 text-xs"
                          >
                            <div className="flex items-center gap-1.5 font-bold text-[#1a2318]">
                              <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-600" />
                              <span className="truncate">{alert.title}</span>
                            </div>
                            <p className="mt-1 text-[11px] leading-snug text-[#59685e]">
                              {alert.guidance}
                            </p>
                          </div>
                        ))
                      )}
                    </div>

                    <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#edf2ee] pt-2.5">
                      <button
                        type="button"
                        onClick={() => goToStep(2)}
                        className="flex-1 rounded-xl bg-[#eef5f1] px-3 py-1.5 text-[11px] font-bold text-[#1f3d2c] hover:bg-[#dfece4]"
                      >
                        Open Risk View
                      </button>
                      <button
                        type="button"
                        onClick={() => goToStep(3)}
                        className="flex-1 rounded-xl bg-[#1f3d2c] px-3 py-1.5 text-[11px] font-bold text-white hover:bg-[#2a4a35]"
                      >
                        Open Brief
                      </button>
                    </div>
                  </div>
                )}

                <div className="flex max-w-[145px] sm:max-w-none items-center gap-1.5 rounded-full border border-white/80 bg-white/75 px-2.5 py-1.5 sm:px-3.5">
                  <UserCheck className="h-4 w-4 shrink-0 text-[#1f3d2c]" />
                  <span className="truncate text-xs font-semibold text-[#1a2318]">
                    {patientName}
                    {patientGender ? ` • ${patientGender}` : ''}
                  </span>
                </div>
              </div>
            </header>

            {/* MOBILE SAMPLE REGIMENS STRIP */}
            <div className="no-print flex items-center gap-2 overflow-x-auto border-b border-[#c5d0c8] bg-[#edf2ee]/90 px-3.5 py-2 lg:hidden">
              <span className="shrink-0 text-[10px] font-bold uppercase tracking-wider text-[#5a6b60]">
                Presets:
              </span>
              {CLINICAL_PRESETS.slice(0, 3).map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleApplyPreset(preset.id)}
                  className={`shrink-0 rounded-full border px-3 py-1 text-[11px] font-medium transition ${
                    activePresetId === preset.id
                      ? 'border-[#1f3d2c] bg-[#1f3d2c] text-[#c8e6a8] font-semibold'
                      : 'border-[#c8d4cb] bg-white/85 text-[#344239]'
                  }`}
                >
                  {preset.title}
                </button>
              ))}
            </div>

            {/* WORKSPACE BODY */}
            <main className="w-full min-w-0 flex-1 p-3 sm:p-6">
              {step === 1 && (
                <GuidedPatientFlow
                  onCompleteIntake={handleGuidedComplete}
                  onJumpToRiskEvaluation={handleGuidedProceedToRisk}
                />
              )}

              {step === 2 && (
                <EvaluationStep
                  intake={intake}
                  evaluation={evaluation}
                  focusArea={focusArea}
                  isGenerating={isGenerating}
                  apiError={apiError}
                  onSelectFocus={setFocusArea}
                  onBack={() => goToStep(1)}
                  onGenerateBrief={handleGenerateBrief}
                />
              )}

              {step === 3 && (
                <BriefStep
                  intake={intake}
                  evaluation={evaluation}
                  focusArea={focusArea}
                  brief={activeBrief}
                  onBackToEvaluation={() => goToStep(2)}
                  onStartNew={handleReset}
                />
              )}

              <p className="no-print mt-5 rounded-2xl border border-white/75 bg-white/55 px-3.5 py-3 text-[11px] leading-relaxed text-[#4a5a4e] sm:px-4">
                {CLINICAL_DISCLAIMER}
              </p>
            </main>
          </div>
        </div>
      </div>
    </div>
  );
}