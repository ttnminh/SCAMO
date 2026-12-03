## Purpose

Provide a reproducible Vietnamese screening package and evidence-based evaluation that extension and backend owners can integrate consistently.

## ADDED Requirements

### Requirement: Auditable conversation corpus
The package SHALL label action, tactic, supporting turn IDs and first qualifying action turn separately. It SHALL separate scenario families across train, development and held-out splits, exclude public demo fixtures from held-out, and retain provenance and sanitization records for auxiliary SMS data.

#### Scenario: Related paraphrases
- **WHEN** a scenario has multiple paraphrases
- **THEN** they remain in one split and no held-out labels influence model selection

### Requirement: Portable screening contract
The package SHALL supply versioned message and model schemas, fixed inference vectors and a browser-consumable artifact with normalization, vocabulary, weights, intercept and trigger configuration. Scores SHALL agree with training within a documented numerical tolerance.

#### Scenario: Vietnamese inference parity
- **WHEN** accented, accentless and abbreviated test inputs run in training and browser inference
- **THEN** score differences stay within tolerance and trigger decisions match

### Requirement: Frozen pipeline evaluation
The evaluator SHALL compare keyword, single-threshold and accumulated-signal configurations on development data under a recorded review budget, freeze settings before held-out evaluation, and report counts, timely trigger recall, benign prompt rate, calls per 100 incoming messages, alert precision and recall, latency and subtle-case errors. Failed reviews SHALL be reported separately from benign verdicts.

#### Scenario: Held-out run
- **WHEN** a frozen pipeline evaluates at least 40 held-out conversations balanced across risky and benign cases
- **THEN** the report includes configuration hashes, split identifiers, denominators, service failures and cooldown delays without tuning on those results

### Requirement: Evidence-preserving chat adaptation
The corpus SHALL preserve short chat turns and require supporting text for each tactic label. It SHALL NOT treat greetings, accentless writing, product mentions or routine loan use alone as sufficient manipulation evidence. Rewritten variants SHALL be independently re-annotated for observable evidence and retained in the same scenario-family split.

#### Scenario: Rewrite removes the pressure evidence
- **WHEN** a subtle variant no longer supports its original tactic label
- **THEN** the label is corrected or marked insufficient rather than inherited from the original

### Requirement: Shared web and extension evaluation
The evaluation package SHALL support the same model and assessment contracts for web and extension surfaces. It SHALL report explicit user-requested below-threshold web reviews separately from automatic-trigger recall and call-volume metrics.

#### Scenario: Manual online review
- **WHEN** a web user explicitly requests contextual review below the screening threshold
- **THEN** evaluation records a manual review without treating it as an automatic screening trigger

### Requirement: Action-aware review eligibility
The v2 scheduler SHALL retain bounded pressure evidence locally and treat a new incoming supported MoMo action candidate as new review evidence, regardless of that turn’s classifier score. Automatic offers SHALL require both candidates within the retained context. Action matching SHALL NOT itself create a risk verdict. Approval, cooldown, context expiry and preview immutability SHALL remain enforced.

#### Scenario: Low-score action follows pressure
- **WHEN** recent incoming pressure qualifies and a later incoming MoMo request has a low classifier score
- **THEN** one eligible review includes both turns and requires approval of its own exact preview

#### Scenario: Pressure expires before action
- **WHEN** the pressure evidence is outside the 20-turn or 30-minute context
- **THEN** an action alone does not use that expired evidence to qualify

### Requirement: Separate v2 evaluation
The evaluator SHALL preserve v1 artifacts and freeze an independently authored v2 corpus and policy hashes before scoring it. It SHALL report review volume, evidence-grounded warnings, service failures and actual offer delay without tuning on evaluation outcomes.

#### Scenario: Revision measurement
- **WHEN** the approved v2 policy is evaluated
- **THEN** v1 remains unchanged and the v2 result identifies its distinct corpus, scheduler and live transport
