# Load tests (k6)

Scenarios that ramp real traffic against the deployed stack and report what actually happens.

| File | What it does |
|---|---|
| `http.js` | Ramps REST requests/s (`/app/state`, `/nearby`, `/me`, `/friends`) |
| `ws.js` | Ramps concurrent WebSocket clients sending location + ping; measures ping→pong push round trip |
| `seed.mjs` / `cleanup.mjs` | Create / delete throwaway test users (`lt*@loadtest.invalid`) |
| `run.sh` | Seeds users, runs k6, deletes the users |

## Run

```sh
brew install k6                       # once
loadtest/run.sh smoke -y              # ~1 min sanity check
loadtest/run.sh ramp                  # ~8 min, up to ~80 req/s and 100 WebSocket clients
loadtest/run.sh stress http           # pushes past the API throttle to show 429s
```
Options: `http|ws|all` (default `all`), `-y` skip the prompt, `--keep` keep the test users, `USERS=100` more users.
Results (k6 summary JSON) land in `loadtest/results/`. Needs AWS credentials (reads Terraform outputs).

## Reading the results

- `errors` counts only 5xx and network failures. `throttled_429` counts API Gateway throttling separately.
- The HTTP API is throttled at 100 req/s (burst 200), WebSocket at 100 req/s (burst 500), so the `stress` profile is *expected* to show 429s above that. Raise the limits in `infra/modules/api/main.tf` to test higher.
- Account/auth routes are throttled harder (5 req/s), so `seed.mjs` registers users slowly on purpose.
- Thresholds: <1% errors, HTTP p95 < 1 s, WebSocket connect success > 99%, push round trip p95 < 1.5 s. A run that misses them exits non-zero.
- Load is real: it costs a little (Lambda, DynamoDB) and the Redis node is a `cache.t4g.micro`, so a small instance can become the bottleneck before the throttle does.
