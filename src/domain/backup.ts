import { z } from "zod";

import { LATEST_SCHEMA_VERSION } from "../persistence/database";
import {
  EvidenceSchema,
  JournalEntrySchema,
  ReviewSchema,
  SettingsSchema,
  TaskSchema,
  TrackSchema,
} from "../persistence/schemas";

const UtcTimestampSchema = z.string().datetime({ offset: true }).refine(
  (value) => value.endsWith("Z"),
  "Timestamp must be expressed in UTC with a trailing Z.",
);

const StoreCountsSchema = z.object({
  settings: z.number().int().nonnegative(),
  tracks: z.number().int().nonnegative(),
  tasks: z.number().int().nonnegative(),
  journalEntries: z.number().int().nonnegative(),
  evidence: z.number().int().nonnegative(),
  reviews: z.number().int().nonnegative(),
});

const BackupDataSchema = z.object({
  settings: z.array(SettingsSchema),
  tracks: z.array(TrackSchema),
  tasks: z.array(TaskSchema),
  journalEntries: z.array(JournalEntrySchema),
  evidence: z.array(EvidenceSchema),
  reviews: z.array(ReviewSchema),
});

export const BackupSchema = z.object({
  exportFormatVersion: z.literal(1),
  schemaVersion: z.number().int().positive(),
  exportedAt: UtcTimestampSchema,
  counts: StoreCountsSchema,
  data: BackupDataSchema,
});

export type Backup = z.infer<typeof BackupSchema>;
export type BackupStores = z.input<typeof BackupDataSchema>;
export type BackupParseResult =
  | { ok: true; backup: Backup }
  | { ok: false; errors: string[] };

export const MAX_IMPORT_BYTES = 10 * 1024 * 1024;

export function checkImportSize(byteLength: number): void {
  if (!Number.isSafeInteger(byteLength) || byteLength < 0) {
    throw new RangeError("The selected file has an invalid size.");
  }
  if (byteLength > MAX_IMPORT_BYTES) {
    throw new RangeError("Backup files must be 10 MiB or smaller.");
  }
}

export function buildBackup(stores: BackupStores, now: Date): Backup {
  const data = BackupDataSchema.parse(stores);
  const exportedAt = now.toISOString();
  return BackupSchema.parse({
    exportFormatVersion: 1,
    schemaVersion: LATEST_SCHEMA_VERSION,
    exportedAt,
    counts: {
      settings: data.settings.length,
      tracks: data.tracks.length,
      tasks: data.tasks.length,
      journalEntries: data.journalEntries.length,
      evidence: data.evidence.length,
      reviews: data.reviews.length,
    },
    data,
  });
}

function formatIssues(issues: z.ZodIssue[]): string[] {
  return issues.map((issue) => {
    const path = issue.path.length ? issue.path.join(".") : "Backup";
    return `${path}: ${issue.message}`;
  });
}

function validateReferences(backup: Backup): string[] {
  const errors: string[] = [];
  const trackIds = new Set(backup.data.tracks.map((record) => record.id));
  const taskIds = new Set(backup.data.tasks.map((record) => record.id));
  const journalIds = new Set(backup.data.journalEntries.map((record) => record.id));
  const evidenceIds = new Set(backup.data.evidence.map((record) => record.id));

  for (const task of backup.data.tasks) {
    if (!trackIds.has(task.trackId)) {
      errors.push(`tasks record ${task.id}: trackId references missing track ${task.trackId}.`);
    }
  }
  for (const evidence of backup.data.evidence) {
    if (evidence.journalEntryId && !journalIds.has(evidence.journalEntryId)) {
      errors.push(`evidence record ${evidence.id}: journalEntryId references missing journal entry ${evidence.journalEntryId}.`);
    }
    if (evidence.taskId && !taskIds.has(evidence.taskId)) {
      errors.push(`evidence record ${evidence.id}: taskId references missing task ${evidence.taskId}.`);
    }
  }
  for (const review of backup.data.reviews) {
    if (!evidenceIds.has(review.evidenceId)) {
      errors.push(`reviews record ${review.id}: evidenceId references missing evidence ${review.evidenceId}.`);
    }
  }
  return errors;
}

function validateUniqueIds(backup: Backup): string[] {
  const errors: string[] = [];
  for (const store of Object.keys(backup.data) as (keyof Backup["data"])[]) {
    const seen = new Set<string>();
    for (const record of backup.data[store]) {
      if (seen.has(record.id)) {
        errors.push(`${store} store contains duplicate record id ${record.id}.`);
      }
      seen.add(record.id);
    }
  }
  return errors;
}

export function parseBackup(text: string): BackupParseResult {
  let input: unknown;
  try {
    input = JSON.parse(text);
  } catch {
    return { ok: false, errors: ["The selected file is not valid JSON."] };
  }

  if (typeof input !== "object" || input === null || Array.isArray(input)) {
    return { ok: false, errors: ["The backup must be a JSON object."] };
  }

  const header = input as Record<string, unknown>;
  if (header.exportFormatVersion !== 1) {
    return {
      ok: false,
      errors: ["This backup format version is unsupported. Expected export format version 1."],
    };
  }
  if (
    typeof header.schemaVersion === "number" &&
    header.schemaVersion > LATEST_SCHEMA_VERSION
  ) {
    return {
      ok: false,
      errors: [
        `This backup uses database schema version ${header.schemaVersion}, which is newer than this app supports (version ${LATEST_SCHEMA_VERSION}). Update Growvidence before importing it.`,
      ],
    };
  }

  const parsed = BackupSchema.safeParse(input);
  if (!parsed.success) {
    const errors = formatIssues(parsed.error.issues);
    if (typeof header.schemaVersion === "number" && header.schemaVersion < LATEST_SCHEMA_VERSION) {
      errors.unshift(
        `This older backup (schema version ${header.schemaVersion}) does not match the record schemas supported by this app.`,
      );
    }
    return { ok: false, errors };
  }

  const backup = parsed.data;
  const errors = [
    ...Object.entries(backup.counts)
      .filter(([store, count]) => count !== backup.data[store as keyof Backup["data"]].length)
      .map(([store]) => `counts.${store}: count does not match the number of records in data.`),
    ...validateUniqueIds(backup),
    ...validateReferences(backup),
  ];
  return errors.length
    ? { ok: false, errors }
    : { ok: true, backup };
}
