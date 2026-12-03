# Tasks

All dates are in Vietnam time in 2026. Start the three owner workstreams in parallel after agreeing on the interface. Aim for one integrated example by November 30, freeze the submission build December 2, and submit early on December 3 after verifying the cutoff.

## 1. Scope and handoff · November 28

- [ ] 1.1 All three agree on the message envelope, model export and inference format, and `/assess` request and response. Verify that one fictional fixture exercises the agreed message IDs, verdict, and evidence fields across all three workstreams.
- [ ] 1.2 Person 1 verifies personal-machine extension installation for recording. Person 3 records the user-supplied contest requirements and separately verifies the submission cutoff; lack of a Developer Mode ruling does not block the independent web product.

## 2. Person 1 · Chrome extension · November 28–30

- [ ] 2.1 Create a ready-to-load Manifest V3 extension with explicit activation and a Zalo adapter for the current conversation. Verify incoming and outgoing direction, text capture, re-render deduplication, and pause on thread change with two consenting test accounts.
- [ ] 2.2 Implement bounded session context and pause and clear controls. Verify same-thread recovery on reload, cap and expiry, isolation on thread switch, and suppression of stale results after pause or clear.
- [ ] 2.3 Wire model inference, grouped review offers, the redacted preview, and the Vietnamese warning banner into the active chat and extension sample-chat view. Verify strong and accumulated weak signals, one offer or in-flight review per thread, a stable preview, and no repeated offer without new evidence. Verify dismiss, decline, an evidence-backed alert, and an unavailable review without disrupting chat controls.

## 3. Person 2 · Screening model and evaluation · November 28–December 1

- [x] 3.1 Build the labeling rubric from SCAMBENCH and write a fictional Vietnamese MoMo corpus. Verify action, tactic, and evidence labels, scenario-family separation, and held-out coverage of benign, subtle, and out-of-scope cases. Use a reviewed subset of the Vietnamese SMS data for the auxiliary baseline and record attribution and sanitization in the README.
- [x] 3.2 Fit a character n-gram classifier and replay the development chats with the keyword baseline, a single threshold, and the strong-or-accumulated rule. Prioritize a free CPU notebook on Kaggle or Google Colab and verify that a fresh session can run training and export the model. Record timely recall, benign prompt rate, and estimated LLM calls per 100 incoming messages for each setting. Select the setting against the agreed review budget, save the exported weights and metrics outside the runtime, and verify browser and training scores agree on fixed accented, accentless, and abbreviated inputs.
- [x] 3.3 Run the frozen two-stage pipeline on the held-out chats and report timely trigger recall, benign prompt rate, LLM calls per 100 incoming messages, alert precision and recall, and median review latency. Include sample counts, subtle-case misses, and warnings delayed by the wait between reviews. Confirm the two public replay fixtures are separate and exercise one warning and one reviewed benign result.

## 4. Person 3 · Contextual review and deployment · November 28–30

- [ ] 4.1 Implement the tool-free LLM review endpoint and validate verdict, action, and evidence IDs. Verify that fictional risky and benign transcripts return the expected result shape and that malformed, out-of-scope, or unsupported evidence cannot create a warning.
- [ ] 4.2 Review redaction with Person 1 and deploy the HTTPS endpoint with bounded payloads, timeouts, rate and spend limits, server-only credentials, and request-body logging disabled. Verify these settings against a deployed fictional request, exercise decline and timeout, and document provider retention and any restrictions on private-chat review.

## 5. Integration and submission · November 30–December 3

