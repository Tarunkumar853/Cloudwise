import type { SavedWorkload, TrafficHour, WorkloadInput } from "@/lib/workload";

export const COST_ASSUMPTIONS = {
  targetUtilization: 0.7,
  minimumInstancesPerHour: 1,
  scaleUpDelayHours: 1,
  billingMonthDays: 30,
  billingMonthHours: 720,
} as const;

export const CLOUD_RATE_CARD = {
  iaasVmSmall: { label: "IaaS VM Small", hourlyRate: 4, capacityRequestsPerSecond: 100 },
  iaasVmMedium: { label: "IaaS VM Medium", hourlyRate: 8, capacityRequestsPerSecond: 200 },
  iaasVmLarge: { label: "IaaS VM Large", hourlyRate: 16, capacityRequestsPerSecond: 400 },
  reservedIaasDiscount: 0.4,
  paas: { label: "PaaS instance", hourlyRate: 6, capacityRequestsPerSecond: 150 },
  saasPerUserMonthly: 150,
  onPremise: {
    label: "On-premise server",
    upfrontCost: 240000,
    amortizationMonths: 36,
    monthlyUpkeep: 3000,
    capacityRequestsPerSecond: 400,
  },
  storagePerGbMonthly: 2,
  dataTransferOutPerGb: 5,
} as const;

export type ComputeRate = {
  label: string;
  hourlyRate: number;
  capacityRequestsPerSecond: number;
};

export type CostOptionId = "iaas-on-demand" | "iaas-reserved" | "paas" | "saas" | "on-premise";

export type HourlyInstancePlan = {
  hour: number;
  requestsPerSecond: number;
  requiredInstances: number;
  provisionedInstances: number;
};

export type CostOption = {
  id: CostOptionId;
  label: string;
  computeCost: number;
  storageCost: number;
  dataTransferCost: number;
  totalMonthlyCost: number;
  isSuitable: boolean;
  suitabilityReason: string;
  computeDescription: string;
  hourlyPlan?: HourlyInstancePlan[];
};

export type CostComparison = {
  options: CostOption[];
  cheapestSuitableOption: CostOption;
  assumptions: typeof COST_ASSUMPTIONS;
};

export type CostWorkload = Pick<
  WorkloadInput,
  "trafficProfile" | "monthlyActiveUsers" | "storageGb" | "dataTransferOutGb" | "needsAutoScaling" | "needsHighAvailability"
>;

function assertNonNegativeFinite(value: number, label: string) {
  if (!Number.isFinite(value) || value < 0) {
    throw new Error(`${label} must be a finite number that is zero or greater.`);
  }
}

export function getOrderedHourlyTraffic(workload: Pick<WorkloadInput, "trafficProfile">): TrafficHour[] {
  if (workload.trafficProfile.length !== 24) {
    throw new Error("Traffic profile must contain exactly 24 hourly values.");
  }

  const trafficByHour = new Map<number, number>();
  for (const item of workload.trafficProfile) {
    if (!Number.isInteger(item.hour) || item.hour < 0 || item.hour > 23 || trafficByHour.has(item.hour)) {
      throw new Error("Traffic profile must contain one unique hour from 00:00 through 23:00.");
    }
    assertNonNegativeFinite(item.requests, `Traffic at hour ${item.hour}`);
    trafficByHour.set(item.hour, item.requests);
  }

  return Array.from({ length: 24 }, (_, hour) => {
    const requests = trafficByHour.get(hour);
    if (requests === undefined) throw new Error("Traffic profile is missing an hour.");
    return { hour, requests };
  });
}

function validateWorkload(workload: CostWorkload) {
  assertNonNegativeFinite(workload.monthlyActiveUsers, "Monthly active users");
  assertNonNegativeFinite(workload.storageGb, "Storage");
  assertNonNegativeFinite(workload.dataTransferOutGb, "Data transfer out");
}

