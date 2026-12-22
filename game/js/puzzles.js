// puzzles.js — the pure logic of the three locks and the solver that proves
// the room can be escaped. No DOM here: the browser UI and the Node test run
// exactly the same checks, so "PROVED ESCAPABLE" is a fact, not a slogan.

import { LOCKS } from "./data.js";

/** The keypad opens only on the painting's code: 3 windows, 1 boat, 4 gulls. */
export function checkKeypad(digits) {
  return String(digits) === LOCKS.keypad.answer;
}

/** The dial opens only on the logbook's order, and only after the brass key. */
export function checkDial(symbols, hasKey) {
  if (!hasKey) return { ok: false, reason: "locked" };
  const want = LOCKS.dial.answer;
  const ok = symbols.length === want.length && symbols.every((s, i) => s === want[i]);
  return { ok, reason: ok ? "open" : "wrong-order" };
}

/** The door opens only on the light's name, from the painting's plate. */
export function checkWord(word) {
  return String(word).toUpperCase() === LOCKS.wordlock.answer;
}

/**
 * The solver: the exact action sequence a player must take, run against the
 * same state machine the browser uses (see state.js). Each step names what
 * it does and what it unlocks, so a failure points at the step that broke.
 */
export function solveEscape(applyAction, freshState) {
  const script = [
    ["look", "painting"], // counts 3 windows, 1 boat, 4 gulls -> the code
    ["enter-keypad", "314"], // drawer opens: logbook + brass key
    ["read", "logbook"], // dial order + the daughter line
    ["unlock-cabinet", ["anchor", "gull", "wave", "star"]], // key + dial -> oil + note
    ["look", "rug"], // candle under the curled corner
    ["read", "title-plate"], // by candlelight: NORA
    ["spell-word", "NORA"], // the door answers to her name
    ["escape", null],
  ];
  let state = freshState;
  const steps = [];
  for (const [action, arg] of script) {
    const next = applyAction(state, action, arg);
    steps.push({ action, arg, ok: next.events.includes("ok") || next.events.includes("escaped") });
    state = next.state;
    if (state.escaped) break;
  }
  return { escaped: state.escaped, score: state.score, cluesFound: state.clues.size, steps };
}
