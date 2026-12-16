import { describe, expect, it } from "bun:test";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { isExcludedSkillPath } from "../src/discover.ts";
import {
  approveSkill,
  pendingSkills,
  rejectSkill,
} from "../src/manifest.ts";
import {
  directoriesEqual,
  mergeSyncedDirectory,
  syncableSkills,
} from "../src/sync.ts";
import type { SkillEntry, SkillsManifest } from "../src/types.ts";

function tempSkillDir(files: Record<string, string>): string {
  const dir = mkdtempSync(join(tmpdir(), "skill-keep-delete-"));
  for (const [rel, content] of Object.entries(files)) {
    const full = join(dir, rel);
    mkdirSync(join(full, ".."), { recursive: true });
    writeFileSync(full, content, "utf8");
  }
  return dir;
}

describe("approval gate", () => {
  const pending: SkillEntry = {
    name: "new-skill",
    category: "general",
    description: "Discovered skill awaiting review",
    upstream: { repo: "owner/repo", sourcePath: "skills/new-skill" },
    autoAdded: true,
    approved: false,
  };
  const active: SkillEntry = {
    name: "live-skill",
    category: "general",
    description: "Already approved skill",
  };

  it("lists pending skills and skips them during sync unless opted in", () => {
    const manifest: SkillsManifest = {
      version: "1.0.0",
      description: "test",
      skills: [active, pending],
    };
    expect(pendingSkills(manifest).map((s) => s.name)).toEqual(["new-skill"]);
    expect(syncableSkills(manifest.skills).map((s) => s.name)).toEqual(["live-skill"]);
    expect(syncableSkills(manifest.skills, { includePending: true }).map((s) => s.name)).toEqual([
      "live-skill",
      "new-skill",
    ]);
  });

  it("approves pending skills and rejects only pending skills", () => {
    const manifest: SkillsManifest = {
      version: "1.0.0",
      description: "test",
      skills: [{ ...pending }, { ...active }],
    };
    expect(approveSkill(manifest, "new-skill")?.approved).toBe(true);
    expect(pendingSkills(manifest)).toHaveLength(0);
    expect(rejectSkill(manifest, "new-skill")).toBeUndefined();
    expect(rejectSkill(manifest, "live-skill")).toBeUndefined();
    expect(rejectSkill(manifest, "missing")).toBeUndefined();

    const manifest2: SkillsManifest = {
      version: "1.0.0",
      description: "test",
      skills: [{ ...pending }, { ...active }],
    };
    expect(rejectSkill(manifest2, "new-skill")?.name).toBe("new-skill");
    expect(manifest2.skills.map((s) => s.name)).toEqual(["live-skill"]);
  });
});

describe("discovery excludes template skills", () => {
  it("ignores skills nested under templates/", () => {
    expect(
      isExcludedSkillPath(
        "skills/core-engine/muse-updateagents/templates/.agents/skills/oklch-skill/SKILL.md"
      )
    ).toBe(true);
    expect(isExcludedSkillPath("skills/core-engine/muse-ops/SKILL.md")).toBe(false);
  });
});

describe("keep-on-delete sync", () => {
  it("keeps files deleted upstream and records them, until pruned", () => {
    const source = tempSkillDir({
      "SKILL.md": "---\nname: upstream\ndescription: Test skill description\n---\n\nBody\n",
      "shared.md": "v2\n",
      "nested/file.md": "new\n",
    });
    const target = tempSkillDir({
      "SKILL.md": "---\nname: upstream\ndescription: Test skill description\n---\n\nBody\n",
      "shared.md": "v1\n",
      "kept.md": "local copy\n",
      "nested/kept2.md": "local copy 2\n",
    });

    const first = mergeSyncedDirectory(source, target, { expectedName: "hub-skill" });
    expect(first.keptFiles).toEqual(["kept.md", "nested/kept2.md"]);
    expect(existsSync(join(target, "kept.md"))).toBe(true);
    expect(existsSync(join(target, "nested/kept2.md"))).toBe(true);
    expect(readFileSync(join(target, "shared.md"), "utf8")).toBe("v2\n");
    expect(readFileSync(join(target, "SKILL.md"), "utf8")).toContain("name: hub-skill");

    expect(
      directoriesEqual(source, target, ".upstream-meta.json", "hub-skill", first.keptFiles)
    ).toBe(true);
    expect(directoriesEqual(source, target, ".upstream-meta.json", "hub-skill")).toBe(false);

    writeFileSync(join(source, "shared.md"), "v3\n", "utf8");
    expect(
      directoriesEqual(source, target, ".upstream-meta.json", "hub-skill", first.keptFiles)
    ).toBe(false);

    const pruned = mergeSyncedDirectory(source, target, {
      expectedName: "hub-skill",
      prune: true,
    });
    expect(pruned.keptFiles).toEqual([]);
    expect(existsSync(join(target, "kept.md"))).toBe(false);
    expect(existsSync(join(target, "nested/kept2.md"))).toBe(false);
    expect(readFileSync(join(target, "shared.md"), "utf8")).toBe("v3\n");
    expect(directoriesEqual(source, target, ".upstream-meta.json", "hub-skill")).toBe(true);
  });

  it("stops keeping a file once upstream restores it", () => {
    const source = tempSkillDir({
      "SKILL.md": "---\nname: s\ndescription: Test skill description\n---\n",
      "restored.md": "upstream again\n",
    });
    const target = tempSkillDir({
      "SKILL.md": "---\nname: s\ndescription: Test skill description\n---\n",
      "restored.md": "old local\n",
      "still-gone.md": "keep me\n",
    });

    const result = mergeSyncedDirectory(source, target, { expectedName: "s" });
    expect(result.keptFiles).toEqual(["still-gone.md"]);
    expect(readFileSync(join(target, "restored.md"), "utf8")).toBe("upstream again\n");
    expect(existsSync(join(target, "still-gone.md"))).toBe(true);
  });
});
