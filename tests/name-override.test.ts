import { describe, expect, it } from "bun:test";
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { applyNameOverride, directoriesEqual } from "../src/sync.ts";

function skillDir(frontmatterName: string, body = "Use it.\n"): string {
  const dir = mkdtempSync(join(tmpdir(), "skill-name-override-"));
  mkdirSync(dir, { recursive: true });
  writeFileSync(
    join(dir, "SKILL.md"),
    `---\nname: ${frontmatterName}\ndescription: test skill\n---\n\n${body}`,
    "utf8"
  );
  return dir;
}

describe("applyNameOverride", () => {
  it("rewrites only the frontmatter name line", () => {
    const dir = skillDir("setup");
    expect(applyNameOverride(dir, "blotato-setup")).toBe(true);
    const content = readFileSync(join(dir, "SKILL.md"), "utf8");
    expect(content).toContain("name: blotato-setup");
    expect(content).toContain("description: test skill");
    expect(content).toContain("Use it.");
  });

  it("is a no-op when the name already matches", () => {
    const dir = skillDir("impeccable");
    expect(applyNameOverride(dir, "impeccable")).toBe(false);
  });

  it("ignores directories without frontmatter", () => {
    const dir = mkdtempSync(join(tmpdir(), "skill-no-fm-"));
    writeFileSync(join(dir, "SKILL.md"), "# no frontmatter\n", "utf8");
    expect(applyNameOverride(dir, "anything")).toBe(false);
  });
});

describe("directoriesEqual with a managed name line", () => {
  it("treats a renamed frontmatter name as equal to upstream", () => {
    const upstream = skillDir("setup");
    const synced = skillDir("setup");
    applyNameOverride(synced, "blotato-setup");

    expect(directoriesEqual(upstream, synced, ".upstream-meta.json", "blotato-setup")).toBe(true);
    expect(directoriesEqual(upstream, synced, ".upstream-meta.json")).toBe(false);
  });

  it("still reports real content changes", () => {
    const upstream = skillDir("setup");
    const synced = skillDir("setup", "Different body.\n");
    applyNameOverride(synced, "blotato-setup");

    expect(directoriesEqual(upstream, synced, ".upstream-meta.json", "blotato-setup")).toBe(false);
  });
});
