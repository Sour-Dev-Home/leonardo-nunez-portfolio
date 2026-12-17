---
{
  "anchor": "d-s0034", "group": "cost", "order": 2,
  "project": "satisfactory-dash", "record": "ADR 0034", "date": "2026-09-26", "dateShown": "26 Sep 2026", "status": "Accepted",
  "figure": { "value": "$33", "label": "a month, for about four months" },
  "question": "The free AWS account closes on 15 March 2027, or sooner if its $139.89 of credits run out. Is it worth moving the backend there?",
  "rows": [
    { "kind": "chose", "label": "Chose", "text": "**Yes, time-boxed, with the exit rehearsed first.** ECS Fargate and RDS PostgreSQL at about $33 a month, one image that runs anywhere, and an exit runbook practised before it is needed." },
    { "kind": "down", "label": "Turned down", "items": ["**Upgrading to the paid plan.**", "**AWS-only features in the app:** no AWS SDK in the backend, plain PostgreSQL, settings from the environment."] },
    { "kind": "cost", "label": "The cost", "text": "A second way to deploy, a compose stack, has to keep working. CI boots it." },
    { "kind": "then", "label": "What happened", "text": "17 Oct 2026: the free plan refused 7 days of database backups, so RDS keeps 1. A nightly encrypted dump off AWS is the real backup; the worst case is 24 hours lost." }
  ],
  "linkText": "Read the full record",
  "recordUrl": "https://github.com/Sour-Dev-Home/satisfactory-dash/blob/afa3954fda4bbaee227d4e50af8863e15e2a18f8/docs-vault/wiki/decisions/0034-backend-on-aws.md"
}
---
