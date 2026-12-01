# Growvidence testing plan and implementation slices

- **Status:** Slices 1–3 are merged. Slice 4 competency/evidence implementation and IndexedDB v5 migration are implemented in Draft PR #16, not merged, deployed or released. Earlier local checks passed on `6a95294` (64/64 tests, diagnostics, lint, formatting, build, verify-build and bundle gate); exact-head CI passed on `a44f071` (run 46439252932). The later privacy commit `3f463d0` failed the formatting gate; tests and build were skipped on that exact commit. Manual general-site accessibility checks are recorded below; Competencies evidence/review forms still need a dedicated manual pass. Playwright and full browser accessibility review remain in Slice 7.
- **Release posture:** Phase 2 design decisions were accepted on 2026-11-21. One slice PR is active at a time; stop after this PR for maintainer review.

## Test strategy

### 1. Unit and domain tests (Vitest)

Test pure domain rules and Zod schemas:

- Track/task/journal/evidence/review schema acceptance and rejection boundaries.
- AI-use disclosure modes, required fields and explicit unknown/not-recorded states.
- Task lifecycle and date/status invariants.
- Competency assessment invariants: task completion and streaks never create mastery; unapproved criteria cannot support “Demonstrated” or “Consistent”; complete evidence under an unapproved rubric yields “Needs approval”; missing evidence yields “Not started”.
- Cross-record referential integrity, duplicate IDs and timestamp consistency.
- Export serialization, stable IDs, format version and round-trip.
- CSV escaping and formula-injection neutralization; unit-test cells beginning with =, +, - and @.
- Import preview, the two approved modes (Replace everything; Merge using newer updatedAt), atomic rollback and unsupported version handling; confirm per-record choices are absent from MVP.

Aim for at least 80% statement coverage in core domain modules as a diagnostic target; prioritize meaningful assertions and boundary cases over a percentage.

### 2. Persistence integration tests

Slice 2 adds fake-indexeddb coverage for task/track persistence, referential validation, archive behavior, soft-delete cascade, permanent deletion and v2-to-v3 migration. Slice 3 adds journal repository, AI-mode summary/filter, schema, and v1/v2/v3-to-v4 migration coverage; migration-abort tests verify the old version and metadata remain intact and the transaction rejection is handled.

Use `fake-indexeddb` for deterministic repository and migration integration tests in Vitest. Follow with real-browser IndexedDB checks during the dedicated E2E slice; fake-indexeddb does not replace browser quota/private-mode testing.

- Fresh database creation and expected stores/indexes.
- Upgrade fixtures from every supported prior schema version.
- Migration preserves IDs, timestamps, links and deleted records.
- Upgrade blocked by another open connection and stale connection closure.
- Aborted migration leaves previous database intact.
- Transaction rollback on a failed multi-record import.
- Quota/unavailable-storage errors produce recoverable UI states and do not silently discard data.
- Per-record permanent deletion removes the record from future backups; soft-deleted records remain in backups; delete-all clears all user-owned records and metadata.
- Reload persistence works for records saved successfully.

### Slice 3 Journal checks

- Schema validation: title, text length, confidence 1–5, minute bounds, date-only local date, default AI disclosure, all five AI modes, and attemptedAt removal (date is canonical).
- Repository: create/read/update/list, soft delete, permanent delete, safe dangling task/track references, and no cascading journal deletion when task/track is removed.
- Domain logic: inclusive local date filters, track and AI-mode filtering; summary counts and minutes across all five AI modes, keeping unknown and not_recorded separate from unassisted.
- Migration: fresh v4 DB, v1/v2/v3 to v4 stores/indexes and prior data retained; forced migration failure aborts without data/version loss or unhandled rejection.
- Component: labeled form fields, default not_recorded, all disclosure states, filter/summary labels, delete confirmation and focus states. SSR smoke tests are not substitutes for browser keyboard/screen-reader review.

### 3. Component and accessibility tests

Slice 2 includes component tests for native status selection. Slice 3 includes journal component smoke coverage for labeled fields and all AI disclosure categories; additional real-browser manual validation is required. The browser supplies keyboard behavior for native selects; the test does not emulate a real browser keyboard or screen reader. Manual keyboard and screen-reader testing is still required.

