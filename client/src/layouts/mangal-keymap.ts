// ======================================================
// Mangal Inscript Keymap — Physical key -> Unicode char
//
// SOURCE OF TRUTH: Microsoft's official "Devanagari - INSCRIPT" keyboard
// driver (KBDINDEV.DLL, KeyboardID 00000439), read from its Keyman port
// (keymanapp/keyboards -> release/basic/basic_kbdindev). Every entry below
// was generated from that file and compared automatically — this is the
// real layout Windows ships and exam-center PCs use for Mangal/Unicode Hindi.
//
// FIXES (Dec 2026):
//  1. Number row: plain 1..0 type LATIN digits (1 2 3 ...). Pehle yahan
//     Devanagari digits (१ २ ३) the aur Latin digits ke liye AltGr rakha tha —
//     asli layout me ulta hai: Devanagari digits AltGr + digit se bante hain.
//  2. AltGr (Right Alt) layer pehle bana hua tha (AltGr+z = ज़, AltGr+h = फ़ ...
//     ye keys asli layout me hain hi nahi). Ab poori official AltGr layer hai.
//
// Layers:
//   MANGAL_KEYMAP                main layer (plain + Shift), keys = "q", "Q", "{" ...
//   NUKTA_KEYMAP                 Right Alt + key        (keyed by the BASE key, e.g. "[")
//   MANGAL_ALTGR_SHIFT_KEYMAP    Right Alt + Shift + key (keyed by the BASE key)
//
// (NUKTA_KEYMAP naam purane code ke liye rakha hai — ab isme poori AltGr layer hai.)
//
// Note: nukta letters (ड़ ढ़ फ़ ज़ ...) asli layout me aise bante hain:
//   akshar + "]"  (nukta key)  — jaise ड़ = ड ( [ ) phir ़ ( ] ).
//   AltGr se bhi bante hain (AltGr+[ = ड़, AltGr+Shift+[ = ढ़ ...).
// ======================================================

export const MANGAL_KEYMAP: Record<string, string> = {
  // --- number row (plain = Latin digits, Shift = conjuncts / signs) ---
  "`": "\u094a", "~": "\u0912", "1": "\u0031", "!": "\u090d", "2": "\u0032", "@": "\u0945",
  "3": "\u0033", "#": "\u094d\u0930", "4": "\u0034", "$": "\u0930\u094d", "5": "\u0035",
  "%": "\u091c\u094d\u091e", "6": "\u0036", "^": "\u0924\u094d\u0930", "7": "\u0037",
  "&": "\u0915\u094d\u0937", "8": "\u0038", "*": "\u0936\u094d\u0930", "9": "\u0039",
  "(": "\u0028", "0": "\u0030", ")": "\u0029", "-": "\u002d", "_": "\u0903", "=": "\u0943",
  "+": "\u090b",
  // --- QWERTY row ---
  "q": "\u094c", "Q": "\u0914", "w": "\u0948", "W": "\u0910", "e": "\u093e", "E": "\u0906",
  "r": "\u0940", "R": "\u0908", "t": "\u0942", "T": "\u090a", "y": "\u092c", "Y": "\u092d",
  "u": "\u0939", "U": "\u0919", "i": "\u0917", "I": "\u0918", "o": "\u0926", "O": "\u0927",
  "p": "\u091c", "P": "\u091d", "[": "\u0921", "{": "\u0922", "]": "\u093c", "}": "\u091e",
  "\\": "\u0949", "|": "\u0911",
  // --- home row ---
  "a": "\u094b", "A": "\u0913", "s": "\u0947", "S": "\u090f", "d": "\u094d", "D": "\u0905",
  "f": "\u093f", "F": "\u0907", "g": "\u0941", "G": "\u0909", "h": "\u092a", "H": "\u092b",
  "j": "\u0930", "J": "\u0931", "k": "\u0915", "K": "\u0916", "l": "\u0924", "L": "\u0925",
  ";": "\u091a", ":": "\u091b", "'": "\u091f", "\"": "\u0920",
  // --- bottom row ---
  "z": "\u0946", "Z": "\u090e", "x": "\u0902", "X": "\u0901", "c": "\u092e", "C": "\u0923",
  "v": "\u0928", "V": "\u0929", "b": "\u0935", "B": "\u0934", "n": "\u0932", "N": "\u0933",
  "m": "\u0938", "M": "\u0936", ",": "\u002c", "<": "\u0937", ".": "\u002e", ">": "\u0964",
  "/": "\u092f", "?": "\u095f",
};

// Right Alt + key  (key = base physical key)
export const NUKTA_KEYMAP: Record<string, string> = {
  "0": "\u0966", "1": "\u0967", "2": "\u0968", "3": "\u0969", "4": "\u096a", "5": "\u096b",
  "6": "\u096c", "7": "\u096d", "8": "\u096e", "9": "\u096f", "c": "\u0954", "d": "\u0952",
  "f": "\u0962", "i": "\u095a", "k": "\u0958", "p": "\u095b", "r": "\u0963", "z": "\u0953",
  ";": "\u0952", "=": "\u0944", ",": "\u0970", ".": "\u0965", "[": "\u095c",
};

// Right Alt + Shift + key  (key = base physical key)
export const MANGAL_ALTGR_SHIFT_KEYMAP: Record<string, string> = {
  "e": "\u0951", "f": "\u090c", "h": "\u095e", "k": "\u0959", "r": "\u0961", "x": "\u0950",
  "=": "\u0960", ".": "\u093d", "[": "\u095d", "'": "\u0951",
};