- [ ] 5.1 All three run the November 30 checkpoint on live Zalo Web with scripted fictional content. Verify capture → local trigger → preview approval → hosted verdict → dismissible in-chat alert. If a Zalo blocker remains, timebox the repair and preserve independent trial through the extension replay, with the live limitation documented.
- [ ] 5.2 Person 1 publishes the versioned extension ZIP and writes the at-most-one-page A4 PDF guide leading with the directly usable HTTPS web product URL and trial credentials if required. Include companion extension installation steps if space permits. By December 2, a teammate on a separate machine verifies arbitrary chat input and both example outcomes online without installing anything, then separately verifies extension installation.
- [ ] 5.3 All three freeze the build and assemble the source ZIP with README, pitch PDF, and MP4 by December 2. Verify the README covers setup, stack, reused assets, open-source libraries, datasets, and AI tools. Check that the pitch leads with how coercion and deception develop across chat messages, presents online kidnapping scams and fraudulent scholarship offers as illustrative examples, and states that the December 3 prototype detects pressure linked to MoMo services. Verify the pitch stays within ten slides and the live-product video stays within three minutes. The video should show a chat warning and a benign review. The slide deck is final once submitted.
- [ ] 5.4 Submit the guide, source ZIP, pitch PDF, and video before the confirmed December 3 cutoff. Verify the four uploaded files, public download and endpoint access, and submission confirmation.

## 6. Independent online product release gate

- [x] 6.1 Person 1 builds the web conversation editor with incoming/outgoing turns, shared screening, fixed redacted approval preview, evidence display, dismiss and clear controls; verify edits and clears suppress stale results.
- [ ] 6.2 Person 3 deploys the single full-stack application on EC2 and connects Bedrock Claude Opus 4.6 with verified model/profile ID, HTTPS, server credentials and public rate limits; verify no transcript persistence and honest timeout/quota states.
- [ ] 6.3 All three verify online arbitrary-input risky and benign assessments and explicit below-threshold review against live Bedrock from a separate machine; optional examples must run the same pipeline. Record release URL, revision and smoke-test evidence before submission.
- [ ] 6.4 All three audit the four deliverables against the user-supplied brief: A4 guide <=1 page, source ZIP plus required README declarations, immutable pitch PDF <=10 pages naming target users and Anti-Fraud value, real-running MP4 <=3 minutes. Keep precise submission cutoff separate from the December 3 team target.

## 7. Action-aware integration

- [ ] 7.1 Person 1 integrates action-aware v2 with bounded per-thread pressure/action evidence, exact preview approval and cooldown; verify later low-score action and stale-result suppression in both browser surfaces.

Task 3.3 evidence: reports/v2-evaluation.json, reports/heldout-bedrock-paced.json and reports/replay-v2-smoke.json. Both public replay fixtures qualify automatically under v2, are excluded from train/development and both held-out sets, and return one grounded risk warning and one completed benign review through live Opus 4.6. Approval is simulated in this model-level smoke test; hosted UI and release installation remain tasks 5–7.

The local Next.js editor passed Chromium checks for manual and automatic review, the exact redacted request, evidence display, dismissal, unavailable service, and invalidation of delayed responses after editing or clearing. The MV3 extension loaded in isolated Chromium. A synthetic Zalo DOM verified incoming and outgoing capture, re-render and reload deduplication, thread-switch pause and clear. See `docs/development.md` for packaging. Live two-account Zalo capture, installation on the recording machine for recording, hosted `/assess`, public ZIP publication, and the A4 guide with its verified HTTPS URL still require release evidence.

## 8. Visible image and QR support

- [x] 8.1 Package local QR decoding and Vietnamese/English OCR; add guarded visible-image capture, preview integration and payment-candidate tests.
- [ ] 8.2 Verify the installed MV3 build on live Zalo with fictional incoming images, offscreen loading, thread changes and declined previews; record configured endpoint and version.

## 9. DeepSeek context completeness repair

- [x] 9.1 Await the shared visible-image extraction pass before automatic/manual previews; verify fixed payload, no pre-consent send, preparation deadline and stale-preview suppression with unit tests and synthetic browser evidence.
- [x] 9.2 Clarify cross-turn action/reward/product context and uncertain OCR in the live DeepSeek prompt; validate fictional gift, routine purchase, parcel-only and bank-QR-only inputs. Preserve failed candidate evidence and prevent the legacy negative QR disclaimer from establishing positive MoMo scope.
- [x] 9.3 Explain missing action/tactic evidence and unread visible images in the panel without presenting insufficient evidence as safety. Verify the rendered result using a simulated extension transport. Live personal-account verification remains task 8.2.

Runtime repair evidence: `reports/deepseek-context-review-1.1.3.json`, `reports/ui/image-context-ready.png`, and the Node runtime suite. These are separate from frozen model and held-out evaluation evidence.
