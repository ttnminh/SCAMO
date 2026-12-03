# Spec Delta

## Purpose

Help Vietnamese users recognize psychological manipulation that develops across chat messages. This prototype warns when the pressure is tied to a supported MoMo financial action.

## ADDED Requirements

### Requirement: Message screening and contextual review
The extension SHALL score each captured incoming message locally and retain a strong signal or accumulated weaker signals as pressure candidates; text-triggered contextual review additionally requires an incoming supported MoMo action candidate in the retained context; a decoded incoming payment QR may independently offer contextual review. It SHALL combine nearby triggers and limit each thread to one pending offer or in-flight review. It SHALL show the exact redacted preview, capped at 20 messages from the same thread, and obtain confirmation before sending it.

#### Scenario: Isolated weak signal
- **WHEN** a message has a weak signal and the recent messages do not collectively qualify
- **THEN** the extension keeps the text local and offers no contextual review

#### Scenario: Weak signals accumulate
- **WHEN** distinct recent messages collectively meet the criteria for contextual review
- **THEN** the extension retains a pressure candidate even if no individual message meets the strong-signal threshold, and can offer one review once an incoming supported MoMo action candidate is also visible

#### Scenario: Trigger with context
- **WHEN** the classifier triggers and the user confirms review of the redacted preview
- **THEN** the hosted LLM assesses the preview for pressure connected to an in-scope MoMo action

#### Scenario: Repeated triggers in one thread
- **WHEN** several messages qualify while a review is pending, in progress, or within the wait before another offer
- **THEN** the extension does not send a separate request for each message or change an already displayed preview
- **AND** any subsequent review offer requires new qualifying evidence and confirmation of its own preview

#### Scenario: Review declined
- **WHEN** the user declines the review
- **THEN** the extension keeps chat text on the device and does not present a confirmed assessment

### Requirement: In-chat warning for possible manipulation
When a valid contextual assessment identifies both a pressure tactic and a requested MoMo action, the extension SHALL show a dismissible Vietnamese warning inside the monitored chat window. It SHALL show the requested action, reference supporting messages, and suggest pausing and verifying independently.

#### Scenario: Pressure accumulates across messages
- **WHEN** the reviewed conversation contains coercive or deceptive pressure and a request involving a wallet top-up, payment, transfer, Ví Trả Sau payment, or Vay Nhanh loan
- **THEN** the active chat shows a warning about possible manipulation with supporting evidence and a safe next step
- **AND** the chat remains usable and the user can dismiss the warning without sending a chat message

#### Scenario: Routine MoMo use
- **WHEN** the assessment finds only a routine MoMo request, product mention, or interest-rate discussion without pressure evidence
- **THEN** the extension does not display a manipulation warning or describe the conversation as safe

#### Scenario: Pressure outside the prototype scope
- **WHEN** a reviewed conversation shows psychological pressure without a requested action involving a supported MoMo service
- **THEN** the extension does not display a MoMo manipulation warning or describe the conversation as safe

#### Scenario: Thread changes during review
- **WHEN** a result arrives after the user switches threads, pauses capture, or clears the pending context
- **THEN** the extension does not show the result as a warning in the current chat

### Requirement: Honest handling of incomplete assessments
The extension SHALL distinguish insufficient evidence and service failure from a completed assessment that finds evidence of risk.

#### Scenario: Review unavailable
- **WHEN** the service times out, returns invalid evidence, or cannot be reached
- **THEN** the extension reports that contextual review is unavailable and offers a retry while the context remains eligible

#### Scenario: Insufficient evidence
- **WHEN** the reviewer cannot substantiate both pressure and the requested action
- **THEN** the extension reports that evidence is insufficient without issuing a manipulation warning or declaring the chat safe

### Requirement: Independent online assessment
The release SHALL provide an HTTPS web product accepting user-entered ordered incoming and outgoing chat text, with optional fictional examples, shared screening, explicit redacted-preview approval and live contextual assessment. It SHALL work without a Zalo account, extension installation or team machine. Users SHALL be able to request review explicitly below the automatic screening threshold. The extension ZIP and built-in replay SHALL remain available as companion features.

#### Scenario: Independent arbitrary-input use
- **WHEN** a judge opens the published URL on a separate machine and enters a new conversation of at most 20 turns
- **THEN** the judge can approve its redacted preview and receive a live evidence-backed assessment rather than a preset result

#### Scenario: Input edited during assessment
- **WHEN** the user edits or clears web input while review is pending
- **THEN** the prior response cannot be rendered as an assessment of the new input

#### Scenario: Optional examples
- **WHEN** a judge selects a fictional risky or benign example
- **THEN** the same model and hosted assessment pipeline runs on demand and the example is labeled fictional

