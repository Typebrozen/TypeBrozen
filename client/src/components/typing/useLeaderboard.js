import { useEffect, useState } from 'react';
import {
  LEADERBOARD_SECONDS,
  LEADERBOARD_MIN_ACCURACY,
  LEADERBOARD_SIZE,
} from './constants';

// All weekly leaderboard logic lives here.
// Pass in the current test info; get back everything the result screen needs.
export default function useLeaderboard({ finished, mode, selectedTime, wpm, accuracy }) {
  const [board, setBoard] = useState(null); // { top, champions, secondsLeft }
  const [lbName, setLbName] = useState(() => {
    try { return localStorage.getItem('th_lb_name') || ''; } catch { return ''; }
  });
  const [lbStatus, setLbStatus] = useState('idle'); // idle | submitting | done
  const [lbError, setLbError] = useState('');
  const [lbResult, setLbResult] = useState(null); // { rank, isChampion, improved, wpm }

  const loadBoard = async () => {
    try {
      const res = await fetch('/api/leaderboard');
      const data = await res.json();
      if (data && data.ok) setBoard(data);
    } catch {
      // Leaderboard is optional: if it fails, the test still works normally
    }
  };

  // Reload fresh data every time a test finishes
  useEffect(() => {
    if (finished) {
      setLbStatus('idle');
      setLbError('');
      setLbResult(null);
      loadBoard();
    }
  }, [finished]);

  const lbEligible =
    mode === 'time' &&
    selectedTime === LEADERBOARD_SECONDS &&
    Number(accuracy) >= LEADERBOARD_MIN_ACCURACY &&
    Number(wpm) >= 1;

  const lbQualifies =
    lbEligible &&
    board &&
    (board.top.length < LEADERBOARD_SIZE ||
      Number(wpm) > board.top[LEADERBOARD_SIZE - 1].wpm);

  const submitScore = async () => {
    if (lbStatus === 'submitting') return;
    setLbStatus('submitting');
    setLbError('');
    try {
      const res = await fetch('/api/leaderboard', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: lbName,
          wpm,
          accuracy,
          duration: LEADERBOARD_SECONDS,
        }),
      });
      const data = await res.json();
      if (data && data.ok) {
        try { localStorage.setItem('th_lb_name', lbName.trim()); } catch { /* ignore */ }
        setLbResult(data);
        setLbStatus('done');
        loadBoard();
      } else {
        setLbError((data && data.error) || 'Could not save score. Please try again.');
        setLbStatus('idle');
      }
    } catch {
      setLbError('Network problem. Please try again.');
      setLbStatus('idle');
    }
  };

  // ---- Weekly Champion: helper values for the result screen ----
  const champ = board && board.top[0] ? board.top[0] : null;
  const myNameLower = lbName.trim().toLowerCase();
  const iAmChampion =
    lbStatus === 'done' && !!champ && champ.name.toLowerCase() === myNameLower;
  const justWonCrown = iAmChampion && !!lbResult && !!lbResult.improved;
  const gapToCrown =
    champ && !iAmChampion && Number(wpm) < champ.wpm
      ? Math.round((champ.wpm - Number(wpm)) * 10) / 10
      : 0;

  return {
    board,
    champ,
    lbName,
    setLbName,
    lbStatus,
    lbError,
    lbResult,
    lbEligible,
    lbQualifies,
    submitScore,
    iAmChampion,
    justWonCrown,
    gapToCrown,
    minAccuracy: LEADERBOARD_MIN_ACCURACY,
  };
}