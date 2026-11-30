import { useEffect, useMemo, useState } from "react";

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
  pressed: "#f59e0b",
  pressedText: "#000",
  next: "#3b82f6",
  nextText: "#fff",
};

export default function EnglishKeyboard({ nextChar = "", colors = {} }) {
  const c = { ...DEFAULT_COLORS, ...colors };
  const [pressed, setPressed] = useState(() => new Set());
  const charMap = useMemo(buildCharMap, []);

  useEffect(() => {
    const down = (e) =>
      setPressed((prev) => {
        const n = new Set(prev);
        n.add(e.code);
        return n;
      });
    const up = (e) =>
      setPressed((prev) => {
        const n = new Set(prev);
        n.delete(e.code);
        return n;
      });
    const clear = () => setPressed(new Set());

    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", clear);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", clear);
    };
  }, []);

  const target = charMap[nextChar] || null;

  const isNext = (code) => {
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
        borderRadius: 16,
        background: c.bg,
        border: `1px solid ${c.border}`,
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
            const down = pressed.has(key.code);
            const next = !down && isNext(key.code);

            let background = `linear-gradient(180deg, rgba(255,255,255,0.07), rgba(0,0,0,0.10)), ${c.key}`;
            let color = c.keyText;
            if (down) {
              background = c.pressed;
              color = c.pressedText;
            } else if (next) {
              background = c.next;
              color = c.nextText;
            }

            const isModifier = key.l.length > 1;
            const isLetter = !isModifier && !key.s && /^[a-z]$/.test(key.l);
            const hasBump = key.code === "KeyF" || key.code === "KeyJ";

            return (
              <div
                key={key.code}
                style={{
                  gridColumn: `${Math.round(key.x * 4) + 1} / span ${Math.round(key.w * 4)}`,
                  gridRow: key.row,
                  padding: 3,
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
                    border: `1px solid ${c.border}`,
                    background,
                    color,
                    fontWeight: 700,
                    lineHeight: 1.15,
                    boxShadow: down
                      ? "0 0 0 rgba(0,0,0,0.35)"
                      : "0 2px 0 rgba(0,0,0,0.35), inset 0 1px 0 rgba(255,255,255,0.08)",
                    transform: down ? "translateY(2px)" : "none",
                    transition: "background 0.08s, transform 0.08s, box-shadow 0.08s",
                    boxSizing: "border-box",
                    overflow: "hidden",
                    whiteSpace: "nowrap",
                  }}
                >
                  {isModifier ? (
                    <span style={{ fontSize: "calc(100cqw / 15 * 0.19)" }}>{key.l}</span>
                  ) : key.s ? (
                    <>
                      <span style={{ fontSize: "calc(100cqw / 15 * 0.22)", opacity: 0.6 }}>
                        {key.s}
                      </span>
                      <span style={{ fontSize: "calc(100cqw / 15 * 0.30)" }}>{key.l}</span>
                    </>
                  ) : isLetter ? (
                    <span style={{ fontSize: "calc(100cqw / 15 * 0.32)" }}>
                      {key.l.toUpperCase()}
                    </span>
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