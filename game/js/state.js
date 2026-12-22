// state.js — the room's state machine. Every click in the browser is one
// action through applyAction; the solver in puzzles.js drives the same
// actions. A step only counts when its guards are met, so clues chain in
// the order the room means them to.

import { CLUES, ITEMS, LOCKS, PLAN, SCORES } from "./data.js";
import { checkDial, checkKeypad, checkWord } from "./puzzles.js";

export function freshState() {
  return {
    startedAt: Date.now(),
    timeLeftSec: 15 * 60,
    oil: 100,
    score: 0,
    clues: new Set(),
    items: new Set(),
    locks: { keypad: false, dial: false, wordlock: false },
    planDone: new Set(),
    decisionSeen: false,
    beamCounted: false,
    candleLit: false,
    escaped: false,
    failed: false,
    stallSec: 0,
    log: [],
  };
}

function grantClue(state, id) {
  if (state.clues.has(id)) return;
  state.clues.add(id);
  state.score += SCORES.clue;
  state.stallSec = 0;
  state.log.push(`clue: ${id}`);
}

function grantItem(state, id) {
  if (state.items.has(id)) return;
  state.items.add(id);
  state.stallSec = 0;
}

function tickPlan(state, id) {
  state.planDone.add(id);
}

function fail(state, reason) {
  return { state, events: ["fail", reason] };
}

/**
 * applyAction(state, action, arg) -> { state, events }.
 * Pure except for the Date it stamps: the same action on the same state
 * always gives the same events, which is what makes the solver honest.
 */
export function applyAction(prev, action, arg) {
  const state = {
    ...prev,
    clues: new Set(prev.clues),
    items: new Set(prev.items),
    locks: { ...prev.locks },
    planDone: new Set(prev.planDone),
    log: [...prev.log],
  };
  const ok = (extra = []) => ({ state, events: ["ok", ...extra] });

  switch (action) {
    case "look": {
      if (arg === "painting") {
        grantClue(state, "painting-windows");
        grantClue(state, "painting-boat");
        grantClue(state, "painting-gulls");
        tickPlan(state, "code");
        return ok(["painting"]);
      }
      if (arg === "rug") {
        grantItem(state, "candle");
        tickPlan(state, "candle");
        state.log.push("found candle under the rug");
        return ok(["candle"]);
      }
      if (arg === "coat") {
        grantItem(state, "torn-page");
        return ok(["torn-page"]);
      }
      if (arg === "desk") {
        grantClue(state, "desk-note");
        grantItem(state, "note");
        return ok(["desk-note"]);
      }
      if (arg === "window") {
        state.decisionSeen = true;
        return ok(["decision"]);
      }
      return ok(["looked"]);
    }

    case "count-beam": {
      if (state.beamCounted) return ok(["already"]);
      state.beamCounted = true;
      grantClue(state, "beam-count");
      state.score += SCORES.beamCounted;
      tickPlan(state, "code");
      return ok(["beam-counted"]);
    }

    case "enter-keypad": {
      if (state.locks.keypad) return ok(["already-open"]);
      if (!checkKeypad(arg)) return fail(state, LOCKS.keypad.wrong);
      state.locks.keypad = true;
      state.score += SCORES.drawer;
      tickPlan(state, "drawer");
      grantItem(state, "logbook");
      grantItem(state, "brass-key");
      return ok(["drawer-open"]);
    }

    case "read": {
      if (arg === "logbook") {
        if (!state.items.has("logbook")) return fail(state, "The drawer is still locked.");
        grantClue(state, "logbook-dial");
        grantClue(state, "logbook-daughter");
        tickPlan(state, "logbook");
        return ok(["logbook-read"]);
      }
      if (arg === "title-plate") {
        if (!state.items.has("candle")) return fail(state, "Too dark to read the little brass plate.");
        grantClue(state, "title-plate");
        tickPlan(state, "name");
        return ok(["name-learned"]);
      }
      return ok(["read"]);
    }

    case "unlock-cabinet": {
      if (state.locks.dial) return ok(["already-open"]);
      if (!state.items.has("logbook")) return fail(state, "The cabinet wants the logbook's order first.");
      const res = checkDial(arg, state.items.has("brass-key"));
      if (!res.ok) return fail(state, res.reason === "locked" ? "The keyhole wants the brass key." : LOCKS.dial.wrong);
      state.locks.dial = true;
      state.score += SCORES.cabinet;
      tickPlan(state, "cabinet");
      grantItem(state, "oil-can");
      grantClue(state, "cabinet-note");
      state.oil = Math.min(100, state.oil + 40);
      return ok(["cabinet-open"]);
    }

    case "spell-word": {
      if (state.locks.wordlock) return ok(["already-open"]);
      if (!checkWord(arg)) return fail(state, LOCKS.wordlock.wrong);
      state.locks.wordlock = true;
      return ok(["wordlock-open"]);
    }

    case "escape": {
      if (!state.locks.wordlock) return fail(state, "The door is still locked.");
      state.escaped = true;
      state.score += SCORES.escape;
      tickPlan(state, "door");
      return { state, events: ["ok", "escaped"] };
    }

    case "use-oil": {
      if (!state.items.has("oil-can")) return fail(state, "No oil to pour.");
      state.oil = 100;
      return ok(["lamp-fed"]);
    }

    default:
      return ok(["noop"]);
  }
}

export function planProgress(state) {
  return PLAN.filter((p) => state.planDone.has(p.id)).length;
}

export function itemList(state) {
  return ITEMS.filter((it) => state.items.has(it.id));
}
