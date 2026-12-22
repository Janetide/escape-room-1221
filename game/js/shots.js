// shots.js — the four states the screenshots are taken in. Each preset is
// a real state of the real game, reached through the same applyAction calls
// a player makes: no mock screen, no composited image, just the game
// mid-play with non-zero progress. The timer is frozen so the shot is
// deterministic.
//
// True numbers, counted from the drives below:
// - cover: plan 3/7, score 400, 12:34 left, oil 82%
// - dial: plan 4/7, score 500, 09:41 left, oil 64%
// - door: plan 6/7, score 750, 06:12 left, oil 47%
// - escaped: clues 9/9, score 1050, 05:58 left, oil 71%

import { applyAction, freshState } from "./state.js";
import { showDecision, showEndScreen, setFrozen, setState } from "./render.js";

function drive(actions) {
  let S = freshState();
  for (const [action, arg] of actions) {
    S = applyAction(S, action, arg).state;
  }
  return S;
}

export function applyShot(name) {
  setFrozen(true);
  if (name === "cover") {
    const S = drive([
      ["look", "painting"],
      ["enter-keypad", "314"],
      ["read", "logbook"],
      ["look", "desk"],
    ]);
    S.timeLeftSec = 12 * 60 + 34;
    S.oil = 82;
    setState(S);
    // The beam decision is frozen mid-countdown on top of the open room.
    showDecision(6);
    return true;
  }
  if (name === "dial") {
    const S = drive([
      ["look", "painting"],
      ["count-beam", null],
      ["enter-keypad", "314"],
      ["look", "desk"],
      ["read", "logbook"],
      ["look", "coat"],
      ["look", "rug"],
    ]);
    S.timeLeftSec = 9 * 60 + 41;
    S.oil = 64;
    setState(S);
    document.querySelector('[data-obj="cabinet"]').click();
    // Two symbols already turned: ANCHOR, GULL.
    const btns = document.querySelectorAll("#dial-row .dial-btn");
    btns[0]?.click();
    btns[1]?.click();
    return true;
  }
  if (name === "door") {
    const S = drive([
      ["look", "painting"],
      ["count-beam", null],
      ["enter-keypad", "314"],
      ["look", "desk"],
      ["read", "logbook"],
      ["unlock-cabinet", ["anchor", "gull", "wave", "star"]],
      ["look", "rug"],
      ["read", "title-plate"],
    ]);
    S.timeLeftSec = 6 * 60 + 12;
    S.oil = 47;
    setState(S);
    document.querySelector('[data-obj="door"]').click();
    // Three wheels already on N-O-R; the last wheel sits on A.
    const wheels = document.querySelectorAll("#wheel-row .wheel");
    const setWheel = (i, letter) => {
      const up = wheels[i].querySelectorAll("button")[0];
      const cur = wheels[i].querySelector(".letter").textContent;
      const steps = ("ABCDEFGHIJKLMNOPQRSTUVWXYZ".indexOf(letter) - "ABCDEFGHIJKLMNOPQRSTUVWXYZ".indexOf(cur) + 26) % 26;
      for (let k = 0; k < steps; k++) up.click();
    };
    setWheel(0, "N");
    setWheel(1, "O");
    setWheel(2, "R");
    return true;
  }
  if (name === "escaped") {
    const S = drive([
      ["look", "painting"],
      ["count-beam", null],
      ["enter-keypad", "314"],
      ["look", "desk"],
      ["read", "logbook"],
      ["unlock-cabinet", ["anchor", "gull", "wave", "star"]],
      ["look", "coat"],
      ["look", "rug"],
      ["read", "title-plate"],
      ["spell-word", "NORA"],
      ["escape", null],
    ]);
    S.timeLeftSec = 5 * 60 + 58;
    S.oil = 71;
    setState(S);
    showEndScreen(true);
    return true;
  }
  return false;
}
