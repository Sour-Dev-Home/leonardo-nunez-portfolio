# Style guide

How this site looks, moves and sounds, and the rules that keep it from reading as
generated. Check new visuals against this file and the `/kit` page, which shows
every shared component. Decisions and their reasons are in
`docs/superpowers/specs/2026-10-17-portfolio-overhaul-design.md`.

## Direction

Editorial: a magazine, not a dashboard. Bold through type, rules and space, not
through effects. Each project can bring its own visual "world" to its case study;
the shell around it stays calm.

## Tokens (`src/design/tokens.css`)

| Token | Light | Dark | Use |
|---|---|---|---|
| `--paper` | `#f3efe6` | `#17150f` | Page background |
| `--raised` | `#faf7f0` | `#211e17` | Code, empty stills |
| `--ink` | `#141414` | `#f3efe6` | Headings, nav (16:1) |
| `--ink-soft` | `#26241f` | `#ddd6c8` | Body text (13.5:1 / 12.6:1) |
| `--muted` | `#5c574f` | `#a59d8f` | Kickers, captions, stack tags (6.2:1 / 6.8:1) |
| `--accent` | `#b83a14` | `#f2794a` | Links, badges, the one colour (5.0:1 / 6.6:1) |
| `--fail` | `#a3122a` | `#ff7584` | Only where something fails in a figure: a session dies, a stale token is refused, an alert fires (6.8:1 / 7.1:1). Never for links or emphasis |
| `--rule` / `--rule-soft` | ink / `#d8d1c2` | cream / `#3a352b` | Hairlines between sections / within them |
| `--sticky` | `#ffe066` | same | Sidenotes only, always with `--sticky-ink` (14:1) |

Type steps `--step--1` to `--step-4` are fluid (`clamp()`), from 360 px phones to
1280 px desktops. Space steps `--space-1` to `--space-8`. Reading width
`--measure` (64ch); page width `--page`; side gutter `--gutter`. Motion:
`--dur-fast` (150 ms), `--dur` (250 ms), `--dur-slow` (600 ms), `--ease-out`,
`--ease-in-out`; all durations are 0 under reduced motion.

New with direction 3: `--w-light` (300), `--w-bold` (750), `--w-black` (800) name the
three Fraunces weights; `--rule-heavy` (4px) is the section rule; `--hang` (0 on
phones, 7rem from 64rem) is the margin column later steps hang figures in;
`--on-accent` (`#f3efe6` light, `#17150f` dark; 5.0:1 / 6.6:1) is the text on the
filled button.

## Type

- **Fraunces** for headings and the brand only, always with
  `font-variation-settings: var(--display-axes)` (`SOFT 30, WONK 1`), weights 300, 750
  and 800 (`--w-light`, `--w-bold`, `--w-black`): h1 is light, h2 and h3 heavy.
  An h4 (a part of an h3 part in a case study) is the same face at body size.
  Exceptions: the header brand and the pipeline stations (600), and step numbers in the
  gpu-fleet figures (500).
- Labels are never in capitals.
- Rules are 1px and 4px (`--rule-heavy`).
- **Public Sans** for everything else.
- **Gochi Hand** only inside sidenotes.
- Fonts are files in `public/fonts/` with `font-display: optional`: never add a
  font from a CDN, and never switch to `swap` (a late font would reflow the page).

## Anti-AI rules

- No gradients, glass, blobs, glows or card shadows.
- No icon on every bullet; no three-card feature grids; no symmetric hero with a
  blob behind it.
- Hairline rules instead of boxes. The one exception is the callout.
- Every visual shows something real: a screenshot, a real diagram, a real number.

## Voice

Plain, first person, specific. Say what happened and what it cost. Opinions are
welcome; hedging and hype are not. Banned: "leverage", "seamless",
"cutting-edge", "passionate", "delve", "robust solution", "in today's fast-paced
world", and anything that could describe anyone.

## Sidenotes

- About three per article at most, short, in the author's own voice.
- Each one traces to something that really happened, and Leonardo approves it.
- Put the `<Sidenote>` **right before the paragraph it's about**: on wide screens
  it floats into the margin beside the next paragraph.
- Only use it where the margin is free (case-study prose), not inside the
  two-column section grid; the overflow test fails if a note pushes off the page.
- Yellow sidenotes are used only on pages without "On this page": that list takes the
  right-hand column. On a page that has it, use the hung note (`Hang kind="note"`). The rail pages use
  neither: a note there is a plain sentence.

## Case-study layout

