---
{
  "anchor": "d-0104", "group": "proof", "order": 1,
  "project": "gpu-fleet", "record": "ADR 0104", "date": "2026-12-10", "dateShown": "10 Dec 2026", "status": "Accepted",
  "figure": { "value": "75%", "label": "of hand-checked action events caught" },
  "question": "The local model caught 56% of the action events I checked by hand. Which model writes the descriptions?",
  "rows": [
    { "kind": "chose", "label": "Chose", "text": "**Sonnet, through Claude Code on my own subscription.** One isolated call per shot. In the same blind comparison it caught 75%; Haiku 67%, Opus 83%." },
    { "kind": "down", "label": "Turned down", "items": ["**The local model:** free and private, but 56%.", "**Opus:** 83%, but its limits don't allow a chapter a day.", "**A metered API:** about $2 to $4 a chapter; I ruled out metered spend.", "**Several shots per call:** content leaked between neighbouring shots."] },
    { "kind": "cost", "label": "The cost", "text": "About 8 points of recall against Opus. And frames of the game leave my machines, 1,558 in the first measured run, which amends a rule I set in November." },
    { "kind": "then", "label": "What happened", "text": "On the validation scene the shipped step caught 79% of 86 events. On the action subset it caught 73%, short of the 78% I set, and I haven't closed the gap." }
  ],
  "linkText": "Read the full record",
  "recordUrl": "https://github.com/Sour-Dev-Home/gpu-fleet/blob/237540af8fcdda29c4f45793062cce46c389dad2/docs/adr/0104-shot-descriptions-by-sonnet-through-claude-code.md"
}
---
