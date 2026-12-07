import { useEffect, useState } from "react";
import { CODE_TO_BASE_KEY, getShiftedLabel } from "../engine/physicalKey";
import { MANGAL_KEYMAP, NUKTA_KEYMAP } from "../layouts/mangal-keymap";
import { GAIL_KEYMAP, GAIL_ALTGR_KEYMAP } from "../layouts/gail-engine";

// Key sizes are computed purely by CSS clamp() — never JavaScript
// measurement. This is deliberate: clamp() is resolved instantly and
// reliably by the browser on every device, with no timing/mounting race
// conditions the way JS-measured ResizeObserver-based scaling can have
// on some real phones. The keyboard will always fit, shrinking smoothly
// as the screen gets narrower, down to a defined minimum size.
const ROW_1 = [
  { code: "Backquote", u: 1 }, { code: "Digit1", u: 1 }, { code: "Digit2", u: 1 },
  { code: "Digit3", u: 1 }, { code: "Digit4", u: 1 }, { code: "Digit5", u: 1 },
  { code: "Digit6", u: 1 }, { code: "Digit7", u: 1 }, { code: "Digit8", u: 1 },
  { code: "Digit9", u: 1 }, { code: "Digit0", u: 1 }, { code: "Minus", u: 1 },
  { code: "Equal", u: 1 }, { code: "Backspace", u: 2 },
];

const ROW_2 = [
  { code: "Tab", u: 1.5 }, { code: "KeyQ", u: 1 }, { code: "KeyW", u: 1 },
  { code: "KeyE", u: 1 }, { code: "KeyR", u: 1 }, { code: "KeyT", u: 1 },
  { code: "KeyY", u: 1 }, { code: "KeyU", u: 1 }, { code: "KeyI", u: 1 },
  { code: "KeyO", u: 1 }, { code: "KeyP", u: 1 }, { code: "BracketLeft", u: 1 },
  { code: "BracketRight", u: 1 }, { code: "Backslash", u: 1.5 },
];

const ROW_3 = [
  { code: "CapsLock", u: 1.75 }, { code: "KeyA", u: 1 }, { code: "KeyS", u: 1 },
  { code: "KeyD", u: 1 }, { code: "KeyF", u: 1 }, { code: "KeyG", u: 1 },
  { code: "KeyH", u: 1 }, { code: "KeyJ", u: 1 }, { code: "KeyK", u: 1 },
  { code: "KeyL", u: 1 }, { code: "Semicolon", u: 1 }, { code: "Quote", u: 1 },
  { code: "Enter", u: 2.25 },
];

const ROW_4 = [
  { code: "ShiftLeft", u: 2.25 }, { code: "KeyZ", u: 1 }, { code: "KeyX", u: 1 },
  { code: "KeyC", u: 1 }, { code: "KeyV", u: 1 }, { code: "KeyB", u: 1 },
  { code: "KeyN", u: 1 }, { code: "KeyM", u: 1 }, { code: "Comma", u: 1 },
  { code: "Period", u: 1 }, { code: "Slash", u: 1 }, { code: "ShiftRight", u: 2.75 },
];

const ROW_5 = [
  { code: "ControlLeft", u: 1.25 }, { code: "AltLeft", u: 1.25 },
  { code: "Space", u: 6.25 },
  { code: "AltRight", u: 1.25 }, { code: "ControlRight", u: 1.25 },
];

const ROWS = [ROW_1, ROW_2, ROW_3, ROW_4, ROW_5];

const FUNCTION_KEYS = new Set([
  "Backspace", "Tab", "CapsLock", "Enter", "ShiftLeft", "ShiftRight",
  "ControlLeft", "ControlRight", "AltLeft", "AltRight", "Space",
]);

const FUNCTION_LABELS = {
  Backspace: "⌫",
  Tab: "Tab",
  CapsLock: "Caps",
  Enter: "Enter",
  ShiftLeft: "Shift",
  ShiftRight: "Shift",
  ControlLeft: "Ctrl",
  ControlRight: "Ctrl",
  AltLeft: "Alt",
  AltRight: "Alt",
};

// Returns a CSS calc() string — resolved natively by the browser, using
// the --kb-unit / --kb-gap custom properties set on the outer container.
function widthCss(u) {
  return `calc(var(--kb-unit) * ${u} + var(--kb-gap) * ${u - 1})`;
}

// akeli matra / halant / nukta ke aage ◌ taaki saaf dikhe
function withDottedCircle(g) {
  return /^[\u0900-\u0903\u093A-\u094F\u0951-\u0957\u0962\u0963]/.test(g) ? "\u25CC" + g : g;
}

