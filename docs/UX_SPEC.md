# Learner workspace UX specification

- **Status:** Slices 1–3 are merged. Slice 4 competency/evidence workflows are implemented in Draft PR #16 and are not yet merged/deployed. Backup/import and dashboard remain future scope.
- **Audience:** IT beginners, students, self-taught learners and reviewers.
- **Product promise:** “Don't just learn. Prove your progress.”
- **Core rule:** task completion records activity; competency status requires criteria and evidence.

## Information architecture

The future app lives under `/Growvidence/app/` and follows ADR-0005: static app entry route, React workspace island, hash-based internal navigation, build-time noindex, and exclusion from the sitemap.

Primary navigation:

1. **Overview** — next actions, recent learning, backup status and evidence/competency snapshot.
2. **Tracks** — learning goals and track-level organization.
3. **Tasks** — list and Kanban views with filters and due dates.
4. **Journal** — learning attempts, reflection and AI-use disclosure.
5. **Competencies** — six competency areas, criteria, evidence and assessment state.
6. **Data & settings** — export, import, local deletion, backup reminders and accessibility preferences.

Avoid gamified scores that imply mastery. Streaks, if later included, are optional activity context and never a competency signal.

## Screen specifications

### Overview dashboard

- Show a clear “Continue learning” action and a short list of in-progress/blocked tasks.
- Show recently edited journal entries and evidence needing review.
- Show competency states as “Not started”, “In progress”, “Needs approval”, “Demonstrated” or “Consistent”; do not derive them from task counts. Demonstrated and Consistent are unavailable until the rubric is approved.
- Explain why a competency has its current state and link to its approved criteria/evidence.
- Display last successful JSON export date and backup reminder state.
- Provide text summaries and tables for any chart; do not rely on color or chart position alone.
- Empty state: explain how to create a track and first task; offer a sample workflow without silently inserting fake learner evidence.

### Daily, weekly and monthly views

- Daily view: tasks due today, planned focus, recently recorded attempts and a simple “what did I learn?” prompt.
- Weekly view: tasks planned/in progress/blocked/done, journal activity and review follow-ups.
- Monthly view: completed learning activities and evidence created, plus reflection prompts.
- Due dates are date-only `YYYY-MM-DD` values selected and interpreted in the browser's local calendar; they are not converted to UTC. Week starts Monday. Record metadata timestamps remain ISO UTC. Date arithmetic uses local noon and calendar operations to avoid DST hour-length assumptions; changing timezone does not shift a stored date-only value.
- Empty states distinguish “no tasks planned” from “no learning evidence recorded”.
- Do not imply that more activity means higher competency.

### Tracks

- Implemented on the Slice 2 review branch: title, description, create, rename, archive, soft-delete and permanent delete. Optional suggested starter tracks are user-added with one action; no tracks are seeded automatically.
- Show task counts by status as navigation aids only.
- Empty state: “Create a learning track” with a short example and explanation.
- Archiving a track does not delete its tasks. Existing tasks remain viewable and editable; new tasks cannot be created in an archived track.
- Soft-deleting a track soft-deletes its tasks. Permanent deletion of a track permanently deletes its tasks after explicit confirmation. Soft-deleted records remain in JSON backups until permanently deleted.
- The Slice 2 implementation uses an explicitly confirmed cascade for soft-delete and permanent delete of dependent tasks.

### Tasks: list and Kanban

- Support list and Kanban representations of the same task records.
- Implemented statuses: Backlog, Today, In progress, Review and Done.
- Implemented task fields: title, description, track, priority, optional local-calendar due date, status, estimated minutes, actual minutes and tags.
- The status board uses native, explicitly labeled “Move to…” select controls. These are keyboard and screen-reader operable; drag-and-drop is not included.
- Slice 2 provides list/board switching, track filtering, an All dates view (including undated tasks) and daily/weekly/monthly due-date views with no-results states. Status/priority filters remain future refinement.
- Completing a task records task status only. UI must not display “skill mastered” as a result.

### Journal

- Create an entry independently or from a task.
- Implemented in Slice 3: title, learned, blocked, next, optional track/task links, confidence (1–5), minutes spent, local learning date and AI-use disclosure.
- The canonical learning date is `date`, stored as date-only `YYYY-MM-DD` and never converted through UTC. The earlier `attemptedAt` field is removed; do not store both.
- AI-use modes: assisted, unassisted, partially assisted, unknown and not recorded. New and imported records default to `not_recorded` until disclosure is chosen.
- Disclosure object includes mode, optional tool name and what was generated. Unknown and not recorded remain separate categories and are never treated as unassisted in filters, summaries or exports.
- Journal list filters by track, inclusive date range and AI-use mode. Summary reports counts and minutes for all five categories separately.
- Soft-delete and permanent-delete are supported with confirmation; deleting a track/task does not delete journal entries, and unavailable references remain safe to display/edit.
- Empty state: prompt the learner to record one attempt, obstacle, decision and next step.

