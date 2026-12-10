# ReliefSwarm
Autonomous emergency response and supply chain logistics swarm, set in a Bengaluru flood.

## Problem statement
> Develop an AI-powered emergency response and supply chain platform that coordinates essential supply distribution during disasters. The system should monitor weather conditions and vehicle locations, identify available supplies, determine safe delivery routes, and autonomously coordinate relief orders and deliveries through a collaborative network of specialised AI agents.

## Requirements to features
| Requirement | Feature |
|---|---|
| Monitor weather | Weather Sentinel, Open-Meteo, danger zones on the map |
| Monitor vehicle locations | Fleet Tracker, moving map markers, Fleet page |
| Identify supplies | Inventory Agent, Inventory page with low-stock labels |
| Safe delivery routes | Route Planner using OSRM, avoiding blocks and danger zones |
| Coordinate orders and deliveries | Order Coordinator and Delivery Agent, Relief Orders page |
| Collaborating agents | Commander loop, Agents page, activity feed |

## Architecture
```mermaid
flowchart LR
  UI[React + Leaflet] -->|polls /api| API[Express]
  API --> C[Commander]
  C --> W[Weather Sentinel] & O[Order Coordinator] & I[Inventory] & F[Fleet Tracker] & R[Route Planner] & D[Delivery]
  W --> OM[Open-Meteo]
  R --> OS[OSRM]
  API --> G[Gemini report]
```

## Agents
The Commander runs every 3 seconds. Agents are modules in `src/agents` that share one in-memory state and log their decisions.

| Agent | Decides |
|---|---|
| Weather Sentinel | Risk per zone; 60 or more is danger |
| Order Coordinator | Priority from severity, people and waiting time |
| Inventory | Nearest warehouse with enough stock |
| Fleet Tracker | Nearest idle vehicle with fuel and capacity |
| Route Planner | First safe route, otherwise none |
| Delivery | Moves, re-routes or holds a delivery |
| Commander | Order of work and dispatch |

All safety decisions are deterministic code. Gemini explains a decision when you press Explain on the Agents page, and words the situation report. Both fall back to rule-based text.

## Setup
Needs Node 22.12 or later.
```bash
npm ci
npm run build
npm start          # http://localhost:8080
```
For development run `npm run dev` and, in a second terminal, `npx vite web`.

`.env.example` lists the variables. The file is not loaded automatically: use `node --env-file=.env dist/server.js`.

## Tests
```bash
npm run typecheck && npm run lint && npm test
```
Covers dispatch and delivery, heavy rain, vehicle breakdown, stock shortage, route avoidance, decision explanations, input validation and external service failures.

## Docker
```bash
docker build -t reliefswarm .
docker run -p 8080:8080 reliefswarm
```

## Deploy to Cloud Run
Store the Gemini key in Secret Manager as `gemini-key` and give the service account access to it. Replace `YOUR_MODEL`.
```bash
gcloud run deploy reliefswarm --source . --region asia-south1 \
  --allow-unauthenticated --max-instances 1 --min-instances 1 --no-cpu-throttling \
  --set-env-vars GEMINI_MODEL=YOUR_MODEL --set-secrets GEMINI_API_KEY=gemini-key:latest
```
One instance is required because state is in memory. `--no-cpu-throttling` keeps the agent loop running between requests. These settings are billed while idle, so delete the service after judging. Without Gemini, omit the last line.

## Limits
- Stock, vehicles, shelters and orders are simulated and reset on restart.
- One weather reading covers the city; zones differ by vulnerability.
- Anyone with the link can create orders and run simulations.
- The public OSRM server has no uptime guarantee. The fallback is a straight-line estimate.
