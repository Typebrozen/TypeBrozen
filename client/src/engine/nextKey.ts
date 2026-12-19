import { MANGAL_KEYMAP, NUKTA_KEYMAP, MANGAL_ALTGR_SHIFT_KEYMAP } from "../layouts/mangal-keymap";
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
// Order: MAIN layer (normal + Shift) -> Right Alt -> Right Alt + Shift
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

// AltGr layers: output -> base key
function reverseMap(map: Record<string, string>): Record<string, string> {
  const result: Record<string, string> = {};
  for (const [label, out] of Object.entries(map)) {
    const c = norm(out);
    if (result[c] === undefined) result[c] = label;
  }
  return result;
}

const CHAR_TO_ALTGR_LABEL = reverseMap(NUKTA_KEYMAP);
const CHAR_TO_ALTGR_SHIFT_LABEL = reverseMap(MANGAL_ALTGR_SHIFT_KEYMAP);

function longestMatch(table: Record<string, string>, text: string): string | undefined {
  for (let n = Math.min(MAX_UNITS, text.length); n >= 1; n--) {
    const label = table[text.slice(0, n)];
    if (label !== undefined) return label;
  }
  return undefined;
}

// remainingText = word ka wo hissa jo abhi tak type nahi hua
export function getNextKeyInfo(remainingText: string | undefined): NextKeyInfo | null {
  if (!remainingText) return null;
  const text = norm(remainingText);

  const main = longestMatch(CHAR_TO_LABEL, text);
  if (main !== undefined) return { label: main, shift: isShiftedLabel(main) };

  const alt = longestMatch(CHAR_TO_ALTGR_LABEL, text);
  if (alt !== undefined) return { label: alt, shift: false, altGr: true };

  const altShift = longestMatch(CHAR_TO_ALTGR_SHIFT_LABEL, text);
  if (altShift !== undefined) return { label: altShift, shift: true, altGr: true };

  return null;
}