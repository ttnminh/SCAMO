# ScaMo screening and evaluation

## Why

Person 2 (the user and assistant) needs a reproducible Vietnamese screening and evaluation package to deliver tasks 3.1–3.3 of detect-momo-chat-manipulation. The web product, extension and hosted reviewer need fixed interfaces before integration.

## What Changes

- Deliver fictional conversation labels, leakage-safe splits, reproducible training, browser-compatible exports and a frozen end-to-end evaluation report.
- Specify a platform-neutral envelope with Zalo Web first; Messenger and Telegram Web remain future adapters.
- Prefer one full-stack framework for the hosted application; propose Next.js on EC2, with Cloudflare Pages optional for static downloads only. The extension remains a separate browser artifact and training remains Python.
- Target AWS Bedrock Claude Opus 4.6 for contextual review, subject to account, region, model identifier and sponsored-credit verification. Agent integration must remain tool-free.
- Record personal-machine extension installation and demo recording as the immediate installation objective; independent online web use is the primary judge release check; extension installation is a companion check.

## Capabilities

### New Capabilities

- `screening-evaluation`: Reproducible corpus, model export, shared contract and leakage-safe evaluation for Person 2.

### Modified Capabilities

None. This supplements the active prototype change without duplicating its monitoring or warning requirements.

## Impact

Planned outputs: data/, notebooks/, training/, artifacts/, evaluation/, contracts/ and reports/. Person 1 consumes model artifacts and fixtures; Person 3 provides the Bedrock-backed assessment endpoint. No application implementation is included in this proposal. Existing prototype tasks remain the parent delivery checklist.

## Approved v2 revision

User approved on November 30, 2026: retain recent local pressure evidence and treat a subsequently observed MoMo action candidate as new review evidence. Defer automatic contextual offers until both are present in the retained incoming context. Preserve v1 model, thresholds, prompt and reports; evaluate the new scheduler on a separately frozen fictional corpus. Candidate matching controls review eligibility only; LLM evidence validation still controls warnings.
