import {
  AlertSeverity,
  ClinicalAlert,
  ClinicalBrief,
  DailyRoutineSchedule,
  DuplicateTherapyFinding,
  FocusArea,
  PatientIntake,
  RiskEvaluation,
  RiskLevel,
  ScheduleSlotItem,
  ScoreBreakdownItem,
} from './types';

export const CLINICAL_DISCLAIMER =
  'Clinical Decision-Support Disclaimer: MedDoseGuard AI provides educational medication safety information and does not provide medical diagnoses, prescriptions, or individualized treatment plans. Never abruptly stop or change any prescribed medication without consulting your prescribing physician or licensed pharmacist. If you experience severe or sudden symptoms (such as chest pain, difficulty breathing, black or bloody stools, severe dizziness, or allergic swelling), seek emergency medical care immediately.';

interface DrugProfile {
  id: string;
  canonicalName: string;
  drugClass: string;
  therapeuticGroup: string;
  isSupplement: boolean;
  aliases: string[];
  tags: string[];
  defaultSlot: 'morning' | 'afternoon' | 'eveningNight';
  withFood: ScheduleSlotItem['withFood'];
  timingNote: string;
}

const DRUG_CATALOG: DrugProfile[] = [
  {
    id: 'lisinopril',
    canonicalName: 'Lisinopril',
    drugClass: 'ACE Inhibitor',
    therapeuticGroup: 'RAAS_BP',
    isSupplement: false,
    aliases: ['lisinopril', 'prinivil', 'zestril', 'enalapril', 'ramipril', 'benazepril'],
    tags: ['ace_inhibitor', 'antihypertensive', 'potassium_retaining', 'renal_hemodynamic'],
    defaultSlot: 'morning',
    withFood: 'Flexible',
    timingNote: 'Take at the same time each day; rise slowly from sitting/lying if dizzy.',
  },
  {
    id: 'losartan',
    canonicalName: 'Losartan',
    drugClass: 'ARB (Angiotensin II Receptor Blocker)',
    therapeuticGroup: 'RAAS_BP',
    isSupplement: false,
    aliases: ['losartan', 'cozaar', 'valsartan', 'irbesartan', 'telmisartan', 'olmesartan'],
    tags: ['arb', 'antihypertensive', 'potassium_retaining', 'renal_hemodynamic'],
    defaultSlot: 'morning',
    withFood: 'Flexible',
    timingNote: 'Consistent daily timing supports steady 24-hour blood pressure control.',
  },
  {
    id: 'amlodipine',
    canonicalName: 'Amlodipine',
    drugClass: 'Calcium Channel Blocker',
    therapeuticGroup: 'CCB_BP',
    isSupplement: false,
    aliases: ['amlodipine', 'norvasc', 'nifedipine', 'diltiazem', 'verapamil'],
    tags: ['ccb', 'antihypertensive'],
    defaultSlot: 'morning',
    withFood: 'Flexible',
    timingNote: 'May be taken morning or evening; monitor for ankle swelling.',
  },
  {
    id: 'furosemide',
    canonicalName: 'Furosemide',
    drugClass: 'Loop Diuretic',
    therapeuticGroup: 'LOOP_DIURETIC',
    isSupplement: false,
    aliases: ['furosemide', 'lasix', 'bumetanide', 'torsemide', 'hydrochlorothiazide', 'hctz'],
    tags: ['diuretic', 'antihypertensive', 'volume_depleting', 'potassium_wasting'],
    defaultSlot: 'morning',
    withFood: 'Flexible',
    timingNote: 'Take in the morning (and early afternoon if twice daily) to avoid nighttime urination.',
  },
  {
    id: 'atorvastatin',
    canonicalName: 'Atorvastatin',
    drugClass: 'Statin',
    therapeuticGroup: 'STATIN',
    isSupplement: false,
    aliases: ['atorvastatin', 'lipitor', 'rosuvastatin', 'crestor', 'simvastatin', 'zocor', 'pravastatin'],
    tags: ['statin', 'hepatic_metabolized'],
    defaultSlot: 'eveningNight',
    withFood: 'Flexible',
    timingNote: 'Evening or bedtime is traditional; avoid large quantities of grapefruit juice.',
  },
  {
    id: 'warfarin',
    canonicalName: 'Warfarin',
    drugClass: 'Vitamin K Antagonist Anticoagulant',
    therapeuticGroup: 'ANTICOAGULANT',
    isSupplement: false,
    aliases: ['warfarin', 'coumadin', 'jantoven'],
    tags: ['anticoagulant', 'bleeding_risk', 'narrow_therapeutic_index', 'cyp_sensitive'],
    defaultSlot: 'eveningNight',
    withFood: 'Consistent daily time',
    timingNote: 'Take at the exact same time daily; keep dietary Vitamin K (leafy greens) consistent.',
  },
  {
    id: 'apixaban',
    canonicalName: 'Apixaban',
    drugClass: 'DOAC Anticoagulant',
    therapeuticGroup: 'ANTICOAGULANT',
    isSupplement: false,
    aliases: ['apixaban', 'eliquis', 'rivaroxaban', 'xarelto', 'dabigatran', 'pradaxa'],
    tags: ['anticoagulant', 'bleeding_risk', 'renal_cleared'],
    defaultSlot: 'morning',
    withFood: 'Flexible',
    timingNote: 'If prescribed twice daily, space doses ~12 hours apart (morning and evening).',
  },
  {
    id: 'clopidogrel',
    canonicalName: 'Clopidogrel',
    drugClass: 'P2Y12 Antiplatelet',
    therapeuticGroup: 'ANTIPLATELET',
    isSupplement: false,
    aliases: ['clopidogrel', 'plavix', 'prasugrel', 'ticagrelor', 'brilinta'],
    tags: ['antiplatelet', 'bleeding_risk', 'cyp2c19_prodrug'],
    defaultSlot: 'morning',
    withFood: 'Flexible',
    timingNote: 'Take consistently each day; review PPI choice with your prescriber.',
  },
  {
    id: 'aspirin',
    canonicalName: 'Aspirin',
    drugClass: 'Antiplatelet / Salicylate NSAID',
    therapeuticGroup: 'NSAID_OR_SALICYLATE',
    isSupplement: false,
    aliases: ['aspirin', 'ecotrin', 'bayer', 'acetylsalicylic'],
    tags: ['antiplatelet', 'nsaid', 'bleeding_risk', 'gi_irritant', 'renal_risk'],
    defaultSlot: 'morning',
    withFood: 'With food',
    timingNote: 'Take with food or a full glass of water to reduce stomach irritation.',
  },
  {
    id: 'ibuprofen',
    canonicalName: 'Ibuprofen',
    drugClass: 'NSAID Pain Reliever',
    therapeuticGroup: 'NSAID_OR_SALICYLATE',
    isSupplement: false,
    aliases: ['ibuprofen', 'advil', 'motrin', 'nurofen'],
    tags: ['nsaid', 'bleeding_risk', 'gi_irritant', 'renal_risk', 'bp_raising'],
    defaultSlot: 'afternoon',
    withFood: 'With food',
    timingNote: 'Only use lowest effective dose with food if cleared by your clinician.',
  },
  {
    id: 'naproxen',
    canonicalName: 'Naproxen',
    drugClass: 'NSAID Pain Reliever',
    therapeuticGroup: 'NSAID_OR_SALICYLATE',
    isSupplement: false,
    aliases: ['naproxen', 'aleve', 'naprosyn'],
    tags: ['nsaid', 'bleeding_risk', 'gi_irritant', 'renal_risk', 'bp_raising'],
    defaultSlot: 'afternoon',
    withFood: 'With food',
    timingNote: 'Take with food/milk; avoid stacking with other NSAIDs or aspirin.',
  },
  {
    id: 'diclofenac',
    canonicalName: 'Diclofenac / Celecoxib / Meloxicam',
    drugClass: 'Prescription NSAID',
    therapeuticGroup: 'NSAID_OR_SALICYLATE',
    isSupplement: false,
    aliases: ['diclofenac', 'voltaren', 'meloxicam', 'mobic', 'celecoxib', 'celebrex', 'ketorolac', 'indomethacin'],
    tags: ['nsaid', 'bleeding_risk', 'gi_irritant', 'renal_risk', 'bp_raising'],
    defaultSlot: 'morning',
    withFood: 'With food',
    timingNote: 'Take with meals; monitor stomach comfort, blood pressure, and kidney labs.',
  },
  {
    id: 'acetaminophen',
    canonicalName: 'Acetaminophen (Paracetamol)',
    drugClass: 'Analgesic / Antipyretic',
    therapeuticGroup: 'ACETAMINOPHEN',
    isSupplement: false,
    aliases: ['acetaminophen', 'paracetamol', 'tylenol', 'panadol', 'apap'],
    tags: ['acetaminophen', 'hepatic_limit'],
    defaultSlot: 'afternoon',
    withFood: 'Flexible',
    timingNote: 'Track total daily mg across all pain/cold products (stay well below 3,000–4,000 mg/day).',
  },
  {
    id: 'cold_flu_acetaminophen',
    canonicalName: 'Cold & Flu Multi-Symptom (Acetaminophen)',
    drugClass: 'Multi-Symptom OTC (contains Acetaminophen)',
    therapeuticGroup: 'ACETAMINOPHEN',
    isSupplement: false,
    aliases: [
      'cold & flu',
      'cold and flu',
      'dayquil',
      'nyquil',
      'theraflu',
      'multi-symptom',
      'mucinex fast-max',
      'excedrin',
    ],
    tags: ['acetaminophen', 'hepatic_limit', 'decongestant_possible', 'bp_raising'],
    defaultSlot: 'afternoon',
    withFood: 'With food',
    timingNote: 'Check Drug Facts label for hidden acetaminophen and blood-pressure-raising decongestants.',
  },
  {
    id: 'metformin',
    canonicalName: 'Metformin',
    drugClass: 'Biguanide Antidiabetic',
    therapeuticGroup: 'BIGUANIDE',
    isSupplement: false,
    aliases: ['metformin', 'glucophage', 'fortamet', 'glumetza'],
    tags: ['diabetes_med', 'renal_cleared', 'gi_sensitive'],
    defaultSlot: 'morning',
    withFood: 'With food',
    timingNote: 'Take with meals (breakfast and/or dinner) to minimize stomach upset or nausea.',
  },
  {
    id: 'glipizide',
    canonicalName: 'Glipizide / Sulfonylurea',
    drugClass: 'Sulfonylurea Antidiabetic',
    therapeuticGroup: 'SULFONYLUREA',
    isSupplement: false,
    aliases: ['glipizide', 'glucotrol', 'glimepiride', 'amaryl', 'glyburide'],
    tags: ['diabetes_med', 'hypoglycemia_risk'],
    defaultSlot: 'morning',
    withFood: 'With food',
    timingNote: 'Take ~30 minutes before a meal; do not skip meals to prevent low blood sugar.',
  },
  {
    id: 'omeprazole',
    canonicalName: 'Omeprazole',
    drugClass: 'Proton Pump Inhibitor (PPI)',
    therapeuticGroup: 'PPI',
    isSupplement: false,
    aliases: ['omeprazole', 'prilosec', 'esomeprazole', 'nexium', 'pantoprazole', 'protonix', 'lansoprazole'],
    tags: ['ppi', 'acid_reducer', 'cyp2c19_inhibitor', 'absorption_modifier'],
    defaultSlot: 'morning',
    withFood: 'Empty stomach',
    timingNote: 'Take 30–60 minutes before breakfast for optimal acid suppression.',
  },
  {
    id: 'levothyroxine',
    canonicalName: 'Levothyroxine',
    drugClass: 'Thyroid Hormone',
    therapeuticGroup: 'THYROID',
    isSupplement: false,
    aliases: ['levothyroxine', 'synthroid', 'levoxyl', 'tirosint', 'eltroxin'],
    tags: ['thyroid', 'narrow_therapeutic_index', 'mineral_chelation_sensitive'],
    defaultSlot: 'morning',
    withFood: 'Empty stomach',
    timingNote: 'Take first thing in the morning with plain water, 30–60 min before food & 4 hours apart from calcium/iron.',
  },
  {
    id: 'sertraline',
    canonicalName: 'Sertraline / SSRI',
    drugClass: 'SSRI Antidepressant',
    therapeuticGroup: 'SSRI',
    isSupplement: false,
    aliases: ['sertraline', 'zoloft', 'fluoxetine', 'prozac', 'escitalopram', 'lexapro', 'citalopram'],
    tags: ['ssri', 'serotonergic', 'bleeding_risk'],
    defaultSlot: 'morning',
    withFood: 'Flexible',
    timingNote: 'Take consistently once daily (morning if activating, evening if drowsy).',
  },
  {
    id: 'ginkgo',
    canonicalName: 'Ginkgo Biloba',
    drugClass: 'Herbal Supplement',
    therapeuticGroup: 'HERBAL_BLEEDING',
    isSupplement: true,
    aliases: ['ginkgo', 'ginkgo biloba'],
    tags: ['supplement', 'bleeding_risk', 'antiplatelet_herb'],
    defaultSlot: 'morning',
    withFood: 'With food',
    timingNote: 'Review necessity with prescriber if taking any blood thinner or aspirin.',
  },
  {
    id: 'fish_oil',
    canonicalName: 'Fish Oil / Omega-3',
    drugClass: 'Fatty Acid Supplement',
    therapeuticGroup: 'OMEGA_3',
    isSupplement: true,
    aliases: ['fish oil', 'omega-3', 'omega 3', 'krill oil', 'epa', 'dha'],
    tags: ['supplement', 'bleeding_risk'],
    defaultSlot: 'eveningNight',
    withFood: 'With food',
    timingNote: 'Take with a meal containing fat to reduce fishy aftertaste; additive bleeding effect with anticoagulants.',
  },
  {
    id: 'garlic',
    canonicalName: 'Garlic Supplement',
    drugClass: 'Herbal Supplement',
    therapeuticGroup: 'HERBAL_GARLIC',
    isSupplement: true,
    aliases: ['garlic', 'garlic supplement', 'allicin', 'kyolic'],
    tags: ['supplement', 'bleeding_risk', 'cyp_modifier'],
    defaultSlot: 'morning',
    withFood: 'With food',
    timingNote: 'Concentrated garlic pills can thin blood and alter drug metabolism.',
  },
  {
    id: 'turmeric',
    canonicalName: 'Turmeric / Curcumin',
    drugClass: 'Herbal Supplement',
    therapeuticGroup: 'HERBAL_TURMERIC',
    isSupplement: true,
    aliases: ['turmeric', 'curcumin'],
    tags: ['supplement', 'bleeding_risk', 'gi_irritant'],
    defaultSlot: 'afternoon',
    withFood: 'With food',
    timingNote: 'May increase bruising/bleeding with anticoagulants or antiplatelets.',
  },
  {
    id: 'calcium_vitd',
    canonicalName: 'Calcium + Vitamin D',
    drugClass: 'Mineral & Vitamin Supplement',
    therapeuticGroup: 'MINERAL_CALCIUM',
    isSupplement: true,
    aliases: ['calcium', 'vitamin d', 'vit d', 'citracal', 'os-cal', 'caltrate'],
    tags: ['supplement', 'polyvalent_cation', 'absorption_blocker'],
    defaultSlot: 'afternoon',
    withFood: 'With food',
    timingNote: 'Space at least 4 hours away from levothyroxine and 2 hours from iron.',
  },
  {
    id: 'iron',
    canonicalName: 'Iron Supplement',
    drugClass: 'Mineral Supplement',
    therapeuticGroup: 'MINERAL_IRON',
    isSupplement: true,
    aliases: ['iron', 'ferrous sulfate', 'ferrous gluconate', 'ferritin'],
    tags: ['supplement', 'polyvalent_cation', 'absorption_blocker', 'gi_irritant'],
    defaultSlot: 'afternoon',
    withFood: 'Flexible',
    timingNote: 'Space 4 hours apart from levothyroxine and 2 hours from calcium or antacids/PPIs.',
  },
  {
    id: 'st_johns_wort',
    canonicalName: "St. John's Wort",
    drugClass: 'Herbal Supplement (Strong CYP3A4/P-gp Inducer)',
    therapeuticGroup: 'ST_JOHNS_WORT',
    isSupplement: true,
    aliases: ['st. john', 'st john', 'hypericum'],
    tags: ['supplement', 'serotonergic', 'strong_enzyme_inducer'],
    defaultSlot: 'morning',
    withFood: 'With food',
    timingNote: 'Strong enzyme inducer that can dangerously reduce blood levels of many prescriptions.',
  },
];

