import { useMemo } from "react";

// k(code, label, shiftLabel, widthInKeyUnits)
const k = (code, l, s = null, w = 1) => ({ code, l, s, w });

// Lays out one row. Each row adds up to 15 key units.
const place = (row, items) => {
  let x = 0;
  return items.map((it) => {
    const out = { ...it, row, x };
    x += it.w;
    return out;
  });
};

const KEYS = [
  // ---------- Row 1: numbers ----------
  ...place(1, [
    k("Backquote", "`", "~"), k("Digit1", "1", "!"), k("Digit2", "2", "@"),
    k("Digit3", "3", "#"), k("Digit4", "4", "$"), k("Digit5", "5", "%"),
    k("Digit6", "6", "^"), k("Digit7", "7", "&"), k("Digit8", "8", "*"),
    k("Digit9", "9", "("), k("Digit0", "0", ")"), k("Minus", "-", "_"),
    k("Equal", "=", "+"), k("Backspace", "⌫", null, 2),
  ]),

  // ---------- Row 2: QWERTY ----------
  ...place(2, [
    k("Tab", "Tab", null, 1.5),
    k("KeyQ", "q"), k("KeyW", "w"), k("KeyE", "e"), k("KeyR", "r"),
    k("KeyT", "t"), k("KeyY", "y"), k("KeyU", "u"), k("KeyI", "i"),
    k("KeyO", "o"), k("KeyP", "p"),
    k("BracketLeft", "[", "{"), k("BracketRight", "]", "}"),
    k("Backslash", "\\", "|", 1.5),
  ]),

  // ---------- Row 3: home row ----------
  ...place(3, [
    k("CapsLock", "Caps", null, 1.75),
    k("KeyA", "a"), k("KeyS", "s"), k("KeyD", "d"), k("KeyF", "f"),
    k("KeyG", "g"), k("KeyH", "h"), k("KeyJ", "j"), k("KeyK", "k"),
    k("KeyL", "l"),
    k("Semicolon", ";", ":"), k("Quote", "'", '"'),
    k("Enter", "Enter", null, 2.25),
  ]),

  // ---------- Row 4: bottom letters ----------
  ...place(4, [
    k("ShiftLeft", "Shift", null, 2.25),
    k("KeyZ", "z"), k("KeyX", "x"), k("KeyC", "c"), k("KeyV", "v"),
    k("KeyB", "b"), k("KeyN", "n"), k("KeyM", "m"),
    k("Comma", ",", "<"), k("Period", ".", ">"), k("Slash", "/", "?"),
    k("ShiftRight", "Shift", null, 2.75),
  ]),

  // ---------- Row 5: space row ----------
  ...place(5, [
    k("ControlLeft", "Ctrl", null, 1.25),
    k("MetaLeft", "Win", null, 1.25),
    k("AltLeft", "Alt", null, 1.25),
    k("Space", "", null, 6.25),
    k("AltRight", "Alt", null, 1.25),
    k("MetaRight", "Win", null, 1.25),
    k("ContextMenu", "☰", null, 1.25),
    k("ControlRight", "Ctrl", null, 1.25),
  ]),
];

// Only these keys type a character
const TYPING_CODE = /^(Key|Digit|Backquote|Minus|Equal|Bracket|Backslash|Semicolon|Quote|Comma|Period|Slash)/;

// char -> { code, shift } (to highlight the next key to type)
const buildCharMap = () => {
  const map = { " ": { code: "Space", shift: false } };
  KEYS.forEach(({ code, l, s }) => {
    if (!TYPING_CODE.test(code)) return;
    map[l] = { code, shift: false };
    if (/[a-z]/.test(l)) map[l.toUpperCase()] = { code, shift: true };
    if (s) map[s] = { code, shift: true };
  });
  return map;
};

const DEFAULT_COLORS = {
  bg: "rgba(127,127,127,0.08)",
  key: "rgba(127,127,127,0.15)",
  keyText: "inherit",
  border: "rgba(127,127,127,0.35)",
  next: "#3b82f6",
  nextText: "#fff",
};

// True when the given hex color is light (so the page theme is dark)
const isLightHex = (hex) => {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex || "");
  if (!m) return false;
  const n = parseInt(m[1], 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.6;
};

// Dark look: darker keys, thick bottom edge and soft drop shadow (real keyboard feel)
const DARK_LOOK = {
  panel: "linear-gradient(180deg, #0b0b0e 0%, #050507 100%)",
  panelBorder: "rgba(255,255,255,0.07)",
  panelShadow: "0 16px 34px rgba(0,0,0,0.75), 0 4px 10px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.06)",
  key: "linear-gradient(180deg, #2b2c31 0%, #1c1d21 55%, #141518 100%)",
  mod: "linear-gradient(180deg, #202126 0%, #15161a 60%, #101113 100%)",
  keyBorder: "rgba(255,255,255,0.08)",
  text: "#e4e4e9",
  modText: "#8d8d97",
  sub: "#c9a24d",
  subOpacity: 0.95,
  shadow:
    "0 4px 0 #040405, 0 8px 12px rgba(0,0,0,0.75), inset 0 1px 0 rgba(255,255,255,0.12), inset 0 -2px 4px rgba(0,0,0,0.5)",
  next: "linear-gradient(180deg, #5b9bff 0%, #2f6fe8 100%)",
  nextBorder: "#8dbaff",
  nextText: "#ffffff",
  nextShadow:
    "0 4px 0 #1b3f91, 0 8px 12px rgba(0,0,0,0.6), 0 0 18px rgba(59,130,246,0.75), inset 0 1px 0 rgba(255,255,255,0.35)",
};

