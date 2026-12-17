---
{
  "anchor": "d-0024", "group": "cost", "order": 1,
  "project": "gpu-fleet", "record": "ADR 0024", "date": "2026-11-25", "dateShown": "25 Nov 2026", "status": "Accepted",
  "figure": { "value": "$20", "label": "a month, then the door shuts" },
  "question": "A budget alert only sends an email. What actually stops the spending?",
  "rows": [
    { "kind": "chose", "label": "Chose", "text": "**A kill switch.** When spending reaches 100% of a $20 monthly budget, a private service removes public access from the broker. It is one reversible change, and a reviewed `terraform apply` restores it." },
    { "kind": "down", "label": "Turned down", "items": ["**Disabling billing:** stops everything and is hard to reverse.", "**Scaling the broker to zero:** requests that reach it are still billed.", "**A cloud function with its build chain:** three more services to secure for 100 lines of code."] },
    { "kind": "cost", "label": "The cost", "text": "Budget data lags by hours, so the switch caps the damage but does not stop the first dollar. The database, about $9 a month, keeps running." },
    { "kind": "then", "label": "What happened", "text": "26 Nov 2026: drilled with a real billing notification. The switch fired 33 seconds later; the public address refused requests after about two minutes." }
  ],
  "linkText": "Read the full record",
  "recordUrl": "https://github.com/Sour-Dev-Home/gpu-fleet/blob/237540af8fcdda29c4f45793062cce46c389dad2/docs/adr/0024-budget-kill-switch.md"
}
---
