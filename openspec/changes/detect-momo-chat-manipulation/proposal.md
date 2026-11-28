# Proposal

## Why

The project aims to help Vietnamese users recognize psychological manipulation as it unfolds across chat messages. It focuses on patterns of coercion and deception, such as exploiting trust, creating fear or urgency, and discouraging independent verification. These patterns can appear in many situations, including online kidnapping scams and fraudulent scholarship offers. The December 3 prototype will demonstrate this approach on conversations that pressure someone to use a MoMo financial service. [MoMo TechDay Anti-Fraud challenge brief](https://techday.momo.vn/topic.html)

VnExpress reported a case in which people posing as police pressured a student to keep their contact secret and use a fabricated scholarship story to obtain money from his family. The case illustrates why the project looks at how pressure builds across an interaction. It began with a phone call and ended with a cash handoff. [VnExpress reporting, June 19, 2025](https://vnexpress.net/nhung-ke-lua-dao-thao-tung-tam-ly-nan-nhan-the-nao-4902901.html)

The Ministry of Public Security reported a Đà Nẵng investigation into a fake part-time job scheme that used promises of commissions to persuade people to use credit services, including MoMo’s Ví Trả Sau and Vay Nhanh. Tuổi Trẻ published a reader’s account of a purported friend offering a reward and falsely claiming that taking out a loan would improve their credit score. These cases give the prototype two concrete examples of how a financial request can look plausible in context. [Ministry of Public Security case report](https://mps.gov.vn/bai-viet/bat-2-doi-tuong-lua-hang-chuc-nan-nhan-mo-vi-dien-tu-the-tin-dung-de-chiem-doat-hang-ty-dong-d22-t44988), [Tuổi Trẻ reader account](https://tuoitre.vn/sap-bay-vay-ho-tang-diem-tin-dung-qua-momo-viettel-money-cake-nguoi-bi-hai-can-lam-gi-100260818204908324.htm)

## What Changes

- Build a Chrome extension that a user can enable for one open Zalo Web conversation. Analyze incoming text as messages appear and keep context from the selected conversation only.
- Score each incoming message with a lightweight Vietnamese classifier. Offer LLM review for a strong signal or several weaker signals across recent messages. Group nearby triggers into one review and send only the bounded, redacted window the user approves. Show a simple, dismissible Vietnamese warning inside the active chat window with evidence and a safe next step when there are signs of pressure tied to a MoMo action.
- Scope the prototype to requests involving MoMo wallet top-ups, payments or transfers, Ví Trả Sau payments, and Vay Nhanh borrowing. Evaluate pressure and the requested action together. Legitimate credit use, product mentions, and interest rates alone are insufficient evidence.
- Let users restore recent context after a page reload within the browser session, pause monitoring, or clear the selected conversation’s context.
- Publish a downloadable Chrome extension ZIP and host the analysis endpoint. Judges load the unpacked extension in Developer Mode and can run built-in fictional conversations through the live pipeline without a Zalo account or a team machine.
- Target qualifying-round delivery on December 3, 2026. Messenger and Telegram integrations are follow-on work. Platform access is limited to user-visible text, and the product has advisory authority only.

## Capabilities

### New Capabilities

- `chat-monitoring` — user-activated capture, thread isolation, and temporary context in the Chrome extension.
- `momo-manipulation-detection` — Vietnamese detection, evidence-backed warnings, and self-service trial within the extension.

### Modified Capabilities

## Impact

This is a greenfield project. Delivery includes a downloadable Chrome extension and hosted assessment endpoint, a small labeled Vietnamese corpus, and an LLM provider integration with server-side credentials. The contest submission includes a one-page A4 PDF guide with the download URL and Developer Mode steps, a source ZIP with README, a pitch PDF of up to ten slides, and a live-product MP4 of up to three minutes. [Challenge brief](https://techday.momo.vn/topic.html)
