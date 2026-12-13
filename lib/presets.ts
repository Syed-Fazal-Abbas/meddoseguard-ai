import { AgeGroup, ClinicalPreset, ConditionId, FocusArea } from './types';

export const AGE_GROUP_OPTIONS: {
  value: AgeGroup;
  label: string;
  sublabel: string;
}[] = [
  { value: 'under-18', label: 'Pediatric (<18)', sublabel: 'Weight & age-sensitive dosing' },
  { value: '18-44', label: 'Adult (18–44)', sublabel: 'Standard adult baseline' },
  { value: '45-64', label: 'Middle-Aged (45–64)', sublabel: 'Emerging polypharmacy risk' },
  { value: '65+', label: 'Older Adult (65+)', sublabel: 'Higher renal & fall sensitivity' },
];

export const CONDITION_OPTIONS: {
  id: ConditionId;
  label: string;
  description: string;
}[] = [
  {
    id: 'hypertension',
    label: 'Hypertension',
    description: 'High blood pressure; sensitive to NSAIDs & decongestants',
  },
  {
    id: 'diabetes',
    label: 'Diabetes',
    description: 'Blood sugar management; sensitive to missed meals & interactions',
  },
  {
    id: 'kidney_impairment',
    label: 'Kidney Impairment',
    description: 'Reduced renal clearance; NSAID & metformin precautions',
  },
  {
    id: 'acidity_gastritis',
    label: 'Acidity / Gastritis',
    description: 'GI lining sensitivity; higher ulcer risk with NSAIDs/aspirin',
  },
];

export const QUICK_SELECT_MEDICATIONS: {
  category: string;
  items: string[];
}[] = [
  {
    category: 'Cardio & Blood Pressure',
    items: [
      'Lisinopril 10mg',
      'Amlodipine 5mg',
      'Losartan 50mg',
      'Furosemide 40mg',
      'Atorvastatin 20mg',
    ],
  },
  {
    category: 'Blood Thinners & Pain',
    items: [
      'Warfarin 5mg',
      'Apixaban 5mg',
      'Clopidogrel 75mg',
      'Aspirin 81mg',
      'Ibuprofen 400mg',
      'Naproxen 500mg',
      'Acetaminophen 500mg',
      'Cold & Flu Multi-Symptom (Acetaminophen)',
    ],
  },
  {
    category: 'Diabetes, GI & Thyroid',
    items: [
      'Metformin 500mg',
      'Glipizide 5mg',
      'Omeprazole 20mg',
      'Levothyroxine 50mcg',
      'Sertraline 50mg',
    ],
  },
  {
    category: 'Supplements & OTC',
    items: [
      'Ginkgo Biloba',
      'Fish Oil / Omega-3',
      'Garlic Supplement',
      'Turmeric / Curcumin',
      'Calcium + Vitamin D',
      'Iron Supplement',
      "St. John's Wort",
    ],
  },
];

export const LIKERT_BURDEN_OPTIONS: {
  value: 1 | 2 | 3 | 4 | 5;
  label: string;
  description: string;
}[] = [
  { value: 1, label: 'Minimal', description: 'No noticeable side effects' },
  { value: 2, label: 'Mild', description: 'Occasional, minor discomfort' },
  { value: 3, label: 'Moderate', description: 'Noticeable daily symptoms' },
  { value: 4, label: 'Significant', description: 'Affects daily routine or comfort' },
  { value: 5, label: 'Severe', description: 'Frequent or distressing symptoms' },
];

