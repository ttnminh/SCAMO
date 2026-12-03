# Team handoff

Task status is based on recorded evidence. A successful model evaluation does not prove browser integration or public deployment.

## Completed evaluation handoff

Task **3.3** in `detect-momo-chat-manipulation` is complete. Held-out reports cover counts, trigger timing, negative prompt rate, review volume, grounded precision/recall, provider latency, slice misses and cooldown behavior. The two public fixtures are disjoint from both held-out sets and have passed a live automatic v2 replay with one grounded warning and one reviewed benign result.

See [evaluation](evaluation.md), `reports/v2-evaluation.json` and `reports/replay-v2-smoke.json`. This task does not include public deployment or extension installation.

## Task 1.3: account and hosted readiness

The team-selected account belongs to Person 2. Model access, profile, region and tool-free inference have been verified with that account. Reusing this authorized account resolves the account-selection question; no separate Person 3 credential is required for evaluation.

The task remains open under its current wording because additional acceptance evidence is missing:

| Remaining item | Owner | Evidence needed |
|---|---|---|
| Funding coverage | Person 2 | Recorded contest-credit coverage or another approved funding decision |
| Hosted assessment smoke test | Person 3, coordinated with Person 2 | Endpoint URL, deployed revision, risky and benign responses, server-side account/profile configuration |
| Personal-machine demo installation | Person 1 | Installation result and build version, tracked separately from online access |
| Cutoff and online release checks | Delivery owners | Confirmed cutoff and independent product access; these are separate parent release checks |

To complete 1.3 without changing its acceptance criteria, attach the missing evidence and record the responsible owner's review. If the team wants 1.3 to cover only provider readiness, first approve an explicit task-scope revision that leaves hosted, installation and release gates in the parent change. Do not silently remove those conditions merely to close a checkbox.

## Task 3.4: model export acceptance

The export and numerical checks are technically complete. Eight fixed vectors cover accented, accentless, abbreviated and Unicode input. Node and actual Chrome checks passed with maximum absolute score difference approximately `2.22e-16`, below the required `1e-6`, and identical threshold decisions.

Person 1's integration acceptance is still unrecorded. AWS credential ownership has no bearing on this task. Person 1 should:

1. Load the handed-off model and `training/inference.mjs` in the integration checkout.
2. Run the fixed vectors and verify the actual model hash against `artifacts/handoff-hashes.json`.
3. Confirm score tolerance and both threshold decisions in the browser runtime.
4. Record the reviewer, build/revision, date, model hash and result.

That evidence closes 3.4. Full action-aware UI behavior, stale-result suppression and thread isolation remain parent task 7.1 and the existing browser implementation tasks. Contract approval is already recorded; it is not a substitute for this model acceptance.

## Integration package

| Consumer | Files and responsibilities |
|---|---|
| Person 1 | Model, inference module, fixed vectors, public fixtures, message/assessment schemas and action-aware reference scheduler |
| Person 3 | Assessment schemas, tool-free prompt, validated sample responses and selected AWS account configuration |
| Person 2 | Freeze manifests, training environment, corpora, rubric, evaluation traces and error reports |

Keep user-facing documentation in `docs/`, executable schemas in `contracts/`, numeric evidence in `reports/` and normative requirements in `openspec/`. Record owner acceptance as evidence; do not infer it from a generated status document.
