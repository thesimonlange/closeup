<a href="media/orch-launch.mp4">
  <img src="media/orch-launch.webp" width="360" alt="Watch Orch open a collection in Explore, save a reference and find it again" />
</a>

# Closeup

**A camera for your UI.** Tell your agent what to show, and it films your interface as a launch video or a 4K still.

[Watch the Orch launch video (14s)](media/orch-launch.mp4)

## Install

```bash
npx skills add thesimonlange/closeup
```

Codex `$closeup` · Claude Code `/closeup`

> `/closeup` Film the waitlist demo. Follow the mascot onto the confirmation badge, then loop back to its face.

<details>
<summary>Install as a Claude Code plugin</summary>

```text
/plugin marketplace add thesimonlange/closeup
/plugin install closeup@closeup
```

Use `/closeup:closeup`.

</details>

<details>
<summary>Renderer setup</summary>

Install Node.js 20+, Chrome and FFmpeg with `ffprobe`. Run `npm ci` once in the skill’s `scripts` directory.

Use trusted pages, trusted shot files and demo data. The renderer relaxes browser security and can run scripts or submit forms.

</details>

## What it makes

**Loops** · [Waitlist badge (11s)](media/orch-waitlist.mp4) · [Layers (5s)](media/orch-layers.mp4)

<p>
  <a href="media/orch-waitlist.mp4"><img width="49%" src="media/orch-waitlist.webp" alt="Orch’s spinning mascot lands on badge No. 0037 above the words “You’re in”" /></a>
  <a href="media/orch-layers.mp4"><img width="49%" src="media/orch-layers.webp" alt="A saved reference and its bookmark lift off the collection grid" /></a>
</p>

**4K stills**

<p>
  <a href="media/orch-home.jpg"><img width="49%" src="media/orch-home.jpg" alt="Orch homepage headline in dark mode" /></a>
  <a href="media/orch-waitlist.jpg"><img width="49%" src="media/orch-waitlist.jpg" alt="Orch waitlist in light mode, with the headline in focus" /></a>
  <a href="media/orch-prompts.jpg"><img width="49%" src="media/orch-prompts.jpg" alt="Overlapping prompts about reflections and depth" /></a>
  <a href="media/orch-glass.jpg"><img width="49%" src="media/orch-glass.jpg" alt="Translucent controls on a blue glass reference" /></a>
</p>

## Reference

- **[Closeup](skills/closeup/SKILL.md)** — Choose a subject and frame the shot.
- **[Shot files](skills/closeup/references/shot-reference.md)** — Set the camera, focus and timing.
- **[Live sections](skills/closeup/references/web.md)** — Build an interactive product demo on your website.
- **[Examples](skills/closeup/examples)** — Try the included demo locally.

[MIT](LICENSE) © Simon Lange
