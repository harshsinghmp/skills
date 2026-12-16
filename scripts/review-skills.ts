import { existsSync } from "node:fs";
import { join } from "node:path";
import {
  approveSkill,
  findSkill,
  loadManifest,
  pendingSkills,
  rejectSkill,
  saveManifest,
} from "../src/manifest.ts";

function usage(): never {
  console.log(`Usage:
  bun run review                                  List skills awaiting approval
  bun run review --approve <name> [name...]       Approve pending skills for syncing
  bun run review --reject <name> [name...]        Remove pending skills from the manifest
  bun run review --approve-all                    Approve every pending skill
  bun run review --reject-all                     Reject every pending skill

New skills found by \`--discover\` are registered with "approved": false and are
skipped by sync until approved.`);
  process.exit(1);
}

function main() {
  const args = process.argv.slice(2);
  const manifest = loadManifest();
  let mode: "list" | "approve" | "reject" = "list";
  let approveAll = false;
  let rejectAll = false;
  const names: string[] = [];

  for (const arg of args) {
    if (arg === "--approve") mode = "approve";
    else if (arg === "--reject") mode = "reject";
    else if (arg === "--approve-all") approveAll = true;
    else if (arg === "--reject-all") rejectAll = true;
    else if (arg === "--list") mode = "list";
    else if (arg === "-h" || arg === "--help") usage();
    else if (arg.startsWith("--")) {
      console.error(`Unknown flag: ${arg}`);
      usage();
    } else {
      names.push(arg);
    }
  }

  if (approveAll || rejectAll || mode !== "list") {
    const pending = pendingSkills(manifest);
    const failed: string[] = [];

    const resolveTargets = (): string[] => {
      if (approveAll || rejectAll) return pending.map((s) => s.name);
      if (names.length === 0) {
        console.error("Provide at least one skill name (or use --approve-all/--reject-all).");
        usage();
      }
      return names;
    };

    const targets = resolveTargets();
    let changed = 0;

    if (approveAll || mode === "approve") {
      for (const name of targets) {
        const skill = findSkill(manifest, name);
        if (!skill) {
          console.error(`[REVIEW] Unknown skill '${name}'.`);
          failed.push(name);
          continue;
        }
        if (skill.approved !== false) {
          console.log(`[REVIEW] = '${skill.name}' is already active.`);
          continue;
        }
        approveSkill(manifest, skill.name);
        changed++;
        console.log(`[REVIEW] + Approved '${skill.name}'. Run \`bun run sync\` to sync it.`);
      }
    } else {
      for (const name of targets) {
        const skill = findSkill(manifest, name);
        if (!skill) {
          console.error(`[REVIEW] Unknown skill '${name}'.`);
          failed.push(name);
          continue;
        }
        if (skill.approved !== false) {
          console.error(`[REVIEW] Refusing to reject active skill '${skill.name}'; only pending skills can be rejected.`);
          failed.push(name);
          continue;
        }
        rejectSkill(manifest, skill.name);
        changed++;
        if (existsSync(join(process.cwd(), "skills", skill.name))) {
          console.warn(
            `[REVIEW] Note: local folder skills/${skill.name} still exists; remove it manually if desired.`
          );
        }
        console.log(`[REVIEW] - Rejected and removed '${skill.name}' from the manifest.`);
      }
    }

    if (changed > 0) {
      saveManifest(manifest);
      console.log(`[REVIEW] Saved manifest (${changed} change(s)).`);
    }
    if (failed.length > 0) process.exitCode = 1;
    return;
  }

  const pending = pendingSkills(manifest);
  if (pending.length === 0) {
    console.log("[REVIEW] No pending skills.");
    return;
  }
  console.log(`[REVIEW] ${pending.length} pending skill(s) awaiting approval:`);
  for (const skill of pending) {
    const source = skill.upstream
      ? `${skill.upstream.repo}#${skill.upstream.sourcePath}`
      : "no upstream";
    console.log(`  - ${skill.name} (${source}) — ${skill.description}`);
  }
  console.log(`\nApprove with \`bun run review --approve <name>\` or reject with \`--reject <name>\`.`);
}

main();
