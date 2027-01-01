import { useEffect, useState, useCallback, useRef, useMemo } from "react";
import {
  createInitialState,
  appendChar,
  setTyped,
  backspace,
  reopenPreviousWord,
  commitWord,
  checkTimeout,
  computeStats,
  computeSscStats,
} from "../engine/engine";
import { resolvePhysicalKey, resolveAltGrKey } from "../engine/physicalKey";
import { MANGAL_KEYMAP, NUKTA_KEYMAP, MANGAL_ALTGR_SHIFT_KEYMAP } from "../layouts/mangal-keymap";
import { resolveGailKey, gailApply, gailPlan } from "../layouts/gail-engine";
import { EXAM_CONFIGS } from "../lessons/examConfig";
import { resolveChapters } from "../lessons/contentResolver";

const IGNORED_KEYS = new Set([
  "Shift", "Control", "Alt", "AltGraph", "Meta", "CapsLock", "Tab", "Escape",
  "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown",
  "F1", "F2", "F3", "F4", "F5", "F6", "F7", "F8", "F9", "F10", "F11", "F12",
]);

const LAYOUT_LABELS = {
  inscript: "Mangal (InScript)",
  gail: "Mangal (Remington GAIL)",
  krutidev: "Krutidev 010",
};

// Pehli screen (exam list) ka navigation entry
const ROOT_ENTRY = { examKey: null, layout: null, chapterIndex: null };

// GAIL ka "pending ि" marker (gail-engine.ts me PENDING_I) — screen par nahi dikhana chahiye
const PENDING_MARK = /\uE000/g;

const round2 = (n) => Math.round(n * 100) / 100;

// Link se aaye naam (jaise "cpct") ko asli exam key me badalta hai.
// Na mile to null deta hai, aur tab normal exam list hi dikhti hai.
function resolveInitialExam(param) {
  if (!param) return null;
  const p = String(param).trim().toLowerCase();
  if (!p) return null;
  const keys = Object.keys(EXAM_CONFIGS);
  return (
    keys.find((k) => k.toLowerCase() === p) ??
    keys.find((k) => String(EXAM_CONFIGS[k].label || "").toLowerCase() === p) ??
    null
  );
}

// Sirf "krutidev" raw Kruti-Dev keys use karta hai.
function isRawGlyphLayout(layout) {
  return layout === "krutidev";
}

// ── GAIL helpers ──
function normGail(s) {
  return s.normalize("NFC");
}

const gailTypeableCache = new Map();
function gailTypeable(word) {
  if (!gailTypeableCache.has(word)) gailTypeableCache.set(word, gailPlan(word, "", true) !== null);
  return gailTypeableCache.get(word);
}
function prepareChapterText(text, layout) {
  if (layout !== "gail") return text;
  const words = normGail(text).split(/\s+/).filter(Boolean);
  const typeable = words.filter(gailTypeable);
  return (typeable.length > 0 ? typeable : words).join(" ");
}

function maxWordsBackFor(backspaceMode) {
  if (backspaceMode === "full") return Infinity;
  if (backspaceMode === "currentPlusOneWord") return 1;
  return 0; // "currentWordOnly" aur "none" dono ke liye 0
}

function buildLoopedParagraph(chapterText, durationSeconds) {
  const targetWords = Math.ceil((durationSeconds / 60) * 100);
  const chapterWordCount = chapterText.split(/\s+/).filter(Boolean).length;
  const repeats = Math.max(1, Math.ceil(targetWords / chapterWordCount));
  return Array(repeats).fill(chapterText).join(" ");
}