- Labels, descriptions, validation messages and status announcements.
- Keyboard operation for task list and Kanban without drag-and-drop.
- Focus management for dialogs, route changes, error states and destructive confirmation.
- No color-only state; contrast and reduced-motion behavior.
- Empty, loading, no-results, save-failure and import-preview states, with no per-record conflict-choice UI.
- Automated axe checks for representative routes, followed by manual keyboard and screen-reader review.

### 4. Playwright end-to-end tests

Playwright is not currently installed. Add it only in the dedicated E2E slice with pinned versions and a maintainer-generated lockfile. Cover these user journeys in a real browser:

1. First use with no account: app loads under `/Growvidence/app/`, shows local-storage/backup explanation, creates a track and task.
2. Task lifecycle: create, edit, filter, move through statuses and reload; task completion does not alter competency status.
3. Journal and AI disclosure: save unassisted, assisted, partially assisted, unknown and not-recorded examples; verify missing disclosure is never interpreted as unassisted.
4. Evidence and competency: attach evidence, link criteria, add review, verify complete evidence under an unapproved rubric yields “Needs approval” and cannot produce Demonstrated/Consistent; insufficient evidence remains In progress/Not started.
5. Export/import: preview, then Replace everything and Merge (newer updatedAt wins); verify atomic rollback, 10 MiB rejection, malformed/unsupported files and no per-record choices in MVP.
6. CSV: verify headers, quoting, line breaks and unit-test neutralization of cells beginning with =, +, - and @.
7. Delete: soft delete and backup retention, per-record Permanently delete, delete-all confirmation and empty-state reload.
8. Accessibility: keyboard-only critical journey, focus behavior, axe scan and responsive viewports.
9. SEO/static: public pages indexable, app HTML has noindex, app absent from sitemap, robots.txt does not disallow app, app direct refresh works on Pages.

### 5. Security and privacy tests

- Imported JSON is untrusted: enforce byte limit, parse errors, schema validation, referential integrity and safe text rendering.
- Accept only HTTP/HTTPS evidence URLs; reject javascript:, data: and other schemes; verify rel="noopener noreferrer" and no fetch/preview/embed.
- Ensure no learner records are written to URLs, localStorage, sessionStorage, Cache Storage, service-worker caches or logs.
- Verify no analytics, third-party scripts or remote network calls are introduced by the app.
- Verify generated static output contains no sample/private learner data, secrets or imported content.
- Test deletion and backup behavior; document that browser storage is not encrypted and can be cleared by browser/device actions.

### 6. Performance and deployment

- Record route, commit, device/emulation, network profile, browser, build and tool version for Lighthouse/measurement results.
- Inspect initial public-page JS to ensure the workspace runtime is not shipped on unrelated pages.
- Enforce 200 KiB gzip for every JavaScript file loaded by the initial workspace, including the React runtime, Astro renderer, island and shared assets; report each file and the total; add a bundle-size CI check and verify charts are lightweight SVG or lazy-loaded.
- Target Lighthouse 90+ as a diagnostic goal, not a guarantee; inspect Core Web Vitals and low-end mobile behavior.
- Test actual GitHub Pages base path and direct refresh. No server fallback assumptions.
- Test latest PR head CI; earlier-head results do not qualify.

## Build-slice PR breakdown

Each slice is one focused PR, based on freshly verified main, and must stop for maintainer review before the next slice. Every slice includes tests and docs updates. No automatic merges.

