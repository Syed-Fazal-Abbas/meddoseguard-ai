import { NextRequest, NextResponse } from "next/server";

const CANDIDATE_MODELS = Array.from(
  new Set(
    [
      process.env.OPENROUTER_MODEL?.trim(),
      "google/gemma-3-27b-it",
    ].filter((m): m is string => Boolean(m))
  )
);

export async function POST(req: NextRequest) {
  try {
    const apiKey = process.env.OPENROUTER_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "OPENROUTER_API_KEY is not configured in .env" },
        { status: 500 }
      );
    }

    const contentType = req.headers.get("content-type") || "";

    let dataUrl = "";
    let notes = "";
    let selectedTests: string[] = [];
    let age = "";
    let gender = "";
    let diseases: string[] = [];
    let medicines: string[] = [];

    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      const fileEntry =
        formData.get("reportImageDataUrl") ||
        formData.get("file") ||
        formData.get("image") ||
        formData.get("photo") ||
        formData.get("reportImage");

      notes = String(
        formData.get("reportNotes") || formData.get("notes") || ""
      );

      if (
        fileEntry &&
        typeof fileEntry === "object" &&
        "arrayBuffer" in fileEntry
      ) {
        const fileObj = fileEntry as File;
        const mime = fileObj.type || "image/png";
        const buffer = Buffer.from(await fileObj.arrayBuffer());
        dataUrl = `data:${mime};base64,${buffer.toString("base64")}`;
      } else if (typeof fileEntry === "string" && fileEntry.trim()) {
        dataUrl = fileEntry.startsWith("data:")
          ? fileEntry
          : `data:image/png;base64,${fileEntry}`;
      }
    } else {
      const body = await req.json();
      const rawImage =
        body?.reportImageDataUrl ||
        body?.imageBase64 ||
        body?.image ||
        body?.base64 ||
        body?.reportImage ||
        body?.file ||
        body?.dataUrl ||
        "";

      notes = body?.reportNotes || body?.notes || "";
      selectedTests = Array.isArray(body?.selectedTests)
        ? body.selectedTests
        : Array.isArray(body?.selectedCategories)
        ? body.selectedCategories
        : [];
      age = body?.age ? String(body.age) : "";
      gender = body?.gender ? String(body.gender) : "";
      diseases = Array.isArray(body?.diseases) ? body.diseases : [];
      medicines = Array.isArray(body?.medicines) ? body.medicines : [];

      if (typeof rawImage === "string" && rawImage.trim()) {
        dataUrl = rawImage.startsWith("data:")
          ? rawImage
          : `data:image/png;base64,${rawImage}`;
      }
    }

    if (!dataUrl) {
      return NextResponse.json(
        {
          error:
            "Could not read report image from request. Please re-select the image and try again.",
        },
        { status: 400 }
      );
    }

    const prompt = [
      "You are a clinical report and chart assistant for MedDoseGuard.",
      "Analyze the uploaded report/chart image along with the patient context and notes.",
      age || gender
        ? `Patient profile: ${[age ? `Age ${age}` : "", gender]
            .filter(Boolean)
            .join(", ")}.`
        : "",
      diseases.length > 0 ? `Known conditions: ${diseases.join(", ")}.` : "",
      medicines.length > 0
        ? `Current medicines: ${medicines.join(", ")}.`
        : "",
      selectedTests.length > 0
        ? `Selected tests/categories: ${selectedTests.join(", ")}.`
        : "",
      notes ? `Report notes: ${notes}` : "",
      "Provide a clear, structured summary of visible metrics/chart findings, potential risk flags or items to verify, and a brief reminder that this is decision support rather than a medical diagnosis.",
    ]
      .filter(Boolean)
      .join("\n");

    const failures: Array<{ model: string; status: number; error: unknown }> =
      [];

    for (const model of CANDIDATE_MODELS) {
      const openRouterRes = await fetch(
        "https://openrouter.ai/api/v1/chat/completions",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json",
            "HTTP-Referer": "http://localhost:3000",
            "X-Title": "MedDoseGuard",
          },
          body: JSON.stringify({
            model,
            messages: [
              {
                role: "user",
                content: [
                  { type: "text", text: prompt },
                  {
                    type: "image_url",
                    image_url: {
                      url: dataUrl,
                    },
                  },
                ],
              },
            ],
          }),
        }
      );

      const data = await openRouterRes.json();

      if (openRouterRes.ok) {
        const rawContent = data?.choices?.[0]?.message?.content;
        const analysisText =
          typeof rawContent === "string"
            ? rawContent.trim()
            : Array.isArray(rawContent)
            ? rawContent
                .map((item: { text?: string }) => item?.text || "")
                .join("")
                .trim()
            : "No analysis text returned by model.";

        return NextResponse.json({
          success: true,
          model,
          analysis: analysisText,
          summary: analysisText,
          result: analysisText,
        });
      }

      failures.push({
        model,
        status: openRouterRes.status || 502,
        error: data?.error || data,
      });
    }

    const lastFailure = failures[failures.length - 1];
    return NextResponse.json(
      {
        error: `OpenRouter request failed: ${JSON.stringify(
          lastFailure?.error || failures
        )}`,
        failures,
      },
      { status: lastFailure?.status || 502 }
    );
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Unexpected server error";
    return NextResponse.json(
      { error: `Server error while analyzing report: ${message}` },
      { status: 500 }
    );
  }
}