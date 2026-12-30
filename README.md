# BriefReady

### Turn one messy client request into a clear, editable project brief.

BriefReady is a full-stack, rules-based requirement analysis tool built for
HackTheFuture — Round 2. It transforms a pasted client project request into
traceable requirements, prioritized clarification questions, an editable
deliverables checklist, and a grouped project brief.

The analysis engine is deterministic and runs entirely inside the backend.
No generative AI, LLM, model API, API key, or external AI service is used.

---

## Problem we solve

Client requests are often vague, incomplete, or mixed together. Teams can
misread a casual suggestion as a commitment, miss missing decisions, or spend
time rewriting the same requirements into a project brief.

BriefReady makes the boundaries visible:

- what was explicitly stated;
- what needs clarification;
- what is absent;
- what evidence supports each finding.

## Our solution

BriefReady sends one client request through a transparent, rules-based engine
and presents the result in a React interface:

1. Extract requirements from the original wording.
2. Classify findings as **Confirmed**, **Unclear**, or **Missing**.
3. Preserve exact evidence quotations.
4. Generate editable brief sections and a confirmed-only checklist.
5. Ask contextual questions for unresolved decisions.

## How BriefReady works

1. **Enter a request** — paste one client project request into the web interface.
2. **Analyze** — the React client sends it to `POST /api/analyze`.
3. **Decode safely** — the server performs single-pass plain-text entity decoding.
4. **Extract requirements** — deterministic patterns identify deliverables,
   features, constraints, deadlines, responsibilities, technologies, pages,
   roles, design preferences, and provided assets.
5. **Classify and validate** — findings are organized and evidence quotes are
   checked against the original request.
6. **Review and edit** — users can edit checklist items and every brief section.
7. **Copy** — the copied brief reflects the current visible editor state.

## Core features

- Exact, evidence-backed requirement extraction
- Confirmed / Unclear / Missing classification
- Highlighted vague terms in the original request
- Generalized extraction for pages, roles, and design preferences
- Editable, confirmed-only deliverables checklist
- Autosizing multiline editors
- Editable grouped project brief
- Prioritized, contextual clarification questions
- Plain-text clipboard output with checklist status markers
- Single-pass entity decoding without unsafe HTML rendering
- Stale-response protection for consecutive analyses

## Confirmed / Unclear / Missing

| Classification | Meaning |
| --- | --- |
| **Confirmed** | Explicitly supported by the request, with an exact evidence quotation |
| **Unclear** | Ambiguous or subjective wording that requires definition |
| **Missing** | Relevant decision or detail absent from the request |

Examples of vague wording include “modern,” “simple,” “quickly,” “professional,”
and “responsive.” Subjective wording is not silently promoted to a confirmed
commitment.

## Evidence and requirement extraction

The server uses a pure, testable rules-based module at
[`server/src/analysis/engine.js`](server/src/analysis/engine.js).

It uses:

- sentence-preserving extraction;
- creation-verb and deliverable-noun patterns;
- feature and ability-clause segmentation;
- concrete deadline and partial-month-date handling;
- technology, responsibility, constraint, page, role, and design patterns;
- a configurable vague-term dictionary;
- de-duplicated, contextual questions;
- Zod input validation;
- an evidence guardrail that confirms every quoted fragment exists in the
  submitted request.

HTML entities are decoded exactly once at server ingestion. Downstream output
uses React text nodes and plain-text clipboard content; no
`dangerouslySetInnerHTML` rendering is used.

## Editable brief and deliverables checklist

The checklist contains confirmed deliverables, features, and responsibilities.
Items start unchecked and can be edited or marked complete without losing the
other state.

The draft brief is organized into:

- Project overview
- Features
- Pages / sections
- User roles
- Design
- Constraints
- Responsibilities
- Deadlines
- Deliverables
- Unresolved fields

The complete-brief copy action uses the same grouped state shown in the editor,
including `[ ]` / `[x]` checklist status.

## Prioritized client questions

Clarification questions are generated from unresolved fields rather than from
fixed domain templates. They are prioritized as high, medium, or low and
deduplicated before display.

The engine avoids asking again for decisions already confirmed in the request.
When possible, questions are contextualized to the request domain.

## Technology stack

| Area | Technology |
| --- | --- |
| Frontend | React 18.3.1, Vite 5.4.21, @vitejs/plugin-react 4.7.0, JavaScript |
| Backend | Node.js, Express 4.22.3, CORS 2.8.6, dotenv 16.6.1 |
| Validation | Zod 3.25.76 |
| Testing | Node.js `node:test` |
| Development tooling | concurrently 9.2.5 |

No database or external model/API dependency is required.

## System architecture

```text
Client (React + Vite)
        |
        | HTTP JSON
        v
Express API
        |
        | request text
        v
Rules-based analysis engine
        |
        | evidence-checked result
        v
React brief state + clipboard builder
```

The frontend checks backend health at startup, submits requests, renders
findings, maintains editable brief/checklist state, and copies the current
editor state as plain text.

## Project folder structure