/** Applies the fixed utilisation target and minimum-instance rule for one hour. */
export function calculateRequiredInstances(requestsPerSecond: number, capacityRequestsPerSecond: number): number {
  assertNonNegativeFinite(requestsPerSecond, "Requests per second");
  if (!Number.isFinite(capacityRequestsPerSecond) || capacityRequestsPerSecond <= 0) {
    throw new Error("Instance capacity must be greater than zero.");
  }

  return Math.max(
    COST_ASSUMPTIONS.minimumInstancesPerHour,
    Math.ceil(requestsPerSecond / (capacityRequestsPerSecond * COST_ASSUMPTIONS.targetUtilization)),
  );
}

/**
 * A one-hour scale-up delay means we provision for the following hour as well
 * as the current hour. The final hour plans for hour 00:00 of the next day.
 */
export function applyScaleUpDelay(requiredInstances: number[]): number[] {
  if (requiredInstances.length === 0) return [];

  return requiredInstances.map((required, hour) => {
    const nextHour = requiredInstances[(hour + COST_ASSUMPTIONS.scaleUpDelayHours) % requiredInstances.length];
    return Math.max(required, nextHour);
  });
}

function createHourlyPlan(traffic: ReturnType<typeof getOrderedHourlyTraffic>, rate: ComputeRate): HourlyInstancePlan[] {
  const requiredInstances = traffic.map((item) => calculateRequiredInstances(item.requests, rate.capacityRequestsPerSecond));
  const provisionedInstances = applyScaleUpDelay(requiredInstances);

  return traffic.map((item, index) => ({
    hour: item.hour,
    requestsPerSecond: item.requests,
    requiredInstances: requiredInstances[index],
    provisionedInstances: provisionedInstances[index],
  }));
}

function chooseCheapestVmPlan(traffic: ReturnType<typeof getOrderedHourlyTraffic>, reserved: boolean) {
  const vmRates: ComputeRate[] = [CLOUD_RATE_CARD.iaasVmSmall, CLOUD_RATE_CARD.iaasVmMedium, CLOUD_RATE_CARD.iaasVmLarge];
  const candidates = vmRates.map((rate) => {
    const hourlyPlan = createHourlyPlan(traffic, rate);
    const peakProvisionedInstances = Math.max(...hourlyPlan.map((item) => item.provisionedInstances));
    const dailyComputeCost = hourlyPlan.reduce((total, item) => total + item.provisionedInstances * rate.hourlyRate, 0);
    const computeCost = reserved
      ? peakProvisionedInstances * rate.hourlyRate * (1 - CLOUD_RATE_CARD.reservedIaasDiscount) * COST_ASSUMPTIONS.billingMonthHours
      : dailyComputeCost * COST_ASSUMPTIONS.billingMonthDays;

    return { rate, hourlyPlan, peakProvisionedInstances, computeCost };
  });

  return candidates.reduce((best, candidate) => {
    if (candidate.computeCost < best.computeCost) return candidate;
    if (candidate.computeCost === best.computeCost && candidate.peakProvisionedInstances < best.peakProvisionedInstances) return candidate;
    return best;
  });
}

function createOption(input: Omit<CostOption, "storageCost" | "dataTransferCost" | "totalMonthlyCost">, workload: CostWorkload): CostOption {
  const storageCost = workload.storageGb * CLOUD_RATE_CARD.storagePerGbMonthly;
  const dataTransferCost = workload.dataTransferOutGb * CLOUD_RATE_CARD.dataTransferOutPerGb;

  return {
    ...input,
    storageCost,
    dataTransferCost,
    totalMonthlyCost: input.computeCost + storageCost + dataTransferCost,
  };
}