### Competencies and evidence

- List the six competencies and show rubric version, assessment state and criteria approval status.
- Criteria not yet approved must be visibly labeled **NEEDS APPROVAL** and must not drive a final “Demonstrated” assessment.
- Evidence form: title, kind, description, optional external artifact URL, optional journal link, AI-use disclosure and independent-demonstration statement.
- Evidence links connect an artifact to one or more criteria with a rationale.
- Reviews record reviewer label/relationship, feedback, outcome and date. Do not require reviewer accounts.
- Assessment view shows each criterion, linked evidence, missing evidence and review context.
- When all criteria have qualifying evidence but the rubric is unapproved, show “Needs approval”. “Demonstrated” is available only when criteria are approved and the evidence rules are met; “Consistent” additionally requires the qualifying repeat. A learner self-assessment alone cannot silently certify competence. The exact threshold is **NEEDS APPROVAL**.

### Data and settings

- Show storage status, last successful backup date and a reminder; clearly state browser storage is not cloud backup.
- JSON export is the full backup. CSV is a convenience report only.
- Import flow: choose file → validate → preview both modes → select one mode → confirm → atomic transaction → result.
- “Delete all local data” is separated from ordinary settings, requires explicit confirmation, offers export first and reports the result.
- Explain that browser cleanup/device loss may permanently remove local records.

## Interaction and accessibility requirements

Target WCAG 2.2 AA. Automated checks are necessary but do not replace manual review.

- Semantic landmarks, headings in order, native buttons/links/forms and explicit labels.
- All controls reachable and operable by keyboard; visible focus never hidden by sticky headers or overlays.
- Focus moves predictably when dialogs open/close, routes change, validation fails or records are deleted.
- Announce async save/import/export outcomes and validation errors with appropriate live regions; do not announce every keystroke.
- Errors are identified in text, associated with fields and include recovery instructions.
- Contrast meets WCAG AA; never encode status by color alone.
- Respect `prefers-reduced-motion`; avoid essential motion and disable nonessential transitions.
- Touch targets should be comfortably usable on small screens; avoid hover-only actions.
- Dialogs trap focus appropriately, support Escape when safe, and return focus to the trigger.
- Kanban has a complete non-drag keyboard path and an equivalent list view.
- Charts require a plain-language summary and data table alternative.
- Support browser zoom to 200% and reflow at narrow widths without two-dimensional scrolling for ordinary content.

## Responsive behavior

- Small screens: single-column layout, compact top header, navigation drawer or bottom navigation with accessible labels, stacked cards and full-width forms.
- Medium screens: collapsible side navigation and two-column dashboard where content permits.
- Wide screens: persistent side navigation, constrained reading width and optional multi-column dashboard.
- Task Kanban may horizontally scroll only within its labeled board region; provide list view as an alternative.
- Avoid fixed heights for journal text and evidence descriptions.

## Empty, loading and error states

Every screen must distinguish:
- First use / no records yet.
- No matching results after filtering.
- Saved successfully.
- Save pending or failed.
- Storage unavailable/quota exceeded.
- Import invalid or unsupported.
- Import preview showing the effects of both modes; no per-record choices are offered.
- No backup yet / backup overdue.
- No evidence linked / evidence insufficient.
- Criteria awaiting approval.

Never show a success state before the IndexedDB transaction or file operation actually completes. If a save fails, preserve current in-memory form data and explain that it is not safely stored yet.

## Key flows

### First-use and learning flow

```mermaid
flowchart TD
  A[Open app] --> B{Existing local data?}
  B -->|No| C[Explain local storage and backup]
  C --> D[Create learning track]
  B -->|Yes| E[Open overview]
  D --> F[Create task]
  E --> F
  F --> G[Learn and practice]
  G --> H[Record journal entry]
  H --> I[Disclose AI use]
  I --> J[Attach evidence]
  J --> K[Link approved criterion]
  K --> L[Review evidence and gaps]
  L --> M[Update assessment only when rules are met]
```

### Import flow

```mermaid
flowchart TD
  A[Choose JSON backup] --> B[Check file size and parse]
  B --> C{Schema and references valid?}
  C -->|No| D[Explain errors; make no changes]
  C -->|Yes| E[Preview counts and both mode outcomes]
  E --> F{Choose Replace everything or Merge newer updatedAt wins?}
  F -->|Cancel| G[Cancel without writes]
  F -->|Choose mode| H[Confirm selected mode]
  H --> I[Apply atomically]
  I --> J{Transaction committed?}
  J -->|No| K[Abort and preserve prior data]
  J -->|Yes| L[Show import summary]
```

