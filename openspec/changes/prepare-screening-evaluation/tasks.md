## 1. Contracts and source verification

- [x] 1.1 Person 2 drafts versioned message, model and assessment JSON Schemas and one shared fixture; Persons 1 and 3 confirm IDs, enums and error handling.
- [x] 1.2 Verify the contest requirements and supplied ACL reference; record accessible sources and any provisional rubric assumptions.
- [ ] 1.3 Person 3 verifies Bedrock model identifier, region, access, sponsored coverage and tool-free review; coordinate a fictional endpoint smoke test. Record personal-machine demo installation separately from pending cutoff check and independent online web acceptance.

## 2. Corpus — parent task 3.1

- [x] 2.1 Write labeling guidelines for tactics, actions, evidence and first qualifying action turn; manually review representative risky, benign and subtle examples, preserving short turns and rejecting unsupported labels from greetings or accentless writing. Re-annotate cue-softened variants.
- [x] 2.2 Author fictional Vietnamese scenario families, reserve at least 40 balanced held-out conversations and isolate two public demo fixtures; validate IDs and split leakage.
- [x] 2.3 Audit and sanitize auxiliary SMS examples, preserve original label semantics and document source, license and modifications.

## 3. Training and export — parent task 3.2

- [x] 3.1 Create a seeded CPU notebook and pinned training environment; demonstrate training and export from a fresh session.
- [x] 3.2 Implement keyword and character n-gram logistic baselines; replay development conversations and record recall, benign prompt rate and calls per 100 incoming messages.
- [x] 3.3 Agree and record a numeric review budget; compare single-threshold and accumulated triggers, select settings on development and freeze artifact hashes.
- [ ] 3.4 Export browser model and inference vectors; verify accented, accentless and abbreviated score parity within 1e-6 and identical trigger decisions with Person 1.

## 4. Integrated evaluation — parent task 3.3

- [x] 4.1 Implement ordered replay with approval simulation, cooldown, evidence validation and explicit timeout/invalid-response states; distinguish mocks from live Bedrock runs and explicit web-requested review from automatic-trigger metrics.
- [x] 4.2 Run frozen held-out evaluation; report denominators, timely recall, benign prompts, calls, alert precision/recall, latency, failures, subtle misses and cooldown delays without retuning.
- [x] 4.3 Deliver model, contracts, fixtures, reproducibility instructions, attribution and error report to the team; update parent 3.1–3.3 only when corresponding evidence exists.

## Implementation evidence and pending owner checks

Leader approval of contract: reported by the user on November 30, 2026. User approved the numeric review budget of 20/100 incoming and authorized local AWS credentials for fictional live tests. See root README, executed notebook, reports/development.json, reports/browser-parity.json and docs/evaluations/v1.md.

Task 1.3 remains open: Opus 4.6 access in ap-southeast-1 is verified by real SDK calls with no tools; hosted endpoint, sponsorship coverage, personal installation and exact cutoff evidence are not supplied. Task 3.4 remains open only for Person 1 integration/acceptance; actual Chrome and Node numerical/threshold parity passed.

Evaluation completion is not product success. V1 early immutable previews lack the later requested MoMo action; evidence-grounded held-out alert recall is zero. Preserve the frozen v1 artifacts. Action-aware review eligibility or revised offer timing requires a design revision and new untouched evaluation data, not tuning on this held-out set.

## 5. Approved action-aware v2

- [x] 5.1 Update specifications and implement separate action-aware scheduler with bounded evidence, low-score action triggers and regression tests.
- [x] 5.2 Author and freeze a new balanced 40-conversation corpus and policy/model/prompt hashes before scoring; preserve v1 files.
- [x] 5.3 Run the frozen v2 scheduler against live Bedrock; report grounded metrics, call volume, offer delays and failures without retuning.
- [x] 5.4 Deliver v2 evidence, regression tests and integration instructions with explicit remaining owner checks.

V2 result: docs/evaluations/v2.md and reports/v2-evaluation.json. New corpus: 40 conversations; 24 official AWS MCP calls, 22 schema-valid results, 2 invalid responses rejected; grounded precision 16/16 and conversation recall 16/20. Model, thresholds and v1 artifacts unchanged. The remaining original owner checks remain open.

## Current account decision and acceptance path

The team selected Person 2’s AWS account and authorized credentials for shared work. Fresh live public replay verification succeeded in that same account; see reports/replay-v2-smoke.json. This resolves account selection and confirms provider access, without asserting sponsored billing or public deployment.

Tasks 1.3 and 3.4 retain their original unchecked acceptance conditions. See docs/team-handoff.md for the exact missing evidence: hosted/funding and delivery checks for 1.3, and Person 1’s recorded model acceptance for 3.4. Numerical Chrome parity is already available. No task criteria were removed to force completion.
