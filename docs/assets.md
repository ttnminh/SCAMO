# Assets and attribution

## Research

Huaye Li, Siyu Huang and Jinkyung Katie Park. 2026. [SCAMBENCH: A Multi-Dimensional Scam Benchmark through Human-AI Collaborative Data Construction](https://aclanthology.org/2026.findings-emnlp.404/). Findings of EMNLP 2026, pages 8540–8563.

The paper's evidence-based annotations and cue-removal evaluation informed the rubric. Its single-message findings do not establish accuracy for Vietnamese multi-turn conversations. The SCAMBENCH dataset was not copied into model training. A supplied local PDF is retained in `docs/references/` when available.

## Auxiliary dataset

Source: [trannguyenthaituan/vietnamese_sms_dataset](https://huggingface.co/datasets/trannguyenthaituan/vietnamese_sms_dataset), licensed CC BY 4.0. The repository redistributes a 16-row auxiliary sample selected from a pinned upstream revision. URLs, bare domains, email patterns and digit sequences were masked; original labels remain under `smsLabel`.

The revision, source hash, selection procedure and modifications are in `data/sms_provenance.json`. `training/sms.py` reproduces the subset and checks the source hash. The sample supports a separate SMS baseline; its labels are not conversation-level manipulation ground truth. The baseline groups exact normalized duplicates across folds, while near-duplicates remain a limitation.

## Authored data and software

The conversation corpora and replay fixtures are fictional and were authored with AI assistance. No real private chat was used. Labels were reviewed with AI assistance; no independent human agreement score is claimed.

NumPy, SciPy and scikit-learn provide CPU training. JSON Schema validates boundaries. Boto3, botocore and awscrt support local provider access. Jupyter supports the notebook workflow; Node.js and Playwright support inference verification. Versions are pinned in `training/requirements.txt`; upstream licenses apply.

## AI disclosure

OpenAI Codex assisted code, documentation, fictional examples, labels and review. AWS Bedrock Claude Opus 4.6 produced the recorded live assessments. Saved expected fixture labels are test metadata and must not replace live assessment in the product.

The team has not selected a repository-wide software license. The auxiliary dataset retains its source attribution and license obligations.

## Local image analysis

The extension packages jsQR 1.4.0, Tesseract.js 6.0.1, its WASM core and Vietnamese/English language data from the pinned npm packages. Upstream license files apply. The qrcode package is a development-only dependency for synthetic non-payable test images. The supplied personal payment QR is not included in the fixtures.
