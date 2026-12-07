// ======================================================
// Uni2Kru — Unicode to Krutidev Converter (reverse direction)
// Inverted from the same authoritative kru2uni mapping list,
// with structural reordering (reph, chhoti-i) reversed.
//
// Goal of this file: produce the Krutidev text a REAL typist would type,
// key for key — so that typing it the real way is marked correct.
//
// NOTE: unlike kru2uni.ts, this file needed no fix. Its
// extractRephMarkers()/repositionChhotiI() functions already
// walk back through full halant-joined conjunct chains (not
// just single characters), which is the piece that was
// missing on the forward (Krutidev -> Unicode) side.
//
// FIXES (Dec 2026, checked against two independent Kruti Dev converters):
//  1. nukta + chhoti-i: ज़ि / फ़ि / क़ि ab "ft+" / "fQ+" / "fd+" bante hain
//     (ि PEHLE, phir akshar, phir nukta). Pehle "tf+" banta tha — real typist
//     "ft+" type karta, aur sahi type karne par bhi word galat ginta tha.
//  2. Aadhe akshar ख् ण् ध् ke apne keys the hi nahi ('[' '.' '/'), isliye
//     ध्यान / मुख्य / पुण्य jaise words "/k~;" jaise lambe raaste se bante the.
//     Ab "/;" "[;" ".;" — jaise real typist karta hai.
//  3. ह् ka asli half-form 'º' (Alt+0186) — ब्रह्म / ब्राह्मण ke liye.
//  4. ऩ ऱ (u+ / j+) pehle Unicode ke Unicode hi reh jate the (type nahi ho sakte).
//  5. Devanagari ank ०-९ ab Kruti glyphs (å ƒ „ … † ‡ ˆ ‰ Š ‹) bante hain.
//  6. Punctuation: ; : – — = { } ab sahi Kruti key banate hain (pehle ';' type
//     karne par य aata tha, ':' par रू). Seedhe " aur ' ko ‘ ’ “ ” bana diya jata hai.
//  7. Reph + nukta / ॉ wale syllable bhi sahi order me.
//  8. isKrutiTypeable(): kya word ke saare characters kisi key ya Alt-code se type ho sakte hain.
// ======================================================

import { CHAR_TO_ALT_CODE } from './krutidev-altcodes';

