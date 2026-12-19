import { NextResponse } from "next/server.js";

import { getHealthPayload } from "../../../lib/health-api.ts";
import { checkDatabaseHealth } from "../../../lib/supabase.ts";

export async function GET() {
  return NextResponse.json(await getHealthPayload(checkDatabaseHealth), { status: 200 });
}
