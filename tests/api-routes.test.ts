import { equal, ok } from "node:assert/strict";
import test from "node:test";

import { POST } from "../app/api/estimate/route.ts";
import { GET as healthGet } from "../app/api/health/route.ts";
import { createEstimateResponse, parseEstimateRequest } from "../lib/estimate-api.ts";
import { getHealthPayload } from "../lib/health-api.ts";
import { calculateCostComparison } from "../lib/cost-engine.ts";

function validRequest() {
  return {
    applicationName: "Campus Portal",
    numberOfUsers: 5000,
    trafficProfile: Array.from({ length: 24 }, () => 100),
    storageGb: 100,
    monthlyDataTransferOutGb: 100,
    osLevelControlRequirement: "no",
    campusDataRequirement: "yes",
  };
}

async function postJson(body: unknown) {
  return POST(new Request("http://localhost/api/estimate", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  }));
}

test("POST /api/estimate returns all five cost options for a valid workload", async () => {
  const response = await postJson(validRequest());
  const data = await response.json();

  equal(response.status, 200);
  equal(data.success, true);
  equal(data.costBreakdown.length, 5);
  equal(data.workloadSummary.applicationName, "Campus Portal");
  equal(data.deploymentModelRecommendation.model, "Hybrid deployment");
});

test("POST /api/estimate rejects missing fields", async () => {
  const response = await postJson({ applicationName: "Only a name" });
  const data = await response.json();

  equal(response.status, 400);
  equal(data.success, false);
  equal(data.error.code, "VALIDATION_ERROR");
  ok(data.error.issues.length > 0);
});

test("POST /api/estimate rejects negative numeric values", async () => {
  const request = validRequest();
  request.storageGb = -1;
  const response = await postJson(request);
  const data = await response.json();

  equal(response.status, 400);
  ok(data.error.issues.some((issue: string) => issue.includes("storageGb")));
});

test("POST /api/estimate rejects a traffic profile that is not 24 hours", async () => {
  const request = validRequest();
  request.trafficProfile = [10, 20];
  const response = await postJson(request);
  const data = await response.json();

  equal(response.status, 400);
  ok(data.error.issues.some((issue: string) => issue.includes("exactly 24")));
});

test("POST /api/estimate rejects invalid JSON", async () => {
  const response = await POST(new Request("http://localhost/api/estimate", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: "{not valid json",
  }));
  const data = await response.json();

  equal(response.status, 400);
  equal(data.error.code, "INVALID_JSON");
});

test("API response costs are consistent with the shared cost engine", () => {
  const request = validRequest();
  const { workload } = parseEstimateRequest(request);
  const directCost = calculateCostComparison(workload);
  const apiResponse = createEstimateResponse(request);

  equal(apiResponse.cheapestSuitableOption.totalMonthlyCost, directCost.cheapestSuitableOption.totalMonthlyCost);
  equal(apiResponse.costBreakdown[0].totalMonthlyCost, directCost.options[0].totalMonthlyCost);
});

test("GET /api/health returns an API response even without a database", async () => {
  const response = await healthGet();
  const data = await response.json();

  equal(response.status, 200);
  equal(data.success, true);
  equal(data.application, "CloudWise");
  ok(["connected", "not_configured", "unavailable"].includes(data.database.status));
  ok(Number.isFinite(Date.parse(data.timestamp)));
});

test("health payload safely reports an unavailable database", async () => {
  const payload = await getHealthPayload(async () => "unavailable");

  equal(payload.status, "ok");
  equal(payload.database.status, "unavailable");
  equal("url" in payload.database, false);
});