// Result screen ke liye: exam ke scoring ke hisaab se saari cheezein ek jagah banata hai
// backspaces = test ke dauran Backspace dabane ki ginti (sirf MP HC me kaam aati hai)
function buildResult(config, state, elapsedMs, backspaces) {
  const method = config.scoreMethod;
  const scoredMs = Math.min(elapsedMs, state.durationMs);
  const minutes = scoredMs / 60000;
  const rule = config.passRule;

  const cards = []; // { value, label, bad }
  const lines = []; // { ok, text }
  let headValue = 0;
  let headLabel = "Net WPM";
  let note = null;

  const speedLine = (value, unit) => {
    if (!rule) return;
    lines.push({
      ok: value >= rule.minNetWpm,
      text: `Speed: ${value} / ${rule.minNetWpm} ${unit}`,
    });
  };

  if (method === "ssc") {
    // SSC: E = Full + 0.5 x Half; Net = (gross shabd - E) / minute
    const s = computeSscStats(state, scoredMs);
    headValue = s.netWpm;
    cards.push(
      { value: s.grossWpm, label: "Gross WPM" },
      { value: s.fullMistakes, label: "Full Mistakes", bad: true },
      { value: s.halfMistakes, label: "Half Mistakes", bad: true },
      { value: `${s.errorPercent}%`, label: "Error %" }
    );
    speedLine(s.netWpm, "WPM");
    if (rule && rule.maxErrorPercent !== undefined) {
      lines.push({
        ok: s.errorPercent <= rule.maxErrorPercent,
        text: `Error ${s.errorPercent}% (max ${rule.maxErrorPercent}%)`,
      });
    }
    if (rule && rule.maxErrorPercentUR !== undefined) {
      lines.push({
        ok: s.errorPercent <= rule.maxErrorPercentUR,
        text: `Error ${s.errorPercent}% (UR ke liye max ${rule.maxErrorPercentUR}%)`,
      });
    }
    if (rule && rule.maxErrorPercentOther !== undefined) {
      lines.push({
        ok: s.errorPercent <= rule.maxErrorPercentOther,
        text: `Error ${s.errorPercent}% (baaki categories ke liye max ${rule.maxErrorPercentOther}%)`,
      });
    }
  } else if (method === "upsssc") {
    // UPSSSC: E = F + 0.5 H; pehli `free` galtiyan maaf, uske baad har galti par `perMistake` shabd kate
    const s = computeSscStats(state, scoredMs);
    const free = config.scoring?.freeMistakes ?? 5;
    const perMistake = config.scoring?.penaltyWords ?? 5;
    const penaltyWords = Math.max(0, s.errors - free) * perMistake;
    const net = minutes > 0 ? round2(Math.max(0, s.grossWords - penaltyWords) / minutes) : 0;
    headValue = net;
    cards.push(
      { value: s.grossWpm, label: "Gross WPM" },
      { value: s.fullMistakes, label: "Full Mistakes", bad: true },
      { value: s.halfMistakes, label: "Half Mistakes", bad: true },
      { value: s.errors, label: "Total Errors (E)", bad: true },
      { value: penaltyWords, label: "Penalty Words" }
    );
    speedLine(net, "WPM");
    note = `UPSSSC me E = Full + 0.5 × Half. Pehli ${free} galtiyan maaf hain, uske baad har galti par ${perMistake} shabd kat'te hain.`;
  } else if (method === "cpct") {
    // CPCT: sirf SAHI shabd gine jate hain, galat shabd par koi deduction nahi
    const base = computeStats(state, scoredMs);
    const net = minutes > 0 ? round2(base.correctWords / minutes) : 0;
    headValue = net;
    headLabel = "NWPM";
    cards.push(
      { value: minutes > 0 ? round2((base.correctWords + base.incorrectWords) / minutes) : 0, label: "Gross WPM" },
      { value: base.incorrectWords, label: "Galat Shabd (gine nahi gaye)", bad: true }
    );
    speedLine(net, "NWPM");
    note = "Is exam me sirf poore aur sahi shabd gine jate hain. Har department apna minimum khud tay karta hai.";
  } else if (method === "rssbMarks") {
    // RSSB LDC: marks = sahi shabd x marksPerWord (max maxMarks)
    const base = computeStats(state, scoredMs);
    const per = config.scoring?.marksPerWord ?? 0.0625;
    const maxMarks = config.scoring?.maxMarks ?? 25;
    const qualify = config.scoring?.qualifyMarks ?? 9;
    const marks = round2(Math.min(maxMarks, base.correctWords * per));
    headValue = marks;
    headLabel = `Marks (${maxMarks} me se)`;
    cards.push(
      { value: base.correctWords, label: "Sahi Shabd" },
      { value: base.incorrectWords, label: "Galat Shabd (gine nahi gaye)", bad: true },
      { value: minutes > 0 ? round2(base.correctWords / minutes) : 0, label: "Sahi Shabd / Minute" }
    );
    lines.push({ ok: marks >= qualify, text: `Marks: ${marks} / ${qualify} (qualifying minimum)` });
    note = `Is exam me har sahi shabd ke ${per} marks milte hain. Qualify karne ke liye kam se kam ${qualify} marks chahiye.`;
  } else if (method === "ahcMarks") {
    // Allahabad HC: sirf pehle `passageWords` shabd gine jate hain (paragraph ke bahar ke shabd ignore).
    // Har galti = 1 FULL mistake (half nahi). Marks = sahi shabd x marksPerWord (25 / 250 = 0.1).
    const cap = config.scoring?.passageWords ?? 250;
    const per = config.scoring?.marksPerWord ?? 0.1;
    const maxMarks = config.scoring?.maxMarks ?? 25;
    const qualify = config.scoring?.qualifyMarks ?? 10;
    const n = Math.min(cap, state.wordResults.length);
    let correct = 0;
    let wrong = 0;
    for (let i = 0; i < n; i++) {
      if (state.wordResults[i] === "correct") correct++;
      else if (state.wordResults[i] === "incorrect") wrong++;
    }
    const marks = round2(Math.min(maxMarks, correct * per));
    const netSpeed = minutes > 0 ? round2(correct / minutes) : 0;
    headValue = marks;
    headLabel = `Marks (${maxMarks} me se)`;
    cards.push(
      { value: correct, label: "Sahi Shabd" },
      { value: wrong, label: "Galat Shabd (Full Mistake)", bad: true },
      { value: netSpeed, label: "Net WPM" }
    );
    lines.push({ ok: marks >= qualify, text: `Marks: ${marks} / ${qualify} (har bhasha me qualifying minimum)` });
    speedLine(netSpeed, "WPM");
    note = `Is exam me paragraph ke sirf pehle ${cap} shabd gine jate hain. Har galti 1 full mistake hai (${per} marks).`;
  } else if (method === "mphcMarks") {
    // MP High Court JJA: marks = maxMarks - perWrongWord x (galat + chhoote shabd) - perBackspace x Backspace presses
    // Paragraph ke sirf pehle `passageWords` shabd gine jate hain; jo shabd type hi nahi hue wo "chhoote" hain.
    const cap = config.scoring?.passageWords ?? 300;
    const maxMarks = config.scoring?.maxMarks ?? 40;
    const perWord = config.scoring?.perWrongWord ?? 0.5;
    const perBs = config.scoring?.perBackspace ?? 0.1;
    const n = Math.min(cap, state.wordResults.length);
    let correct = 0;
    let wrong = 0;
    for (let i = 0; i < n; i++) {
      if (state.wordResults[i] === "correct") correct++;
      else if (state.wordResults[i] === "incorrect") wrong++;
    }
    const missed = Math.max(0, cap - correct - wrong);
    const wordDeduction = (wrong + missed) * perWord;
    const bsDeduction = backspaces * perBs;
    const marks = round2(Math.max(0, maxMarks - wordDeduction - bsDeduction));
    headValue = marks;
    headLabel = `Marks (${maxMarks} me se)`;
    cards.push(
      { value: correct, label: "Sahi Shabd" },
      { value: wrong, label: "Galat Shabd", bad: true },
      { value: missed, label: "Chhoote Shabd", bad: true },
      { value: backspaces, label: "Backspace Presses", bad: true },
      { value: minutes > 0 ? round2(correct / minutes) : 0, label: "NWPM (sahi shabd / min)" }
    );
    const qualifyMarks = config.scoring?.qualifyMarks;
    if (qualifyMarks !== undefined) {
      // Assistant Gr-3: UR/OBC ke liye 55% (27.5 / 50). Baaki categories note me likhi hain.
      lines.push({
        ok: marks >= qualifyMarks,
        text: `Marks: ${marks} / ${qualifyMarks} (UR / OBC ke liye qualifying minimum)`,
      });
    }
    note =
      `Is exam me har galat ya chhoote shabd par ${perWord} marks aur har Backspace press par ${perBs} marks kat'te hain ` +
      `(kate: ${round2(wordDeduction)} + ${round2(bsDeduction)}). ` +
      (qualifyMarks !== undefined
        ? "Qualifying: UR/OBC 55%, EWS 49.5%, SC 45%, ST/PwD 40% — apni notification se milayein."
        : "Qualifying minimum advertisement me nahi diya gaya — notice se milayein.");
  } else {
    // Purana hisaab (ab koi exam use nahi karta)
    const old = computeStats(state, elapsedMs);
    headValue = old.netWpmRSMSSB;
    cards.push(
      { value: old.grossWpm, label: "Gross WPM" },
      { value: old.incorrectWords, label: "Wrong Words", bad: true }
    );
  }

  return { headValue, headLabel, cards, lines, note };
}

