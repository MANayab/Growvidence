# Changelog

All notable changes to Growvidence will be documented here. This project follows Keep a Changelog. Versions use Semantic Versioning while the project is pre-1.0.

## [Unreleased]

### Added
- Root MIT License and `package.json` license metadata.
- Public `/privacy/` page documenting browser-local storage and site hosting/privacy boundaries.
- Slice 2: local learning-track and task management, list/status-board views, date-based views, and task/track lifecycle actions. Merged in PR #12.
- Slice 3 (PR #13 merged): learning journal with local canonical `date`, learned/blocked/next fields, AI-use disclosure modes, filters, summaries, delete lifecycle and IndexedDB v4 migration.
- Draft release notes for proposed 0.2.0 milestone.

## [0.2.0] — Draft

### Added
- Phase 0: product principles, initial scope, architecture direction, data-model/ADR groundwork, quality gates and repository governance.
- Phase 1: public static Astro site, responsive layout, metadata and structured data, crawler files, GitHub Actions CI and Pages deployment.
- Slice 1: /app/ shell, React island/hash navigation, local theme preference, IndexedDB v2 persistence foundation and settings/track repository groundwork.
- Slice 2 (PR #12 merged): track management, optional user-added starter tracks, task create/edit/statuses, list and status-board views, daily/weekly/monthly due-date views, IndexedDB v3 task store and migrations.
- Slice 3 (PR #13 merged): journal workflow, AI-use disclosures, filters/summaries, and IndexedDB v4 migration.

### Changed
- CI verification and app bundle-size reporting for the Slice 2 review branch.

### Known status
- Version 0.2.0 remains a historical draft milestone. Slice 2 and Slice 3 are merged. The v0.3.0 tag and published GitHub pre-release already exist; this PR does not change either
- Historical snapshot: at the time of this draft milestone, later competency, evidence and dashboard slices were still pending.

## Unreleased — Slice 4 competency and evidence preview (Draft PR #16; not released)

### Added
- Implement six competency areas with 18 criterion definitions, criterion-level evidence, computed progress/statuses and the IndexedDB v5 evidence/review stores.
- Add evidence and review creation, editing, soft deletion, restore, permanent deletion and evidence-to-review deletion cascade, with active-record/criterion relationship validation.
- Add evidence qualification rules for local calendar dates, future/invalid evidence exclusion, active linked journal/task records, and chronological 14-day repeats in a distinct task or context.
- Add regression coverage for rubric approval gates, evidence integrity, repository relationships, migration and recovery/deletion behavior.

### Changed
- Keep all criteria and rubric thresholds `NEEDS APPROVAL`; complete evidence under an unapproved rubric yields `Needs approval`, not Demonstrated or Consistent.
- Treat reviewer type, label and feedback as learner-entered, unauthenticated supporting feedback. Reviews do not alter computed competency status or establish independent verification.
- Update the privacy page to describe local evidence/review records, external artifact-link behavior and evidence/review deletion semantics.
- Remove the stale Planned badge from Competencies in workspace navigation and update public product-status wording to identify the feature as a preview.

### Verification and release status
- PR #16 remains Draft. Slice 4 is implemented on the PR branch but is not merged, deployed or released.
- General site keyboard navigation, Narrator navigation landmarks/links, reduced-motion setting observation, 320 px viewport and 200% zoom were manually checked. Competencies evidence/review forms and their validation/status feedback still require a dedicated manual accessibility pass.
- The privacy commit `3f463d0` failed the formatting gate; unit tests and build were skipped on that exact commit. Recheck CI on the latest PR head before merge.