function matchDrugProfile(rawName: string): DrugProfile | null {
  const normalized = rawName.toLowerCase().trim();
  if (!normalized) return null;

  for (const profile of DRUG_CATALOG) {
    if (profile.aliases.some((alias) => normalized.includes(alias))) {
      return profile;
    }
  }
  return null;
}

export function evaluatePolypharmacyRisk(intake: PatientIntake): RiskEvaluation {
  const cleanedMeds = Array.from(
    new Set(intake.medications.map((m) => m.trim()).filter(Boolean))
  );

  const recognized: {
    input: string;
    profile: DrugProfile;
  }[] = [];
  const unrecognizedMedications: string[] = [];

  for (const med of cleanedMeds) {
    const match = matchDrugProfile(med);
    if (match) {
      recognized.push({ input: med, profile: match });
    } else {
      unrecognizedMedications.push(med);
    }
  }

  const alerts: ClinicalAlert[] = [];
  const duplicates: DuplicateTherapyFinding[] = [];
  const breakdown: ScoreBreakdownItem[] = [];

  const hasTag = (tag: string) =>
    recognized.filter((r) => r.profile.tags.includes(tag));
  const hasId = (id: string) =>
    recognized.find((r) => r.profile.id === id);

  // 1. Base medication count complexity
  let medCountPoints = 0;
  if (cleanedMeds.length >= 5) {
    medCountPoints = Math.min(26, 14 + (cleanedMeds.length - 5) * 3);
  } else if (cleanedMeds.length >= 3) {
    medCountPoints = 8 + (cleanedMeds.length - 3) * 3;
  } else if (cleanedMeds.length >= 1) {
    medCountPoints = cleanedMeds.length * 2;
  }
  if (medCountPoints > 0) {
    breakdown.push({
      label: 'Regimen Complexity',
      points: medCountPoints,
      detail: `${cleanedMeds.length} active medicine${cleanedMeds.length === 1 ? '' : 's'}/supplement${cleanedMeds.length === 1 ? '' : 's'} reported`,
    });
  }

  // 2. Duplicate Therapy Checks
  const nsaidItems = hasTag('nsaid');
  if (nsaidItems.length >= 2) {
    const names = nsaidItems.map((i) => i.input);
    duplicates.push({
      id: 'dup-nsaid',
      therapeuticClass: 'NSAID / Salicylate Pain Relievers',
      items: names,
      severity: 'high',
      explanation:
        'Combining multiple NSAIDs or aspirin multiplies stomach ulcer, GI bleeding, and kidney injury risk without improving pain relief.',
    });
    alerts.push({
      id: 'alert-dup-nsaid',
      severity: 'high',
      category: 'Duplicate Therapy',
      title: 'Overlapping NSAID / Anti-inflammatory Regimen',
      involvedItems: names,
      mechanism:
        'Stacking NSAIDs inhibits protective stomach prostaglandins and reduces kidney blood flow simultaneously.',
      guidance:
        'Ask your doctor or pharmacist which single pain reliever is safest for you; do not stop prescribed low-dose aspirin without medical guidance.',
    });
  }

  const apapItems = hasTag('acetaminophen');
  if (apapItems.length >= 2) {
    const names = apapItems.map((i) => i.input);
    duplicates.push({
      id: 'dup-apap',
      therapeuticClass: 'Acetaminophen (Paracetamol) Products',
      items: names,
      severity: 'high',
      explanation:
        'Multi-symptom cold/flu remedies often contain hidden acetaminophen, creating unintentional overdose risk for the liver.',
    });
    alerts.push({
      id: 'alert-dup-apap',
      severity: 'high',
      category: 'Duplicate Therapy',
      title: 'Hidden Duplicate Acetaminophen Exposure',
      involvedItems: names,
      mechanism:
        'Taking plain acetaminophen alongside a combination cold/flu product can exceed safe daily liver limits.',
      guidance:
        'Verify exact mg per dose on every bottle and review your total 24-hour acetaminophen intake with a pharmacist.',
    });
  }

  const raasItems = recognized.filter((r) => r.profile.therapeuticGroup === 'RAAS_BP');
  if (raasItems.length >= 2) {
    const names = raasItems.map((i) => i.input);
    duplicates.push({
      id: 'dup-raas',
      therapeuticClass: 'RAAS Blood Pressure Blockers (ACE-i / ARB)',
      items: names,
      severity: 'high',
      explanation:
        'Dual ACE inhibitor and ARB therapy is generally avoided due to higher risk of kidney stress, low blood pressure, and high potassium.',
    });
    alerts.push({
      id: 'alert-dup-raas',
      severity: 'high',
      category: 'Duplicate Therapy',
      title: 'Dual RAAS Blockade Detected',
      involvedItems: names,
      mechanism:
        'Combining an ACE inhibitor and ARB raises hyperkalemia, hypotension, and renal impairment risk.',
      guidance:
        'Confirm with your prescriber whether both blood pressure agents are intentionally prescribed.',
    });
  }

  const bleedSupplements = recognized.filter(
    (r) => r.profile.isSupplement && r.profile.tags.includes('bleeding_risk')
  );
  if (bleedSupplements.length >= 2) {
    const names = bleedSupplements.map((i) => i.input);
    duplicates.push({
      id: 'dup-bleed-supp',
      therapeuticClass: 'Blood-Thinning Herbal / Dietary Supplements',
      items: names,
      severity: 'moderate',
      explanation:
        'Multiple supplements with antiplatelet properties can stack together to prolong bleeding time.',
    });
  }

  // 3. Drug-Drug & Drug-Supplement Interactions
  const anticoagulants = hasTag('anticoagulant');
  const antiplatelets = hasTag('antiplatelet');
  const bleedingItems = hasTag('bleeding_risk');

  if (anticoagulants.length > 0 && bleedingItems.length >= 2) {
    const involved = Array.from(new Set(bleedingItems.map((i) => i.input)));
    const hasSupplement = bleedingItems.some((i) => i.profile.isSupplement);
    alerts.push({
      id: 'alert-anticoag-bleed',
      severity: 'high',
      category: hasSupplement
        ? 'Drug-Supplement Interaction'
        : 'Drug-Drug Interaction',
      title: 'Additive Bleeding & Bruising Risk with Anticoagulant',
      involvedItems: involved,
      mechanism:
        'Combining prescription blood thinners with NSAIDs, antiplatelets, or blood-thinning supplements (ginkgo, fish oil, garlic, turmeric) compounds bleeding risk.',
      guidance:
        'Share every supplement and OTC product with your anticoagulation clinic or doctor; never stop your prescribed anticoagulant abruptly.',
    });
  } else if (antiplatelets.length > 0 && nsaidItems.length > 0 && antiplatelets.length + nsaidItems.length >= 2) {
    const involved = Array.from(
      new Set([...antiplatelets, ...nsaidItems].map((i) => i.input))
    );
    alerts.push({
      id: 'alert-antiplatelet-nsaid',
      severity: 'high',
      category: 'Drug-Drug Interaction',
      title: 'Elevated GI & Bleeding Risk (Antiplatelet + NSAID)',
      involvedItems: involved,
      mechanism:
        'NSAIDs impair platelet function and gastric mucosal protection on top of antiplatelet therapy.',
      guidance:
        'Discuss safer pain relief options or gastroprotection with your clinician.',
    });
  }

  // Triple Whammy: ACE-i/ARB + Diuretic + NSAID (or dual ACE-i/ARB + Diuretic caution)
  const aceOrArb = recognized.filter(
    (r) => r.profile.tags.includes('ace_inhibitor') || r.profile.tags.includes('arb')
  );
  const diuretics = hasTag('diuretic');

  if (aceOrArb.length > 0 && diuretics.length > 0 && nsaidItems.length > 0) {
    const involved = [...aceOrArb, ...diuretics, ...nsaidItems].map((i) => i.input);
    alerts.push({
      id: 'alert-triple-whammy',
      severity: 'high',
      category: 'Drug-Drug Interaction',
      title: '"Triple Whammy" Acute Kidney Injury Combination',
      involvedItems: involved,
      mechanism:
        'Simultaneous ACE-i/ARB + diuretic + NSAID reduces glomerular filtration pressure and can trigger sudden kidney strain.',
      guidance:
        'Avoid adding OTC NSAIDs to blood pressure and water-pill regimens without explicit clinician approval.',
    });
  } else if (aceOrArb.length > 0 && diuretics.length > 0) {
    const involved = [...aceOrArb, ...diuretics].map((i) => i.input);
    alerts.push({
      id: 'alert-ace-diuretic',
      severity: 'moderate',
      category: 'Drug-Drug Interaction',
      title: 'Combined Blood Pressure & Volume-Lowering Effect',
      involvedItems: involved,
      mechanism:
        'An ACE inhibitor/ARB paired with a loop or thiazide diuretic can cause orthostatic dizziness, dehydration, or electrolyte shifts.',
      guidance:
        'Monitor sitting-to-standing dizziness, stay appropriately hydrated as advised by your doctor, and ask when routine kidney/potassium labs are due.',
    });
  }

  // Clopidogrel + Omeprazole (CYP2C19)
  const clopidogrel = hasId('clopidogrel');
  const omeprazole = hasId('omeprazole');
  if (clopidogrel && omeprazole) {
    alerts.push({
      id: 'alert-clopidogrel-ppi',
      severity: 'high',
      category: 'Drug-Drug Interaction',
      title: 'Reduced Clopidogrel Activation with Omeprazole',
      involvedItems: [clopidogrel.input, omeprazole.input],
      mechanism:
        'Omeprazole inhibits the CYP2C19 liver enzyme needed to convert clopidogrel into its active antiplatelet form.',
      guidance:
        'Ask your cardiologist or pharmacist if an alternative acid reducer (such as pantoprazole or famotidine) is preferred.',
    });
  }

  // Levothyroxine + Minerals / PPI spacing
  const levothyroxine = hasId('levothyroxine');
  const absorptionBlockers = recognized.filter(
    (r) =>
      r.profile.tags.includes('absorption_blocker') ||
      r.profile.id === 'omeprazole'
  );
  if (levothyroxine && absorptionBlockers.length > 0) {
    alerts.push({
      id: 'alert-thyroid-spacing',
      severity: 'moderate',
      category: absorptionBlockers.some((b) => b.profile.isSupplement)
        ? 'Drug-Supplement Interaction'
        : 'Drug-Drug Interaction',
      title: 'Thyroid Medication Absorption Interference',
      involvedItems: [
        levothyroxine.input,
        ...absorptionBlockers.map((b) => b.input),
      ],
      mechanism:
        'Calcium, iron, and stomach acid suppressors bind or alter gastric pH, reducing levothyroxine absorption if taken together.',
      guidance:
        'Take levothyroxine alone with water 30–60 minutes before breakfast and separate calcium or iron supplements by at least 4 hours.',
    });
  }

  // Calcium + Iron spacing
  const calcium = hasId('calcium_vitd');
  const iron = hasId('iron');
  if (calcium && iron) {
    alerts.push({
      id: 'alert-calcium-iron',
      severity: 'low',
      category: 'Drug-Supplement Interaction',
      title: 'Mineral Absorption Competition (Calcium & Iron)',
      involvedItems: [calcium.input, iron.input],
      mechanism:
        'Calcium competes with iron absorption in the small intestine when taken in the same dose window.',
      guidance:
        'Separate calcium and iron supplements by at least 2 hours for better absorption.',
    });
  }

  // St. John's Wort interactions
  const stJohns = hasId('st_johns_wort');
  if (stJohns) {
    const ssri = hasId('sertraline');
    if (ssri) {
      alerts.push({
        id: 'alert-serotonin',
        severity: 'high',
        category: 'Drug-Supplement Interaction',
        title: 'Serotonin Excess Risk (SSRI + St. John’s Wort)',
        involvedItems: [ssri.input, stJohns.input],
        mechanism:
          'Combining two serotonergic agents increases risk of agitation, rapid heart rate, sweating, and serotonin toxicity.',
        guidance:
          'Consult your prescriber promptly before continuing St. John’s Wort alongside an SSRI.',
      });
    }
    const inducedTargets = recognized.filter((r) =>
      ['warfarin', 'apixaban', 'atorvastatin', 'omeprazole'].includes(r.profile.id)
    );
    if (inducedTargets.length > 0) {
      alerts.push({
        id: 'alert-stjohns-inducer',
        severity: 'high',
        category: 'Drug-Supplement Interaction',
        title: 'St. John’s Wort May Weaken Prescription Medications',
        involvedItems: [stJohns.input, ...inducedTargets.map((t) => t.input)],
        mechanism:
          'St. John’s Wort strongly induces CYP3A4/P-gp enzymes, accelerating clearance of blood thinners and statins.',
        guidance:
          'Review this herbal supplement with your doctor or pharmacist immediately.',
      });
    }
  }

  // SSRI + NSAID GI bleeding
  const ssri = hasId('sertraline');
  if (ssri && nsaidItems.length > 0) {
    alerts.push({
      id: 'alert-ssri-nsaid',
      severity: 'moderate',
      category: 'Drug-Drug Interaction',
      title: 'Increased Stomach Bleeding Risk (SSRI + NSAID)',
      involvedItems: [ssri.input, ...nsaidItems.map((n) => n.input)],
      mechanism:
        'SSRIs reduce platelet serotonin uptake, amplifying GI bleeding risk when paired with NSAIDs.',
      guidance:
        'Ask your clinician about safer pain management or stomach protection.',
    });
  }

  // 4. Condition Contraindications & Precautions
  if (intake.conditions.includes('kidney_impairment')) {
    if (nsaidItems.length > 0) {
      alerts.push({
        id: 'alert-cond-renal-nsaid',
        severity: 'high',
        category: 'Condition Contraindication',
        title: 'NSAID Precaution in Kidney Impairment',
        involvedItems: nsaidItems.map((n) => n.input),
        mechanism:
          'NSAIDs constrict afferent kidney arterioles, which can worsen kidney filtration when renal function is already reduced.',
        guidance:
          'Avoid unapproved NSAIDs with kidney impairment and discuss kidney-safe pain options with your physician.',
      });
    }
    const metformin = hasId('metformin');
    if (metformin) {
      alerts.push({
        id: 'alert-cond-renal-metformin',
        severity: 'moderate',
        category: 'Condition Contraindication',
        title: 'Metformin Kidney Function Review Needed',
        involvedItems: [metformin.input],
        mechanism:
          'Metformin is cleared by the kidneys; reduced eGFR may require dose adjustment or temporary pause during acute dehydration/illness.',
        guidance:
          'Confirm your latest eGFR lab value and sick-day rules with your prescribing doctor.',
      });
    }
  }

  if (intake.conditions.includes('acidity_gastritis') && nsaidItems.length > 0) {
    alerts.push({
      id: 'alert-cond-gi-nsaid',
      severity: 'high',
      category: 'Condition Contraindication',
      title: 'Stomach / Gastritis Irritation from NSAIDs or Aspirin',
      involvedItems: nsaidItems.map((n) => n.input),
      mechanism:
        'NSAIDs erode the protective stomach lining and worsen gastritis, reflux, or ulcer bleeding risk.',
      guidance:
        'Discuss stomach-sparing pain options or protective therapy with your doctor; never abruptly stop prescribed cardioprotective aspirin.',
    });
  }

  if (intake.conditions.includes('hypertension')) {
    const bpRaisers = hasTag('bp_raising');
    if (bpRaisers.length > 0) {
      alerts.push({
        id: 'alert-cond-htn-raisers',
        severity: 'moderate',
        category: 'Condition Contraindication',
        title: 'Blood Pressure Elevation Risk (NSAID / Decongestant)',
        involvedItems: bpRaisers.map((b) => b.input),
        mechanism:
          'NSAIDs cause sodium/fluid retention and decongestants constrict blood vessels, working against blood pressure medications.',
        guidance:
          'Check blood pressure more closely and ask a pharmacist for hypertension-safe OTC alternatives.',
      });
    }
  }

  if (intake.conditions.includes('diabetes')) {
    const glipizide = hasId('glipizide');
    if (glipizide) {
      alerts.push({
        id: 'alert-cond-dm-hypo',
        severity: 'moderate',
        category: 'Condition Contraindication',
        title: 'Low Blood Sugar (Hypoglycemia) Monitoring',
        involvedItems: [glipizide.input],
        mechanism:
          'Sulfonylureas stimulate insulin release regardless of meal timing, increasing hypoglycemia risk if meals are delayed.',
        guidance:
          'Pair doses with regular meals and carry fast-acting glucose if you feel shaky or sweaty.',
      });
    }
  }

  // 5. Age-Related Precautions
  if (intake.ageGroup === '65+') {
    const highRiskOlderMeds = recognized.filter(
      (r) =>
        r.profile.tags.includes('nsaid') ||
        r.profile.tags.includes('volume_depleting') ||
        r.profile.tags.includes('anticoagulant') ||
        r.profile.tags.includes('hypoglycemia_risk')
    );
    if (highRiskOlderMeds.length > 0) {
      alerts.push({
        id: 'alert-age-65',
        severity: 'moderate',
        category: 'Age-Related Precaution',
        title: 'Older Adult (65+) Sensitivity & Fall/Bleed Precaution',
        involvedItems: highRiskOlderMeds.map((m) => m.input),
        mechanism:
          'Adults 65+ have heightened sensitivity to blood pressure drops, kidney stress, GI irritation, and bleeding.',
        guidance:
          'Request a periodic Comprehensive Medication Review (CMR) with your clinician or pharmacist.',
      });
    }
  } else if (intake.ageGroup === 'under-18' && hasId('aspirin')) {
    const aspirin = hasId('aspirin')!;
    alerts.push({
      id: 'alert-age-pediatric-aspirin',
      severity: 'high',
      category: 'Age-Related Precaution',
      title: 'Pediatric Aspirin Precaution (Reye Syndrome Risk)',
      involvedItems: [aspirin.input],
      mechanism:
        'Aspirin in individuals under 18 is generally avoided during viral illnesses unless specifically prescribed by a pediatric specialist.',
      guidance:
        'Confirm immediately with a pediatrician or pharmacist before giving aspirin to anyone under 18.',
    });
  }

  // Deduplicate alerts by id
  const uniqueAlerts = Array.from(
    new Map(alerts.map((a) => [a.id, a])).values()
  );

  // Compute deterministic risk score (0-100)
  const highAlerts = uniqueAlerts.filter((a) => a.severity === 'high').length;
  const modAlerts = uniqueAlerts.filter((a) => a.severity === 'moderate').length;
  const lowAlerts = uniqueAlerts.filter((a) => a.severity === 'low').length;

  const alertPoints = Math.min(45, highAlerts * 15 + modAlerts * 8 + lowAlerts * 4);
  if (alertPoints > 0) {
    breakdown.push({
      label: 'Interactions & Contraindications',
      points: alertPoints,
      detail: `${highAlerts} high-priority, ${modAlerts} moderate, ${lowAlerts} low alerts`,
    });
  }

  const dupPoints = Math.min(18, duplicates.length * 10);
  if (dupPoints > 0) {
    breakdown.push({
      label: 'Duplicate Therapy Overlap',
      points: dupPoints,
      detail: `${duplicates.length} therapeutic overlap${duplicates.length === 1 ? '' : 's'} detected`,
    });
  }

  const agePoints =
    intake.ageGroup === '65+' ? 10 : intake.ageGroup === 'under-18' ? 8 : intake.ageGroup === '45-64' ? 4 : 0;
  if (agePoints > 0) {
    breakdown.push({
      label: 'Age Vulnerability Factor',
      points: agePoints,
      detail:
        intake.ageGroup === '65+'
          ? 'Older adult (65+) clearance & fall sensitivity'
          : intake.ageGroup === 'under-18'
          ? 'Pediatric (<18) dosing sensitivity'
          : 'Middle-aged baseline adjustment',
    });
  }

  const burdenPoints = (intake.symptomBurden - 1) * 4;
  if (burdenPoints > 0) {
    breakdown.push({
      label: 'Daily Symptom Burden',
      points: burdenPoints,
      detail: `Rated ${intake.symptomBurden}/5 on daily side-effect burden scale`,
    });
  }

  const rawScore = medCountPoints + alertPoints + dupPoints + agePoints + burdenPoints;
  const riskScore = Math.max(5, Math.min(100, rawScore));

  let riskLevel: RiskLevel = 'Low';
  if (riskScore >= 65 || highAlerts >= 2) {
    riskLevel = 'High';
  } else if (riskScore >= 35 || highAlerts === 1 || duplicates.length >= 1) {
    riskLevel = 'Moderate';
  }

  // Sort alerts high -> moderate -> low
  const severityOrder: Record<AlertSeverity, number> = {
    high: 0,
    moderate: 1,
    low: 2,
  };
  uniqueAlerts.sort((a, b) => severityOrder[a.severity] - severityOrder[b.severity]);

  return {
    riskScore,
    riskLevel,
    medicationCount: cleanedMeds.length,
    duplicates,
    alerts: uniqueAlerts,
    scoreBreakdown: breakdown,
    recognizedMedications: recognized.map((r) => ({
      input: r.input,
      canonicalName: r.profile.canonicalName,
      drugClass: r.profile.drugClass,
      isSupplement: r.profile.isSupplement,
    })),
    unrecognizedMedications,
  };
}

