import type {
  Evidence,
  JournalEntry,
  Review,
  CompetencySlug,
  Task,
} from "../persistence/schemas";
import {
  COMPETENCY_RULES,
  CONSISTENCY_DAYS,
  STALE_AFTER_DAYS,
} from "./competencyRules";
export type CompetencyStatus =
  | "Not started"
  | "In progress"
  | "Needs approval"
  | "Demonstrated"
  | "Consistent";
export type CriterionAssessment = {
  criterionKey: string;
  label: string;
  requirement: string;
  satisfied: boolean;
  evidence: Evidence[];
  excludedEvidence: Array<{ evidence: Evidence; reason: string }>;
  explanation: string;
};
export type CompetencyAssessment = {
  slug: CompetencySlug;
  title: string;
  status: CompetencyStatus;
  criteria: CriterionAssessment[];
  lastEvidenced: string | null;
  mayBeStale: boolean;
  explanation: string;
};
const DAY = 86400000;
const calendarDay = (date: string) => Date.parse(date + "T00:00:00Z") / DAY;
function localDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}
const evidenceDate = (e: Evidence, journals: JournalEntry[]) =>
  journals.find((x) => x.id === e.journalEntryId && !x.deletedAt)?.date ??
  localDate(new Date(e.createdAt));
const isValidDate = (date: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(date) &&
  Number.isFinite(Date.parse(date + "T00:00:00Z")) &&
  new Date(Date.parse(date + "T00:00:00Z")).toISOString().slice(0, 10) === date;
type CriterionRuleLike = { requiresUnassisted: boolean };
function exclusionReason(
  e: Evidence,
  rule: CriterionRuleLike,
  journals: JournalEntry[],
  tasks: Task[],
  today: string,
): string | null {
  const journal = e.journalEntryId
    ? journals.find((item) => item.id === e.journalEntryId)
    : undefined;
  if (e.journalEntryId && (!journal || journal.deletedAt))
    return "its linked journal entry was deleted or is unavailable";
  const task = e.taskId
    ? tasks.find((item) => item.id === e.taskId)
    : undefined;
  if (e.taskId && (!task || task.deletedAt))
    return "its linked task was deleted or is unavailable";
  const date = evidenceDate(e, journals);
  if (!isValidDate(date))
    return "its evidence date is invalid and cannot count";
  if (date > today) return `dated in the future; counts from ${date}`;
  const hasLink = !!e.linkUrl && /^https?:\/\//i.test(e.linkUrl);
  const activeJournal = journal && !journal.deletedAt ? journal : undefined;
  if (rule.requiresUnassisted && activeJournal?.aiUse.mode !== "unassisted")
    return "linked journal entry is not marked unassisted (required here)";
  if (!hasLink && !activeJournal)
    return "no qualifying artifact or journal link";
  return null;
}
export function computeCompetencies(
  evidence: Evidence[],
  reviews: Review[],
  journals: JournalEntry[],
  tasks: Task[],
  now = new Date(),
): CompetencyAssessment[] {
  void reviews;
  // Journal dates are local calendar dates; comparing them with a UTC date
  // would incorrectly reject entries created shortly after local midnight.
  const today = localDate(now);
  return COMPETENCY_RULES.map((comp) => {
    const criteria = comp.criteria.map((rule) => {
      const related = evidence.filter(
        (e) =>
          !e.deletedAt &&
          e.competencySlug === comp.slug &&
          e.criterionKey === rule.key,
      );
      const classified = related.map((item) => ({
        item,
        reason: exclusionReason(item, rule, journals, tasks, today),
      }));
      const good = classified
        .filter((item) => item.reason === null)
        .map((item) => item.item);
      const excludedEvidence = classified
        .filter((item) => item.reason !== null)
        .map((item) => ({ evidence: item.item, reason: item.reason! }));
      return {
        criterionKey: rule.key,
        label: rule.label,
        requirement: rule.requirement,
        satisfied: good.length > 0,
        evidence: good,
        excludedEvidence,
        explanation: good.length
          ? "Satisfied by " + good.length + " qualifying item(s)."
          : excludedEvidence.length
            ? excludedEvidence.length +
              " evidence item(s) excluded; see the reason(s) below."
            : "No qualifying evidence yet.",
      };
    });
    const valid = criteria.flatMap((x) => x.evidence),
      complete = criteria.every((x) => x.satisfied);
    // Review labels and external-review claims are self-entered locally, not authenticated.
    // Reviews therefore never independently elevate competency status.
    const repeat = valid.some((a) =>
      valid.some((b) => {
        if (a.id === b.id || a.criterionKey !== b.criterionKey) return false;
        const dateA = evidenceDate(a, journals);
        const dateB = evidenceDate(b, journals);
        if (!isValidDate(dateA) || !isValidDate(dateB)) return false;
        const dayA = Date.parse(dateA + "T00:00:00Z");
        const dayB = Date.parse(dateB + "T00:00:00Z");
        return (
          dayB - dayA >= CONSISTENCY_DAYS * DAY &&
          ((a.taskId && b.taskId && a.taskId !== b.taskId) ||
            (a.context &&
              b.context &&
              a.context.trim().toLowerCase() !==
                b.context.trim().toLowerCase()))
        );
      }),
    );
    const status: CompetencyStatus = complete
      ? comp.approvalStatus === "approved"
        ? repeat
          ? "Consistent"
          : "Demonstrated"
        : "Needs approval"
      : criteria.some((criterion) => criterion.evidence.length > 0)
        ? "In progress"
        : "Not started";
    const dated = valid.map((e) => evidenceDate(e, journals)).sort();
    const last = dated.at(-1) ?? null;
    const age = last ? calendarDay(today) - calendarDay(last) : 0;
    const stale = !!last && age > STALE_AFTER_DAYS;
    const explanation =
      status === "Needs approval"
        ? "All mandatory criteria have qualifying evidence, but this rubric is not approved. Demonstrated or Consistent status cannot be assigned yet."
        : status === "Consistent"
          ? "Mandatory criteria are evidenced and a repeat at least 14 days later in a distinct context/task exists. Reviews entered in this app are self-reported and do not independently verify competency."
          : status === "Demonstrated"
            ? "Every mandatory criterion has qualifying evidence; a qualifying repeat is not yet met. Reviews entered in this app are self-reported and do not independently verify competency."
            : status === "In progress"
              ? "Evidence exists, but mandatory criteria are still missing."
              : "No evidence has been recorded.";
    return {
      slug: comp.slug,
      title: comp.title,
      status,
      criteria,
      lastEvidenced: last,
      mayBeStale: stale,
      explanation,
    };
  });
}
