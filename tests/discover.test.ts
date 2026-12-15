import { describe, expect, it } from "bun:test";
import { dedupeSkillDirs } from "../src/discover.ts";
import type { DiscoveredSkill } from "../src/types.ts";

function skill(path: string, declaredName?: string): DiscoveredSkill {
  return {
    path,
    dirName: path.split("/").pop() ?? "",
    declaredName,
  };
}

describe("dedupeSkillDirs", () => {
  it("collapses harness copies of one skill to the .agents/skills copy", () => {
    const result = dedupeSkillDirs([
      skill(".agent/skills/impeccable"),
      skill(".claude/skills/impeccable"),
      skill(".agents/skills/impeccable"),
      skill("plugin/skills/impeccable"),
      skill("tests/oracle/workspaces/ctx-pin/.agents/skills/impeccable"),
    ]);
    expect(result).toHaveLength(1);
    expect(result[0].path).toBe(".agents/skills/impeccable");
  });

  it("prefers a root skills/ copy over harness copies", () => {
    const result = dedupeSkillDirs([
      skill(".cursor/skills/fframes-video"),
      skill("skills/fframes-video"),
    ]);
    expect(result).toHaveLength(1);
    expect(result[0].path).toBe("skills/fframes-video");
  });

  it("keeps distinct skills untouched", () => {
    const result = dedupeSkillDirs([
      skill("skills/animate"),
      skill(".agents/skills/muse-brief"),
      skill("handoff"),
    ]);
    expect(result.map((s) => s.path)).toEqual([
      "skills/animate",
      ".agents/skills/muse-brief",
      "handoff",
    ]);
  });

  it("dedupes by declared frontmatter name when folders differ", () => {
    const result = dedupeSkillDirs([
      skill(".claude/skills/agent-handoff", "handoff"),
      skill("skills/handoff", "handoff"),
    ]);
    expect(result).toHaveLength(1);
    expect(result[0].path).toBe("skills/handoff");
  });
});
