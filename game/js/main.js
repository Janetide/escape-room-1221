// main.js — the bootstrap: wire the room, run the clock, and, when the
// page is opened with ?shot=<name>, freeze the game in a screenshot state.
// One file, one job: start the game and keep time.

import { applyAction, freshState } from "./state.js";
import { initGame, getState, setState, showEndScreen, renderAll, setFrozen } from "./render.js";
import { applyShot } from "./shots.js";

const params = new URLSearchParams(location.search);
const shot = params.get("shot");

initGame();

if (shot) {
  // Screenshot mode: a frozen mid-game state, no ticking clock.
  setFrozen(true);
  applyShot(shot);
} else {
  // Live play: one second at a time, oil draining with the lamp.
  setInterval(() => {
    const S = getState();
    if (S.escaped || S.failed) return;
    const next = { ...S, timeLeftSec: S.timeLeftSec - 1, oil: Math.max(0, S.oil - 100 / 900), stallSec: S.stallSec + 1 };
    setState(next);
    if (next.timeLeftSec <= 0) {
      const failed = { ...next, failed: true };
      setState(failed);
      showEndScreen(false);
    }
  }, 1000);
}

export { applyAction, freshState, renderAll };