export const FOCUS_AREA_OPTIONS: {
  id: FocusArea;
  title: string;
  subtitle: string;
  highlights: string[];
}[] = [
  {
    id: 'interaction_risks',
    title: 'Interaction Risks',
    subtitle: 'Prioritize overlapping therapies, bleeding/organ alerts, and safer discussion points.',
    highlights: [
      'Duplicate ingredient & class breakdown',
      'High-priority drug-supplement & organ cautions',
      'Targeted deprescribing or swap questions for your doctor',
    ],
  },
  {
    id: 'timing_food_rules',
    title: 'Daily Timing & Food Rules',
    subtitle: 'Optimize absorption spacing, meal pairing, and a practical morning-to-night schedule.',
    highlights: [
      'Separation windows for competing supplements & pills',
      'With-food vs. empty-stomach guidance',
      'Clear Morning, Afternoon & Evening routine plan',
    ],
  },
  {
    id: 'side_effect_monitoring',
    title: 'Side-Effect Monitoring',
    subtitle: 'Focus on symptom tracking, lab monitoring prompts, and early red-flag detection.',
    highlights: [
      'Links current symptom burden to likely culprits',
      'Organ safety checks (kidney, GI, bleeding, glucose)',
      'Specific warning signs & clinician monitoring checklist',
    ],
  },
];

export const CLINICAL_PRESETS: ClinicalPreset[] = [
  {
    id: 'elderly-polypharmacy',
    title: 'Elderly Multi-Drug Regimen',
    badge: 'High Complexity',
    subtitle: '74 y/o on BP, diabetes, diuretic, statin & low-dose aspirin with dizziness',
    expectedRiskHint: 'High',
    intake: {
      ageGroup: '65+',
      conditions: ['hypertension', 'diabetes', 'kidney_impairment'],
      medications: [
        'Lisinopril 10mg',
        'Metformin 500mg',
        'Furosemide 40mg',
        'Atorvastatin 20mg',
        'Aspirin 81mg',
      ],
      symptomBurden: 4,
      notes:
        'Reports lightheadedness when standing up in the morning, mild fatigue, and wants help organizing daily pill timing.',
    },
  },
  {
    id: 'blood-thinner-supplements',
    title: 'Blood Thinner + Supplement Mix',
    badge: 'Bleeding Risk',
    subtitle: 'Warfarin + Omeprazole combined with Ginkgo, Fish Oil & Garlic supplements',
    expectedRiskHint: 'High',
    intake: {
      ageGroup: '45-64',
      conditions: ['hypertension', 'acidity_gastritis'],
      medications: [
        'Warfarin 5mg',
        'Omeprazole 20mg',
        'Ginkgo Biloba',
        'Fish Oil / Omega-3',
        'Garlic Supplement',
      ],
      symptomBurden: 3,
      notes:
        'Noticed easier bruising on forearms over the past two weeks and takes herbal supplements with breakfast.',
    },
  },
  {
    id: 'duplicate-painkillers',
    title: 'Duplicate Painkiller Overlap',
    badge: 'Duplicate Therapy',
    subtitle: 'Multiple NSAIDs + overlapping Acetaminophen cold product with gastritis',
    expectedRiskHint: 'High',
    intake: {
      ageGroup: '18-44',
      conditions: ['acidity_gastritis'],
      medications: [
        'Ibuprofen 400mg',
        'Naproxen 500mg',
        'Acetaminophen 500mg',
        'Cold & Flu Multi-Symptom (Acetaminophen)',
        'Aspirin 325mg',
      ],
      symptomBurden: 4,
      notes:
        'Taking OTC pain relievers and multi-symptom cold medicine together for sore back and sinus congestion; experiencing stomach burning.',
    },
  },
  {
    id: 'moderate-spacing-check',
    title: 'Thyroid + Mineral Timing Check',
    badge: 'Timing & Absorption',
    subtitle: 'Levothyroxine, Calcium + Vitamin D, Iron & Omeprazole absorption conflict',
    expectedRiskHint: 'Moderate',
    intake: {
      ageGroup: '45-64',
      conditions: ['acidity_gastritis'],
      medications: [
        'Levothyroxine 50mcg',
        'Calcium + Vitamin D',
        'Iron Supplement',
        'Omeprazole 20mg',
      ],
      symptomBurden: 2,
      notes:
        'Currently taking all morning pills and supplements together right before coffee.',
    },
  },
];
