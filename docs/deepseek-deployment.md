# Cloudflare deployment and DeepSeek review

The live service is https://scamo.ttpemc.workers.dev. Next.js exports the existing landing page and editor as static assets. A Cloudflare Worker serves `/assess` and delegates other routes to those assets. Deployment uses Wrangler CLI, as requested by the team. The original AWS evaluation artifacts and measurements remain unchanged; their results must not be attributed to DeepSeek.

## Consent and data flow

Each preview names DeepSeek as a third-party recipient and requires an unchecked consent box plus an explicit send action. The send button stays disabled until consent is checked. Ticking the box alone sends nothing. The request remains the exact redacted preview; no original image is uploaded. The worker requires the consent header, validates the request and evidence references, and performs one tool-free DeepSeek call. No automatic provider fallback is used.

The existing redactor does not remove every personal name; the consent text states this limitation. Do not claim anonymity. Invalid evidence, timeout, quota or provider failure produces an unavailable review, never a safe verdict.

## Secrets

The local `.env` key `DSH` was mapped to the Cloudflare secret `DEEPSEEK_API_KEY`. The helper also accepts the conventional `DEEPSEEK_API_KEY` variable. Secret upload passes the value through stdin and never through command arguments or client assets. `.env` and local Wrangler state are ignored. The provider key is not bundled into the extension or static site.

## Runtime limits

The worker accepts at most 20 unique-ID turns, 4,000 characters per turn and 100,000 request bytes. DeepSeek requests use JSON output, 800 maximum output tokens and a 20-second provider deadline (25 seconds in the extension transport and 30 seconds in the review controller). The configured edge rate limit is 10 requests per IP per minute. Worker observability is disabled and no transcript storage is implemented. This rate limit bounds request volume, not a provider billing-account spend ceiling.

## Build and deploy

```sh
npm install
node scripts/upload-deepseek-secret.mjs
SCAMO_ASSESS_URL=https://scamo.ttpemc.workers.dev/assess npm run extension
npm run build
npx wrangler deploy
```

The Worker must exist before uploading its secret with this helper. The project uses `wrangler.jsonc`; static assets come from `out/`. Packaging creates `dist/scamo-extension-1.1.3.zip` and the landing-page download at `public/downloads/scamo-extension.zip`. The ZIP includes OCR assets and the configured HTTPS endpoint. Build the extension before the web export so the public download matches the source manifest.

## Verification

The Node suite covers consent rejection, invalid requests, unknown evidence, rate limiting, origin handling and existing extension behavior. Provider access uses fictional risky and benign smoke requests. Browser QA checks the companion panel with synthetic Zalo DOM and a simulated extension runtime; it does not establish installed-extension behavior on a signed-in Zalo account. The live editor and downloadable ZIP require a final user installation check after replacing the old build.

## Manual review and troubleshooting

With monitoring enabled and retained messages available, **Đánh giá hội thoại** opens a review preview without requiring a local trigger or waiting for the automatic-review cooldown. It never sends immediately: the user must check consent and explicitly send. Switching conversations invalidates the pending review.

Version 1.1.2 preserves error codes across the endpoint, background worker and panel. The panel distinguishes rate limits, timeouts, provider configuration failures and an unavailable extension connection. Retry opens a fresh consent preview. Packaging defaults to the production HTTPS assessment endpoint; `SCAMO_ASSESS_URL` can override it.

A reproduced background-worker error affected sample-page senders without `sender.tab`; the worker now supports those senders and obtains Zalo origin from the sender URL when needed. This reproduction does not establish the cause of a previously captured generic error on a personal Zalo session. A fictional production request returned HTTP 200 during diagnosis. After an update, replace the old unpacked extension folder, reload the extension and reload Zalo before checking again.

## Context completeness and insufficient evidence

Version 1.1.3 waits for the current bounded image-extraction pass before freezing either an automatic or manual preview. Concurrent preview attempts share that pass. Preparation times out visibly after 30 seconds, and pausing or changing the conversation suppresses stale previews. The preview identifies unread visible images; partial QR-only extraction does not permanently mark failed OCR as complete. Raw images remain local and the consented payload remains immutable.

The live reviewer reads action, reward and MoMo references across turns, including uncertain OCR where the wordmark is split as `mo mo`. A bank QR does not negate a separately visible brand mention, and branding never verifies the receiving account. Advance-fee requests for unsolicited gifts or loans can support deception without explicit urgency. An ordinary parcel charge or payment QR alone remains insufficient to establish manipulation. The panel now explains missing action/tactic evidence rather than displaying only a generic insufficient-information heading.

Diagnostic examples and real DeepSeek outputs are in `reports/deepseek-context-review-1.1.3.json`. Both the previous and updated prompts recognized the complete fictional gift example; text-only parcel charges remained insufficient, and an agreed purchase remained a non-warning. These examples do not reproduce the user's exact approved payload or establish the cause of that specific screenshot. This is a runtime repair, not a change to frozen evaluation results.

A diagnostic bank-QR example also exposed a scope false positive: the phrase “không xác nhận là tài khoản MoMo” in the old local disclaimer was treated as a product reference. The image summary now avoids that ambiguous phrasing. The gateway additionally rejects scoped warnings without positive product context after removing that exact legacy disclaimer. This gate can only downgrade an unsupported warning to insufficient evidence; it never creates a warning from a keyword. The diagnostic report retains the failed candidate output and the final checks separately.
