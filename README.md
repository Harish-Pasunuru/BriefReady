# BriefReady

> Turn one messy client project request into a clear, editable project brief.

**Team:** INTERNS
**Team Leader:** Harish Pasunuru
**Hackathon:** HackTheFuture — Round 2
**Status (Move 2.3):** 🟢 Requirement Analysis Engine complete with final
quality refinement — a deterministic, rules-based engine classifies a
client request into Confirmed / Unclear / Missing, with exact evidence
quotations, a non-empty evidence-only project overview, separated editable
checklist cards (title + evidence line), prioritized contextual client
questions, and an editable draft brief grouped into features / constraints /
responsibilities / deadlines, whose copied text matches the visible editor.
Move 2.3 (continued) adds robust month-name deadline parsing (yearless
dates such as "the dead line is jan 2" are Unclear partial deadlines —
only the year is asked, never invented; full dates stay Confirmed with no
redundant question), consistent e-commerce deliverable extraction
("Deliverable: E-commerce website", grammatical overview/checklist),
"responsive" as an Unclear quality requirement, an e-commerce
store-scope clarification (never assumed features), and labelled
Field/Status lines for every unresolved field. Round-2 fixes (same
recording) make every brief editor an autosizing multiline textarea — long
deliverable titles wrap fully visible at any width — surface the partial
deadline inside the brief's Deadlines group ("January 2 – Year to be
confirmed", `Deadline year` unresolved), and render unresolved field and
status as separate block elements so values can never concatenate.

> **Important — no generative AI / external model API:** Moves 2–2.2 deliberately
> do **not** use the Gemini API, Google AI Studio, or any other external model
> API. Analysis is performed by a transparent, deterministic, rules-based
> engine that runs entirely on this project's backend. No API keys are
> requested or stored, and no model-based semantic reasoning is claimed.

---

## What this is

BriefReady accepts **one pasted client project request** and produces an
editable project brief:

1. The user pastes the original request.
2. The backend engine extracts explicitly stated deliverables, features,
   constraints, dates, responsibilities, and technology requirements.
3. Findings are classified:
   - **Confirmed** — only requirements explicitly supported by the request
     wording, each with an exact evidence quotation. Vague descriptive
     qualities are never confirmed.
   - **Unclear** — vague/ambiguous phrases quoted verbatim, with an explanation
     and a clarification suggestion.
   - **Missing** — relevant decisions the request does not specify (marked
     "Not specified", never presented as facts).
4. The UI shows the original request (vague terms highlighted) alongside its
   findings, an editable deliverables checklist (confirmed items only, each
   card showing its evidence on a separate line), prioritized client
   questions with copy buttons, and an editable draft brief (grouped by
   features / constraints / responsibilities / deadlines) whose copied text
   exactly matches the visible editor.

Planned for Round 3 (not implemented in Moves 2–2.2):

1. Context-aware contradiction detection.
2. Adaptive clarification questions.
3. Requirement traceability and change tracking.

## How the rules-based engine works

`server/src/analysis/engine.js` is a pure, testable module:

- **Sentence splitting** preserves exact substrings of the original text, so
  every evidence quote is guaranteed to exist verbatim.
- **Signal patterns** detect deliverables (creation verb + deliverable noun),
  features, constraints, dates/deadlines, responsibilities, and named
  technologies — only when explicitly stated. A casual noun mention without a
  creation verb is not treated as a requirement.
- **Feature clauses are split, never combined:** an ability statement such as
  "Customers should be able to view the menu and contact us" yields two
  separate Feature items (menu viewing; a separate Contact feature), and
  ability statements are never also classified as Constraints. Constraints
  are quality/compliance obligations only (accessible, secure, GDPR, ...).
- **Vague qualities are never confirmed:** descriptive adjectives such as
  "modern" are stripped from confirmed deliverable/feature wording and
  reported as Unclear design wording that still needs definition.
- **Only concrete dates are confirmed deadlines:** "launch by 30 March 2027"
  is a Confirmed deadline, while vague urgency ("quickly", "ASAP") is Unclear
  only. With a launch date supplied, "quickly" gets the suggestion *"A launch
  date of 30 March 2027 is already provided. Confirm whether this date
  satisfies the requested urgency."* and no redundant deadline question is
  asked; without a concrete date, exactly one high-priority deadline question
  is asked.
