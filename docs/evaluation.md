# Evaluation

The package is evaluated on fictional Vietnamese conversations. Corpus labels and examples were authored with AI assistance and have no independent human agreement study. Results are prototype measurements, not estimates of fraud prevalence or production accuracy.

## Frozen v2 results

The model, thresholds and prompt were unchanged from v1. The action-aware scheduler and a new 40-conversation corpus were frozen before inference. The official AWS MCP server executed 24 Bedrock Converse calls using Claude Opus 4.6 in `ap-southeast-1`.

| Measure | Result |
|---|---|
| Evaluation set | 40 conversations: 20 risky, 20 negative |
| Incoming turns | 200 |
| Risky conversations offered review | 18/20 |
| Negative conversations offered review | 6/20, or 30% |
| Calls per 100 incoming turns | 12; approved budget 20 |
| Grounded warning precision | 16/16, or 100% |
| Grounded conversation warning recall | 16/20, or 80% |
| Schema-valid reviews | 22/24 |
| Invalid responses rejected | 2/24 |
| Median provider latency | 1.683 seconds |
| Median measured MCP transport latency | Approximately 3.41 seconds |

Grounded precision requires the correct action and supporting action/tactic evidence in the approved prefix. A warning cannot use a later turn that the reviewer did not receive. Recall includes screening misses and rejected responses in its denominator.

## Timing and cooldown

All 18 risky v2 offers appeared two seconds after the annotated action turn, due to trigger grouping. Under the strict v1 definition of an offer made no later than that turn, v2 timely-offer recall is **0/20**. This is distinct from the **18/20** eventual offer coverage. The two-second delay is reported rather than absorbed into a grace period.

No held-out v2 offer was delayed by the cooldown. Unit tests cover later evidence arriving during cooldown. Provider latency excludes request pacing and human approval; visible warning latency also depends on those delays.

## Errors

Four risky conversations did not produce a grounded warning. The two accentless cases returned invalid responses and were rejected. The warehouse and quiet-exhibition cases were not offered review. The subtle slice produced grounded warnings in 2/3 risky cases; the accentless slice produced 0/2. Full IDs, responses and usage are in `reports/v2-evaluation.json`.

The v1 baseline had 90% timely local trigger recall but zero evidence-grounded alert recall because previews were fixed before the MoMo action. Its original evidence is retained in `reports/` and its narrative in [v1 results](evaluations/v1.md). The v2 corpus differs, so the two headline scores are not a controlled performance comparison. Offline replay on the same new corpus confirms that v1 produced zero action-containing risky previews, while v2 produced 18.

## Public replay verification

The two fictional examples in `data/public-replay.json` are separate from training, development and both held-out sets. A fresh live smoke test used the frozen model, v2 scheduler, redacted automatic previews and the same reviewer prompt. Both examples qualified automatically; no manual threshold bypass was used.

| Fixture | Live result | Evidence |
|---|---|---|
| `demo_private_bonus-pressure` | `possible_risk`; transfer under secrecy pressure | Action `t5`, tactic `t3` |
| `demo_private_bonus-routine` | `no_relevant_risk_found`; no warning | Valid completed review |

Preview approval was simulated for these fictional inputs. This verifies the model replay, not installed extension controls or a deployed public UI. Release installation and hosted-service checks remain separate tasks.

## Evidence and reproduction

| Evidence | Location |
|---|---|
| Frozen component hashes | `artifacts/v2/freeze.json` |
| Prepared v2 requests | `artifacts/v2/requests.json` |
| Raw provider responses and API-call trace | `reports/v2-bedrock-raw.json` |
| Validated v2 metrics | `reports/v2-evaluation.json` |
| Public replay preview plan | `reports/replay-v2-plan.json` |
| Public replay raw responses | `reports/replay-v2-raw.json` |
| Public replay validation | `reports/replay-v2-smoke.json` |
| Browser inference parity | `reports/browser-parity.json` |

Use the [development guide](development.md) to reproduce reports without new provider calls. Historical [v2 results](evaluations/v2.md) are retained alongside the current summary.
