---
name: closeup
description: Turn a real interface into a launch video, hero still or interactive website section. Use for cinematic UI close-ups, screen recordings framed in perspective, landing page fly-overs, floating layers, walls of screens or tilted UI beside website copy. Work from a URL, HTML prototype, screenshot or recording. Keep live sections sharp. Skip plain screenshots, device mockups and annotated walkthroughs.
---

# Closeup

Frame the product's own interface as a physical surface. Use the camera angle, lighting and
focus to draw attention to one detail.

## The one idea

**One thing is the subject. The frame is built around it, and everything else supports it or gets out of the way.**

Seven ways it fails:

- **Mockup.** The whole screen, centred, air on four sides. A template, not a shot. Crop until the UI runs off the frame.
- **Cut off.** A web page shown as a little sheet that ends where the first screen ends. A page is not a card: it continues past the frame and dissolves in blur.
- **Rotated screenshot.** Tilted but flat: no convergence, everything equally sharp, nothing moving. In film, blur and drift are what make it a camera.
- **Lost subject.** The sharp zone sits on empty paper, or the subject is 12 % of the frame, or its text is too foreshortened to read.
- **Busy.** A scroll, a click and typing in one shot. One thing happens.
- **Dressed up.** Outlines, label tags, callouts, drawn cursors, title cards, device frames, glows, gloss, invented UI. The skill shows the product's real interface in perspective and adds nothing to it.
- **Wrong purpose.** Focus blur on a live web page (reads as broken), or a crisp, static, fully visible screen in a video (reads as a slide).

## Setup

Resolve `<skill>` to the directory containing this file. Paths such as `examples/` and
`references/` are relative to that directory. Keep shot files and renders in the user's project.
Use Node.js 20+ and Google Chrome. If `playwright-core` is missing, run `npm ci` in
`<skill>/scripts`. For Chromium without Chrome, run `npx playwright-core install chromium` there.
Use FFmpeg for contact sheets, tiled stills and video, and `ffprobe` to verify the video.

## Film or interface

| | **Film** | **Interface** |
| --- | --- | --- |
| The user wants | A file: video, hero still, social post, case-study image | A section of a live website: tilted UI beside copy, a hero screen in the page |
| Viewer | Watches for seconds | Reads, hovers, resizes, returns |
| Blur | Yes. It directs the eye and is the heart of the look | No depth blur. Motion and fades direct the eye instead |
| Projection | True perspective | True perspective too (a real lens, kept sharp), or a flat 2D tilt when that suits the page better |
| Motion | Camera always drifting | Still; changes when the copy's state changes |
| You produce | A shot file, rendered by this skill's stage | HTML and CSS in their project |
| Read | The rest of this file | `references/web.md`, then copy `examples/web-section.html` |
| Verify with | `render.mjs --contact` | `check-web.mjs` |

If the deliverable is unclear, ask whether the user wants a rendered file or an interactive
element. A still next to live text is film without blur (`"dof": false`).

The rest of this file is the film path. For interface, go to `references/web.md` now.

## What this skill is not for

Say so and use something else when the request is really one of these: flat, framed screenshots
for docs or changelogs (no camera, no blur); a UI on a phone, tablet or laptop, as a device mockup
or in a photographed room; a music-driven brand film with title scenes, captions or voiceover;
annotated or labelled screenshots; an AI-generated design comp; an invented faux UI. This skill
films a UI that exists (or that you first build as HTML) as a sheet in space, with a camera, and
builds the tilted blur-free illustration for live pages. It adds no sound.

## What is fixed and what you write

- `assets/stage.html` – the 3D stage: plane, camera, lens blur, room, timeline. **Fixed.**
- `scripts/render.mjs` – films the stage frame by frame in headless Chrome and runs the check. **Fixed.**
- **A shot file** (JSON) – what goes on the plane and what the camera does. This is the one thing
  you write. If a result is wrong, the shot file is wrong; do not edit the stage or the renderer to
  make a shot work.