- **Provided assets vs. brand assets:** "We will provide the menu text and
  images" confirms client responsibility for those assets — they are never
  reported as Missing. Unspecified brand identity/logo assets are tracked
  separately as **Brand identity / logo / visual references**, with a
  contextual question.
- **Contact method stays unresolved:** contact functionality is confirmed,
  but if no method (form / phone / email) is specified, the engine asks
  *"How should customers contact …: through a contact form, phone number,
  email or a combination?"* and lists *Contact method: To be confirmed*.
  The method is never invented.
- **Plain-text entity decoding happens exactly once**, at server ingestion
  (`server/src/analysis/text.js`): HTML entities in submitted text
  (`&#x43;ustomers`, `&#X57;e`, decimals, common named entities) become normal
  readable characters in the API response, the editor, and copied text.
  Downstream layers never re-decode, which prevents double decoding of
  legitimately encoded text such as `&amp;#x57;e`. Everything renders as
  React text nodes / clipboard plain text — `dangerouslySetInnerHTML` is
  never used.
- **Vague-term dictionary** (`VAGUE_TERMS`, configurable at the top of the
  engine) flags subjective words such as *modern, simple, user-friendly,
  quickly, ASAP, professional*, preserving the exact phrase and attaching a
  concrete clarification suggestion. Findings are de-duplicated (word-boundary
  matching, so *quick* and *quickly* never double-count).
- **Missing-detail checks** look for deadline, budget, audience,
  pages/sections, content responsibility, acceptance criteria, technology,
  brand identity/logo/visual references, hosting, and scale — absent areas
  are "Not specified". Client-provided content assets are confirmed, never
  missing.
- **Questions are contextual and intent-deduplicated**, e.g. *"Which pages
  or sections should the restaurant website include?"* Decisions already
  confirmed in the request are never asked about.
- **Deliverables checklist** contains separate confirmed-only entries
  (deliverable, each feature, incorporation of client-provided assets), with
  the launch date kept as a deadline, not a checklist item. Suggestions are
  never silently turned into commitments.
- **Project overview** is generated sentence-by-sentence from confirmed
  requirements only (deliverable → capabilities → responsibilities → target
  launch date) and is never empty.
- **Validation guardrail**: `server/src/analysis/validation.js` uses Zod to
  validate input, and the API re-checks that every evidence quote is present
  verbatim in the original request before responding.

### Move 2.2 worked example (exact regression request)

Input: *"Build a modern website for our restaurant. Customers should be able
to view the menu and contact us. We need it quickly. We will provide the menu
text and images. Please launch by 30 March 2027."*

Corrected output: deliverable = restaurant website ("modern" Unclear, not
confirmed); Features = menu viewing + separate Contact feature (no
constraint); Responsibility = client will provide the menu text and images
(never Missing; brand/logo/visual references are the separate missing area);
Deadline = Launch by 30 March 2027 (only confirmed date; "quickly" asks no
redundant deadline question). Checklist: *Develop the restaurant website /
Implement menu viewing / Implement contact functionality / Incorporate
client-provided menu text and images.* Overview: *"Develop a restaurant
website that allows customers to view the menu and contact the restaurant.
The client will provide the menu text and images. The target launch date is
30 March 2027."* Featured questions: pages/sections for the restaurant
website, existing logo/brand colors/visual references, and how customers
should contact the restaurant.

### Why was the initially proposed Gemini integration not used?

Move 1 originally anticipated a Gemini-based analysis step. For Move 2 the
team chose a deterministic rules-based engine instead because it is:

- **Transparent** — every classification can be traced to a visible rule and
  an exact quote from the request; judges and users can see *why* something
  was flagged.
- **Honest** — it cannot hallucinate requirements; anything it cannot support
  with a quote stays Unclear/Missing instead of being invented.
- **Key-free and offline-friendly** — no external API keys, no network model
  calls, no per-request cost, and behaviour is reproducible in tests.
- **Testable** — deterministic output allows meaningful automated assertions
  (exact evidence matching, de-duplication, error handling).

Trade-off (documented honestly): dictionary/pattern analysis cannot perform
model-style semantic reasoning. It may miss implied requirements, synonyms
outside its dictionaries, or nuance across sentences. See "Limitations".

## API

### `GET /api/health`

Connectivity check:
```json
{ "status": "ok", "service": "briefready-server", "move": 2, "version": "2.2", "engine": "rules-based (deterministic, no external model API)" }
```

### `POST /api/analyze`

