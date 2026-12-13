export type AgeGroup = 'under-18' | '18-44' | '45-64' | '65+';

export type ConditionId =
  | 'hypertension'
  | 'diabetes'
  | 'kidney_impairment'
  | 'acidity_gastritis';

export type FocusArea =
  | 'interaction_risks'
  | 'timing_food_rules'
  | 'side_effect_monitoring';

export type RiskLevel = 'Low' | 'Moderate' | 'High';

export type AlertSeverity = 'high' | 'moderate' | 'low';

export type AlertCategory =
  | 'Drug-Drug Interaction'
  | 'Drug-Supplement Interaction'
  | 'Condition Contraindication'
  | 'Duplicate Therapy'
  | 'Age-Related Precaution';

export interface PatientIntake {
  ageGroup: AgeGroup;
  conditions: ConditionId[];
  medications: string[];
  symptomBurden: 1 | 2 | 3 | 4 | 5;
  notes: string;
}

export interface ClinicalAlert {
  id: string;
  severity: AlertSeverity;
  category: AlertCategory;
  title: string;
  involvedItems: string[];
  mechanism: string;
  guidance: string;
}

export interface DuplicateTherapyFinding {
  id: string;
  therapeuticClass: string;
  items: string[];
  severity: AlertSeverity;
  explanation: string;
}

export interface ScoreBreakdownItem {
  label: string;
  points: number;
  detail: string;
}

export interface RiskEvaluation {
  riskScore: number;
  riskLevel: RiskLevel;
  medicationCount: number;
  duplicates: DuplicateTherapyFinding[];
  alerts: ClinicalAlert[];
  scoreBreakdown: ScoreBreakdownItem[];
  recognizedMedications: {
    input: string;
    canonicalName: string;
    drugClass: string;
    isSupplement: boolean;
  }[];
  unrecognizedMedications: string[];
}

export interface ScheduleSlotItem {
  medication: string;
  timingNote: string;
  withFood: 'With food' | 'Empty stomach' | 'Flexible' | 'Consistent daily time';
}

export interface DailyRoutineSchedule {
  morning: ScheduleSlotItem[];
  afternoon: ScheduleSlotItem[];
  eveningNight: ScheduleSlotItem[];
}

export interface ClinicalBrief {
  plainLanguageSummary: string;
  focusedGuidanceTitle: string;
  focusedGuidancePoints: {
    heading: string;
    detail: string;
    priority: 'High' | 'Moderate' | 'Routine';
  }[];
  dailySchedule: DailyRoutineSchedule;
  redFlagWarnings: string[];
  clinicianQuestions: string[];
  safetyDisclaimer: string;
  generatedBy: 'openrouter-ai' | 'rule-based-fallback';
  modelUsed?: string;
  fallbackReason?: string;
  generatedAt: string;
}

export interface ClinicalPreset {
  id: string;
  title: string;
  badge: string;
  subtitle: string;
  expectedRiskHint: RiskLevel;
  intake: PatientIntake;
}
