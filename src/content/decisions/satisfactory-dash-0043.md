---
{
  "anchor": "d-s0043", "group": "turns", "order": 3, "reversed": true,
  "project": "satisfactory-dash", "record": "ADR 0043", "date": "2026-10-20", "dateShown": "20 Oct 2026", "status": "Accepted",
  "figure": { "value": "3", "label": "required checks replaced it" },
  "question": "My own merge gate, lanes, stood in front of every change. Was it still paying for itself?",
  "rows": [
    { "kind": "down", "label": "First chose", "text": "**lanes:** an issue queue for AI sessions, a gate on every pull request, reviewer agents and a merge queue." },
    { "kind": "chose", "label": "Then chose", "text": "**Plain CI with auto-merge.** A pull request merges itself once three required checks pass. The reviewer agents stay; the session runs them before it opens the pull request." },
    { "kind": "cost", "label": "The cost", "text": "No pull request waits for my review any more. The checks are the only gate." },
    { "kind": "then", "label": "Why", "text": "Even a dependency bump needed its own task issue." }
  ],
  "quote": { "text": "This is getting out of hand. I’ve had to manually interfere dozens of times at this point.", "by": "My note in the record, 20 Oct 2026" },
  "linkText": "Read the full record",
  "recordUrl": "https://github.com/Sour-Dev-Home/satisfactory-dash/blob/afa3954fda4bbaee227d4e50af8863e15e2a18f8/docs-vault/wiki/decisions/0043-retire-lanes.md"
}
---