## Workflow

Most of the quality is decided before any JSON: which element is the subject, what happens to it,
and from where it is seen.

1. **Brief and story.** Still or video; where it will be shown (16:9 default, 1:1 or 4:5 social,
   9:16 story); length. Then, before any camera: **the flow** (the 3–6 things that happen on screen,
   in order), **the payoff** (the one moment where the product visibly does something; the piece
   exists to reach it), **the content** (believable data in the UI: real-looking names, rows and
   numbers make a close-up beautiful, three grey placeholders make it a mockup), and where the
   piece **ends** (normally on the payoff or the widest shot; see "Ending" under Directing). If the
   user named no subject, take the most distinctive element (the headline, the primary action, the
   feature the product is about), never "the whole screen".
2. **Treatment.** Unless the user already described the shot, offer two or three treatments that
   differ in kind, one line each, and let them pick:
   > **Name.** Subject. What happens. Family and feel.
   >
   > **Close and quiet.** The Start trial button. It presses and the page responds. Macro, radial blur, pulls into focus.
   > **Launch cut.** Headline → tab switch → answer streaming → whole screen. Four studio shots, 14 s.
   > **Taken apart.** The summary card and tab bar lift off the page. Floating layers, no blur.

   With nobody to ask, take the one whose subject is clearest and say which you took. For a single
   important still, frame it two or three different ways as separate shots in one file and choose
   from the contact sheet: the first framing is rarely the best.