export function buildDailyScheduleFromIntake(
  intake: PatientIntake
): DailyRoutineSchedule {
  const morning: ScheduleSlotItem[] = [];
  const afternoon: ScheduleSlotItem[] = [];
  const eveningNight: ScheduleSlotItem[] = [];

  for (const rawMed of intake.medications) {
    const trimmed = rawMed.trim();
    if (!trimmed) continue;
    const profile = matchDrugProfile(trimmed);

    if (!profile) {
      morning.push({
        medication: trimmed,
        timingNote: 'Verify optimal time of day and food pairing with your pharmacist.',
        withFood: 'Flexible',
      });
      continue;
    }

    const item: ScheduleSlotItem = {
      medication: trimmed,
      timingNote: profile.timingNote,
      withFood: profile.withFood,
    };

    if (profile.defaultSlot === 'morning') {
      morning.push(item);
    } else if (profile.defaultSlot === 'afternoon') {
      afternoon.push(item);
    } else {
      eveningNight.push(item);
    }
  }

  return { morning, afternoon, eveningNight };
}

export function generateDeterministicBrief(
  intake: PatientIntake,
  evaluation: RiskEvaluation,
  focusArea: FocusArea,
  fallbackReason?: string
): ClinicalBrief {
  const focusTitles: Record<FocusArea, string> = {
    interaction_risks: 'Focused Guidance: Interaction & Overlap Mitigation',
    timing_food_rules: 'Focused Guidance: Daily Timing, Spacing & Food Rules',
    side_effect_monitoring: 'Focused Guidance: Symptom & Organ Safety Monitoring',
  };

  const conditionLabels = intake.conditions.map((c) => {
    switch (c) {
      case 'hypertension':
        return 'Hypertension';
      case 'diabetes':
        return 'Diabetes';
      case 'kidney_impairment':
        return 'Kidney Impairment';
      case 'acidity_gastritis':
        return 'Acidity / Gastritis';
    }
  });

  const condText =
    conditionLabels.length > 0
      ? ` alongside ${conditionLabels.join(', ')}`
      : '';

  const plainLanguageSummary = `This regimen includes ${evaluation.medicationCount} active product${
    evaluation.medicationCount === 1 ? '' : 's'
  }${condText}, resulting in a ${evaluation.riskLevel} polypharmacy risk profile (${
    evaluation.riskScore
  }/100). ${
    evaluation.duplicates.length > 0
      ? `We flagged ${evaluation.duplicates.length} duplicate therapy overlap${
          evaluation.duplicates.length === 1 ? '' : 's'
        } and `
      : ''
  }${evaluation.alerts.length} clinical safety alert${
    evaluation.alerts.length === 1 ? '' : 's'
  } were identified for review with your doctor or pharmacist. Do not abruptly stop any prescribed medication; use the checklist below to guide a safe medication review.`;

  const focusedPoints: ClinicalBrief['focusedGuidancePoints'] = [];

  if (focusArea === 'interaction_risks') {
    for (const alert of evaluation.alerts.slice(0, 4)) {
      focusedPoints.push({
        heading: alert.title,
        detail: `${alert.mechanism} Next step: ${alert.guidance}`,
        priority: alert.severity === 'high' ? 'High' : alert.severity === 'moderate' ? 'Moderate' : 'Routine',
      });
    }
    if (focusedPoints.length === 0) {
      focusedPoints.push({
        heading: 'No Major Known Interactions Detected',
        detail:
          'Among recognized items in your list, no high-severity drug-drug or supplement overlaps were triggered. Continue confirming new OTC items or supplements with your pharmacist.',
        priority: 'Routine',
      });
    }
  } else if (focusArea === 'timing_food_rules') {
    focusedPoints.push({
      heading: 'Separate Competing Minerals & Thyroid / Acid Meds',
      detail:
        'If taking levothyroxine, take it first on an empty stomach with plain water (30–60 min before breakfast) and separate calcium or iron supplements by at least 4 hours.',
      priority: evaluation.alerts.some((a) => a.id === 'alert-thyroid-spacing') ? 'High' : 'Moderate',
    });
    focusedPoints.push({
      heading: 'Pair Stomach-Sensitive Medications with Meals',
      detail:
        'Take metformin, NSAIDs (if clinician-approved), and fatty-acid/herbal supplements with meals to reduce nausea and gastric irritation.',
      priority: intake.conditions.includes('acidity_gastritis') ? 'High' : 'Routine',
    });
    focusedPoints.push({
      heading: 'Keep Diuretics Early & Anticoagulants Consistent',
      detail:
        'Loop diuretics like furosemide are best taken in the morning to avoid nighttime trips to the bathroom, while warfarin or daily blood-pressure pills need a consistent hour daily.',
      priority: 'Moderate',
    });
  } else {
    focusedPoints.push({
      heading: `Current Daily Symptom Burden: ${intake.symptomBurden} / 5`,
      detail:
        intake.symptomBurden >= 3
          ? 'Because you reported moderate-to-severe daily symptoms, track the exact time symptoms appear relative to your morning or evening doses and share this log at your next visit.'
          : 'Maintain a brief weekly log of energy, digestion, blood pressure, and any new bruising to catch subtle side effects early.',
      priority: intake.symptomBurden >= 4 ? 'High' : 'Moderate',
    });
    for (const alert of evaluation.alerts.slice(0, 3)) {
      focusedPoints.push({
        heading: `Monitor for: ${alert.title}`,
        detail: alert.guidance,
        priority: alert.severity === 'high' ? 'High' : 'Moderate',
      });
    }
  }

  const redFlags = new Set<string>([
    'Chest pain, pressure, shortness of breath, or sudden swelling in legs/face',
    'Severe dizziness, fainting, or confusion upon standing',
  ]);

  if (
    evaluation.alerts.some((a) => a.title.toLowerCase().includes('bleed')) ||
    evaluation.recognizedMedications.some((m) =>
      ['Warfarin', 'Apixaban', 'Clopidogrel', 'Aspirin', 'Ibuprofen', 'Naproxen'].includes(
        m.canonicalName
      )
    )
  ) {
    redFlags.add(
      'Black/tarry stools, coughing or vomiting blood/coffee-ground material, or prolonged bleeding/new widespread bruising'
    );
  }
  if (
    intake.conditions.includes('kidney_impairment') ||
    evaluation.alerts.some((a) => a.title.toLowerCase().includes('kidney'))
  ) {
    redFlags.add(
      'Noticeable drop in urination, sudden ankle/foot swelling, or persistent nausea/flank discomfort'
    );
  }
  if (
    evaluation.recognizedMedications.some((m) =>
      m.canonicalName.includes('Acetaminophen') || m.canonicalName.includes('Cold & Flu')
    )
  ) {
    redFlags.add(
      'Yellowing of skin or eyes, dark urine, or upper-right abdominal pain (possible liver strain)'
    );
  }
  if (intake.conditions.includes('diabetes')) {
    redFlags.add(
      'Shakiness, cold sweats, rapid heartbeat, or blood sugar dropping below 70 mg/dL'
    );
  }

  const questions: string[] = [
    'Can we review my complete list of prescriptions, OTC painkillers, and supplements to remove any duplicates or non-essential items?',
  ];
  for (const alert of evaluation.alerts.slice(0, 3)) {
    questions.push(
      `Regarding "${alert.title}" (${alert.involvedItems.join(' + ')}): is this combination still necessary, or is there a safer alternative or spacing schedule?`
    );
  }
  if (intake.conditions.includes('kidney_impairment')) {
    questions.push(
      'When were my kidney function (eGFR / creatinine) and electrolytes last checked, and do any doses need renal adjustment?'
    );
  }
  if (intake.notes.trim()) {
    questions.push(
      `Could my noted concern ("${intake.notes.trim().slice(0, 90)}${
        intake.notes.trim().length > 90 ? '...' : ''
      }") be a medication side effect?`
    );
  }
  questions.push(
    'Which exact symptoms should prompt me to call your clinic versus seek urgent care?'
  );

  return {
    plainLanguageSummary,
    focusedGuidanceTitle: focusTitles[focusArea],
    focusedGuidancePoints: focusedPoints,
    dailySchedule: buildDailyScheduleFromIntake(intake),
    redFlagWarnings: Array.from(redFlags),
    clinicianQuestions: questions,
    safetyDisclaimer: CLINICAL_DISCLAIMER,
    generatedBy: 'rule-based-fallback',
    fallbackReason,
    generatedAt: new Date().toISOString(),
  };
}
