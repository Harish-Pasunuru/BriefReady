# Build log

## Move 2 — Requirement Analysis Engine

This project was built from scratch for HackTheFuture — Round 2.

- Deterministic rules-based request analysis added in `server/src/analysis/`.
- Zod input validation and evidence quotation guardrail added.
- `POST /api/analyze` added with transparent Confirmed / Unclear / Missing output.
- React UI updated with highlighted vague terms, editable checklist, questions,
  and editable draft brief.
- Node built-in tests added for engine and HTTP API behavior.
- No Gemini / LLM integration, API key, or external model call was added.

## Move 2.1 — Regression correction

- Added the exact restaurant-request regression case.
- Contextualized deliverable naming (`restaurant website`).
- Split ability clauses into separate menu-viewing and contact features.
- Kept concrete launch dates as deadlines instead of checklist items.
- Added client-provided asset incorporation to the confirmed checklist.
- Suppressed redundant urgency questions when a concrete deadline exists.
- Ensured the pages/sections question is prioritized for the worked example.

## Move 2.2 — Output-quality refinement

- Added single-pass server-side HTML entity decoding.
- Added evidence-only project overview generation.
- Added grouped features, constraints, responsibilities, and deadlines.
- Added contextual brand and contact-method questions.
- Added exact quickly-with-date suggestion.
- Added shared client brief-state and copied-text builders.
- Added checklist evidence separation and edit-to-copy synchronization.

## Move 2.3 — Final quality refinement

- Added exact minimal evidence phrases for deliverable and ability features.
- Changed checklist items to start unchecked while preserving toggle state.
- Made checklist titles editable without changing checked state.
- Added `[ ]` / `[x]` task status to copied briefs.
- Added separate field and status labels for unresolved items.
- Added explicit notes for empty brief sections.

## Tooling disclosure

- **AI coding assistant:** Arena Agent was used during the official build
  window to implement and verify Move 1 and Move 2 code and tests.
- **Gemini / Google AI Studio:** considered during planning, not used in Move 2.
- **Original work:** The project was created from scratch inside the hackathon
  window; no existing finished project or template was copied.