One left edge: the page's name, headings, text, lists and figures all start on it and end on one right
edge, in a 47.5rem column (the rail pages' text column). Nothing starts anywhere else unless it is
inside an aside, a table or a figure.

The exception is a page with hung parts (`Hang`; today only `/kit`). From 64rem its text sits `--hang`
(7rem) in from the headings, to make room for them. Without a hung part that margin is an empty gutter
that reads as a mistake (the owner, 2026-12-26), so `prose.css` leaves it out.

- `.wide`: a figure, table or `<Figure wide>` across the whole column, from the headings' left edge to the
  text's right edge. Not inside a `<details>`.
- `Hang` (`src/design/components`): `kind` is `quote`, `num`, `cost`, `note` or `turn`. An `aside`
  in the source directly before the paragraph it belongs to; from 40rem it floats left on the
  page edge and the paragraph wraps round it. Skip it when the paragraph is under five lines at
  1280 px; never beside a table or figure. It is read before its paragraph, so it must make sense
  read first.
- `Sources`: the closing line of a section, links in the slot separated by " · ".
- `Toc` ("On this page"): built from the page's h2s when the project's `toc` is true. A closed
  line under the head on phones; from 72rem a plain heading and list, sticky in a right-hand column, scrolling
  inside itself when the window is shorter than the list. Two copies of the list, one hidden at any width, so
  the wide one has no disclosure to tab to and no link is read twice. No current-section mark (it needs script).
  No page uses it since the rail frame, so its checks skip everywhere and it is unguarded until one does.

### The rail frame (concept D)

A project can ask for `frame: rail` in its frontmatter. The layout then draws no plain head and no "On this page", but a coloured header
("Home cards and signatures": status, title, lead); the page brings a sticky rail (a small title line, section list with
icons, icon-only links) beside one text column,
stacked above it under 60rem. gpu-fleet, satisfactory-dash, Metaphor, Underlid and Umbrapen use it so far (the owner approved the layout on
2026-12-17; the other case studies move later, one step each). The shared parts are in `src/components/case`
(`Rail`, `Problem`, `Proof`, `CodeSnippet`, `SourcesList` and the CSS; the header, marker and footer drawing are in `src/components/signature`); a page passes its own lead, sections, links and
sources as props. A page's Proof line names a test or a measurement in its repository, linked at one pinned commit. Rules: it opens with Why, Who, How, What; no rules or borders in `case.css` (a Proof line has its own box, drawn in `signature.css`; see "Home cards and signatures"); one closed
`<details>` ("Sources and proof") holds every source; icons are Lucide (and the GitHub mark from Simple Icons), copied
into `src/icons` and drawn at build time by `Icon`, always `aria-hidden`, so an icon-only link carries an `aria-label`.
Its CSS ships with the rail pages only (`src/components/case/case.css`). They are longer than the 1100-word limit of
the other pages on purpose (`GPU_FLEET_READ_LIMIT`, `SATISFACTORY_READ_LIMIT` and `METAPHOR_READ_LIMIT` in `tests/dist/helpers.ts`). A page's own
figures keep their look inside the column, so the shared CSS styles nothing but its own parts. A figure that carries
its own text equivalent as a fold-out (Metaphor's `ff-details`) keeps it; "one fold-out" counts the page's own.

## Motion

- `.reveal`: sections fade and rise in on load, staggered by position.
- Page-to-page cross-fade with CSS view transitions (`@view-transition`).
- Chrome prerenders a page when its link is hovered (speculation rules in
  `Shell.astro`), so the cross-fade starts from a page that is already loaded.
- Both turn off under reduced motion. No JavaScript.
- Home cards to case pages: a card becomes the page's header (see "Home cards and signatures").
- Anything new must pass the loading-state tests (`e2e/loading.spec.ts`): nothing
  may overlap mid-load or at 0, 50 or 100% of an animation, and media must reserve
  its space (`width` and `height` on every image and video).

## Card covers

A project's picture. Home no longer shows a 16:9 thumbnail on its cards (the cards are the colour boxes of
"Home cards" below); the only cover a card still shows is an animated one (`cover.anim`, gpu-fleet's pipeline). A still
`cover.src` stays the project's picture for everything else. The rules below are kept for that.

```yaml
cover:
  src: /covers/<slug>.webp   # in public/covers/
  focus: 50% 30%             # optional CSS object-position, for tight crops
```

- **Shape:** always shown 16:9, cropped to fill (`object-fit: cover`). Make it
  1600 × 900 px; a different shape is cropped around `focus` (default: the centre).
- **File:** WebP (or PNG for flat UI screenshots), under 250 KB.
- **Content:** something real from the project (a screen, a diagram, a frame of
  a demo), not decoration. Keep the subject inside the middle 80%: the card zooms
  3% on hover, and the compact thumbnail is small.
- **Colour:** covers are in colour at rest and on hover; there is no grayscale state.
- **Where it shows:** full width on main projects; a 14rem thumbnail beside the
  text on compact (secondary) cards from 48rem up.
- **Diagram covers:** a project without a world on `/kit` can have a drawn
  diagram instead: an SVG in `scripts/covers/<slug>.svg`, rendered with the site's
  fonts by `npm run render:diagram-covers`.
- **Animated covers:** `cover.anim` (one of the names in `src/lib/projects.ts`)
  draws the cover in code (`src/components/covers/`) in place of `src`, which stays
  the still picture. Rules, from gpu-fleet's pipeline cover: the rest state is the
  finished picture (first paint and the reduced-motion version); in colour at
  rest and played only while hovered or focused; on touch screens the pass follows the
  scroll (the home page runs no JavaScript), never a timed loop; decorative,
  site tokens only; below 300 px of slot (the compact thumbnail) the words drop
  out by container query and the shapes stay. Examples are invented.
- **Not the link preview:** `ogImage` (1200 × 630) is the social card; it can be
  the same picture, but the two fields are separate.

## Home cards and signatures (step 17)

The five featured projects are an overlapped stack of cards in the work column, in Home's order (`order` in each
frontmatter: gpu-fleet, Metaphor, satisfactory-dash, Underlid, Umbrapen). Each case study (the rail pages) has the same project colours
as its card, so the card can become the page's header.

| Project | Box colour | Drawing (teal) | Faded mark behind the header |
|---|---|---|---|
| gpu-fleet | paper `#f3efe6`, ink border | leases to GPU chips (case page only; its header drawing is the wide form, filling the right half) | "LEASE EXPIRED / RETRIED, NOT LOST" stamp, Special Elite |
| Metaphor | deep rust `#7a2810` | sonar rings | "play it by ear", Mrs Saint Delafield |
| satisfactory-dash | `#141414` | belts, mirrored | "60 / min" with a hazard strip, Big Shoulders Stencil Display 800 |

**Underlid** (added 2026-12-26; its code is private, so nothing on it links to a repository) is night blue `#151f6d`
with text `#fbf7ff`, a pink lid `#ff7db8` and a white `#ffffff`, the same in light and dark. It has no corner drawing and
no faded mark: its card holds one eye, and the eye grows into the header (`src/components/underlid`). Exceptions the
owner approved, for this project only:

- **A drawing is named for the transition.** The eye's three parts (white, pupil, lid) grow each on their own, so the
  pupil stays round and there is never a second one. The white is a white box in the transition that turns from a circle
  into the header's curve. The names apply only where view transition groups nest (`@supports`), so elsewhere the eye
  stays inside the card's picture. The header's eye is named only on a move from or to Home (`EyeMoves.astro`); on other
  moves the card's eye fades with its card. Old words leave in 90 ms, new ones come after 240 ms, and the name turns from
  white to navy as the white passes under it.
- **The header holds a real button and follows the pointer.** "lights off" shuts the lid and writes a sleeping wave over
  the awake one; the pupil moves a little towards the pointer. About 1 KB of plain TypeScript. Only `transform` moves,
  nothing loops, and the lid is one transition so that a tap halfway turns it round. Without JavaScript the eye is open
  and the button is hidden; under reduced motion everything is at its end at once and the pupil stays.
- **The card's status sits above its name**, clear of the eye. The eye fits the card and never makes it taller.

The header's sizes follow its own width (`cqw`); under 47rem the eye sits above the name, from there on beside it, and
neither the eye nor the pupil covers the name or the lead. "lights off" is set in Familjen Grotesk 700 (OFL, this page
only). The rail mark is a small eye whose lid closes down the page; its Proof line has a ruler of 30 marks above the
words. Its page has one figure, a made-up page of EEG to stage.

**Umbrapen** (the card after Underlid, added once its delay was measured) has a case page in the same frame: a plum box
(`#8c2f6b`, its shadows `#5f1d48`), the app's own colour; a header drawing of the iPad's dark screen and a pencil whose hard
shadow runs into the PC (`src/components/umbrapen/umbra.ts`), flat and solid, so on its card it stays beside the words and
moves only on hover or focus; on its page the pen is the site's rust and the PC plum (pink `#e79ac8` in the dark);
its figure of the PC's window sets one title in Gabarito, the app's face (OFL, this page only);
"press harder" behind the header, heavier letter by letter, in Fraunces (decoration, so an exception to "headings and
brand only"); a two-dot rail marker; and a Proof line with no box, one pressure stroke down the margin with the PC's copy
behind it (`.proof-side`, drawn on scroll where supported and on hover, still under reduced motion).

- **Stack:** each card tucks 32px under the next (the overlap only ever covers bottom padding), in a 1.5px ink border.
  **No shadows anywhere** (the rule above stands; the overlap reads through the border and the colour change). Always
  shown: title, status, one line, and gpu-fleet's animated cover. On hover or keyboard focus the card opens in one
  smooth step (CSS only): it lifts, comes to the front, and shows its tools, one `fact` (frontmatter, from the case
  study) and its links. On touch (`hover: none`) the cards sit apart with everything shown. No JavaScript.
- **Links:** the title link is stretched over the card; "Read the case study →" is words, not a second link; "Open the
  demo" and "Repository" sit above it with their own focus rings. No nested anchors.
- **Colours** are fixed per project in `src/design/signature.css`, which also re-scopes the site tokens inside a box, so
  a card and a header look the same in light and dark mode. Contrast pairs are in the PR for step 17.
- **Drawings** (`src/components/signature/Motif.tsx`): teal line art, `aria-hidden`, `pointer-events: none`. A case
  header's drawing is the page's one moving thing; a Home card's drawing moves only while the card is hovered or
  focused; nothing moves under reduced motion. The gpu-fleet chip's "glow" is a flat fill change (no blur).
- **Metaphor's title** breaks after "Metaphor:" and sets "ReFantazio" on a painted ink blot: a paper (`#f3efe6`)
  mask of `public/images/metaphor/title-blot.webp` with the word in rust `#7a2810`. Every letter must sit on
  the splat (`e2e/signature.spec.ts`). The title stays real text.
- **Metaphor's paint** (an exception to "no blobs", asked for by the owner on 2026-12-29, for this project only): the
  header has dark ink (`#4a1407`) on the right and one cream burst; "Five hard problems" sits on a painted blot
  (`src/components/metaphor/page.css`), rust `#7a2810` in dark mode and pale rust `#e2a88f` in light mode. All are masks
  in `public/images/metaphor`, flat colour, generated boxes, still. No other heading gets one. Under 40rem the ink moves
  behind the text and the burst shrinks beside the rings; under 24rem the burst is gone.
- **Card to page:** native cross-document view transitions (`@view-transition`, off under reduced motion). The card and
  the header share one `view-transition-name` per project, and so do the two titles (identical markup and line
  breaks; the old title is hidden and the new one is not animated, so it moves as one crisp image). The card's line and
  the page's lead have names of their own and fade in place. Drawings are never named (a named element escapes its
  box's clip), but for Underlid's eye (above). Browsers without support simply navigate.
- **On the case page (rail pages only):** the coloured header above the rail (status, the project's name as the h1, the
  lead, the drawing, the faded mark); a small title line in the rail; a marker beside the current rail section
  (a rust ticket; an item on a thin teal belt; a rust dot with a ping) that moves only when the section changes
  (`rail-marker.ts`, IntersectionObserver); and the next project's drawing, faded, off the top-right corner of the
  next-project card (gpu-fleet shows Metaphor's rings, Metaphor shows the belts, satisfactory-dash and lanes show
  none). **No section dividers:** markdown `##` headings are plain (they had a drawn divider for a while; the owner
  removed it on 2026-12-17).
- **The header is as tall as its words:** no minimum height; padding `clamp(22px, 3.4vw, 34px) clamp(22px, 4vw, 40px)`;
  the title `clamp(40px, 6vw, 68px)`; the corner drawing and the faded mark scale with it. Metaphor's lead sits 26px
  under the title, clear of the splat. gpu-fleet's drawing is the wide leases drawing (`motif-wide`): it fills the
  right half (stack at about 58% across, three chips near the right edge, dashed leases with rust tickets, the first
  chip's inner square pulsing by fill-opacity only), never overlaps the title or lead, and on a phone fades to 0.45
  behind the text. It moves only under `prefers-reduced-motion: no-preference`.
- **Proof lines** have 20px of padding inside and 28px around, and one object per project (`signature.css`; markup in
  `Proof.astro`; the decorations are `aria-hidden` and "Proof:" is visually hidden text): gpu-fleet a lease ticket (a
  `--raised` box, 1.5px ink border, a left stub with a dashed perforation and two half-circle notches holding PROOF in
  Special Elite, rust, boxed); satisfactory-dash a stencilled PROOF tag (Big Shoulders Stencil 800, rust, boxed,
  rotated -4deg) with a 4px teal left edge and a thin teal belt along the bottom, small teal items and the last one
  rust; Metaphor a ping (a rust dot with two teal waves) in a 1.5px teal box with a small "Proof" label above the text.
  The selector is `p.proof`, so the Home proof row's rules in `shell.css` cannot reach it.
- **gpu-fleet's pipeline** is a two-lane diagram (`PipelineDiagram.astro`, laid out by `lanes.ts` from the same
  `STATIONS` as the Home cover): "Me" and "Code" lanes and one ink line through the 11 steps; a filled rust dot is me, a
  filled teal dot code, a teal ring with a rust outer ring "code, then me", a dashed grey dot between the lanes the step
  nobody has heard yet. Horizontal when wide, vertical under 700px (the lanes become columns). Static. The picture and
  its key are `aria-hidden`; the steps follow as a visually hidden ordered list.
- **A Home card opens on `:hover` or `:has(:focus-visible)`, never `:focus-within`**: a mouse click focuses the card's
  link, and the back/forward cache restores that focus, which would hold the card open after Back.
- **Faces:** Special Elite (Apache 2.0), Big Shoulders Stencil Display (OFL) and Mrs Saint Delafield (OFL), latin subset,
  `font-display: optional`, in `signature-fonts.css`, which only the rail pages load.

## Components

- `ProjectCard` (`src/components`): `project`. A Home card, see "Home cards and signatures": title, status, the
  one-line `summary` (never the long `description`); in the part that opens, at most five tools (`cardStack`), the
  `fact`, "Read the case study →" (words) and "Open the demo" / "Repository". Only `featured` projects are cards; the
  rest are plain lines in `MoreProjects`.
- `HowIWork` (`src/components`, `how.css`; words, evidence and counts in `src/data/how-i-work.ts`): "How I work" on
  Home, one real change in five numbered steps, in the columns of "More projects". Its one figure is a real test, red
  (`--fail`) and then the drawings' teal, with the state in words. It has no `.reveal`: it doesn't fade in.
- `StatusMark`: `.status` with the words `statusLabel` (at most 32 characters, e.g. "Released · v0.1.0"), else
  "In progress" for an in-progress project, else "Retired" when `retired`; nothing for a shipped project with no
  label. The state is in the words; the dot or ring only repeats it.
- `Aside` (`src/design/components`): optional `title`. Context worth knowing.
- `Callout`: `kind` `"note"` or `"warning"`.
- `Figure`: `caption`; the image goes in the slot, with `width` and `height`.
- `Sidenote`: unique `id`, optional `lead` (the small line above the note).
- `CaseStudy` (`src/layouts`): `project`, `slug`, `next` (the project after this one in Home's order, derived
  in `src/pages/projects/[slug].astro`); the article goes in the slot. The head (`.cs-head`) is the way back, the
  label, the name (800), the `summary` as one light Fraunces sentence, then the facts: status mark, "Last
  updated" from the project's `updated` date, at most five tools (`cardStack`, else `stack`), "Repository" and
  "Open the demo". It ends with the `Ending`, with LinkedIn. Whoever changes a page's text changes `updated`.
- `.label` (`base.css`; `.kicker` is the same role under its old name): names a group.
  Small, weight 750, in ink, sentence case.
- `.meta`: facts about a thing (a date, a status, an id). Small, muted, tabular numbers.
- `.btn`: the one filled control on a screen ("Email me"). Beside it, `.actions` holds
  plain links (`.actions a:not(.btn)`), each a 44 px tap target.
- `DecisionBlock` (`src/components/decisions`): one decision from `src/content/decisions/<id>.md`
  (schema in `src/lib/decisions.ts`). A light question, a heavy answer (the "Chose" label is hidden by
  sight only), turned-down options struck through under a real "Turned down" label, the cost label in
  the accent colour, the figure hung in the margin from 64rem. A record link must be pinned to a commit.
  With a `quote`, the block shows a `figure.dec-quote.pq` with the double rule: in the right-hand column
  from 64rem, full width below it.
- `Tally` (`src/components/decisions`): the count bar, drawn from `src/data/records.json`. Segment widths
  are the counts; re-count with the command in the handoff before changing a number.
- `Ending` (`src/design/components`): the next thing to read on the left, then "Email me" (the page's one
  filled button) and the résumé on the right.
- `.status`: a dot and a word. Filled dot by default; `.is-building` a ring in the accent
  colour; `.is-retired` a thin muted ring and muted text.

## References

- Josh W. Comeau's site: interactive articles, a warm voice, asides.
- Lynn Fisher's archive list: grayscale images that colour on hover.