### Requirement: Assessment integrity and privacy
The system SHALL validate request versions, unique turn IDs, bounded enums and evidence references. A risk verdict SHALL contain both supported MoMo action evidence and pressure evidence. It SHALL send only approved redacted turns, keep credentials server-side, disable transcript logging and persistence, and enforce payload, timeout, rate and spend limits. It SHALL never open chat links or give the reviewer tools.

#### Scenario: Invalid evidence or service failure
- **WHEN** a response references absent evidence, fails schema validation, exceeds time limits or encounters a quota limit
- **THEN** the interface reports unavailable assessment without a risk warning or a safe verdict

#### Scenario: Declined private payload
- **WHEN** the user declines the exact redacted preview
- **THEN** no transcript is transmitted for review

### Requirement: Contest-ready delivery
The release SHALL identify Vietnamese individuals as target users and Anti-Fraud as its contest category, with AI central to live assessment. Submission SHALL contain a guide PDF of at most one A4 page with directly usable product URL and credentials if needed, complete source ZIP with README declaring execution instructions, technologies, existing assets, open-source libraries and AI tools, an immutable-after-submission pitch PDF of at most ten pages describing users, problem and solution, and a real-running product MP4 of at most three minutes.

#### Scenario: Submission audit
- **WHEN** the release is prepared for submission
- **THEN** all four files meet their format and size-in-pages or duration constraints, and the guide URL supports independent live use

### Requirement: Action-aware automatic review
Text-triggered automatic review SHALL require retained incoming pressure evidence and an incoming supported MoMo action candidate. A decoded incoming payment QR MAY independently offer contextual review, but SHALL NOT independently establish a risk verdict. A new action candidate after pressure SHALL count as new evidence even with a low local score. Candidate matching SHALL only offer contextual review, not establish fraud. Existing preview approval, cooldown and thread isolation SHALL apply.

#### Scenario: Later financial request
- **WHEN** a low-score incoming MoMo request follows retained qualifying pressure
- **THEN** a new approved preview can include both turns without reusing an already displayed preview

### Requirement: Local visible image extraction
The activated extension SHALL extract text and decode QR from bounded visible chat-image crops locally. It SHALL NOT upload screenshots or raw QR payloads. Extracted uncertain text SHALL pass through the exact redacted-preview approval flow. Payment candidates SHALL NOT imply fraud or verified MoMo identity.

#### Scenario: Incoming payment QR
- **WHEN** a visible incoming image yields a supported payment candidate
- **THEN** contextual review can be offered without a high text classifier score, and no warning appears without a valid contextual assessment

#### Scenario: Changed chat during extraction
- **WHEN** the tab, thread or image changes during extraction
- **THEN** stale extraction is discarded instead of entering the current chat context

### Requirement: Explicit third-party review consent
Before sending chat text to DeepSeek, the client SHALL display the exact redacted payload, identify the third-party recipient, require an initially unchecked consent checkbox and a separate explicit send action. Credentials SHALL remain server-side. Model diagnostics SHALL NOT be shown in the primary companion panel.

#### Scenario: Preview without consent
- **WHEN** monitoring opens a preview or the user checks the consent box without sending
- **THEN** no contextual request is transmitted

#### Scenario: Approved third-party review
- **WHEN** the user checks consent and explicitly sends the displayed preview
- **THEN** only that payload is assessed through the hosted endpoint and invalid evidence does not create a warning

### Requirement: Manual extension review
The companion panel SHALL offer manual review of retained messages in the actively monitored conversation regardless of local trigger score or automatic cooldown. This action SHALL open the same exact redacted preview and explicit third-party consent flow. Empty context, a changed conversation or a pending review SHALL prevent duplicate or stale submissions.

#### Scenario: Review without an automatic trigger
- **WHEN** the user selects manual review for retained messages that did not trigger automatic review
- **THEN** the preview opens and no provider request occurs until the user grants consent and explicitly sends

### Requirement: Complete and transparent review context
Before freezing an extension review preview, the client SHALL await the current bounded visible-image extraction pass. It SHALL disclose unread visible images, preserve explicit consent and immutable approved payloads, and suppress stale preparation after pause or conversation change. Insufficient-evidence results SHALL explain missing action or tactic evidence when absent from the response without treating the outcome as safety.

#### Scenario: Preview requested during OCR
- **WHEN** automatic or manual review is requested while image extraction is pending
- **THEN** the client waits for the shared extraction pass before previewing, or reports preparation failure after its deadline, without sending unapproved content

#### Scenario: Split contextual evidence
- **WHEN** an approved transcript contains a transfer request, unsolicited-reward advance fee and an uncertain MoMo OCR reference in separate turns
- **THEN** the reviewer considers the combined evidence without treating the image branding as verified recipient identity or a QR alone as proof of fraud
