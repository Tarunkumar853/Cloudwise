import {
  COST_ASSUMPTIONS,
  calculateRequiredInstances,
  getOrderedHourlyTraffic,
  selectOnDemandIaasVm,
  type CostWorkload,
  type ComputeRate,
} from "./cost-engine.ts";
import type { SavedWorkload } from "./workload.ts";

export type SimulationHour = {
  hour: number;
  requestsPerSecond: number;
  requiredInstances: number;
  dynamicAvailableInstances: number;
  dynamicServingCapacity: number;
  dynamicSlaBreached: boolean;
  fixedAvailableInstances: number;
  fixedServingCapacity: number;
};

export type ElasticityMetrics = {
  peakTraffic: number;
  maximumRequiredInstances: number;
  totalInstanceHours: number;
  fixedProvisioningInstanceHours: number;
  dynamicProvisioningInstanceHours: number;
  overProvisioningPercentage: number;
  slaBreachHours: number;
  dynamicDailyComputeCost: number;
  fixedDailyComputeCost: number;
  dynamicMonthlyComputeCost: number;
  fixedMonthlyComputeCost: number;
  estimatedCostDifference: number;
  percentageCostSaved: number;
};

export type ElasticitySimulation = {
  vm: ComputeRate;
  effectiveCapacityPerInstance: number;
  hourlyResults: SimulationHour[];
  metrics: ElasticityMetrics;
  scaleDownExplanation: string;
};

/**
 * Simulates a day that begins with the minimum instance count. After each hour,
 * the scaler requests exactly the current required count for the following hour.
 * This gives both scale-up and scale-down a one-hour effect delay and never
 * allows the following hour to have fewer than one instance.
 */
export function runElasticitySimulation(workload: CostWorkload | SavedWorkload): ElasticitySimulation {
  const traffic = getOrderedHourlyTraffic(workload);
  const vm = selectOnDemandIaasVm(workload);
  const effectiveCapacityPerInstance = vm.capacityRequestsPerSecond * COST_ASSUMPTIONS.targetUtilization;
  const requiredInstances = traffic.map((item) => calculateRequiredInstances(item.requests, vm.capacityRequestsPerSecond));
  const fixedAvailableInstances = Math.max(...requiredInstances);
  let dynamicAvailableInstances: number = COST_ASSUMPTIONS.minimumInstancesPerHour;

  const hourlyResults = traffic.map((item, index) => {
    const dynamicServingCapacity = dynamicAvailableInstances * effectiveCapacityPerInstance;
    const dynamicSlaBreached = item.requests > dynamicServingCapacity;
    const result: SimulationHour = {
      hour: item.hour,
      requestsPerSecond: item.requests,
      requiredInstances: requiredInstances[index],
      dynamicAvailableInstances,
      dynamicServingCapacity,
      dynamicSlaBreached,
      fixedAvailableInstances,
      fixedServingCapacity: fixedAvailableInstances * effectiveCapacityPerInstance,
    };

    // The request made after this hour affects the next hour, not this one.
    dynamicAvailableInstances = Math.max(COST_ASSUMPTIONS.minimumInstancesPerHour, requiredInstances[index]);
    return result;
  });

  const dynamicProvisioningInstanceHours = hourlyResults.reduce((total, hour) => total + hour.dynamicAvailableInstances, 0);
  const fixedProvisioningInstanceHours = fixedAvailableInstances * hourlyResults.length;
  const dynamicDailyComputeCost = dynamicProvisioningInstanceHours * vm.hourlyRate;
  const fixedDailyComputeCost = fixedProvisioningInstanceHours * vm.hourlyRate;
  const dynamicMonthlyComputeCost = dynamicDailyComputeCost * COST_ASSUMPTIONS.billingMonthDays;
  const fixedMonthlyComputeCost = fixedDailyComputeCost * COST_ASSUMPTIONS.billingMonthDays;
  const estimatedCostDifference = fixedMonthlyComputeCost - dynamicMonthlyComputeCost;

  return {
    vm,
    effectiveCapacityPerInstance,
    hourlyResults,
    metrics: {
      peakTraffic: Math.max(...traffic.map((item) => item.requests)),
      maximumRequiredInstances: fixedAvailableInstances,
      totalInstanceHours: dynamicProvisioningInstanceHours,
      fixedProvisioningInstanceHours,
      dynamicProvisioningInstanceHours,
      overProvisioningPercentage: dynamicProvisioningInstanceHours === 0
        ? 0
        : ((fixedProvisioningInstanceHours - dynamicProvisioningInstanceHours) / dynamicProvisioningInstanceHours) * 100,
      slaBreachHours: hourlyResults.filter((hour) => hour.dynamicSlaBreached).length,
      dynamicDailyComputeCost,
      fixedDailyComputeCost,
      dynamicMonthlyComputeCost,
      fixedMonthlyComputeCost,
      estimatedCostDifference,
      percentageCostSaved: fixedMonthlyComputeCost === 0
        ? 0
        : (estimatedCostDifference / fixedMonthlyComputeCost) * 100,
    },
    scaleDownExplanation: "After each hour, the scaler sets the next hour to that hour’s required instance count. Scale-down takes effect one hour later and never goes below one instance.",
  };
}
