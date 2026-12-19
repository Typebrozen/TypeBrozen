// ======================================================================
// Remington GAIL — Unicode typing engine (pure logic, no UI)
//
// Source of truth: the official SIL "Remington GAIL" Keyman keyboard
// (remington_gail.kmn, v1.1.1), which copies Webdunia's Hindi Indic Input 3
// and APS Saral — the drivers used on CPCT / SSC exam PCs.
// https://github.com/keymanapp/keyboards  (release/r/remington_gail)
// https://help.keyman.com/keyboard/remington_gail
//
// Every key directly produces Unicode (no Kruti Dev font, no converter).
//
// Labels used here are the SAME labels physicalKey.ts produces
// (resolvePhysicalKey): "d" = plain key, "D" = Shift+d, "{" = Shift+[ ...
//
// Layers:
//   GAIL_KEYMAP          main layer (plain + Shift)  — what exams use
//   GAIL_ALTGR_KEYMAP    Right Alt / Right Alt+Shift — labels look like
//                        "AltGr+d" and "AltGr+Shift+d" (base key, not symbol)
// ======================================================================

import { CODE_TO_BASE_KEY, isShiftedLabel, resolvePhysicalKey } from "../engine/physicalKey";

// ----------------------------------------------------------------------
// MAIN LAYER (plain + Shift)  — verified key-by-key against remington_gail.kmn
// ----------------------------------------------------------------------
export const GAIL_KEYMAP: Record<string, string> = {
  // --- number row ---
  "`": "\u093c", "~": "\u0926\u094d\u092f",            // nukta | द्य
  "1": "1", "2": "2", "3": "3", "4": "4", "5": "5",
  "6": "6", "7": "7", "8": "8", "9": "9", "0": "0",
  "!": "\u0964", "@": "/", "#": "\u0903", "$": "*", "%": "-",   // । / ः * -
  "^": "\u2018", "&": "\u2019",                                 // ‘ ’
  "*": "\u0926\u094d\u0927", "(": "\u0924\u094d\u0930",         // द्ध त्र
  ")": "\u090b",                                                 // ऋ
  "-": ";", "_": ".", "=": "\u0943", "+": "\u094d",             // ; . ृ ्
  // --- QWERTY row ---
  q: "\u0941", Q: "\u092b", w: "\u0942", W: "\u0945",           // ु फ ू ॅ
  e: "\u092e", E: "\u092e\u094d", r: "\u0924", R: "\u0924\u094d",
  t: "\u091c", T: "\u091c\u094d", y: "\u0932", Y: "\u0932\u094d",
  u: "\u0928", U: "\u0928\u094d", i: "\u092a", I: "\u092a\u094d",
  o: "\u0935", O: "\u0935\u094d", p: "\u091a", P: "\u091a\u094d",
  "[": "\u0916\u094d", "{": "\u0915\u094d\u0937\u094d",         // ख् क्ष्
  "]": ",", "}": "\u0926\u094d\u0935",                           // , द्व
  "\\": "(", "|": ")",
  // --- home row ---
  a: "\u0902", A: "\u093e", s: "\u0947", S: "\u0948",           // ं ा े ै
  d: "\u0915", D: "\u0915\u094d", f: "\u093f", F: "\u0925\u094d",
  g: "\u0939", G: "\u0933", h: "\u0940", H: "\u092d\u094d",
  j: "\u0930", J: "\u0936\u094d\u0930", k: "\u093e", K: "\u091c\u094d\u091e",
  l: "\u0938", L: "\u0938\u094d", ";": "\u092f", ":": "\u0930\u0942",
  "'": "\u0936\u094d", '"': "\u0937\u094d",
  // --- bottom row ---
  z: "\u094d\u0930", Z: "\u0930\u094d",                         // ्र (after) | र् (before)
  x: "\u0917", X: "\u0917\u094d", c: "\u092c", C: "\u092c\u094d",
  v: "\u0905", V: "\u091f", b: "\u0907", B: "\u0920",
  n: "\u0926", N: "\u091b", m: "\u0909", M: "\u0921",
  ",": "\u090f", "<": "\u0922", ".": "\u0923\u094d", ">": "\u091d",
  "/": "\u0927\u094d", "?": "\u0918\u094d",
};

