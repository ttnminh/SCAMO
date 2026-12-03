# ScaMo

**Recognize scam pressure before making a payment.**

ScaMo helps Vietnamese users identify coercive or deceptive financial requests in chat before they act through MoMo. It combines local Vietnamese text screening with contextual AI review and message-level evidence.

**Team:** MomoPleaseHireUs

[Live product](https://scamo.opuslace.dev/) · [Try a conversation](https://scamo.opuslace.dev/thu-ngay) · [Download the Chrome extension](https://scamo.opuslace.dev/downloads/scamo-extension.zip)

## Try ScaMo

1. Open the [conversation editor](https://scamo.opuslace.dev/thu-ngay), enter ordered messages or choose a fictional example.
2. Select **Yêu cầu đánh giá**, inspect the redacted preview and explicitly consent to sending it to ScaMo AI.
3. Read the result and supporting messages. Green means no relevant risk detected, red means possible risk, and amber means more information is needed.

## How it works

- **Local screening:** a character n-gram classifier screens incoming Vietnamese text and identifies candidates for contextual review. Visible chat-image text and QR candidates are extracted locally using OCR and QR decoding.
- **Contextual review:** after the applicable consent, redacted context is sent to ScaMo AI. The response identifies a financial action, manipulation tactic and supporting message IDs.
- **Evidence-backed feedback:** the client validates responses and renders a dismissible result. Failed requests and invalid evidence are reported as unavailable, rather than safe.

The current scope covers manipulation linked to MoMo top-ups, transfers, payments, Ví Trả Sau payments and Vay Nhanh borrowing. A QR code or product mention alone does not establish fraud. ScaMo does not send chat replies or execute payments.

## Run locally

Requires Node.js 22 or later and npm. Python 3.12 is needed only to reproduce model training and evaluation.

```sh
npm ci
npm run dev
```

This starts the web UI at `http://localhost:3000`. The Next.js development server does not implement `/assess`; contextual review requires the Cloudflare Worker.

To run the complete web/API flow locally, create an ignored `.dev.vars` file from `.env.example` and set `DEEPSEEK_API_KEY`. Then build the extension download and static web assets before starting the Worker:

```sh
SCAMO_ASSESS_URL=https://scamo.opuslace.dev/assess npm run extension
npm run build
npx wrangler dev
```

## Build and install the extension

```sh
SCAMO_ASSESS_URL=https://scamo.opuslace.dev/assess npm run extension
```

The command produces an unpacked directory and versioned ZIP in `dist/`, plus `public/downloads/scamo-extension.zip`. The version comes from `extension/manifest.json`.

1. Open `chrome://extensions` and enable **Developer mode**.
2. Select **Load unpacked** and choose the generated `dist/scamo-extension-<version>/` directory.
3. Open Zalo Web, select a conversation, open ScaMo and select **Bật theo dõi**.
4. Choose how ScaMo AI may receive content for that session. Reload the extension and Zalo after installing an updated build.

## Deploy

The deployment combines a Next.js static export and a Cloudflare Worker, configured in `wrangler.jsonc`. Authenticate Wrangler and provision the `DEEPSEEK_API_KEY` Worker secret before live assessment. The optional `scripts/upload-deepseek-secret.mjs` helper reads an ignored local `.env` file and accepts either `DEEPSEEK_API_KEY` or the legacy `DSH` name.

```sh
npm test
SCAMO_ASSESS_URL=https://scamo.opuslace.dev/assess npm run extension
npm run build
npx wrangler deploy
```

## Technologies, assets and AI disclosure

| Area | Technologies or assets |
|---|---|
| Web and hosting | Next.js, React, GSAP, Cloudflare Workers and Wrangler |
| Browser companion | Chrome Manifest V3, jsQR, Tesseract.js, packaged Vietnamese/English OCR language data; esbuild for packaging |
| Contextual AI | DeepSeek API |
| Model and evaluation | Python, NumPy, SciPy, scikit-learn, JSON Schema, Jupyter, Boto3|
| Project assets | ScaMo brand SVGs and derived extension icons, local classifier export, fictional conversation corpora and replay examples |
| Reused data and research | A sanitized 16-row auxiliary sample from [Vietnamese SMS Dataset](https://huggingface.co/datasets/trannguyenthaituan/vietnamese_sms_dataset), under CC BY 4.0; [SCAMBENCH](https://aclanthology.org/2026.findings-emnlp.404/) informed the labeling rubric but was not copied into training |
| Typography | Be Vietnam Pro and JetBrains Mono, loaded through Next.js Google Fonts integration |
| AI development assistance | OpenAI Codex, Anthropic Claude, DeepSeek |

## Privacy and limitations

Context is limited to 20 messages within a 30-minute window. Detectable numbers, email addresses and links are masked before transmission; redaction may still leave names or other personal information. Raw screenshots and QR payloads are not uploaded for review. A green result is not a guarantee of safety. Evaluation uses small fictional corpora and does not establish population-level fraud accuracy.