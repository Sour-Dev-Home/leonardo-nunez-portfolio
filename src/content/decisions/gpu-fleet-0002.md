---
{
  "anchor": "d-0002", "group": "keys", "order": 1,
  "project": "gpu-fleet", "record": "ADR 0002", "date": "2026-11-24", "dateShown": "24 Nov 2026", "status": "Accepted",
  "figure": { "value": "0", "label": "cloud keys on any worker" },
  "question": "How do GPUs behind home routers and in notebooks get work without holding cloud keys?",
  "rows": [
    { "kind": "chose", "label": "Chose", "text": "**A small broker that workers pull from.** Workers ask for jobs over outbound HTTPS and get short-lived links to the files. They never hold AWS or Google Cloud keys." },
    { "kind": "down", "label": "Turned down", "items": ["**Workers reading the queue directly:** every worker would need AWS credentials.", "**Pushing jobs to workers:** most of them sit behind NAT and can't be reached."] },
    { "kind": "cost", "label": "The cost", "text": "The broker is a dependency every worker needs, and it can't tell a slow worker from a fast one." },
    { "kind": "then", "label": "What happened", "text": "On chapter 1, with the PC off, the laptop took 20 of 21 pieces simply because it was the worker that was ready." }
  ],
  "linkText": "Read the full record",
  "recordUrl": "https://github.com/Sour-Dev-Home/gpu-fleet/blob/237540af8fcdda29c4f45793062cce46c389dad2/docs/adr/0002-pull-based-broker.md"
}
---
