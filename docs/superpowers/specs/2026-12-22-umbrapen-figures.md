# Umbrapen's three figures

Design approved by the owner on 2026-12-22 as a mockup. Models: `src/components/umbrapen/figures/model.ts`.
Storyboards: `umbrapen.storyboard.ts`. Sources are in `Sour-Dev-Home/umbrapen` at commit 4ab4f92. No goals lists: the
approved design has none.

| Figure | The one question | Beats | Source |
|---|---|---|---|
| delay | What does delay feel like? | the PC trails; a longer delay trails further; it catches up | none: an illustration, and the caption says the delay isn't measured |
| pairing | How does one iPad, and no other, get in? | scan, prove, allow, key, draw | `docs/adr/0011`, `docs/adr/0012` |
| silence | What happens when frames stop? | touching, raised, gone | `agent/src/Core/Pen/StrokeFollower.cs` (100 ms, 250 ms) |

Reduced motion: the delay figure opens paused on the stroke at 72%; the other two change at once.
