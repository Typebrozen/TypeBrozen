import { MANGAL_KEYMAP, NUKTA_KEYMAP } from "../layouts/mangal-keymap";
import { isShiftedLabel } from "./physicalKey";

export interface NextKeyInfo {
  label: string;
  shift: boolean;
  altGr?: boolean;
}

// ======================================================
// Inscript hint: "agla akshar kaun si key se aayega?"
//
// Kuch keys ek saath kai Unicode characters banati hain (Shift+7 = क्ष,
// Shift+5 = ज्ञ, Shift+3 = ्र ...), aur nukta wale akshar (ड़ ढ़ ...) do
// code-units me hote hain. Isliye hum "aage se sabse lamba matching sequence"
// (longest-prefix match) dhoondhte hain — 3 code-units tak.
//
// Pehle MAIN layer (normal + Shift) dekhte hain — wahi exam jaisa raasta hai
// (jaise ड़ = ड phir nukta key ']'). Right Alt (AltGr) ka hint tabhi aata hai
// jab main layer se wo akshar ban hi na sake (jaise Devanagari ank १ २ ३).
// ======================================================

const MAX_UNITS = 3;
const norm = (s: string) => s.normalize("NFC");

// Main layer: output -> label. Ek hi output kai keys se ban sakta ho
// to bina-Shift wali key ko tarjeeh.
const CHAR_TO_LABEL: Record<string, string> = {};
for (const [label, out] of Object.entries(MANGAL_KEYMAP)) {
  const c = norm(out);
  const existing = CHAR_TO_LABEL[c];
  if (existing === undefined || (isShiftedLabel(existing) && !isShiftedLabel(label))) {
    CHAR_TO_LABEL[c] = label;
  }
}

// AltGr layer (Right Alt + key): output -> base key
const CHAR_TO_ALTGR_LABEL: Record<string, string> = {};
for (const [label, out] of Object.entries(NUKTA_KEYMAP)) {
  const c = norm(out);
  if (CHAR_TO_ALTGR_LABEL[c] === undefined) CHAR_TO_ALTGR_LABEL[c] = label;
}

function longestMatch(table: Record<string, string>, text: string): string | undefined {
  for (let n = Math.min(MAX_UNITS, text.length); n >= 1; n--) {
    const label = table[text.slice(0, n)];
    if (label !== undefined) return label;
  }
  return undefined;
}

// remainingText = word ka wo hissa jo abhi tak type nahi hua
// (activeWord.slice(typed.length) — poora baaki text, sirf ek char nahi)
export function getNextKeyInfo(remainingText: string | undefined): NextKeyInfo | null {
  if (!remainingText) return null;
  const text = norm(remainingText);

  const main = longestMatch(CHAR_TO_LABEL, text);
  if (main !== undefined) return { label: main, shift: isShiftedLabel(main) };

  const alt = longestMatch(CHAR_TO_ALTGR_LABEL, text);
  if (alt !== undefined) return { label: alt, shift: false, altGr: true };

  return null;
}