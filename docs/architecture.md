# Architecture

The pipeline separates local screening from contextual assessment. Both the planned web application and extension consume the same model and assessment contracts.

```mermaid
flowchart LR
    A[Incoming chat text] --> B[Local model scores]
    B --> C[Retained pressure candidate]
    A --> D[Incoming MoMo action candidate]
    C --> E[Action-aware review eligibility]
    D --> E
    E --> F[Fixed redacted preview]
    F --> G[User approval]
    G --> H[Hosted assessment / Bedrock]
    H --> I[Schema and evidence validation]
    I --> J[Vietnamese result with evidence]
```

## Local screening

The classifier is logistic regression over binary character n-grams of length 2–5. It uses NFC normalization, lowercase conversion and a shared whitespace definition. The exported artifact contains the vocabulary, weights, intercept and trigger configuration. Scores are screening signals, not calibrated fraud probabilities.

The frozen model selects a single threshold of 0.2. The reference scheduler also supports accumulated weaker signals. Context contains at most 20 turns retained for less than 30 minutes. Outgoing turns provide context but do not create incoming screening triggers.

## Action-aware scheduling

The v2 scheduler retains qualifying pressure locally until an incoming supported-action candidate is visible in the retained context. A later MoMo action can qualify even when its classifier score is low. The lexical action gate controls review eligibility; contextual assessment still decides whether the evidence supports a warning.

Nearby triggers are grouped for two seconds. Offers and in-flight reviews are limited per conversation; a 60-second cooldown follows simulated approval or decline in the replay harness. A subsequent offer requires new evidence. Once displayed, a preview must remain fixed. Browser integration must discard stale results after edits, pause, clear or thread changes.

The v1 scheduler is retained for reproducibility. Its early previews frequently lacked the later financial request. V2 uses a separately frozen corpus and preserves the original model, thresholds and prompt.

## Contextual assessment

The reviewer targets `global.anthropic.claude-opus-4-6-v1` in `ap-southeast-1`. It receives approved redacted turns with request-local IDs, has no tools and returns a bounded verdict, action, tactic and evidence IDs. Invalid output becomes an unavailable assessment, not a benign result.

Live evaluations have used the SDK and the official AWS MCP server. The public `/assess` service is a separate deployment. Next.js on EC2 is the selected full-stack architecture; Cloudflare Pages is optional for static distribution. Browser clients must not hold AWS credentials.

## Ownership

| Workstream | Responsibility |
|---|---|
| Person 1 | Web assessment UI, Chrome extension, browser integration and packaging |
| Person 2 | Data, labeling, training, model exports, evaluation and the team-selected AWS account |
| Person 3 | Hosted assessment route, deployment, runtime access, operational limits and provider settings |