// ----------------------------------------------------------------------
// ALTGR LAYER (Right Alt + key) — keyed by the BASE physical key
// ----------------------------------------------------------------------
const ALTGR_PLAIN: Record<string, string> = {
  "`": "\u200c",                                   // ZWNJ
  "1": "\u0967", "2": "\u0968", "3": "\u0969", "4": "\u096a", "5": "\u096b",
  "6": "\u096c", "7": "\u096d", "8": "\u096e", "9": "\u096f", "0": "\u0966", // १ २ ३ ४ ५ ६ ७ ८ ९ ०
  "-": "\u091e", "=": "+",                         // ञ +
  q: "\u092b\u094d", w: "\u0944", e: "\u0947\u0902", r: "\u0924\u094d\u0924",
  t: "\u091c\u094d\u0930", y: "\u0926\u094d\u0926", u: "\u095e", i: "\u092b",
  o: "\u0935\u094d\u0928", p: "\u0936",            // फ् ॄ ें त्त ज्र द्द फ़ फ व्न श
  "[": "\u0916", "]": "\u0926\u094d\u0927", "\\": "\u093d",   // ख द्ध ऽ
  a: "\u0939\u094d\u0923", s: "\u092d", d: "\u0927", f: "\u092f\u094d",
  g: "\u0918", h: "\u0940\u0902", j: "\u0930\u094d\u200d", k: "\u094d\u092f",
  l: "\u0938\u094d\u0924\u094d\u0930", ";": ";", "'": "\u0936",
  z: "\u094b", x: "\u0926\u094d\u0930", c: "\u095c", v: "\u091f\u094d",
  b: "\u0908", n: "\u0923", m: "\u090a", ",": "\u0901", ".": ".", "/": "/",
};

const ALTGR_SHIFT: Record<string, string> = {
  "`": "\u200d",                                   // ZWJ
  "1": "\u0919", "2": "\u0918", "3": "\u0939\u094d\u0928", "4": "\u0939\u094d\u092f",
  "5": "%", "6": "\u0939\u094d\u092e", "7": "\u00f7", "8": "\u00d7",
  "9": "\u0926\u094d\u0917", "0": "!",             // ङ घ ह्न ह्य % ह्म ÷ × द्ग !
  "-": "\u091e\u094d", "=": "=",
  q: "\u091d\u094d\u0930", w: "\u0960", e: "\u0948\u0902", r: "\u0924\u094d\u0924\u094d",
  t: "\u0924\u094d\u0930\u094d", y: "\u0926\u094d\u092d", u: "\u0928\u094d\u0928",
  i: "\u092a\u094d\u0930", o: "\u0935\u094d\u0930", p: "\u095d",
  "[": "\u0915\u094d\u0937", "]": "\u0926\u094d\u092c", "\\": "\u0950",
  a: "\u0959", s: "\u0937\u094d\u091f", d: "\u0937\u094d\u0920", f: "\u0925",
  g: "\u0917\u094d\u0930", h: "\u091e\u094d\u091a", j: "\u0936\u094d",
  k: "\u091c\u094d\u091e\u094d", l: "\u0938\u094d\u0930",
  ";": "\u091e\u094d\u091c", "'": "\u0937",
  z: "\u094c", x: "\u095a", c: "\u095b", v: "\u091f\u094d\u091f",
  b: "\u0908\u0902", n: "\u0926\u094d\u092e", m: "\u0921\u094d\u0921",
  ",": "\u0922\u094d\u0922", ".": "\u091d\u094d", "/": "?",
};

export const GAIL_ALTGR_KEYMAP: Record<string, string> = {};
for (const [k, v] of Object.entries(ALTGR_PLAIN)) GAIL_ALTGR_KEYMAP["AltGr+" + k] = v;
for (const [k, v] of Object.entries(ALTGR_SHIFT)) GAIL_ALTGR_KEYMAP["AltGr+Shift+" + k] = v;

// ----------------------------------------------------------------------
// Key resolving (Right Alt aware) — use this instead of resolvePhysicalKey
// for GAIL so AltGr keys work.
// ----------------------------------------------------------------------
export function resolveGailKey(e: { code: string; shiftKey: boolean; altKey: boolean }): string | null {
  if (e.altKey) {
    const base = CODE_TO_BASE_KEY[e.code];
    if (!base) return null;
    const label = (e.shiftKey ? "AltGr+Shift+" : "AltGr+") + base;
    return label in GAIL_ALTGR_KEYMAP ? label : null;
  }
  const label = resolvePhysicalKey(e);
  return label && label in GAIL_KEYMAP ? label : null;
}