## Content and tone

Use plain, supportive language. Prefer “You have evidence for…” over “You are an expert”. Avoid shame-based streak messaging, unsupported career-readiness scores, certifications, employment guarantees or claims of AI detection. Explain uncertainty in everyday terms.

## UX acceptance checklist

- Every primary workflow is possible by keyboard.
- Every form has labels, inline errors and a recovery path.
- Empty, loading, success, import-preview and failure states are designed.
- Task completion and competency status are visually and semantically distinct.
- AI-use disclosure never defaults to unassisted.
- Evidence links show the criterion and rationale.
- Noindex and data-backup messaging are present in the app shell.
- Narrow mobile, 200% zoom and reduced-motion behavior are included in QA.

## Approved decision requirements

## Decisions log — 2026-11-21

| # | Decision | Outcome |
|---|---|---|
| 1 | Workspace UI | Accepted: Astro static site with React islands; Preact only if measured bundle constraints justify it. |
| 2 | IndexedDB | Accepted: idb behind a typed repository adapter. |
| 3 | Competency levels | NEEDS APPROVAL: Demonstrated and Consistent definitions remain proposed. |
| 4 | Import limit | Accepted: 10 MiB; reject larger files before parsing/writing. |
| 5 | Import modes | Accepted: preview, then “Replace everything” or “Merge (newer updatedAt wins)”; atomic application. Per-record choices deferred. |
| 6 | Backup reminders | Accepted: dismissible reminder 30 days after last successful export, plus first-export prompt after meaningful data accumulates. |
| 7 | Evidence URLs | Accepted: HTTP/HTTPS only; reject other schemes; external links use rel="noopener noreferrer"; never fetch, preview or embed. |
| 8 | Reviews | Accepted: reviewerType is self or external; distinguish learner-entered labels in UI. Slice 4 correction: labels are unauthenticated and reviews do not affect computed status. |
| 9 | CSV | Accepted: task-centric convenience export; neutralize cells beginning with =, +, - or @; unit tests required. JSON is full backup. |
| 10 | PWA | Accepted: defer until after Slice 7; separate explicit approval required. |
| 11 | Bundle/charts | Accepted: 200 KiB gzip for all JavaScript loaded by `/app/`, including Astro renderer, React runtime, island and shared/imported chunks; Slice 1 measured 95.51 KiB gzip. Hand-built SVG or lazy-loaded charts; bundle-size check required. |
| 12 | Deletion | Accepted: soft-deleted records remain in JSON backups; per-record Permanently delete and Delete all local data; no timed purge. |

### Competency levels — NEEDS APPROVAL

- **Demonstrated (NEEDS APPROVAL):** every mandatory criterion has at least one independent artifact.
- **Consistent (NEEDS APPROVAL):** the demonstration is repeated in a different task or context.
- Historical review-weight proposal superseded: reviews are self-reported and do not elevate competency status.

### UX requirements

- Show Demonstrated and Consistent separately; both definitions remain NEEDS APPROVAL.
- Visually and accessibly distinguish the learner-entered self/external label without relying on color alone. State that the label is not authenticated and reviews do not influence competency status.
- Reject import files above 10 MiB before parsing. Preview the effects of exactly two modes: “Replace everything” and “Merge (newer updatedAt wins)”. Merge adds new IDs, replaces matching records only when imported `updatedAt` is newer, and retains local records on equal or older imported timestamps. Per-record choices are deferred. Apply the selected mode atomically.
- Evidence URLs accept HTTP/HTTPS only. Reject javascript:, data: and other schemes. External links use rel="noopener noreferrer"; never fetch, preview or embed.
- Provide soft delete, per-record “Permanently delete” and “Delete all local data”. State clearly: **Soft-deleted items remain in JSON backups until permanently deleted.**
- All JavaScript loaded by `/app/` is included in the 200 KiB gzip budget, including Astro renderer, React runtime, island and shared/imported chunks. Slice 1 measured 95.51 KiB gzip. Charts are hand-built lightweight SVG or lazy-loaded; provide text/table alternatives and a bundle-size check.


## Slice 4 recovery and review trust update — 2026-11-27
Competency view includes a deleted evidence/review archive with restore and permanent deletion controls. Evidence permanent deletion removes associated reviews. Review restoration is blocked until linked evidence is active. Reviewer labels are self-entered; “External” does not authenticate identity or verify review independence. Restore actions should provide visible status feedback. Keyboard/focus and responsive behavior remain pending manual validation.


### Implemented draft details — 2026-11-27
The competency component now loads deleted records, presents restore and permanent-delete actions, disables review restoration when parent evidence is deleted, and moves focus to status feedback after updates. This is incomplete accessibility work; manual keyboard, screen-reader and responsive validation remains necessary.
