import { NextRequest, NextResponse } from "next/server";

interface AnalyzeReportBody {
  reportImageDataUrl?: string;
  reportNotes?: string;
  selectedTests?: string[];
  diseases?: string[];
  medicines?: string[];
  age?: number | "";
  gender?: string;
}

const FREE_VISION_MODELS = [
  "qwen/qwen2.5-vl-32b-instruct:free",
  "qwen/qwen2.5-vl-72b-instruct:free",
  "google/gemma-3-12b-it:free",
  "google/gemma-3-4b-it:free",
  "mistralai/mistral-small-3.1-24b-instruct:free",
];

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as AnalyzeReportBody;
    const {
      reportImageDataUrl,
      reportNotes = "",
      selectedTests = [],
      diseases = [],
      medicines = [],
      age = "",
      gender = "",
    } = body;

    if (!reportImageDataUrl) {
      return NextResponse.json(
        { error: "Report picture is required for image analysis." },
        { status: 400 }
      );
    }

    const apiKey = process.env.OPENROUTER_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "OPENROUTER_API_KEY is missing in .env file." },
        { status: 500 }
      );
    }

    const envModel = process.env.OPENROUTER_MODEL?.trim();
    const candidateModels = Array.from(
      new Set(
        [
          envModel,
          ...FREE_VISION_MODELS,
        ].filter((m): m is string => Boolean(m))
      )
    );

    const prompt = `
You are a clinical decision-support assistant reviewing a patient's uploaded lab/medical report image.
Patient context:
- Age: ${age || "Not provided"}
- Gender: ${gender || "Not provided"}
- Known conditions: ${diseases.length ? diseases.join(", ") : "None listed"}
- Current medicines: ${medicines.length ? medicines.join(", ") : "None listed"}
- Selected tests: ${selectedTests.length ? selectedTests.join(", ") : "None"}
- User notes: ${reportNotes || "None"}

Tasks:
1. Read visible lab test names, values, units, and out-of-range flags from the report image carefully.
2. Provide a concise, clear clinical summary for the patient.
3. Identify any organ-specific risk flags mapped strictly to one of: "heart", "stomach", "liver", or "kidney".

Return ONLY valid JSON in this exact shape:
{
  "summary": "Short clear summary of key findings from the report image",
  "extractedValues": ["e.g. eGFR: 52 mL/min", "e.g. Creatinine: 1.5 mg/dL"],
  "alerts": [
    {
      "organ": "kidney",
      "title": "Short alert title",
      "medication": "Relevant medicine if applicable or empty string",
      "severity": "HIGH",
      "message": "Clear patient-friendly explanation and doctor review advice"
    }
  ]
}
`.trim();

    let lastErrorText = "";

    for (const model of candidateModels) {
      const orRes = await fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
          "HTTP-Referer": "http://localhost:3000",
          "X-Title": "MedDoseGuard AI",
        },
        body: JSON.stringify({
          model,
          temperature: 0.2,
          messages: [
            {
              role: "user",
              content: [
                { type: "text", text: prompt },
                {
                  type: "image_url",
                  image_url: {
                    url: reportImageDataUrl,
                  },
                },
              ],
            },
          ],
        }),
      });

      if (!orRes.ok) {
        lastErrorText = `[${model}] ${await orRes.text()}`;
        continue;
      }

      const orJson = await orRes.json();
      const rawContent = orJson?.choices?.[0]?.message?.content;

      const rawText =
        typeof rawContent === "string"
          ? rawContent
          : Array.isArray(rawContent)
          ? rawContent
              .map((part: { text?: string }) => part?.text ?? "")
              .join("")
          : "";

      if (!rawText.trim()) {
        lastErrorText = `[${model}] Empty response content`;
        continue;
      }

      const cleanedJson = rawText
        .replace(/^```json\s*/i, "")
        .replace(/^```\s*/i, "")
        .replace(/```$/i, "")
        .trim();

      let parsed: {
        summary?: string;
        extractedValues?: string[];
        alerts?: Array<{
          organ?: string;
          title?: string;
          medication?: string;
          severity?: string;
          message?: string;
        }>;
      } = {};

      try {
        parsed = JSON.parse(cleanedJson);
      } catch {
        parsed = {
          summary: rawText,
          extractedValues: [],
          alerts: [],
        };
      }

      return NextResponse.json({
        modelUsed: model,
        summary: parsed.summary || "",
        extractedValues: Array.isArray(parsed.extractedValues)
          ? parsed.extractedValues
          : [],
        alerts: Array.isArray(parsed.alerts) ? parsed.alerts : [],
      });
    }

    return NextResponse.json(
      {
        error: "All free OpenRouter vision models failed or are unavailable.",
        details: lastErrorText,
      },
      { status: 502 }
    );
  } catch (err) {
    return NextResponse.json(
      {
        error: "Failed to analyze report image.",
        details: err instanceof Error ? err.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}