// Light / sepia look (built from the theme colors passed in)
const makeSoftLook = (c) => ({
  panel: c.bg,
  panelBorder: c.border,
  panelShadow: "0 8px 20px rgba(0,0,0,0.15)",
  key: `linear-gradient(180deg, rgba(255,255,255,0.07), rgba(0,0,0,0.10)), ${c.key}`,
  mod: `linear-gradient(180deg, rgba(255,255,255,0.07), rgba(0,0,0,0.10)), ${c.key}`,
  keyBorder: c.border,
  text: c.keyText,
  modText: c.keyText,
  sub: c.keyText,
  subOpacity: 0.6,
  shadow: "0 3px 0 rgba(0,0,0,0.35), 0 5px 8px rgba(0,0,0,0.2), inset 0 1px 0 rgba(255,255,255,0.08)",
  next: c.next,
  nextBorder: c.border,
  nextText: c.nextText,
  nextShadow: "0 3px 0 rgba(0,0,0,0.35), 0 5px 8px rgba(0,0,0,0.2), inset 0 1px 0 rgba(255,255,255,0.08)",
});

// Guide keyboard: it only shows WHAT TO TYPE NEXT (blue).
// If a wrong letter was typed (needBackspace), only Backspace lights up.
export default function EnglishKeyboard({ nextChar = "", needBackspace = false, colors = {} }) {
  const c = { ...DEFAULT_COLORS, ...colors };
  const charMap = useMemo(buildCharMap, []);

  const p = isLightHex(c.keyText) ? DARK_LOOK : makeSoftLook(c);

  const target = !needBackspace ? charMap[nextChar] || null : null;

  const isNext = (code) => {
    if (needBackspace) return code === "Backspace";
    if (!target) return false;
    if (code === target.code) return true;
    if (target.shift && (code === "ShiftLeft" || code === "ShiftRight")) return true;
    return false;
  };

  return (
    <div
      style={{
        width: "100%",
        maxWidth: 820,
        margin: "0 auto",
        padding: 14,
        borderRadius: 18,
        background: p.panel,
        border: `1px solid ${p.panelBorder}`,
        boxShadow: p.panelShadow,
        userSelect: "none",
        boxSizing: "border-box",
      }}
    >
      {/* container: keys scale with the keyboard width */}
      <div style={{ containerType: "inline-size" }}>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(60, 1fr)",
            gridAutoRows: "calc(100cqw / 15)",
          }}
        >
          {KEYS.map((key) => {
            const next = isNext(key.code);

            const isModifier = key.l.length > 1;
            const isLetter = !isModifier && !key.s && /^[a-z]$/.test(key.l);
            const hasBump = key.code === "KeyF" || key.code === "KeyJ";
            const modStyle = isModifier || key.code === "Backspace" || key.code === "Space";

            const background = next ? p.next : modStyle ? p.mod : p.key;
            const color = next ? p.nextText : modStyle ? p.modText : p.text;
            const borderColor = next ? p.nextBorder : p.keyBorder;
            const boxShadow = next ? p.nextShadow : p.shadow;

            return (
              <div
                key={key.code}
                style={{
                  gridColumn: `${Math.round(key.x * 4) + 1} / span ${Math.round(key.w * 4)}`,
                  gridRow: key.row,
                  padding: "2px 3px 6px",
                  minWidth: 0,
                }}
              >
                <div
                  style={{
                    position: "relative",
                    width: "100%",
                    height: "100%",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    borderRadius: 8,
                    border: `1px solid ${borderColor}`,
                    background,
                    color,
                    fontWeight: 700,
                    lineHeight: 1.15,
                    boxShadow,
                    transition: "background 0.1s, box-shadow 0.1s",
                    boxSizing: "border-box",
                    overflow: "hidden",
                    whiteSpace: "nowrap",
                  }}
                >
                  {isModifier ? (
                    <span style={{ fontSize: "calc(100cqw / 15 * 0.19)" }}>{key.l}</span>
                  ) : key.s ? (
                    <>
                      <span
                        style={{
                          fontSize: "calc(100cqw / 15 * 0.22)",
                          color: next ? p.nextText : p.sub,
                          opacity: next ? 0.85 : p.subOpacity,
                        }}
                      >
                        {key.s}
                      </span>
                      <span style={{ fontSize: "calc(100cqw / 15 * 0.30)" }}>{key.l}</span>
                    </>
                  ) : isLetter ? (
                    <span style={{ fontSize: "calc(100cqw / 15 * 0.38)" }}>{key.l}</span>
                  ) : key.code === "Backspace" ? (
                    <span style={{ fontSize: "calc(100cqw / 15 * 0.34)" }}>{key.l}</span>
                  ) : (
                    <span style={{ fontSize: "calc(100cqw / 15 * 0.30)" }}>{key.l}</span>
                  )}

                  {hasBump && (
                    <span
                      style={{
                        position: "absolute",
                        bottom: 4,
                        width: "28%",
                        height: 2,
                        borderRadius: 2,
                        background: "currentColor",
                        opacity: 0.5,
                      }}
                    />
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}