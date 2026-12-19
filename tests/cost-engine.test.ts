import { equal, throws } from "node:assert/strict";
import test from "node:test";

import {
  applyScaleUpDelay,
  calculateCostComparison,
  calculateRequiredInstances,
} from "../lib/cost-engine.ts";
import type { WorkloadInput } from "../lib/workload.ts";

function createWorkload(requestsPerSecond: number[]): WorkloadInput {
  return {
    name: "Test workload",
    applicationType: "web",
    description: "Used only by the pricing engine tests.",
    monthlyBudget: 0,
    averageRequestsPerHour: 0,
    peakRequestsPerHour: 0,
    monthlyActiveUsers: 0,
    storageGb: 10,
    dataTransferOutGb: 20,
    needsAutoScaling: "no",
    needsHighAvailability: "no",
    needsManagedServices: "no",
    trafficTemplate: "custom",
    trafficProfile: requestsPerSecond.map((requests, hour) => ({ hour, requests })),
  };
}

test("required instances use 70% utilization and never go below one", () => {
  equal(calculateRequiredInstances(0, 100), 1);
  equal(calculateRequiredInstances(70, 100), 1);
  equal(calculateRequiredInstances(71, 100), 2);
});

test("one-hour scale-up delay pre-provisions the next hour", () => {
  const plan = applyScaleUpDelay([1, 2, 1, 1]);
  equal(plan[0], 2);
  equal(plan[1], 2);
  equal(plan[2], 1);
});

test("zero traffic still bills one IaaS and PaaS instance each hour", () => {
  const comparison = calculateCostComparison(createWorkload(Array.from({ length: 24 }, () => 0)));
  const onDemand = comparison.options.find((option) => option.id === "iaas-on-demand");
  const reserved = comparison.options.find((option) => option.id === "iaas-reserved");
  const paas = comparison.options.find((option) => option.id === "paas");

  equal(onDemand?.computeCost, 2880); // 1 small VM × ₹4 × 24 hours × 30 days
  equal(onDemand?.storageCost, 20); // 10 GB × ₹2
  equal(onDemand?.dataTransferCost, 100); // 20 GB × ₹5
  equal(onDemand?.totalMonthlyCost, 3000);
  equal(reserved?.computeCost, 1728); // 1 small VM × ₹4 × 60% × 720 hours
  equal(paas?.computeCost, 4320); // 1 PaaS instance × ₹6 × 24 hours × 30 days
});

test("a traffic spike is charged for the hour before and during the spike", () => {
  const traffic = Array.from({ length: 24 }, (_, hour) => hour === 1 ? 71 : 0);
  const comparison = calculateCostComparison(createWorkload(traffic));
  const onDemand = comparison.options.find((option) => option.id === "iaas-on-demand");

  equal(onDemand?.hourlyPlan?.[0].provisionedInstances, 2);
  equal(onDemand?.hourlyPlan?.[1].provisionedInstances, 2);
  equal(onDemand?.computeCost, 3120); // (26 planned small-VM hours/day × ₹4) × 30 days
});

test("high traffic scales correctly and marks the single on-premise server unsuitable", () => {
  const comparison = calculateCostComparison(createWorkload(Array.from({ length: 24 }, () => 1000)));
  const onDemand = comparison.options.find((option) => option.id === "iaas-on-demand");
  const onPremise = comparison.options.find((option) => option.id === "on-premise");

  equal(onDemand?.computeCost, 43200); // 15 small VMs × ₹4 × 24 × 30
  equal(onPremise?.isSuitable, false);
});

test("invalid traffic is rejected instead of producing a misleading cost", () => {
  const workload = createWorkload(Array.from({ length: 24 }, () => 0));
  workload.trafficProfile[4].requests = -1;
  throws(() => calculateCostComparison(workload), /zero or greater/);
});
