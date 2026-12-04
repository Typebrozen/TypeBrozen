import { useEffect, useState, useCallback, useRef } from "react";
import { createPortal } from "react-dom";
import { createInitialState, appendChar, setTyped, backspace, commitWord, checkTimeout, computeStats } from "../engine/engine";
import { toGraphemeSpans } from "../engine/graphemes";
import { toKrutiSpans } from "../engine/krutiSpans";
import { resolvePhysicalKey, resolveAltGrKey } from "../engine/physicalKey";
import { getNextKeyInfo } from "../engine/nextKey";
import { getNextKrutiKeyInfo } from "../engine/krutiNextKey";
import { prepareCustomParagraph } from "../engine/customText";
import { MANGAL_KEYMAP, NUKTA_KEYMAP } from "../layouts/mangal-keymap";
import { resolveGailKey, gailLabelInfo, gailApply, gailPlan } from "../layouts/gail-engine";
import { HINDI_PARAGRAPHS, KRUTIDEV_PARAGRAPHS } from "../lessons/HindiParagraphs";
import VirtualKeyboard from "./VirtualKeyboard";
import ExamMode from "./ExamMode";
import { downloadResultPdf } from "../utils/downloadPdf";
import {
  playKeySound,
  playWrongSound,
  playVictorySound,
  playComboSound,
  playMilestoneSound,
  playComboBreakSound,
} from "../utils/sounds";

const IGNORED_KEYS = new Set([
  "Shift", "Control", "Alt", "AltGraph", "Meta", "CapsLock", "Tab", "Escape",
  "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown",
  "F1", "F2", "F3", "F4", "F5", "F6", "F7", "F8", "F9", "F10", "F11", "F12",
]);

const TIME_OPTIONS_MIN = [1, 2, 3, 5, 10, 15];

const TIME_EXAM_LABELS = {
  10: "SSC / Railway / Court",
  15: "CPCT",
};

const MODE_LABELS = {
  mangal: "Mangal (InScript)",
  gail: "Mangal (Remington GAIL)",
  krutidev: "Krutidev 010",
};

const DEFAULT_MINUTES = 1;
const MIN_WORDS = 70;
const WORDS_PER_MINUTE_TARGET = 80; // tez typist ke liye bhi text kam na pade
const MILESTONE_EVERY = 10; // har itne sahi words par celebration sound
const COMBO_BREAK_MIN = 5; // itni streak ke baad tootne par "whoomp" sound

// Shared fade/slide-in animation for mode switches (Time / Custom / Exam)
const MODE_TRANSITION_STYLE = `
  @keyframes modeFadeSlideIn {
    0% {
      opacity: 0;
      transform: translateY(10px);
    }
    100% {
      opacity: 1;
      transform: translateY(0);
    }
  }
  .mode-fade-in {
    animation: modeFadeSlideIn 0.32s ease-out both;
  }
  @keyframes comboPop {
    0% { transform: scale(0.7); opacity: 0.4; }
    60% { transform: scale(1.18); opacity: 1; }
    100% { transform: scale(1); opacity: 1; }
  }
  .combo-pop {
    animation: comboPop 0.25s ease-out both;
  }
`;

// Time ke hisaab se kitne words chahiye (1 min = 80 words, 15 min = 1200 words)
function wordsNeeded(seconds) {
  return Math.max(MIN_WORDS, Math.ceil((seconds / 60) * WORDS_PER_MINUTE_TARGET));
}

// transform (optional): har paragraph ko pehle badal deta hai (jaise GAIL ke liye
// untypeable words hatana). Khaali nikle to wo paragraph chhod diya jata hai.
// minWords: kam se kam itne words hone chahiye. Paragraphs khatam hone par
// dobara naye shuffle se chalte rahte hain (lagatar typing ke liye).
function randomParagraph(source, transform, minWords = MIN_WORDS) {
  const pieces = [];
  for (const s of source) {
    const p = transform ? transform(s) : s;
    if (p) pieces.push(p);
  }
  if (pieces.length === 0) return "";

  let combined = "";
  let wordCount = 0;
  let last = -1;

  while (wordCount < minWords) {
    const order = pieces.map((_, i) => i);
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    // naya round pichle round ke aakhri paragraph se shuru na ho
    if (order.length > 1 && order[0] === last) {
      [order[0], order[1]] = [order[1], order[0]];
    }
    for (const idx of order) {
      const piece = pieces[idx];
      combined = combined ? combined + " " + piece : piece;
      wordCount += piece.split(/\s+/).filter(Boolean).length;
      last = idx;
      if (wordCount >= minWords) break;
    }
  }

  return combined;
}

