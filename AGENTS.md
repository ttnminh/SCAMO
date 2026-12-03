# ScaMo repository instructions

## Start here

Read `docs/README.md` and the relevant OpenSpec change before changing behavior. Requirements and task status live in `openspec/`; `docs/` contains the readable product and engineering documentation. Generated evidence belongs in `reports/`, models and freeze manifests in `artifacts/`.

## Working scope

The implemented package covers data, training, inference contracts and evaluation. Web and extension features are separate workstreams. Do not claim they are deployed or integrated from a model-level smoke test. Preserve other contributors' edits and keep changes within the requested scope.

Use existing OpenSpec workflows. Mark a task complete only when every stated acceptance condition has evidence. Contract approval, browser numerical parity, owner acceptance and deployed service readiness are distinct facts. Do not weaken a task definition to make it complete.

## Frozen experiments

V1 and v2 models, corpora, prompts, policies and saved results are frozen as recorded by their manifests. Do not retune on held-out outcomes or silently overwrite historical results. Training commands rewrite artifacts; use an isolated checkout or explicit new version for experiments. Read freeze checks before changing scheduler code.

Public replay fixtures must remain separate from training, development and held-out corpora. Expected labels are test metadata, never a source of displayed live verdicts. Report invalid outputs and service failures separately from negative assessments. Use evidence visible in the approved prefix when scoring warnings.

## AWS access

The team selected Person 2's AWS account and authorized credential context. Prefer the official AWS MCP tools for AWS work when available and inspect actual API-call evidence. Use the normal SDK credential chain for authorized local reproduction. Never display, commit, copy into client code or package credentials. A local successful call is not proof of hosted endpoint readiness or billing sponsorship.

The current reviewer uses `global.anthropic.claude-opus-4-6-v1` in `ap-southeast-1`, without tools. Respect observed quotas, bounded call counts and the approved review-volume budget. Live evaluation authorization currently covers fictional inputs.

## Verification

Use Python 3.12 and the pinned environment. Run focused checks appropriate to the change:

```sh
rtk proxy .venv-ml/bin/python -m unittest contracts.test_contracts evaluation.test_replay evaluation.test_bedrock evaluation.test_scoring evaluation.test_policy_v2 evaluation.test_replay_smoke -v
rtk proxy node training/check-parity.mjs
rtk proxy openspec validate prepare-screening-evaluation --strict
rtk proxy openspec validate detect-momo-chat-manipulation --strict
```

The unit suite must not invoke AWS. Browser parity requires actual browser evidence, not only Node output. Keep documentation links and report-generation paths valid when reorganizing files.

## Documentation

Use plain professional English for repository documentation unless the user requests another language. State implemented behavior, measured results and remaining work precisely. Keep the root README concise. Put substantial guides and evaluation narratives in `docs/`; retain schemas and machine-readable evidence in their existing technical directories.
