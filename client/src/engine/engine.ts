// ======================================================
// Typing Engine — pure functions, no React, no classes.
// ======================================================

import { EngineState, Stats } from "./types";

// Devanagari me ek hi akshar do tarah se likha ja sakta hai (jaise ड़ ek
// code point ya ड + ़). NFC se dono taraf ek hi form ho jata hai, taaki
// sahi type kiya hua word galat na ginta jaye.
function norm(s: string): string {
  return s.normalize("NFC");
}

// Do strings ke beech kitne characters ka fark hai (insert / delete / badlav).
// Pehle ka position-by-position compare ek matra choot jane par baaki sab
// characters ko galat gin leta tha.
function editDistance(a: string, b: string): number {
  const x = Array.from(a);
  const y = Array.from(b);
  if (x.length === 0) return y.length;
  if (y.length === 0) return x.length;

  let prev: number[] = Array.from({ length: y.length + 1 }, (_, j) => j);
  for (let i = 1; i <= x.length; i++) {
    const curr: number[] = [i];
    for (let j = 1; j <= y.length; j++) {
      const cost = x[i - 1] === y[j - 1] ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
    }
    prev = curr;
  }
  return prev[y.length];
}

export function createInitialState(paragraph: string, durationMs: number = 60000): EngineState {
  const words = norm(paragraph).split(/\s+/).filter(Boolean);
  return {
    words,
    wordIndex: 0,
    typed: "",
    wordResults: words.map(() => null),
    finished: false,
    startTime: null,
    durationMs,
    totalCharsTyped: 0,
    totalErrors: 0,
    typedHistory: words.map(() => null),
    reopenedCount: 0,
  };
}

export function appendChar(state: EngineState, char: string): EngineState {
  if (state.finished) return state;
  const startTime = state.startTime ?? Date.now();
  return { ...state, typed: norm(state.typed + char), startTime };
}

// GAIL mode ke liye: poora current-word ka typed text replace karta hai
// (single-char append kaafi nahi hai kyunki Kruti Dev-style raw input
// ko Unicode mein convert karne par pura word badal sakta hai — jaise
// "ks" ek saath milke ek matra banata hai).
export function setTyped(state: EngineState, newTyped: string): EngineState {
  if (state.finished) return state;
  const startTime = state.startTime ?? Date.now();
  return { ...state, typed: norm(newTyped), startTime };
}

export function backspace(state: EngineState): EngineState {
  if (state.finished) return state;
  if (state.typed.length === 0) return state;
  return { ...state, typed: state.typed.slice(0, -1) };
}

// ── Hybrid backspace: pichla COMMITTED word wapas kholna ──
// Sirf tab kaam karta hai jab current word ka typed text khaali ho
// (matlab user abhi shuruaat mein hai) aur exam ka backspaceMode
// isse allow karta ho. maxWordsBack:
//   0         -> kabhi reopen nahi hoga ("currentWordOnly" mode
//                isi function ko kabhi call hi nahi karega)
//   1         -> sirf ek pichla word ("currentPlusOneWord")
//   Infinity  -> jitna chaho piche jao ("full")
export function reopenPreviousWord(state: EngineState, maxWordsBack: number): EngineState {
  if (state.finished) return state;
  if (state.typed.length > 0) return state;
  if (state.wordIndex === 0) return state;
  if (state.reopenedCount >= maxWordsBack) return state;

  const prevIndex = state.wordIndex - 1;
  const prevTyped = state.typedHistory[prevIndex] ?? "";
  const prevTarget = state.words[prevIndex] ?? "";

  const wordResults = [...state.wordResults];
  wordResults[prevIndex] = null; // dobara judge hoga jab commit hoga

  const typedHistory = [...state.typedHistory];
  typedHistory[prevIndex] = null;

  // Is word ka purana hissa (characters + galtiyan) hata do, nahi to
  // dobara commit hone par double count ho jata hai.
  const prevErrors = norm(prevTyped) === prevTarget ? 0 : editDistance(prevTarget, norm(prevTyped));

  return {
    ...state,
    wordIndex: prevIndex,
    typed: prevTyped,
    wordResults,
    typedHistory,
    totalCharsTyped: Math.max(0, state.totalCharsTyped - (prevTyped.length + 1)),
    totalErrors: Math.max(0, state.totalErrors - prevErrors),
    reopenedCount: state.reopenedCount + 1,
  };
}

export function commitWord(state: EngineState): EngineState {
  if (state.finished) return state;

  // Khaali word par Space dabne se word skip nahi hona chahiye
  // (galti se double space dab jaye to agla word wrong na ho jaye).
  if (state.typed.length === 0) return state;

  const target = state.words[state.wordIndex];
  const typed = norm(state.typed);
  const isCorrect = target === typed;

  const charErrors = isCorrect ? 0 : editDistance(target, typed);

  const wordResults = [...state.wordResults];
  wordResults[state.wordIndex] = isCorrect ? "correct" : "incorrect";

  const typedHistory = [...state.typedHistory];
  typedHistory[state.wordIndex] = typed;

  const wordIndex = state.wordIndex + 1;
  const finished = wordIndex >= state.words.length;

  return {
    ...state,
    wordResults,
    typedHistory,
    wordIndex,
    typed: "",
    finished,
    totalCharsTyped: state.totalCharsTyped + typed.length + 1,
    totalErrors: state.totalErrors + charErrors,
    reopenedCount: 0, // naye word ki taraf badhe, purani reopen-limit reset
  };
}

export function checkTimeout(state: EngineState, now: number): EngineState {
  if (state.finished || state.startTime === null) return state;
  if (now - state.startTime >= state.durationMs) {
    return { ...state, finished: true };
  }
  return state;
}

export function computeStats(state: EngineState, elapsedMs: number): Stats {
  let correctWords = 0;
  let incorrectWords = 0;
  let correctChars = 0;

  state.words.forEach((word, idx) => {
    const result = state.wordResults[idx];
    if (result === "correct") {
      correctWords++;
      correctChars += word.length + 1;
    } else if (result === "incorrect") {
      incorrectWords++;
    }
  });

  const elapsedMin = elapsedMs / 60000;
  const cpm = elapsedMin > 0 ? Math.round(correctChars / elapsedMin) : 0;
  const wpm = Math.round(cpm / 5);

  const totalJudged = correctWords + incorrectWords;
  const accuracy = totalJudged === 0 ? 100 : Math.round((correctWords / totalJudged) * 100);

  const grossWpm =
    elapsedMin > 0 ? Math.round(state.totalCharsTyped / 5 / elapsedMin) : 0;

  const netWpmSSC =
    elapsedMin > 0
      ? Math.max(0, Math.round((state.totalCharsTyped - state.totalErrors) / 5 / elapsedMin))
      : 0;

  const netWpmRSMSSB = Math.max(0, grossWpm - incorrectWords);

  return { cpm, wpm, accuracy, correctWords, incorrectWords, grossWpm, netWpmSSC, netWpmRSMSSB };
}