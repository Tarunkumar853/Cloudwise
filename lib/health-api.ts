import type { DatabaseHealthStatus } from "./supabase.ts";

export function createHealthResponse(database: DatabaseHealthStatus, now = new Date()) {
  return {
    success: true as const,
    status: "ok" as const,
    application: "CloudWise",
    timestamp: now.toISOString(),
    database: { status: database },
  };
}

/** Converts database connectivity into a safe health payload even when the check throws. */
export async function getHealthPayload(databaseHealthCheck: () => Promise<DatabaseHealthStatus>) {
  try {
    return createHealthResponse(await databaseHealthCheck());
  } catch {
    return createHealthResponse("unavailable");
  }
}
