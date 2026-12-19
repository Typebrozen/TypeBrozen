import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { resolvePhysicalKey, resolveAltGrKey } from "../engine/physicalKey";
import { MANGAL_KEYMAP, NUKTA_KEYMAP, MANGAL_ALTGR_SHIFT_KEYMAP } from "../layouts/mangal-keymap";
import { resolveGailKey, gailApply } from "../layouts/gail-engine";
import { kru2uni } from "../engine/kru2uni";
import VirtualKeyboard from "./VirtualKeyboard";

// ======================================================
// Notepad — khali page par seedha typing (koi passage nahi)
// User layout chunta hai: Mangal (InScript) / Remington GAIL / Kruti Dev 010
//
// Upar do tabs: "Notepad" (ye screen) aur "Custom Typing" (apna text paste
// karke practice). Custom Typing tab onCustom prop se HindiTypingTest ko
// bolta hai ki custom screen kholo.
// ======================================================

const STORAGE_KEY = "typehanuman-notepad-v1";
const PENDING_I = "\uE000"; // gail-engine me "pending ि" ka marker
const CHHOTI_I = "\u093f";
const HISTORY_LIMIT = 400;

const LAYOUTS = [
  { id: "mangal", label: "Mangal (InScript)" },
  { id: "gail", label: "Mangal (Remington GAIL)" },
  { id: "krutidev", label: "Krutidev 010" },
];

const IGNORED_KEYS = new Set([
  "Shift", "Control", "Alt", "AltGraph", "Meta", "CapsLock", "Escape",
  "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown",
  "F1", "F2", "F3", "F4", "F5", "F6", "F7", "F8", "F9", "F10", "F11", "F12",
]);

// Ye keys browser ke apne tareeke se chalengi (Space, Enter, Backspace ...)
const NATIVE_CODES = new Set([
  "Space", "Enter", "NumpadEnter", "Backspace", "Delete", "Tab",
  "Home", "End", "PageUp", "PageDown", "Insert",
]);

// InScript + GAIL dono Unicode hain (ek hi text), Kruti Dev ka text alag rakhte hain
function familyOf(layout) {
  return layout === "krutidev" ? "kru" : "uni";
}

function loadSaved() {
  const empty = { layout: "mangal", texts: { uni: "", kru: "" } };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return empty;
    const d = JSON.parse(raw);
    return {
      layout: LAYOUTS.some((l) => l.id === d.layout) ? d.layout : "mangal",
      texts: {
        uni: typeof d.texts?.uni === "string" ? d.texts.uni : "",
        kru: typeof d.texts?.kru === "string" ? d.texts.kru : "",
      },
    };
  } catch {
    return empty;
  }
}

async function copyToClipboard(str) {
  try {
    await navigator.clipboard.writeText(str);
    return true;
  } catch {
    try {
      const ta = document.createElement("textarea");
      ta.value = str;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(ta);
      return ok;
    } catch {
      return false;
    }
  }
}

