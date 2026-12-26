// The figures' captions and fixed sizes, shared by the drawings, the views and the storyboards.
export const DELAY_CAPTION =
  "The rust dot is where the Pencil is. The other dot is where the PC’s pen has got to. The distance between them is what you feel as lag. The slider is an illustration. It starts at 50 ms, about what one filmed test gave for Pencil to line in Krita.";
export const PENCIL_CAPTION =
  "Press the states in any order, also while the pencil is still on its way. The places, the colours and the time it takes (0.35 seconds) are the PC window’s. Its buttons are left out.";
export const PAIRING_CAPTION = "Pairing, one step at a time.";
export const SILENCE_CAPTION = "Drag to stop the network for longer.";
/** The slider's first delay, in ms. */
export const WAIT_MS = 50;
/** The demo's still: 72% through the stroke. */
export const STILL_AT = 3400 * 0.72;
/** The two screens' viewBoxes: 4 by 3 for the iPad, 16 by 9 for the PC. */
export const IPAD = [400, 300] as const;
export const PC = [400, 225] as const;
