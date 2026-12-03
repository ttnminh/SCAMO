# Proposal

## Why

ScaMo aims to help Vietnamese users recognize psychological manipulation as it unfolds across chat messages. It focuses on patterns of coercion and deception, such as exploiting trust, creating fear or urgency, and discouraging independent verification. These patterns can appear in many situations, including online kidnapping scams and fraudulent scholarship offers. The December 3 prototype will demonstrate this approach on conversations that pressure someone to use a MoMo financial service. [MoMo TechDay Anti-Fraud challenge brief](https://techday.momo.vn/topic.html)

VnExpress reported a case in which people posing as police pressured a student to keep their contact secret and use a fabricated scholarship story to obtain money from his family. The case illustrates why the project looks at how pressure builds across an interaction. It began with a phone call and ended with a cash handoff. [VnExpress reporting, June 19, 2025](https://vnexpress.net/nhung-ke-lua-dao-thao-tung-tam-ly-nan-nhan-the-nao-4902901.html)

The Ministry of Public Security reported a Đà Nẵng investigation into a fake part-time job scheme that used promises of commissions to persuade people to use credit services, including MoMo’s Ví Trả Sau and Vay Nhanh. Tuổi Trẻ published a reader’s account of a purported friend offering a reward and falsely claiming that taking out a loan would improve their credit score. These cases give the prototype two concrete examples of how a financial request can look plausible in context. [Ministry of Public Security case report](https://mps.gov.vn/bai-viet/bat-2-doi-tuong-lua-hang-chuc-nan-nhan-mo-vi-dien-tu-the-tin-dung-de-chiem-doat-hang-ty-dong-d22-t44988), [Tuổi Trẻ reader account](https://tuoitre.vn/sap-bay-vay-ho-tang-diem-tin-dung-qua-momo-viettel-money-cake-nguoi-bi-hai-can-lam-gi-100260818204908324.htm)

## What Changes

- Build a Chrome extension that a user can enable for one open Zalo Web conversation. Analyze incoming text as messages appear and keep context from the selected conversation only.
- Score each incoming message with a lightweight Vietnamese classifier. Offer LLM review for a strong signal or several weaker signals across recent messages. Group nearby triggers into one review and send only the bounded, redacted window the user approves. Show a simple, dismissible Vietnamese warning inside the active chat window with evidence and a safe next step when there are signs of pressure tied to a MoMo action.
- Scope the prototype to requests involving MoMo wallet top-ups, payments or transfers, Ví Trả Sau payments, and Vay Nhanh borrowing. Evaluate pressure and the requested action together. Legitimate credit use, product mentions, and interest rates alone are insufficient evidence.
- Let users restore recent context after a page reload within the browser session, pause monitoring, or clear the selected conversation’s context.
- Publish a usable HTTPS web application where judges and Vietnamese individuals can enter their own ordered chat text, preview redaction, approve analysis and receive live evidence-backed results. Include optional fictional examples, not fixed or prerecorded results. No extension, Zalo account or team machine is required for this online path. Publish the extension ZIP separately for live Zalo monitoring and personal-machine demo recording.
- Target qualifying-round delivery on December 3, 2026. Messenger and Telegram integrations are follow-on work. Platform access is limited to user-visible text, and the product has advisory authority only.

## Capabilities

### New Capabilities

- `chat-monitoring` — user-activated capture, thread isolation, and temporary context in the Chrome extension.
- `momo-manipulation-detection` — Vietnamese detection, evidence-backed warnings, and self-service online assessment and optional extension replay.

### Modified Capabilities

## Impact

This is a greenfield project. Delivery includes a downloadable Chrome extension and hosted assessment endpoint, a small labeled Vietnamese corpus, and an LLM provider integration with server-side credentials. The contest submission includes a one-page A4 PDF guide with the download URL and Developer Mode steps, a source ZIP with README, a pitch PDF of up to ten slides, and a live-product MP4 of up to three minutes. [Challenge brief](https://techday.momo.vn/topic.html)

## Contest acceptance basis

Source: contest brief supplied by the user on November 30, 2026, associated with https://techday.momo.vn/topic.html. Target users are Vietnamese individuals reviewing financial chat requests; category is Anti-Fraud. AI screening and contextual evidence assessment are core value. MoMo-only actions are our chosen release scope, not a contest restriction. The product must be usable online immediately and independently. The guide is at most one A4 page PDF with the product URL and trial credentials if needed; source ZIP includes all source and README with run instructions, technologies, existing assets, open-source libraries and AI tools; pitch PDF is at most ten pages, states users/problem/solution and cannot change after submission; MP4 is at most three minutes and shows the real running product. December 3 remains the team's delivery target; the supplied brief does not establish a precise submission cutoff.

## Approved action-aware scheduling revision

Automatic pressure signals stay local until a supported incoming MoMo financial-action candidate is also present in retained context. A later low-score action counts as new review evidence. The separate v2 scheduler preserves the v1 model and prompt and is evaluated on new frozen data; action candidates alone never create warnings.