3. **Source.** Get the UI onto the plane ([Sources](#sources)).
4. **Start from the closest example** ([Examples](#examples)). Copy its shot file next to the UI and
   change the source, targets and timing. Keep its numbers until the sheet tells you otherwise.
5. **Check, then look.**
   ```bash
   node <skill>/scripts/render.mjs shot.json --contact check.png
   ```
   This writes a sheet (one row per shot, time left to right) and prints `Check: passed` or a list
   of faults with their fixes. Fix every line. Then open the sheet and judge what a script cannot
   ([What to look for](#what-to-look-for)). Repeat until both pass. `--per N` sets the frames per
   shot (`--per 2` gives larger cells; one long take wraps into rows of four, so `--per 12` suits a
   fly-over), `--shot 1` one row. Do not say you looked if you did not open the image.
6. **Render.**
   ```bash
   node <skill>/scripts/render.mjs shot.json --still out.png --shot 0 --at 1.5
   node <skill>/scripts/render.mjs shot.json --video out.mp4
   ```
   About a quarter of a second per frame at 1080p60, about half a second for walls and very long
   pages (a 15 s clip: 4–8 min; run it in the background). `--draft` for motion tests. Stills are
   saved at 2× (a 1920 × 1080 shot gives a 3840 × 2160 PNG). Also `.webm` and `.mov` (ProRes).
   `--serve` gives a live preview URL.
7. **Verify the delivered file.** Open the still at full size. For a video the renderer probes the
   finished file and writes `<name>.frames.jpg` (the middle of every shot, and four moments of a
   long one, taken from the file itself): open it and confirm it shows what the sheet promised. A
   passing check is not a look.
8. **Hand over.** Say where the files are, and in one line each: the subject and what happens;
   the treatment; anything you could not verify. Keep files local unless the user asks to share.
9. **Adjust.** For changes, edit the shot file only, then run the check again. The fifth version is
   held to the same bar as the first.

## Sources

| the user has | source | notes |
| --- | --- | --- |
| A URL, dev server or local `.html` | `{ "src": "…", "width": 1440, "height": 900 }` | Best: live on the plane, sharp at any zoom, and can be clicked, typed into and scrolled during the shot. `width`/`height` are the UI's own viewport. Add `"fullPage": true` whenever the foot of that viewport could be in frame, so the page continues below it. `"dark": true` asks the page for its dark colour scheme (pages are filmed in light mode otherwise). |
| A screenshot or design export | `{ "src": "shot.png", "scale": 2 }` | `scale` is its pixel ratio. A tight crop needs pixels: the subject should be at least as wide in the image as in the frame. |
| A screen recording | `{ "src": "rec.mp4" }` | Plays on the plane while the camera moves. |
| A page whose parts should float | `capture-layers.mjs` or `"type": "html"` | See [Floating layers](#floating-layers). |
| Several screens at once | `{ "type": "wall", "items": [ … ], "columns": 4 }` | A wall: every item becomes a tile on one sheet, in staggered columns. Items are images, URLs or local pages (photographed once; `scrollY`, `eval`, `dark` per item). Aim at `#tile-3`; the tiles are numbered in the order given. |
| Only a description | Ask for the interface or a link. If the user wants a prototype, build it as one self-contained HTML file and film it as a URL source. | |

A target can be a selector, a point, or the words themselves: `{ "text": "components" }` finds
that text anywhere on the page, which is the easy way to aim at a word in a headline.

**Film a safe instance.** `click`, `type` and `eval` really operate the page. Never point them at a
production app or a workspace someone is using, where they would create or change real data: use a
local or demo instance with made-up content, and no real people's names, photos or emails.

Use only trusted pages and shot files. The renderer relaxes browser security to frame live
pages and can execute JavaScript from shot files. For pages behind a login, use a screenshot
or recording supplied by the user. Each shot loads the UI fresh. Start a shot in a later
state with `source.eval` (`"eval": "selectTab('ask')"`) or `scrollY`, and hide banners, dev
overlays or (for an unreleased page) the navigation and title with `source.css`.

Look at the page flat first (a plain screenshot, or `capture-layers.mjs page --out x --full` for
the whole page): anything truncated, empty or duplicated looks worse at an angle. If the product itself clips or breaks
something, fix it for the shot with `source.css` **and tell the user**: it is a product bug they
will want to know about, not something to hide quietly.

## Examples

Copy the closest one. They are the bar: if yours is emptier or flatter beside it, fix that first.

| need | example | what to learn from it |
| --- | --- | --- |
| A whole landing page in one take | `fly-over.json` | `"move": "flyover"`: one camera glides down the page, rises to show it whole, dives back to the hero. Nothing else is set; the move brings its own camera, full page and sheet |
| A wall of screens | `wall.json` | `"type": "wall"`: twenty screens as tiles in four columns, a pan along a middle row in each direction; the wall runs off every edge into blur |
| A soft reel of components | `soft-reel.json` | Square, `clean` white, one camera for every shot; each shot is one product component (a card) lifted off a dense board of the rest of the product, playing its own animation; shots meet in focus transitions (`focusIn` / `focusOut`), not cuts. Films `demo-components.html` |
| One-camera reel | `pan-reel.json` | `defaults` shared by every shot; three pans at one angle and one speed, same direction; a click during a pan |
| Multi-shot launch video | `launch-video.json` | Short and long shots alternating, two things change at every cut; a click; typing with a streamed answer; a wide `desk` shot of the whole page with `fullPage` and `extend` to end on |
| One control, very close | `macro.json` | `macro` preset, radial blur, `fill` sizing, `focusIn` pull, a tab switching on its own |
| Screen recording feel with presence | `push-in.json` | Camera keyframes: flat → swing in while something happens → flat; room colour matched to the UI so only the tilt says "3D" |
| Layers lifting off a page | `layers.json` | Inline HTML with `lift`, `explode` keyframed 0 → 1 with a spring; the hero sharp, the rest of the page running off the frame into blur (`fullPage`, `extend`) |
| Hero stills, a matching set | `stills.json` | `still` / `still-right`, a text target, focus fitted to the subject, the page continuing behind |
| Live website section | `web-section.html` | The interface purpose: a real-perspective frame kept sharp (or flat with `data-projection="flat"`), layers at real heights, mask fade, steps driving state, phone layout. Not rendered |

The examples film three made-up demo UIs for a call-notes app called Tally: `demo-ui.html` (one
screen), `demo-page.html` (a long landing page) and `demo-components.html` (a board of components).

## Directing

- **Size the subject with `fill`.** `"target": "#cta", "fill": 0.5` makes that element half the frame
  wide at any output size. Close-ups: 0.4–0.7. (With `zoom` instead, an element appears at roughly
  its width ÷ UI width × zoom of the frame.) Only `desk` shows the whole screen.
- **The target is where focus is.** The sharp zone is centred on `target`; `offset` (a fraction of
  the frame) moves subject and focus together. Never leave the subject outside it.
- **Tilt and spin together.** `pitch` alone is a film crawl, `yaw` alone a rotated screenshot.
  Text baselines should sit 12–22° off horizontal.
- **Readable beats dramatic.** If the subject's text cannot be read at a glance, lower `pitch`
  towards 50 or raise `fill`. Blurred surroundings are the point; a blurred subject is a bug.
- **A page never ends in frame.** A web page is a surface that continues, not a card. In any shot
  wide enough to see the foot of the first screen, set `"fullPage": true` on the source so the real
  page carries on below, and let it run off the bottom of the frame into blur. Add
  `"plane": { "extend": true }` to continue the page's paper past its sides and top as well, so no
  edge of a sheet shows at all. Show a complete, bounded shape only when the UI *is* one (a card, an
  app window, a phone screen): then say so with `"plane": { "object": true }`, or give it a `thickness`.
- **Fill the frame with UI.** Frame for the state the shot ends in (a click may leave an emptier
  view). If half the frame is empty paper, move the target onto content or come closer. In the
  `clean` and `void` rooms the sheet is the colour of the room, so empty sheet is empty frame:
  there the check measures how much of the frame is actual UI and asks for at least 45%.
- **One move per shot, at constant speed.** Presets carry a small drift, which suits most shots.
  For a deliberate move, name it with `"move"` on the camera, and never combine two (a pan that
  also pushes in reads as indecision):

  | `move` | what the camera does | use it for |
  | --- | --- | --- |
  | *(none)* | the preset's slight drift | the default; close-ups |
  | `"pan"` | slides along the UI at `speed` (0.06 = 6 % of the frame width per second), `direction` right/left/down/up | live surfaces: lists, tables, a row of cards. 5–8 % is calm; above 10 % reads as a whip |
  | `"hold"` | locked off | an interaction: the UI is the motion |
  | `"push"` | moves in by `amount` (1.05) | settling on one thing |
  | `"arc"` | orbits `degrees` (22) around the target, which stays put and sharp | one showcase moment per piece; never more than ~40° in 5 s |
  | `"flyover"` | one take over a whole page: glides down it at one steady speed, rises straight overhead until the page is one strip, dives back to where it began | showing a landing page from top to foot. Its own shot, 10–16 s, nothing else in it |

  No ease-in or ease-out inside a shot: shots are cut into while moving and cut out of while moving.
- **A fly-over is the one shot that shows the whole page.** It is the exception to "a page never
  ends in frame": the page becomes a sheet with a shadow, and seeing all of it is the point. Give
  it a page of three screens or more and a length that keeps the glide near 0.4–0.5 frame widths
  per second; outside about 0.2–0.6 the check says how long the shot should be. It needs no
  target, no actions and no lifted layers: the page stays whole and flat, and the camera is the
  only thing that moves. It ends where it began, so it loops, and it can stand alone or open a
  piece.
- **A wall is many screens, so make it many.** About twenty items in four columns (five rows fill
  a 16:9 frame), different from each other. Items are dealt row by row: item 1 to column 1, item 2
  to column 2, and so on. Aim at a tile in a middle row and column (`#tile-10` of twenty) at
  `fill` 0.35–0.45 and pan along the row, so tiles run off every edge; the check flags a wall that
  ends inside the frame. For a still, use `still` on a middle tile. A wall shows breadth: usually a
  shot between close-ups, and on its own a still or one short take.
- **One thing happens**, and it ends at least 0.8 s before the cut: a line types, a tab's pill
  slides over, a row opens. The UI acts on its own: `click`, `type`, `scroll` and `eval` operate
  the page directly, and no pointer is drawn. The control's own pressed or selected state is what
  shows that something was clicked.
- **Shot length follows the action.** Punctuation shots (a tab, a button) run 2–3.5 s;
  process shots (typing, an answer streaming, a list filling) run 5–9 s. Alternate them. The action
  starts 0.3–0.8 s after the cut and its result holds 0.5–1 s before the next.
- **Drift towards what happens next.** Point the drift (`pan`, or a second `target`) at where the
  next thing will appear, so the camera seems to know. Hold the widest shot back for the payoff.
- **Cut, don't cross-fade, and pick one editing style for the whole piece:**
  - *Varied* (default): two things change at every cut, subject and angle or subject and scale.
    Alternate `oblique` / `oblique-right`, tight / wide. Energetic; suits 4–6 short shots.
  - *One camera*: one angle, one distance, every shot a `pan` in the same direction or a `hold`;
    only the target changes. Calmer and more "filmed"; suits 3–4 longer shots. Put the shared
    camera in `"defaults"` so it cannot drift apart (`examples/pan-reel.json`).
  - *Soft*: one camera for every shot, and each shot opens out of focus and leaves into it
    (`"focusIn": 0.5, "focusOut": 0.5` in `"defaults"`), so the shots meet in an almost empty,
    blurred frame instead of a cut. Each shot is one component (a card, a panel, a prompt box)
    doing its one thing: steps arriving, a number counting up, a question being typed. White room
    (`clean`), strong lens blur (`dof.strength` 1.2–1.3), cards lifted off a white sheet. Suits
    3–5 shots of 3.5–4 s, often square (`examples/soft-reel.json`).
    The component is never alone on the sheet. Film it where it lives, among the rest of the
    product: the cards beside it, the lines that join them, the panel under it, the list above.
    Out of focus they fill the frame and make it a slice of a real product; without them the
    white room turns half the frame into nothing. Leave a little more room above the subject
    than around it, so the nearest neighbour above is soft, not competing with its title.

  Do not mix them: a pan cut against a push, or a new angle on every cut of a slow reel, reads as
  a slideshow.
- **Ending.** A video ends on its last UI shot: the payoff or the wide shot, cut hard or with
  `"focusOut": 0.6`. The skill adds no title cards, logos, captions or calls to action; those are
  editing, not perspective, and belong to whoever cuts the final piece.
- **Add nothing to the UI.** No outlines, label tags, callouts, arrows, drawn cursors, device
  frames, glows or gloss, and never an invented control or caption. Everything in frame is the
  product's own interface; the skill's contribution is the lens, the focus, the light and the
  motion.
- **Match the room to the UI.** Light UI → `studio-light`; dark → `studio-dark` or `void`; a
  white page or a soft reel → `clean`.

A sequence that works for 12–20 s from one screen: tight `oblique` on the headline (3 s)
→ `oblique-right` or `macro` on a control being used (3.5 s) → medium `oblique` on the result
arriving (4–5 s) → wide `desk` (3 s) → optional `slab` or `float` beauty shot.

### Stills are photographs, not film frames

A frame grabbed from a moving shot looks like a camera passing by: the subject is half out of
frame and the sharp band cuts across it, because in motion the drift would have resolved both.
A still has to work alone, so it gets its own camera and composition:

- **Use `still` / `still-right`.** A long lens, the UI level on its plane and the whole camera rolled
  8°. The sharp band then runs *along* the lines of text, so a whole word, headline or card is sharp
  at once. (The film presets spin the UI on the plane; the band crosses the text and half the
  subject melts.)
- **One whole subject, entirely sharp, entirely inside the frame.** These presets fit the focus to
  the target (`"band": "fit"`); in-focus text must not touch a frame edge. Blurred text may run off.
- **On a third, with calm space beside it.** The presets place the subject off-centre. The far side
  of the frame is haze or continuing page; nothing sharp or half-legible competes at the edges.
- **Freeze a moment, not a resting state.** Use `--at` to stop where the product is visibly doing
  something deliberate: a caret mid-line, the last line of an answer still arriving, a pill just
  landed. Not mid-fade, which reads as a glitch.
- **Actions still run.** A still's shot can type, click or open something; give it a `duration`
  long enough for that and pick the instant with `--at`. Elements that only exist after an action
  cannot be camera targets (targets resolve when the shot starts): open them with `source.eval`.
- **Bracket.** Put three or four framings of the same still in one shot file (different `fill`,
  `offset`, `still` vs `still-right`), look at the sheet, keep one.
- **A set** of stills shares one look and alternates scale and direction, with at most one wide frame.

### Blur

Blur is what turns a transform into footage: it tells the eye where to look and hides the rest.
Choose it on purpose (details in `references/shot-reference.md`, "dof and focus pulls"):

| tool | use it when |
| --- | --- |
| `"dof": { "shape": "tilt" }` (default) | The UI is laid back: sharp band through the subject, soft near and far |
| `"dof": { "shape": "radial" }` | Macro or near-frontal close-ups: sharp centre, soft towards every edge |
| `"dof": { "shape": "both" }` | Stills and device/slab shots that should feel most like a lens |
| `"focusIn": 0.8` on the shot | A clip that loops or is embedded with its own poster: opens defocused, finds its subject. On every shot (with `focusOut`) it makes a soft reel. Not on the first frame of a social post, which becomes the thumbnail |
| camera `blur` keyframes | A focus pull mid-shot, resolving on a result |
| `"dof": false` | Clean isometric illustrations of a bounded object, and stills that will sit beside text on a page |

### Square and vertical frames

Presets are tuned for 16:9. In 1:1, 4:5 and 9:16 a 16:9 framing leaves bare floor above and below:
use `fill` 0.55–0.75; lower `pitch` to 48–54 so the UI covers more height; raise `dof.band` to ~0.18;
prefer compact or stacked subjects, or raise `yaw` to ±28–32 so a wide one runs along the diagonal;
nudge the subject above centre with `offset`.

## Floating layers

- **Any page** – cut elements out as transparent images:
  ```bash
  node <skill>/scripts/capture-layers.mjs page.html --out cap --lift ".card:60" --lift ".toolbar:100"
  ```
  writes `cap/base.png`, a `layer-N.png` per element and a ready `cap/shot.json`. The number is the
  height above the plane in UI px.
- **Markup you control** – `"source": { "type": "html", … }` with
  `"lift": [ { "selector": ".card", "z": 60 } ]` or `data-z="60"`. Elements stay live.

Keyframe the camera's `explode` 0 → 1 to animate the separation. What makes it work: heights of
30–100 px; two to four lifted things; a long lens (`fov` 8–14); shadows as the depth cue (white on
white needs `"shadow": 0.35`–`0.45`); `yaw` within ±25. A lifted element also slides up-screen by
about its height × tan(pitch), so leave room above it.

Lifting parts of a **web page**: the page still must not end in frame. Use `fullPage` and
`plane.extend`, frame so the lifted group is the sharp subject, and keep the `float` preset's blur
so the rest of the page falls away (this is what `layers.json` does). Lifting parts of a **card or
window**: show the whole object (`"object": true`, zoom ~0.6) and blur is optional.

## What to look for

The check measures framing and timing. The sheet is for what it cannot measure:

- Is the subject the sharpest thing in frame, and can its text be read without effort?
- Does the eye land on the subject first, or on something louder beside it?
- Does the action visibly happen, and does the frame still look full after it?
- Do neighbouring rows look different enough to justify a cut?
- Floating shots: is every lifted layer separated by its shadow, with nothing sliding over a neighbour?
- Stills at full size: are text edges crisp? A soft image or video source has too few pixels for
  that crop; recapture larger or zoom out.

## If you catch yourself

| doing this | do this instead |
| --- | --- |
| showing the whole screen "so nothing is lost" | pick the subject and set `fill`; the rest runs off the frame |
| guessing `zoom` values until it looks right | `fill` on a selector target |
| turning blur off because something important was soft | move `target` onto it; the blur was right, the aim was wrong |
| adding blur to a web section to make it "cinematic" | that is the interface purpose: real perspective and a mask fade (`references/web.md`) |
| easing the camera in and out inside each shot | linear drift; ease only flat ↔ tilted transitions |
| adding a scroll on top of a click, or a second interaction | cut it, or give it its own shot |
| wanting to outline, label or point at something so it gets noticed | aim the camera and the focus at it instead; that is what they are for |
| cross-fading between shots | hard cut and change angle or scale, or make it a soft reel, where shots meet in focus |
| stretching a 1× screenshot across a close-up | use the live URL, or recapture at 2–3× |
| editing `stage.html` or `render.mjs` to fix a shot | the shot file is wrong; change the shot file |
| declaring it done from the JSON | run the check and open the sheet |
| trimming a page to its first screen so the shot looks "tidy" | `fullPage` + `extend`; let it run off the frame and blur |
| lifting six elements because lifting is available | two to four; one base, one hero layer, one accent |
| leaving a selector that "probably matches" | the check prints `target not found`; fix it |

## Troubleshooting

| symptom | cause and fix |
| --- | --- |
| `target not found` | The selector matches nothing at that moment (elements created by an action exist only after it). Image/video sources need `[x, y]` coordinates in UI px. |
| Whole frame blurry | Target is on empty space, or blur is too strong: aim at the subject; try `"dof": { "strength": 0.7, "band": 0.18 }`. |
| UI animations missing, or the shot starts mid-animation | UI time is simulated. `source.settle` (default 1 s) runs the UI before the shot; set 0 to film entrance animations. |
| `:hover` styles missing | CSS hover cannot be forced. Style `[data-pv-hover]` alongside `:hover`, or inject it with `source.css`. |
| Click does nothing | The app listens for something else. Call it directly: `{ "t": 1.2, "eval": "openMenu()" }`. |
| A focus ring appears around a clicked control | The app moved focus itself, and without a real pointer the browser shows the keyboard ring. Hide it for the film: `"css": ":focus-visible{outline:none!important}"` in `source`. |
| The subject is a very wide element (a search field, a table row) and everything looks tiny | `fill` sized the whole element. Aim at the part that matters with an anchor, `{ "selector": "input", "anchor": [0.15, 0.5] }`, and size with `zoom` (2–2.5). |
| A lifted element stays flat | An ancestor has `overflow`/`filter`/`opacity`; the check names it. Remove that, or use `capture-layers.mjs`. |
| Fonts differ from the real site | The page renders in headless Chrome here: web fonts load, system fonts must be installed. |

## Reference files

- `references/shot-reference.md` – every key of the shot file: sources, camera and presets with
  their numbers, keyframes and easing, looks, blur, plane, lifts, actions, the check.
  Read before using anything not shown in an example.
- `references/look-study.md` – the look measured from reference videos: the two purposes, the four
  families, the kinds of blur, motion and editing conventions, tells of a weak imitation. Read when
  a result feels off or the user asks for a variation.
- `references/web.md` – the interface purpose: workflow, the two projections (real perspective
  and flat), structure, layers, fades, step-driven state, where to clip, phones, rules and
  checklist. Its check is `scripts/check-web.mjs`.
