import { calculateCostComparison, type CostWorkload } from "./cost-engine.ts";
import type { SavedWorkload, YesNo } from "./workload.ts";

export type RecommendationContext = {
  osLevelControlRequirement?: YesNo;
  campusDataRequirement?: YesNo;
};

export type ModelRecommendation = {
  model: string;
  explanation: string;
};

/** Builds recommendation text from the shared cost comparison instead of recalculating prices. */
export function generateRecommendations(
  workload: CostWorkload | SavedWorkload,
  context: RecommendationContext = {},
) {
  const costComparison = calculateCostComparison(workload);
  const cheapestSuitableOption = costComparison.cheapestSuitableOption;
  const onDemandIaas = costComparison.options.find((option) => option.id === "iaas-on-demand");
  const osControl = context.osLevelControlRequirement;
  const campusData = context.campusDataRequirement;

  const serviceModel: ModelRecommendation = osControl === "yes"
    ? {
        model: "IaaS",
        explanation: "IaaS is recommended because OS-level control is required. The cost comparison still identifies the least-cost suitable IaaS option.",
      }
    : cheapestSuitableOption.id === "saas"
      ? {
          model: "SaaS",
          explanation: "SaaS is the least-cost suitable option in the supplied rate card and has unlimited capacity.",
        }
      : cheapestSuitableOption.id === "paas" || ("needsManagedServices" in workload && workload.needsManagedServices === "yes")
        ? {
            model: "PaaS",
            explanation: "PaaS is recommended because managed platform services reduce operational work while supporting elastic capacity.",
          }
        : {
            model: "IaaS",
            explanation: "IaaS is recommended because the workload benefits from infrastructure-level flexibility and the fixed rate card favours it.",
          };

  const deploymentModel: ModelRecommendation = campusData === "yes"
    ? {
        model: "Hybrid deployment",
        explanation: "Keep campus-sensitive data under campus control and use cloud capacity for the scalable application tier.",
      }
    : cheapestSuitableOption.id === "on-premise"
      ? {
          model: "On-premise deployment",
          explanation: "The on-premise option is suitable and least-cost for this workload under the supplied assumptions.",
        }
      : {
          model: "Public cloud deployment",
          explanation: "The selected cloud option meets the workload requirements without a campus data-location constraint.",
        };

  return {
    costComparison,
    cheapestSuitableOption,
    serviceModel,
    deploymentModel,
    explanation: `${cheapestSuitableOption.label} is the cheapest suitable option at ₹${Math.round(cheapestSuitableOption.totalMonthlyCost).toLocaleString("en-IN")} per month. ${cheapestSuitableOption.suitabilityReason}`,
    savingsComparedWithOnDemandIaas: Math.max(0, (onDemandIaas?.totalMonthlyCost ?? cheapestSuitableOption.totalMonthlyCost) - cheapestSuitableOption.totalMonthlyCost),
  };
}
