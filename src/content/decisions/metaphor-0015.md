---
{
  "anchor": "d-m0015", "group": "proof", "order": 2,
  "project": "Metaphor mod", "record": "ADR 0015", "date": "2026-11-19", "dateShown": "19 Nov 2026", "status": "Accepted",
  "figure": { "value": "2", "label": "real bugs found and fixed" },
  "question": "A bad parse inside the game crashes it for a blind player. How are the parsers guarded?",
  "rows": [
    { "kind": "chose", "label": "Chose", "text": "**Property tests on the four parsers that run inside the game.** For any input, each must not throw, must keep its output bounded, and must fall back to a safe result. About 100 cases run in every check, and a slow suite runs 10,000." },
    { "kind": "down", "label": "Turned down", "items": ["**Coverage-guided fuzzing:** the strongest at deep binary edge cases, but it brings an instrumented build, a corpus and crash triage.", "**Another property-test library:** a better API, kept as the fallback."] },
    { "kind": "cost", "label": "The cost", "text": "The deep edge cases a fuzzer finds may stay unfound. Fuzzing comes back only on evidence: a parser bug in binary data, or a player's crash traced to parsing." },
    { "kind": "then", "label": "What happened", "text": "The first run found two real bugs in the settings parser, which runs inside the game on a file players edit. It threw on a lone surrogate instead of falling back to defaults, and it accepted malformed modes. Both are fixed, and their regression tests fail without the fixes. Four slow runs of 10,000 cases then passed.", "sourceLink": { "text": "Pull request #450", "url": "https://github.com/Sour-Dev-Home/metaphor-accessibility/pull/450" } }
  ],
  "linkText": "Read the full record",
  "recordUrl": "https://github.com/Sour-Dev-Home/metaphor-accessibility/blob/b57af153d368b098fe6a40fe149f3bc5dfff393e/docs/adr/0015-property-tests-not-fuzzing.md"
}
---