function downloadTxt(str) {
  // BOM taaki Windows Notepad Hindi (UTF-8) sahi pehchane
  const blob = new Blob(["\uFEFF" + str], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `TypeHanuman-Notepad-${Date.now()}.txt`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export default function Notepad({ onExit, onCustom, theme, themeStyles: t }) {
  const savedRef = useRef(null);
  if (savedRef.current === null) savedRef.current = loadSaved();

  const [layout, setLayout] = useState(savedRef.current.layout);
  const [texts, setTexts] = useState(savedRef.current.texts);
  const [fontSize, setFontSize] = useState(24);
  const [showKeyboard, setShowKeyboard] = useState(false);
  const [notice, setNotice] = useState("");

  const taRef = useRef(null);
  const pendingRef = useRef(null); // GAIL: pending ि kis position par hai
  const historyRef = useRef([]); // undo ke liye
  const caretRef = useRef(null); // agle render ke baad cursor kahan rakhna hai
  const noticeTimer = useRef(null);

  const family = familyOf(layout);
  const text = texts[family];
  const isKruti = layout === "krutidev";

  const fontFamily = isKruti
    ? "'Kruti Dev 010', sans-serif"
    : "'Noto Sans Devanagari', 'Mangal', 'Arial Unicode MS', sans-serif";

  // Auto-save
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ layout, texts }));
    } catch {
      /* storage band ho to koi baat nahi */
    }
  }, [layout, texts]);

  // Text badalne ke baad cursor sahi jagah rakho
  useLayoutEffect(() => {
    const ta = taRef.current;
    if (ta && caretRef.current !== null) {
      ta.setSelectionRange(caretRef.current, caretRef.current);
      caretRef.current = null;
    }
  }, [text, family]);

  useEffect(() => {
    taRef.current?.focus();
    return () => clearTimeout(noticeTimer.current);
  }, []);

  const showNotice = (msg) => {
    setNotice(msg);
    clearTimeout(noticeTimer.current);
    noticeTimer.current = setTimeout(() => setNotice(""), 1800);
  };

  const pushHistory = (prevText, prevCaret) => {
    historyRef.current.push({ text: prevText, caret: prevCaret });
    if (historyRef.current.length > HISTORY_LIMIT) historyRef.current.shift();
  };

  const replaceText = (nextText, caret, pending, prevText, prevCaret) => {
    pushHistory(prevText, prevCaret);
    pendingRef.current = pending;
    caretRef.current = caret;
    setTexts((p) => ({ ...p, [family]: nextText }));
  };

  const undo = () => {
    const h = historyRef.current;
    if (h.length === 0) return;
    const entry = h.pop();
    pendingRef.current = null;
    caretRef.current = entry.caret;
    setTexts((p) => ({ ...p, [family]: entry.text }));
    taRef.current?.focus();
  };

  const switchLayout = (id) => {
    if (id === layout) return;
    pendingRef.current = null;
    if (familyOf(id) !== family) historyRef.current = [];
    setLayout(id);
    setTimeout(() => taRef.current?.focus(), 0);
  };

  // Browser ke apne edits (Delete, Backspace, Space, Enter, Paste, Cut ...)
  const handleChange = (e) => {
    const next = e.target.value;
    if (next === text) return;
    pushHistory(text, e.target.selectionStart ?? text.length);
    pendingRef.current = null;
    setTexts((p) => ({ ...p, [family]: next }));
  };

  const handleKeyDown = (e) => {
    const isAltGr = e.getModifierState ? e.getModifierState("AltGraph") : false;

    // Ctrl / Cmd shortcuts: copy, paste, cut, select-all browser sambhalega; undo hum
    if ((e.ctrlKey || e.metaKey) && !e.altKey && !isAltGr) {
      if (e.key.toLowerCase() === "z" && !e.shiftKey) {
        e.preventDefault();
        undo();
      }
      return;
    }

    if (IGNORED_KEYS.has(e.key)) {
      if (e.key.startsWith("Arrow")) pendingRef.current = null;
      return;
    }

    if (NATIVE_CODES.has(e.code)) {
      pendingRef.current = null;
      return;
    }

    // Kruti Dev: Alt + Numpad wale akshar browser khud daal deta hai
    if (isKruti && e.altKey && e.code && e.code.startsWith("Numpad")) return;

    const ta = e.currentTarget;
    const start = ta.selectionStart;
    const end = ta.selectionEnd;
    const head = text.slice(0, start);
    const tail = text.slice(end);

    let result = null;

    if (layout === "gail") {
      const label = resolveGailKey(e);
      if (!label) return;

      // Pending ि (jo abhi vyanjan ka intezaar kar raha hai) ko marker bana do
      let before = head;
      const pp = pendingRef.current;
      if (pp !== null && pp < head.length && head[pp] === CHHOTI_I && head.length - pp <= 24) {
        before = head.slice(0, pp) + PENDING_I + head.slice(pp + 1);
      }
      const next = gailApply(before, label);
      const at = next.indexOf(PENDING_I);
      const clean = at >= 0 ? next.replace(PENDING_I, CHHOTI_I) : next;
      result = { text: clean + tail, caret: clean.length, pending: at >= 0 ? at : null };
    } else if (isKruti) {
      const ch = resolvePhysicalKey(e);
      if (!ch) return;
      result = { text: head + ch + tail, caret: head.length + ch.length, pending: null };
    } else {
      // Mangal (InScript)
      const resolved = resolvePhysicalKey(e);
      if (!resolved) return;
      let ch = null;
      if (e.altKey || isAltGr) {
        const base = resolveAltGrKey(e);
        const layer = e.shiftKey ? MANGAL_ALTGR_SHIFT_KEYMAP : NUKTA_KEYMAP;
        ch = base ? layer[base] ?? null : null;
      } else {
        ch = MANGAL_KEYMAP[resolved] ?? null;
      }
      if (!ch) return;
      result = { text: head + ch + tail, caret: head.length + ch.length, pending: null };
    }

    if (!result) return;
    e.preventDefault();
    replaceText(result.text, result.caret, result.pending, text, start);
  };

  const handleCopy = async (asUnicode) => {
    const str = asUnicode ? kru2uni(text) : text;
    const ok = await copyToClipboard(str);
    showNotice(ok ? "कॉपी हो गया ✓" : "कॉपी नहीं हो सका");
  };

  const handleDownload = () => {
    downloadTxt(isKruti ? kru2uni(text) : text);
  };

  const handleClear = () => {
    if (text.length === 0) return;
    if (!window.confirm("पूरा text मिट जाएगा। क्या आप सुनिश्चित हैं?")) return;
    replaceText("", 0, null, text, text.length);
    taRef.current?.focus();
  };

  const trimmed = text.trim();
  const wordCount = trimmed ? trimmed.split(/\s+/).length : 0;

  const btnBase = "px-3 py-1.5 rounded-lg text-xs transition-all";
  const noFocusSteal = (e) => e.preventDefault(); // button dabane par textarea ka cursor na jaye

  return (
    <div className="flex flex-col gap-4 max-w-4xl mx-auto w-full py-8">
      {/* ── Upar: wapas + title ── */}
      <div className="flex items-center gap-3">
        <button
          onClick={onExit}
          className={`btn-hover shrink-0 px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-colors ${t.btn}`}
        >
          ← Typing Test
        </button>
        <p className={`flex-1 text-center text-sm font-medium ${t.textNormal}`}>📝 Notepad</p>
        <span className="shrink-0 w-[96px]" />
      </div>

      {/* ── Tabs: Notepad | Custom Typing (Custom tab tabhi dikhta hai jab onCustom diya ho) ── */}
      {onCustom && (
        <div className="flex justify-center gap-2 flex-wrap">
          <button
            onMouseDown={noFocusSteal}
            className={`px-5 py-1.5 rounded-lg text-sm font-medium transition-all ${t.glassButtonActive} ${t.textNormal}`}
          >
            📝 Notepad
          </button>
          <button
            onMouseDown={noFocusSteal}
            onClick={onCustom}
            className={`px-5 py-1.5 rounded-lg text-sm font-medium transition-all ${t.glassButton} ${t.textMuted}`}
          >
            ⌨ Custom Typing
          </button>
        </div>
      )}

      {/* ── Layout chunao ── */}
      <div className="flex justify-center gap-2 flex-wrap">
        {LAYOUTS.map((l) => (
          <button
            key={l.id}
            onMouseDown={noFocusSteal}
            onClick={() => switchLayout(l.id)}
            className={`px-4 py-1.5 rounded-lg text-sm transition-all ${
              layout === l.id ? `${t.glassButtonActive} ${t.textNormal}` : `${t.glassButton} ${t.textMuted}`
            }`}
          >
            {l.label}
          </button>
        ))}
      </div>

      {/* ── Layout ke hisaab se chhoti hint ── */}
      {layout === "gail" && (
        <p className={`text-center text-xs ${t.textMuted}`}>
          GAIL में छोटी इ की मात्रा (ि) व्यंजन से <strong>पहले</strong> और रेफ (Shift+Z) अक्षर के <strong>बाद</strong> टाइप होता है — ङ, ञ और ! ? % + = जैसे चिन्ह <strong>Right Alt</strong> से
        </p>
      )}
      {layout === "mangal" && (
        <p className={`text-center text-xs ${t.textMuted}`}>
          देवनागरी अंक, ॐ, ढ़, फ़ जैसे अक्षर <strong>Right Alt</strong> (और कुछ में Shift भी) के साथ बनते हैं
        </p>
      )}
      {isKruti && (
        <p className={`text-center text-xs ${t.textMuted}`}>
          Kruti Dev text असल में English अक्षरों में सेव होता है और Kruti Dev font में हिंदी दिखता है — Word आदि में डालने के लिए नीचे "Unicode कॉपी" दबाएं
        </p>
      )}

      {/* ── Textarea ── */}
      <textarea
        ref={taRef}
        value={text}
        onChange={handleChange}
        onKeyDown={handleKeyDown}
        onMouseDown={() => {
          pendingRef.current = null;
        }}
        spellCheck={false}
        autoFocus
        placeholder={isKruti ? "यहाँ टाइप करें... (Kruti Dev)" : "यहाँ टाइप करें..."}
        className={`w-full rounded-xl p-5 resize-y outline-none ${t.glassCard} ${t.textNormal}`}
        style={{ fontFamily, fontSize, lineHeight: 1.8, minHeight: "50vh" }}
      />

      {/* ── Ginti + notice ── */}
      <div className={`flex items-center justify-between text-xs ${t.textMuted}`}>
        <span>
          शब्द: <strong className={t.textNormal}>{wordCount}</strong> · अक्षर:{" "}
          <strong className={t.textNormal}>{text.length}</strong>
        </span>
        <span className="h-4">{notice}</span>
      </div>

      {/* ── Buttons ── */}
      <div className="flex flex-wrap items-center justify-center gap-2">
        <button onMouseDown={noFocusSteal} onClick={undo} className={`${btnBase} ${t.glassButton} ${t.textNormal}`}>
          ↶ Undo
        </button>
        <button
          onMouseDown={noFocusSteal}
          onClick={() => handleCopy(false)}
          className={`${btnBase} ${t.glassButton} ${t.textNormal}`}
        >
          📋 {isKruti ? "Kruti Dev कॉपी" : "कॉपी"}
        </button>
        {isKruti && (
          <button
            onMouseDown={noFocusSteal}
            onClick={() => handleCopy(true)}
            className={`${btnBase} ${t.glassButton} ${t.textNormal}`}
          >
            🔤 Unicode कॉपी
          </button>
        )}
        <button
          onMouseDown={noFocusSteal}
          onClick={handleDownload}
          className={`${btnBase} ${t.glassButton} ${t.textNormal}`}
        >
          ⬇ {isKruti ? "Unicode .txt" : ".txt डाउनलोड"}
        </button>
        <button onMouseDown={noFocusSteal} onClick={handleClear} className={`${btnBase} ${t.glassButton} ${t.textMuted}`}>
          🗑 Clear
        </button>
        <span className="mx-1 opacity-30">|</span>
        <button
          onMouseDown={noFocusSteal}
          onClick={() => setFontSize((s) => Math.max(14, s - 2))}
          className={`${btnBase} ${t.glassButton} ${t.textNormal}`}
        >
          A−
        </button>
        <button
          onMouseDown={noFocusSteal}
          onClick={() => setFontSize((s) => Math.min(56, s + 2))}
          className={`${btnBase} ${t.glassButton} ${t.textNormal}`}
        >
          A+
        </button>
        <button
          onMouseDown={noFocusSteal}
          onClick={() => setShowKeyboard((v) => !v)}
          className={`${btnBase} ${showKeyboard ? `${t.glassButtonActive} ${t.textNormal}` : `${t.glassButton} ${t.textMuted}`}`}
        >
          ⌨ कीबोर्ड {showKeyboard ? "छुपाएं" : "दिखाएं"}
        </button>
      </div>

      {/* ── On-screen keyboard (sirf layout dekhne ke liye) ── */}
      {showKeyboard && (
        <VirtualKeyboard
          nextKey={null}
          mode={layout === "gail" ? "gailu" : layout}
          theme={theme}
          themeStyles={t}
        />
      )}

      <p className={`text-center text-[11px] ${t.textMuted}`}>
        आपका text इसी browser में अपने-आप सेव रहता है — पेज बंद करके वापस आने पर भी मिलेगा।
      </p>
    </div>
  );
}