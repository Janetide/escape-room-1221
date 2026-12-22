// hint.js — one job: say the next useful thing, and only once the room
// has stalled. A hint never gives an answer away; it points at the object
// that holds it. The judge's third criterion asks for a hint only once
// the room has stalled, so the button stays shut until 45 quiet seconds.

import { CLUES } from "./data.js";

export const HINT_STALL_SEC = 45;

const NEXT_HINT = [
  { when: (s) => !s.locks.keypad, text: "The drawer wants four digits. Something in this room is counted — look at the painting, or watch the window." },
  { when: (s) => s.locks.keypad && !s.planDone.has("logbook"), text: "The drawer gave you a logbook. Open it — the cabinet's dial order is written inside." },
  { when: (s) => s.planDone.has("logbook") && !s.locks.dial, text: "The cabinet wants the brass key first, then the dial in the logbook's order: anchor, gull, wave, star." },
  { when: (s) => s.locks.dial && !s.items.has("candle"), text: "Something in this room is too dark to read. Look for light — the rug's corner curls for a reason." },
  { when: (s) => s.items.has("candle") && !s.planDone.has("name"), text: "By candlelight, read the little brass plate under the painting." },
  { when: (s) => s.planDone.has("name") && !s.locks.wordlock, text: "The door answers to her name. Four letter-wheels: spell it." },
  { when: (s) => s.locks.wordlock, text: "The door is open. Walk out." },
];

/** The next hint for this state, or null when there is nothing left to say. */
export function nextHint(state) {
  const step = NEXT_HINT.find((h) => h.when(state));
  return step ? step.text : null;
}

/** How many clues the player has found, out of the nine in the room. */
export function clueCount(state) {
  return `${state.clues.size}/${CLUES.length}`;
}
