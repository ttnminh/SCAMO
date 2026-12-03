# Integration contract

Contract version `1.0` uses JSON Schema draft 2020-12. Schemas in `contracts/` reject unknown fields. Team leader approval is recorded in the OpenSpec task evidence.

## Local message envelope

```json
{
  "schemaVersion": "1.0",
  "platform": "zalo",
  "threadKey": "local-thread",
  "messageKey": "local-message",
  "direction": "incoming",
  "text": "Visible chat text",
  "sequence": 0
}
```

`platform` is `zalo` or `web`; `direction` is `incoming` or `outgoing` relative to the protected user. IDs and sequence support deduplication and chronological order. Thread and message identity remain local; the reviewer receives request-local turn IDs.

## Assessment

The request is `{schemaVersion, requestId, turns:[{id, role, text}]}`. It contains 1–20 ordered turns, unique IDs and at most 4,000 characters per text. Roles are `incoming` and `outgoing`; they are data, not LLM system roles. The approved preview must be the exact transmitted payload.

The response is `{schemaVersion, requestId, verdict, action, tactic, actionEvidenceIds, tacticEvidenceIds}`.

| Field | Allowed values |
|---|---|
| `verdict` | `possible_risk`, `no_relevant_risk_found`, `insufficient_evidence` |
| `action` | `wallet_topup`, `payment`, `transfer`, `pay_later_payment`, `quick_loan`, `none` |
| `tactic` | `authority`, `urgency`, `secrecy`, `reward`, `social_proof`, `relationship_pressure`, `escalation`, `other`, `none` |

A risk response needs a non-`none` action and tactic plus both evidence sets. `contracts/validate.py` checks unique turn IDs, matching request IDs and references to existing turns. Reference validation alone does not establish that the cited text semantically supports the claim.

Clients additionally verify the active thread and review generation before rendering. Timeout, quota failure, invalid output or stale context must not become a safe verdict. HTTP status mapping and deployed limits belong to the hosted service implementation.

## Model artifact

`artifacts/screening-model.json` contains normalization, n-gram range, vocabulary, aligned weights, intercept and trigger configuration. Features are binary n-gram presence. Python and browser inference must agree within absolute score error `1e-6` and make identical decisions at both configured thresholds.

Use `training/inference.mjs` for browser scoring. `evaluation/policy_v2.py` is the reference scheduling behavior. Person 1 must implement the same context, preview, cooldown and invalidation rules in the browser; exporting model weights does not complete that integration.

## Fixtures and checks

`contracts/fixtures/handoff.json` is an authored schema fixture, not a provider response. `data/public-replay.json` contains the two fictional replay examples verified against live v2 assessment. Expected labels are test metadata and must not drive the displayed verdict.

```sh
.venv-ml/bin/python -m contracts.validate
.venv-ml/bin/python -m unittest contracts.test_contracts -v
```
