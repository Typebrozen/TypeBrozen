import { useState, useEffect, useRef } from 'react';
import TypingTest from './components/TypingTest';
import HindiTypingTest from './components/HindiTypingTest';
import MultiplayerLobby from './components/MultiplayerLobby';
import MultiplayerRace from './components/MultiplayerRace';
import SettingsPanel from './components/SettingsPanel';
import FeedbackModal from './components/FeedbackModal';
import ExamMode from './components/ExamMode';
import ExamHall from './exam/ExamHall';
import useMultiplayer from './hooks/useMultiplayer.jsx';
import { THEMES } from './theme';

// PC / laptop = big screen + real mouse. Phones and tablets are NOT counted.
const DESKTOP_QUERY = '(min-width: 1024px) and (hover: hover) and (pointer: fine)';

// URL se koi parameter padhta hai (jaise ?exam=cpct ya ?room=ABCD)
function getUrlParam(name) {
  if (typeof window === 'undefined') return '';
  return new URLSearchParams(window.location.search).get(name) || '';
}

export default function App() {
  const [theme, setTheme] = useState('dark');
  // ?exam=cpct wale link se aaye to seedha Exam Mode (Hindi typing exam) khulta hai
  const [page, setPage] = useState(() =>
    getUrlParam('exam') && !getUrlParam('room') ? 'examtyping' : 'typing'
  );
  // Hindi opens first, every time the site is visited
  const [language, setLanguage] = useState('hi');
  const [slideDir, setSlideDir] = useState('');
  const [isDesktop, setIsDesktop] = useState(
    () => typeof window !== 'undefined' && window.matchMedia(DESKTOP_QUERY).matches
  );
  const [installPrompt, setInstallPrompt] = useState(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [visitorTotal, setVisitorTotal] = useState(null);
  const settingsRef = useRef(null);
  const t = THEMES[theme];

  const [autoRoomCode] = useState(() => getUrlParam('room'));
  const [autoExam] = useState(() => getUrlParam('exam'));

  useEffect(() => {
    if (autoRoomCode) setPage('multiplayer');
  }, [autoRoomCode]);

  // Detect PC/laptop vs phone/tablet (and update if the window changes)
  useEffect(() => {
    const mq = window.matchMedia(DESKTOP_QUERY);
    const onChange = (e) => setIsDesktop(e.matches);
    setIsDesktop(mq.matches);
    if (mq.addEventListener) mq.addEventListener('change', onChange);
    else mq.addListener(onChange);
    return () => {
      if (mq.removeEventListener) mq.removeEventListener('change', onChange);
      else mq.removeListener(onChange);
    };
  }, []);

  // Single-button language switch (PC/laptop): Hindi <-> English with slide animation
  const switchLanguage = () => {
    setSlideDir(language === 'hi' ? 'right' : 'left');
    setLanguage((l) => (l === 'hi' ? 'en' : 'hi'));
  };

  // Visitor counter: count a new browser once, then keep the total fresh
  useEffect(() => {
    let cancelled = false;

    const fetchTotal = async () => {
      try {
        const r = await fetch('/api/visitors');
        const d = await r.json();
        if (!cancelled && d.ok) setVisitorTotal(d.total);
      } catch {
        // counter is optional — fail silently
      }
    };

    const registerVisit = async () => {
      try {
        if (localStorage.getItem('th_visitor_number')) return;
        const r = await fetch('/api/visit', { method: 'POST' });
        const d = await r.json();
        if (d.ok) {
          localStorage.setItem('th_visitor_number', String(d.number));
        }
      } catch {
        // counter is optional — fail silently
      }
    };

    registerVisit().then(fetchTotal);
    const id = setInterval(fetchTotal, 30000);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, []);

  // Capture install prompt
  useEffect(() => {
    const handler = (e) => {
      e.preventDefault();
      setInstallPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handler);
    if (window.matchMedia('(display-mode: standalone)').matches) {
      setIsInstalled(true);
    }
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  // Close settings dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (settingsRef.current && !settingsRef.current.contains(e.target)) {
        setSettingsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleInstall = async () => {
    if (!installPrompt) return;
    installPrompt.prompt();
    const { outcome } = await installPrompt.userChoice;
    if (outcome === 'accepted') {
      setIsInstalled(true);
      setInstallPrompt(null);
    }
  };

  const {
    myId, connected, roomState, error,
    countdown, raceText, raceStarted, raceFinished, timeLimit,
    createRoom, joinRoom, startRace,
    sendProgress, sendFinished, leaveRoom, resetRace,
  } = useMultiplayer();

  const isInRace = raceStarted || (countdown !== null && countdown > 0) || raceFinished;

  // Tells us (via feedback) which page/mode the user was on
  const feedbackPageInfo =
    page === 'typing'
      ? language === 'en'
        ? 'Typing Test (English)'
        : 'Typing Test (Hindi)'
      : page === 'examtyping'
        ? 'Exam Mode (Hindi typing)'
        : page === 'exam'
          ? 'Exam Hall'
          : 'Multiplayer Race';

  // Slide animation class (PC/laptop only; stays empty on first load)
  const slideClass = isDesktop && slideDir ? `lang-slide-${slideDir}` : '';

  return (
    <div className={`min-h-screen font-mono flex flex-col ${t.bg} ${t.text}`}>

      {/* Logo animations: continuous glow, one-time bounce-in on load, hover scale on "Hanuman" */}
      <style>{`
        @keyframes typeGlow {
          0%, 100% {
            text-shadow: 0 0 4px rgba(255,255,255,0.6), 0 0 10px rgba(255,255,255,0.35);
          }
          50% {
            text-shadow: 0 0 10px rgba(255,255,255,0.9), 0 0 22px rgba(255,255,255,0.55);
          }
        }
        @keyframes hanumanGlow {
          0%, 100% {
            text-shadow: 0 0 2px rgba(234,179,8,0.35), 0 0 5px rgba(234,179,8,0.2);
          }
          50% {
            text-shadow: 0 0 4px rgba(234,179,8,0.5), 0 0 8px rgba(234,179,8,0.3);
          }
        }
        @keyframes logoBounceIn {
          0% {
            transform: scale(0.3);
            opacity: 0;
          }
          55% {
            transform: scale(1.15);
            opacity: 1;
          }
          75% {
            transform: scale(0.95);
            opacity: 1;
          }
          100% {
            transform: scale(1);
            opacity: 1;
          }
        }
        .glow-type {
          display: inline-block;
          animation: typeGlow 2s ease-in-out infinite;
          transition: transform 0.25s ease;
        }
        .glow-type:hover {
          transform: scale(1.12);
          animation-duration: 0.6s;
        }
        .glow-hanuman {
          display: inline-block;
          animation: hanumanGlow 2s ease-in-out infinite;
          transition: transform 0.25s ease;
        }
        .glow-hanuman:hover {
          transform: scale(1.12);
          animation-duration: 0.6s;
        }
        .logo-bounce-in {
          display: inline-block;
          animation: logoBounceIn 0.8s cubic-bezier(0.34, 1.56, 0.64, 1) both;
        }
        .btn-hover {
          transition: transform 0.18s ease, box-shadow 0.18s ease;
        }
        .btn-hover:hover {
          transform: scale(1.07);
          box-shadow: 0 2px 10px rgba(0,0,0,0.15);
        }
        .btn-hover:active {
          transform: scale(0.96);
        }
        .settings-spin:hover {
          transform: rotate(45deg) scale(1.1);
        }

        /* Language switch (PC/laptop): light slide + fade, only transform/opacity */
        @keyframes langSlideRight {
          from { transform: translateX(36px); opacity: 0; }
          to   { transform: translateX(0);    opacity: 1; }
        }
        @keyframes langSlideLeft {
          from { transform: translateX(-36px); opacity: 0; }
          to   { transform: translateX(0);     opacity: 1; }
        }
        @keyframes langLabelPop {
          from { transform: scale(0.85); opacity: 0; }
          to   { transform: scale(1);    opacity: 1; }
        }
        .lang-slide-right { animation: langSlideRight 0.32s ease-out both; }
        .lang-slide-left  { animation: langSlideLeft 0.32s ease-out both; }
        .lang-label-pop   { display: inline-block; animation: langLabelPop 0.25s ease-out both; }
        @media (prefers-reduced-motion: reduce) {
          .lang-slide-right, .lang-slide-left, .lang-label-pop { animation: none; }
        }
      `}</style>

      <header className="px-4 py-3 flex items-center justify-between gap-2 flex-wrap relative">
        <div>
          <h1 className={`text-xl font-semibold tracking-tight logo-bounce-in ${t.header}`}>
            <span className="glow-type">Type</span>
            <span className="text-yellow-500 glow-hanuman">Hanuman</span>
          </h1>
        </div>

        <div className="flex items-center gap-2">

          {/* Visitor Counter */}
          {visitorTotal !== null && (
            <div
              className="px-2.5 py-1.5 rounded-lg text-xs opacity-80 border"
              style={{ borderColor: 'rgba(128,128,128,0.3)' }}
              title="Total visitors"
            >
              👥 {visitorTotal.toLocaleString('en-IN')}
            </div>
          )}

          {/* Slot for page-specific header buttons (Hindi typing puts Custom + Exam Mode here) */}
          <div id="header-actions-slot" className="contents" />

          {/* Install Button */}
          {installPrompt && !isInstalled && (
            <button
              onClick={handleInstall}
              className="btn-hover px-3 py-1.5 rounded-lg text-xs font-bold transition-all bg-yellow-500 hover:bg-yellow-400 text-black"
            >
              ⬇️ Install App
            </button>
          )}

          {/* Settings Gear */}
          <div className="relative" ref={settingsRef}>
            <button
              onClick={() => setSettingsOpen((o) => !o)}
              className={`btn-hover settings-spin px-2.5 py-1.5 rounded-lg text-base transition-all ${t.btn}`}
              style={{ transition: 'transform 0.2s ease' }}
              aria-label="Settings"
            >
              ⚙️
            </button>

            {settingsOpen && (
              <div
                className={`absolute right-0 mt-2 w-72 max-h-[80vh] overflow-y-auto rounded-xl shadow-2xl border p-3 z-50 ${t.bg} ${t.text}`}
                style={{ borderColor: 'rgba(128,128,128,0.3)' }}
              >
                <SettingsPanel
                  themeStyles={t}
                  theme={theme}
                  themes={Object.keys(THEMES)}
                  onThemeChange={setTheme}
                  page={page}
                  onRaceToggle={() => {
                    setPage(page === 'multiplayer' ? 'typing' : 'multiplayer');
                    setSettingsOpen(false);
                  }}
                  onExamToggle={() => {
                    setPage(page === 'exam' ? 'typing' : 'exam');
                    setSettingsOpen(false);
                  }}
                  onFeedback={() => {
                    setFeedbackOpen(true);
                    setSettingsOpen(false);
                  }}
                />
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Language Toggle — centered, only on typing page, sits right above the typing test's own controls */}
      {page === 'typing' && isDesktop && (
        // PC / laptop: ONE button. Double click switches Hindi <-> English.
        <div className="flex justify-center pb-2">
          <button
            onDoubleClick={switchLanguage}
            className={`btn-hover select-none px-5 py-1.5 rounded-lg text-sm font-medium transition-colors ${t.activebtn}`}
            style={{ fontFamily: "'Noto Sans Devanagari', sans-serif" }}
          >
            <span key={language} className="lang-label-pop">
              {language === 'hi' ? 'हिंदी' : 'English'}
            </span>
          </button>
        </div>
      )}

      {page === 'typing' && !isDesktop && (
        // Phone / tablet: same two buttons as before
        <div className="flex justify-center gap-1 pb-2">
          <button
            onClick={() => setLanguage('en')}
            className={`btn-hover px-4 py-1.5 rounded-lg text-sm font-medium transition-colors ${language === 'en' ? t.activebtn : t.btn}`}
          >
            English
          </button>
          <button
            onClick={() => setLanguage('hi')}
            className={`btn-hover px-4 py-1.5 rounded-lg text-sm font-medium transition-colors ${language === 'hi' ? t.activebtn : t.btn}`}
            style={{ fontFamily: "'Noto Sans Devanagari', sans-serif" }}
          >
            हिंदी
          </button>
        </div>
      )}

      {/*
        Page shell: [gutter] [content, capped width] [gutter].
        On phones/small laptops there's no room for gutters, so they
        shrink to zero and content gets the full screen — nothing wasted,
        nothing cut off. On a big monitor or TV, content stays a
        comfortable, readable width in the center, and the leftover space
        on both sides is exactly where future ad slots go — no rework
        needed later, just fill those columns when ready.
      */}
      <main
        className="flex-1 grid"
        style={{ gridTemplateColumns: "minmax(0,1fr) min(100%, 64rem) minmax(0,1fr)" }}
      >
        <div aria-hidden="true" />

        <div className="flex flex-col px-4 pb-6 min-w-0" style={{ overflowX: 'clip' }}>

        {/* Typing Pages (wrapped so the slide animation plays on every language switch) */}
        {page === 'typing' && (
          <div key={language} className={slideClass}>
            {language === 'en' && (
              <TypingTest theme={theme} themeStyles={t} />
            )}
            {language === 'hi' && (
              <HindiTypingTest theme={theme} themeStyles={t} />
            )}
          </div>
        )}

        {/* Exam Mode (Hindi typing exams) — opened directly from a ?exam=cpct style link */}
        {page === 'examtyping' && (
          <ExamMode
            theme={theme}
            themeStyles={t}
            initialExam={autoExam}
            onExit={() => {
              // Link wala ?exam= hata do, taaki wapas jaane ke baad URL saaf rahe
              try {
                window.history.replaceState({}, '', window.location.pathname);
              } catch {
                // ignore
              }
              setPage('typing');
            }}
          />
        )}

        {/* Exam Hall */}
        {page === 'exam' && (
          <ExamHall
            theme={theme}
            themeStyles={t}
            onBack={() => setPage('typing')}
          />
        )}

        {/* Multiplayer */}
        {page === 'multiplayer' && !isInRace && (
          <MultiplayerLobby
            theme={theme} themeStyles={t} myId={myId}
            connected={connected} roomState={roomState} error={error}
            createRoom={createRoom} joinRoom={joinRoom}
            startRace={startRace} leaveRoom={leaveRoom}
            autoRoomCode={autoRoomCode}
          />
        )}

        {page === 'multiplayer' && isInRace && (
          <MultiplayerRace
            theme={theme} themeStyles={t} myId={myId} roomState={roomState}
            raceText={raceText} raceStarted={raceStarted}
            raceFinished={raceFinished} countdown={countdown}
            sendProgress={sendProgress} sendFinished={sendFinished}
            leaveRoom={leaveRoom} resetRace={resetRace}
            timeLimit={timeLimit}
          />
        )}
        </div>

        <div aria-hidden="true" />
      </main>

      {/* Footer */}
      <footer className="px-4 py-3 text-center text-xs opacity-70">
        <button
          onClick={() => setFeedbackOpen(true)}
          className="underline hover:opacity-100"
        >
          Feedback / Contact
        </button>
      </footer>

      {/* Feedback popup */}
      {feedbackOpen && (
        <FeedbackModal
          themeStyles={t}
          pageInfo={feedbackPageInfo}
          onClose={() => setFeedbackOpen(false)}
        />
      )}
    </div>
  );
}