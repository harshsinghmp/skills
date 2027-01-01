# Changelog

All notable changes to this hub are documented here, following [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). Upstream skill-content syncs ride the automated PRs and are not listed individually.

## [Unreleased]

### Added

- **bloodmotion** (`bikinmotion/bloodmotion`, `skills/bloodmotion` on the `dev` branch): renders HTML/CSS/GSAP compositions to MP4/WebM/MOV/GIF without a browser — motion graphics, animated explainers, title cards and social clips; category `creative`. Registered through the link-only ingest protocol and tracked by the daily upstream sync.
- **Approval gate for discovered skills**: `--discover` now registers new upstream skills with `approved: false` and sync skips pending entries until a maintainer reviews them. New `bun run review` CLI lists pending skills, `--approve`/`--approve-all` activates them, and `--reject`/`--reject-all` removes pending candidates. Discovery also skips `templates/` paths so embedded template skills (e.g. `oklch-skill`) are not registered.
- **Keep upstream-deleted files**: sync now merges instead of clean-replacing, retaining local files upstream deleted and recording them in `keptFiles` in `.upstream-meta.json`; `bun run sync -- --prune` is required to delete them. Tests: `tests/review-gate.test.ts`.
- Manifest cleanup after PR #15 review: added 73 approved upstream skills (22 external + 51 Muse `muse-*` skills, excluding the `oklch-skill` template false positive) and removed 8 dead `harshsinghmp/muse-skills` legacy entries (`agent-handoff`, `code-review-linus-torvalds-style`, `context-anchor`, `dead-letter`, `designscope`, `new-project`, `pua`, `updateagents`) that upstream renamed to `muse-*`.
- Sync now writes the manifest name into each copied `SKILL.md` frontmatter `name:` line (and normalizes that line in the content-equality check, so repeat syncs still report `unchanged`). `npx skills add` names skills from frontmatter, not folders, so this is what makes `blotato-*` install distinguishable and stops Blotato's `post-writer` silently overwriting the `charlie947` one. Tests: `tests/name-override.test.ts`.
- `sync-skills.yml` now runs `bun test` and `bun run typecheck` in the sync job, so a nightly sync PR is fully gated even though its own `pull_request` CI run is held as `action_required` (PRs authored by `github-actions[bot]` need maintainer approval).
- `impeccable` (pbakaus/impeccable, `.agents/skills/impeccable`) and `fframes-video` (dmtrKovalenko/fframes, `skills/fframes-video`) upstream skills, category `creative`; tracked by the daily sync via `skills.manifest.json`.
- All 18 `blotato/contentskills` skills, category `marketing`, renamed with a `blotato-` prefix (`blotato-automate-*`, `blotato-brand-brief`, `blotato-content-coach`, `blotato-generate`, `blotato-make-video`, `blotato-personal-brand-os`, `blotato-post-grader`, `blotato-post-scheduler`, `blotato-post-writer`, `blotato-quality-check`, `blotato-repurpose`, `blotato-reverse-engineer`, `blotato-setup`, `blotato-viral-hooks`) so generic upstream names stay distinguishable in this hub; the prefix also resolves the `post-writer` collision with the `charlie947/social-media-skills` skill. Folder/frontmatter name drift warnings for these are expected (upstream `SKILL.md` files are never edited).
- Discovery now collapses same-named harness copies of a skill (e.g. `.claude/skills/x`, `plugin/skills/x`) to one canonical copy and ignores `tests/`/`fixtures/` skill copies, so daily `--discover` syncs cannot re-register duplicates like `impeccable-2`.
- Link-only ingest protocol in `AGENTS.md`: any agent with just a skill link runs `bun run add <link>` then `bun run validate`.
- Contract tests (`tests/link-ingest.test.ts`) covering collision suffixing and path re-registration skips.
- `CONTRIBUTING.md`, issue templates, and pull request template.

### Fixed

- Resynced all 46 Muse Skills (`muse-*`) to upstream's semantic category paths (`skills/agency/...`, `skills/core/...`, `skills/context/...`, `skills/quality/...`, `skills/design/...`, `skills/reflection/...`) and refreshed their synced copies, including `muse-design` now under `skills/design/muse-design`.
- Single-skill ingest now suffixes taken names (`-2`, `-3`) instead of erroring, matching whole-repo and `--discover` behavior.
- GitHub release/archive URLs rejected with an actionable resend-as-tree/blob error instead of surprise whole-repo ingest.
- `bun run add --category` validates against the seven manifest categories.
- `AGENTS.md` invariants corrected to match enforcement: missing frontmatter fields are errors, short descriptions and folder/name drift are warnings (known: `agent-handoff`, `code-review-linus-torvalds-style`).
