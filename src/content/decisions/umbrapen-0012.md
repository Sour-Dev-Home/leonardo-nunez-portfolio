---
{
  "anchor": "d-u0012", "group": "keys", "order": 5,
  "project": "Umbrapen", "record": "ADR 0012", "date": "2026-12-22", "dateShown": "22 Dec 2026", "status": "Accepted",
  "figure": { "value": "1", "label": "port, open only when it is needed" },
  "question": "A program that takes pen input from the network is a way into my PC. When may the network reach it at all?",
  "rows": [
    { "kind": "chose", "label": "Chose", "text": "**Only while an iPad needs it, on one private network.** The port opens when I click “Add iPad” and closes when the code expires, when I cancel or pause, or when the iPad has been gone for two minutes." },
    { "kind": "down", "label": "Turned down", "items": ["**Listening the whole time the program runs.**", "**Windows' own firewall pop-up:** a script I can read first allows one program, one port and the local network."] },
    { "kind": "cost", "label": "The cost", "text": "The iPad can't start a connection by itself. Until there is an installer, the firewall script has to be run once by hand, as administrator." },
    { "kind": "then", "label": "What happened", "text": "The first version closed the port on every pause, so pausing sent my own iPad away until I scanned a new code. I noticed when I used it. Now resuming opens the port again for up to two minutes, and the iPad comes back with the key it has." }
  ],
  "linkText": "Read the full record",
  "recordUrl": "https://github.com/Sour-Dev-Home/umbrapen/blob/bb15dad16afe1cef50febe44fbd69d4e6ac84625/docs/adr/0012-when-and-where-the-agent-listens.md"
}
---
