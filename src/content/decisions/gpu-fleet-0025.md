---
{
  "anchor": "d-0025", "group": "keys", "order": 2,
  "project": "gpu-fleet", "record": "ADR 0025", "date": "2026-11-25", "dateShown": "25 Nov 2026", "status": "Accepted",
  "figure": { "value": "1 h", "label": "is how long a credential lives" },
  "question": "The broker runs on Google Cloud and the files are on AWS. What does it log in with?",
  "rows": [
    { "kind": "chose", "label": "Chose", "text": "**Identity federation, no stored key.** The broker's Google identity is traded for AWS credentials that last one hour and renew themselves." },
    { "kind": "down", "label": "Turned down", "items": ["**An AWS access key in a secret store:** it works, but it is a long-lived secret.", "**Keys on the workers:** revoking one means rotating every worker.", "**The broker carrying every byte:** a billed, size-limited request per transfer."] },
    { "kind": "cost", "label": "The cost", "text": "A logging gap I accepted: no S3 data events and no alert when the role is assumed." },
    { "kind": "then", "label": "What happened", "text": "26 Nov 2026: the first run. One job went end to end, and S3 refused a second upload to the same key." }
  ],
  "linkText": "Read the full record",
  "recordUrl": "https://github.com/Sour-Dev-Home/gpu-fleet/blob/237540af8fcdda29c4f45793062cce46c389dad2/docs/adr/0025-presigned-urls-and-aws-federation.md"
}
---
