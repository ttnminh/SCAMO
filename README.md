# ScaMo

A two-stage AI pipeline for identifying coercive or deceptive chat requests involving MoMo financial services. A local Vietnamese classifier screens incoming text; contextual review returns a verdict with supporting message IDs after preview approval.

This checkout includes the screening pipeline, landing page, web editor, Chrome extension and a Cloudflare assessment endpoint backed by DeepSeek. See [deployment and consent](docs/deepseek-deployment.md) for the live URL, secret handling and release checks.

## Documentation

Start with the [documentation index](docs/README.md). It includes the [architecture](docs/architecture.md), [development guide](docs/development.md), [integration contract](docs/interfaces.md), [evaluation results](docs/evaluation.md) and [team handoff](docs/team-handoff.md). Specifications and task checklists remain in `openspec/`.

## Local setup

Requires Python 3.12 and Node.js.

```sh
python3.12 -m venv .venv-ml
.venv-ml/bin/pip install -r training/requirements.txt
node training/check-parity.mjs
.venv-ml/bin/python -m unittest contracts.test_contracts evaluation.test_replay evaluation.test_bedrock evaluation.test_scoring evaluation.test_policy_v2 evaluation.test_replay_smoke -v
```

These checks use saved artifacts and mocked provider boundaries; they do not invoke Bedrock. Training and live evaluation instructions are in the development guide.

## Technology and reused assets

The implementation uses Python, NumPy, SciPy, scikit-learn, JSON Schema, browser JavaScript and AWS Bedrock Claude Opus 4.6. Notebook tooling and Playwright support reproducibility and browser verification. The current deployment serves a Next.js static export and a Cloudflare Worker through Wrangler CLI. Frozen Bedrock evaluation remains separate from the live DeepSeek service.

The auxiliary Vietnamese SMS subset is attributed to `trannguyenthaituan/vietnamese_sms_dataset` under CC BY 4.0 and is sanitized as documented in its provenance file. SCAMBENCH informs the labeling approach; its dataset is not included in training. OpenAI Codex assisted implementation, fictional data and labeling. Claude Opus 4.6 produced the recorded live assessments. See [assets and attribution](docs/assets.md) for sources and modifications.

Measured results use small AI-authored fictional corpora. They do not establish real-world fraud accuracy. No repository-wide software license has been selected.
