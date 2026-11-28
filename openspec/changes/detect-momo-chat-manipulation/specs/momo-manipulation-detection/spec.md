# Spec Delta

## Purpose

Help Vietnamese users recognize psychological manipulation that develops across chat messages. This prototype warns when the pressure is tied to a supported MoMo financial action.

## ADDED Requirements

### Requirement: Message screening and contextual review
The extension SHALL score each captured incoming message locally and allow a strong signal or accumulated weaker signals to qualify for contextual review. It SHALL combine nearby triggers and limit each thread to one pending offer or in-flight review. It SHALL show the exact redacted preview, capped at 20 messages from the same thread, and obtain confirmation before sending it.

#### Scenario: Isolated weak signal
- **WHEN** a message has a weak signal and the recent messages do not collectively qualify
- **THEN** the extension keeps the text local and offers no contextual review

#### Scenario: Weak signals accumulate
- **WHEN** distinct recent messages collectively meet the criteria for contextual review
- **THEN** the extension can offer one review of the bounded conversation window even if no individual message meets the strong-signal threshold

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

### Requirement: Independent extension trial
The release SHALL provide a downloadable unpacked-installation ZIP and a built-in trial that replays fictional Vietnamese conversations through the same classifier and hosted review path used for live chat. The trial SHALL work without a Zalo account or access to a team member’s machine.

#### Scenario: Judge tries the published build
- **WHEN** a judge extracts the published ZIP, loads the folder in Chrome Developer Mode, and runs the built-in examples
- **THEN** the judge can see a warning for a seeded risky conversation and a completed result without a warning for a benign conversation
