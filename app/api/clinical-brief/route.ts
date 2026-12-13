import { NextRequest, NextResponse } from 'next/server';
import {
  CLINICAL_DISCLAIMER,
  buildDailyScheduleFromIntake,
  evaluatePolypharmacyRisk,
  generateDeterministicBrief,
} from '@/lib/clinical-engine';
import {
  AgeGroup,
  ClinicalBrief,
  ConditionId,
  DailyRoutineSchedule,
  FocusArea,
  PatientIntake,
  RiskEvaluation,
  ScheduleSlotItem,
} from '@/lib/types';

const VALID_AGE_GROUPS: AgeGroup[] = ['under-18', '18-44', '45-64', '65+'];
const VALID_CONDITIONS: ConditionId[] = [
  'hypertension',
  'diabetes',
  'kidney_impairment',
  'acidity_gastritis',
];
const VALID_FOCUS_AREAS: FocusArea[] = [
  'interaction_risks',
  'timing_food_rules',
  'side_effect_monitoring',
];

function sanitizeIntake(raw: unknown): PatientIntake | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;

  const ageGroup = VALID_AGE_GROUPS.includes(obj.ageGroup as AgeGroup)
    ? (obj.ageGroup as AgeGroup)
    : '45-64';

  const conditions = Array.isArray(obj.conditions)
    ? (obj.conditions.filter((c): c is ConditionId =>
        VALID_CONDITIONS.includes(c as ConditionId)
      ) as ConditionId[])
    : [];

  const medications = Array.isArray(obj.medications)
    ? obj.medications
        .filter((m): m is string => typeof m === 'string')
        .map((m) => m.trim().slice(0, 120))
        .filter(Boolean)
        .slice(0, 25)
    : [];

  if (medications.length === 0) return null;

  const rawBurden = Number(obj.symptomBurden);
  const symptomBurden = (
    Number.isInteger(rawBurden) && rawBurden >= 1 && rawBurden <= 5 ? rawBurden : 2
  ) as 1 | 2 | 3 | 4 | 5;

  const notes =
    typeof obj.notes === 'string' ? obj.notes.trim().slice(0, 800) : '';

  return {
    ageGroup,
    conditions: Array.from(new Set(conditions)),
    medications: Array.from(new Set(medications)),
    symptomBurden,
    notes,
  };
}

function extractJsonObject(text: string): Record<string, unknown> | null {
  const cleaned = text
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  try {
    const direct = JSON.parse(cleaned);
    if (direct && typeof direct === 'object' && !Array.isArray(direct)) {
      return direct as Record<string, unknown>;
    }
  } catch {
    // Fall through to brace extraction
  }

  const firstBrace = cleaned.indexOf('{');
  const lastBrace = cleaned.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    try {
      const sliced = cleaned.slice(firstBrace, lastBrace + 1);
      const parsed = JSON.parse(sliced);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed as Record<string, unknown>;
      }
    } catch {
      return null;
    }
  }

  return null;
}

function normalizeScheduleSlot(
  items: unknown,
  fallbackItems: ScheduleSlotItem[]
): ScheduleSlotItem[] {
  if (!Array.isArray(items)) return fallbackItems;

  const validWithFood: ScheduleSlotItem['withFood'][] = [
    'With food',
    'Empty stomach',
    'Flexible',
    'Consistent daily time',
  ];

  const parsed: ScheduleSlotItem[] = [];
  for (const entry of items) {
    if (!entry || typeof entry !== 'object') continue;
    const record = entry as Record<string, unknown>;
    const medication =
      typeof record.medication === 'string' ? record.medication.trim() : '';
    const timingNote =
      typeof record.timingNote === 'string' ? record.timingNote.trim() : '';
    if (!medication || !timingNote) continue;

    const withFood = validWithFood.includes(
      record.withFood as ScheduleSlotItem['withFood']
    )
      ? (record.withFood as ScheduleSlotItem['withFood'])
      : 'Flexible';

    parsed.push({
      medication: medication.slice(0, 120),
      timingNote: timingNote.slice(0, 260),
      withFood,
    });
  }

  return parsed.length > 0 ? parsed : fallbackItems;
}