Request:
```json
{ "requestText": "We need a website… by 1 April 2027." }
```

Validation: `requestText` must be a string, non-empty after trimming, at most
20,000 characters. The stored `originalRequest` is the trimmed, entity-decoded
plain text. Invalid input returns `400` with
`{ "status": "error", "message": …, "code": "INVALID_REQUEST" }`.
The complete client request is never logged (only its trimmed length).

Successful response (abridged):
```json
{
  "originalRequest": "…",
  "summary": "Request analysis: 5 confirmed requirement(s), …",
  "confirmedRequirements": [
    { "id": "conf-1", "category": "deliverable", "text": "Deliverable: …", "evidence": "…" }
  ],
  "unclearRequirements": [
    { "id": "unc-1", "text": "Unclear: …", "evidence": "…", "reason": "…", "suggestion": "…" }
  ],
  "missingDetails": [
    { "id": "miss-1", "area": "Budget", "description": "No budget…", "status": "Not specified" }
  ],
  "vagueTerms": [
    { "id": "vague-1", "term": "modern", "phrase": "modern", "context": "…", "suggestion": "…" }
  ],
  "deliverablesChecklist": [
    { "id": "chk-1", "text": "Develop the restaurant website.", "confirmed": true, "source": "…" }
  ],
  "clientQuestions": [
    { "id": "q-1", "priority": "high", "question": "Which pages or sections should the restaurant website include?", "reason": "…" }
  ],
  "draftBrief": {
    "projectOverview": "Develop a restaurant website that allows …",
    "confirmedRequirements": [{ "category": "feature", "text": "…", "evidence": "…" }],
    "features": ["…"],
    "constraints": ["…"],
    "responsibilities": ["…"],
    "deadlines": ["Launch by 30 March 2027"],
    "deliverables": ["Develop the restaurant website", "…"],
    "unresolvedFields": [{ "field": "Contact method", "status": "To be confirmed" }]
  }
}
```

## Tech stack

- **Client:** React 18 + Vite 5 (JavaScript)
- **Server:** Node.js + Express 4 (ES modules), Zod for validation
- **Tests:** Node's built-in test runner (`node:test`) — no extra framework
- **Dev tooling:** `concurrently` to run client + server together

## Project structure

```
BriefReady-Round2/
├── client/                 # React + Vite frontend
│   ├── index.html
│   ├── vite.config.js
│   ├── .env.example
│   ├── package.json
│   ├── test/
│   │   └── textUtils.test.js  # Brief-state + copied-text tests (Moves 2.1–2.3)
│   └── src/
│       ├── main.jsx
│       ├── App.jsx         # Analyze flow, results, checklist cards, questions, brief
│       ├── textUtils.js    # Brief-state mapper + copied-brief builder
│       ├── App.css
│       └── index.css
├── server/                 # Node + Express backend (ES modules)
│   ├── .env.example
│   ├── package.json
│   ├── src/
│   │   ├── index.js        # Entry point (loads env, listens)
│   │   ├── app.js          # Express app + routes (exported for tests)
│   │   └── analysis/
│   │       ├── engine.js       # Deterministic rules-based engine (Moves 2-2.2)
│   │       ├── text.js         # Single-pass plain-text entity decoding
│   │       └── validation.js   # Zod schema + evidence guardrail
│   └── test/
│       ├── engine.test.js  # Engine unit tests (Move 2)
│       ├── api.test.js     # HTTP integration tests (Move 2)
│       ├── move21.test.js  # Restaurant regressions (Move 2.1)
│       ├── move22.test.js  # Output-quality regressions (Move 2.2)
│       ├── move23.test.js  # Precise-evidence regressions (Move 2.3)
│       └── move23b.test.js # Date/e-commerce regressions (Move 2.3 cont.)
├── docs/
│   └── BUILD_LOG.md        # Real work recorded during the build window
├── package.json            # Root: dev / test / install scripts
├── .gitignore
└── README.md
```

## Prerequisites

- Node.js **18+** (developed on Node v20.20.2)
- npm **9+** (developed on npm 10.8.2)

## Installation

```bash
# From the project root (BriefReady-Round2/)
npm install                 # installs concurrently (root dev tool)
npm install --prefix server # express, cors, dotenv, zod
npm install --prefix client # react, react-dom, vite
```

Or: `npm run install:all`

## Running in development

```bash
npm run dev   # backend on :4000 + frontend on :5173, together
```

