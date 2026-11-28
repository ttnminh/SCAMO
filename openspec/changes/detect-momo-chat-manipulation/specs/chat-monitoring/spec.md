# Spec Delta

## Purpose

Let a Chrome user monitor one selected Zalo Web chat and preserve just enough recent text for a meaningful risk assessment.

## ADDED Requirements

### Requirement: User-activated conversation capture
The extension SHALL capture only on-screen text from the open Zalo Web thread after the user activates monitoring. It SHALL capture nearby outgoing text for context and submit newly visible incoming messages for screening once per message within the current monitoring session.

#### Scenario: New message in a monitored thread
- **WHEN** the user activates monitoring and a new incoming text message appears in that thread
- **THEN** the extension screens the message and associates it with recent text from that thread
- **AND** re-rendering that same message does not trigger another initial screening

#### Scenario: Switching conversations
- **WHEN** the user opens a different thread or the extension cannot identify the active thread
- **THEN** monitoring pauses until the user explicitly activates a supported thread
- **AND** messages from different threads are kept separate

### Requirement: Temporary conversation context
The extension SHALL retain at most 20 recent text messages from the selected thread for up to 30 minutes. Context SHALL stay in the current browser session, with controls to pause capture and clear retained context.

#### Scenario: Reload and resume
- **WHEN** the user reloads Zalo Web and reactivates the same verified thread within the retention window
- **THEN** the extension can recover its unexpired recent context and avoid screening already seen messages again

#### Scenario: Stop or clear
- **WHEN** the user pauses monitoring
- **THEN** collection stops and a pending cloud review is discarded locally

#### Scenario: Expiry or deletion
- **WHEN** retained context expires, the user clears it, or the browser session ends
- **THEN** the extension no longer uses that context in assessments