function mergeValidatedBrief(
  rawJson: Record<string, unknown>,
  intake: PatientIntake,
  evaluation: RiskEvaluation,
  focusArea: FocusArea,
  modelUsed: string
): ClinicalBrief {
  const fallback = generateDeterministicBrief(intake, evaluation, focusArea);
  const baselineSchedule = buildDailyScheduleFromIntake(intake);

  const plainLanguageSummary =
    typeof rawJson.plainLanguageSummary === 'string' &&
    rawJson.plainLanguageSummary.trim().length > 25
      ? rawJson.plainLanguageSummary.trim().slice(0, 1200)
      : fallback.plainLanguageSummary;

  const focusedGuidanceTitle =
    typeof rawJson.focusedGuidanceTitle === 'string' &&
    rawJson.focusedGuidanceTitle.trim().length > 5
      ? rawJson.focusedGuidanceTitle.trim().slice(0, 140)
      : fallback.focusedGuidanceTitle;

  let focusedGuidancePoints = fallback.focusedGuidancePoints;
  if (Array.isArray(rawJson.focusedGuidancePoints)) {
    const validPriorities = ['High', 'Moderate', 'Routine'] as const;
    const candidatePoints = rawJson.focusedGuidancePoints
      .filter((p): p is Record<string, unknown> => Boolean(p && typeof p === 'object'))
      .map((p) => {
        const heading = typeof p.heading === 'string' ? p.heading.trim() : '';
        const detail = typeof p.detail === 'string' ? p.detail.trim() : '';
        const priority = validPriorities.includes(
          p.priority as (typeof validPriorities)[number]
        )
          ? (p.priority as 'High' | 'Moderate' | 'Routine')
          : 'Moderate';
        return {
          heading: heading.slice(0, 140),
          detail: detail.slice(0, 500),
          priority,
        };
      })
      .filter((p) => p.heading && p.detail)
      .slice(0, 6);

    if (candidatePoints.length >= 2) {
      focusedGuidancePoints = candidatePoints;
    }
  }

  let dailySchedule: DailyRoutineSchedule = baselineSchedule;
  if (rawJson.dailySchedule && typeof rawJson.dailySchedule === 'object') {
    const sched = rawJson.dailySchedule as Record<string, unknown>;
    dailySchedule = {
      morning: normalizeScheduleSlot(sched.morning, baselineSchedule.morning),
      afternoon: normalizeScheduleSlot(sched.afternoon, baselineSchedule.afternoon),
      eveningNight: normalizeScheduleSlot(
        sched.eveningNight,
        baselineSchedule.eveningNight
      ),
    };
  }

  const redFlagWarnings =
    Array.isArray(rawJson.redFlagWarnings) &&
    rawJson.redFlagWarnings.every((w) => typeof w === 'string')
      ? rawJson.redFlagWarnings
          .map((w) => w.trim().slice(0, 240))
          .filter(Boolean)
          .slice(0, 8)
      : fallback.redFlagWarnings;

  const clinicianQuestions =
    Array.isArray(rawJson.clinicianQuestions) &&
    rawJson.clinicianQuestions.every((q) => typeof q === 'string')
      ? rawJson.clinicianQuestions
          .map((q) => q.trim().slice(0, 260))
          .filter(Boolean)
          .slice(0, 8)
      : fallback.clinicianQuestions;

  return {
    plainLanguageSummary,
    focusedGuidanceTitle,
    focusedGuidancePoints,
    dailySchedule,
    redFlagWarnings:
      redFlagWarnings.length > 0 ? redFlagWarnings : fallback.redFlagWarnings,
    clinicianQuestions:
      clinicianQuestions.length > 0
        ? clinicianQuestions
        : fallback.clinicianQuestions,
    safetyDisclaimer: CLINICAL_DISCLAIMER,
    generatedBy: 'openrouter-ai',
    modelUsed,
    generatedAt: new Date().toISOString(),
  };
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      intake?: unknown;
      focusArea?: unknown;
    };

    const intake = sanitizeIntake(body?.intake);
    if (!intake) {
      return NextResponse.json(
        { error: 'Please provide at least one active medication or supplement.' },
        { status: 400 }
      );
    }

    const focusArea: FocusArea = VALID_FOCUS_AREAS.includes(
      body?.focusArea as FocusArea
    )
      ? (body.focusArea as FocusArea)
      : 'interaction_risks';

    const evaluation = evaluatePolypharmacyRisk(intake);

    const apiKey = process.env.OPENROUTER_API_KEY?.trim();
    const model =
      process.env.OPENROUTER_MODEL?.trim() ||
      'meta-llama/llama-3.3-70b-instruct:free';
    const endpoint =
      process.env.OPENROUTER_BASE_URL?.trim() ||
      'https://openrouter.ai/api/v1/chat/completions';

    if (!apiKey) {
      const brief = generateDeterministicBrief(
        intake,
        evaluation,
        focusArea,
        'Server API key not configured; generated via deterministic clinical rule engine.'
      );
      return NextResponse.json({ evaluation, brief });
    }

    const focusLabelMap: Record<FocusArea, string> = {
      interaction_risks: 'Interaction Risks & Duplicate Therapy Mitigation',
      timing_food_rules: 'Daily Timing, Separation Windows & Food Rules',
      side_effect_monitoring: 'Side-Effect Monitoring & Organ Safety Checks',
    };

    const systemPrompt = `You are MedDoseGuard AI, a cautious clinical medication safety and polypharmacy decision-support assistant.
CRITICAL CLINICAL SAFETY RULES:
1. NEVER provide a medical diagnosis or claim a user definitely has a disease.
2. NEVER tell the user to abruptly stop, discontinue, or change the dose of any prescribed medication on their own. Always frame changes as questions/topics to review with their prescribing physician or pharmacist.
3. Ground your guidance strictly in the deterministic clinical risk findings provided below, standard pharmacology spacing rules, and the patient's selected focus area.
4. Output ONLY valid JSON matching the exact schema requested. Do not wrap in markdown code fences or add commentary outside the JSON object.`;

    const userPrompt = `Generate an actionable, plain-language clinical medication safety brief as a single JSON object.

PATIENT INTAKE:
- Age Group: ${intake.ageGroup}
- Existing Conditions: ${intake.conditions.length > 0 ? intake.conditions.join(', ') : 'None reported'}
- Active Medications & Supplements: ${intake.medications.join(', ')}
- Daily Symptom / Side-Effect Burden (1-5): ${intake.symptomBurden}/5
- Patient Notes: ${intake.notes || 'None'}
- Confirmed Primary Focus Area: ${focusLabelMap[focusArea]}

DETERMINISTIC CLINICAL EVALUATION:
- Polypharmacy Risk Score: ${evaluation.riskScore}/100 (${evaluation.riskLevel} Risk)
- Duplicate Therapies: ${JSON.stringify(evaluation.duplicates)}
- Safety Alerts: ${JSON.stringify(evaluation.alerts)}

REQUIRED JSON SCHEMA (return strictly these keys):
{
  "plainLanguageSummary": "2-4 clear sentences summarizing overall risk, key findings, and advising review with a doctor/pharmacist without stopping prescriptions abruptly.",
  "focusedGuidanceTitle": "Concise title aligned with ${focusLabelMap[focusArea]}",
  "focusedGuidancePoints": [
    {
      "heading": "Short actionable heading",
      "detail": "Clear 1-3 sentence explanation tailored to the patient's regimen and focus area",
      "priority": "High" | "Moderate" | "Routine"
    }
  ],
  "dailySchedule": {
    "morning": [
      { "medication": "Exact med name", "timingNote": "Practical spacing/timing guidance", "withFood": "With food" | "Empty stomach" | "Flexible" | "Consistent daily time" }
    ],
    "afternoon": [],
    "eveningNight": []
  },
  "redFlagWarnings": ["3-5 concrete urgent warning signs to seek medical care for"],
  "clinicianQuestions": ["4-6 specific, practical questions for the patient to ask their doctor or pharmacist"]
}

Ensure every active medication/supplement from the patient's list appears in at least one slot of dailySchedule (morning, afternoon, or eveningNight). Keep focusedGuidancePoints to 3-5 items.`;

    const callChatCompletions = async (targetModel: string) => {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 18000);
      try {
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${apiKey}`,
            'HTTP-Referer': 'https://meddoseguard.vercel.app',
            'X-Title': 'MedDoseGuard AI',
          },
          body: JSON.stringify({
            model: targetModel,
            temperature: 0.2,
            max_tokens: 1400,
            messages: [
              { role: 'system', content: systemPrompt },
              { role: 'user', content: userPrompt },
            ],
          }),
          signal: controller.signal,
        });
        return res;
      } finally {
        clearTimeout(timeoutId);
      }
    };

    try {
      let activeModel = model;
      let response = await callChatCompletions(activeModel);

      // If a configured :free slug is retired (404) or throttled (429) on OpenRouter, retry once via openrouter/free
      if (
        !response.ok &&
        (response.status === 404 || response.status === 429) &&
        endpoint.includes('openrouter.ai') &&
        activeModel !== 'openrouter/free'
      ) {
        activeModel = 'openrouter/free';
        response = await callChatCompletions(activeModel);
      }

      if (!response.ok) {
        const statusCode = response.status;
        const fallback = generateDeterministicBrief(
          intake,
          evaluation,
          focusArea,
          `Live AI model returned status ${statusCode}; generated reliable clinical rule-based brief instead.`
        );
        return NextResponse.json({ evaluation, brief: fallback });
      }

      const payload = (await response.json()) as {
        choices?: { message?: { content?: string } }[];
        model?: string;
      };

      const content = payload?.choices?.[0]?.message?.content;
      if (!content) {
        const fallback = generateDeterministicBrief(
          intake,
          evaluation,
          focusArea,
          'Live AI response was empty; generated reliable clinical rule-based brief instead.'
        );
        return NextResponse.json({ evaluation, brief: fallback });
      }

      const parsedJson = extractJsonObject(content);
      if (!parsedJson) {
        const fallback = generateDeterministicBrief(
          intake,
          evaluation,
          focusArea,
          'Live AI output could not be parsed cleanly as JSON; generated reliable clinical rule-based brief instead.'
        );
        return NextResponse.json({ evaluation, brief: fallback });
      }

      const brief = mergeValidatedBrief(
        parsedJson,
        intake,
        evaluation,
        focusArea,
        payload.model || activeModel
      );
      return NextResponse.json({ evaluation, brief });
    } catch (apiError) {
      const reason =
        apiError instanceof Error && apiError.name === 'AbortError'
          ? 'Live AI request timed out; generated reliable clinical rule-based brief instead.'
          : 'Live AI service temporarily unavailable; generated reliable clinical rule-based brief instead.';
      const fallback = generateDeterministicBrief(
        intake,
        evaluation,
        focusArea,
        reason
      );
      return NextResponse.json({ evaluation, brief: fallback });
    }
  } catch {
    return NextResponse.json(
      { error: 'Invalid request payload.' },
      { status: 400 }
    );
  }
}
