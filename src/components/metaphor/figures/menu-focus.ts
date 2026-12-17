// F6, "What a menu says, and when". Sources (metaphor-accessibility a46f2960, rechecked 17 December 2026):
//  - the rule: docs/adr/0023-menus-speak-on-focus-with-repeat-and-detail-keys.md:9-17 (decided 2026-11-23 after a
//    by-ear session): on focus, the row's essentials (name, key value, position), interrupting the line before, so
//    holding a direction skims; on opening a screen or switching a tab, its name once, then the focused row. Rejected
//    options (a playback chord, queuing every focus line): :20-21
//  - OPEN ITEM SETTLED, the row's wording: ListFocus.Of builds a row as the item's text, then ", " and the position
//    "n of count" (src/Metaphor.Features.Menus/ListFocus.cs:24-25), prefixed by the screen's heading on entering it
//    (:26-29, joined by a space after . ? ! and by ", " otherwise: :44-45). The item's own text differs by screen
//    (the settings reference's example is "Tonic, 3 of 37", docs/players/reference/settings.md:249), so the drawn
//    rows ("Herbal tonic, 4 held, 1 of 12") are an invented example of the pattern.
//  - OPEN ITEM SETTLED, whether "n of total" is the default: SpokenChoices.Positions defaults to
//    PositionLevel.Always (src/Metaphor.Core/Settings/SettingChoice.cs:76-78); the choices are always, first focus
//    only, never. The first-launch setup asks full or brief speech and saves "always" or "never"
//    (src/Metaphor.Features.Menus/FirstLaunchSetup.cs:260-262).
//  - navigation lines interrupt: src/Metaphor.Core/Announcements/SpeechKind.cs:64
//  - read more is F3 (R3 on the pad); today it says "No more details" (spoken details are coming):
//    docs/players/reference/keys-and-speech.md:49, :91 (ADR 0031 amendment, issue #1575, changed F to F3)
//  - the menu repeat and where-am-I keys (ADR 0023 names R and Shift+R) are not in the players' key table, so the
//    figure leaves them out
//  - "38 UI screen classes spoken, menus in progress": the page (not drawn)
export const TOTAL = 12;
export const ROWS = [
  { name: "Herbal tonic", held: 4 },
  { name: "Smelling salts", held: 1 },
  { name: "Mint leaves", held: 6 },
  { name: "Antidote", held: 2 },
  { name: "Spring water", held: 5 },
  { name: "Lucky charm", held: 1 },
];
/** What the mod says on focusing row `i` (0-based): the row's text, then "n of total". */
export const rowLine = (i: number) => `${ROWS[i].name}, ${ROWS[i].held} held, ${i + 1} of ${TOTAL}`;

export const SKIM = { cut: [1, 2].map((i) => `${ROWS[i].name}, ${ROWS[i].held} h…`), finished: rowLine(3) };
export const DETAIL = "Cures poison for one ally.";
export const OTHER_TAB = { heading: "Key items", line: "Old map, 1 held, 1 of 3" };

export const CAPTION =
  "Every menu follows one rule: say the essentials when a row gets focus, let the next key cut the line off so holding a direction skims, say a screen's or tab's name once, and keep details for a key. The menu and its rows are invented, and the exact words differ from screen to screen. “n of total” is on by default and can be turned off. Menus are still in progress.";

export const DESC = `An invented Inventory screen, Consumables tab, ${TOTAL} rows. 1: opening it says Inventory. Consumables. ${rowLine(0)}. 2: holding Down skims: Smelling salts and Mint leaves start and are each cut by the next; only ${rowLine(3)} finishes. 3: F3 reads more: today it says No more details; once details arrive, an invented description shows how it will work. 4: switching tab says the tab's name once, then the focused row.`;

export const LIST = [
  `Open the screen: “Inventory. Consumables. ${rowLine(0)}.”`,
  `Hold Down past three rows: “${SKIM.cut[0]}” and “${SKIM.cut[1]}” start and are cut by the next; only the row you stop on finishes: “${SKIM.finished}.”`,
  `Press F3 to read more: today it says “No more details”; once details arrive, it will read the row's description, as invented here: “${DETAIL}”.`,
  `Switch tab: the tab's name once, then the focused row: “${OTHER_TAB.heading}. ${OTHER_TAB.line}.”`,
];

export const NOTE =
  "Lines interrupt rather than queue, so fast scrolling doesn't fall behind; a row speaks on focus because a playback chord would take 60 presses for a 30-row list. All names here are invented, and the words are an example of the pattern: the row's text, then “n of total”. “n of total” is on by default; the first-launch setup lets a player turn it off.";
