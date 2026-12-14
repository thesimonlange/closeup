# AGENTS.md

Guidance for agents working on this repository. `.claude/CLAUDE.md` imports this file.

This repository holds one agent skill, `closeup`, in `skills/closeup/`. It ships through
`npx skills add thesimonlange/closeup` and as the Claude Code plugin `closeup`. Use
`$closeup` in Codex, `/closeup` for the standalone Claude Code skill, or `/closeup:closeup` for the plugin.

## Run the checks before you finish

```bash
cd skills/closeup/scripts && npm install && cd ../../..
node scripts/check-examples.mjs
```

Every bundled example must print `ok`. The checks use Node.js 20+ and Google Chrome.
Install FFmpeg for video, contact sheets and tiled stills. After touching a manifest,
also run `claude plugin validate .`.

Bump `version` in `.claude-plugin/plugin.json` whenever `skills/` changes. `claude plugin update`
compares that number and nothing else, so an unbumped change never reaches plugin users.

## What is fixed and what is written

The skill has a fixed engine and a written input. `assets/stage.html` (the 3D stage) and
`scripts/render.mjs` (the renderer and its check) are the engine. A shot file is the input. When a
render looks wrong, the fix almost always belongs in the shot file or in the guidance that led to
it. Change the engine only when no shot file can produce the right result, and then add or update an
example that proves it.

A mistake an agent makes twice becomes a line in the check (`review()` in `render.mjs`), not a new
paragraph in `SKILL.md`. The check prints the fix with the fault.

## Where a rule lives

- `SKILL.md` holds the decisions: film or interface, the workflow, directing, stills, blur and the
  traps. It stays under 400 lines.
- `references/shot-reference.md` holds every key of the shot file and its default.
- `references/web.md` holds the interface purpose: tilted sections on live pages.
- `references/look-study.md` holds what the look is, measured from reference videos.

Each rule lives in one of these. Before adding a sentence, check that the file does not already say
it, and point at the owner instead of restating it.

## Examples are the bar

Each example in `skills/closeup/examples/` teaches one thing, named in the Examples table in `SKILL.md`.
They film made-up demo UIs (a call-notes app called Tally). Never add real people's names, real
customer data or a client's product to an example or to `media/`.

## How the prose reads

- Plain, direct sentences. Exact values where there are values.
- A `description` says what the skill does and when to use it, and stays under 1,024 characters.
- No drawn additions to the UI anywhere in the guidance: the skill adds lens, focus, light and
  motion, nothing else.
