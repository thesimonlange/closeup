# Perspective on a live page

For perspective UI that **is part of a website**: a tilted, layered illustration beside copy, a hero
screen leaning back, a feature card. Nothing is rendered to a file; you write HTML and CSS in the
project. The gold example is `examples/web-section.html`: open it, read it, copy its structure.

## Contents

- [Workflow](#workflow)
- [Why this is not the film look](#why-this-is-not-the-film-look)
- [Two projections](#two-projections)
- [Structure: scene, rig, tilt](#structure-scene-rig-tilt)
- [Layers](#layers)
- [A frame with an edge](#a-frame-with-an-edge)
- [Softness without blur](#softness-without-blur)
- [Let the copy drive the picture](#let-the-copy-drive-the-picture)
- [Where to clip](#where-to-clip)
- [Phones: a redesign, not a squeeze](#phones-a-redesign-not-a-squeeze)
- [Rules](#rules)
- [Checklist](#checklist)

## Workflow

1. **Pick the states.** Two to four steps of copy, each naming one thing the product does. For each,
   decide what visibly changes in the picture and which element is its subject. If nothing would
   change, it is not a step.
2. **Choose the projection** ([below](#two-projections)). Real perspective unless there is a reason
   for flat.
3. **Build a miniature of the real UI.** Read the product's own tokens (font, text sizes, colours,
   radii, status styles) from its CSS and rebuild only the part the steps are about, at 13–14 px
   type, in a card roughly 440–520 px wide. Real words and numbers on what each step is about;
   leave the rest out rather than shrinking the whole screen.
4. **Start from `examples/web-section.html`**: copy its structure (steps list, scene › rig › tilt,
   plate, faded card, floating element, `data-step`) and replace the card's content and
   states.
5. **Check, then look.**
   ```bash
   node <skill>/scripts/check-web.mjs page.html --out web-check
   ```
   It clicks through every step at desktop, phone (390) and narrow (340) width and under reduced
   motion, writes `web-check/sheet.png`, and prints `Check: passed` or one line per fault: the
   illustration cut off by a container, sideways scroll, text effectively under ~10 px on screen,
   steps that change nothing, depth blur, looping animation under reduced motion, a missing image
   role. Fix every line, **then open the sheet**: a passing check does not see a pane in the wrong
   place. `--tilt` and `--steps` take other selectors.
6. **Place it** in the real page and check it once more there: the section must also survive the
   page's own width, theme and neighbours.

## Why this is not the film look

A launch video shows a UI for three seconds and directs the eye with focus blur. A page section is
read, hovered, tabbed through and resized, at any scroll position, for as long as the visitor likes.

| | film (stage + renderer) | live page (this file) |
| --- | --- | --- |
| Job | Create desire in a few seconds | Explain a feature next to its copy |
| Blur | The main device | None. Blurred interface text on a page reads as broken or still loading |
| Motion | Camera drifts constantly | Still by default; moves when the content changes state |
| Content | A real screen, cropped hard | A simplified, purpose-built miniature of the UI |
| Directing the eye | Focus | What moves, a fade, and the frame's own edge |
| Cost | Irrelevant (rendered once) | Must be cheap: it runs on every visitor's device |

What carries over from film is the **perspective itself**: the frame is seen through a lens, at an
angle, with layers at different heights.

## Two projections

Both are in the gold example; switch with `data-projection` on the scene.

| | **perspective** (default) | **flat** |
| --- | --- | --- |
| What it is | A real lens: `perspective` + `rotateX` + `rotateZ`. Lines converge, the far edge is smaller, layers sit at real heights and shift against each other. | A 2D shear: `rotate` + `skewX`. Parallel lines stay parallel; depth is implied by offsetting layers. |
| Looks like | The film look, held still and kept sharp. | An isometric diagram; calm and graphic. |
| Use when | The frame should feel like an object in space; you want the same language as the videos; layers should have true depth. | The miniature has a lot of small text; the section is small or repeated many times; the site's style is flat and graphic. |
| Type | Reads ~18 % smaller than set (it is foreshortened): 13 px minimum, 12 px for secondary labels. | Reads at its set size. |
| Cost | A few composited layers; fine for one or two per page. | Nearly free. |

Angles that read as "lying in space" and keep text legible:

- perspective: `rotateX` 42–52°, `rotateZ` −10° to −18° (mirror for the other lean), `perspective`
  1200–1800 px. On phones flatten to `rotateX` ~36°, `rotateZ` ~−10°.
- flat: `rotate` 3–8°, `skewX` −8° to −16°.

## Structure: scene, rig, tilt

```html
<div class="scene" data-projection="perspective">   <!-- layout box, and the lens -->
  <div class="rig">                                 <!-- carries the projection -->
    <div class="tilt" data-step="0" role="img" aria-label="…">   <!-- the stack of layers; holds the state -->
      <div class="plate"></div>
      <div class="fade"><div class="card">… the miniature …</div></div>
      <div class="dock">… a real control from the product, lifted …</div>
    </div>
  </div>
</div>
```

```css
.scene { --s: 1; position: relative; flex: none; width: 540px; height: 360px; }   /* reserve the footprint */
.rig   { position: absolute; left: 50%; top: 50%; width: 0; height: 0; }
.tilt  { position: absolute; width: 480px; transform: translate(-50%, -50%); }

.scene[data-projection="perspective"] { perspective: 1500px; perspective-origin: 50% 35%; }
.scene[data-projection="perspective"] .rig {
  transform-style: preserve-3d;
  transform: rotateX(48deg) rotateZ(-14deg) scale3d(calc(var(--s) * .52), calc(var(--s) * .52), calc(var(--s) * .52));
}
.scene[data-projection="perspective"] .tilt { transform-style: preserve-3d; zoom: 2; }

.scene[data-projection="flat"] .rig  { transform: rotate(5deg) skewX(-12deg); }
.scene[data-projection="flat"] .tilt { zoom: var(--s); }
```

Why three boxes:

- The **scene** has a fixed size, so the tilted content never changes the page's layout.
- **Sharp text in 3D.** Browsers paint a 3D-transformed layer at its layout size and then resample
  it, which softens small type. Lay the stack out at 2× (`zoom: 2` on `.tilt`) and scale it back
  down *inside the rig's own 3D transform* (`scale3d(.5…)`): the browser paints twice the pixels
  and the text stays crisp. The inverse scale must be part of the same transform as the rotation;
  a separate scaled wrapper undoes the gain.
- `--s` is the one size knob (used for phones).
- **Keep the 3D chain clean.** Nothing between `.rig` and a lifted layer may have `overflow`,
  `filter`, `opacity < 1`, `mask` or `clip-path`: each flattens the scene. The card may have them,
  because it is a leaf.

## Layers

Two or three: a back plate, the main card, and optionally one floating element. **The floating
element must be a real control from the product** (its toolbar, a tab bar, a primary button),
lifted out of the card. Never invent a chip, badge or caption to have something to float; with
nothing real to lift, two layers are enough. The plate takes a quiet tint from the product's own
palette, never a decorative gradient.

- **Perspective:** give them real heights with `translateZ`: plate −50 to −60 px, card 0, floating
  element +50 px. Make the plate 20–30 px larger than the card so it shows around it.
- **Flat:** shift instead of lift. Offset the plate 24–48 px in one consistent direction (up and
  right), and let the floating element overlap the card's foot.
- Elements *inside* the card move with ordinary 2D transforms in both projections.

## A frame with an edge

A white card on a white page disappears. Give the frame a hairline, a contact shadow and one long
soft shadow:

```css
.card  { box-shadow: 0 0 0 1px rgb(0 0 0 / .1), 0 1px 2px rgb(0 0 0 / .05), 14px 26px 44px -14px rgb(22 22 22 / .22); }
.plate { background: #ececf0; box-shadow: inset 0 0 0 1px rgb(0 0 0 / .07); }   /* a neutral, or a pale tint of the product's accent */
```

The plate must be visible in its own right (a real tint, not 7 % of something), or the layering
does not read.

## Softness without blur

Where film uses focus blur to let the picture trail off, a page uses a **fade**:

```css
.fade  { mask-image: linear-gradient(#000 70%, transparent); }   /* the card dissolves at its foot */
.plate { mask-image: linear-gradient(#000 50%, transparent); }
```

The fade eats the lowest quarter of the card, so **the content each step is about must sit in the
upper two thirds**. A panel that opens at the foot opens into the fade and is lost.

`backdrop-filter: blur()` is fine as a **material** (a frosted toolbar): a surface property of one
small element, not focus blur over content.

## Let the copy drive the picture

```html
<ol class="steps">
  <li aria-current="step"><button type="button">Record the call</button><p>…</p></li>
  <li><button type="button">Get five lines</button><p>…</p></li>
</ol>
```

- **One attribute, CSS does the rest.** Script sets `data-step`; every visual change is a
  transition keyed off it.
- **Move things, don't swap them.** A row slides, lines arrive one after another (60–90 ms stagger),
  an underline glides. A hard cut between two pictures wastes the format.
- **Open and close by growing.** Rows that filter away and panels that unfold animate
  `grid-template-rows` between `0fr` and `1fr` (child `overflow: hidden`) with opacity, so
  neighbours slide to make room.
- **A sliding underline or pill is measured, not guessed.** Read the real label widths once
  (`offsetLeft`, `offsetWidth`, again after fonts load) into CSS variables.
- **Invisible is not gone.** An element at `opacity: 0` still takes its space; a hidden placeholder
  can squeeze the text typed beside it. Give the visible one `flex: none`.
- **Auto-advance gently** (3–4 s per step), pause while the pointer is over the section or focus is
  inside it, and let a click on a step take over.
- **Steps are real buttons** with `aria-current="step"`. The illustration is `role="img"` with a
  label that says what it shows.
- Honour `prefers-reduced-motion`: no auto-advance, transitions near-instant, no looping animation.

## Where to clip

A tilted box overhangs its layout box, so something has to stop it widening the page on phones.
**Clip sideways at the page, never at the content container:**

```css
html, body { overflow-x: clip; }                 /* or a section that spans the full viewport width */
.scene { margin-inline: 40px 56px; }             /* room for the overhang next to the container edge */
```

`overflow` on the max-width container slices the back plate with a straight vertical line the
moment the plate reaches past the container's edge. `check-web.mjs` reports this as "cut off by".

## Phones: a redesign, not a squeeze

Scaling the desktop miniature down turns 12 px type into 7 px. Lay it out narrower, shrink less,
enlarge the type and show less:

```css
@media (max-width: 600px) {
  .scene { --s: .8; width: 350px; height: 300px; }
  .scene[data-projection="perspective"] { --s: .7; --rx: 36deg; --rz: -10deg; }   /* flatter, so text keeps its height */
  .tilt { width: 420px; }
  .card { font-size: 15px; }                           /* nothing effectively under ~10px on screen */
  .row  { grid-template-columns: 1fr auto auto; }      /* fewer columns ... */
  .row > .date, .row small { display: none; }          /* ... and less in each row */
}
@media (max-width: 360px) { .scene { --s: .72; width: 300px; } .card { font-size: 17px; } }
```

Keep the tilt and the layers; drop columns and secondary text.

## Rules

1. **No depth blur on a live page.** Blurred interface text looks unloaded.
2. **The frame is in perspective** unless flat is the better fit for the reasons in the table.
3. **A miniature, not a screenshot, and nothing invented.** Real words on what the step is about;
   every element in it exists in the product.
4. **One subject per step**, made obvious by what moves. Never draw outlines, rings, callouts or
   labels around parts of the UI: they are not in the product, and they cheapen it.
5. **The picture changes with the copy.** A static tilted image beside three paragraphs is decoration.
6. **Cheap by construction.** Animate `transform` and `opacity` (plus grid-row growth). No animated blur, no continuous camera drift.
7. **It must survive the page.** 390 and 340 px wide, dark mode if the site has one, reduced
   motion, keyboard only.

## Checklist

- The frame reads as an object: its edge and the plate behind it are clearly visible.
- No layer is cut by a straight line anywhere.
- Small text inside the illustration is sharp, and readable at phone width.
- Each step changes something visible, by motion, within ~0.5 s.
- The content each step is about sits above the fade.
- Auto-advance pauses on hover and focus; reduced motion is honoured.
- At 390 and 340 px wide nothing scrolls sideways.
- Steps are focusable buttons with a visible focus ring.
