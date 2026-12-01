import type { CompetencySlug } from "../persistence/schemas";
export type CriterionRule = {
  key: string;
  label: string;
  requirement: string;
  mandatory: true;
  requiresUnassisted: boolean;
};
export type CompetencyDefinition = {
  slug: CompetencySlug;
  approvalStatus: "needs_approval" | "approved";
  title: string;
  description: string;
  criteria: CriterionRule[];
};
const c = (
  key: string,
  label: string,
  requirement: string,
  requiresUnassisted = false,
): CriterionRule => ({
  key,
  label,
  requirement,
  mandatory: true,
  requiresUnassisted,
});
export const COMPETENCY_RULES: CompetencyDefinition[] = [
  {
    slug: "independent_coding",
    approvalStatus: "needs_approval",
    title: "Independent coding",
    description: "Build and explain working solutions independently.",
    criteria: [
      c(
        "IC-1",
        "Implement from a requirement",
        "From a written requirement and acceptance examples, produce a working implementation; explain key decisions and demonstrate it without relying on generated code during the demonstration.",
        true,
      ),
      c(
        "IC-2",
        "Modify unfamiliar code",
        "Make a scoped change in an unfamiliar codebase, identify affected files, and show a passing regression test or equivalent verification.",
      ),
      c(
        "IC-3",
        "Explain and adapt",
        "Explain the implementation's inputs, outputs, edge cases and trade-offs, then make a small unprepared change and verify it.",
        true,
      ),
    ],
  },
  {
    slug: "debugging",
    approvalStatus: "needs_approval",
    title: "Debugging",
    description: "Reproduce defects, test hypotheses and verify fixes.",
    criteria: [
      c(
        "DB-1",
        "Reproduce and isolate",
        "Reproduce a defect with a minimal case and record expected versus actual behavior.",
      ),
      c(
        "DB-2",
        "Form and test hypotheses",
        "Record at least two plausible causes, use logs/tests/debugger evidence to narrow them, and explain why the selected cause fits.",
      ),
      c(
        "DB-3",
        "Verify the fix",
        "Implement a fix, add a regression test, and show that the test fails before the fix and passes after it where practical.",
      ),
    ],
  },
  {
    slug: "architecture",
    approvalStatus: "needs_approval",
    title: "Architecture",
    description: "Describe system boundaries and trade-offs.",
    criteria: [
      c(
        "AR-1",
        "Describe system boundaries",
        "Create a component/data-flow diagram identifying responsibilities, trust boundaries and external dependencies.",
      ),
      c(
        "AR-2",
        "Compare alternatives",
        "Write a decision record comparing at least two feasible options against explicit constraints and trade-offs.",
      ),
      c(
        "AR-3",
        "Evolve safely",
        "Demonstrate a backward-compatible change or documented migration, including failure/rollback considerations and tests.",
      ),
    ],
  },
  {
    slug: "testing",
    approvalStatus: "needs_approval",
    title: "Testing",
    description: "Practice behavior, boundary and regression testing.",
    criteria: [
      c(
        "TE-1",
        "Test behavior and boundaries",
        "Write automated tests for normal, invalid and boundary inputs around a meaningful behavior.",
      ),
      c(
        "TE-2",
        "Diagnose a regression",
        "Demonstrate a test that fails for a known defect, then passes after a focused fix.",
      ),
      c(
        "TE-3",
        "Verify a user journey",
        "Automate a critical browser journey and record environment, command and result; identify what remains untested.",
      ),
    ],
  },
  {
    slug: "commercial_validation",
    approvalStatus: "needs_approval",
    title: "Commercial validation",
    description: "Validate user problems ethically.",
    criteria: [
      c(
        "CV-1",
        "Identify a specific problem",
        "Define a target user segment, problem statement and assumptions without presenting guesses as facts.",
      ),
      c(
        "CV-2",
        "Gather ethical user evidence",
        "Conduct and summarize a small set of consent-based interviews/usability sessions; separate direct observations from interpretation and protect personal data.",
      ),
      c(
        "CV-3",
        "Test a value proposition",
        "Run a low-cost, non-deceptive validation experiment with a predeclared success/stop criterion and report negative as well as positive results.",
      ),
    ],
  },
  {
    slug: "technical_fundamentals",
    approvalStatus: "needs_approval",
    title: "Technical fundamentals",
    description: "Apply and explain language, browser and data concepts.",
    criteria: [
      c(
        "TF-1",
        "Explain core concepts",
        "Explain a relevant language/runtime, browser/network or data concept accurately in the learner's own words and connect it to a working example.",
      ),
      c(
        "TF-2",
        "Apply the concept",
        "Implement a small example and demonstrate expected behavior with a test, trace or inspection.",
      ),
      c(
        "TF-3",
        "Reason about failure and safety",
        "Identify a realistic failure/security/performance boundary and demonstrate a mitigation or clearly bounded limitation.",
      ),
    ],
  },
];
export const CONSISTENCY_DAYS = 14;
export const STALE_AFTER_DAYS = 180;
