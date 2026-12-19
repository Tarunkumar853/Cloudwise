import { NextResponse } from "next/server.js";

import { createEstimateResponse, EstimateValidationError } from "../../../lib/estimate-api.ts";

function errorResponse(status: number, code: string, message: string, issues?: string[]) {
  return NextResponse.json({ success: false, error: { code, message, ...(issues ? { issues } : {}) } }, { status });
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return errorResponse(400, "INVALID_JSON", "Request body must contain valid JSON.");
  }

  try {
    return NextResponse.json(createEstimateResponse(body), { status: 200 });
  } catch (error) {
    if (error instanceof EstimateValidationError) {
      return errorResponse(400, "VALIDATION_ERROR", error.message, error.issues);
    }
    return errorResponse(500, "INTERNAL_ERROR", "The estimate could not be calculated.");
  }
}

export function GET() {
  return errorResponse(405, "METHOD_NOT_ALLOWED", "Use POST for this endpoint.");
}
