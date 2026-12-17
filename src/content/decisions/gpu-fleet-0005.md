---
{
  "anchor": "d-0005", "group": "turns", "order": 1, "reversed": true,
  "project": "gpu-fleet", "record": "ADR 0005 → 0020", "date": "2026-11-25", "dateShown": "25 Nov 2026", "status": "Superseded",
  "figure": { "value": "$9", "label": "a month, the one fixed cost" },
  "question": "Where do jobs live, and how does a worker claim one exactly once?",
  "rows": [
    { "kind": "down", "label": "First chose", "text": "**SQLite**, with a claim in one statement. The load is under 1% of what one SQLite file handles, and the tests run offline." },
    { "kind": "chose", "label": "Then chose", "text": "**PostgreSQL, the same store everywhere.** The broker moved to Cloud Run, which runs several short-lived copies with no shared disk. The claim skips rows another worker holds, so two workers never take the same job." },
    { "kind": "down", "label": "Turned down", "items": ["**Neon:** a third vendor holding the job data.", "**Firestore:** no SQL, so the claim becomes a retry loop.", "**DynamoDB:** every call would cross clouds.", "**SQLite kept for local runs:** two stores, and the PostgreSQL behaviour untested where I work."] },
    { "kind": "cost", "label": "The cost", "text": "About $9 a month, the only part that doesn't scale to zero. The tests need a running database and take about 45 seconds." },
    { "kind": "then", "label": "What happened", "text": "The first record had named this limit and kept the store behind one interface, so the swap stayed local." }
  ],
  "linkText": "Read both records",
  "recordUrl": "https://github.com/Sour-Dev-Home/gpu-fleet/blob/237540af8fcdda29c4f45793062cce46c389dad2/docs/adr/0005-sqlite-job-store.md",
  "recordUrl2": "https://github.com/Sour-Dev-Home/gpu-fleet/blob/237540af8fcdda29c4f45793062cce46c389dad2/docs/adr/0020-postgres-job-store.md"
}
---
