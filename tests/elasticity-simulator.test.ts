import { equal } from "node:assert/strict";
import test from "node:test";

import { runElasticitySimulation } from "../lib/elasticity-simulator.ts";
import type { WorkloadInput } from "../lib/workload.ts";

function createWorkload(requestsPerSecond: number[]): WorkloadInput {
  return {
    name: "Simulator test workload",
    applicationType: "web",
    description: "Used only by simulator tests.",
    monthlyBudget: 0,
    averageRequestsPerHour: 0,
    peakRequestsPerHour: 0,
    monthlyActiveUsers: 0,
    storageGb: 0,
    dataTransferOutGb: 0,
    needsAutoScaling: "yes",
    needsHighAvailability: "no",
    needsManagedServices: "no",
    trafficTemplate: "custom",
    trafficProfile: requestsPerSecond.map((requests, hour) => ({ hour, requests })),
  };
}

test("normal constant traffic needs no dynamic SLA breaches", () => {
  const simulation = runElasticitySimulation(createWorkload(Array.from({ length: 24 }, () => 100)));

  equal(simulation.metrics.slaBreachHours, 0);
  equal(simulation.metrics.dynamicProvisioningInstanceHours, 24);
  equal(simulation.metrics.fixedProvisioningInstanceHours, 24);
});

test("a sudden spike breaches during the delay and capacity arrives next hour", () => {
  const simulation = runElasticitySimulation(createWorkload(Array.from({ length: 24 }, (_, hour) => hour === 5 ? 300 : 0)));

  equal(simulation.hourlyResults[5].dynamicSlaBreached, true);
  equal(simulation.hourlyResults[6].dynamicAvailableInstances, 5);
  equal(simulation.metrics.slaBreachHours, 1);
});

test("scale-up does not serve the hour in which it is requested", () => {
  const simulation = runElasticitySimulation(createWorkload(Array.from({ length: 24 }, (_, hour) => hour < 2 ? 71 : 0)));

  equal(simulation.hourlyResults[0].dynamicAvailableInstances, 1);
  equal(simulation.hourlyResults[0].dynamicSlaBreached, true);
  equal(simulation.hourlyResults[1].dynamicAvailableInstances, 2);
  equal(simulation.hourlyResults[1].dynamicSlaBreached, false);
});