export default function ExamMode({ onExit, theme, themeStyles: t, initialExam }) {
  // Agar link se exam aaya (jaise ?exam=cpct) to wahi exam pehle se chuna hua shuru hoga
  const [startKey] = useState(() => resolveInitialExam(initialExam));

  const [examKey, setExamKey] = useState(startKey);
  const [layout, setLayout] = useState(null);
  const [chapterIndex, setChapterIndex] = useState(null);
  const [state, setState] = useState(null);
  const [now, setNow] = useState(() => Date.now());

  // Backspace dabane ki ginti (MP HC me har press par 0.10 marks kat'te hain)
  const backspaceCountRef = useRef(0);

  // ── Navigation history (browser jaisa Back / Forward) ──
  // Link se aaye to history me [exam list, chuna hua exam] hoti hai, taaki Back dabane par exam list mile
  const [history, setHistory] = useState(() =>
    startKey ? [ROOT_ENTRY, { examKey: startKey, layout: null, chapterIndex: null }] : [ROOT_ENTRY]
  );
  const [pos, setPos] = useState(() => (startKey ? 1 : 0));

  const config = examKey ? EXAM_CONFIGS[examKey] : null;
  const needsLayoutChoice = config && config.layouts.length > 1;
  const activeLayout = config ? layout ?? (config.layouts.length === 1 ? config.layouts[0] : null) : null;

  const chapters = config && activeLayout ? resolveChapters(config.contentCategories, activeLayout) : [];
  const activeChapter = chapterIndex !== null ? chapters[chapterIndex] : null;

  const hiddenInputRef = useRef(null);

  const activeWordRef = useRef(null);
  const passageRef = useRef(null);
  const typedBoxRef = useRef(null);
  const lastLineTopRef = useRef(0);

  useEffect(() => {
    const container = passageRef.current;
    const activeEl = activeWordRef.current;

    if (container && activeEl) {
      const containerRect = container.getBoundingClientRect();
      const activeRect = activeEl.getBoundingClientRect();
      const relativeTop = activeRect.top - containerRect.top + container.scrollTop;

      if (relativeTop !== lastLineTopRef.current) {
        lastLineTopRef.current = relativeTop;
        container.scrollTo({ top: relativeTop, behavior: "smooth" });
      }
    }
    if (typedBoxRef.current) {
      typedBoxRef.current.scrollTop = typedBoxRef.current.scrollHeight;
    }
  }, [state?.wordIndex]);

  useEffect(() => {
    if (activeLayout === "krutidev" && state && !state.finished) {
      hiddenInputRef.current?.focus();
    }
  }, [activeLayout, state]);

  function refocusHiddenInput() {
    if (activeLayout === "krutidev" && state && !state.finished) {
      hiddenInputRef.current?.focus();
    }
  }

  // Ek navigation entry ko screen par lagata hai (exam / layout / chapter set karta hai)
  const applyNav = (entry) => {
    let nextState = null;
    let nextIdx = null;

    if (entry.examKey && entry.chapterIndex !== null) {
      const cfg = EXAM_CONFIGS[entry.examKey];
      const lay = entry.layout ?? (cfg.layouts.length === 1 ? cfg.layouts[0] : null);
      const chs = lay ? resolveChapters(cfg.contentCategories, lay) : [];
      const chapter = chs[entry.chapterIndex];
      if (chapter) {
        nextIdx = entry.chapterIndex;
        nextState = createInitialState(
          buildLoopedParagraph(prepareChapterText(chapter.text, lay), cfg.durationSeconds),
          cfg.durationSeconds * 1000
        );
      }
    }

    backspaceCountRef.current = 0;
    setExamKey(entry.examKey);
    setLayout(entry.layout);
    setChapterIndex(nextIdx);
    setState(nextState);
    if (nextState) setNow(Date.now());
  };

  const pushNav = (entry) => {
    setHistory((h) => [...h.slice(0, pos + 1), entry]);
    setPos(pos + 1);
    applyNav(entry);
  };

  const canForward = pos < history.length - 1;

  const goBack = () => {
    if (pos === 0) {
      if (onExit) onExit();
      return;
    }
    setPos(pos - 1);
    applyNav(history[pos - 1]);
  };

  const goForward = () => {
    if (!canForward) return;
    setPos(pos + 1);
    applyNav(history[pos + 1]);
  };

  const jumpTo = (i) => {
    if (i === pos) return;
    setPos(i);
    applyNav(history[i]);
  };

  const selectExam = (key) => {
    pushNav({ examKey: key, layout: null, chapterIndex: null });
  };

  const selectLayout = (l) => {
    pushNav({ examKey, layout: l, chapterIndex: null });
  };

  const startChapter = (idx) => {
    pushNav({ examKey, layout, chapterIndex: idx });
  };

  const restartChapter = useCallback(() => {
    if (!examKey || chapterIndex === null) return;
    const cfg = EXAM_CONFIGS[examKey];
    const chapter = chapters[chapterIndex];
    backspaceCountRef.current = 0;
    setState(createInitialState(buildLoopedParagraph(prepareChapterText(chapter.text, activeLayout), cfg.durationSeconds), cfg.durationSeconds * 1000));
    setNow(Date.now());
  }, [examKey, chapterIndex, chapters, activeLayout]);

  // Keyboard input
  useEffect(() => {
    if (!config || !state || !activeLayout) return;

    function handleKeyDown(e) {
      if (state.finished) return;
      if (IGNORED_KEYS.has(e.key)) return;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "v") {
        e.preventDefault();
        return;
      }

      if (activeLayout === "krutidev" && e.altKey && e.code && e.code.startsWith("Numpad")) {
        return;
      }

      e.preventDefault();

      if (e.code === "Space") {
        setState((prev) => commitWord(prev));
        setNow(Date.now());
        return;
      }

      if (e.code === "Backspace") {
        if (config.backspaceMode === "none") return;
        // Har Backspace press ginte hain (MP HC me 0.10 marks per press)
        backspaceCountRef.current += 1;
        setState((prev) =>
          prev.typed.length > 0
            ? backspace(prev)
            : reopenPreviousWord(prev, maxWordsBackFor(config.backspaceMode))
        );
        return;
      }

      // ── Remington GAIL: key -> seedha Unicode (gail-engine) ──
      if (activeLayout === "gail") {
        const gailKey = resolveGailKey(e);
        if (!gailKey) return;
        setState((prev) => {
          const nextTyped = normGail(gailApply(prev.typed, gailKey));
          return nextTyped === prev.typed ? prev : setTyped(prev, nextTyped);
        });
        return;
      }

      let charToAppend = null;

      if (isRawGlyphLayout(activeLayout)) {
        charToAppend = resolvePhysicalKey(e);
      } else if (e.altKey) {
        const base = resolveAltGrKey(e);
        const layer = e.shiftKey ? MANGAL_ALTGR_SHIFT_KEYMAP : NUKTA_KEYMAP;
        charToAppend = base ? layer[base] ?? null : null;
      } else {
        const resolvedKey = resolvePhysicalKey(e);
        charToAppend = resolvedKey ? MANGAL_KEYMAP[resolvedKey] : null;
      }

      if (!charToAppend) return;
      setState((prev) => appendChar(prev, charToAppend));
    }

    function handleHiddenInput(e) {
      if (activeLayout !== "krutidev") return;
      const typedChar = e.target.value;
      e.target.value = "";
      if (!typedChar) return;
      if (state.finished) return;
      setState((prev) => appendChar(prev, typedChar));
    }

    window.addEventListener("keydown", handleKeyDown);
    const hiddenInput = hiddenInputRef.current;
    hiddenInput?.addEventListener("input", handleHiddenInput);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      hiddenInput?.removeEventListener("input", handleHiddenInput);
    };
  }, [state, config, activeLayout]);

  // Timer
  useEffect(() => {
    if (!state || state.finished) return;
    const interval = setInterval(() => {
      const t = Date.now();
      setNow(t);
      setState((prev) => (prev ? checkTimeout(prev, t) : prev));
    }, 250);
    return () => clearInterval(interval);
  }, [state?.finished]);

  const fontFamily = isRawGlyphLayout(activeLayout)
    ? "'Kruti Dev 010', sans-serif"
    : "'Noto Sans Devanagari', 'Mangal', 'Arial Unicode MS', sans-serif";

  // ── Back / Forward bar (har screen ke upar) ──
  const crumbs = history.slice(0, pos + 1).map((entry, i) => {
    if (i === 0) return { label: "Exam Mode" };
    if (entry.chapterIndex !== null) {
      return { label: activeChapter?.title ?? `Chapter ${entry.chapterIndex + 1}`, isChapter: true };
    }
    if (entry.layout) return { label: LAYOUT_LABELS[entry.layout] };
    return { label: EXAM_CONFIGS[entry.examKey]?.label ?? "" };
  });

  const navBar = (
    <div className="flex items-center gap-2 w-full mb-2">
      <button
        onClick={goBack}
        className={`btn-hover shrink-0 px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-colors ${t.btn}`}
        title={pos === 0 ? "Exam Mode se bahar" : "Peeche jao"}
      >
        {pos === 0 ? "← Exit" : "← Back"}
      </button>

      <div className={`flex-1 min-w-0 flex flex-wrap items-center justify-center gap-x-1 gap-y-0.5 text-xs ${t.textMuted}`}>
        {crumbs.map((c, i) => (
          <span key={i} className="flex items-center gap-1 min-w-0">
            {i > 0 && <span className="opacity-50">›</span>}
            {i === pos ? (
              <span
                className={`${t.textNormal} font-medium truncate`}
                style={c.isChapter ? { fontFamily } : undefined}
              >
                {c.label}
              </span>
            ) : (
              <button
                onClick={() => jumpTo(i)}
                className="underline opacity-80 hover:opacity-100 truncate"
              >
                {c.label}
              </button>
            )}
          </span>
        ))}
      </div>

      <button
        onClick={goForward}
        disabled={!canForward}
        className={`btn-hover shrink-0 px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-colors disabled:opacity-30 disabled:cursor-not-allowed ${t.btn}`}
        title="Aage jao"
      >
        Forward →
      </button>
    </div>
  );

  // ── SCREEN 1: Exam picker ──
  const passageWords = useMemo(
    () =>
      state?.words.map((word, idx) => (
        <span key={idx} ref={idx === state.wordIndex ? activeWordRef : null}>
          {word}{" "}
        </span>
      )),
    [state?.words, state?.wordIndex]
  );

  if (!config) {
    return (
      <div className="flex flex-col gap-3 max-w-2xl mx-auto w-full py-8">
        {navBar}
        <p className={`text-sm text-center ${t.textMuted} mb-2`}>
          Apna exam chuno — duration, backspace rule aur layout automatically set ho jayenge
        </p>
        {Object.entries(EXAM_CONFIGS).map(([key, cfg]) => (
          <button
            key={key}
            onClick={() => selectExam(key)}
            className={`text-left px-4 py-3 rounded-xl text-sm transition-all ${t.glassButton} ${t.textNormal}`}
          >
            <span className="font-medium">{cfg.label}</span>
            <span className={`ml-2 text-xs ${t.textMuted}`}>
              {cfg.fullName} · {Math.round(cfg.durationSeconds / 60)} min
            </span>
          </button>
        ))}
      </div>
    );
  }

  // ── SCREEN 2: Layout picker ──
  if (needsLayoutChoice && !activeLayout) {
    return (
      <div className="flex flex-col gap-3 max-w-2xl mx-auto w-full py-8">
        {navBar}
        <p className={`text-sm text-center ${t.textMuted} mb-2`}>
          {config.label} — apna keyboard layout chuno
        </p>
        {config.layouts.map((l) => (
          <button
            key={l}
            onClick={() => selectLayout(l)}
            className={`text-left px-4 py-3 rounded-xl text-sm transition-all ${t.glassButton} ${t.textNormal}`}
          >
            <span className="font-medium">{LAYOUT_LABELS[l]}</span>
          </button>
        ))}
      </div>
    );
  }

  // ── SCREEN 3: Chapter picker ──
  if (chapterIndex === null) {
    return (
      <div className="flex flex-col gap-3 max-w-2xl mx-auto w-full py-8">
        {navBar}
        <p className={`text-sm text-center ${t.textMuted} mb-2`}>
          {config.label} ({LAYOUT_LABELS[activeLayout]}) — ek chapter चुनो
        </p>
        {chapters.map((chapter, idx) => {
          const wordCount = chapter.text.split(/\s+/).filter(Boolean).length;
          return (
            <button
              key={chapter.id}
              onClick={() => startChapter(idx)}
              className={`text-left px-4 py-3 rounded-xl text-sm transition-all ${t.glassButton} ${t.textNormal}`}
              style={{ fontFamily }}
            >
              <span className="font-medium">
                {idx + 1}. {chapter.title}
              </span>
              <span className={`ml-2 text-xs ${t.textMuted}`} style={{ fontFamily: "inherit" }}>
                {wordCount} शब्द
              </span>
            </button>
          );
        })}
      </div>
    );
  }

  const elapsedMs = state.startTime ? now - state.startTime : 0;
  const remainingSeconds = state.startTime
    ? Math.max(0, Math.ceil((state.durationMs - elapsedMs) / 1000))
    : Math.round(state.durationMs / 1000);
  const formattedTime = `${Math.floor(remainingSeconds / 60)}:${String(remainingSeconds % 60).padStart(2, "0")}`;
  const timeColor =
    remainingSeconds <= 10 ? t.timeDanger : remainingSeconds <= 30 ? t.timeWarn : t.timeSafe;

  // ── SCREEN 4: Result ──
  if (state.finished) {
    const result = buildResult(config, state, elapsedMs, backspaceCountRef.current);

    return (
      <div className="flex flex-col items-center gap-6 max-w-2xl mx-auto w-full py-8">
        {navBar}
        <p className={`text-sm uppercase tracking-widest ${t.textMuted}`}>
          {config.fullName} · {LAYOUT_LABELS[activeLayout]}
        </p>
        <div className="text-center">
          <p className={`text-[clamp(3rem,10vw,6rem)] font-bold tabular-nums ${t.textNormal}`}>{result.headValue}</p>
          <p className={`text-xs uppercase tracking-widest mt-2 ${t.textMuted}`}>{result.headLabel}</p>
        </div>

        <div className="flex gap-4 flex-wrap justify-center">
          {result.cards.map((c, i) => (
            <div key={i} className={`text-center p-5 min-w-[110px] ${t.glassCard}`}>
              <p className={`text-3xl font-bold ${c.bad ? t.incorrect : t.textNormal}`}>{c.value}</p>
              <p className={`text-xs uppercase ${t.textMuted} mt-1`}>{c.label}</p>
            </div>
          ))}
        </div>

        {result.lines.length > 0 && (
          <div className={`w-full max-w-md p-4 text-center ${t.glassCard}`}>
            <p className={`text-xs uppercase tracking-wider ${t.textMuted} mb-2`}>
              {config.label} ka qualifying standard
            </p>
            {result.lines.map((l, i) => (
              <p key={i} className={`text-sm ${i > 0 ? "mt-1" : ""} ${l.ok ? t.correct : t.incorrect}`}>
                {l.ok ? "✓" : "✗"} {l.text}
              </p>
            ))}
            {result.note && <p className={`text-xs mt-2 ${t.textMuted}`}>{result.note}</p>}
          </div>
        )}
        {result.lines.length === 0 && result.note && (
          <p className={`text-xs ${t.textMuted} text-center max-w-md`}>{result.note}</p>
        )}

        <p className={`text-xs ${t.textMuted} text-center max-w-md`}>
          Exact threshold apni exam ki official notification mein check karo — ye score sirf practice ke liye hai.
        </p>
        <div className="flex gap-4 flex-wrap justify-center">
          <button
            onClick={restartChapter}
            className={`px-8 py-3 rounded-xl font-bold transition-all hover:scale-105 ${t.primaryButton}`}
          >
            फिर से कोशिश करें
          </button>
          <button
            onClick={goBack}
            className={`px-8 py-3 rounded-xl text-sm transition-all ${t.glassButton} ${t.textMuted}`}
          >
            दूसरा Chapter चुनें
          </button>
          {onExit && (
            <button onClick={onExit} className={`px-8 py-3 rounded-xl text-sm ${t.textMuted} underline`}>
              सामान्य Typing Test पर जाएं
            </button>
          )}
        </div>
      </div>
    );
  }

  // "आपकी टाइपिंग" me wahi dikhna chahiye jo user ne SACH me type kiya (galtiyan bhi).
  // GAIL ka pending-ि marker yahan se hata dete hain.
  const typedSoFar = (
    state.typedHistory.slice(0, state.wordIndex).map((w) => w ?? "").join(" ") +
    (state.wordIndex > 0 ? " " : "") +
    state.typed
  ).replace(PENDING_MARK, "");

  // ── SCREEN 5: Blind typing screen ──
  return (
    <div
      className="flex flex-col gap-6 max-w-4xl mx-auto w-full py-8"
      onContextMenu={(e) => e.preventDefault()}
      onClick={refocusHiddenInput}
    >
      <input
        ref={hiddenInputRef}
        tabIndex={-1}
        className="fixed opacity-0 pointer-events-none"
        style={{ top: 0, left: 0, width: 1, height: 1 }}
      />

      {navBar}

      <p className={`text-center text-xs ${t.textMuted} uppercase tracking-wider`}>
        {config.fullName} · {LAYOUT_LABELS[activeLayout]} — Backspace:{" "}
        {config.backspaceMode === "full" && "पूरी तरह Allowed"}
        {config.backspaceMode === "none" && "बंद"}
        {config.backspaceMode === "currentWordOnly" && "सिर्फ मौजूदा शब्द तक (Space के बाद lock)"}
        {config.backspaceMode === "currentPlusOneWord" && "मौजूदा + 1 पिछला शब्द"}
        {config.scoreMethod === "mphcMarks" && " · हर Backspace पर 0.10 अंक कटते हैं"}
      </p>
      {activeLayout === "gail" && (
        <p className={`text-center text-xs ${t.textMuted}`}>
          ङ, ञ और ! ? % + = जैसे चिन्ह <strong>Right Alt (AltGr)</strong> से बनते हैं
        </p>
      )}
      <button onClick={goBack} className={`mx-auto text-xs ${t.textMuted} underline`}>
        Chapter बदलें
      </button>

      <div className="text-center">
        <p className={`text-3xl font-bold font-mono tabular-nums ${timeColor}`}>{formattedTime}</p>
      </div>

      <div className={`p-6 shadow-xl ${t.glassCard}`}>
        <p className={`text-xs ${t.textMuted} mb-2 uppercase tracking-wider`}>Passage</p>
        <div
          ref={passageRef}
          className="text-xl leading-relaxed select-none overflow-y-auto hide-scrollbar flex flex-wrap gap-x-2"
          style={{ fontFamily, maxHeight: "7.5rem" }}
        >
          <span className={t.untyped}>
            {passageWords}
          </span>
        </div>
      </div>

      <div className={`p-6 shadow-xl ${t.glassCard}`}>
        <p className={`text-xs ${t.textMuted} mb-2 uppercase tracking-wider`}>आपकी टाइपिंग</p>
        <div
          ref={typedBoxRef}
          className={`text-xl leading-relaxed overflow-y-auto hide-scrollbar ${t.textNormal}`}
          style={{ fontFamily, maxHeight: "7.5rem" }}
        >
          {typedSoFar}
          <span
            className="inline-block w-0.5 h-5 animate-pulse ml-0.5 align-middle"
            style={{ backgroundColor: t.cursor }}
          />
        </div>
      </div>

      <button onClick={restartChapter} className={`mx-auto text-xs ${t.textMuted} underline`}>
        Reset
      </button>
    </div>
  );
}