const k2u: [string, string][] = [
  ['d+', '\u0958'], ['[+k', '\u0959'], ['[+', '\u0959\u094d'],
  ['x+', '\u095a'], ['t+', '\u095b'],
  ['M+', '\u095c'], ['<+', '\u095d'],
  ['{k', '\u0915\u094d\u0937'], ['{', '\u0915\u094d\u0937\u094d'],
  ['=', '\u0924\u094d\u0930'],
  ['|', '\u0926\u094d\u092f'], ['K', '\u091c\u094d\u091e'], ['}', '\u0926\u094d\u0935'], ['J', '\u0936\u094d\u0930'],
  // consonant + ्र ab wahi keys se bante hain jo students asal me type karte hain.
  // प्र=iz, क्र=dz, द्र=nz, फ्र=Qz, ग्र=xz  (z key = ्र)
  // ट्र ड्र छ्र ठ्र ढ्र ke liye 'ª' (Alt+0170) hi asli tarika hai.
  ['dz', '\u0915\u094d\u0930'], ['Qz', '\u092b\u094d\u0930'],
  ['nz', '\u0926\u094d\u0930'], ['iz', '\u092a\u094d\u0930'], ['xz', '\u0917\u094d\u0930'],
  ['V\u00aa', '\u091f\u094d\u0930'], ['M\u00aa', '\u0921\u094d\u0930'], ['N\u00aa', '\u091b\u094d\u0930'],
  ['B\u00aa', '\u0920\u094d\u0930'], ['<\u00aa\u00aa', '\u0922\u094d\u0930'],
  [')', '\u0926\u094d\u0927'],   // द्ध ka apna key hai: Shift+0
  ['#', '\u0930\u0941'], [':', '\u0930\u0942'],
  ['vks', '\u0913'], ['vkS', '\u0914'], ['vk', '\u0906'], ['v', '\u0905'],
  ['bZ', '\u0908'], ['b', '\u0907'],
  ['m', '\u0909'], ['\u00c5', '\u090a'], [',s', '\u0910'], [',', '\u090f'], ['_', '\u090b'],
  ['d', '\u0915'], ['[k', '\u0916'], ['x', '\u0917'], ['?k', '\u0918'], ['\u00b3', '\u0919'],
  ['p', '\u091a'], ['N', '\u091b'], ['t', '\u091c'], ['>', '\u091d'], ['\u00a5', '\u091e'],
  ['V', '\u091f'], ['B', '\u0920'],
  ['M', '\u0921'], ['<', '\u0922'],
  ['.k', '\u0923'],
  ['r', '\u0924'], ['Fk', '\u0925'],
  ['n', '\u0926'],
  ['/k', '\u0927'],
  ['u', '\u0928'], ['i', '\u092a'], ['Q', '\u092b'], ['c', '\u092c'], ['Hk', '\u092d'], ['e', '\u092e'],
  [';', '\u092f'], ['j', '\u0930'],
  ['y', '\u0932'], ['G', '\u0933'],
  ['o', '\u0935'], ["'k", '\u0936'], ['"k', '\u0937'], ['l', '\u0938'], ['g', '\u0939'],
  ['kW', '\u0949'], ['vkW', '\u0911'], ['W', '\u0945'],   // ॉ / ऑ / ॅ typed the real way (kW / vkW / W)
  ['ks', '\u094b'], ['kS', '\u094c'], ['k', '\u093e'],
  ['h', '\u0940'], ['q', '\u0941'], ['w', '\u0942'],
  ['`', '\u0943'], ['s', '\u0947'], ['S', '\u0948'],
  ['a', '\u0902'], ['%', '\u0903'], ['\u00a1', '\u0901'],
  ['+', '\u093c'],
  ['A', '\u0964'],
  ['f', '\u093f'],
  ['D', '\u0915\u094d'], ['X', '\u0917\u094d'], ['?', '\u0918\u094d'],
  ['P', '\u091a\u094d'], ['N~', '\u091b\u094d'], ['T', '\u091c\u094d'], ['\u00f7', '\u091d\u094d'],
  ['\u00a5~', '\u091e\u094d'], ['V~', '\u091f\u094d'], ['B~', '\u0920\u094d'],
  ['M~', '\u0921\u094d'], ['<~', '\u0922\u094d'], ['R', '\u0924\u094d'], ['F', '\u0925\u094d'],
  ['n~', '\u0926\u094d'], ['U', '\u0928\u094d'], ['I', '\u092a\u094d'], ['\u00b6', '\u092b\u094d'],
  ['C', '\u092c\u094d'], ['H', '\u092d\u094d'], ['E', '\u092e\u094d'], ['\u00b8', '\u092f\u094d'],
  ['Y', '\u0932\u094d'], ['O', '\u0935\u094d'], ["'", '\u0936\u094d'], ['"', '\u0937\u094d'],
  ['L', '\u0938\u094d'],
  // --- FIX 2/3: aadhe akshar jinke apne keys hain (pehle missing the) ---
  ['[', '\u0916\u094d'],            // ख्  (key '[')
  ['.', '\u0923\u094d'],            // ण्  (key '.')
  ['/', '\u0927\u094d'],            // ध्  (key '/')
  ['\u00ba', '\u0939\u094d'],       // ह्  (Alt+0186)
  // --- FIX 4: rare letters with nukta ---
  ['u+', '\u0929'],                 // ऩ
  ['j+', '\u0931'],                 // ऱ
  // --- FIX 5: Devanagari digits (Kruti glyphs, Alt codes) ---
  ['\u00e5', '\u0966'], ['\u0192', '\u0967'], ['\u201e', '\u0968'], ['\u2026', '\u0969'], ['\u2020', '\u096a'],
  ['\u2021', '\u096b'], ['\u02c6', '\u096c'], ['\u2030', '\u096d'], ['\u0160', '\u096e'], ['\u2039', '\u096f'],
  [']', ','],
  ['\\', '?'],
  ['z', '\u094d\u0930'],
  ['~', '\u094d'],
  // --- punctuation keys of the real Krutidev layout ---
  ['-', '.'], ['&', '-'], ['@', '/'], ['\u00bc', '('], ['\u00bd', ')'],
  ['^', '\u2018'], ['*', '\u2019'], ['\u00de', '\u201c'], ['\u00df', '\u201d'],
  // --- FIX 6: more punctuation ---
  ['(', ';'],                       // ';' ka Kruti key Shift+9 hai  ('(' key ka glyph ';' hota hai)
  ['%', ':'],                       // ':' Kruti me visarga-key ('%') se likha jata hai
  ['&', '\u2013'], ['&', '\u2014'], // – — ko hyphen key
  ['\u00be', '='], ['\u00bf', '{'], ['\u00c0', '}'],   // = { } ke liye Alt+0190 / 0191 / 0192
];

const UNI_TO_KRU: Record<string, string> = {};
for (const [kru, uni] of k2u) {
  if (!(uni in UNI_TO_KRU)) UNI_TO_KRU[uni] = kru;
}

const CONSONANTS = new Set(
  '\u0915\u0916\u0917\u0918\u0919\u091a\u091b\u091c\u091d\u091e\u091f\u0920\u0921\u0922\u0923\u0924\u0925\u0926\u0927\u0928\u092a\u092b\u092c\u092d\u092e\u092f\u0930\u0932\u0933\u0935\u0936\u0937\u0938\u0939'
);
const HALANT = '\u094d';
const NUKTA = '\u093c';