// ── GAIL helpers ──
// GAIL ab asli Remington GAIL jaisa kaam karta hai: har key seedha Unicode
// banati hai (koi Kruti Dev font ya converter nahi). Dono taraf (target aur
// typed) NFC me rakhe jate hain taaki ड़/ढ़ jaise nukta akshar ek jaise compare hon.
function normGail(s) {
  return s.normalize("NFC");
}

// Kya ye word GAIL (normal + Shift + Right Alt) se type ho sakta hai?
// Natija yaad rakha jata hai taaki baar-baar ginti na ho.
const gailTypeableCache = new Map();
function gailTypeable(word) {
  if (!gailTypeableCache.has(word)) {
    gailTypeableCache.set(word, gailPlan(word, "", true) !== null);
  }
  return gailTypeableCache.get(word);
}

// Text me se sirf wahi words rakhta hai jo GAIL se type ho sakte hain.
function gailFilterText(text) {
  return normGail(text).split(/\s+/).filter(Boolean).filter(gailTypeable).join(" ");
}

// Random paragraph banata hai, mode aur time ke hisaab se.
function makeRandomText(activeMode, seconds = DEFAULT_MINUTES * 60) {
  const minWords = wordsNeeded(seconds);
  if (activeMode === "krutidev") return randomParagraph(KRUTIDEV_PARAGRAPHS, undefined, minWords);
  if (activeMode === "gail") {
    return (
      randomParagraph(HINDI_PARAGRAPHS, gailFilterText, minWords) ||
      normGail(randomParagraph(HINDI_PARAGRAPHS, undefined, minWords))
    );
  }
  return randomParagraph(HINDI_PARAGRAPHS, undefined, minWords);
}

// Custom text ko GAIL ke liye taiyaar karta hai: Unicode me badalta hai aur
// wo words hata deta hai jo GAIL se type nahi ho sakte.
function prepareParagraphFor(activeMode, text) {
  if (activeMode === "gail") {
    const { paragraph, skippedCount } = prepareCustomParagraph(text, "mangal");
    const words = normGail(paragraph).split(/\s+/).filter(Boolean);
    const typeable = words.filter(gailTypeable);
    return {
      paragraph: typeable.join(" "),
      skippedCount: skippedCount + (words.length - typeable.length),
    };
  }
  return prepareCustomParagraph(text, activeMode);
}

// InScript / Krutidev: kya ab tak type hua text word ke shuru se match karta hai?
// (NFD me compare taaki ड़ jaise nukta akshar ek form ho ya do, fark na pade)
function isOffTrack(word, typed) {
  if (typed.length === 0) return false;
  return !word.normalize("NFD").startsWith(typed.normalize("NFD"));
}

// Keyboard par agli key kaun si dabani hai (GAIL).
// altGr: true ho to Right Alt (aur zaroorat ho to Shift) ke saath `label` wali key.
function getGailNextKey(word, typed) {
  if (typed === word) return { label: " ", shift: false };
  const plan = gailPlan(word, typed, true);
  if (!plan) return { label: "Backspace", shift: false }; // galat ho gaya — pehle mitao
  if (plan.length === 0) return { label: " ", shift: false };
  const info = gailLabelInfo(plan[0]);
  return { label: info.key, shift: info.shift, altGr: info.altGr };
}

function encouragement(cpm) {
  if (cpm >= 150) return "🏆 शानदार! सरकारी परीक्षा के लिए तैयार!";
  if (cpm >= 100) return "🔥 बहुत अच्छा! अभ्यास जारी रखें!";
  if (cpm >= 50) return "💪 अच्छी प्रगति!";
  return "🌱 रोज अभ्यास करते रहें!";
}

