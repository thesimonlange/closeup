# Closeup

[![skills.sh](https://skills.sh/b/thesimonlange/closeup)](https://skills.sh/thesimonlange/closeup)

**A camera for your UI.** Turn a real interface into a launch video, a hero still or a live section on your website.

<p align="center">
  <img src="media/hero.gif" width="100%" alt="The camera glides across a tilted app as a tab switches and an answer appears." />
</p>

Give Closeup a URL, HTML prototype, screenshot or screen recording. Pick the detail you want people
to notice. Closeup frames it in perspective and brings it into focus while the interface runs.
For live web sections, it keeps the text sharp and lets the reader step through the UI.

[Watch the launch video](media/launch-video.mp4) · [Browse the examples](skills/closeup/examples) · [Read the skill](skills/closeup/SKILL.md)

## Install

```sh
npx skills add thesimonlange/closeup
```

Choose your agent in the installer. Use `$closeup` in Codex or `/closeup` in Claude Code.
You can also copy the entire [closeup folder](skills/closeup) into your agent's skills directory.

<details>
<summary>Install as a Claude Code plugin</summary>

```text
/plugin install closeup --marketplace thesimonlange/closeup
```

If your version uses the two-step installer, run these commands in Claude Code.

```text
/plugin marketplace add thesimonlange/closeup
/plugin install closeup@closeup
```

Invoke the plugin with `/closeup:closeup`.

</details>

### Renderer setup

Use **Node.js 20+**, **Google Chrome** and **FFmpeg** with `ffprobe`. Closeup uses FFmpeg for
contact sheets, large stills and video. The only npm dependency is `playwright-core`, which
drives your installed browser.

Run `npm ci` once in the installed skill's `scripts/` directory. For a project install in
`.agents/skills`, run this from your project root.

```sh
npm ci --prefix .agents/skills/closeup/scripts
```

## Try a prompt

```text
$closeup Make a 15-second launch video of http://localhost:3000.
Start on the search field, type a question and follow the answer as it appears.
```

```text
/closeup Make a square hero still of the pricing card. Keep the yearly price in focus.
```

```text
/closeup Build a live “How it works” section. Show a tilted inbox beside the steps
and open the matching message when I select a step.
```

## What it makes

<table>
  <tr>
    <td width="50%"><img src="media/launch-video.jpg" alt="A headline on a tilted page with a band of sharp text" /><br /><b>Launch video</b><br />A tab switches, a question is typed and an answer streams in. <a href="media/launch-video.mp4">Watch 15s</a></td>
    <td width="50%"><img src="media/soft-reel.gif" alt="A chart counts up before the camera shifts focus" /><br /><b>Soft reel</b><br />One camera angle connects several components through changes in focus. <a href="media/soft-reel.mp4">Watch 15s</a></td>
  </tr>
  <tr>
    <td><img src="media/fly-over.jpg" alt="A low view down a long landing page" /><br /><b>Fly-over</b><br />A single take travels down the page and loops back to the hero. <a href="media/fly-over.mp4">Watch 14s</a></td>
    <td><img src="media/wall.jpg" alt="A grid of twenty screens in perspective" /><br /><b>Wall of screens</b><br />The camera pans across a grid of product states. <a href="media/wall.mp4">Watch 8s</a></td>
  </tr>
  <tr>
    <td><img src="media/layers.jpg" alt="A card and tab bar casting shadows above a page" /><br /><b>Floating layers</b><br />Individual elements lift off the page and cast shadows.</td>
    <td><img src="media/still.jpg" alt="A close-up of the word written in the headline" /><br /><b>Hero stills</b><br />A dedicated camera keeps the chosen word or card in focus.</td>
  </tr>
</table>

### Live web sections

<img src="media/web-section.jpg" alt="Steps on the left control the tilted product interface on the right" />

Closeup builds the section in your project with HTML, CSS and JavaScript. The
[example](skills/closeup/examples/web-section.html) pairs a tilted card with three steps.
The checker tests each state at desktop and phone widths and with reduced motion.

## Run locally

From the repository root, render a preview sheet, a 4K still and a short draft video using
the included demo app, Tally. Outputs go to `out/`.

```sh
npm ci --prefix skills/closeup/scripts
node skills/closeup/scripts/render.mjs skills/closeup/examples/launch-video.json --contact out/check.png
node skills/closeup/scripts/render.mjs skills/closeup/examples/stills.json --shot 1 --still out/card.png
node skills/closeup/scripts/render.mjs skills/closeup/examples/macro.json --video out/macro.mp4 --draft
```

Run `node scripts/check-examples.mjs` to check all ten examples. To check a single example,
use its name, as in `node scripts/check-examples.mjs web-section`.

## How it works

The agent writes a [JSON shot file](skills/closeup/references/shot-reference.md) that sets the
source, camera, focus and timing. Here is a single shot from the demo. Save it as `shot.json`
at the repository root so the relative source path resolves.

```json
{
  "source": { "src": "skills/closeup/examples/demo-ui.html", "width": 1440, "height": 900 },
  "camera": { "preset": "macro", "target": "#seg", "fill": 0.72, "offset": [0, -0.04] },
  "focusIn": 0.8,
  "actions": [{ "t": 1.9, "click": "[data-tab=search]" }],
  "duration": 3.6
}
```

```sh
node skills/closeup/scripts/render.mjs shot.json --contact out/preview.png
node skills/closeup/scripts/render.mjs shot.json --video out/search.mp4
```

The [renderer](skills/closeup/scripts/render.mjs) loads the interface on a
[3D stage](skills/closeup/assets/stage.html) in headless Chrome. A virtual clock advances the
page's animations and timers one frame at a time. The checker flags framing and timing problems
and suggests fixes. Review the contact sheet to judge focus, legibility and the action itself.

Closeup uses the product's own controls and text. It leaves out drawn cursors, annotations,
device frames, title cards and sound.

## Before you film

- Use trusted pages and shot files. The renderer relaxes browser security to embed pages, and
  shot files can run JavaScript.
- Use demo data for interactions. Clicks and typing can change real data or trigger requests.
- The browser starts without your logins. Use a screenshot or recording for a private workspace.

## Further reading

- [Directing, framing and examples](skills/closeup/SKILL.md)
- [Camera presets and shot file options](skills/closeup/references/shot-reference.md)
- [Building live web sections](skills/closeup/references/web.md)
- [Study of camera movement and focus in launch videos](skills/closeup/references/look-study.md)

The documentation takes inspiration from [Emil Kowalski](https://github.com/emilkowalski/skills),
[Jakub Krehel](https://github.com/jakubkrehel/skills) and the [UI Skills collection](https://www.ui-skills.com/).

## License

[MIT](LICENSE) © Simon Tofteby