// mode: "mangal" | "krutidev" | "gail" | "gailu"
// GAIL raw keystrokes are identical to Krutidev's — the same physical
// key positions print the same Devanagari-looking glyphs on a real
// GAIL keyboard (that's the entire point of GAIL: familiar to Krutidev
// typists). So for rendering purposes GAIL behaves exactly like
// Krutidev — only Mangal is structurally different.
//
// nextKey = { label, shift, altGr } — for "gailu" with altGr: true, `label`
// is the BASE physical key (e.g. "1"), shift tells if Shift is also needed.
export default function VirtualKeyboard({ nextKey, mode = "mangal", theme, themeStyles: t }) {
  // "gailu" = practice-mode GAIL (seedha Unicode). Purana "gail" (ExamMode) pehle jaisa hi raha.
  const isGailUnicode = mode === "gailu";
  const isRawGlyphMode = mode === "krutidev" || mode === "gail";
  const glyphFontFamily = isRawGlyphMode
    ? "'Kruti Dev 010', sans-serif"
    : "'Noto Sans Devanagari', 'Mangal', sans-serif";

  // ── GAIL AltGr layer view ──
  // Teen cheezein is layer ko dikhati hain: (1) toggle button, (2) Right Alt
  // dabakar rakhne par apne aap, (3) jab agla key AltGr se hi banta ho.
  const [altLayerOn, setAltLayerOn] = useState(false);
  const [altHeld, setAltHeld] = useState(false);

  useEffect(() => {
    if (!isGailUnicode) return;
    const onDown = (e) => {
      if (e.code === "AltRight") setAltHeld(true);
    };
    const onUp = (e) => {
      if (e.code === "AltRight") setAltHeld(false);
    };
    const onBlur = () => setAltHeld(false);
    window.addEventListener("keydown", onDown);
    window.addEventListener("keyup", onUp);
    window.addEventListener("blur", onBlur);
    return () => {
      window.removeEventListener("keydown", onDown);
      window.removeEventListener("keyup", onUp);
      window.removeEventListener("blur", onBlur);
    };
  }, [isGailUnicode]);

  const showAltLayer = isGailUnicode && (altLayerOn || altHeld || !!nextKey?.altGr);

  function glyphFor(label) {
    if (isGailUnicode) {
      return withDottedCircle(GAIL_KEYMAP[label] ?? "");
    }
    if (isRawGlyphMode) return label;
    return MANGAL_KEYMAP[label] ?? "";
  }

  function altGlyphFor(base, withShift) {
    const g = GAIL_ALTGR_KEYMAP[(withShift ? "AltGr+Shift+" : "AltGr+") + base] ?? "";
    if (g === "\u200C") return "ZWNJ";
    if (g === "\u200D") return "ZWJ";
    return withDottedCircle(g);
  }

  // Alt+numpad special characters only apply to Krutidev's own extra
  // glyphs — GAIL's special characters come through kru2uni's multi-key
  // ASCII patterns instead, no Alt+numpad involved, so no banner for it.
  const showAltCodeBanner = mode === "krutidev" && nextKey?.altCode !== undefined;

  return (
    <div
      className={`rounded-2xl p-3 sm:p-5 border ${t.keyboardPanel} overflow-hidden`}
      style={{
        // These three custom properties are the ONLY place key sizing is
        // controlled. Never below a comfortable minimum, never above the
        // original desktop size — everything between scales with the
        // actual screen width, purely via CSS, on every device.
        "--kb-unit": "clamp(15px, 4.4vw, 42px)",
        "--kb-gap": "clamp(2px, 0.7vw, 6px)",
        "--kb-height": "clamp(30px, 8.5vw, 46px)",
        "--kb-font-base": "clamp(9px, 2.6vw, 15px)",
        "--kb-font-small": "clamp(6px, 1.6vw, 9px)",
      }}
    >
      {isGailUnicode && (
        <div className="flex items-center justify-center gap-3 mb-2">
          <button
            type="button"
            tabIndex={-1}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => setAltLayerOn((v) => !v)}
            className={`px-3 py-1 rounded-lg text-xs transition-all ${
              showAltLayer ? `${t.glassButtonActive} ${t.textNormal}` : `${t.glassButton} ${t.textMuted}`
            }`}
          >
            AltGr layer (Right Alt)
          </button>
          <span className={`text-[11px] ${t.textMuted}`}>
            {showAltLayer
              ? "पीले अक्षर: Right Alt दबाकर रखें (ऊपर वाले के लिए Shift भी)"
              : "Right Alt दबाकर रखने पर AltGr वाले अक्षर दिखेंगे"}
          </span>
        </div>
      )}

      <div className="flex flex-col gap-1.5 items-center w-max mx-auto">
        {ROWS.map((row, rIdx) => (
          <div key={rIdx} className="flex gap-1.5">
            {row.map((k) => {
              const { code, u } = k;
              const width = widthCss(u);

              if (FUNCTION_KEYS.has(code)) {
                const isShiftHighlight =
                  nextKey?.shift &&
                  (isGailUnicode || !nextKey?.altGr) &&
                  (code === "ShiftLeft" || code === "ShiftRight");
                const isAltGrHighlight =
                  (mode === "mangal" || isGailUnicode) && nextKey?.altGr && code === "AltRight";
                const isAltCodeHighlight =
                  showAltCodeBanner && (code === "AltLeft" || code === "AltRight");
                const isSpaceHighlight = code === "Space" && nextKey?.label === " ";
                const isBackspaceHighlight = code === "Backspace" && nextKey?.label === "Backspace";
                const active = isShiftHighlight || isAltGrHighlight || isAltCodeHighlight || isSpaceHighlight || isBackspaceHighlight;

                return (
                  <div
                    key={code}
                    style={{ width, height: "var(--kb-height)", fontSize: "var(--kb-font-small)" }}
                    className={[
                      "flex items-center justify-center rounded-lg font-medium select-none",
                      "border-b-[3px] shadow-[0_1px_2px_rgba(0,0,0,0.4)] transition-all duration-100",
                      active
                        ? "bg-gradient-to-b from-blue-400 to-blue-600 border-blue-700 text-white shadow-[0_0_14px_rgba(59,130,246,0.8)]"
                        : t.keyboardFnKey,
                    ].join(" ")}
                  >
                    {code === "Space"
                      ? isSpaceHighlight ? "अगला शब्द" : ""
                      : code === "AltRight" && isGailUnicode
                      ? "AltGr"
                      : FUNCTION_LABELS[code]}
                  </div>
                );
              }

              const base = CODE_TO_BASE_KEY[code];
              const shiftLabel = getShiftedLabel(base);
              const baseGlyph = showAltLayer ? altGlyphFor(base, false) : glyphFor(base);
              const shiftGlyph = showAltLayer ? altGlyphFor(base, true) : glyphFor(shiftLabel);
              const nuktaGlyph = mode === "mangal" && NUKTA_KEYMAP[base] ? withDottedCircle(NUKTA_KEYMAP[base]) : null;

              let isActiveBase;
              let isActiveShift;
              if (showAltLayer) {
                // AltGr layer: nextKey.label = physical (base) key
                isActiveBase = !!nextKey?.altGr && !nextKey.shift && nextKey.label === base;
                isActiveShift = !!nextKey?.altGr && !!nextKey.shift && nextKey.label === base;
              } else {
                isActiveBase =
                  nextKey && !nextKey.shift && !nextKey.altGr && nextKey.altCode === undefined && nextKey.label === base;
                isActiveShift =
                  nextKey && nextKey.shift && !nextKey.altGr && nextKey.label === shiftLabel;
              }
              const isActiveAltGr = mode === "mangal" && nextKey && nextKey.altGr && nextKey.label === base;
              const active = isActiveBase || isActiveShift || isActiveAltGr;

              // AltGr layer ke akshar peele; active key par safed (text-white) hi rahe
              const altColor = showAltLayer && !active ? { color: "#facc15" } : null;

              return (
                <div
                  key={code}
                  style={{ width, height: "var(--kb-height)" }}
                  className={[
                    "flex flex-col items-center justify-center rounded-lg leading-tight select-none",
                    "border-b-[3px] shadow-[0_1px_2px_rgba(0,0,0,0.4)] transition-all duration-100",
                    active
                      ? "bg-gradient-to-b from-blue-400 to-blue-600 border-blue-700 text-white shadow-[0_0_14px_rgba(59,130,246,0.85)] scale-[1.05]"
                      : t.keyboardKey,
                  ].join(" ")}
                >
                  <span
                    style={{
                      fontSize: isActiveShift ? "var(--kb-font-base)" : "var(--kb-font-small)",
                      fontWeight: isActiveShift ? "bold" : "normal",
                      opacity: isActiveAltGr ? 0.1 : isActiveShift ? 1 : 0.55,
                      fontFamily: glyphFontFamily,
                      ...altColor,
                    }}
                  >
                    {shiftGlyph}
                  </span>
                  <span
                    style={{
                      fontSize: isActiveShift ? "var(--kb-font-small)" : "var(--kb-font-base)",
                      fontWeight: isActiveBase ? "bold" : "normal",
                      opacity: isActiveShift ? 0.4 : 1,
                      fontFamily: glyphFontFamily,
                      ...altColor,
                    }}
                  >
                    {baseGlyph}
                  </span>
                  {nuktaGlyph && (
                    <span
                      style={{
                        fontSize: isActiveAltGr ? "var(--kb-font-base)" : "var(--kb-font-small)",
                        fontWeight: isActiveAltGr ? "bold" : "normal",
                        opacity: isActiveAltGr ? 1 : 0.4,
                        color: "#facc15",
                      }}
                    >
                      {isActiveAltGr ? "🔸 " : ""}
                      {nuktaGlyph}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}