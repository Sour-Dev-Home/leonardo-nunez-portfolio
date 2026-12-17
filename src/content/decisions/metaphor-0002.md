---
{
  "anchor": "d-m0002", "group": "keys", "order": 3,
  "project": "Metaphor mod", "record": "ADR 0002", "date": "2026-11-14", "dateShown": "14 Nov 2026",
  "figure": { "value": "Stop", "label": "the moment a method needs a bypass" },
  "question": "The game ships with anti-tamper protection. How far may reverse engineering go?",
  "rows": [
    { "kind": "chose", "label": "Chose", "text": "**Only methods that leave the protection untouched.** Reading the open-source mods that already hook the game, hooking the running game as they do, opening the executable as shipped, and reading its data archives offline." },
    { "kind": "down", "label": "Turned down", "items": ["**Anti-debug plugins, unpacking protected code, extracting keys, patching the checks:** all of it bypasses the protection.", "**A debugger:** only if it works with no help. If the game resists, stop."] },
    { "kind": "cost", "label": "The cost", "text": "When a feature needs a forbidden method and there is no other route, the feature waits." },
    { "kind": "then", "label": "What happened", "text": "Every note about a finding records how it was obtained, so a reviewer can check it against the list." }
  ],
  "linkText": "Read the full record",
  "recordUrl": "https://github.com/Sour-Dev-Home/metaphor-accessibility/blob/b57af153d368b098fe6a40fe149f3bc5dfff393e/docs/adr/0002-analysis-methods-under-denuvo.md"
}
---
