import { NextRequest, NextResponse } from "next/server";

const EXTERNAL_API_BASE =
  process.env.NEXT_PUBLIC_CREDBUZZ_API_URL || "https://api.dopamyn.fun";

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10MB
const SUPPORTED_FILE_MIME_TYPES = new Set([
  "image/png",
  "image/jpg",
  "image/jpeg",
  "image/gif",
  "image/webp",
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
]);

export async function POST(request: NextRequest) {
  try {
    const incomingFormData = await request.formData();
    const file = incomingFormData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { success: false, error: "file is required" },
        { status: 400 },
      );
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      return NextResponse.json(
        { success: false, error: "File size must be 10MB or less" },
        { status: 400 },
      );
    }

    if (!SUPPORTED_FILE_MIME_TYPES.has(file.type)) {
      return NextResponse.json(
        { success: false, error: "Unsupported file type" },
        { status: 400 },
      );
    }

    const forwardFormData = new FormData();
    forwardFormData.append("file", file);
    console.log("forwardFormData", forwardFormData);
    const authHeader = request.headers.get("authorization");
    const headers: Record<string, string> = {
      Accept: "application/json",
    };
    if (authHeader) {
      headers.Authorization = authHeader;
    }

    const response = await fetch(
      `${EXTERNAL_API_BASE}/quests/verification/custom-task/upload-file`,
      {
        method: "POST",
        headers,
        body: forwardFormData,
        signal: AbortSignal.timeout(60000),
      },
    );

    const responseText = await response.text();
    const data =
      responseText.trim().length > 0
        ? JSON.parse(responseText)
        : { success: response.ok };
    console.log("data", data)
    return NextResponse.json(data, { status: response.status });
  } catch (error) {
    console.error("Custom task upload proxy error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to upload file" },
      { status: 500 },
    );
  }
}