// Consonant + halant + र (subscript-ra conjunct, e.g. ब्र, ठ्र, ड्र, ण्र...)
// only renders correctly in the Krutidev font through the dedicated
// subscript-ra key 'z' placed after the PLAIN consonant. A handful of very
// common combos (क्र, ग्र, द्र, प्र, फ्र, त्र, श्र, ह्र) have their own
// single-glyph ligature key already in the table above and must be left
// alone. Everything else was being decomposed into [halant-form consonant]
// + [full-size र] by the generic longest-match logic below, which are two
// glyphs the font never joins visually -- hence words like "ब्रिटिश"
// rendering broken. This adds the correct 3-character key for every
// consonant that doesn't already have a dedicated ligature.
for (const c of CONSONANTS) {
  const uni3 = c + HALANT + '\u0930';
  if (!(uni3 in UNI_TO_KRU) && c in UNI_TO_KRU) {
    UNI_TO_KRU[uni3] = UNI_TO_KRU[c] + 'z';
  }
}

const UNI_KEYS_BY_LENGTH_DESC = Object.keys(UNI_TO_KRU).sort((a, b) => b.length - a.length);
const CHHOTI_I = '\u093f';
const REPH_RA = '\u0930';
const MATRAS = '\u093e\u093f\u0940\u0941\u0942\u0943\u0947\u0948\u0949\u094b\u094c\u0902\u0903\u0901\u0945';

function extractRephMarkers(text: string): { text: string; PLACEHOLDER: string } {
  const PLACEHOLDER = '\uE000';
  let out = '';
  let i = 0;
  while (i < text.length) {
    if (text[i] === REPH_RA && text[i + 1] === HALANT && CONSONANTS.has(text[i + 2])) {
      i += 2;
      let syllable = text[i];
      i++;
      // nukta consonant ke saath hi chalta hai (र्ज़ -> ज़ + reph)
      if (text[i] === NUKTA) {
        syllable += NUKTA;
        i++;
      }
      while (text[i] === HALANT && CONSONANTS.has(text[i + 1])) {
        syllable += text[i] + text[i + 1];
        i += 2;
        if (text[i] === NUKTA) {
          syllable += NUKTA;
          i++;
        }
      }
      while (i < text.length && MATRAS.includes(text[i])) {
        syllable += text[i];
        i++;
      }
      out += syllable + PLACEHOLDER;
    } else {
      out += text[i];
      i++;
    }
  }
  return { text: out, PLACEHOLDER };
}

function repositionChhotiI(text: string): string {
  const chars = text.split('');
  for (let i = 0; i < chars.length; i++) {
    if (chars[i] === CHHOTI_I) {
      let j = i - 1;
      // FIX 1: nukta akshar ka hissa hai — ि nukta ke PEHLE nahi, akshar ke bhi PEHLE jana chahiye
      while (j > 0 && chars[j] === NUKTA) {
        j -= 1;
      }
      while (j > 0 && chars[j - 1] === HALANT) {
        j -= 2;
        while (j > 0 && chars[j] === NUKTA) {
          j -= 1;
        }
      }
      if (j < 0) j = 0;
      chars.splice(i, 1);
      chars.splice(j, 0, CHHOTI_I);
    }
  }
  return chars.join('');
}

function substitute(text: string): string {
  let out = '';
  let i = 0;
  while (i < text.length) {
    let matched = false;
    for (const key of UNI_KEYS_BY_LENGTH_DESC) {
      if (text.startsWith(key, i)) {
        out += UNI_TO_KRU[key];
        i += key.length;
        matched = true;
        break;
      }
    }
    if (!matched) {
      out += text[i];
      i++;
    }
  }
  return out;
}

// Seedhe " aur ' Kruti me ष् / श् ban jate hain — isliye pehle unhe ‘ ’ “ ” me badalte hain
// (shuru me / space ke baad = khulta, baaki = band).
function curlyQuotes(text: string): string {
  return text
    .replace(/(^|[\s(\[{])"/g, '$1\u201c')
    .replace(/"/g, '\u201d')
    .replace(/(^|[\s(\[{])'/g, '$1\u2018')
    .replace(/'/g, '\u2019')
    .replace(/\u2026/g, '...');
}

export function uni2kru(input: string): string {
  const text = curlyQuotes(input.normalize('NFC'));
  const { text: withMarkers, PLACEHOLDER } = extractRephMarkers(text);
  const repositioned = repositionChhotiI(withMarkers);
  let kru = substitute(repositioned);
  kru = kru.split(PLACEHOLDER).join('Z');
  return kru;
}

// Kya ye Krutidev word asli keyboard se type ho sakta hai?
// Har character ya to normal key hai (printable ASCII) ya Alt+numpad code wala.
// Jo word type hi na ho sake use practice se hata dena chahiye (jaise ₹ ya ॐ).
export function isKrutiTypeable(kruWord: string): boolean {
  for (const ch of kruWord) {
    const code = ch.charCodeAt(0);
    if (code >= 0x20 && code <= 0x7e) continue;
    if (CHAR_TO_ALT_CODE[ch] !== undefined) continue;
    return false;
  }
  return true;
}