| Slice | Scope | Acceptance criteria | “Write this yourself” exercise |
|---|---|---|---|
| 1. App shell + persistence | Astro `/app/` entry, one React island, hash navigation, noindex, typed `idb` adapter, Zod settings/track schemas, versioned migrations and settings/minimal tracks repositories. | App direct-load/refresh works at Pages base path; app noindex and sitemap exclusion verified; public pages do not hydrate React; fake-indexeddb repository/schema/upgrade/failure tests pass; storage failures are recoverable; all JavaScript loaded by `/app/`, including React runtime, Astro renderer, island and shared assets, is at most 200 KiB gzip. | Write a typed repository interface for tracks and explain why UI components must not call IndexedDB directly. |
| 2. Tracks + tasks | Implemented and merged in PR #12: track CRUD/archive/delete, optional starter tracks, task CRUD/status/list/board, calendar views, v3 migration and repositories. | Repository/migration/date/component tests and CI passed for the merged slice; native labeled status selects provide the keyboard alternative to drag. Full browser/screen-reader review remains part of Slice 7. | **I should write this myself:** [implement a pure task transition function and test allowed/rejected transitions](EXERCISES/SLICE-2.md). |
| 3. Journal + AI disclosure | Journal CRUD, task linking, reflection and disclosure form. | Every entry stores one of the five disclosure modes; assisted/partial fields capture tool and contribution; unknown/not-recorded are visibly incomplete; validation and persistence tests pass. | Write a Zod schema for AI-use disclosure and test the difference between unknown and unassisted. |
| 4. Competency + evidence | Six rubric definitions, criteria, evidence, links, reviews and assessment engine. | Criteria carry approval status; complete evidence under an unapproved rubric yields Needs approval and cannot produce Demonstrated/Consistent; approved criteria are required for mastery statuses; evidence links are referentially valid; assessment is independent of task completion; unit and integration tests pass. | Write one criterion evidence evaluator that returns explicit reasons rather than a numeric mastery score. |
| 5. Export/import/delete | Versioned JSON backup, validated preview, Replace everything and Merge (newer updatedAt wins), CSV convenience export, full local deletion and backup UX. | Valid round-trip; both modes follow the accepted timestamp rules; invalid/oversized/unsupported imports make no writes; transaction failure preserves old data; formula injection neutralized; deletion is verified and explained; no per-record choices. | Write a pure import planner that returns additions, newer-timestamp replacements, equal-timestamp retained records, invalid references and a user-confirmation summary without writing to storage. |
| 6. Dashboard | Overview, activity summaries, upcoming tasks, recent journal/evidence and competency states. | Dashboard derives from domain data; task/streak counts never imply mastery; charts have text/table alternatives; empty states and responsive/accessibility checks pass. | Write a dashboard view-model function and tests proving competency state is not calculated from task counts. |
| 7. E2E + accessibility + release review | Playwright, axe, keyboard/screen-reader review, performance, privacy/security threat review and deployment smoke checks. | Critical journeys pass on latest head; keyboard-only flow works; manual review recorded; performance measurements include conditions; threat review and privacy checklist are complete; Pages direct-load and SEO checks pass. | Write one Playwright test for import failure that proves pre-existing user data remains unchanged. |
| 8. Optional PWA/offline | Service worker, manifest, offline shell and cache lifecycle only if explicitly approved. | Separate maintainer approval; cache only public app shell/assets; never cache learner data; stale update, offline, quota and recovery behavior tested. | Write a cache allowlist test and explain why private evidence must never enter Cache Storage. |

## Release gates

A slice is not ready for review until:
- All required CI checks pass on its latest PR head.
- Tests cover success, invalid input and failure/recovery paths.
- Accessibility and responsive implications are checked.
- Privacy/security boundaries are reviewed.
- Documentation and known limitations are updated.
- No unrelated dependencies or files are included.
- No license policy changes occur.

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
| 8 | Reviews | Accepted: reviewerType is self or external; distinguish learner-entered labels. Slice 4 trust correction: labels are unauthenticated and reviews do not affect computed status. |
| 9 | CSV | Accepted: task-centric convenience export; neutralize cells beginning with =, +, - or @; unit tests required. JSON is full backup. |
| 10 | PWA | Accepted: defer until after Slice 7; separate explicit approval required. |
| 11 | Bundle/charts | Accepted: 200 KiB gzip for all JavaScript loaded by the initial workspace, including React runtime, Astro renderer, island and shared assets; hand-built SVG or lazy-loaded charts; bundle-size check required. |
| 12 | Deletion | Accepted: soft-deleted records remain in JSON backups; per-record Permanently delete and Delete all local data; no timed purge. |

### Competency levels — NEEDS APPROVAL

- **Demonstrated (NEEDS APPROVAL):** every mandatory criterion has at least one independent artifact.
- **Consistent (NEEDS APPROVAL):** the demonstration is repeated in a different task or context.
- Historical review-weight proposal superseded: reviewer labels are self-reported and reviews do not elevate competency status.

### Additional required tests

