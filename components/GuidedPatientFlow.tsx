"use client";

import React, { useMemo, useState } from "react";
import ClinicalDashboardView from "./ClinicalDashboardView";
import { EngineAlertItem } from "./OrganCardsSection";
import { evaluatePolypharmacyRisk } from "@/lib/clinical-engine";
import { AgeGroup, ConditionId } from "@/lib/types";
import AiReportConceptNotice from "./AiReportConceptNotice";

export interface GuidedIntakePayload {
  patientName: string;
  age: number | "";
  gender: string;
  diseases: string[];
  reportsAndTests: {
    hasReports: boolean;
    selectedTests: string[];
    reportNotes: string;
    reportFileName?: string;
    reportImageDataUrl?: string;
    aiSummary?: string;
    aiExtractedValues?: string[];
  };
  medicines: string[];
}

interface GuidedPatientFlowProps {
  onCompleteIntake?: (payload: GuidedIntakePayload) => void;
  onJumpToRiskEvaluation?: (payload: GuidedIntakePayload) => void;
}

const COMMON_DISEASES = [
  "Hypertension (High BP)",
  "Diabetes",
  "Kidney Impairment",
  "Acidity / Gastritis",
  "Heart / Cardio Issue",
  "Thyroid Disorder",
];

const COMMON_TESTS = [
  "Blood Pressure (BP) Reading",
  "HbA1c / Blood Sugar",
  "Kidney Function (eGFR / Creatinine)",
  "Liver Function (LFT)",
  "CBC / Hemoglobin",
  "Lipid Profile (Cholesterol)",
];

const SUGGESTED_MEDICINES = [
  "Lisinopril 10mg",
  "Amlodipine 5mg",
  "Metformin 500mg",
  "Atorvastatin 20mg",
  "Omeprazole 20mg",
  "Aspirin 75mg",
];

const GENDER_OPTIONS = ["Male", "Female", "Other"];

const CONDITION_IDS: Record<string, ConditionId | undefined> = {
  "Hypertension (High BP)": "hypertension",
  Diabetes: "diabetes",
  "Kidney Impairment": "kidney_impairment",
  "Acidity / Gastritis": "acidity_gastritis",
};

function getAgeGroup(age: number | ""): AgeGroup {
  if (age === "") return "45-64";
  if (age < 18) return "under-18";
  if (age <= 44) return "18-44";
  if (age <= 64) return "45-64";
  return "65+";
}

const CARD_3D =
  "rounded-3xl border border-white/85 bg-gradient-to-br from-[#f8faf8] to-[#e9efe9] p-6 space-y-4 shadow-[0_6px_0_#c2cfc5,0_20px_35px_-14px_rgba(20,40,25,0.22)]";

