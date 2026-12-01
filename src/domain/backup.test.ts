import { describe, expect, it } from "vitest";

import { LATEST_SCHEMA_VERSION } from "../persistence/database";
import {
  buildBackup,
  checkImportSize,
  MAX_IMPORT_BYTES,
  parseBackup,
  type BackupStores,
} from "./backup";

const trackId = "4b6b3c1e-43a7-4c31-9e6e-b2d62d9e4c4f";
const taskId = "4b6b3c1e-43a7-4c31-9e6e-b2d62d9e4c50";
const journalId = "aab6e5e8-fd34-4ad1-9f02-1dd44c80a231";
const evidenceId = "aab6e5e8-fd34-4ad1-9f02-1dd44c80a232";
const reviewId = "aab6e5e8-fd34-4ad1-9f02-1dd44c80a233";
const timestamp = "2026-11-21T00:00:00.000Z";

const stores: BackupStores = {
  settings: [{
    id: "user-settings", schemaVersion: 1, createdAt: timestamp,
    updatedAt: timestamp, deletedAt: null, theme: "dark",
  }],
  tracks: [{
    id: trackId, schemaVersion: 1, createdAt: timestamp, updatedAt: timestamp,
    deletedAt: timestamp, title: "Archived track", description: "", archivedAt: null,
  }],
  tasks: [{
    id: taskId, schemaVersion: 1, createdAt: timestamp, updatedAt: timestamp,
    deletedAt: null, trackId, title: "Task", description: "", status: "today",
    priority: "normal", dueDate: null, estimatedMinutes: null, actualMinutes: null, tags: [],
  }],
  journalEntries: [{
    id: journalId, schemaVersion: 1, createdAt: timestamp, updatedAt: timestamp,
    deletedAt: null, title: "Journal", learned: "", blocked: "", next: "",
    trackId, taskId, confidence: 3, minutesSpent: 0, date: "2026-11-21",
  }],
  evidence: [{
    id: evidenceId, schemaVersion: 1, createdAt: timestamp, updatedAt: timestamp,
    deletedAt: null, competencySlug: "debugging", criterionKey: "diagnose",
    title: "Evidence", description: "", context: "", linkUrl: null,
    journalEntryId: journalId, taskId,
  }],
  reviews: [{
    id: reviewId, schemaVersion: 1, createdAt: timestamp, updatedAt: timestamp,
    deletedAt: null, evidenceId, reviewerType: "self", reviewerLabel: "Me",
    feedback: "Useful", outcome: "confirm", reviewedAt: timestamp,
  }],
};

const makeBackup = () => buildBackup(stores, new Date(timestamp));

describe("backup format", () => {
  it("builds and parses a full-fidelity round trip, including soft-deleted records", () => {
    const backup = makeBackup();
    expect(backup.schemaVersion).toBe(LATEST_SCHEMA_VERSION);
    expect(backup.counts).toEqual({
      settings: 1, tracks: 1, tasks: 1, journalEntries: 1, evidence: 1, reviews: 1,
    });
    expect(backup.data.tracks[0].deletedAt).toBe(timestamp);
    expect(parseBackup(JSON.stringify(backup))).toEqual({ ok: true, backup });
  });

  it("rejects files larger than 10 MiB before parsing", () => {
    expect(MAX_IMPORT_BYTES).toBe(10 * 1024 * 1024);
    expect(() => checkImportSize(MAX_IMPORT_BYTES + 1)).toThrow(/10 MiB/);
    expect(() => checkImportSize(MAX_IMPORT_BYTES)).not.toThrow();
  });

  it("rejects malformed JSON", () => {
    expect(parseBackup("{broken")).toMatchObject({
      ok: false, errors: ["The selected file is not valid JSON."],
    });
  });

  it("rejects unsupported export format versions", () => {
    expect(parseBackup(JSON.stringify({ ...makeBackup(), exportFormatVersion: 2 }))).toMatchObject({
      ok: false, errors: [expect.stringMatching(/unsupported/i)],
    });
  });

  it("rejects a schema version newer than the current database", () => {
    expect(parseBackup(JSON.stringify({ ...makeBackup(), schemaVersion: LATEST_SCHEMA_VERSION + 1 }))).toMatchObject({
      ok: false, errors: [expect.stringMatching(/newer than this app supports/i)],
    });
  });

  it("rejects mismatched per-store counts", () => {
    const backup = makeBackup();
    backup.counts.tasks = 0;
    expect(parseBackup(JSON.stringify(backup))).toMatchObject({
      ok: false, errors: [expect.stringContaining("counts.tasks")],
    });
  });

  it("rejects duplicate IDs within a store", () => {
    const backup = makeBackup();
    backup.data.tracks.push({ ...backup.data.tracks[0] });
    backup.counts.tracks++;
    expect(parseBackup(JSON.stringify(backup))).toMatchObject({
      ok: false, errors: [expect.stringContaining("tracks store contains duplicate")],
    });
  });

  it("reports each broken task, evidence and review reference with store and record ID", () => {
    const backup = makeBackup();
    backup.data.tasks[0].trackId = "00000000-0000-4000-8000-000000000000";
    backup.data.evidence[0].journalEntryId = "00000000-0000-4000-8000-000000000001";
    backup.data.evidence[0].taskId = "00000000-0000-4000-8000-000000000002";
    backup.data.reviews[0].evidenceId = "00000000-0000-4000-8000-000000000003";
    const result = parseBackup(JSON.stringify(backup));
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors).toEqual(expect.arrayContaining([
        expect.stringContaining(`tasks record ${taskId}: trackId`),
        expect.stringContaining(`evidence record ${evidenceId}: journalEntryId`),
        expect.stringContaining(`evidence record ${evidenceId}: taskId`),
        expect.stringContaining(`reviews record ${reviewId}: evidenceId`),
      ]));
    }
  });

  it("preserves HTML and script-looking text as inert string data", () => {
    const backup = makeBackup();
    const hostileText = '<img src=x onerror="alert(1)"><script>alert("x")</script>';
    backup.data.journalEntries[0].learned = hostileText;
    const result = parseBackup(JSON.stringify(backup));
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.backup.data.journalEntries[0].learned).toBe(hostileText);
  });

  it("rejects invalid record dates", () => {
    const backup = makeBackup();
    backup.data.journalEntries[0].date = "2026-02-30";
    expect(parseBackup(JSON.stringify(backup)).ok).toBe(false);
  });

  it("requires exportedAt to be a UTC timestamp", () => {
    const backup = makeBackup();
    backup.exportedAt = "2026-11-21T05:30:00+05:30";
    expect(parseBackup(JSON.stringify(backup)).ok).toBe(false);
  });
});
