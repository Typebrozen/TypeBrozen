export function Stat({ label, value }) {
    return (
      <div className="text-center min-w-[4.5rem]">
        <p className="text-3xl font-semibold tabular-nums">{value}</p>
        <p className="text-xs uppercase tracking-wider mt-0.5 opacity-60">{label}</p>
      </div>
    );
  }
  
  export function ProgressBar({ current, total, mode, timeLeft, duration, theme }) {
    const progress = mode === 'time'
      ? Math.max(0, Math.min(100, (timeLeft / duration) * 100))
      : Math.max(0, Math.min(100, (current / total) * 100));
  
    const getGradient = () => {
      if (theme === 'dark') return 'linear-gradient(90deg, #4b5563, #6b7280, #9ca3af)';
      if (theme === 'sepia') return 'linear-gradient(90deg, #c4a35a, #d2b48c, #e0c8a0)';
      return 'linear-gradient(90deg, #9ca3af, #b0b8c5, #cbd5e1)';
    };
  
    const getEmoji = () => {
      if (mode === 'time') {
        const pct = (timeLeft / duration) * 100;
        if (pct > 70) return "😎";
        if (pct > 40) return "⚡";
        if (pct > 15) return "⏰";
        if (pct > 0) return "💨";
        return "💥";
      }
      const pct = (current / total) * 100;
      if (pct > 70) return "🔥";
      if (pct > 40) return "💪";
      if (pct > 15) return "📝";
      return "🌱";
    };
  
    const getMessage = () => {
      if (mode === 'time') {
        const pct = (timeLeft / duration) * 100;
        if (pct > 70) return "On fire!";
        if (pct > 40) return "Keep going!";
        if (pct > 15) return "Tick tock!";
        if (pct > 0) return "Almost there!";
        return "Times up!";
      }
      const pct = (current / total) * 100;
      if (pct > 70) return "Almost done!";
      if (pct > 40) return "Halfway there!";
      if (pct > 15) return "Keep going!";
      return "Just started!";
    };
  
    return (
      <div className="w-full space-y-2">
        <div className="flex justify-between items-center text-xs">
          <span className="opacity-60">{mode === 'time' ? 'Time Remaining' : 'Words Completed'}</span>
          <span className="font-mono opacity-70">{mode === 'time' ? `${Math.floor(progress)}%` : `${current}/${total} words`}</span>
        </div>
        <div className="relative h-1 bg-white/10 rounded-full overflow-hidden">
          <div className="h-full rounded-full transition-all duration-300 ease-out opacity-60" style={{ width: `${progress}%`, background: getGradient() }} />
        </div>
        <div className="flex items-center gap-1.5 text-xs opacity-50">
          <span className="text-sm">{getEmoji()}</span>
          <span>{getMessage()}</span>
        </div>
      </div>
    );
  }
  
  export function MiniStat({ icon, value, label, theme }) {
    const box =
      theme === 'dark' ? 'bg-white/5 border-white/10'
      : theme === 'sepia' ? 'bg-black/10 border-amber-800/20'
      : 'bg-black/5 border-gray-300/30';
    const text =
      theme === 'dark' ? 'text-white'
      : theme === 'sepia' ? 'text-[#5a4a2e]'
      : 'text-gray-800';
    return (
      <div className={`flex items-center gap-2 rounded-xl border px-3 py-1.5 ${box} ${text}`}>
        <span className="text-sm">{icon}</span>
        <span className="text-sm font-semibold tabular-nums">{value}</span>
        <span className="text-[9px] uppercase tracking-wider opacity-60">{label}</span>
      </div>
    );
  }
  
  export function Heatmap({ keyErrors, theme }) {
    const commonKeys = ['a','b','c','d','e','f','g','h','i','j','k','l','m','n','o','p','q','r','s','t','u','v','w','x','y','z',' ','.'];
    const maxErrors = Math.max(...Object.values(keyErrors), 1);
    const getHeatColor = (count) => {
      const intensity = Math.min(1, count / maxErrors);
      if (theme === 'dark') return `rgba(250, 204, 21, ${0.3 + intensity * 0.5})`;
      if (theme === 'sepia') return `rgba(210, 180, 140, ${0.3 + intensity * 0.6})`;
      return `rgba(59, 130, 246, ${0.2 + intensity * 0.5})`;
    };
    const getTextColor = () => {
      if (theme === 'dark') return 'text-white';
      if (theme === 'sepia') return 'text-[#5a4a2e]';
      return 'text-gray-800';
    };
    return (
      <div className="flex flex-wrap gap-1 justify-center max-w-md">
        {commonKeys.map(key => {
          const errors = keyErrors[key] || 0;
          if (errors === 0) return null;
          return (
            <div key={key} className={`text-xs font-mono px-2 py-1 rounded transition-all hover:scale-110 ${getTextColor()}`} style={{ backgroundColor: getHeatColor(errors) }} title={`${key}: ${errors} errors`}>
              {key === ' ' ? '␣' : key}
            </div>
          );
        })}
      </div>
    );
  }