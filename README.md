# CloudWise

CloudWise is a college project for analysing an application workload and producing an explainable cloud deployment recommendation. It uses Next.js, TypeScript, Tailwind CSS, Supabase, and Recharts.

## Architecture

![CloudWise architecture diagram](docs/architecture.png)

Download the [high-resolution PNG](docs/architecture.png), [PDF](docs/architecture.pdf), or [Mermaid source](docs/architecture.mmd).

## What works today

- Responsive shared dashboard layout with route-aware navigation.
- Supabase email/password login with a protected evaluator dashboard and logout.
- Workload form with validated capacity inputs, Yes/No requirement selectors, three traffic templates, and an editable 24-hour profile.
- Supabase persistence for workload submissions.
- Exact, explainable cost comparison for on-demand IaaS, reserved IaaS, PaaS, SaaS, and on-premise.
- Elasticity simulator that compares delayed dynamic scaling against fixed peak provisioning.

## Run locally

```bash
npm install
npm run dev
npm test
```

Open `http://localhost:3000`.

5. Restart the development server.

## Evaluator login

The application uses Supabase email/password Auth; it does not provide public sign-up. Configure `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in `.env.local` for local development and in the Vercel project environment variables for production.

To create a dedicated evaluator account, open the Supabase project dashboard and go to **Authentication → Users → Add user**. Use an evaluator-specific email address rather than a personal account. Generate a strong temporary password in a password manager and set it directly in the dashboard. Share the login details privately with the evaluator, then rotate the password or remove the account after evaluation. Do not put credentials in source files or commit them.

All application pages, including `/evaluator`, require sign-in. The existing workload table policies remain unchanged for this classroom demo, so the login gates the application UI but does not make workload rows private; user-specific Row Level Security policies would be needed before using sensitive data. Health and API routes remain unchanged.

## Cost estimation rules

CloudWise treats each 24-hour profile value as requests per second for that hour. For IaaS and PaaS, the required instance count is:

```text
ceil(requests per second / (instance capacity × 0.70))
```

At least one IaaS or PaaS instance is provisioned every hour, including zero-traffic hours. A fixed one-hour scale-up delay means CloudWise pre-provisions for both the current and following hour. The traffic profile repeats for 30 days (720 billing hours).

| Service | Price | Capacity |
| --- | ---: | ---: |
| IaaS VM Small | ₹4/hour | 100 req/s |
| IaaS VM Medium | ₹8/hour | 200 req/s |
| IaaS VM Large | ₹16/hour | 400 req/s |
| Reserved IaaS | 40% discount for all 720 hours | Same as selected VM |
| PaaS instance | ₹6/hour | 150 req/s |
| SaaS | ₹150/user/month | Unlimited |
| On-premise | ₹2,40,000 ÷ 36 + ₹3,000/month upkeep | VM Large equivalent |
| Storage | ₹2/GB/month | Added separately |
| Data transfer out | ₹5/GB | Added separately |

For each IaaS option, CloudWise evaluates the three VM sizes and uses the least expensive configuration under this rate card. Reserved IaaS reserves the profile's peak planned capacity for all 720 hours. Storage and data-transfer costs are added separately to every displayed option.

On-premise is marked unsuitable when one VM Large-equivalent server cannot meet the 70% target capacity, automatic scaling is requested, or high availability is requested. The other four options are capacity-suitable under the supplied fixed rate card.

## Tests

`npm test` runs Node's built-in test runner against the pricing engine and elasticity simulator. The tests cover utilisation rounding, zero traffic, high traffic, invalid traffic, normal traffic, sudden spikes, and delayed scale-up.

## Elasticity simulator

The simulator uses the selected saved workload and the same IaaS VM rate-card selection as the cost engine. It shows two strategies over the saved 24-hour traffic profile:

- **Dynamic scaling:** The day begins with one instance. At the end of each hour, the scaler calculates the required count and makes that count available in the *next* hour. Therefore, an unexpected traffic increase can exceed the capacity available during the current hour and create an SLA breach.
- **Fixed provisioning:** The simulator calculates the day’s maximum required instances once, then keeps that count available for all 24 hours. It does not have scale-up breaches, but it can waste instance-hours during quiet periods.

For each hour, serving capacity is:

```text
available instances × (instance capacity × 0.70)
```

An SLA breach is recorded when incoming requests/second is greater than that serving capacity. After every hour, dynamic scale-down also takes effect in the next hour and never goes below one instance.

Dynamic and fixed compute costs use the selected IaaS hourly rate from the shared rate card. The simulator repeats the one-day compute cost for 30 days to show a monthly estimate. Storage and data-transfer costs are excluded from this particular comparison because they remain identical for both strategies.

## REST API

The API does not save submitted estimates to Supabase. It validates the JSON request, maps it to the existing `WorkloadInput` type, and calls the same cost and recommendation engines used by the dashboard.

### `POST /api/estimate`

Calculates all five pricing options and returns recommendations. Traffic profile values are requests per second for each hour from `00:00` through `23:00`.

```json
{
  "applicationName": "Campus Portal",
  "numberOfUsers": 5000,
  "trafficProfile": [100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100],
  "storageGb": 100,
  "monthlyDataTransferOutGb": 100,
  "osLevelControlRequirement": "no",
  "campusDataRequirement": "yes"
}
```

`osLevelControlRequirement` and `campusDataRequirement` must be either `"yes"` or `"no"`. OS control influences the service-model recommendation; campus data produces a hybrid-deployment recommendation.

Successful response shape:

```json
{
  "success": true,
  "workloadSummary": {
    "applicationName": "Campus Portal",
    "peakRequestsPerSecond": 100,
    "storageGb": 100
  },
  "costBreakdown": [
    { "id": "iaas-on-demand", "totalMonthlyCost": 6460 },
    { "id": "iaas-reserved", "totalMonthlyCost": 4156 },
    { "id": "paas", "totalMonthlyCost": 5020 },
    { "id": "saas", "totalMonthlyCost": 750700 },
    { "id": "on-premise", "totalMonthlyCost": 10366.67 }
  ],
  "cheapestSuitableOption": { "id": "iaas-reserved", "totalMonthlyCost": 4156 },
  "serviceModelRecommendation": { "model": "PaaS", "explanation": "..." },
  "deploymentModelRecommendation": { "model": "Hybrid deployment", "explanation": "..." },
  "recommendationExplanation": "..."
}
```

Error examples:

```json
{ "success": false, "error": { "code": "INVALID_JSON", "message": "Request body must contain valid JSON." } }
```

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "The workload request is invalid.",
    "issues": ["trafficProfile must contain exactly 24 hourly values."]
  }
}
```

### `GET /api/health`

Returns API status, application name, timestamp, and a safe database status. Database status is `connected`, `not_configured`, or `unavailable`; it never includes Supabase credentials or connection strings.

```json
{
  "success": true,
  "status": "ok",
  "application": "CloudWise",
  "timestamp": "2026-01-01T00:00:00.000Z",
  "database": { "status": "connected" }
}
```

### Test locally

Start the app with `npm run dev`, then use the `curl` commands below. Run all unit/API tests with `npm test`.

```bash
curl http://localhost:3000/api/health
```

```bash
curl -X POST http://localhost:3000/api/estimate \
  -H "Content-Type: application/json" \
  --data '{"applicationName":"Campus Portal","numberOfUsers":5000,"trafficProfile":[100,100,100,100,100,100,100,100,100,100,100,100,100,100,100,100,100,100,100,100,100,100,100,100],"storageGb":100,"monthlyDataTransferOutGb":100,"osLevelControlRequirement":"no","campusDataRequirement":"yes"}'
```
# Cloudwise
