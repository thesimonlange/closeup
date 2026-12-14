# Shot file reference

A shot file is JSON. It describes one or more **shots**; each shot is one camera take of one UI.
`render.mjs` plays the shots in order and cuts between them.

```json
{
  "output": { "width": 1920, "height": 1080, "fps": 60, "dpr": 2 },
  "shots": [ { "duration": 4, "source": { ... }, "look": "studio-light", "camera": { ... } } ]
}
```

A file with a single shot may skip `shots` and put the shot's keys at the top level.

`"defaults": { … }` at the top level holds keys shared by every shot (typically `source`, `look`, `plane` and a `camera`); each shot's own keys are merged over it, object by object. Use it for a one-camera reel, where every shot must have the same angle and distance.
File paths are relative to the shot file; absolute paths work too. A local page may carry a `?query` or `#hash` (`"src": "app.html#orders"`).

## Contents

- [output](#output)
- [source](#source) – what goes on the plane
- [camera](#camera) – presets, parameters, keyframes
- [look](#look) – the room
- [dof and focus pulls](#dof-and-focus-pulls) – the blur
- [plane](#plane) – sheet, thickness, shadow
- [lift and layers](#lift-and-layers) – exploded views
- [actions](#actions) – things happening in the UI
- [Coordinates and targets](#coordinates-and-targets)

## output

| key | default | notes |
| --- | --- | --- |
| `width`, `height` | 1920 × 1080 | Frame size in px. Square (1080 × 1080) and vertical (1080 × 1920) work; re-check composition. |
| `fps` | 60 | The look depends on smooth slow motion; keep 60 unless the destination needs 30. |
| `dpr` | 2 | Stills are saved at `dpr`× size (1920 × 1080 at dpr 2 → 3840 × 2160 PNG). Large stills are photographed in tiles and stitched (needs ffmpeg), because blur layers stop working in Chrome above roughly 3000 device px. |
| `videoDpr` | 1 | Supersampling for video. 1 is already sharp, because text is painted at close-up resolution. Values above 1 are only honoured while the frame stays under ~2200 device px on its long side (e.g. 1080 × 1080 at 2); larger frames fall back to 1 with a note. |

Command-line flags `--width --height --fps --dpr` override these; `--draft` forces dpr 1, ≤ 30 fps and fast encoding.

## source

| type | keys | use for |
| --- | --- | --- |
| `url` | `src` (http(s) URL or local `.html`), `width`, `height` (the UI's viewport, default 1440 × 900), `scrollY`, `css` (extra CSS injected), `eval` (JS run once after load), `settle` (seconds of UI time before the shot starts, default 1) | Live pages, prototypes, dev servers. Text is re-painted at the resolution the close-up needs (up to 4× the UI's own pixels), interactions and animations run for real. |
| `image` | `src`, `scale` (pixel ratio of the screenshot, e.g. 2 for Retina; sets UI width = pixels / scale), or `width` in UI px, `height` (viewport height if the image is taller and should scroll) | Screenshots, Figma/Sketch exports. |
| `video` | `src`, `scale` or `width`, `start` (s), `rate` (playback speed), `loop` | Screen recordings. Frames are extracted with ffmpeg, so timing is exact. |
| `html` | `src` (local `.html`) or `html` (string), `width`, `height`, `css`, `eval` | Markup you control, loaded **inline** so single elements can be lifted off the plane (`lift`, `data-z`). `body { … }` rules are re-pointed at the plane; `vh`/`vw` refer to the output frame, so give the layout explicit sizes. |

Useful viewports: desktop 1440 × 900; laptop 1512 × 982; tablet 1024 × 1366; phone 402 × 874 (with `plane.radius` ~48 and `"object": true`).

`type` is guessed from the extension when omitted (`.png/.jpg/.webp` → image, `.mp4/.mov/.webm` → video, everything else → url).

**`dark`** (`url` sources): `"dark": true` asks the page for its dark colour scheme, as a visitor's dark-mode browser would. Pages are filmed in light mode unless you set it; match the `look` to what the page then shows.

**`fullPage`** (`url` and `html` sources): `"fullPage": true` shows the page beyond the first viewport, up to `maxHeight` (default three viewports), so a wide shot never shows where a screenshot would have ended. Layout still happens at `width` × `height`: elements sized in `vh` keep the height they had at that viewport. Use it for every shot in which the foot of the first screen could be visible. For a screenshot source, capture the full page instead (`capture-layers.mjs --full`). Elements sized by the window's height (a `100vh` hero, a tall scroll section) keep the height they have at the page's own viewport, so the page comes out at the length a visitor scrolls, not stretched.

Choosing: prefer `url` for anything that exists as HTML. Use `html` only when you need real 3D lifts on live elements. Use `image`/`video` for everything that is not HTML.

## camera

Either an object (one framing plus a slow drift) or an array of keyframes.

### Parameters

| key | meaning | typical |
| --- | --- | --- |
| `target` | The UI point the camera looks at; it lands at the frame centre (plus `offset`) and is the centre of focus. See [targets](#coordinates-and-targets). | a selector |
| `zoom` | 1 = the UI's full width fills the frame width. On screen, an element appears at about (its width ÷ UI width) × zoom of the frame width. | 0.6 (whole screen with air) … 4 (one small control) |
| `fill` | Instead of `zoom`: the fraction of the frame width the **target element** should span. `"target": "#cta", "fill": 0.5` makes the button half the frame wide whatever its size or the output's aspect ratio. Needs a selector or `[x, y, w, h]` target. | 0.4–0.7 |
| `pitch` | Lay the UI back, top edge away. 0 = facing the camera. | 50–62 for the floor look, 15–30 for a hero tilt |
| `yaw` | Spin the UI on the floor. Negative = text baselines climb to the right; positive = they fall to the right. | ±15–25 |
| `turn` | Swing like a door. Negative = right edge away. | ±10–18 with low pitch |
| `roll` | Rotate the camera itself. | 0–5 |
| `fov` | Lens angle in degrees. Low = flat, calm, isometric; high = dramatic convergence. | 28–34 floor look, 8–14 isometric |
| `offset` | `[x, y]` shift of the target on screen as a fraction of the frame (−0.5…0.5). `[0, -0.1]` puts the target 10 % of the frame height above centre. The sharp band moves with it. | |
| `dof` | Multiplier on the shot's blur strength (keyframe it to fade focus blur in and out). | 0–1.5 |
| `blur` | Whole-frame defocus, 0–1 (1 = unreadable). Keyframe it for a focus pull mid-shot; for the usual pull-in at the start use the shot's `focusIn`. | 0 |
| `explode` | 0–1 multiplier on every lift's height (keyframe it for the "layers separate" reveal). | |

### Presets

Start from a preset and override what you need: `{ "preset": "oblique", "target": "#cta", "zoom": 2.4 }`.

| preset | what it is | pitch / yaw / turn / roll / fov / zoom | built-in drift |
| --- | --- | --- | --- |
| `oblique` | The signature shot. UI on a studio floor, close, baselines climbing right, shallow focus. | 58 / −24 / 0 / 0 / 32 / 2.0 | yaw +2.5, zoom ×1.03, pan 1.2 % |
| `oblique-right` | Mirror of it; baselines fall to the right, near edge at the right. Alternate with `oblique` between shots. | 58 / 22 / 0 / 0 / 32 / 2.0 | yaw −2.5, zoom ×1.03, pan −1.2 % |
| `desk` | Wide establishing shot: the page stretching away from the camera and running off the near edge of the frame. Use with `fullPage` (and `extend`). | 60 / 18 / 0 / 0 / 28 / 1.35 | yaw −2, zoom ×1.03 |
| `slab` | Straight-on slab receding from the viewer. Good with `thickness` and dark rooms. | 54 / 0 / 0 / 0 / 30 / 0.7 | pitch −3, zoom ×1.05 |
| `hero-tilt` | Classic landing-page hero: mostly facing the viewer, leaning gently. | 30 / 0 / −12 / 5 / 26 / 0.8 | turn +2, zoom ×1.02 |
| `float` | Near-isometric and calm, for exploded layers: lifted parts sharp, the rest of the page falling off into a light lens blur. For a bounded object seen whole, lower `zoom` to ~0.6 and set `"object": true`. | 52 / 12 / 0 / 0 / 14 / 1.15 | yaw +2 |
| `isometric` | True isometric feel, no blur. For bounded objects (`"object": true`). | 55 / −38 / 0 / 0 / 8 / 0.55 | yaw +3 |
| `macro` | Extreme close-up of one control: swung like a door, sharp in the middle, soft towards every edge (radial blur). Pair with `fill` 0.6–0.8. | 14 / 0 / −26 / −3 / 34 / 3.0 | turn +3, zoom ×1.03 |
| `still`, `still-right` | Photographer's camera for single images: long lens, UI level on the plane, the whole camera rolled 8° (right variant mirrored), focus fitted to the subject, subject on a third. No drift. | 46 / 0 / 0 / ∓8 / 15 / 1.7 | none |
| `flat` | Facing the camera, no tilt. Start/end point for push-ins. | 0 / 0 / 0 / 0 / 30 / 0.9 | none |
| `flyover` | Low and straight on, the page's full width in frame. The camera `"move": "flyover"` starts and lands on. | 56 / 0 / 0 / 0 / 30 / 0.96 | none |

### Drift (object form)

Every preset carries a slow constant-speed drift over the shot's duration. Override or disable it:

```json
"camera": { "preset": "oblique", "target": "h1", "zoom": 1.9,
            "drift": { "yaw": 3, "zoom": 1.06, "pan": [0.03, 0], "pitch": -2 } }
```

- `yaw`, `pitch`, `turn`, `roll`, `fov`, `dof`, `explode`: added by the end of the shot.
- `zoom`: multiplied (1.06 = 6 % push-in).
- `pan`: `[x, y]` the target slides by this fraction of the UI width.
- `target`: drift to a different target instead.
- `"drift": false` holds the camera still (use for stills only; a frozen camera reads as a screenshot).

Keep drift small: 2–4° and 3–6 % zoom over 3–4 s. Drift is the total over the shot, so the same numbers move twice as fast in a 2 s shot; in close-ups (zoom > 3) halve them, because everything is magnified.

### Wall sources

```json
"source": { "type": "wall", "columns": 4, "items": [ "home.png", { "src": "https://example.com/pricing", "scrollY": 400 }, { "src": "app.html", "eval": "openMenu()" } ] }
```

| key | default | |
| --- | --- | --- |
| `items` | – | Images, URLs or local pages; a string or `{ src, scrollY, eval, css, dark, width, height, wait }`. Pages are opened and photographed once, in this order: `css` is added, `eval` runs, the page scrolls to `scrollY`, then `wait` milliseconds pass (600). At least two; about twenty fill a 16:9 frame. |
| `css`, `dark` | – | Applied to every page item (hide a cookie banner or a prototype's own controls once, not per item). |
| `columns` | from the count | Items are dealt row by row: item 1 to column 1, item 2 to column 2, … Every other column is stepped down. |
| `tile` | 560 | Tile width in px on the sheet. |
| `ratio` | 0.625 | Tile height ÷ width. Pictures are cropped to fill, top kept. |
| `gap`, `radius` | 28, 16 | Space between tiles and their corner radius. |
| `stagger` | 0.42 | How far every other column is stepped down, in tile heights. |
| `viewport` | `[1440, 900]` | Size at which page items are opened (height follows `ratio` unless the item sets one). |
| `background` | `#ecece9` | The sheet's colour. |

Tiles are `#tile-1`, `#tile-2`, … in the order of `items`, and can be camera targets. The sheet
continues past the tiles (`plane.extend` is on), so no edge shows. Walls render through
`--contact`, `--still` and `--video`; `--serve` does not build them.

### Named moves (object form)

`"move"` replaces the preset's drift with one deliberate move:

```json
"camera": { "preset": "oblique", "target": "#rows", "zoom": 2.2, "move": "pan", "speed": 0.06, "direction": "right" }
```

| move | keys | notes |
| --- | --- | --- |
| `pan` | `speed` (frame widths per second, default 0.06), `direction` (`right`, `left`, `down`, `up`) | The target passes through the centre halfway; zoom and angle do not change. The distance travelled in UI px follows from the zoom, so the on-screen speed is what you asked for. |
| `hold` | – | No camera motion at all. |
| `push` | `amount` (zoom multiplier, default 1.05) | Zoom only. |
| `arc` | `degrees` (default 22), `axis` (`yaw` default, `pitch` for a crane, `turn`) | Swings from −half to +half around the preset's angle, with soft ramps over the first and last quarter (`cruise`). The target stays centred and in focus. |
| `flyover` | `phases` (shares of the shot: `{ "glide": 0.6, "rise": 0.15, "overhead": 0.07 }`, the dive takes the rest), `fit` (0.88: how much of the frame the whole page fills from overhead) | One take over a whole page. The camera starts low over the top of the page, glides down its middle at one steady speed to the foot, rises straight overhead until the whole page is a strip, holds, and dives back to where it began. Uses the `flyover` preset (pitch 56, no yaw, zoom 0.96) unless you override `pitch`, `zoom`, `fov` or `yaw`. Sets `fullPage` (up to 16000 px of page; trim it with `source.maxHeight`, in page px) and shows the page as a sheet (`plane.object`, radius 22) by itself. A `target` moves where it starts and lands. |

```json
{ "duration": 14, "source": { "src": "https://example.com", "width": 1440, "height": 900 }, "camera": { "move": "flyover" } }
```

### Keyframes (array form)

```json
"camera": [
  { "t": 0,   "preset": "flat", "zoom": 1, "target": [720, 450] },
  { "t": 0.8 },
  { "t": 2.2, "target": "#tabs", "zoom": 2.2, "pitch": 16, "turn": -18, "roll": 3, "ease": "inOut" },
  { "t": 4.2, "zoom": 2.3, "ease": "linear" },
  { "t": 5.6, "preset": "flat", "zoom": 1, "target": [720, 450], "ease": "inOut" }
]
```

- `t` is seconds from the start of the shot. Unspecified values carry over from the previous keyframe.
- `ease` describes the move **into** that keyframe: `linear`, `inOut` (default), `in`, `out`, `soft`, `expoOut`, `spring`, `cruise` (constant speed with soft ends), or a cubic-bezier array `[x1, y1, x2, y2]`.
- A keyframe that only has `t` is a hold.
- Use `linear` between two keyframes that are both "drifting" so the camera never visibly stops.

## look

A name, or an object that overrides a base: `"look": { "base": "studio-dark", "bg": "#0b1020", "glow": "#1b2a55" }`.

| look | room |
| --- | --- |
| `studio-light` | Near-white floor, soft bright centre, grey corners. The default and the look of most references. |
| `studio-warm` | Same with a warm paper tint. |
| `studio-dark` | Near-black floor with a faint pool of light. For dark UIs and "cinematic" shots. |
| `void` | Pure black, nothing else. For dark UIs that should float with no room at all. |
| `clean` | Pure white, no vignette, no grain. For transparent-feeling stills and for embedding on white pages. |

Object keys: `nearShade` (0–0.5, darkens the near side, default 0.3 in `studio-dark`), `bg` (corner colour, hex), `glow` (centre colour), `glowAt` (`[x%, y%]`), `vignette` (0–1), `vignetteColor` (`"r,g,b"`), `haze` (0–1: how much the far distance washes into `hazeColor`), `hazeColor`, `grain` (0–0.08), `shadowColor` (`"r,g,b"`).

To make the UI's own background continue as the floor (no visible sheet), set `bg` and `glow` to the UI's background colour and `plane.shadow` to 0.

## dof and focus pulls

Blur is what makes a rendered shot read as filmed. Three independent tools:

**1. Depth of field** – `"dof": { "shape": "tilt", "strength": 1, "band": 0.13, "focus": 0 }`, or `false` for none.

| key | meaning |
| --- | --- |
| `shape` | `"tilt"` (default): blur grows with distance from the sharp line, along the direction the plane recedes. Physically what a lens does to a tilted surface; the right choice whenever the UI is laid back. `"radial"`: sharp in a lying ellipse around the target, soft towards every edge of the frame, independent of tilt; for macro close-ups and near-frontal shots where there is little depth to blur. `"both"`: tilt blur plus a lighter radial falloff; the most "lens-like", good for stills. |
| `strength` | 0 = everything sharp, 1 = reference look, 1.5 = very shallow. Tilt blur scales with how far the plane leans, so a flat camera is always sharp; radial blur does not, so keyframe the camera's `dof` to 0 where a radial shot should be clean. |
| `band` | How much stays sharp. Tilt: half-height of the sharp zone as a fraction of the frame height (0.13 ≈ a quarter of the frame). Radial: the sharp ellipse reaches about 3.5 × `band` of the way to the frame edge. `"fit"`: exactly as deep as the camera target, so the whole subject is sharp and blur starts right outside it (default for the `still` presets; needs a selector, text or box target). |
| `focus` | Shifts the sharp zone away from the target, in frame heights (positive = further away). |

The sharp zone is always centred on the camera target and follows `offset`. If the wrong thing is sharp, move the target rather than fighting it with `focus`.

**2. Focus pull-in / pull-out** – shot keys `"focusIn": 0.8` and `"focusOut": 0.5` (seconds). The shot starts completely defocused and snaps into focus (or leaves the same way). Use it on the first shot of a piece, on a single-shot clip, or as a loop seam; or on every shot of a *soft* reel, where each shot leaves into focus and the next opens out of it, so they meet in an almost empty frame (the check then accepts one camera angle throughout). While it is pulled, the frame also washes toward the room's colour: shot key `"wash"`, 0–1 (default 0.7, `0` for blur only).

**3. Keyframed defocus** – the camera's `blur` (0–1) for a pull in the middle of a shot, e.g. blurring while the UI changes state and resolving on the result.

Stills usually want `dof` only. A still for a web page that sits next to text usually wants `"dof": false`.

## plane

| key | default | notes |
| --- | --- | --- |
| `radius` | 0 | Corner radius of the sheet in UI px. |
| `background` | white for `url` sources, otherwise none | Fill **behind** the UI: it only shows where the UI itself is transparent. A live page gets the browser's white canvas; set `"transparent"` to let the floor show through a page with no background. To recolour a UI that paints its own background, change the UI (`source.css`). |
| `shadow` | 0.3 | Opacity of the soft shadow on the floor. 0 = none. `shadowBlur` (60), `shadowOffset` (`[0, 30]`). |
| `thickness` | 0 | Extrude the sheet into a slab, in UI px (8–20 reads as glass/device). `edge` = edge colour. |
| `extend` | 0 | Continue the page's paper beyond the UI's own bounds, in UI px: a number, `[top, right, bottom, left]`, or `true` for "as far as needed". The colour is taken from the page (`extendColor` overrides). With all four sides extended no edge of the sheet can show, so shadow and thickness are dropped. Use with `fullPage` for web pages; `[0, 0, 2000, 0]` only continues the foot of a screenshot. |
| `object` | false | `true` declares the UI a bounded object (card, app window, phone screen) that is meant to be seen whole. It changes nothing visually; it tells the check not to report "the page ends inside the frame". `thickness` implies it. |

## lift and layers

Two ways to raise parts of the UI above the plane. Heights are in UI px (the same at every output size); 30–100 reads well.

A lifted element moves up-screen by roughly its height × tan(pitch): at pitch 52 a 100 px lift shifts it ~130 px towards the far edge. Leave that much room above it, or it will slide over its neighbours or off the sheet.

Each lifted element casts a soft shadow on the plane and on the highest lifted element underneath it, so stacked layers read as stacked.

**`lift`** (only `source.type: "html"`): real elements, raised in place.

```json
"lift": [ { "selector": ".card", "z": 70 }, { "selector": ".toolbar", "z": 120, "shadow": 0.3, "t": 1.2 } ]
```

or in the markup: `<div data-z="70">`. `t` makes the element rise at that time. `shadow` (0–1, default 0.22) sets how dark its shadow is; raise it to 0.35–0.45 for white cards on a white page, which otherwise lose their edges. An ancestor with `overflow`, `filter`, `opacity < 1`, `clip-path` or `mask` flattens its children; the renderer reports this under "Problems" — remove that style or lift the ancestor instead.

**`layers`** (any source): separate images or HTML snippets positioned in UI px.

```json
"layers": [
  { "src": "card.png", "x": 760, "y": 180, "width": 560, "z": 70, "radius": 20 },
  { "html": "<div style='…'>New</div>", "x": 40, "y": 40, "z": 30, "t": 1.0 }
]
```

`scripts/capture-layers.mjs` produces these from any page: it screenshots the page with the chosen elements removed, saves each element as a transparent PNG, and writes a starting `shot.json`.

Animate the separation with the camera's `explode` (0 → 1).

## actions

Things that happen in the UI during the shot. `t` is seconds from the shot start. Selector-based actions need a `url` or `html` source.

| action | example | notes |
| --- | --- | --- |
| click | `{ "t": 1.4, "click": "#tab-ask" }` | Dispatches pointer/mouse/click events on the element. No pointer is drawn: the control's own pressed or selected state shows the click. |
| hover | `{ "t": 1.0, "hover": ".row" }` | Fires mouseenter/over and sets `data-pv-hover` on the element. CSS `:hover` cannot be forced; style `[data-pv-hover]` alongside `:hover` or use `source.css`. |
| type | `{ "t": 0.3, "type": "#q", "text": "What did we decide?", "cps": 24 }` | Types into an input/textarea/contenteditable with input events. `append: true` keeps existing text. |
| scroll | `{ "t": 1, "scroll": 600, "dur": 1.5 }` or `"scroll": "#pricing"` | Smooth scroll of the page (or of a tall image/video inside its viewport). |
| key | `{ "t": 2, "key": "Enter", "selector": "#q" }` | keydown + keyup. |
| eval | `{ "t": 1.2, "eval": "openMenu()" }` | Any JS in the UI's window; the escape hatch for app-specific state. |

Time inside the UI is simulated frame by frame: `setTimeout`, `requestAnimationFrame`, CSS transitions/animations and Web Animations all advance exactly 1/fps per frame, so UI motion is smooth and repeatable no matter how slow rendering is.

## Coordinates and targets

Everything on the plane is measured in **UI px**: the UI's own CSS pixels, origin at the top-left of its viewport.

A target is one of:

- `"#cta"` — a CSS selector; the centre of the first match.
- `{ "text": "components" }` — the words themselves, found anywhere in the page (case-insensitive, within one text node; `"nth": 1` for the second occurrence). Works anywhere a target is accepted.
- `{ "selector": ".card", "anchor": [0, 0.5], "offset": [-20, 0] }` — a point inside the element (anchor 0–1) plus a px offset.
- `[x, y]` — a point; `[x, y, w, h]` — a box (so `fill` and fitted focus have a size to work with).

Selectors resolve inside the UI document for `url` and `html` sources. For `image` and `video` sources use coordinates; get them by opening the screenshot and measuring, remembering to divide by `scale`.

## The check

`render.mjs --contact sheet.png` (and `--check` alone) measures each shot and prints either
`Check: passed` or one line per fault, each with its fix. It reads:

| it measures | it reports when |
| --- | --- |
| share of the frame covered by UI | a studio close-up is mostly bare floor; any shot's UI is tiny in frame |
| how many frame edges the UI reaches | a studio shot's UI reaches fewer than three of the four edges |
| how fast the picture slides | the move is faster than ~10 % of the frame width per second |
| whether the bottom edge of the frame is still page | the page ends inside the frame (unless the plane is declared an `object`, or has a `thickness`) |
| the camera target's size on screen | the subject is under 25 % or over 105 % of the frame width |
| where the target sits, start to end | the subject's centre reaches the frame edge; it grows or shrinks more than ~10 % from drift |
| action times against the shot length | the last action ends under 0.8 s before the cut; an action lies after the end; more than three interactions |
| shot lengths and neighbours | a shot under 1.8 s or a long static one; two consecutive shots with the same angle (a reel of pans and holds, a soft reel and a fly-over are exempt) |
| empty frame | in the `clean` and `void` rooms, under 45% of the frame over actual UI (inline `html` sources only; the rest is sheet, which there looks like nothing) |
| the UI itself | selectors that match nothing, lifts flattened by an ancestor, failed images |

Passing means the measurable faults are gone, not that the shot is good: framing taste, legibility
and whether the action tells its story are still judged by looking at the sheet.
