import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import useTypingTest from '../hooks/useTypingTest';
import SoundControls from './SoundControls';
import EnglishKeyboard from './EnglishKeyboard';
import ResultScreen from './typing/ResultScreen';
import useLeaderboard from './typing/useLeaderboard';
import { ProgressBar } from './typing/Widgets';
import {
  TIME_OPTIONS,
  KEYBOARD_COLORS,
  MODE_TRANSITION_STYLE,
  PRESET_PARAGRAPHS,
} from './typing/constants';

// Passage area: height of one text line (px) and how many lines are visible
const LINE_H = 60;
const VISIBLE_LINES = 2;

export default function TypingTest({ theme, themeStyles: t }) {
  const [mode, setMode] = useState('time');
  const [customText, setCustomText] = useState('');
  const [customReady, setCustomReady] = useState(false);
  const [selectedTime, setSelectedTime] = useState(60);
  const [selectedPreset, setSelectedPreset] = useState(null);
  // Custom me jo text start kiya tha (Forward button ke liye yaad rakhte hain)
  const [startedCustomText, setStartedCustomText] = useState(null);

  // Header (top-right corner, App.jsx): Custom button yahin se dikhta hai
  const [headerSlot, setHeaderSlot] = useState(null);
  useEffect(() => {
    setHeaderSlot(document.getElementById('header-actions-slot'));
  }, []);

  const customWords = customText.trim().split(/\s+/).filter(Boolean);

  const {
    words, loading, error, input, wordIndex,
    timeLeft, finished, wpm, accuracy,
    consistencyScore, bestStreak, personalBest,
    isNewRecord, keyErrors, wordStatuses, typedWords, wpmHistory,
    handleInput, reset, getCharStatus, loadWords,
  } = useTypingTest(mode, customWords, selectedTime);

  const lb = useLeaderboard({ finished, mode, selectedTime, wpm, accuracy });

  const inputRef = useRef(null);
  const containerRef = useRef(null);

  useEffect(() => {
    if (!finished) inputRef.current?.focus();
  }, [loading, finished, customReady]);

  // Keep the current word always on the FIRST line.
  // When the first line is finished, scroll up so the new line becomes the first.
  useEffect(() => {
    const box = containerRef.current;
    if (!box || finished) return;
    const wordEl = box.querySelector('[data-current-word="true"]');
    const inner = box.firstElementChild;
    if (!wordEl || !inner) return;
    // Position of the current word inside the text (does not depend on scroll)
    const relTop =
      wordEl.getBoundingClientRect().top - inner.getBoundingClientRect().top;
    if (Math.abs(box.scrollTop - relTop) > 2) {
      box.scrollTo({ top: relTop, behavior: 'smooth' });
    }
  }, [wordIndex, words, finished]);

  const handleModeChange = (m) => {
    setMode(m);
    setCustomReady(false);
    setCustomText('');
    setSelectedPreset(null);
    setStartedCustomText(null);
    reset();
  };

  const handleTimeChange = (min) => {
    setSelectedTime(min * 60);
    reset();
  };

  const handlePresetSelect = (preset) => {
    setSelectedPreset(preset.title);
    setCustomText(preset.text);
  };

  const handleStartCustom = () => {
    if (customText.trim().length === 0) return;
    setCustomReady(true);
    setStartedCustomText(customText);
  };

  // Custom ka Back button:
  //  - typing / result se -> wapas text paste screen (text bacha rehta hai)
  //  - paste screen se   -> wapas normal Time typing
  const handleCustomBack = () => {
    if (customReady) {
      setCustomReady(false);
      reset();
    } else {
      handleModeChange('time');
    }
  };

  // Forward: sirf tab jab wapas aaye ho aur text wahi ho jo pehle start kiya tha
  const canCustomForward =
    mode === 'custom' &&
    !customReady &&
    startedCustomText !== null &&
    customText === startedCustomText &&
    customText.trim().length > 0;

  // Next character to type (for the on-screen keyboard highlight)
  const currentWord = words[wordIndex] || '';
  const nextChar = currentWord
    ? (input.length < currentWord.length ? currentWord[input.length] : ' ')
    : '';

  // Wrong letter typed in this word: keyboard should light up Backspace
  const needBackspace = input.length > 0 && !currentWord.startsWith(input);

  const colors = t;

  // ── Header button (top-right corner, next to the visitor counter and ⚙️) ──
  // Dabane par Custom khulta hai, dobara dabane par wapas normal Time typing.
  // createPortal = ye button App.jsx ke header me dikhta hai, par code yahin rehta hai.
  const headerButtons = headerSlot
    ? createPortal(
        <button
          onClick={() => handleModeChange(mode === 'custom' ? 'time' : 'custom')}
          className={`btn-hover px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-colors ${
            mode === 'custom' ? colors.activebtn : colors.btn
          }`}
        >
          Custom
        </button>,
        headerSlot
      )
    : null;

  // ── Custom ka Back / Forward bar ──
  const customNavBar = (
    <div className="flex items-center gap-2 w-full">
      <button
        onClick={handleCustomBack}
        className={`btn-hover shrink-0 px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-colors ${colors.btn}`}
        title={customReady ? 'Text badalne ke liye wapas' : 'Normal typing par wapas'}
      >
        ← Back
      </button>
      <p className={`flex-1 text-center text-xs ${colors.textMuted}`}>
        Custom › {customReady ? 'Typing' : 'Paste text'}
      </p>
      <button
        onClick={handleStartCustom}
        disabled={!canCustomForward}
        className={`btn-hover shrink-0 px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-colors disabled:opacity-30 disabled:cursor-not-allowed ${colors.btn}`}
        title="Aage jao"
      >
        Forward →
      </button>
    </div>
  );

  if (loading && mode !== 'custom') {
    return (
      <>
        {headerButtons}
        <p className="opacity-50 text-center py-20">Loading words...</p>
      </>
    );
  }

  if (error) return (
    <>
      {headerButtons}
      <div className="text-center py-20 space-y-4">
        <p className="text-red-400">{error}</p>
        <button onClick={loadWords} className="text-sm underline opacity-50 hover:opacity-100">Try again</button>
      </div>
    </>
  );

  if (finished) {
    return (
      <>
        {headerButtons}
        {mode === 'custom' && (
          <div className="max-w-2xl mx-auto w-full mb-4">{customNavBar}</div>
        )}
        <ResultScreen
          theme={theme}
          colors={colors}
          lb={lb}
          testData={{
            words, wordIndex, wordStatuses, typedWords,
            wpm, accuracy, consistencyScore, bestStreak, personalBest,
            isNewRecord, keyErrors, wpmHistory, mode, selectedTime,
          }}
          onTryAgain={reset}
          onNewTest={() => handleModeChange('time')}
        />
      </>
    );
  }

  return (
    <div className="flex flex-col flex-1 max-w-5xl mx-auto w-full gap-6">
      <style>{MODE_TRANSITION_STYLE}</style>

      {headerButtons}

      {/* Sound controls: mute, volume, keyboard sound picker */}
      <div className="flex justify-end relative z-30">
        <SoundControls themeStyles={colors} />
      </div>

      {mode === 'custom' && (
        <div className="max-w-2xl mx-auto w-full">{customNavBar}</div>
      )}

      {/* Everything below gets a fresh key on every mode switch, so the
          fade/slide-in animation replays each time. */}
      <div key={`${mode}-${customReady}`} className="mode-fade-in flex flex-col gap-6">

        {/* Time Options */}
        {mode === 'time' && (
          <div className="flex justify-center gap-2 flex-wrap">
            {TIME_OPTIONS.map((min) => (
              <button key={min} onClick={() => handleTimeChange(min)} className={`px-3 py-1 rounded-lg text-xs transition-all ${selectedTime === min * 60 ? colors.glassButtonActive : colors.glassButton} ${colors.textNormal}`}>
                {`${min} min`}
              </button>
            ))}
          </div>
        )}

        {/* Progress Bar */}
        {(mode !== 'custom' || customReady) && (
          <ProgressBar current={wordIndex} total={words.length} mode={mode} timeLeft={timeLeft} duration={selectedTime} theme={theme} />
        )}

        {/* Custom Mode */}
        {mode === 'custom' && !customReady && (
          <div className="flex flex-col gap-4 max-w-2xl mx-auto w-full">

            <div>
              <p className={`text-sm text-center mb-3 ${colors.textMuted}`}>Choose a paragraph or paste your own</p>
              <div className="grid grid-cols-1 gap-2">
                {PRESET_PARAGRAPHS.map((preset) => (
                  <button
                    key={preset.title}
                    onClick={() => handlePresetSelect(preset)}
                    className={`text-left px-4 py-3 rounded-xl text-sm transition-all ${
                      selectedPreset === preset.title
                        ? colors.glassButtonActive
                        : colors.glassButton
                    } ${colors.textNormal}`}
                  >
                    <span className="font-medium">{preset.title}</span>
                    <span className={`ml-2 text-xs ${colors.textMuted}`}>
                      {preset.text.split(' ').length} words
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="flex-1 h-px bg-white/10" />
              <span className={`text-xs ${colors.textMuted}`}>or paste your own</span>
              <div className="flex-1 h-px bg-white/10" />
            </div>

            <textarea
              className={`w-full h-28 rounded-xl p-4 text-sm resize-none outline-none ${colors.glassCard} ${colors.textNormal}`}
              placeholder="Paste any paragraph here..."
              value={customText}
              onChange={(e) => { setCustomText(e.target.value); setSelectedPreset(null); }}
            />

            <button
              onClick={handleStartCustom}
              className={`mx-auto px-8 py-3 rounded-xl text-sm font-medium transition-all hover:scale-105 ${
                customText.trim().length > 0
                  ? (theme === 'dark' ? 'bg-white text-black' : theme === 'sepia' ? 'bg-[#5a4a2e] text-white' : 'bg-gray-800 text-white')
                  : colors.glassButton + ' ' + colors.textMuted
              }`}
            >
              Start Typing →
            </button>
          </div>
        )}

        {/* Typing Area */}
        {(mode !== 'custom' || customReady) && (
          <>
            <div className="relative">
              {/* Card: padding lives here, so the scroll box below shows exactly 2 lines */}
              <div
                className={`rounded-2xl px-8 py-5 shadow-xl ${colors.glassCard}`}
                onClick={() => inputRef.current?.focus()}
                role="presentation"
              >
                <div
                  ref={containerRef}
                  className="overflow-hidden"
                  style={{ height: LINE_H * VISIBLE_LINES }}
                >
                  <div
                    className={`text-3xl select-none tracking-wide font-mono ${colors.textNormal}`}
                    style={{ lineHeight: `${LINE_H}px` }}
                  >
                    {words.map((word, wIndex) => {
                      // Cursor sits at the LEFT edge of the letter to type.
                      // When the whole word is typed, it moves to the right edge of the last letter.
                      const atWordEnd = input.length >= word.length;
                      return (
                        <span
                          key={`${word}-${wIndex}`}
                          data-current-word={wIndex === wordIndex ? 'true' : undefined}
                          className={`inline-block mr-3 ${
                            wIndex < wordIndex && wordStatuses?.[wIndex] === 'incorrect'
                              ? 'underline decoration-red-500 decoration-2'
                              : ''
                          } ${wIndex === wordIndex ? 'relative' : ''}`}
                        >
                          {word.split('').map((char, charIndex) => {
                            const status = getCharStatus(wIndex, charIndex);
                            let textColor = colors.untyped;
                            if (status === 'correct') textColor = colors.correct;
                            if (status === 'incorrect') textColor = colors.incorrect;
                            const isCurrentChar = (wIndex === wordIndex && charIndex === input.length);
                            if (isCurrentChar) textColor = colors.current;

                            const cursorLeft =
                              wIndex === wordIndex && !atWordEnd && charIndex === input.length;
                            const cursorRight =
                              wIndex === wordIndex && atWordEnd && charIndex === word.length - 1;

                            return (
                              <span key={charIndex} className={`${textColor} transition-colors duration-75 relative inline-block`}>
                                {(cursorLeft || cursorRight) && (
                                  <span
                                    className="absolute top-0 bottom-0 w-0.5"
                                    style={{
                                      [cursorLeft ? 'left' : 'right']: '-2px',
                                      backgroundColor: colors.cursor,
                                      animation: 'blinkCursor 1s step-end infinite',
                                    }}
                                  />
                                )}
                                {char}
                              </span>
                            );
                          })}
                        </span>
                      );
                    })}
                  </div>
                </div>
              </div>
              <input ref={inputRef} value={input} onChange={(e) => handleInput(e.target.value)} disabled={finished} className="absolute inset-0 opacity-0 cursor-text" autoFocus autoComplete="off" autoCorrect="off" autoCapitalize="off" spellCheck={false} />
            </div>

            <p className={`text-center text-sm ${colors.textMuted}`}>Click here or start typing — press space after each word</p>

            {/* On-screen keyboard (desktop only): shows what to type next */}
            <div className="hidden md:block">
              <EnglishKeyboard
                nextChar={nextChar}
                needBackspace={needBackspace}
                colors={KEYBOARD_COLORS[theme] || KEYBOARD_COLORS.dark}
              />
            </div>

            <button onClick={reset} className={`mx-auto text-sm transition ${colors.textMuted}`}>Reset</button>
          </>
        )}
      </div>
    </div>
  );
}