# Performance testing

All numbers are **proposed** until real usage data exists.

## Budgets (at expected peak)

| Measure               | Target               |
| --------------------- | -------------------- |
| API read p95 / p99    | 300 ms / 800 ms      |
| API write p95 / p99   | 500 ms / 1200 ms     |
| Server error rate     | below 0.1%           |
| LCP / INP / CLS (p75) | 2.5 s / 200 ms / 0.1 |
| Database query p95    | below 100 ms         |

## Profiles

| Profile         | Shape                                            | When                      |
| --------------- | ------------------------------------------------ | ------------------------- |
| Smoke           | 5 users, 2 minutes                               | After each staging deploy |
| Load            | Expected peak, 30 minutes                        | Nightly                   |
| Stress          | Ramp to failure                                  | Before major releases     |
| Spike           | 10x in 1 minute                                  | Before major releases     |
| Soak            | 70% of peak, 4 hours                             | Monthly                   |
| Noisy neighbour | One very large tenant under load, measure others | Before major releases     |

## Data and environment

Staging sized like production. Proposed seed: 200 organizations, including one with 500 members and 100,000 tasks. Synthetic data only. Never load test production or third-party services without written authorization.

## Workload mix

Board and list views 50%, task read 20%, task update 15%, search 10%, other 5%.

## Gate

A release is blocked if a budget is missed or p95 regresses by more than 20% against the last accepted baseline. Watch connection pool saturation: per-request transactions for RLS make it a likely first limit. Index tenant tables with `tenant_id` as the leading column and review query plans.
