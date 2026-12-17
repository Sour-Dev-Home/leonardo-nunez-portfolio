---
{
  "anchor": "d-0078", "group": "turns", "order": 2, "reversed": true,
  "project": "gpu-fleet", "record": "ADR 0078", "date": "2026-12-04", "dateShown": "4 Dec 2026", "status": "Rejected a day later",
  "figure": { "value": "2", "label": "models, one shared mistake" },
  "question": "If two different models agree on who is speaking, can I trust the pick?",
  "rows": [
    { "kind": "down", "label": "Proposed", "text": "**Run a second model and mark each pick agreed or disputed**, so review time goes to the disputes." },
    { "kind": "chose", "label": "Rejected", "text": "**Agreement can still be wrong.** On chapter 1 both models agreed on one character and both were wrong: they had read the same text, which never listed him." },
    { "kind": "cost", "label": "The cost", "text": "Twice the calls for a signal I couldn't trust. A leading prompt was worse: with a pendant named in the prompt, a vision model confirmed it in two shots where I could see none." },
    { "kind": "then", "label": "What I kept", "text": "A second opinion counts only when it gets different evidence and a neutral question, and never sees the first answer." }
  ],
  "linkText": "Read the full record",
  "recordUrl": "https://github.com/Sour-Dev-Home/gpu-fleet/blob/237540af8fcdda29c4f45793062cce46c389dad2/docs/adr/0078-two-models-agree-or-the-reviewer-decides.md"
}
---