- **Frontend:** http://localhost:5173
- **Backend health check:** http://localhost:4000/api/health
- **Analyze endpoint:** `POST http://localhost:4000/api/analyze`

Try it: open the frontend, click **Fill sample request**, then **Analyze request**.

## Testing

```bash
npm test          # from the project root — server + client suites
# or directly:
npm test --prefix server   # 101 tests (engine + API + Move 2.1/2.2/2.3 regressions)
npm test --prefix client   # 24 tests (brief state + copied text)
```

The suites (125 tests total, all passing) cover: empty request, very vague
request, clear request with explicit deliverables, missing deadline, exact
evidence-quotation matching, duplicate-question avoidance, ambiguous wording
("easy to use"), and API error handling (empty/non-string/missing/over-long/
malformed-JSON input, 404s); the Move 2.1 restaurant regressions (feature vs.
constraint classification, separate contact feature, "modern" never
confirmed, concrete-date vs. vague-urgency deadline questions, provided menu
assets vs. brand/logo assets, exact four-entry checklist, grouped brief);
and the Move 2.2 regressions (entity decoding through API → brief → display
→ clipboard with double-decoding prevented, exact evidence-only overview,
brand/visual-references rename + contextual question, exact "quickly"
suggestion with a supplied date, contact-method question with the method
left unresolved, checklist evidence separation and edit-to-copy sync); and
the Move 2.3 final-quality regressions (exact minimal evidence phrases for
menu/contact/deliverable, checklist items starting unchecked with toggle
and edit-preserves-state, copied brief showing `[ ]`/`[x]` task status,
separated unresolved field/status labels, and explicit empty-section
notes instead of blank headings); and the Move 2.3 (continued) regressions
(partial yearless-month-name deadlines such as "the dead line is jan 2"
classified Unclear with exact evidence and a year-only clarification,
complete dates confirmed with no redundant question, "no deadline
specified" staying Missing with one question, e-commerce deliverable
normalization across spellings, "responsive" Unclear-only, no invented
store features, exact grammatical overview for the screen-recording
request, and separated Field/Status presentation in UI markup and copied
text); and the Move 2.3 (continued, round 2) regressions (partial deadline
present in the final brief's Deadlines group as "January 2 – Year to be
confirmed" with `Deadline year` unresolved and clipboard survival,
separate block elements for unresolved field/status, autosizing multiline
editors preserving long/multiline deliverable text into the copied brief).

## Environment variables

Copy the examples and adjust if needed (never commit real secrets):

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

- `server/.env` → `PORT` (default `4000`), `CLIENT_ORIGIN` (default `http://localhost:5173`)
- `client/.env` → `VITE_API_BASE_URL` (default `http://localhost:4000`)

No model/API keys are used or required in Moves 2–2.2.

## Limitations (honest)

- Dictionary/pattern matching has **no semantic understanding**: it detects
  explicitly signalled requirements and known vague terms. Implied needs,
  novel synonyms, and cross-sentence nuance can be missed.
- Vague-term coverage depends on the configurable dictionary; new ambiguous
  phrases require dictionary entries.
- Dates are extracted as stated ("end of next month", "30 March 2027"); no
  calendar resolution or scheduling logic is attempted. Only concrete dates
  confirm a deadline — vague urgency never does.
- Feature splitting recognises common ability/"let" clause shapes and concrete
  action verbs; unusual phrasings may still be grouped or missed.
- The project overview is template-built from confirmed items; phrasing for
  unusual requests may be plain, though every statement remains
  evidence-supported.
- The three Round 3 enhancements (contradiction detection, adaptive
  questions, traceability/change tracking) and PDF export are **not**
  implemented in Moves 2–2.2.

## AI & tooling disclosure

For hackathon disclosure, see [`docs/BUILD_LOG.md`](docs/BUILD_LOG.md). Summary:

- **AI coding assistant:** Arena Agent (AI assistant running in the Arena
  Agent environment) was used during the official build window to implement
  and verify Move 1, Move 2, and Moves 2.1–2.2 code and tests. **The product
  itself contains no generative-AI/model integration** — analysis is
  deterministic and rules-based, implemented in `server/src/analysis/`.
- **Gemini / Google AI Studio:** considered during planning, **not used**
  (see "Why was the initially proposed Gemini integration not used?"). No
  API key exists in this repository.
- The product is built from scratch inside the hackathon window; no existing
  finished project or template was copied.
