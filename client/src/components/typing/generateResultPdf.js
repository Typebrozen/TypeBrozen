import { QUOTES } from './constants';

// Builds and downloads the result PDF.
// Pass in the test data; throws an error if something goes wrong
// (the caller shows the alert).
export async function generateResultPdf({
  words,
  wordIndex,
  wordStatuses,
  typedWords,
  wpm,
  accuracy,
  consistencyScore,
  bestStreak,
  personalBest,
  isNewRecord,
  keyErrors,
  wpmHistory,
  mode,
  selectedTime,
}) {
  const { jsPDF } = await import('jspdf');

  const doneWords = words.slice(0, wordIndex);
  const totalTyped = doneWords.length;
  const wrongCount = doneWords.filter((_, i) => wordStatuses?.[i] === 'incorrect').length;
  const correctCount = totalTyped - wrongCount;

  let level = 'Beginner', tier = 'beginner';
  if (wpm >= 80) { level = 'Expert'; tier = 'expert'; }
  else if (wpm >= 60) { level = 'Advanced'; tier = 'advanced'; }
  else if (wpm >= 40) { level = 'Intermediate'; tier = 'intermediate'; }
  else if (wpm >= 20) { level = 'Learner'; tier = 'learner'; }
  const quote = QUOTES[tier][Math.floor(Math.random() * QUOTES[tier].length)];

  const nextTarget = [20, 40, 60, 80].find((x) => x > wpm);
  const goalPct = nextTarget ? Math.min(100, Math.round((wpm / nextTarget) * 100)) : 100;
  const goalText = nextTarget
    ? `${nextTarget - wpm} more WPM to reach the next level (${nextTarget} WPM)`
    : 'Maximum level reached. You are a typing legend!';

  const badges = [];
  if (wpm >= 60) badges.push('SPEEDSTER');
  if (accuracy >= 98 && totalTyped >= 10) badges.push('ACCURACY ACE');
  if (bestStreak >= 20) badges.push('STREAK MASTER');
  if (consistencyScore >= 85 && totalTyped >= 20) badges.push('CONSISTENT');
  if (wrongCount === 0 && totalTyped >= 10) badges.push('PERFECT RUN');
  if (isNewRecord) badges.push('NEW RECORD');
  if (badges.length === 0) badges.push('GETTING STARTED');

  const topKeys = Object.entries(keyErrors || {})
    .filter(([k]) => k.trim() !== '')
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8);

  let tip = 'Great balance of speed and accuracy. Keep practicing daily!';
  if (totalTyped < 10) tip = 'Type a longer test to get more accurate insights.';
  else if (accuracy < 90) tip = 'Slow down a little. Accuracy comes first, speed follows automatically.';
  else if (consistencyScore < 60) tip = 'Try to keep a steady rhythm. Avoid rushing and then stopping.';
  else if (topKeys.length) tip = `Practice these keys more: ${topKeys.slice(0, 3).map(([k]) => k.toUpperCase()).join(', ')}.`;

  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const PW = doc.internal.pageSize.getWidth();
  const PH = doc.internal.pageSize.getHeight();
  const M = 40;
  const CW = PW - M * 2;
  let y = 0;

  const DARK = [2, 6, 23];
  const NAVY = [15, 23, 42];
  const YELLOW = [250, 204, 21];
  const RED = [220, 38, 38];
  const GREEN = [22, 163, 74];
  const GRAY = [100, 116, 139];
  const LIGHT = [248, 250, 252];
  const BORDER = [226, 232, 240];
  const WHITE = [255, 255, 255];

  const newPage = () => { doc.addPage(); y = M; return y; };
  const ensure = (h) => { if (y + h > PH - M) newPage(); };

  // Header
  doc.setFillColor(...DARK);
  doc.rect(0, 0, PW, 150, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.setTextColor(...WHITE);
  doc.text('Type', M, 40);
  const typeW = doc.getTextWidth('Type');
  doc.setTextColor(...YELLOW);
  doc.text('Hanuman', M + typeW, 40);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(180, 190, 210);
  const modeText = mode === 'time' ? `Time Test - ${selectedTime / 60} min` : 'Custom Paragraph';
  doc.text('TYPING RESULT REPORT', PW - M, 30, { align: 'right' });
  doc.text(new Date().toLocaleString(), PW - M, 42, { align: 'right' });
  doc.text(modeText, PW - M, 54, { align: 'right' });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(60);
  doc.setTextColor(...YELLOW);
  doc.text(String(wpm), M, 115);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(150, 160, 180);
  doc.text('WORDS PER MINUTE', M, 130);

  doc.setFillColor(...YELLOW);
  doc.roundedRect(M, 138, doc.getTextWidth(level) + 24, 18, 9, 9, 'F');
  doc.setTextColor(...DARK);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text(level, M + 12, 150);

  y = 175;

  // Badges
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  let bx = M;
  badges.forEach((b) => {
    const w = doc.getTextWidth(b) + 16;
    if (bx + w > M + CW) { bx = M; y += 22; }
    doc.setFillColor(254, 249, 195);
    doc.setDrawColor(253, 224, 71);
    doc.roundedRect(bx, y, w, 18, 9, 9, 'FD');
    doc.setTextColor(133, 77, 14);
    doc.text(b, bx + 8, y + 12);
    bx += w + 6;
  });
  y += 34;

  // Stat grid
  const stats = [
    [`${accuracy}%`, 'Accuracy'],
    [`${consistencyScore}%`, 'Consistency'],
    [`${bestStreak}`, 'Best Streak'],
    [`${personalBest}`, 'Personal Best'],
    [`${totalTyped}`, 'Words Typed'],
    [`${correctCount}`, 'Correct'],
    [`${wrongCount}`, 'Wrong'],
    [mode === 'time' ? `${selectedTime / 60}m` : 'Custom', 'Test'],
  ];
  const cardW = (CW - 3 * 8) / 4;
  const cardH = 55;
  stats.forEach(([val, label], i) => {
    const col = i % 4, row = Math.floor(i / 4);
    const cx = M + col * (cardW + 8);
    const cy = y + row * (cardH + 8);
    doc.setFillColor(...LIGHT);
    doc.setDrawColor(...BORDER);
    doc.roundedRect(cx, cy, cardW, cardH, 6, 6, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(16);
    doc.setTextColor(...NAVY);
    doc.text(String(val), cx + cardW / 2, cy + 26, { align: 'center' });
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(...GRAY);
    doc.text(label.toUpperCase(), cx + cardW / 2, cy + 42, { align: 'center' });
  });
  y += 2 * (cardH + 8) + 14;

  // Quote
  ensure(64);
  doc.setFillColor(...NAVY);
  doc.roundedRect(M, y, CW, 44, 8, 8, 'F');
  doc.setDrawColor(...YELLOW);
  doc.setLineWidth(3);
  doc.line(M, y + 4, M, y + 40);
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(11);
  doc.setTextColor(...WHITE);
  doc.text(doc.splitTextToSize(`"${quote}"`, CW - 30), M + 16, y + 20);
  y += 64;

  // Speed chart
  if (wpmHistory && wpmHistory.length >= 2) {
    ensure(120);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(...NAVY);
    doc.text('Speed Over Time', M, y);
    y += 10;
    const chartH = 90;
    doc.setFillColor(...NAVY);
    doc.roundedRect(M, y, CW, chartH, 6, 6, 'F');
    const max = Math.max(...wpmHistory, 10);
    const pad = 12;
    const pts = wpmHistory.map((v, i) => [
      M + pad + (i * (CW - 2 * pad)) / (wpmHistory.length - 1),
      y + chartH - pad - (v / max) * (chartH - 2 * pad),
    ]);
    doc.setDrawColor(...YELLOW);
    doc.setLineWidth(2);
    for (let i = 0; i < pts.length - 1; i++) doc.line(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]);
    doc.setFillColor(...YELLOW);
    pts.forEach(([px, py]) => doc.circle(px, py, 2, 'F'));
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(180, 190, 210);
    doc.text(`Peak ${max} WPM`, M + pad, y + 14);
    y += chartH + 20;
  }

  // Next goal
  ensure(80);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(...NAVY);
  doc.text('Next Goal', M, y);
  y += 10;
  doc.setFillColor(...BORDER);
  doc.roundedRect(M, y, CW, 10, 5, 5, 'F');
  doc.setFillColor(...YELLOW);
  doc.roundedRect(M, y, (CW * goalPct) / 100, 10, 5, 5, 'F');
  y += 20;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(...GRAY);
  doc.text(goalText, M, y);
  y += 20;

  doc.setFillColor(236, 253, 245);
  doc.setDrawColor(167, 243, 208);
  const tipLines = doc.splitTextToSize(`Tip: ${tip}`, CW - 24);
  const tipH = tipLines.length * 12 + 14;
  ensure(tipH);
  doc.roundedRect(M, y, CW, tipH, 6, 6, 'FD');
  doc.setTextColor(6, 95, 70);
  doc.text(tipLines, M + 12, y + 16);
  y += tipH + 20;

  // Typed text
  ensure(40);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(...NAVY);
  doc.text('Your Typing', M, y);
  y += 14;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(...GRAY);
  doc.text('Red = wrong letters   |   Red box = whole word wrong', M, y);
  y += 14;

  doc.setFont('courier', 'normal');
  doc.setFontSize(11);
  let x = M;
  const lineH = 18;
  ensure(lineH);

  doneWords.forEach((correct, i) => {
    const wrong = wordStatuses?.[i] === 'incorrect';
    const typed = typedWords?.[i] || '';
    const display = wrong ? (typed || correct) : correct;
    const w = doc.getTextWidth(display + ' ');
    if (x + w > M + CW) { x = M; y += lineH; ensure(lineH); }

    if (wrong) {
      let matches = 0;
      for (let k = 0; k < Math.min(typed.length, correct.length); k++) if (typed[k] === correct[k]) matches++;
      if (!typed || matches === 0) {
        const bw = doc.getTextWidth(display) + 6;
        doc.setFillColor(254, 226, 226);
        doc.setDrawColor(252, 165, 165);
        doc.roundedRect(x - 2, y - 11, bw, 15, 3, 3, 'FD');
        doc.setTextColor(...RED);
        doc.text(display, x, y);
      } else {
        let cx2 = x;
        for (let k = 0; k < display.length; k++) {
          const ch = display[k];
          const ok = k < correct.length && ch === correct[k];
          doc.setTextColor(...(ok ? NAVY : RED));
          doc.text(ch, cx2, y);
          cx2 += doc.getTextWidth(ch);
        }
      }
    } else {
      doc.setTextColor(...NAVY);
      doc.text(display, x, y);
    }
    x += w;
  });
  y += lineH + 20;

  // Mistakes table
  const mistakes = doneWords
    .map((w, i) => ({ correct: w, typed: typedWords?.[i] || '', i }))
    .filter(({ i }) => wordStatuses?.[i] === 'incorrect');

  ensure(30);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(...NAVY);
  doc.text('Mistakes', M, y);
  y += 12;

  if (mistakes.length === 0) {
    doc.setFillColor(236, 253, 245);
    doc.roundedRect(M, y, CW, 30, 6, 6, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(4, 120, 87);
    doc.text('No mistakes at all. Perfect typing!', M + CW / 2, y + 19, { align: 'center' });
    y += 40;
  } else {
    const rowH = 18;
    const col1 = M, col2 = M + 250, colEnd = M + CW;
    doc.setFillColor(...NAVY);
    doc.rect(M, y, CW, rowH, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(...WHITE);
    doc.text('You typed', col1 + 8, y + 12);
    doc.text('Correct word', col2 + 8, y + 12);
    y += rowH;

    doc.setFont('courier', 'normal');
    doc.setFontSize(10);
    mistakes.slice(0, 40).forEach(({ typed, correct }) => {
      ensure(rowH);
      doc.setDrawColor(...BORDER);
      doc.line(M, y + rowH, colEnd, y + rowH);
      let cx2 = col1 + 8;
      if (!typed) {
        doc.setTextColor(...RED);
        doc.text('(blank)', cx2, y + 13);
      } else {
        for (let k = 0; k < typed.length; k++) {
          const ok = k < correct.length && typed[k] === correct[k];
          doc.setTextColor(...(ok ? NAVY : RED));
          doc.text(typed[k], cx2, y + 13);
          cx2 += doc.getTextWidth(typed[k]);
        }
      }
      doc.setTextColor(...GREEN);
      doc.text(correct, col2 + 8, y + 13);
      y += rowH;
    });
    if (mistakes.length > 40) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(...GRAY);
      doc.text(`+ ${mistakes.length - 40} more mistakes not shown`, M, y + 12);
      y += 20;
    }
    y += 14;
  }

  // Problem keys
  ensure(40);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(...NAVY);
  doc.text('Problem Keys', M, y);
  y += 14;
  if (!topKeys.length) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(...GRAY);
    doc.text('No problem keys', M, y);
    y += 20;
  } else {
    let kx = M;
    doc.setFont('courier', 'bold');
    doc.setFontSize(11);
    topKeys.forEach(([k, n]) => {
      const label = `${k}  (${n})`;
      const w = doc.getTextWidth(label) + 20;
      if (kx + w > M + CW) { kx = M; y += 26; }
      doc.setFillColor(254, 243, 199);
      doc.setDrawColor(252, 211, 77);
      doc.roundedRect(kx, y - 12, w, 20, 5, 5, 'FD');
      doc.setTextColor(146, 64, 14);
      doc.text(label, kx + 10, y + 2);
      kx += w + 6;
    });
    y += 30;
  }

  // Footer on every page
  const pageCount = doc.internal.getNumberOfPages();
  for (let p = 1; p <= pageCount; p++) {
    doc.setPage(p);
    doc.setFillColor(...DARK);
    doc.rect(0, PH - 28, PW, 28, 'F');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(200, 200, 210);
    doc.text('Generated by TypeHanuman.com - Keep practicing every day', PW / 2, PH - 12, { align: 'center' });
  }

  doc.save(`TypeHanuman-Result-${wpm}WPM.pdf`);
}