export default function HindiTypingTest({ theme, themeStyles: t }) {
  const [mode, setMode] = useState("mangal"); // "mangal" | "gail" | "krutidev"
  const [showExam, setShowExam] = useState(false);
  const [testMode, setTestMode] = useState("time"); // "time" | "custom"
  const [selectedTime, setSelectedTime] = useState(DEFAULT_MINUTES * 60);
  const [customText, setCustomText] = useState("");
  const [customReady, setCustomReady] = useState(false);
  const [customNotice, setCustomNotice] = useState(null);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [comboDisplay, setComboDisplay] = useState(0);
  // Custom me jo text start kiya tha (Forward button ke liye yaad rakhte hain)
  const [startedCustomText, setStartedCustomText] = useState(null);

  // Header (top-right corner, App.jsx) me Custom / Exam Mode buttons yahin se dikhte hain
  const [headerSlot, setHeaderSlot] = useState(null);
  useEffect(() => {
    setHeaderSlot(document.getElementById("header-actions-slot"));
  }, []);

  const [state, setState] = useState(() =>
    createInitialState(randomParagraph(HINDI_PARAGRAPHS), DEFAULT_MINUTES * 60 * 1000)
  );
  const [now, setNow] = useState(() => Date.now());
  const activeWordRef = useRef(null);
  const passageContainerRef = useRef(null);
  const lastLineTopRef = useRef(0);

  const hiddenInputRef = useRef(null);

  const comboRef = useRef(0);

  // ── Hamesha taaza state ──
  // Tez typing me React ka render aur useEffect thoda late hota hai. Agar sound /
  // Space ka faisla purane state par ho, to sahi key par bhi "wrong" baj sakta hai
  // ya Space ignore ho sakta hai. Isliye state ki ek copy ref me rakhte hain jo
  // har key par TURANT badalti hai; render ke liye setState alag se hota hai.
  const stateRef = useRef(state);
  const commit = useCallback((next) => {
    stateRef.current = next;
    setState(next);
  }, []);
  const update = useCallback((fn) => {
    const next = fn(stateRef.current);
    if (next !== stateRef.current) {
      stateRef.current = next;
      setState(next);
    }
  }, []);

  const prevFinishedRef = useRef(state.finished);
  useEffect(() => {
    if (state.finished && !prevFinishedRef.current) {
      playVictorySound();
    }
    prevFinishedRef.current = state.finished;
  }, [state.finished]);

  useEffect(() => {
    const container = passageContainerRef.current;
    const activeEl = activeWordRef.current;
    if (!container || !activeEl) return;

    const containerRect = container.getBoundingClientRect();
    const activeRect = activeEl.getBoundingClientRect();
    const relativeTop = activeRect.top - containerRect.top + container.scrollTop;

    if (relativeTop !== lastLineTopRef.current) {
      lastLineTopRef.current = relativeTop;
      container.scrollTo({ top: relativeTop, behavior: "smooth" });
    }
  }, [state.wordIndex]);

  const showTypingArea = testMode !== "custom" || customReady;
  useEffect(() => {
    if (mode === "krutidev" && showTypingArea) {
      hiddenInputRef.current?.focus();
    }
  }, [mode, showTypingArea]);

  function refocusHiddenInput() {
    if (mode === "krutidev" && showTypingArea) {
      hiddenInputRef.current?.focus();
    }
  }

  const reset = useCallback(
    (durationSeconds = selectedTime, activeMode = mode) => {
      comboRef.current = 0;
      setComboDisplay(0);
      if (testMode === "custom" && customReady) {
        const { paragraph } = prepareParagraphFor(activeMode, customText);
        commit(createInitialState(paragraph, durationSeconds * 1000));
      } else {
        commit(createInitialState(makeRandomText(activeMode, durationSeconds), durationSeconds * 1000));
      }
      setNow(Date.now());
    },
    [selectedTime, mode, testMode, customReady, customText, commit]
  );

  const handleSelectTime = (minutes) => {
    const seconds = minutes * 60;
    setSelectedTime(seconds);
    reset(seconds);
  };

  const handleSelectMode = (newMode) => {
    setMode(newMode);
    reset(selectedTime, newMode);
  };

  // Time <-> Custom badalna. Hamesha naya random paragraph banta hai
  // (taaki Custom se wapas aane par purana custom text na dikhe).
  const handleModeToggle = (m) => {
    setTestMode(m);
    setCustomReady(false);
    setCustomText("");
    setCustomNotice(null);
    setStartedCustomText(null);
    comboRef.current = 0;
    setComboDisplay(0);
    commit(createInitialState(makeRandomText(mode, selectedTime), selectedTime * 1000));
    setNow(Date.now());
  };

  // Header ka "Custom" button: dabane par Custom khulta hai, dobara dabane par wapas normal Time typing
  const handleCustomClick = () => {
    if (showExam) {
      setShowExam(false);
      handleModeToggle("custom");
      return;
    }
    handleModeToggle(testMode === "custom" ? "time" : "custom");
  };

  const handleStartCustom = () => {
    const { paragraph, skippedCount } = prepareParagraphFor(mode, customText);

    if (!paragraph) return;

    setCustomNotice(
      skippedCount > 0
        ? `${skippedCount} शब्द अभी छोड़ दिए गए हैं — जल्द ही सपोर्ट होंगे 🙂`
        : null
    );
    comboRef.current = 0;
    setComboDisplay(0);
    commit(createInitialState(paragraph, selectedTime * 1000));
    setCustomReady(true);
    setStartedCustomText(customText);
    setNow(Date.now());
  };

  // Custom ka Back button:
  //  - typing / result se -> wapas text paste screen (text bacha rehta hai)
  //  - paste screen se   -> wapas normal Time typing
  const handleCustomBack = () => {
    if (customReady) {
      setCustomReady(false);
      setCustomNotice(null);
      comboRef.current = 0;
      setComboDisplay(0);
      // purani chalti typing band: fresh (not-started) state taaki timer result na dikha de
      commit(createInitialState(makeRandomText(mode, selectedTime), selectedTime * 1000));
      setNow(Date.now());
    } else {
      handleModeToggle("time");
    }
  };

  // Forward: sirf tab jab wapas aaye ho aur text wahi ho jo pehle start kiya tha
  const canCustomForward =
    testMode === "custom" &&
    !customReady &&
    startedCustomText !== null &&
    customText === startedCustomText &&
    customText.trim().length > 0;

  const handleDownloadPdf = (stats) => {
    setDownloadingPdf(true);
    try {
      downloadResultPdf({
        title: "TypeHanuman — Practice Report",
        meta: `${MODE_LABELS[mode]} · ${Math.round(state.durationMs / 60000)} min`,
        stats: {
          wpm: stats.wpm,
          accuracy: stats.accuracy,
          grossWpm: stats.grossWpm,
          netWpm: stats.netWpmSSC,
          correctWords: stats.correctWords,
          incorrectWords: stats.incorrectWords,
        },
        words: state.words.slice(0, state.wordIndex),
        typedHistory: state.typedHistory.slice(0, state.wordIndex),
        wordResults: state.wordResults.slice(0, state.wordIndex),
        mode: mode === "gail" ? "mangal" : mode,
        filename: `TypeHanuman-Report-${Date.now()}.pdf`,
      });
    } catch (err) {
      console.error("PDF download failed:", err);
    } finally {
      setDownloadingPdf(false);
    }
  };

  useEffect(() => {
    // agla char sahi hai ya nahi — hamesha ref ke taaze state se
    function playSoundFor(charToAppend) {
      const cur = stateRef.current;
      const word = cur.words[cur.wordIndex] ?? "";
      const expectedChar = word[cur.typed.length];
      if (charToAppend === expectedChar) {
        playKeySound();
      } else {
        playWrongSound();
      }
    }

    function handleKeyDown(e) {
      if (stateRef.current.finished) return;
      if (testMode === "custom" && !customReady) return;

      if (mode === "krutidev" && e.altKey && e.code && e.code.startsWith("Numpad")) {
        return;
      }

      if (IGNORED_KEYS.has(e.key)) return;

      e.preventDefault();

      if (e.code === "Space") {
        const cur = stateRef.current;
        // Khaali Space (jaise galti se double Space) ko ignore karo — word skip nahi hona chahiye
        if (cur.typed.length === 0) return;

        const isWordCorrect = cur.typed === (cur.words[cur.wordIndex] ?? "");
        if (isWordCorrect) {
          comboRef.current += 1;
          const streak = comboRef.current;
          if (streak % MILESTONE_EVERY === 0) {
            playMilestoneSound();
          } else {
            playComboSound(streak);
          }
          setComboDisplay(streak);
        } else {
          if (comboRef.current >= COMBO_BREAK_MIN) {
            playComboBreakSound();
          } else {
            playWrongSound();
          }
          comboRef.current = 0;
          setComboDisplay(0);
        }
        update(commitWord);
        setNow(Date.now());
        return;
      }
      if (e.code === "Backspace") {
        update(backspace);
        return;
      }

      // ── Remington GAIL: key -> seedha Unicode (gail-engine) ──
      // Normal, Shift, Right Alt (AltGr) aur Right Alt+Shift — sab yahin se.
      if (mode === "gail") {
        const gailKey = resolveGailKey(e);
        if (!gailKey) return;
        const cur = stateRef.current;
        const nextTyped = normGail(gailApply(cur.typed, gailKey));
        if (nextTyped === cur.typed) return;
        const word = cur.words[cur.wordIndex] ?? "";
        if (gailPlan(word, nextTyped, true) !== null) {
          playKeySound();
        } else {
          playWrongSound();
        }
        update((prev) => setTyped(prev, nextTyped));
        return;
      }

      const resolvedKey = resolvePhysicalKey(e);
      if (!resolvedKey) return;

      let charToAppend = null;

      if (mode === "krutidev") {
        charToAppend = resolvedKey;
      } else if (e.altKey) {
        const base = resolveAltGrKey(e);
        charToAppend = base ? NUKTA_KEYMAP[base] : null;
      } else {
        charToAppend = MANGAL_KEYMAP[resolvedKey];
      }

      if (!charToAppend) return;

      playSoundFor(charToAppend);
      update((prev) => appendChar(prev, charToAppend));
    }

    function handleHiddenInput(e) {
      if (mode !== "krutidev") return;
      const typedChar = e.target.value;
      e.target.value = "";
      if (!typedChar) return;
      if (stateRef.current.finished) return;
      if (testMode === "custom" && !customReady) return;

      playSoundFor(typedChar);
      update((prev) => appendChar(prev, typedChar));
    }

    window.addEventListener("keydown", handleKeyDown);
    const hiddenInput = hiddenInputRef.current;
    hiddenInput?.addEventListener("input", handleHiddenInput);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      hiddenInput?.removeEventListener("input", handleHiddenInput);
    };
  }, [state.finished, mode, testMode, customReady, update]);

  useEffect(() => {
    if (state.finished) return;
    const interval = setInterval(() => {
      const t = Date.now();
      setNow(t);
      update((prev) => checkTimeout(prev, t));
    }, 250);
    return () => clearInterval(interval);
  }, [state.finished, update]);

  const elapsedMs = state.startTime ? now - state.startTime : 0;
  const fontFamily =
    mode === "krutidev"
      ? "'Kruti Dev 010', sans-serif"
      : "'Noto Sans Devanagari', 'Mangal', 'Arial Unicode MS', sans-serif";

  // ── Header buttons (top-right corner, next to the visitor counter and ⚙️) ──
  // createPortal = ye buttons App.jsx ke header me dikhte hain, par code yahin rehta hai.
  const headerButtons = headerSlot
    ? createPortal(
        <>
          <button
            onClick={handleCustomClick}
            className={`btn-hover px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-colors ${
              !showExam && testMode === "custom" ? t.activebtn : t.btn
            }`}
          >
            Custom
          </button>
          <button
            onClick={() => setShowExam((v) => !v)}
            className={`btn-hover px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-colors ${
              showExam ? t.activebtn : t.btn
            }`}
          >
            Exam Mode
          </button>
        </>,
        headerSlot
      )
    : null;

  // ── Custom ka Back / Forward bar ──
  const customNavBar = (
    <div className="flex items-center gap-2 w-full">
      <button
        onClick={handleCustomBack}
        className={`btn-hover shrink-0 px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-colors ${t.btn}`}
        title={customReady ? "Text badalne ke liye wapas" : "Normal typing par wapas"}
      >
        ← Back
      </button>
      <p className={`flex-1 text-center text-xs ${t.textMuted}`}>
        Custom › {customReady ? "Typing" : "Paste text"}
      </p>
      <button
        onClick={handleStartCustom}
        disabled={!canCustomForward}
        className={`btn-hover shrink-0 px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-colors disabled:opacity-30 disabled:cursor-not-allowed ${t.btn}`}
        title="Aage jao"
      >
        Forward →
      </button>
    </div>
  );

  if (showExam) {
    return (
      <>
        {headerButtons}
        <div className="mode-fade-in">
          <style>{MODE_TRANSITION_STYLE}</style>
          <ExamMode onExit={() => setShowExam(false)} theme={theme} themeStyles={t} />
        </div>
      </>
    );
  }

  // ── RESULTS SCREEN ──
  if (state.finished) {
    const stats = computeStats(state, elapsedMs);
    return (
      <>
        {headerButtons}
        <div className="flex flex-col items-center gap-6 max-w-2xl mx-auto w-full py-8">
          {testMode === "custom" && customNavBar}
          <div className="text-center">
            <p className={`text-[clamp(3rem,10vw,6rem)] font-bold tabular-nums ${t.textNormal}`}>{stats.cpm}</p>
            <p className={`text-xs uppercase tracking-widest mt-2 ${t.textMuted}`}>Characters Per Minute</p>
          </div>

          <div className="flex gap-6 flex-wrap justify-center">
            <div className={`text-center p-6 ${t.glassCard}`}>
              <p className={`text-4xl font-bold ${t.textNormal}`}>{stats.wpm}</p>
              <p className={`text-xs uppercase ${t.textMuted} mt-1`}>WPM</p>
            </div>
            <div className={`text-center p-6 ${t.glassCard}`}>
              <p className={`text-4xl font-bold ${t.textNormal}`}>{stats.accuracy}%</p>
              <p className={`text-xs uppercase ${t.textMuted} mt-1`}>Accuracy</p>
            </div>
            <div className={`text-center p-6 ${t.glassCard}`}>
              <p className={`text-4xl font-bold ${t.correct}`}>{stats.correctWords}</p>
              <p className={`text-xs uppercase ${t.textMuted} mt-1`}>Correct Words</p>
            </div>
            <div className={`text-center p-6 ${t.glassCard}`}>
              <p className={`text-4xl font-bold ${t.incorrect}`}>{stats.incorrectWords}</p>
              <p className={`text-xs uppercase ${t.textMuted} mt-1`}>Wrong Words</p>
            </div>
          </div>

          <div className={`w-full max-w-2xl p-4 ${t.glassCard}`}>
            <p className={`text-xs text-center ${t.textMuted} mb-3 uppercase tracking-wider`}>
              असली परीक्षा जैसा स्कोर
            </p>
            <div className="flex gap-4 flex-wrap justify-center">
              <div className="text-center min-w-[100px]">
                <p className={`text-2xl font-bold ${t.textNormal}`}>{stats.grossWpm}</p>
                <p className={`text-[10px] ${t.textMuted} mt-0.5`}>Gross WPM</p>
              </div>
              <div className="text-center min-w-[100px]">
                <p className="text-2xl font-bold text-blue-500">{stats.netWpmSSC}</p>
                <p className={`text-[10px] ${t.textMuted} mt-0.5`}>Net WPM (SSC/CPCT)</p>
              </div>
              <div className="text-center min-w-[100px]">
                <p className="text-2xl font-bold text-purple-500">{stats.netWpmRSMSSB}</p>
                <p className={`text-[10px] ${t.textMuted} mt-0.5`}>Net WPM (RSMSSB)</p>
              </div>
            </div>
          </div>

          <div className={`w-full p-4 text-center ${t.glassCard}`}>
            <p className={t.textNormal} style={{ fontFamily: "'Noto Sans Devanagari', sans-serif" }}>
              {encouragement(stats.cpm)}
            </p>
            <p className={`text-xs mt-1 ${t.textMuted}`}>CPCT/SSC target: 150+ CPM with 90%+ accuracy</p>
          </div>

          <div className="flex gap-4 flex-wrap justify-center">
            <button
              onClick={() => reset()}
              className={`px-8 py-3 rounded-xl font-bold transition-all hover:scale-105 ${t.primaryButton}`}
              style={{ fontFamily: "'Noto Sans Devanagari', sans-serif" }}
            >
              फिर से कोशिश करें
            </button>
            <button
              onClick={() => handleDownloadPdf(stats)}
              disabled={downloadingPdf}
              className={`px-8 py-3 rounded-xl font-bold text-sm transition-all disabled:opacity-50 ${t.glassButton} ${t.textNormal}`}
            >
              {downloadingPdf ? "तैयार हो रहा है..." : "📄 रिजल्ट डाउनलोड करें"}
            </button>
          </div>
        </div>
      </>
    );
  }

  // ── TYPING SCREEN ──
  const activeWord = state.words[state.wordIndex] ?? "";
  const nextKeyInfo =
    mode === "gail"
      ? getGailNextKey(activeWord, state.typed)
      : state.typed === activeWord
      ? { label: " ", shift: false }
      : isOffTrack(activeWord, state.typed)
      ? { label: "Backspace", shift: false } // galat key dab gayi — pehle mitao
      : mode === "krutidev"
      ? getNextKrutiKeyInfo(activeWord[state.typed.length])
      : getNextKeyInfo(activeWord.slice(state.typed.length));

  const remainingSeconds = state.startTime
    ? Math.max(0, Math.ceil((state.durationMs - elapsedMs) / 1000))
    : Math.round(state.durationMs / 1000);
  const formattedTime = `${Math.floor(remainingSeconds / 60)}:${String(remainingSeconds % 60).padStart(2, "0")}`;
  const timeColor =
    remainingSeconds <= 10 ? t.timeDanger : remainingSeconds <= 30 ? t.timeWarn : t.timeSafe;

  return (
    <div
      className="flex flex-col max-w-4xl mx-auto w-full py-8"
      onClick={refocusHiddenInput}
    >
      <style>{MODE_TRANSITION_STYLE}</style>

      {headerButtons}

      <input
        ref={hiddenInputRef}
        tabIndex={-1}
        className="fixed opacity-0 pointer-events-none"
        style={{ top: 0, left: 0, width: 1, height: 1 }}
      />

      {/* ── PINNED TOP SECTION ──
          Keyboard layout selector. Stays in place across mode switches.
          (Custom / Exam Mode buttons ab top-right header me hain.) */}
      <div className="flex flex-col gap-6">
        <div className="flex justify-center gap-2 flex-wrap">
          <button
            onClick={() => handleSelectMode("mangal")}
            className={`px-4 py-1.5 rounded-lg text-sm transition-all ${
              mode === "mangal" ? `${t.glassButtonActive} ${t.textNormal}` : `${t.glassButton} ${t.textMuted}`
            }`}
          >
            Mangal (InScript)
          </button>
          <button
            onClick={() => handleSelectMode("gail")}
            className={`px-4 py-1.5 rounded-lg text-sm transition-all ${
              mode === "gail" ? `${t.glassButtonActive} ${t.textNormal}` : `${t.glassButton} ${t.textMuted}`
            }`}
          >
            Mangal (Remington GAIL)
          </button>
          <button
            onClick={() => handleSelectMode("krutidev")}
            className={`px-4 py-1.5 rounded-lg text-sm transition-all ${
              mode === "krutidev" ? `${t.glassButtonActive} ${t.textNormal}` : `${t.glassButton} ${t.textMuted}`
            }`}
          >
            Krutidev 010
          </button>
        </div>

        {mode === "krutidev" && (
          <p className={`text-center text-xs ${t.textMuted}`}>
            विशेष अक्षरों (जैसे Alt+0184) के लिए फिजिकल नंबर-पैड जरूरी है — लैपटॉप पर बिना नंबर-पैड के ये काम नहीं करेंगे
          </p>
        )}
        {mode === "gail" && (
          <div className="flex flex-col gap-1">
            <p className={`text-center text-xs ${t.textMuted}`}>
              GAIL में छोटी इ की मात्रा (ि) व्यंजन के <strong>बाद</strong> टाइप होती है, और रेफ (Shift+Z) अगले व्यंजन से <strong>पहले</strong>
            </p>
            <p className={`text-center text-xs ${t.textMuted}`}>
              ङ, ञ और ! ? % + = जैसे चिन्ह <strong>Right Alt (AltGr)</strong> से बनते हैं — कीबोर्ड पर पीले अक्षर देखें
            </p>
          </div>
        )}
      </div>

      {testMode === "custom" && (
        <div className="mt-6 w-full max-w-2xl mx-auto">{customNavBar}</div>
      )}

      {/* ── VARIABLE-HEIGHT SECTION BELOW ──
          key={testMode + customReady} forces React to remount this block on every
          mode switch, replaying the fade/slide-in animation each time. */}
      <div
        key={`${testMode}-${customReady}-${mode}`}
        className="mode-fade-in flex flex-col gap-6 mt-6 lg:flex-1 lg:justify-center"
      >
        {testMode === "custom" && !customReady && (
          <div className="flex flex-col gap-4 max-w-2xl mx-auto w-full">
            <p className={`text-sm text-center ${t.textMuted}`}>
              Mangal ya Krutidev — jo bhi text paste karoge, hum khud pehchan lenge
            </p>
            <textarea
              className={`w-full h-32 rounded-xl p-4 text-sm resize-none outline-none ${t.glassCard} ${t.textNormal}`}
              placeholder="Apna paragraph yahan paste karo..."
              value={customText}
              onChange={(e) => setCustomText(e.target.value)}
            />
            <button
              onClick={handleStartCustom}
              disabled={customText.trim().length === 0}
              className={`mx-auto px-8 py-3 rounded-xl text-sm font-medium transition-all hover:scale-105 disabled:opacity-30 disabled:hover:scale-100 ${t.primaryButton}`}
            >
              Start Typing →
            </button>
          </div>
        )}

        {showTypingArea && (
          <>
            {testMode === "time" && (
              <div className="flex justify-center gap-2 flex-wrap">
                {TIME_OPTIONS_MIN.map((min) => (
                  <button
                    key={min}
                    onClick={() => handleSelectTime(min)}
                    className={`px-3 py-1 rounded-lg text-xs transition-all flex flex-col items-center ${
                      selectedTime === min * 60
                        ? `${t.glassButtonActive} ${t.textNormal}`
                        : `${t.glassButton} ${t.textMuted}`
                    }`}
                  >
                    <span>{min} min</span>
                    {TIME_EXAM_LABELS[min] && (
                      <span className="text-[9px] opacity-70">{TIME_EXAM_LABELS[min]}</span>
                    )}
                  </button>
                ))}
              </div>
            )}

            <div className="text-center">
              <p className={`text-3xl font-bold font-mono tabular-nums ${timeColor}`}>{formattedTime}</p>
              <div className="h-7 mt-1 flex items-center justify-center">
                {comboDisplay >= 3 && (
                  <span
                    key={comboDisplay}
                    className={`combo-pop text-sm font-bold ${t.textNormal}`}
                  >
                    🔥 Combo x{comboDisplay}
                  </span>
                )}
              </div>
            </div>

            <div className={`p-8 shadow-xl ${t.glassCard}`}>
              <div
                ref={passageContainerRef}
                className="text-2xl flex flex-wrap gap-x-3 overflow-y-auto hide-scrollbar"
                style={{ fontFamily, lineHeight: "3.5rem", maxHeight: "7.5rem" }}
              >
                {state.words.map((word, wIdx) => {
                  if (wIdx < state.wordIndex) {
                    const result = state.wordResults[wIdx];
                    return (
                      <span
                        key={wIdx}
                        className={result === "correct" ? t.correct : `${t.incorrect} underline decoration-2`}
                      >
                        {word}
                      </span>
                    );
                  }

                  if (wIdx === state.wordIndex) {
                    const spans = mode === "krutidev" ? toKrutiSpans(word) : toGraphemeSpans(word);
                    let typed = state.typed;
                    // GAIL: aadha bana akshar (jaise ख् ya अ jo k dabane par ख/आ banega)
                    // abhi galat na dikhe — sirf tab jab sach me sahi raaste par ho.
                    if (mode === "gail" && typed.length > 0 && !word.startsWith(typed) && gailPlan(word, typed, true) !== null) {
                      typed = typed.slice(0, -1);
                    }

                    return (
                      <span key={wIdx} ref={activeWordRef} className="inline-flex">
                        {spans.map((seg, sIdx) => {
                          let className = t.untyped;
                          let style;

                          if (typed.length >= seg.end) {
                            const typedSlice = typed.slice(seg.start, seg.end);
                            className = typedSlice === seg.text ? t.correct : t.incorrect;
                          } else if (typed.length >= seg.start) {
                            className = `${t.untyped} border-l-2 animate-pulse`;
                            style = { borderColor: t.cursor };
                          }

                          return (
                            <span key={sIdx} className={className} style={style}>
                              {seg.text}
                            </span>
                          );
                        })}

                        {typed.length > word.length && (
                          <span className={`${t.incorrect} bg-red-500/10 rounded px-0.5`}>
                            {typed.slice(word.length)}
                          </span>
                        )}
                      </span>
                    );
                  }

                  return (
                    <span key={wIdx} className={t.untyped}>
                      {word}
                    </span>
                  );
                })}
              </div>
            </div>

            <VirtualKeyboard nextKey={nextKeyInfo} mode={mode === "gail" ? "gailu" : mode} theme={theme} themeStyles={t} />

            {customNotice && (
              <p className={`text-center text-xs ${t.textMuted}`}>{customNotice}</p>
            )}

            {((nextKeyInfo?.altGr && (mode === "mangal" || mode === "gail")) ||
              (nextKeyInfo?.altCode !== undefined && mode === "krutidev")) && (
              <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-[92%] max-w-md">
                <div className="text-center p-3 rounded-xl border border-yellow-500/40 bg-yellow-500/95 shadow-xl backdrop-blur">
                  <p className="text-sm text-black font-medium">
                    {mode === "mangal" ? (
                      <>
                        ⚠️ यह अक्षर <strong>Shift से नहीं</strong> बनता — कीबोर्ड की <strong>दाईं तरफ वाली Alt key</strong> दबाकर रखें, फिर <strong>{nextKeyInfo.label}</strong> दबाएं
                      </>
                    ) : mode === "gail" ? (
                      <>
                        ⚠️ यह अक्षर <strong>Right Alt (AltGr)</strong> से बनता है — <strong>दाईं तरफ वाली Alt key</strong> दबाकर रखें
                        {nextKeyInfo.shift ? (
                          <>
                            , साथ में <strong>Shift</strong> भी
                          </>
                        ) : null}
                        , फिर <strong>{nextKeyInfo.label}</strong> दबाएं
                      </>
                    ) : (
                      <>
                        ⚠️ यह विशेष अक्षर है — <strong>Alt दबाकर रखें</strong>, फिर नंबर-पैड पर <strong>0{nextKeyInfo.altCode}</strong> टाइप करें, फिर Alt छोड़ दें
                      </>
                    )}
                  </p>
                </div>
              </div>
            )}

            <button onClick={() => reset()} className={`mx-auto text-sm underline ${t.textMuted}`}>
              Reset
            </button>
          </>
        )}
      </div>
    </div>
  );
}