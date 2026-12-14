# The perspective look: what the references actually do

Notes from a frame-by-frame study of current launch videos and stills that use this look.
Read this when a result "looks off" and you need to work out which ingredient is missing, or when the
user asks for a variation the presets do not cover.

## Contents

- [Two purposes](#two-purposes)
- [The four families](#the-four-families)
- [Blur: the device that makes it film](#blur-the-device-that-makes-it-film)
- [Anatomy of the studio shot](#anatomy-of-the-studio-shot)
- [Motion](#motion)
- [Editing: how shots are put together](#editing-how-shots-are-put-together)
- [What happens in the UI](#what-happens-in-the-ui)
- [Numbers](#numbers)
- [Tells of a weak imitation](#tells-of-a-weak-imitation)

## Two purposes

The same tilted-UI idea serves two different jobs, and they pull in opposite directions.

**Film** (launch videos, social clips, hero stills). The viewer gets a few seconds. Blur does the
directing: one thing is sharp, the rest melts, the camera keeps moving. Everything below in this
file is about film.

**Interface** (a section of a live website). The visitor reads, hovers and comes back. The tilted UI
is an explanatory illustration beside copy: flat projection, no focus blur, crisp type, still until
the content changes state. On the reference sites this is built with a plain 2D `rotate` + `skew`,
layers shifted by 40 px instead of lifted, a mask fade at the foot instead of blur, and state changes
driven by the steps of copy next to it. See `web.md`.

Mixing them up is the commonest mistake: depth blur on a page section looks broken, and a crisp,
static, fully visible screen in a video looks like a slide.

## The four families

**1. Studio floor (the dominant one).** The interface lies on a near-white, seamless studio floor like a
sheet of paper. The camera is close and low, looking across it at 55–62° from straight-down, and the UI
is turned 15–25° so text baselines run diagonally. Only a thin band is sharp; foreground and background
melt away. One element is the subject (a heading, a button, a tab bar, a card). The frame is cropped
hard: the UI runs off every edge, and you never see the whole screen. Preset: `oblique`, `oblique-right`;
wide version `desk`.

**2. Push-in.** The UI starts flat and frontal, exactly like a screen recording. When the interesting
interaction begins, the camera glides in and the plane swings 10–20° (mostly `turn`, a little `pitch`
and `roll`), then swings back to flat when it ends. The room is just the UI's own background colour,
so nothing but the tilt and a trace of edge blur says "3D". Built with camera keyframes from `flat`.

**3. Slab.** The UI is a thick, slightly glossy slab (phone, card, panel) receding straight away from
the viewer, usually in a dark room with a pool of light, heavy vignette and strong falloff toward the
back. Calm, premium, "cinematic". Preset: `slab` with `plane.thickness`, `look: studio-dark`.

**4. Floating layers.** Near-isometric (long lens), no blur. The screen is taken apart: a base plate,
with cards, toolbars and chips hovering 40–120 px above it, each with its own soft shadow, often with
a tinted glassy plate underneath. Used as feature illustrations next to copy on landing pages and as
"how it is built" stills. Preset: `float` / `isometric` with `lift` or `layers`.

## Blur: the device that makes it film

Across the references, blur is the one constant. It appears in four forms, often combined:

- **Depth blur** (tilt): zero in a band through the subject, growing steadily towards the near and
  far edges. Used whenever the UI is laid back. `dof.shape: "tilt"`.
- **Lens blur** (radial): the subject sharp in the middle, everything softening towards all four
  edges, including sideways. Typical for macro close-ups of a single control (a toolbar, a button,
  a toggle) shot nearly frontal with a door-swing `turn`, where there is little depth to blur.
  `dof.shape: "radial"`, preset `macro`.
- **Focus pull**: a clip opens fully defocused and resolves in 0.6–1 s, sometimes while the UI is
  also fading or scaling in. It replaces a fade-in and makes the first frame feel like a camera
  finding its subject. `focusIn`.
- **Edge softness on a device**: a UI inside a device frame or on a slab, sharp at the screen centre,
  with the far corners going soft. `dof.shape: "both"` with `thickness`.

What blur is doing in each case: hiding detail that is not the story, making a flat rectangle feel
like an object with a near and a far side, and covering the fact that the "room" is empty. That is
also why it has no place on a live page, where every part must be readable.

Other things the newer references add:

- **Camera arcs can be larger than a drift** when a shot has a single subject for its whole length:
  a 20–30° change of `turn` or `yaw` over 4 s, still at constant speed.
- **Some macro shots do not move at all**; the only motion is the interaction. A static camera is
  acceptable when the frame is very tight and something in the UI is moving.
- **Clean isometric product shots** (a device and a card on pure white)
  use no blur and no perspective convergence: the `float` family.

## Anatomy of the studio shot

Seven ingredients. Remove any one and it stops reading as the look.

1. **A real perspective projection.** Parallel edges converge. Elements far away are visibly smaller
   than near ones (the far end of a heading is ~25–35 % smaller than the near end). An affine skew
   without convergence looks like a 2010 mockup.
2. **Lay-back plus spin.** Pitch alone looks like a Star Wars crawl. The spin (yaw) is what gives the
   diagonal baseline that makes the frame dynamic. Baselines sit 12–22° off horizontal on screen.
3. **Shallow depth of field, linear.** Blur is zero in a band through the subject and grows steadily
   toward the top and bottom of frame. At the far edge text is unreadable smudge (≈ 1 % of frame height
   blur radius). The sharp band covers roughly a quarter to a third of the frame height.
4. **Hard crop.** The subject occupies 40–70 % of the frame width. Neighbouring UI is present but cut
   off and out of focus; it gives context without competing.
5. **A soft room.** The floor is not flat white: brightest just above centre, falling to light grey in
   the corners. Far distance washes out toward the floor colour (haze). The sheet's far edge is
   sometimes visible as a faint line with a soft shadow.
6. **Continuous slow motion.** The camera never rests (see below).
7. **Life in the UI.** Something small happens in most shots: a control is pressed, a tab thumb
   slides, text types, a row opens, a spinner resolves into a check.

## Motion

- Within a shot the camera moves at **constant speed**: no ease-in, no ease-out. Each shot is a slice
  cut from a longer move, which is why cuts feel fluid.
- The move is small: over 3 s the framing shifts by 2–4 % of the frame, rotates 2–4°, or pushes in
  3–6 %. If the viewer consciously notices the move, it is too big.
- Typical moves: a slow orbit (yaw), a slide along the baseline direction, a gentle push-in. One move
  per shot, sometimes two combined.
- Transitions between "flat" and "tilted" (push-in family) are eased in and out over 1.0–1.6 s and may
  have a trace of spring.
- UI animation inside the shot keeps its own easing (springy tab thumbs, fading panes). Camera motion
  and UI motion are independent layers.

## Editing: how shots are put together

Two schools show up in the references, and both work as long as a piece commits to one:

- **Varied**: the angle and scale change at every cut (diagonal up-right, then down-right; macro,
  then wide). Each cut reads as a new camera position. Energetic.
- **One camera**: a single angle and distance for the whole reel; every shot is a constant-speed pan
  in the same direction, or a hold while the UI acts. Only the target changes. Measured on such
  films: about 5 % of the frame width per second for a calm pan, 12 % for a fast track, holds of
  1.5–5 s. Three or four shots.


- Shot length 2.2–4 s; a 30 s piece has 8–11 shots.
- Hard cuts only. No crossfades, no wipes.
- Consecutive shots change **two** things: the subject and the angle. Alternate baseline direction
  (`oblique` → `oblique-right`), alternate scale (tight on a control → wide on the whole sheet).
- A sequence usually goes: tight on the headline or key phrase → a control being used → the result
  appearing → a wide establishing shot → a detail.
- The same UI state can be shown twice from two distances (action in close-up, then the consequence
  wider).

## What happens in the UI

- Outlines, selection boxes and label tags that appear in some references belong to the *product
  being shown* (a design tool's own selection UI), not to the look. Do not add them.
- Some references show a mouse pointer. This skill does not draw one: the UI acts on its own, and a
  control's own pressed or selected state carries the click.
- **One interaction per shot**, timed so the result is visible for at least a second before the cut.
- Colour: the UI is mostly neutral; a single saturated accent (orange, blue) carries the eye. The
  subject usually contains the accent.

## Numbers

| quantity | value |
| --- | --- |
| Pitch (lay-back) | 55–62° studio, 50–55° slab, 12–20° push-in, 50–55° floating |
| Yaw (spin) | ±15–25° studio, 0 slab, 10–40° floating |
| Lens | 28–35° field of view studio; 8–14° floating (near-orthographic) |
| Subject width | 40–70 % of frame |
| Sharp band | 25–33 % of frame height, through the subject |
| Blur at far edge | ~1 % of frame height (≈ 11 px at 1080p) |
| Shot length | 2.2–4 s |
| Drift per shot | 2–4° or 3–6 % zoom or 2–4 % pan, constant speed |
| Frame rate | 60 fps |
| Floor | #fcfcfb centre → #e9e9e8 corners (light); #1c1d22 → #060607 (dark) |
| Layer heights (floating) | 40–120 UI px, shadows blur ≈ half the height |

## Tells of a weak imitation

- Whole screen visible and centred, nothing cropped → reads as a mockup template, not a film.
- A web page shown as a short sheet that stops after the hero → reads as a cropped screenshot. In the
  references a page always continues: it runs off the near edge of the frame, and its far end melts
  into blur and haze. Only genuinely bounded things (cards, app windows, phones) are seen whole.
- Everything sharp → reads as a CSS transform. Everything blurry → reads as a mistake.
- Camera perfectly still, or easing in and out inside every shot.
- Tilt without spin (crawl), or spin without tilt (rotated screenshot).
- Text so foreshortened it cannot be read: the subject's text must stay legible; reduce pitch or zoom in.
- Subject not on the sharp line.
- Low-resolution source stretched across the frame: a tight crop of a 1× screenshot is mush. Capture
  at 2–3× or use a live `url` source.
- Too many things happening: a scroll, a click and typing in one shot.
- Anything added on top of the product: outlines, tags, callouts, device frames, glows, title cards.