/** For the on-screen keyboard: which physical key, and which modifiers. */
export function gailLabelInfo(label: string): { key: string; shift: boolean; altGr: boolean } {
  if (label.startsWith("AltGr+Shift+")) return { key: label.slice(12), shift: true, altGr: true };
  if (label.startsWith("AltGr+")) return { key: label.slice(6), shift: false, altGr: true };
  return { key: label, shift: isShiftedLabel(label), altGr: false };
}

// ----------------------------------------------------------------------
// Typing rules
// ----------------------------------------------------------------------
const HALANT = "\u094d";
const ZWJ = "\u200d";
const NUKTA_FROM = [0x928, 0x930, 0x933, 0x915, 0x916, 0x917, 0x91c, 0x921, 0x922, 0x92b, 0x92f];
const NUKTA_TO   = [0x929, 0x931, 0x934, 0x958, 0x959, 0x95a, 0x95b, 0x95c, 0x95d, 0x95e, 0x95f];

// After these characters (or at the start of a word = after a space),
// Shift+3 types a normal ":" instead of the visarga ः  (official driver rule).
const COLON_CONTEXT = "1234567890;,()/*-\u2018\u2019\u201c\u201d\u00f7\u00d7!* ";

// context rules: [last char of typed, key label, replacement of that last char]
const CONTEXT_RULES: Array<[string, string, string]> = [
  ["\u0905", "k", "\u0906"], ["\u0905", "A", "\u0906"],     // अ+ा = आ
  ["\u0906", "W", "\u0911"],                                  // आ+ॅ = ऑ
  ["\u0906", "s", "\u0913"], ["\u0906", "S", "\u0914"],     // ओ औ
  ["\u0907", "Z", "\u0908"],                                  // ई
  ["\u0909", "q", "\u090a"],                                  // ऊ
  ["\u090f", "W", "\u090d"], ["\u090f", "s", "\u0910"],     // ऍ ऐ
  ["\u093e", "W", "\u0949"],                                  // ॉ
  ["\u093e", "s", "\u094b"], ["\u093e", "S", "\u094c"],     // ो ौ
  ["\u0949", "a", "\u093e\u0901"],                            // ॉ+a = ाँ
  ["\u0945", "a", "\u0901"], ["\u0945", "A", "\u0901"],     // ँ
  ["\u0902", "W", "\u0901"],
  ["\u0964", "!", "\u0965"],                                  // ॥
  ["\u0943", "=", "\u0944"],                                  // ॄ
  ["\u2018", "^", "\u201c"], ["\u2019", "&", "\u201d"],     // “ ”
];

/** Apply ONE key press to the typed text, exactly like the real driver. */
function rawApply(typed: string, label: string): string {
  // AltGr layers: plain output, no context rules
  const alt = GAIL_ALTGR_KEYMAP[label];
  if (alt !== undefined) return typed + alt;

  const out = GAIL_KEYMAP[label];
  if (out === undefined) return typed;

  // letter + halant (+ ZWJ) + (k | A)  ->  letter (full form)    e.g. ख् + k = ख
  if (label === "k" || label === "A") {
    if (typed.endsWith(HALANT)) {
      const prev = typed.charCodeAt(typed.length - 2);
      if (prev >= 0x904 && prev <= 0x939) return typed.slice(0, -1);
    }
    if (typed.endsWith(HALANT + ZWJ)) {
      const prev = typed.charCodeAt(typed.length - 3);
      if (prev >= 0x904 && prev <= 0x939) return typed.slice(0, -2);
    }
  }
  // consonant + nukta key -> precomposed nukta letter            e.g. ड + ` = ड़
  if (label === "`" && typed.length > 0) {
    const i = NUKTA_FROM.indexOf(typed.charCodeAt(typed.length - 1));
    if (i >= 0) return typed.slice(0, -1) + String.fromCharCode(NUKTA_TO[i]);
  }
  // Shift+3: ":" after digits / punctuation / space, otherwise visarga ः
  if (label === "#" && (typed.length === 0 || COLON_CONTEXT.includes(typed[typed.length - 1]))) {
    return typed + ":";
  }
  if (typed.length > 0) {
    const last = typed[typed.length - 1];
    for (const [ctx, key, rep] of CONTEXT_RULES) {
      if (last === ctx && key === label) {
        return typed.slice(0, -1) + rep;
      }
    }
  }
  return typed + out;
}