```text
BriefReady-Round2/
├── .gitignore
├── package.json
├── package-lock.json
├── client/
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   ├── package-lock.json
│   ├── vite.config.js
│   ├── src/
│   │   ├── App.jsx
│   │   ├── App.css
│   │   ├── index.css
│   │   ├── textUtils.js
│   │   └── main.jsx
│   └── test/
│       ├── move23.test.js
│       └── textUtils.test.js
├── server/
│   ├── .env.example
│   ├── package.json
│   ├── package-lock.json
│   ├── src/
│   │   ├── app.js
│   │   ├── index.js
│   │   └── analysis/
│   │       ├── engine.js
│   │       ├── text.js
│   │       └── validation.js
│   └── test/
│       ├── api.test.js
│       ├── engine.test.js
│       ├── move21.test.js
│       ├── move22.test.js
│       ├── move23.test.js
│       └── move23b.test.js
├── docs/
│   └── BUILD_LOG.md
└── README.md
```

## Installation and setup

### Prerequisites

- Node.js 18.x or 20+ (`^18.0.0 || >=20.0.0`, as required by Vite 5)
- npm

### Install

Run from the project root:

```bash
npm run install:all
```

This installs root, server, and client dependencies.

### Environment

Copy the provided examples:

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

On Windows Command Prompt, use:

```bat
copy server\.env.example server\.env
copy client\.env.example client\.env
```

Server defaults:

- `PORT=4000`
- `CLIENT_ORIGIN=http://localhost:5173`

Client default:

- `VITE_API_BASE_URL=http://localhost:4000`

## Development commands

Run both frontend and backend:

```bash
npm run dev
```

Run individual services:

```bash
npm run dev --prefix server
npm run dev --prefix client
```

Build the frontend:

```bash
npm run build --prefix client
```

Preview the production frontend build:

```bash
npm run preview --prefix client
```

Run all tests:

```bash
npm test
```

## API overview

### `GET /api/health`

Returns backend connectivity and engine status.

```json
{
  "status": "ok",
  "service": "briefready-server",
  "move": 2,
  "version": "2.2",
  "engine": "rules-based (deterministic, no external model API)"
}
```

### `POST /api/analyze`

Request:

```json
{
  "requestText": "Build a website for my portfolio."
}
```

Validation rules:

- `requestText` must be a string;
- it cannot be empty after trimming;
- it cannot exceed 20,000 characters.

Successful responses contain the original request, summary, confirmed
requirements, unclear requirements, missing details, vague terms, checklist
items, client questions, and a grouped draft brief.

Invalid requests return `400` with an error code such as `INVALID_REQUEST`.

## Testing and validation

Run:

```bash
npm test
```

The test suite currently contains **104 tests**:

- 86 server tests
- 18 client tests

Coverage includes:

- HTTP validation and error handling;
- exact evidence quotation checks;
- vague-term and deadline handling;
- entity-decoding behavior;
- restaurant and e-commerce regressions;
- checklist state and edit synchronization;
- copied-brief formatting;
- grouped Move 2.5 state.

The frontend build is available through:

```bash
npm run build --prefix client
```

## Current limitations

- Pattern and lexicon matching has no semantic understanding.
- Unusual synonyms and implied requirements may be missed.
- Calendar scheduling and deadline resolution are not performed.
- Page, role, and design extraction depends on explicit wording and known
  patterns.
- The engine does not detect context-aware contradictions.
- The project does not export PDF briefs.
- This is a deterministic rules-based system, not a generative AI system.

## AI and tooling disclosure

BriefReady’s analysis engine does **not** integrate Gemini, Google AI Studio,
an external LLM, or any other model API. It uses deterministic rules that run
inside the project backend.

An AI coding assistant was used during development to help implement and
verify code and tests. That tooling does not run inside the product and does
not perform request analysis.

## Team members and contributions

| Team member | Role | Contributions |
| --- | --- | --- |
| **Harish Pasunuru** | Team Leader / Product and Integration | Product direction, integration, coordination |
| **Vantipuli Sivamani** | Frontend Developer | React interface, editable brief and checklist experience |
| **Thota Praveen Kumar** | Backend Developer | Express API and backend implementation |
| **Udupa Saikumar** | Backend / AI Analysis and Testing | Rules-based analysis, backend testing, validation |

## Deployment status and deployment guide

**Deployment status: Pending.** No working public deployment URL is present in
the repository. The referenced `render.yaml`, `client/vercel.json`, and
`docs/DEPLOYMENT.md` deployment files do not exist, so no hosted deployment
configuration or deployment-guide file is currently included. A public URL
must be verified before deployment can be reported as complete.

Deployment guide:

1. Build the frontend:

   ```bash
   npm run build --prefix client
   ```

2. Deploy the generated `client/dist` directory to a static host.
3. Deploy the Node.js server from `server/`.
4. Configure `PORT` on the server.
5. Set `CLIENT_ORIGIN` to the deployed frontend origin.
6. Set `VITE_API_BASE_URL` to the deployed backend origin before building the
   frontend.
7. Verify `GET /api/health` and `POST /api/analyze` on the public backend.
8. Test the deployed frontend end to end.

Do not publish a deployment link until the public application has been tested.

## Roadmap — Round 3

The following improvements are planned, not implemented:

1. **Context-aware contradiction detection** — identify conflicting
   requirements across sentences and sections.
2. **Adaptive clarification questions** — select follow-ups based on the
   evolving analysis and accumulated project context.
3. **Requirement traceability and change tracking** — connect changes to
   source evidence and preserve an auditable requirement history.

## License / project information

BriefReady is a private HackTheFuture — Round 2 project. No license file or
license grant is included in this repository, so no reuse license should be
assumed.

For implementation notes and build history, see
[`docs/BUILD_LOG.md`](docs/BUILD_LOG.md).