- Every /app/ page has build-time noindex meta; no app URL in sitemap.xml; robots.txt does not disallow /app/.
- reviewerType self/external is clearly and accessibly distinguished.
- Verify 10 MiB ceiling, both import modes, newer-updatedAt merge semantics and atomic rollback.
- Verify per-record permanent deletion, soft-delete backup retention and delete-all.
- Bundle-size check lists every JavaScript file loaded by `/app/`, reports each file's gzip size and the summed total, and fails when the total exceeds 200 KiB.
- Slice 1 smoke test renders workspace navigation and an honest initial storage state.
- Storage error mapping covers quota exhaustion, unavailable storage and unexpected database closure; blocked-upgrade and migration-failure messages must not imply data was deleted.

## Slice 4 competency tests (draft)
- Domain: task independence, unknown/not_recorded for unassisted, soft-deleted and future-dated evidence, local-calendar date boundary, same-day repeat, 13/14-day boundary, distinct task/context repeat, self-reported review labels not affecting status, stale hint.
- Migration v4-to-v5: verify preservation of settings, tracks, tasks and journal entries; forced abort must retain v4 and avoid unhandled rejection.
- Manual browser: link evidence, associate criteria/journal/task, check unknown/not_recorded exclusion, verify self/external labels are disclosed as unauthenticated and do not affect status, verify 14-day repeat, delete/restore/permanent-delete and status recalculation; keyboard-only, screen-reader, focus, reduced-motion and narrow-viewport checks.


## Slice 4 integrity/recovery regression additions — 2026-11-27
- Future-dated evidence is excluded from criterion qualification and progress; invalid/non-canonical date-only values are rejected by computation.
- Repeat evidence must be chronologically later by at least 14 days and distinct by task/context; 13-day and future-date tests are included.
- Self-entered external reviewer labels do not independently elevate competency status.
- Persistence tests added for evidence and review reference validation, soft-delete/restore, review restoration guard, and permanent evidence deletion cascading reviews.
- Repository tests and automated checks have passed on earlier branch heads; rerun them on the latest head after the local-calendar-date fix. Manual keyboard/focus/screen-reader/reduced-motion/responsive checks remain outstanding. Automated coverage is not proof of accessibility.


### Follow-up integrity case — 2026-11-27
- Added a domain regression case proving evidence linked to deleted journal/task records does not qualify or contribute to In progress status.
- Confirm final branch-head formatting, domain tests, persistence tests, full checks/build/size gates and manual accessibility review before merge.


## Manual accessibility verification — 2026-11-30

This section records maintainer-observed manual checks. These observations are not a WCAG conformance claim, automated axe result or full assistive-technology audit.

### Completed general-site checks

- **Keyboard-only navigation:** Passed. Tab and Shift+Tab traversal, visible focus/order, and Enter/Space operation were checked on the general site navigation and interactive controls.
- **Windows Narrator:** Passed for the navigation/landmark sample checked. Announcements included the skip-to-content link, primary navigation links, banner/header, main navigation, and portal/privacy navigation. This did not cover every workspace form or dynamic message.
- **Reduced motion:** Windows Accessibility > Visual effects > Animation effects was disabled. No continuing animation was observed. Browser-level `prefers-reduced-motion` emulation was not independently verified.
- **Narrow viewport:** Chrome DevTools at 320 × 800 px; no clipped text, overlap, unreadable content or unwanted horizontal scrolling was observed.
- **200% zoom:** No disappearing/overlapping content or horizontal scrolling was observed.

### Still required for Slice 4

- Manually exercise every Competencies evidence/review form: create, edit, link criteria/journal/task records, validation errors, save failures, status feedback, archive/restore and permanent deletion.
- Verify keyboard focus order, dialog focus/return behavior and operation of all Competencies controls using keyboard only.
- Use Narrator to verify accessible names, descriptions, validation feedback and dynamic status announcements for the Competencies forms and evidence/review actions.
- Repeat responsive and zoom checks on the Competencies views, including evidence/review forms and recovery controls.

Automated coverage and manual coverage are separate: Vitest domain/repository/component tests and fake-indexeddb migration tests exercise logic, validation and persistence boundaries; they do not prove real-browser keyboard behavior, screen-reader announcements, operating-system reduced-motion behavior or responsive usability of every form. Complete the outstanding Competencies manual pass before treating Slice 4 as merge-ready.