export default function GuidedPatientFlow({
  onCompleteIntake,
  onJumpToRiskEvaluation,
}: GuidedPatientFlowProps) {
  const [step, setStep] = useState<number>(1);

  const [patientName, setPatientName] = useState<string>("");
  const [age, setAge] = useState<number | "">("");
  const [gender, setGender] = useState<string>("");

  const [selectedDiseases, setSelectedDiseases] = useState<string[]>([]);
  const [customDisease, setCustomDisease] = useState<string>("");

  const [hasReports, setHasReports] = useState<boolean>(true);
  const [selectedTests, setSelectedTests] = useState<string[]>([]);
  const [reportNotes, setReportNotes] = useState<string>("");
  const [reportFileName, setReportFileName] = useState<string>("");
  const [reportImageDataUrl, setReportImageDataUrl] = useState<string>("");

  const [aiSummary] = useState<string>("");
  const [aiExtractedValues] = useState<string[]>([]);
  const [aiImageAlerts] = useState<EngineAlertItem[]>([]);

  const [medicines, setMedicines] = useState<string[]>([]);
  const [customMedicine, setCustomMedicine] = useState<string>("");

  const [errorMsg, setErrorMsg] = useState<string>("");

  const toggleItem = (
    item: string,
    list: string[],
    setter: React.Dispatch<React.SetStateAction<string[]>>
  ) => {
    if (list.includes(item)) {
      setter(list.filter((x) => x !== item));
    } else {
      setter([...list, item]);
    }
  };

  const addCustomDisease = () => {
    const clean = customDisease.trim();
    if (!clean) return;
    if (!selectedDiseases.includes(clean)) {
      setSelectedDiseases([...selectedDiseases, clean]);
    }
    setCustomDisease("");
  };

  const addMedicine = (medName: string) => {
    const clean = medName.trim();
    if (!clean) return;
    if (!medicines.includes(clean)) {
      setMedicines([...medicines, clean]);
    }
    setCustomMedicine("");
    setErrorMsg("");
  };

  const removeMedicine = (medName: string) => {
    setMedicines(medicines.filter((m) => m !== medName));
  };

  const handleReportFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) {
      setReportFileName("");
      setReportImageDataUrl("");
      return;
    }

    setReportFileName(file.name);
    setErrorMsg("");

    if (file.type.startsWith("image/")) {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === "string") {
          setReportImageDataUrl(reader.result);
        }
      };
      reader.readAsDataURL(file);
    } else {
      setReportImageDataUrl("");
    }
  };

  const buildPayload = (): GuidedIntakePayload => ({
    patientName: patientName.trim() || "Patient",
    age,
    gender,
    diseases: selectedDiseases,
    reportsAndTests: {
      hasReports,
      selectedTests,
      reportNotes: reportNotes.trim(),
      reportFileName: reportFileName || undefined,
      reportImageDataUrl: reportImageDataUrl || undefined,
      aiSummary: aiSummary || undefined,
      aiExtractedValues: aiExtractedValues.length ? aiExtractedValues : undefined,
    },
    medicines,
  });

  const evaluation = useMemo(
    () =>
      evaluatePolypharmacyRisk({
        ageGroup: getAgeGroup(age),
        conditions: selectedDiseases.flatMap((d) => {
          const id = CONDITION_IDS[d];
          return id ? [id] : [];
        }),
        medications: medicines,
        symptomBurden: 2,
        notes: [
          reportNotes.trim(),
          aiSummary.trim(),
          aiExtractedValues.length
            ? `AI Values: ${aiExtractedValues.join(", ")}`
            : "",
          selectedTests.length ? `Tests: ${selectedTests.join(", ")}` : "",
        ]
          .filter(Boolean)
          .join(" | "),
      }),
    [
      age,
      selectedDiseases,
      medicines,
      reportNotes,
      aiSummary,
      aiExtractedValues,
      selectedTests,
    ]
  );

  const formattedAlerts: EngineAlertItem[] = useMemo(() => {
    const reportContextNote = reportImageDataUrl
      ? ` Report picture (${reportFileName || "attached"}) included for context.`
      : "";

    const evalObj = evaluation as unknown as {
      alerts?: Array<Record<string, unknown>>;
    };
    const rawList = Array.isArray(evalObj?.alerts) ? evalObj.alerts : [];

    let engineAlerts: EngineAlertItem[] = [];

    if (rawList.length > 0) {
      engineAlerts = rawList.map((item, idx) => {
        const title =
          typeof item.title === "string"
            ? item.title
            : typeof item.label === "string"
            ? item.label
            : "Clinical Alert";
        const baseMessage =
          typeof item.message === "string"
            ? item.message
            : typeof item.description === "string"
            ? item.description
            : typeof item.recommendation === "string"
            ? item.recommendation
            : "Review clinical parameters with your doctor.";
        const severity =
          typeof item.severity === "string" ? item.severity : "MODERATE";

        const kidneyMed = medicines.find(
          (m) =>
            m.toLowerCase().includes("metformin") ||
            m.toLowerCase().includes("lisinopril")
        );

        const medication =
          typeof item.medication === "string"
            ? item.medication
            : `${title} ${baseMessage}`.toLowerCase().includes("kidney")
            ? kidneyMed || "Metformin 500mg"
            : medicines[0] || undefined;

        return {
          id: typeof item.id === "string" ? item.id : `alert-${idx}`,
          organ: typeof item.organ === "string" ? item.organ : undefined,
          title,
          medication,
          severity,
          message: `${baseMessage}${reportContextNote}`,
        };
      });
    } else {
      const hasKidney =
        selectedDiseases.some((d) => d.toLowerCase().includes("kidney")) ||
        medicines.some((m) => m.toLowerCase().includes("metformin"));

      if (hasKidney) {
        engineAlerts = [
          {
            id: "kidney-review",
            organ: "kidney",
            title: "Kidney Function Review Needed",
            medication:
              medicines.find((m) => m.toLowerCase().includes("metformin")) ||
              "Metformin 500mg",
            severity: "MODERATE",
            message: `Confirm your latest eGFR lab value and sick-day rules with your prescribing doctor.${reportContextNote}`,
          },
        ];
      }
    }

    return [...aiImageAlerts, ...engineAlerts];
  }, [
    evaluation,
    medicines,
    selectedDiseases,
    reportImageDataUrl,
    reportFileName,
    aiImageAlerts,
  ]);

  const completionPct = Math.round((step / 4) * 100);

  const handleNext = () => {
    setErrorMsg("");

    if (step === 1) {
      if (!patientName.trim()) {
        setErrorMsg("Please enter your name.");
        return;
      }
      if (age === "" || Number(age) <= 0 || Number(age) > 120) {
        setErrorMsg("Please enter a valid age (1 to 120).");
        return;
      }
      if (!gender) {
        setErrorMsg("Please select your gender.");
        return;
      }
      setStep(2);
      return;
    }

    if (step === 2) {
      setStep(3);
      return;
    }

    if (step === 3) {
      setStep(4);
      return;
    }

    if (step === 4) {
      if (medicines.length === 0) {
        setErrorMsg("Please add at least one medicine.");
        return;
      }
      onCompleteIntake?.(buildPayload());
      setStep(5);
    }
  };

  const handleBack = () => {
    setErrorMsg("");
    if (step > 1) setStep(step - 1);
  };

  const displayName = patientName.trim() || "Patient";

  return (
    <div className="space-y-4">
      <div className="rounded-3xl border border-white/80 bg-[#edf2ee] px-5 py-4 shadow-2xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="inline-block h-2 w-2 rounded-full bg-[#3d6b4f]" />
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#3d6b4f]">
                Step {Math.min(step, 4)} of 4 • Guided Intake
              </p>
            </div>
            <h2 className="mt-0.5 text-base font-bold text-[#1a2318]">
              {step === 1 && "1. Name, Age & Gender"}
              {step === 2 && "2. Diseases & Conditions"}
              {step === 3 && "3. Tests & Reports"}
              {step === 4 && "4. Medicines"}
              {step === 5 && `${displayName} — 3D Clinical Overview`}
            </h2>
          </div>

          <div className="flex items-center gap-1.5">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                disabled={n > step}
                onClick={() => {
                  setErrorMsg("");
                  setStep(n);
                }}
                className={`h-7 w-7 rounded-full text-xs font-bold transition ${
                  step === n
                    ? "bg-[#1f3d2c] text-[#c8e6a8] shadow-xs"
                    : n < step
                    ? "bg-[#dce7df] text-[#1f3d2c]"
                    : "bg-white/70 text-[#7d8d82]"
                }`}
              >
                {n}
              </button>
            ))}
          </div>
        </div>

        {step < 5 && (
          <div className="space-y-1">
            <div className="flex justify-between text-[10px] font-semibold text-[#4a5a4e]">
              <span>Intake Progress</span>
              <span>{completionPct}%</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-[#dce5de]">
              <div
                style={{ width: `${completionPct}%` }}
                className="h-full rounded-full bg-gradient-to-r from-[#3d6b4f] to-[#1f3d2c] transition-all duration-300"
              />
            </div>
          </div>
        )}
      </div>

      {step === 1 && (
        <div className={CARD_3D}>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#1a2318]">
              Name
            </label>
            <input
              type="text"
              placeholder="Enter name"
              value={patientName}
              onChange={(e) => {
                setPatientName(e.target.value);
                if (errorMsg) setErrorMsg("");
              }}
              className="w-full max-w-md rounded-xl border border-[#cfd9d2] bg-white px-4 py-2.5 text-sm text-[#1a2318] outline-none focus:border-[#1f3d2c]"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#1a2318]">
              Age
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="number"
                min={1}
                max={120}
                placeholder="Enter age"
                value={age}
                onChange={(e) => {
                  setAge(e.target.value === "" ? "" : Number(e.target.value));
                  if (errorMsg) setErrorMsg("");
                }}
                className="w-40 rounded-xl border border-[#cfd9d2] bg-white px-4 py-2.5 text-sm text-[#1a2318] outline-none focus:border-[#1f3d2c]"
              />
              {[25, 45, 58, 70].map((presetAge) => (
                <button
                  key={presetAge}
                  type="button"
                  onClick={() => {
                    setAge(presetAge);
                    if (errorMsg) setErrorMsg("");
                  }}
                  className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                    age === presetAge
                      ? "border-[#1f3d2c] bg-[#1f3d2c] text-[#c8e6a8]"
                      : "border-[#cfd9d2] bg-white text-[#4a5a4e] hover:bg-[#edf3ee]"
                  }`}
                >
                  {presetAge} yrs
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#1a2318]">
              Gender
            </label>
            <div className="flex flex-wrap items-center gap-2">
              {GENDER_OPTIONS.map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => {
                    setGender(option);
                    if (errorMsg) setErrorMsg("");
                  }}
                  className={`rounded-xl border px-4 py-2 text-xs font-semibold transition ${
                    gender === option
                      ? "border-[#1f3d2c] bg-[#1f3d2c] text-[#c8e6a8]"
                      : "border-[#cfd9d2] bg-white text-[#4a5a4e] hover:bg-[#edf3ee]"
                  }`}
                >
                  {option}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className={CARD_3D}>
          <div className="flex flex-wrap gap-2">
            {COMMON_DISEASES.map((disease) => {
              const active = selectedDiseases.includes(disease);
              return (
                <button
                  key={disease}
                  type="button"
                  onClick={() =>
                    toggleItem(disease, selectedDiseases, setSelectedDiseases)
                  }
                  className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                    active
                      ? "border-[#1f3d2c] bg-[#1f3d2c] text-[#c8e6a8]"
                      : "border-[#cfd9d2] bg-white text-[#1a2318] hover:bg-[#edf3ee]"
                  }`}
                >
                  {active ? "✓ " : "+ "}
                  {disease}
                </button>
              );
            })}
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              placeholder="Other disease..."
              value={customDisease}
              onChange={(e) => setCustomDisease(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addCustomDisease();
                }
              }}
              className="flex-1 rounded-xl border border-[#cfd9d2] bg-white px-4 py-2 text-sm text-[#1a2318] outline-none focus:border-[#1f3d2c]"
            />
            <button
              type="button"
              onClick={addCustomDisease}
              className="rounded-xl bg-[#1f3d2c] px-4 py-2 text-xs font-semibold text-[#c8e6a8] shadow-[0_3px_0_#12241a] hover:bg-[#172e21]"
            >
              Add
            </button>
          </div>
        </div>
      )}

      {step === 3 && (
        <div className={CARD_3D}>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setHasReports(true)}
              className={`rounded-xl border px-4 py-2 text-xs font-semibold transition ${
                hasReports
                  ? "border-[#1f3d2c] bg-[#1f3d2c] text-[#c8e6a8]"
                  : "border-[#cfd9d2] bg-white text-[#4a5a4e]"
              }`}
            >
              Has Reports
            </button>
            <button
              type="button"
              onClick={() => {
                setHasReports(false);
                setSelectedTests([]);
                setReportNotes("");
                setReportFileName("");
                setReportImageDataUrl("");
              }}
              className={`rounded-xl border px-4 py-2 text-xs font-semibold transition ${
                !hasReports
                  ? "border-[#1f3d2c] bg-[#1f3d2c] text-[#c8e6a8]"
                  : "border-[#cfd9d2] bg-white text-[#4a5a4e]"
              }`}
            >
              No Reports
            </button>
          </div>

          {hasReports && (
            <>
              <div className="flex flex-wrap gap-2">
                {COMMON_TESTS.map((test) => {
                  const active = selectedTests.includes(test);
                  return (
                    <button
                      key={test}
                      type="button"
                      onClick={() =>
                        toggleItem(test, selectedTests, setSelectedTests)
                      }
                      className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                        active
                          ? "border-[#1f3d2c] bg-[#1f3d2c] text-[#c8e6a8]"
                          : "border-[#cfd9d2] bg-white text-[#1a2318] hover:bg-[#edf3ee]"
                      }`}
                    >
                      {active ? "✓ " : "+ "}
                      {test}
                    </button>
                  );
                })}
              </div>

              <div className="rounded-2xl border border-[#cfd9d2] bg-white/90 p-3.5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold text-[#1a2318]">
                      Report Picture / Lab Photo (Workflow Concept Preview)
                    </p>
                    <p className="text-[11px] text-[#55665a]">
                      You can preview a report picture here while reviewing the AI analysis concept and entering notes below.
                    </p>
                  </div>
                  {(reportImageDataUrl || reportFileName) && (
                    <button
                      type="button"
                      onClick={() => {
                        setReportFileName("");
                        setReportImageDataUrl("");
                      }}
                      className="rounded-lg border border-rose-300 bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-100"
                    >
                      Remove Picture
                    </button>
                  )}
                </div>

                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handleReportFileChange}
                  className="block w-full text-xs text-[#4a5a4e] file:mr-3 file:rounded-lg file:border-0 file:bg-[#1f3d2c] file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-[#c8e6a8] hover:file:bg-[#172e21]"
                />

                {reportImageDataUrl && (
                  <div className="mt-2">
                    <img
                      src={reportImageDataUrl}
                      alt="Uploaded medical report preview"
                      className="max-h-48 w-auto rounded-xl border border-[#cfd9d2] object-contain bg-slate-50"
                    />
                  </div>
                )}

                <AiReportConceptNotice
                  reportNotes={reportNotes}
                  onReportNotesChange={setReportNotes}
                  selectedTests={selectedTests}
                  onNext={handleNext}
                />
              </div>

              <textarea
                rows={2}
                placeholder="Report notes (e.g., eGFR 52, HbA1c 7.4%, BP 145/90)..."
                value={reportNotes}
                onChange={(e) => setReportNotes(e.target.value)}
                className="w-full rounded-xl border border-[#cfd9d2] bg-white p-3 text-sm text-[#1a2318] outline-none focus:border-[#1f3d2c]"
              />
            </>
          )}
        </div>
      )}

      {step === 4 && (
        <div className={CARD_3D}>
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="Enter medicine name..."
              value={customMedicine}
              onChange={(e) => {
                setCustomMedicine(e.target.value);
                if (errorMsg) setErrorMsg("");
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addMedicine(customMedicine);
                }
              }}
              className="flex-1 rounded-xl border border-[#cfd9d2] bg-white px-4 py-2 text-sm text-[#1a2318] outline-none focus:border-[#1f3d2c]"
            />
            <button
              type="button"
              onClick={() => addMedicine(customMedicine)}
              className="rounded-xl bg-[#1f3d2c] px-4 py-2 text-xs font-semibold text-[#c8e6a8] shadow-[0_3px_0_#12241a] hover:bg-[#172e21]"
            >
              Add
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            {SUGGESTED_MEDICINES.map((med) => (
              <button
                key={med}
                type="button"
                onClick={() => addMedicine(med)}
                className="rounded-full border border-[#cfd9d2] bg-white px-3 py-1 text-xs font-medium text-[#1a2318] hover:border-[#3d6b4f] hover:bg-[#edf3ee]"
              >
                + {med}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-2 rounded-2xl border border-[#d6e0d8] bg-white/80 p-3">
            {medicines.length === 0 ? (
              <span className="text-xs text-[#6d7d72]">No medicines added.</span>
            ) : (
              medicines.map((med) => (
                <span
                  key={med}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#e2efe6] px-3 py-1 text-xs font-semibold text-[#1f3d2c] ring-1 ring-[#b8cebf]"
                >
                  {med}
                  <button
                    type="button"
                    onClick={() => removeMedicine(med)}
                    className="font-bold hover:text-rose-600"
                  >
                    ×
                  </button>
                </span>
              ))
            )}
          </div>
        </div>
      )}

      {step === 5 && (
        <ClinicalDashboardView
          alerts={formattedAlerts}
          onBack={() => setStep(4)}
          onStartOver={() => {
            setStep(1);
            if (onJumpToRiskEvaluation) {
              onJumpToRiskEvaluation(buildPayload());
            }
          }}
        />
      )}

      {errorMsg && (
        <p className="text-xs font-semibold text-rose-600">{errorMsg}</p>
      )}

      {step < 5 && (
        <div className="flex items-center justify-between rounded-3xl border border-white/80 bg-[#edf2ee] px-5 py-3.5 shadow-2xs">
          <button
            type="button"
            onClick={handleBack}
            disabled={step === 1}
            className="rounded-xl border border-[#c9d4cc] bg-white px-4 py-2 text-xs font-semibold text-[#1a2318] transition hover:bg-[#f4f7f5] disabled:opacity-40"
          >
            ← Back
          </button>

          <button
            type="button"
            onClick={handleNext}
            className="rounded-xl bg-[#1f3d2c] px-5 py-2.5 text-xs font-semibold text-[#c8e6a8] shadow-[0_4px_0_#12241a] transition hover:bg-[#172e21] active:translate-y-1 active:shadow-none"
          >
            {step === 4 ? "Check Flags & Show 3D View →" : "Next →"}
          </button>
        </div>
      )}
    </div>
  );
}