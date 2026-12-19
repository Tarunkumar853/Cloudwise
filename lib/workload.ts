export type YesNo = "yes" | "no";

export type ApplicationType = "web" | "mobile" | "api" | "data";

export type TrafficTemplate = "steady" | "business" | "evening" | "custom";

export type TrafficHour = {
  hour: number;
  requests: number;
};

export type WorkloadInput = {
  name: string;
  applicationType: ApplicationType;
  description: string;
  monthlyBudget: number;
  averageRequestsPerHour: number;
  peakRequestsPerHour: number;
  monthlyActiveUsers: number;
  storageGb: number;
  dataTransferOutGb: number;
  needsAutoScaling: YesNo;
  needsHighAvailability: YesNo;
  needsManagedServices: YesNo;
  trafficTemplate: TrafficTemplate;
  trafficProfile: TrafficHour[];
};

export type SavedWorkload = WorkloadInput & {
  id: string;
  createdAt: string;
};

export const trafficTemplates: Record<Exclude<TrafficTemplate, "custom">, number[]> = {
  steady: Array.from({ length: 24 }, () => 100),
  business: [20, 15, 10, 10, 15, 30, 55, 80, 110, 130, 140, 145, 140, 135, 125, 115, 95, 70, 50, 35, 30, 25, 25, 20],
  evening: [20, 15, 10, 10, 15, 25, 40, 55, 65, 70, 75, 80, 85, 90, 100, 120, 150, 180, 190, 175, 145, 100, 60, 35],
};

export function buildTrafficProfile(values: number[]): TrafficHour[] {
  return values.map((requests, hour) => ({ hour, requests }));
}

export function createDefaultWorkload(): WorkloadInput {
  const trafficTemplate: TrafficTemplate = "business";
  const trafficProfile = buildTrafficProfile(trafficTemplates.business);

  return {
    name: "",
    applicationType: "web",
    description: "",
    monthlyBudget: 25000,
    averageRequestsPerHour: 80,
    peakRequestsPerHour: 180,
    monthlyActiveUsers: 5000,
    storageGb: 100,
    dataTransferOutGb: 100,
    needsAutoScaling: "yes",
    needsHighAvailability: "yes",
    needsManagedServices: "yes",
    trafficTemplate,
    trafficProfile,
  };
}

export function formatHour(hour: number): string {
  return `${hour.toString().padStart(2, "0")}:00`;
}
