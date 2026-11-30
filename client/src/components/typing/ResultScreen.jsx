import { useState } from 'react';
import { MiniStat, Heatmap } from './Widgets';
import { generateResultPdf } from './generateResultPdf';
import { LEADERBOARD_STYLE, CONFETTI, LEADERBOARD_SECONDS } from './constants';

// "4d 12h" / "5h 20m" / "12m"
function formatResetTime(totalSeconds) {
  const s = Math.max(0, Number(totalSeconds) || 0);
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (d > 0) return `${d}d ${h}h`;
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

// Result screen shown after a test finishes.
// testData = all the test numbers/words, lb = object from useLeaderboard
export default function ResultScreen({ theme, colors, testData, lb, onTryAgain, onNewTest }) {
  const [showHeatmap, setShowHeatmap] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const {
    wpm, accuracy, consistencyScore, bestStreak, personalBest,
    isNewRecord, keyErrors, mode, selectedTime,
  } = testData;

  const {
    board, champ, lbName, setLbName, lbStatus, lbError, lbResult,
    lbEligible, lbQualifies, submitScore, iAmChampion, justWonCrown,
    gapToCrown, minAccuracy,
  } = lb;

  const handleDownload = async () => {
    if (downloading) return;
    setDownloading(true);
    try {
      await generateResultPdf(testData);
    } catch (err) {
      console.error('PDF error:', err);
      alert('Could not create the PDF. Please try again.');
    } finally {
      setDownloading(false);
    }
  };

  // 📲 WhatsApp challenge (free, brings new visitors)
  const shareOnWhatsApp = () => {
    const challenge = champ
      ? ` This week's champion is ${champ.name} with ${champ.wpm} WPM. Can you beat them?`
      : ' Can you beat me?';
    const text = `⌨️ I just typed ${wpm} WPM (${accuracy}% accuracy) on TypeHanuman!${challenge} 👉 https://typehanuman.com`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
  };

  return (
    <div className="flex flex-col items-center justify-center flex-1 gap-6 max-w-4xl mx-auto w-full">
      {isNewRecord && (
        <div className={`backdrop-blur-xl border rounded-full px-6 py-2 ${theme === 'dark' ? 'bg-yellow-500/20 border-yellow-400/30' : theme === 'sepia' ? 'bg-amber-500/20 border-amber-600/30' : 'bg-blue-500/20 border-blue-400/30'}`}>
          <p className={`font-medium text-sm ${theme === 'dark' ? 'text-yellow-400' : theme === 'sepia' ? 'text-amber-700' : 'text-blue-600'}`}>NEW PERSONAL BEST!</p>
        </div>
      )}

      <div className="text-center">
        <p className={`text-[clamp(4.5rem,15vw,9rem)] font-bold tabular-nums ${
          theme === 'dark' ? 'text-transparent bg-clip-text bg-gradient-to-b from-white to-zinc-400'
          : theme === 'sepia' ? 'text-transparent bg-clip-text bg-gradient-to-b from-[#5a4a2e] to-[#a0906e]'
          : 'text-transparent bg-clip-text bg-gradient-to-b from-gray-800 to-gray-400'
        }`}>{wpm}</p>
        <p className={`text-xs uppercase tracking-widest mt-2 ${colors.textMuted}`}>Words Per Minute</p>
      </div>

      {/* 👑 Weekly Champion: the big thing people want to beat */}
      {mode === 'time' && board && (
        <div className="w-full max-w-md flex flex-col gap-3">
          <style>{LEADERBOARD_STYLE}</style>

          {/* Claim box / message */}
          {lbStatus === 'done' && lbResult ? (
            <p className={`text-center text-sm font-semibold ${colors.textNormal}`}>
              {lbResult.improved
                ? '🎉 You are the new Weekly Champion!'
                : `💪 Your best this week is still ${lbResult.wpm} WPM. You hold the crown!`}
            </p>
          ) : lbQualifies ? (
            <div className={`${colors.glassCard} p-4 flex flex-col gap-2`}>
              <p className="text-center text-sm font-semibold text-yellow-400">
                🔥 You beat the record! Enter your name to claim the crown
              </p>
              <div className="flex gap-2">
                <input
                  value={lbName}
                  onChange={(e) => setLbName(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') submitScore(); }}
                  maxLength={15}
                  placeholder="Your name"
                  autoComplete="off"
                  spellCheck={false}
                  className={`flex-1 min-w-0 rounded-xl px-4 py-2 text-sm outline-none ${colors.glassCard} ${colors.textNormal}`}
                />
                <button
                  onClick={submitScore}
                  disabled={lbStatus === 'submitting' || lbName.trim().length < 3}
                  className="px-5 py-2 rounded-xl text-sm font-bold bg-yellow-400 text-black transition-all hover:scale-105 disabled:opacity-50 disabled:hover:scale-100"
                >
                  {lbStatus === 'submitting' ? '...' : 'Claim 👑'}
                </button>
              </div>
              {lbError && <p className="text-xs text-red-400 text-center">{lbError}</p>}
              <p className={`text-[10px] text-center ${colors.textMuted}`}>
                3 to 15 characters. Letters, numbers and spaces only.
              </p>
            </div>
          ) : lbEligible ? (
            <p className={`text-center text-sm font-medium ${colors.textNormal}`}>
              {"👏 You typed well, but you did not beat this week's record."}
            </p>
          ) : (
            <p className={`text-center text-xs ${colors.textMuted}`}>
              {selectedTime !== LEADERBOARD_SECONDS
                ? '🏆 Take the 1 min test to enter the weekly leaderboard'
                : `🏆 Get ${minAccuracy}%+ accuracy to enter the weekly leaderboard`}
            </p>
          )}

          {/* The Champion card */}
          {champ ? (
            <div
              className={`lb-glow relative overflow-hidden rounded-2xl px-4 py-6 text-center border ${iAmChampion ? 'border-yellow-400' : 'border-yellow-400/50'}`}
              style={{ background: 'linear-gradient(180deg, rgba(250,204,21,0.18), rgba(250,204,21,0.04))' }}
            >
              {justWonCrown && (
                <div className="lb-confetti" aria-hidden="true">
                  {CONFETTI.map((p, i) => (
                    <span key={i} style={{ left: p.left, animationDelay: p.delay }}>{p.emoji}</span>
                  ))}
                </div>
              )}
              <div className="relative">
                <div className="lb-crown text-4xl leading-none">👑</div>
                <p className="text-[10px] uppercase tracking-[0.35em] mt-2 text-yellow-500">Weekly Champion</p>
                <p className="lb-gold-name text-4xl font-extrabold mt-1 truncate">{champ.name}</p>
                <p className={`mt-1 ${colors.textNormal}`}>
                  <span className="text-3xl font-black tabular-nums text-yellow-400">{champ.wpm}</span>
                  <span className="text-xs ml-1 opacity-70">WPM</span>
                </p>
                {iAmChampion && (
                  <span className="inline-block mt-2 text-[10px] font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-yellow-400 text-black">
                    {"That's you! 🎉"}
                  </span>
                )}
                {gapToCrown > 0 && selectedTime === LEADERBOARD_SECONDS ? (
                  <p className={`mt-3 text-xs ${colors.textNormal}`}>
                    ⚡ You are only <span className="font-bold text-yellow-400">{gapToCrown} WPM</span> away from taking the crown. One more try!
                  </p>
                ) : lbEligible && !lbQualifies && !iAmChampion ? (
                  <p className={`mt-3 text-xs ${colors.textNormal}`}>
                    ⚡ Beat <span className="font-bold text-yellow-400">{champ.wpm} WPM</span> to take the crown!
                  </p>
                ) : null}
                <p className={`mt-3 text-[10px] ${colors.textMuted}`}>
                  ⏳ New champion race starts in {formatResetTime(board.secondsLeft)}
                </p>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl px-4 py-6 text-center border border-dashed border-yellow-400/50">
              <div className="text-4xl">👑</div>
              <p className={`text-sm mt-2 ${colors.textNormal}`}>The crown is empty this week. Be the first Champion!</p>
              <p className={`mt-2 text-[10px] ${colors.textMuted}`}>
                ⏳ Week resets in {formatResetTime(board.secondsLeft)}
              </p>
            </div>
          )}
        </div>
      )}

      {/* Small stats: less important, so they stay small */}
      <div className="flex flex-wrap justify-center gap-2 w-full">
        <MiniStat icon="🎯" value={`${accuracy}%`} label="Accuracy" theme={theme} />
        <MiniStat icon="📊" value={`${consistencyScore}%`} label="Consistency" theme={theme} />
        <MiniStat icon="🔥" value={bestStreak} label="Streak" theme={theme} />
        <MiniStat icon="🏆" value={personalBest} label="Best" theme={theme} />
      </div>

      <div className={`${colors.glassCard} p-4 w-full max-w-md text-center`}>
        <button onClick={() => setShowHeatmap(!showHeatmap)} className={`text-xs uppercase tracking-wider flex items-center gap-2 mx-auto ${colors.textMuted}`}>
          Problem Keys {showHeatmap ? '▲' : '▼'}
        </button>
        {showHeatmap && (
          <div className="mt-3">
            <Heatmap keyErrors={keyErrors} theme={theme} />
            <p className={`text-xs mt-2 ${colors.textMuted}`}>Hotter = more errors</p>
          </div>
        )}
      </div>

      <div className="text-center">
        <p className={`text-xl font-medium ${colors.textNormal}`}>
          {wpm >= 80 ? "Blazing fast!" : wpm >= 60 ? "Great speed!" : wpm >= 40 ? "Good job!" : wpm >= 20 ? "Keep practicing!" : "Just getting started!"}
        </p>
      </div>

      <div className="flex gap-4 flex-wrap justify-center pt-2">
        <button onClick={onTryAgain} className={`px-8 py-3 rounded-xl text-sm font-medium transition-all hover:scale-105 ${theme === 'dark' ? 'bg-white text-black' : theme === 'sepia' ? 'bg-[#5a4a2e] text-white' : 'bg-gray-800 text-white'}`}>
          Try Again
        </button>
        <button onClick={onNewTest} className={`px-8 py-3 rounded-xl text-sm transition-all hover:scale-105 ${colors.glassButton} ${colors.textNormal}`}>
          New Test
        </button>
        <button
          onClick={handleDownload}
          disabled={downloading}
          className={`px-8 py-3 rounded-xl text-sm transition-all hover:scale-105 disabled:opacity-60 disabled:cursor-wait ${colors.glassButton} ${colors.textNormal}`}
        >
          {downloading ? '⏳ Preparing PDF...' : '⬇ Download Result (PDF)'}
        </button>
        <button
          onClick={shareOnWhatsApp}
          className={`px-8 py-3 rounded-xl text-sm transition-all hover:scale-105 ${colors.glassButton} ${colors.textNormal}`}
        >
          📲 Challenge a Friend
        </button>
      </div>
    </div>
  );
}