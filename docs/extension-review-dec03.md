# Extension review and image analysis

Review date: December 3, 2026. Scope: current extension source, supplied screenshots, unit tests and synthetic browser image extraction. The updated build has not been exercised against the user's authenticated Zalo session.

## Findings and resolutions

| Priority | Finding | Resolution or next step |
|---|---|---|
| High | Text-only capture ignores an image that contains the financial request or transfer QR. | Added local QR decoding and Vietnamese/English OCR in an extension-owned offscreen document. Visible message images are associated with their own message IDs. |
| High | The action gate requires a product mention in the same text as an action. The classifier itself is not a MoMo keyword detector. | Decoded payment QR can independently offer contextual review. Preserve the frozen model. For text-only product/action references split across turns, implement and evaluate a separate context-aware action resolver before claiming broader recall. |
| High | Latest-message score is easy to misread as the verdict for the whole chat. In the supplied screenshot a preview already exists despite the latest score of 0.0075. | Treat that number as a per-turn screening signal, not a fraud probability. Recommended next UI change: show the reason for the review offer and separate it from the latest message score. |
| High | The current redactor masks digits, links and emails but leaves personal names, including names visible in the supplied preview. | Do not describe the preview as anonymous. A follow-up should add a user-editable redacted preview or reviewed name masking with new payload approval; test Vietnamese name false positives. OCR output has the same limitation. |
| Medium | A fresh thread could inherit cooldown state from a previous thread. | Clearing the review now resets cooldown; editor replacement preserves its existing cooldown. Regression tests cover the reset. |
| Medium | An image might move or a thread/tab might change while OCR is running. | Check active tab before/after screenshot capture, thread generation, source image and image position before accepting extracted text. Discard stale results. |
| Medium | Capturing a screenshot with the panel over the image can OCR the panel rather than the image. | Hide the extension panel only during capture and restore it on capture acknowledgment, with a 1.5-second visibility fallback. |
| Medium | Image access through canvas can be blocked by cross-origin restrictions. | Capture the active tab locally, crop to the visible image rectangle in the offscreen document, then decode/OCR. No screenshot or raw QR payload is included in cloud requests. |
| Medium | Partially visible, small or virtualized images may be unavailable. | Process fully visible rendered images at least 96 CSS pixels per side; show an unread-image notice in the preview and ask users to scroll the whole image into view. Handle image-load events and cap each pass at eight images. |
| Medium | OCR and QR recognition can fail or misread content. | Label extracted text as uncertain. Decode QR before OCR and blank its code area for OCR to reduce noise. Keep an explicit unavailable state; never infer safety from failure. |
| Medium | The existing unavailable-review UI lacks a direct retry of the approved preview. | The panel offers retry through a fresh consent preview, preserving thread checks, expiry and one in-flight request. No automatic resend. |

## QR interpretation

A decoded `momo://pay`, `momo://payment` or `momo://transfer` URI is a MoMo payment candidate, not proof of authenticity. Other MoMo deep-link formats may need additional parsers and tests. A valid VND EMV-style payload with merchant information and a valid CRC is a bank/payment candidate. Unknown QR text and malformed checksums do not get a payment flag.

The supplied image displays MoMo branding together with VietQR/NAPAS logos. Branding and color do not prove the decoded receiving account is a MoMo wallet. The implementation does not classify a QR as MoMo merely from OCR or a logo. It never opens QR links or initiates payment. The supplied personal QR was not used as an executable test fixture or copied into demo data.

Payment QR offers are an additional review path, including when the pressure classifier is below threshold. A QR alone must not produce a manipulation warning. The existing contextual reviewer still needs pressure plus an in-scope MoMo action before warning; an ordinary bank transfer can return no relevant MoMo risk.

## Privacy and packaging

OCR runs locally using pinned Tesseract.js 6.0.1, packaged Vietnamese/English language assets and WASM. QR decoding uses jsQR 1.4.0. No remote OCR script or language download is required at runtime. OCR workers terminate after each image. The offscreen document receives only local capture messages. Raw QR payloads are discarded after deriving a candidate type; OCR text goes through the existing preview redactor and approval flow.

Version 1.0.3 introduced offscreen permission and packaged WASM CSP support. Version 1.1.3 adds image-aware preview preparation and clearer insufficient-evidence results. Build with the existing hosted endpoint configured:

```sh
SCAMO_ASSESS_URL=https://YOUR_HOST/assess npm run extension
```

Packaging defaults to `https://scamo.ttpemc.workers.dev/assess`; `SCAMO_ASSESS_URL` overrides it. Confirm worker permissions and OCR loading in the installed extension, not only a normal web-page test.

## Release verification

Unit checks cover generated fictional QR decoding, unsupported links, invalid QR checksums, incoming payment QR eligibility, outgoing-image exclusion and cooldown reset. Existing text fixtures and request/evidence validation remain covered.

The browser smoke uses a generated fictional MoMo URI and synthetic text, with extension runtime messaging simulated on localhost. It exercises the packaged QR/OCR bundle in actual Chrome. This is not a verification of MV3 offscreen permissions or live Zalo DOM selectors. Before recording: install the current configured ZIP; test a fictional QR image in the current Zalo chat, switch threads during OCR, decline a preview, and confirm no image is sent to `/assess`.
