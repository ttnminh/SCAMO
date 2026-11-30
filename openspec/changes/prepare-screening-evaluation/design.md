## Context

See proposal.md. The parent change owns live monitoring and hosted review; this change owns Person 2 deliverables and shared handoff fixtures. The data, model export and reference evaluation pipeline are implemented. Browser integration and hosted service acceptance remain separate owner checks; see docs/team-handoff.md.

## Goals / Non-Goals

**Goals:** Reproducible CPU training, stable JavaScript inference and honest prototype measurements.

**Non-Goals:** Implementing Zalo capture, training a foundation model, Messenger/Telegram adapters or claiming population-level fraud accuracy.

## Decisions

- Propose Next.js as the single hosted full-stack framework on EC2: one deployment can serve UI, downloads and `/assess`. Cloudflare Pages is optional static distribution, not the assumed Next.js server runtime. A standalone MV3 extension and Python training are necessary separate runtime artifacts. This is a proposal choice, not an existing dependency.
- Bedrock with requested Claude Opus 4.6 is the target reviewer. The team uses Person 2’s selected AWS account and authorized credential context. Profile, region and access have been verified by live evaluation. Person 3 coordinates hosted runtime configuration; funding coverage remains a separate recorded check. If Bedrock Agents is used, configure no action groups or external tools; mocks validate contracts only and never count as live results.
- Envelope v1: `{schemaVersion, platform, threadKey, messageKey, direction, text, sequence}`. `platform` initially supports `zalo|web`; direction is `incoming|outgoing`; sequence is monotonic within a verified thread. Future adapters normalize to this contract. Thread identifiers remain local.
- `/assess` proposed input: `{schemaVersion, requestId, turns:[{id, role, text}]}` with request-local IDs, `incoming|outgoing` roles, at most 20 approved redacted turns. Output: `{schemaVersion, requestId, verdict, action, tactic, actionEvidenceIds, tacticEvidenceIds}`. Verdicts follow the parent change. Use the action/tactic enums defined in the parent design and freeze them in JSON Schema with Persons 1 and 3; unknown values or missing evidence invalidate a risk result.
- Train deterministic character n-gram logistic regression on fictional conversations. Compare keyword and single-threshold alternatives. Treat SMS labels as auxiliary spam labels, never conversation manipulation ground truth. Export explicit preprocessing and TF-IDF parameters if used, vocabulary, weights, intercept, version and hashes; parity tolerance proposal: absolute score error <= 1e-6.
- Start with one strong signal or two distinct weak signals among five incoming turns, one pending review per thread and 60-second cooldown. Select thresholds on development only after recording a numeric review budget. Replay all messages in order; outgoing turns provide context but do not increment incoming-message metrics. Measure timely recall by the labeled first qualifying MoMo action turn.
- Target at least 40 held-out conversations, 20 risky and 20 benign, including subtle, accentless and out-of-scope cases. Keep public risky/benign replay fixtures separate. Report both all-approved benchmark call volume and actual approved live calls; record provider/model version, latency, failures and cost separately.
- Personal-machine installation and recording satisfy the immediate demo objective. Independent HTTPS web use with arbitrary chat input is the primary release gate; extension installation is separate. The exact submission cutoff remains to be checked independently from the December 3 team target.

## Risks / Trade-offs

- Small synthetic corpus -> report counts, family coverage, uncertainty and errors; no broad accuracy claims.
- Framework/model availability assumptions -> validate deployment and Bedrock access before full pipeline runs.
- Transfer risk -> the supplied ACL PDF is now verified, but single-message findings do not establish Vietnamese multi-turn accuracy. Use its evidence-grounded labeling approach and independently review our conversation labels. The user-supplied contest brief is the acceptance source; no further organizer interpretation is needed for the web use path.
- SMS sensitive patterns -> sanitize before inclusion and attribute CC BY 4.0 source.

## Migration Plan

Deliver contracts and one fixture first, then corpus manifest and baseline, then versioned model and parity vectors, finally frozen evaluation. Keep previous artifacts and hashes for rollback. Parent checklist completion requires actual implementation evidence.

## References

- https://techday.momo.vn/topic.html (requirements supplied verbatim by the user on November 30, 2026; exact cutoff not supplied)
- https://aclanthology.org/2026.findings-emnlp.404 (PDF verified during ACL review)
- https://huggingface.co/datasets/trannguyenthaituan/vietnamese_sms_dataset (auxiliary dataset; CC BY 4.0)

## Verified research interpretation and corpus decisions

SCAMBENCH (Li et al., 2026), sections 3–5, separates persuasion, red flags and severity with evidence spans. It contains 1,836 scam and 1,834 non-scam messages. Its curation removes messages shorter than 20 words; do not copy this filter into short-chat training. Agreement calibration was small, so AI labels are suggestions rather than ground truth. Reviewed source: https://aclanthology.org/2026.findings-emnlp.404.pdf.

For our labels, keep action, tactic, evidence turn IDs and first qualifying action turn separate. Greetings alone do not establish relationship pressure; follow-ups alone do not establish escalation; accentless text and loan mentions alone do not establish manipulation. Preserve short turns. Pair overt and subtle variants in one scenario family and split; re-annotate rewritten variants rather than inheriting a risk label after its evidence disappears. Severity is optional analysis metadata, not a release warning condition. Record ambiguous cases as insufficient evidence.

Automatic-trigger evaluation follows the frozen screening policy. Explicit web-requested review bypasses the eligibility threshold but preserves preview approval, redaction and evidence validation; report it separately. Both surfaces consume identical weights and assessment contracts.

## Action-aware v2 (approved)

Use a separate policy_v2 module; v1 remains reproducible. Keep scored pressure evidence within the same 20-turn/30-minute context. Incoming financial-action candidates mention MoMo or a supported credit product and an action verb, including accentless forms. This conservative lexical gate is not a fraud classifier or proof of a requested action. Pressure without an action stays local. A new action after pressure creates new eligibility even if its own score is below the model threshold; action-before-pressure also qualifies while both remain retained. Preserve exact preview approval, two-second grouping, 60-second cooldown and fresh-evidence requirements. Record the grouping delay explicitly rather than silently relaxing timely metrics. Freeze new corpus, policy, model and prompt hashes before evaluating; no threshold tuning on the new set.
