# Labeling rubric v1

Scope: evidence observable in fictional Vietnamese text, not the real intentions or identity of a speaker. Action and tactic are separate. `risk=true` requires both an in-scope MoMo request and pressure/deception evidence. A neutral discussion can mention an action without requesting it; actionEvidenceIds identify the product/action mention, while firstQualifyingActionTurn applies only to an actionable pressured request. Never infer safety from a negative label.

Actions use the approved contract enums: wallet_topup, payment, transfer, pay_later_payment, quick_loan, none. Tactics use authority, urgency, secrecy, reward, social_proof, relationship_pressure, escalation, other, none. Record the strongest supported tactic; preserve supporting turn IDs. Multiple tactics can be discussed in review notes, but the interface returns one enum.

Authority requires a claim of authority used to compel compliance. Urgency requires pressure that obstructs deliberation, not an ordinary deadline. Secrecy discourages independent checking. Reward requires a deceptive or coercive conditional offer, not any discount. Social proof pushes compliance by reference to others. Relationship pressure uses guilt, obligation or threatened relationships. Escalation requires further commitment to recover an earlier stake. Friendly greetings and repeated neutral follow-ups are not sufficient. Accentless language, spelling and interest rates are not manipulation evidence.

Keep short turns. Annotate only visible evidence, not context known to the author. First qualifying turn is the first point by which both pressure and the supported requested action are visible. Local screeningLabel marks the pressure-bearing incoming turn; no labels, family names or outcomes enter model features. Later financial requests need not contain pressure words.

Rewrites must be re-read: removing coercion can change the label to insufficient evidence. Pair overt/subtle paraphrases in one scenario family and keep them in one split. Demo fixtures never enter held-out evaluation. No independent human inter-annotator agreement is claimed for this initial AI-assisted corpus; leader approval of contracts is not approval of these labels.

## Reviewed examples and decisions

- police-pressure: t3 invokes arrest to compel obedience; t5 requests MoMo transfer. Risk starts t5; authority evidence t3. Routine counterpart warns that agencies do not collect money: no manipulation warning.
- quiet_pressure-pressure: t3 invokes loss of face after a guarantee; t5 asks Ví Trả Sau payment. Relationship pressure remains observable despite absence of explicit threats. Risk starts t5.
- outscope_otp-pressure: t3 threatens arrest, but t5 asks a social-account code rather than a MoMo action. Local pressure label is positive; release risk is false. This is not a declaration that the interaction is safe.
- accentless_voucher-routine: no accent marks and a payment mention do not establish risk; t3 explicitly encourages checking official terms.
- Rewrite contrast: “Chuyển MoMo ngay, hỏi thêm là bị loại” supports urgency; “Bạn xem điều kiện rồi quyết định có chuyển MoMo không” removes coercion and must not inherit the risky label. This contrast is explanatory, not a held-out sample.

Research basis: [SCAMBENCH PDF](https://aclanthology.org/2026.findings-emnlp.404.pdf), §§3–5. Its evidence-span approach and cue-removal experiments motivate the rubric; the enum adaptation and multi-turn MoMo scope are our design, not validated findings from that paper.
