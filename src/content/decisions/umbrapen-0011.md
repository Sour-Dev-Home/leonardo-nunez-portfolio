---
{
  "anchor": "d-u0011", "group": "keys", "order": 4,
  "project": "Umbrapen", "record": "ADR 0011", "date": "2026-12-21", "dateShown": "21 Dec 2026", "status": "Accepted",
  "figure": { "value": "2 min", "label": "until an unused code expires" },
  "question": "My iPad moves the pen on my PC over Wi-Fi. How does the PC know it is my iPad, and keep everyone else out?",
  "rows": [
    { "kind": "chose", "label": "Chose", "text": "**The Noise protocol, started from a secret in a QR code.** The code holds 256 random bits, works once and expires after two minutes. Then I press Allow on the PC, and the iPad gets a key of its own." },
    { "kind": "down", "label": "Turned down", "items": ["**TLS or DTLS with certificates:** certificates to manage.", "**A code to type:** too short to be a key without a more complicated protocol.", "**Keeping the code's secret as the key:** a photo of it would work forever."] },
    { "kind": "cost", "label": "The cost", "text": "Each side has its own small handshake code, where mistakes are easy to miss. It is tested against a published example, but no outside expert has reviewed it. Someone who sees the code in those two minutes and can also alter my network's traffic could still get in." },
    { "kind": "then", "label": "What happened", "text": "It works between my iPad and my PC. The page in Safari keeps its key in memory only, so every reload needs a new code." }
  ],
  "linkText": "Read the full record",
  "recordUrl": "https://github.com/Sour-Dev-Home/umbrapen/blob/bb15dad16afe1cef50febe44fbd69d4e6ac84625/docs/adr/0011-security-model-noise-pairing-and-limits.md"
}
---
