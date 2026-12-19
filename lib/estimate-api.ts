import { buildTrafficProfile, type WorkloadInput, type YesNo } from "./workload.ts";
import { generateRecommendations } from "./recommendation-engine.ts";

export type EstimateRequest = {
  applicationName: string;
  numberOfUsers: number;
  trafficProfile: number[];
  storageGb: number;
  monthlyDataTransferOutGb: number;
  osLevelControlRequirement: YesNo;
  campusDataRequirement: YesNo;
};

export class EstimateValidationError extends Error {
  readonly issues: string[];

  constructor(issues: string[]) {
    super("The workload request is invalid.");
    this.issues = issues;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function validateNonNegativeNumber(value: unknown, label: string, issues: string[]): number {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
    issues.push(`${label} must be a finite number that is zero or greater.`);
    return 0;
  }
  return value;
}

function validateRequirement(value: unknown, label: string, issues: string[]): YesNo {
  if (value === "yes" || value === "no") return value;
  issues.push(`${label} must be either "yes" or "no".`);
  return "no";
}

/** Validates external JSON and maps it into the existing WorkloadInput shape. */
export function parseEstimateRequest(body: unknown): { request: EstimateRequest; workload: WorkloadInput } {
  if (!isRecord(body)) throw new EstimateValidationError(["Request body must be a JSON object."]);

  const issues: string[] = [];
  const applicationName = typeof body.applicationName === "string" ? body.applicationName.trim() : "";
  if (applicationName.length < 2 || applicationName.length > 100) issues.push("applicationName must contain 2 to 100 characters.");

  const numberOfUsers = validateNonNegativeNumber(body.numberOfUsers, "numberOfUsers", issues);
  const storageGb = validateNonNegativeNumber(body.storageGb, "storageGb", issues);
  const monthlyDataTransferOutGb = validateNonNegativeNumber(body.monthlyDataTransferOutGb, "monthlyDataTransferOutGb", issues);
  const osLevelControlRequirement = validateRequirement(body.osLevelControlRequirement, "osLevelControlRequirement", issues);
  const campusDataRequirement = validateRequirement(body.campusDataRequirement, "campusDataRequirement", issues);
  const trafficProfile = Array.isArray(body.trafficProfile) ? body.trafficProfile : [];

  if (trafficProfile.length !== 24) {
    issues.push("trafficProfile must contain exactly 24 hourly values.");
  }
  const trafficValues = trafficProfile.map((value, hour) => validateNonNegativeNumber(value, `trafficProfile[${hour}]`, issues));
  if (issues.length > 0) throw new EstimateValidationError(issues);

  const request: EstimateRequest = {
    applicationName,
    numberOfUsers,
    trafficProfile: trafficValues,
    storageGb,
    monthlyDataTransferOutGb,
    osLevelControlRequirement,
    campusDataRequirement,
  };
  const averageRequestsPerSecond = trafficValues.reduce((total, value) => total + value, 0) / trafficValues.length;
  const workload: WorkloadInput = {
    name: applicationName,
    applicationType: "web",
    description: "Submitted through POST /api/estimate.",
    monthlyBudget: 0,
    averageRequestsPerHour: averageRequestsPerSecond,
    peakRequestsPerHour: Math.max(...trafficValues),
    monthlyActiveUsers: numberOfUsers,
    storageGb,
    dataTransferOutGb: monthlyDataTransferOutGb,
    needsAutoScaling: "yes",
    needsHighAvailability: "no",
    needsManagedServices: osLevelControlRequirement === "yes" ? "no" : "yes",
    trafficTemplate: "custom",
    trafficProfile: buildTrafficProfile(trafficValues),
  };

  return { request, workload };
}

export function createEstimateResponse(body: unknown) {
  const { request, workload } = parseEstimateRequest(body);
  const recommendation = generateRecommendations(workload, {
    osLevelControlRequirement: request.osLevelControlRequirement,
    campusDataRequirement: request.campusDataRequirement,
  });

  return {
    success: true as const,
    workloadSummary: {
      applicationName: request.applicationName,
      numberOfUsers: request.numberOfUsers,
      peakRequestsPerSecond: workload.peakRequestsPerHour,
      storageGb: request.storageGb,
      monthlyDataTransferOutGb: request.monthlyDataTransferOutGb,
      osLevelControlRequirement: request.osLevelControlRequirement,
      campusDataRequirement: request.campusDataRequirement,
    },
    costBreakdown: recommendation.costComparison.options,
    cheapestSuitableOption: recommendation.cheapestSuitableOption,
    serviceModelRecommendation: recommendation.serviceModel,
    deploymentModelRecommendation: recommendation.deploymentModel,
    recommendationExplanation: recommendation.explanation,
  };
}
