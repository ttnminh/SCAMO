# Development guide

Use Python 3.12 for the pinned ML environment and Node.js for JavaScript parity checks. Shell examples below are portable commands. Agent sessions governed by `AGENTS.md` prefix shell execution with `rtk`.

## Setup and verification

```sh
python3.12 -m venv .venv-ml
.venv-ml/bin/pip install -r training/requirements.txt
node training/check-parity.mjs
.venv-ml/bin/python -m unittest contracts.test_contracts evaluation.test_replay evaluation.test_bedrock evaluation.test_scoring evaluation.test_policy_v2 evaluation.test_replay_smoke -v
```

Tests validate schema boundaries, evidence references, chronological replay, expiry, cooldown, action-aware eligibility and saved replay evidence. Provider calls are mocked or read from saved responses. This command does not spend Bedrock tokens.

For real browser inference, serve the checkout on localhost and open `training/parity.html`. A successful Node check alone is not a browser integration test. Existing Chrome evidence is in `reports/browser-parity.json`.

## Training and data reproduction

```sh
.venv-ml/bin/python -m training.corpus
.venv-ml/bin/python -m training.sms
.venv-ml/bin/python -m training.train --budget 20
```

Training rewrites the model export and development reports. Run it in an isolated checkout or compare results against saved hashes when maintaining a frozen release. Do not tune on held-out labels or replace historical results. The SMS command verifies the pinned upstream revision and source hash before producing the sanitized subset.

`notebooks/screening.ipynb` contains an executed CPU workflow with seed 42. It profiles data, checks split isolation, trains baselines, exports the model and runs parity checks. Use a fresh kernel and the pinned environment to reproduce it.

## Reproduce saved evaluations

```sh
.venv-ml/bin/python -m evaluation.v2 prepare
.venv-ml/bin/python -m evaluation.v2_report
.venv-ml/bin/python -m evaluation.replay_smoke complete
```

These commands validate frozen components and saved provider responses without calling AWS. Numeric evidence stays in `reports/`; generated narratives are written under `docs/evaluations/`.

The two public examples are in `data/public-replay.json`. Regenerate their exact v2 previews with `evaluation.replay_smoke prepare`. It rejects split overlap and requires both examples to qualify automatically, without a manual review bypass.

## Live evaluation

Agents use the official AWS MCP `run_script` tool when available. Invoke Bedrock `Converse` with the same prompt, response schema and redacted requests used by the reference reviewer; record actual API-call evidence. Use the selected account and region described in the [operations guide](aws-operations.md).

The SDK harness also supports local reproduction through the authorized credential provider chain:

```sh
.venv-ml/bin/python -m evaluation.run --split demo --manual --bedrock-model global.anthropic.claude-opus-4-6-v1 --region ap-southeast-1 --interval 15 --max-calls 2 --output reports/new-live-run.json
```

`evaluation.run` is the original v1 replay CLI. Use `evaluation.replay_smoke` to prepare v2 public requests; do not present a v1 CLI run as v2 evidence. Use new output filenames. Current live evaluation authorization covers fictional inputs.

## Browser clients

Run `npm ci` and `npm run dev`. The landing page is at `/`, and the conversation editor is at `/thu-ngay`. The editor posts the approved payload to the same-origin `/assess` route. The deployed service owns that route. Without it, the client displays an unavailable assessment.

Run `SCAMO_ASSESS_URL=https://your-host/assess npm run extension` to build the companion. Use the actual hosted endpoint for release. Without an override, packaging uses the production endpoint; assessment still requires explicit preview consent. The command creates the versioned ZIP and its unpacked directory in `dist/`. It also copies the ZIP to `public/downloads/scamo-extension.zip` for the landing page download. Load the unpacked directory from Chrome's extensions page, open the intended Zalo conversation, click ScaMo, then click **Bật theo dõi**. The extension popup also opens the fictional sample editor. Session context is limited to 20 messages and expires after 30 minutes.

## Repository hygiene

Use npm with the committed `package-lock.json`; install reproducibly with `npm ci`. Do not commit a second package-manager lockfile or generated pnpm workspace configuration.

Builds (`.next/`, `out/`, `dist/`, `public/downloads/`), temporary browser runs (`output/`, `.playwright-cli/`), caches and local credentials are ignored. Regenerate the downloadable extension with `npm run extension` before `npm run build`. Removing those directories does not change the deployed Cloudflare release.

Keep source assets such as `extension/icons/` and `public/brand/` in Git. Preserve selected verification images in `reports/ui/` and machine-readable evidence in `reports/`; temporary browser fixtures need not be committed. Frozen corpora, model manifests and evaluation reports remain versioned. Keep `.env.example` free of real keys and keep `.env` local.
