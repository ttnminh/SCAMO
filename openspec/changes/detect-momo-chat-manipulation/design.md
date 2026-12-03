# Design

## Context

The repository contains the screening model, datasets, contracts and reference evaluation pipeline; browser application and hosted deployment work remain open. Three people have until December 3, 2026. The primary judge-facing flow is an independently usable HTTPS web application accepting user-supplied ordered chat text and optional fictional examples. The extension is the live-Zalo companion and personal-machine recording path. The user-supplied contest brief establishes online use and submission formats; an organizer ruling on Developer Mode is not a prerequisite for the web path. [Challenge brief](https://techday.momo.vn/topic.html)

## Goals / Non-Goals

**Goals**

- Share one pipeline and warning component between live Zalo capture and fictional replay.
- Keep the screening fast enough for incoming text and make the contextual result traceable to messages the user can see.
- Give the three workstreams a fixed data contract on day one.

**Non-Goals**

- Historical sync, hidden attachment retrieval, or direct access to chat service internals.
- Model tools, external browsing, sending chat replies, or performing financial actions.
- Native chat clients, wallet integration, and population-level fraud accuracy claims.

## Decisions

### Hosted application and ownership

Use one Next.js full-stack application on EC2 for the online assessment UI, versioned artifacts and `/assess`. Cloudflare Pages is optional static hosting for downloads, not the required server runtime. Person 1 owns the web assessment UI and extension; Person 2 (user and assistant) owns corpus, screening exports and evaluation; Person 3 owns hosted routes, Bedrock and operations. Target Bedrock Claude Opus 4.6; use Person 2’s team-selected account and authorized credential context. Model/profile access and region are verified; sponsored coverage is recorded separately before claiming it. If Bedrock Agents is used, it has no action groups or tools. Credentials stay server-side.

Web users enter or edit incoming/outgoing turns, up to 20, run the shared local classifier, approve a fixed redacted preview and receive a live verdict from the same endpoint as the extension. Provide an explicit user-requested assessment even below the screening threshold; report this separately from automatic-trigger evaluation. Editing or clearing input invalidates pending results. Display evidence in the web conversation panel with the same fixed Vietnamese guidance. No login is planned; add bounded public rate limits and clear quota/unavailable states. Examples are optional and do not replace arbitrary input. Browser retention is temporary; no server transcript persistence.

### Shared contracts

Envelope v1 is `{schemaVersion, platform, threadKey, messageKey, direction, text, sequence}` with platform `zalo|web`, direction `incoming|outgoing`, chronological sequence and local thread identity. Messenger and Telegram adapters are future work. Assessment request is `{schemaVersion, requestId, turns:[{id, role, text}]}` with request-local unique IDs and roles `incoming|outgoing`. Response is `{schemaVersion, requestId, verdict, action, tactic, actionEvidenceIds, tacticEvidenceIds}`. Action enum is `wallet_topup|payment|transfer|pay_later_payment|quick_loan|none`; tactic enum is `authority|urgency|secrecy|reward|social_proof|relationship_pressure|escalation|other|none`. A risk verdict requires non-none action and tactic and nonempty valid evidence arrays. Unknown enums, duplicate turn IDs and unsupported versions fail validation. Match request ID and local generation before rendering.

### Capture and session recovery

Use a Manifest V3 extension with `activeTab`, user-initiated injection, and a single Zalo Web adapter for rendered incoming and outgoing text. The adapter observes the open message list and emits the shared v1 envelope in chronological order. Prefer a stable thread and message identity exposed by the UI. Pause and display an unavailable state if thread identity is ambiguous. Keep the most recent 20 messages for 30 minutes in `chrome.storage.session` under the verified thread key. Require a new activation after a page reload. Compare current thread and review generation before displaying a result, so late responses cannot cross threads or reappear after deletion. Capture from the page DOM keeps the first build independent of chat APIs and account credentials. [Chrome activeTab](https://developer.chrome.com/docs/extensions/develop/concepts/activeTab), [Chrome extension storage](https://developer.chrome.com/docs/extensions/reference/api/storage)

### Stage 1 uses a small, high-recall browser model

Train character n-gram logistic regression offline and export the vocabulary and weights with a deterministic normalization and inference path for the extension. Try accented and unaccented text, slang and abbreviated MoMo product mentions. Score each incoming message. As a starting rule, retain a thread-local pressure candidate after one strong score or two weaker scores on distinct messages among the last five incoming messages. This gives subtle signals a chance to accumulate while keeping isolated weak signals local.

Prioritize a free CPU notebook on Kaggle or Google Colab for classifier training, threshold experiments, and evaluation. Keep the notebook and export steps portable and save the resulting artifacts outside the runtime so another session can pick up the work. Person 2 can also use AWS if they confirm access and budget. The extension ships the exported weights, and the hosted LLM endpoint runs independently of the training notebook. [Kaggle Notebooks](https://www.kaggle.com/docs/notebooks), [Google Colab FAQ](https://research.google.com/colaboratory/faq.html)

Replay the development chats in message order. Compare a keyword baseline and a single score threshold with the strong-or-accumulated rule. For each setting, measure the share of risky threads offered review by the annotated MoMo request, the share of benign threads prompted, and LLM calls per 100 incoming messages assuming every offer is approved. Check the subtle cases separately. Agree on a review budget before tuning the strong-or-accumulated rule. Choose the thresholds with the best timely recall within that budget, and freeze them before the held-out run. Record any missed cases that the budget introduces.

Keep one pending offer or in-flight review per thread. Group nearby triggers before presenting the preview, and keep the preview fixed once displayed so approval covers the exact payload sent. Start with a 60-second interval after approval or decline before offering another review in that thread. During the interval, retain qualifying new evidence locally and reconsider it when the interval ends if the thread is still active and the evidence is still recent. Require new qualifying evidence before offering another review of that thread. An explicit retry of a failed review can reuse its approved preview while it remains eligible, with a fresh user action and the same in-flight limit.

### Evidence and evaluation

Use SCAMBENCH’s persuasion strategies, red flags, and evidence spans as inputs to the labeling rubric. Label the pressure tactic and the requested action independently so the evaluation can distinguish a manipulation pattern from the prototype’s MoMo eligibility rule. Include cases where signals are spread across turns or expressed without obvious words. Its reported drop on rewritten samples motivates a separate subtle-cue slice. [SCAMBENCH paper](https://aclanthology.org/2026.findings-emnlp.404/)

Use VnExpress’s reporting as qualitative context for fictional Vietnamese test chats. Include observable cues such as claimed authority, pressure to keep the conversation secret, urgency, and requests for money after trust-building. Annotate the turns that support each label. Include a case where the pressure is visible but no qualifying MoMo action is requested. [VnExpress reporting](https://vnexpress.net/nhung-ke-lua-dao-thao-tung-tam-ly-nan-nhan-the-nao-4902901.html)

Write fictional MoMo test chats around three documented pretexts: part-time commissions tied to credit, a false credit-score claim from a purported friend, and a purported MoMo representative tying a reward to a financial action. Pair these with routine payment or neutral credit conversations that use similar vocabulary. Label evidence visible in the chat and the first turn that makes the requested action clear. The review uses the wording around a QR code or link as context and never opens the link or analyzes the QR image. [Ministry of Public Security case report](https://mps.gov.vn/bai-viet/bat-2-doi-tuong-lua-hang-chuc-nan-nhan-mo-vi-dien-tu-the-tin-dung-de-chiem-doat-hang-ty-dong-d22-t44988), [Tuổi Trẻ reader account](https://tuoitre.vn/sap-bay-vay-ho-tang-diem-tin-dung-qua-momo-viettel-money-cake-nguoi-bi-hai-can-lam-gi-100260818204908324.htm), [MoMo fraud-prevention guidance](https://www.momo.vn/an-toan-bao-mat/blog/cach-nhan-biet-lua-dao-tren-mang-5160)

The Vietnamese SMS dataset offers roughly 3,000 single-message examples labeled legitimate or spam/scam. Use it for a quick auxiliary screening baseline and optionally include manually reviewed, relevant examples if they improve development-set performance. Treat raw labels as SMS labels. Audit and sanitize samples before using them, since the viewer includes numeric verification-code patterns. Credit the CC BY 4.0 source and describe any modifications in the submission README. [Vietnamese SMS dataset](https://huggingface.co/datasets/trannguyenthaituan/vietnamese_sms_dataset)

Author fictional Vietnamese conversations for the actual task. Label the risky action, persuasion tactic, and supporting turn IDs. Include wallet top-ups and transfers, pressured Ví Trả Sau payments and Vay Nhanh borrowing, ordinary repayments and bill splitting, neutral discussions of loan costs, non-MoMo pressure, accentless messages, and pressure with subtle wording. Split by scenario family to keep paraphrases together and keep public demo fixtures outside the held-out set. Aim for at least 40 held-out conversations balanced across risky and benign cases. Report counts and errors alongside Stage 1 trigger recall, end-to-end alert precision and recall, review rate, and median review latency. Treat these results as prototype measurements.

### Stage 2 uses one constrained LLM call

When pressure and action candidates qualify under the approved v2 rule, show a review prompt in the chat and a read-only redacted preview that the user can approve or decline. Mask identifiable fields where detectable, including URLs, phone numbers, emails, account numbers, and verification codes. Send only the verified preview to `POST /assess` over HTTPS as ordered turns with request-local IDs and speaker roles. The response contains `verdict`, a bounded MoMo action and tactic enum, and separate evidence IDs for the tactic and action. Use `possible_risk`, `no_relevant_risk_found`, and `insufficient_evidence` as verdicts. Validate schema and verify that the referenced turn IDs exist before mapping them back to the local context. Keep provider credentials server-side, disable transcript and request-body logging, use request size and rate limits and a provider spend cap, and check provider retention terms before enabling private-chat review. Test with fictional chats until those terms are understood. Treat chat text as untrusted input and give the reviewer no tools. A single call is enough to classify the context and return evidence.

### Alert and judge replay

Mount an extension-owned dismissible banner inside the active chat panel. Render evidence as escaped text from the current thread, and derive the safe next step from fixed Vietnamese copy. Example warning copy is “Cảnh báo. Có dấu hiệu bạn đang bị thúc ép thực hiện giao dịch qua MoMo. Hãy tạm dừng và xác minh qua kênh chính thức.” Show the specific action and supporting turns in expandable details. Never insert a message into the composer or block chat controls. Replay uses an extension-owned sample chat, the same evidence and warning component, model weights, and hosted review. Include one subtle risky case and one routine MoMo case that reaches contextual review. Label both as fictional and run the live pipeline on demand.

## Risks / Trade-offs

- Zalo DOM changes or unstable message IDs → Test the supported adapter on real Zalo Web using consenting test accounts by November 30. Keep a replay path available for independent trial and disclose any live capture limitation.
- Missing subtle cases or prompting too often → Report timely recall and review volume together. Check whether the wait between reviews delayed a warning and report those cases separately from model misses.
- Unverified model citations or instructions embedded in chat → Use schema and ID validation, controlled warning language, and benign defensive robustness cases.
- Endpoint outage or slow response → Bound provider time and allow eligible retries. Preserve local screening and report that context review is unavailable.
- Device restrictions on Developer Mode → Keep web assessment independently usable; test extension installation separately for the live-Zalo demonstration.

## Migration Plan

Deploy the Next.js application and HTTPS review endpoint; verify arbitrary user-entered risky and benign conversations and optional examples from a separate machine. Verify quota/error states and actual Bedrock use; canned verdicts cannot pass release acceptance. Publish one versioned, ready-to-load ZIP with the correct manifest location and endpoint configured. Use that same build for a clean-profile smoke test and the demo recording. Keep the previous verified bundle and endpoint revision available for rollback if the final build breaks.

## Approved action-aware scheduling revision

Automatic pressure signals stay local until a supported incoming MoMo financial-action candidate is also present in retained context. A later low-score action counts as new review evidence. The separate v2 scheduler preserves the v1 model and prompt and is evaluated on new frozen data; action candidates alone never create warnings.

## Visible image extraction (December 3 revision)

After activation, process bounded visible chat-image crops locally through packaged OCR and QR decoding in an offscreen document. Include extracted uncertain text in the approval preview, not raw images or raw QR payloads. Decoded payment QR is an additional review-offer path even below the pressure threshold; it does not establish risk or MoMo identity. Validate current tab/thread and discard stale extraction. See docs/extension-review-dec03.md for limits and live-installation checks.

## December 3 runtime and UI revision

The team selected DeepSeek for live third-party assessment and Wrangler CLI deployment. Serve the existing Next.js static export and `/assess` through a Cloudflare Worker. Keep the provider key in a Worker secret populated from the local `.env`, never in the browser. Each preview identifies DeepSeek, requires an unchecked consent checkbox and a separate explicit send action. No request occurs on checkbox selection or monitoring activation. Preserve the frozen AWS evaluation as historical evidence. The extension uses the landing page's neobrutalist tokens, one tracking toggle, Clear and a top-right accessible SVG close control, with no model-score display or manual image-scan button.