// Typewriter order: ि vyanjan se pehle, reph vyanjan ke baad
export const PENDING_I = "\uE000";
const CONS = "[\\u0915-\\u0939\\u0958-\\u095F]\\u093C?";
const CLUSTER = `(?:${CONS}\\u094D\\u200D?)*${CONS}`;
const MATRAS = "[\\u093E-\\u094C\\u0901-\\u0903]*";
const SYLLABLE_END = new RegExp(`${CLUSTER}${MATRAS}$`);

export function gailApply(typed: string, label: string): string {
  const out = GAIL_ALTGR_KEYMAP[label] ?? GAIL_KEYMAP[label];
  if (out === undefined) return typed;
  if (label === "f") return typed + PENDING_I;
  if (label === "Z" && !typed.endsWith("\u0907")) {
    const m = typed.match(SYLLABLE_END);
    if (m) return typed.slice(0, m.index) + "\u0930\u094D" + m[0];
  }
  if (typed.endsWith("\u093F")) {
    const body = typed.slice(0, -1);
    if (out === "\u094D\u0930" || out === "\u093C") return body + out + "\u093F";
    if (out === "\u094D") {
      return body.replace(new RegExp(`(${CLUSTER})$`), PENDING_I + "$1") + out;
    }
  }
  const next = rawApply(typed, label);
  const at = next.lastIndexOf(PENDING_I);
  if (at < 0) return next;
  const rest = next.slice(at + 1);
  return new RegExp(`${CONS}$`).test(rest) ? next.slice(0, at) + rest + "\u093F" : next;
}

const norm = (s: string) => s.normalize("NFC");

function isViable(state: string, target: string): boolean {
  const n = norm(state);
  const variants: Array<[string, number]> = [[target, target.length]];
  for (let i = target.indexOf("\u0930\u094D"); i >= 0; i = target.indexOf("\u0930\u094D", i + 1)) {
    const v = target.slice(0, i) + target.slice(i + 2);
    const m = v.slice(i).match(new RegExp(`^${CLUSTER}${MATRAS}`));
    if (m) variants.push([v, i + m[0].length]);
  }
  return variants.some(([v, limit]) => {
    const at = n.indexOf(PENDING_I);
    if (at < 0) {
      return n.length <= limit && (v.startsWith(n) || (n.length > 0 && v.startsWith(n.slice(0, -1))));
    }
    const before = n.slice(0, at);
    const rest = n.slice(at + 1);
    if (!v.startsWith(before)) return false;
    const m = v.slice(before.length).match(new RegExp(`^(${CLUSTER})\\u093F`));
    return !!m && (m[1].startsWith(rest) || m[1].startsWith(rest.slice(0, -1)));
  });
}

// 'k' is preferred over 'A' for ा (home-row key, what real typists use)
const MAIN_LABELS = ["k", ...Object.keys(GAIL_KEYMAP).filter((l) => l !== "k")];
const ALTGR_LABELS = Object.keys(GAIL_ALTGR_KEYMAP);

function search(T: string, typed: string, labels: string[]): string[] | null {
  let frontier: Array<{ s: string; keys: string[] }> = [{ s: typed, keys: [] }];
  const seen = new Set<string>([typed]);
  for (let depth = 0; depth < 14 && frontier.length; depth++) {
    const next: typeof frontier = [];
    for (const { s, keys } of frontier) {
      for (const lab of labels) {
        const ns = gailApply(s, lab);
        if (ns === s || seen.has(ns) || !isViable(ns, T)) continue;
        seen.add(ns);
        const nk = [...keys, lab];
        if (norm(ns) === T) return nk;
        next.push({ s: ns, keys: nk });
      }
    }
    frontier = next;
  }
  return null;
}

/**
 * Shortest key sequence that turns `typed` into `target`.
 * Returns [] if already equal, null if impossible.
 *
 * The main layer (plain + Shift, what exam PCs have) is always tried first.
 * AltGr keys are used only when allowAltGr is true AND the main layer cannot
 * type the word (e.g. ङ ञ ! ? % + =).
 */
export function gailPlan(target: string, typed = "", allowAltGr = false): string[] | null {
  const T = norm(target);
  if (norm(typed) === T) return [];
  if (!isViable(typed, T)) return null;
  const main = search(T, typed, MAIN_LABELS);
  if (main || !allowAltGr) return main;
  return search(T, typed, [...MAIN_LABELS, ...ALTGR_LABELS]);
}

/** True if what the user typed so far still can become `target`. */
export function gailOnTrack(typed: string, target: string): boolean {
  return isViable(typed, norm(target));
}