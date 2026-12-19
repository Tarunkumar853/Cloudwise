import { createClient, type SupabaseClient } from "@supabase/supabase-js";

import type { SavedWorkload, WorkloadInput } from "@/lib/workload";

type WorkloadRow = {
  id: string;
  name: string;
  application_type: WorkloadInput["applicationType"];
  description: string;
  monthly_budget: number;
  average_requests_per_hour: number;
  peak_requests_per_hour: number;
  monthly_active_users: number;
  storage_gb?: number;
  data_transfer_out_gb?: number;
  needs_auto_scaling: WorkloadInput["needsAutoScaling"];
  needs_high_availability: WorkloadInput["needsHighAvailability"];
  needs_managed_services: WorkloadInput["needsManagedServices"];
  traffic_template: WorkloadInput["trafficTemplate"];
  traffic_profile: WorkloadInput["trafficProfile"];
  created_at: string;
};

let client: SupabaseClient | null | undefined;

export type DatabaseHealthStatus = "connected" | "not_configured" | "unavailable";

function getSupabaseClient(): SupabaseClient | null {
  if (client !== undefined) return client;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  client = url && anonKey ? createClient(url, anonKey) : null;
  return client;
}

function mapRow(row: WorkloadRow): SavedWorkload {
  return {
    id: row.id,
    name: row.name,
    applicationType: row.application_type,
    description: row.description,
    monthlyBudget: row.monthly_budget,
    averageRequestsPerHour: row.average_requests_per_hour,
    peakRequestsPerHour: row.peak_requests_per_hour,
    monthlyActiveUsers: row.monthly_active_users,
    storageGb: Number(row.storage_gb ?? 0),
    dataTransferOutGb: Number(row.data_transfer_out_gb ?? 0),
    needsAutoScaling: row.needs_auto_scaling,
    needsHighAvailability: row.needs_high_availability,
    needsManagedServices: row.needs_managed_services,
    trafficTemplate: row.traffic_template,
    trafficProfile: row.traffic_profile,
    createdAt: row.created_at,
  };
}

function missingConfigurationError(): Error {
  return new Error(
    "Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local after running supabase/schema.sql.",
  );
}

export async function saveWorkload(input: WorkloadInput): Promise<SavedWorkload> {
  const supabase = getSupabaseClient();
  if (!supabase) throw missingConfigurationError();

  const { data, error } = await supabase
    .from("workloads")
    .insert({
      name: input.name,
      application_type: input.applicationType,
      description: input.description,
      monthly_budget: input.monthlyBudget,
      average_requests_per_hour: input.averageRequestsPerHour,
      peak_requests_per_hour: input.peakRequestsPerHour,
      monthly_active_users: input.monthlyActiveUsers,
      storage_gb: input.storageGb,
      data_transfer_out_gb: input.dataTransferOutGb,
      needs_auto_scaling: input.needsAutoScaling,
      needs_high_availability: input.needsHighAvailability,
      needs_managed_services: input.needsManagedServices,
      traffic_template: input.trafficTemplate,
      traffic_profile: input.trafficProfile,
    })
    .select()
    .single<WorkloadRow>();

  if (error) throw new Error(error.message);
  return mapRow(data);
}

export async function getWorkload(id: string): Promise<SavedWorkload | null> {
  const supabase = getSupabaseClient();
  if (!supabase) return null;

  const { data, error } = await supabase
    .from("workloads")
    .select()
    .eq("id", id)
    .maybeSingle<WorkloadRow>();

  if (error) throw new Error(error.message);
  return data ? mapRow(data) : null;
}

export async function getSavedWorkloads(): Promise<SavedWorkload[]> {
  const supabase = getSupabaseClient();
  if (!supabase) throw missingConfigurationError();

  const { data, error } = await supabase
    .from("workloads")
    .select()
    .order("created_at", { ascending: false })
    .limit(100);

  if (error) throw new Error(error.message);
  return ((data ?? []) as WorkloadRow[]).map(mapRow);
}

/** A safe, read-only connectivity check that never returns Supabase credentials. */
export async function checkDatabaseHealth(): Promise<DatabaseHealthStatus> {
  const supabase = getSupabaseClient();
  if (!supabase) return "not_configured";

  try {
    const { error } = await supabase.from("workloads").select("id", { head: true }).limit(1);
    return error ? "unavailable" : "connected";
  } catch {
    return "unavailable";
  }
}