export function calculateCostComparison(workload: CostWorkload | SavedWorkload): CostComparison {
  validateWorkload(workload);
  const traffic = getOrderedHourlyTraffic(workload);

  const onDemandPlan = chooseCheapestVmPlan(traffic, false);
  const reservedPlan = chooseCheapestVmPlan(traffic, true);
  const paasHourlyPlan = createHourlyPlan(traffic, CLOUD_RATE_CARD.paas);
  const paasComputeCost = paasHourlyPlan.reduce((total, item) => total + item.provisionedInstances * CLOUD_RATE_CARD.paas.hourlyRate, 0) * COST_ASSUMPTIONS.billingMonthDays;
  const onPremiseEffectiveCapacity = CLOUD_RATE_CARD.onPremise.capacityRequestsPerSecond * COST_ASSUMPTIONS.targetUtilization;
  const highestTraffic = Math.max(...traffic.map((item) => item.requests));
  const onPremiseReasons: string[] = [];

  if (highestTraffic > onPremiseEffectiveCapacity) onPremiseReasons.push(`Peak traffic of ${highestTraffic} req/s exceeds one server's ${onPremiseEffectiveCapacity} req/s target capacity.`);
  if (workload.needsAutoScaling === "yes") onPremiseReasons.push("A single server cannot provide the requested automatic scaling.");
  if (workload.needsHighAvailability === "yes") onPremiseReasons.push("A single server cannot provide the requested high availability.");

  const options: CostOption[] = [
    createOption({
      id: "iaas-on-demand",
      label: "On-demand IaaS",
      computeCost: onDemandPlan.computeCost,
      isSuitable: true,
      suitabilityReason: "Suitable: capacity is calculated hourly from the traffic profile.",
      computeDescription: `${onDemandPlan.rate.label}; billed only for planned hourly instances over 30 days.`,
      hourlyPlan: onDemandPlan.hourlyPlan,
    }, workload),
    createOption({
      id: "iaas-reserved",
      label: "Reserved IaaS",
      computeCost: reservedPlan.computeCost,
      isSuitable: true,
      suitabilityReason: "Suitable: reserved capacity covers the profile's highest planned instance count for all 720 hours.",
      computeDescription: `${reservedPlan.peakProvisionedInstances} × ${reservedPlan.rate.label} reserved for 720 hours at 40% off.`,
      hourlyPlan: reservedPlan.hourlyPlan,
    }, workload),
    createOption({
      id: "paas",
      label: "PaaS",
      computeCost: paasComputeCost,
      isSuitable: true,
      suitabilityReason: "Suitable: PaaS instances scale from the hourly traffic profile.",
      computeDescription: `${CLOUD_RATE_CARD.paas.label}; billed from planned hourly instances over 30 days.`,
      hourlyPlan: paasHourlyPlan,
    }, workload),
    createOption({
      id: "saas",
      label: "SaaS",
      computeCost: workload.monthlyActiveUsers * CLOUD_RATE_CARD.saasPerUserMonthly,
      isSuitable: true,
      suitabilityReason: "Suitable in this fixed rate card because SaaS has unlimited capacity.",
      computeDescription: `${workload.monthlyActiveUsers.toLocaleString("en-IN")} users × ₹${CLOUD_RATE_CARD.saasPerUserMonthly} per user/month.`,
    }, workload),
    createOption({
      id: "on-premise",
      label: "On-premise",
      computeCost: (CLOUD_RATE_CARD.onPremise.upfrontCost / CLOUD_RATE_CARD.onPremise.amortizationMonths) + CLOUD_RATE_CARD.onPremise.monthlyUpkeep,
      isSuitable: onPremiseReasons.length === 0,
      suitabilityReason: onPremiseReasons.length === 0
        ? "Suitable: one VM Large-equivalent server meets the selected traffic and reliability requirements."
        : `Not suitable: ${onPremiseReasons.join(" ")}`,
      computeDescription: `₹${CLOUD_RATE_CARD.onPremise.upfrontCost.toLocaleString("en-IN")} ÷ ${CLOUD_RATE_CARD.onPremise.amortizationMonths} months + ₹${CLOUD_RATE_CARD.onPremise.monthlyUpkeep.toLocaleString("en-IN")} upkeep.`,
    }, workload),
  ];

  const suitableOptions = options.filter((option) => option.isSuitable);
  const cheapestSuitableOption = suitableOptions.reduce((cheapest, option) => option.totalMonthlyCost < cheapest.totalMonthlyCost ? option : cheapest);

  return { options, cheapestSuitableOption, assumptions: COST_ASSUMPTIONS };
}

/** Selects the least-cost IaaS VM configuration using the existing rate-card rules. */
export function selectOnDemandIaasVm(workload: CostWorkload | SavedWorkload): ComputeRate {
  validateWorkload(workload);
  const plan = chooseCheapestVmPlan(getOrderedHourlyTraffic(workload), false);
  return plan.rate;
}

export function formatIndianRupees(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}
