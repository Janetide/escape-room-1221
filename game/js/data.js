// data.js — every fact, clue, lock and line of dialogue in The Keeper's Lantern.
// One file, one job: the game's content. The logic that reads it lives in
// puzzles.js (checks), state.js (progression) and render.js (display).

export const GAME = {
  title: "THE KEEPER'S LANTERN",
  subtitle: "An escape room where the light itself is the key",
  hook: "The lighthouse beam blinks the code — but only if you count it.",
  keeper: "ELIAS MARLOWE",
  keeperRole: "Keeper of Marrow Light, 1897",
  keeperLine: "The light never lies. Count what it shows you.",
  timeLimitSec: 15 * 60,
  // The quantified footer: every number here is real and counted in code.
  // 3 locks, 9 clues, 12 interactive objects, 1 door.
  footer: "3 LOCKS · 9 CLUES · 12 OBJECTS · 1 DOOR · PROVED ESCAPABLE",
};

// The 12 interactive objects in the room, in the order they appear in the scene.
export const OBJECTS = [
  { id: "painting", name: "Painting", hint: "A lighthouse over a grey sea. Something about it feels counted." },
  { id: "clock", name: "Wall Clock", hint: "Stopped at 4:17 — the night the light went dark." },
  { id: "window", name: "Storm Window", hint: "Rain hammers the glass. The beam sweeps past, again and again." },
  { id: "bookshelf", name: "Bookshelf", hint: "Salt-swollen books. One spine reads: The Gulls of Marrow Bay." },
  { id: "charts", name: "Wall Charts", hint: "Tide tables and a hand-drawn coast. The east wing is crossed out." },
  { id: "coat", name: "Oilskin Coat", hint: "Heavy with rain. Something crinkles in the pocket." },
  { id: "telescope", name: "Brass Telescope", hint: "Pointed at the lamp. The beam sweeps every eight seconds." },
  { id: "cat", name: "Mackerel the Cat", hint: "Asleep on the rug. She has escaped this room a hundred times." },
  { id: "rug", name: "Worn Rug", hint: "One corner curls up, as if it has been lifted often." },
  { id: "desk", name: "Desk Drawer", hint: "A four-digit keypad. The brass is worn smooth by thumbs." },
  { id: "cabinet", name: "Brass Cabinet", hint: "A keyhole, and a dial of four symbols: anchor, gull, wave, star." },
  { id: "door", name: "The Door", hint: "Four letter-wheels and a brass plate: the only way out." },
];

// The 9 clues. Each is found exactly once, by doing the thing it names.
export const CLUES = [
  { id: "painting-windows", text: "The painting's lighthouse has 3 lit windows.", points: 50 },
  { id: "painting-boat", text: "One boat rides below the lighthouse in the painting.", points: 50 },
  { id: "painting-gulls", text: "Four gulls circle the painting's lamp.", points: 50 },
  { id: "beam-count", text: "The beam flashes 3 — 1 — 4. The same numbers, twice.", points: 50 },
  { id: "desk-note", text: "Desk note: “The beam never lies. Count the flashes.”", points: 50 },
  { id: "logbook-dial", text: "Logbook: anchor first, then gull, then wave, then star.", points: 50 },
  { id: "logbook-daughter", text: "Logbook: “She named the light after her daughter.”", points: 50 },
  { id: "cabinet-note", text: "Cabinet note: “The door answers to her name.”", points: 50 },
  { id: "title-plate", text: "The painting's plate, by candlelight: “Nora's Light, 1897.”", points: 50 },
];

// The 3 locks. Each lock's answer is earned from clues, never guessed blind.
export const LOCKS = {
  keypad: {
    id: "keypad",
    name: "Desk Drawer Keypad",
    kind: "digits",
    answer: "314", // 3 lit windows, 1 boat, 4 gulls — the painting, in plain sight
    wrong: "The drawer stays shut. The painting knows more than it lets on.",
  },
  dial: {
    id: "dial",
    name: "Cabinet Dial",
    kind: "symbols",
    symbols: ["anchor", "gull", "wave", "star"],
    answer: ["anchor", "gull", "wave", "star"], // the logbook's order
    needsKey: true, // the brass key must turn the keyhole first
    wrong: "The dial spins back. The logbook gave the order — read it again.",
  },
  wordlock: {
    id: "wordlock",
    name: "Door Word Lock",
    kind: "letters",
    answer: "NORA", // the light's name, on the painting's plate
    wrong: "The wheels click back. The door answers to her name.",
  },
};

// The 6 things the inventory can hold, as round medallions along the bottom.
export const ITEMS = [
  { id: "note", name: "Beam Note", short: "NOTE" },
  { id: "logbook", name: "Logbook", short: "BOOK" },
  { id: "brass-key", name: "Brass Key", short: "KEY" },
  { id: "oil-can", name: "Oil Can", short: "OIL" },
  { id: "candle", name: "Candle", short: "FLAME" },
  { id: "torn-page", name: "Torn Page", short: "PAGE" },
];

// The escape plan: 7 steps, ticked off as the player does them.
export const PLAN = [
  { id: "code", text: "Find the drawer code" },
  { id: "drawer", text: "Open the desk drawer" },
  { id: "logbook", text: "Read the logbook" },
  { id: "cabinet", text: "Unlock the cabinet" },
  { id: "candle", text: "Find light for the dark" },
  { id: "name", text: "Learn the light's name" },
  { id: "door", text: "Open the door and escape" },
];

export const SCORES = {
  clue: 50,
  drawer: 100,
  cabinet: 150,
  beamCounted: 50,
  escape: 300,
};

export const LOGBOOK_TEXT = [
  "12 March — The east wing is gone. The sea took it in the night, and the",
  "clock stopped at 4:17 when the light went dark. I wind it no more.",
  "",
  "The cabinet keeps my oil and my papers. It opens to the key, then to",
  "the order the sea taught me: anchor first, then the gull that cried at",
  "dawn, then the wave that took the east wing, then the star that guided",
  "her home.",
  "",
  "She named the light after her daughter. I never wrote the name down",
  "anywhere but on the painting's plate — it is the only place it belongs.",
];

export const DIALOGUE = {
  intro: "Rain. A locked door. A lamp that will not stay lit. The keeper left in a hurry — find what he left behind.",
  keeper: "The light never lies. Count what it shows you.",
  stall: "The room has gone quiet. Look at what you have not touched yet.",
};
