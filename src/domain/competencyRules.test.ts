import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { COMPETENCY_RULES } from "./competencyRules";

const mind = readFileSync(new URL("../../mind.md", import.meta.url), "utf8");
const sourceCriteria = [
  ...mind.matchAll(
    /^- \*\*([A-Z]{2}-\d) — (.*?) \(NEEDS APPROVAL\):\*\* (.+)$/gm,
  ),
].map((match) => ({ key: match[1], label: match[2], requirement: match[3] }));

describe("competency rubric source integrity", () => {
  it("matches all 18 configured criterion labels and requirements to mind.md verbatim", () => {
    const configuredCriteria = COMPETENCY_RULES.flatMap((competency) =>
      competency.criteria.map(({ key, label, requirement }) => ({
        key,
        label,
        requirement,
      })),
    );
    expect(sourceCriteria).toHaveLength(18);
    expect(configuredCriteria).toEqual(sourceCriteria);
    expect(
      COMPETENCY_RULES.every(
        (competency) => competency.approvalStatus === "needs_approval",
      ),
    ).toBe(true);
  });
});
