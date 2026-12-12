import { useEffect, useRef, useState } from "react";
import type { AppState, GoalTrackId } from "../types/learning";
import { CheckInCalendarCard } from "./CheckInCalendarCard";

interface GrowthDashboardProps {
  state: AppState;
  isCheckedInToday: boolean;
  onGoToSpeak: () => void;
  onGoToPronounce: () => void;
  onSelectGoalTrack?: (track: GoalTrackId) => void;
  onCompleteQuest?: (questId: string, xpReward: number) => void;
}

export function GrowthDashboard({
  state,
  isCheckedInToday,
  onGoToSpeak,
  onGoToPronounce,
}: GrowthDashboardProps) {
  const [playingSnap, setPlayingSnap] = useState<"first" | "latest" | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  const accentHistory = state.pronunciationCoach.accentHistory ?? [];
  const chartPoints = accentHistory.slice(-7);
  const firstScore = chartPoints[0]?.overallScore ?? 72;
  const latestScore = chartPoints[chartPoints.length - 1]?.overallScore ?? 85;
  const scoreDelta = latestScore - firstScore;

  const { first: firstVoice, latest: latestVoice } = state.pronunciationCoach.voiceSnapshots ?? {
    first: null,
    latest: null,
  };
  const hasTwoVoiceClips = Boolean(firstVoice && latestVoice && firstVoice.id !== latestVoice.id);

  const playVoiceSnapshot = (which: "first" | "latest", dataUrl: string) => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    if (playingSnap === which) {
      setPlayingSnap(null);
      return;
    }
    const audio = new Audio(dataUrl);
    audioRef.current = audio;
    setPlayingSnap(which);
    audio.onended = () => setPlayingSnap(null);
    audio.onerror = () => setPlayingSnap(null);
    void audio.play().catch(() => setPlayingSnap(null));
  };

  // Build crisp SVG sparkline coordinates (viewBox 320x104)
  const svgW = 320;
  const svgH = 104;
  const padX = 20;
  const padTop = 16;
  const padBottom = 22;
  const minVal = Math.max(50, Math.min(...chartPoints.map((p) => p.overallScore), 65) - 6);
  const maxVal = Math.min(100, Math.max(...chartPoints.map((p) => p.overallScore), 92) + 4);
  const span = Math.max(10, maxVal - minVal);

  const plotted = chartPoints.map((pt, idx) => {
    const x =
      chartPoints.length <= 1
        ? svgW / 2
        : padX + (idx / (chartPoints.length - 1)) * (svgW - padX * 2);
    const y = padTop + ((maxVal - pt.overallScore) / span) * (svgH - padTop - padBottom);
    return { ...pt, x, y };
  });

  const polylinePoints = plotted.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
  const areaPath =
    plotted.length >= 2
      ? `M ${plotted[0].x.toFixed(1)},${svgH - padBottom} ` +
        plotted.map((p) => `L ${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ") +
        ` L ${plotted[plotted.length - 1].x.toFixed(1)},${svgH - padBottom} Z`
      : "";

  const masteredVocabCount = state.masteryWords.filter((w) => w.spokenCount > 0).length;

  // Words tracked for accent breakthroughs
  const accentWords = state.pronunciationCoach.weakPhonemes.slice(0, 4);
  const hasAccentBreakthrough =
    scoreDelta >= 5 || accentWords.some((w) => w.lastScore >= 86 || w.lastScore > (w.initialScore ?? w.lastScore));

  const badges = [
    {
      id: "b_talk",
      icon: "record_voice_over",
      title: "开口小勇士",
      hint: `累计开口 ${state.totalSpokenTurns} 句`,
      unlocked: state.totalSpokenTurns >= 5,
    },
    {
      id: "b_accent",
      icon: "graphic_eq",
      title: "口音进步之星",
      hint: scoreDelta > 0 ? `口音提升 +${scoreDelta} 分` : "完成 2 次测音解锁",
      unlocked: hasAccentBreakthrough,
    },
    {
      id: "b_streak",
      icon: "local_fire_department",
      title: "坚持打卡达人",
      hint: `已坚持 ${state.checkedInDates.length} 天`,
      unlocked: isCheckedInToday || state.checkedInDates.length >= 7,
    },
    {
      id: "b_story",
      icon: "menu_book",
      title: "绘本小达人",
      hint: state.stories.length > 0 ? `已读 ${state.stories.length} 本绘本` : "读完 1 本绘本解锁",
      unlocked: state.stories.length >= 1 || state.portfolio.length >= 1,
    },
  ];
  const unlockedCount = badges.filter((b) => b.unlocked).length;

  return (
    <div className="space-y-4 ios-enter">
      {/* SECTION 1: ACCENT PROGRESS CURVE & BEFORE/AFTER VOICE COMPARISON */}
      <section
        aria-label="我的口音进步"
        className="bg-surface-lowest rounded-2xl border border-outline-variant p-4 shadow-sm space-y-3.5"
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-[12px] text-on-surface-variant">
              阶段口音反馈 · 最近 {chartPoints.length} 次开口
            </p>
            <h2 className="font-headline text-[17px] font-bold text-on-surface mt-0.5">
              我的口音进步轨迹
            </h2>
          </div>
          <div className="text-right shrink-0">
            <span className="font-mono text-[26px] font-bold text-primary leading-none tabular-nums block">
              {latestScore}
              <span className="text-[12px] font-normal text-on-surface-variant ml-0.5">分</span>
            </span>
            <span
              className={`font-headline text-[11.5px] font-bold ${
                scoreDelta >= 0 ? "text-success" : "text-on-surface-variant"
              }`}
            >
              {scoreDelta > 0
                ? `较起始 +${scoreDelta} 分`
                : scoreDelta === 0
                ? "保持稳定"
                : `继续加油`}
            </span>
          </div>
        </div>

        {/* Clean SVG Accent Trend Line */}
        {plotted.length >= 2 && (
          <div className="rounded-xl bg-surface-low/80 border border-outline-variant/60 px-2 pt-2 pb-1">
            <svg
              viewBox={`0 0 ${svgW} ${svgH}`}
              className="w-full h-[108px] overflow-visible"
              role="img"
              aria-label={`口音评分从 ${firstScore} 分提升至 ${latestScore} 分`}
            >
              <defs>
                <linearGradient id="accentAreaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--primary)" stopOpacity="0.22" />
                  <stop offset="100%" stopColor="var(--primary)" stopOpacity="0.01" />
                </linearGradient>
              </defs>

              {areaPath && <path d={areaPath} fill="url(#accentAreaGrad)" />}
              <polyline
                fill="none"
                stroke="var(--primary)"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={polylinePoints}
              />

              {plotted.map((pt, i) => {
                const isLast = i === plotted.length - 1;
                const isFirst = i === 0;
                return (
                  <g key={pt.id}>
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={isLast ? 5 : 3.2}
                      fill={isLast ? "var(--primary)" : "#ffffff"}
                      stroke="var(--primary)"
                      strokeWidth={isLast ? 2 : 1.8}
                    />
                    {(isFirst || isLast) && (
                      <text
                        x={pt.x}
                        y={pt.y - 9}
                        textAnchor="middle"
                        className="fill-on-surface font-mono text-[10px] font-bold"
                      >
                        {pt.overallScore}
                      </text>
                    )}
                    <text
                      x={pt.x}
                      y={svgH - 4}
                      textAnchor="middle"
                      className="fill-on-surface-variant text-[9.5px]"
                    >
                      {pt.date.slice(5)}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        )}

        <p className="text-[12.5px] text-on-surface leading-relaxed">
          {scoreDelta >= 8
            ? `进步太明显啦！发音从 ${firstScore} 分涨到 ${latestScore} 分，声调和连读听起来自然多了。`
            : scoreDelta > 0
            ? `正在稳步变地道！相比刚开始已经提高 ${scoreDelta} 分，再练几天就会更流畅。`
            : `每一次开口都会记录在这里，多练两次马上就能看到口音曲线往上升。`}
        </p>

        {/* Real Voice Before vs Latest Comparison Player */}
        <div className="pt-2.5 border-t border-outline-variant/60 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="font-headline text-[13px] font-bold text-on-surface">
              听听我的声音变化
            </span>
            <span className="text-[11px] text-on-surface-variant">
              {hasTwoVoiceClips ? "点下面亲自对比" : "录音后自动珍藏"}
            </span>
          </div>

          {hasTwoVoiceClips && firstVoice && latestVoice ? (
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => playVoiceSnapshot("first", firstVoice.audioDataUrl)}
                className={`p-2.5 rounded-xl border text-left cursor-pointer active:scale-[0.97] stitch-transition ${
                  playingSnap === "first"
                    ? "bg-primary-container border-primary"
                    : "bg-surface-low border-outline-variant/70"
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[11px] font-semibold text-on-surface-variant">
                    以前读的
                  </span>
                  <span className="material-symbols-outlined text-[16px] text-primary" aria-hidden="true">
                    {playingSnap === "first" ? "stop_circle" : "play_circle"}
                  </span>
                </div>
                <p className="font-headline text-[13px] font-bold text-on-surface truncate mt-0.5">
                  {firstVoice.word} · {firstVoice.score}分
                </p>
                <p className="font-mono text-[10.5px] text-on-surface-variant">{firstVoice.date}</p>
              </button>

              <button
                type="button"
                onClick={() => playVoiceSnapshot("latest", latestVoice.audioDataUrl)}
                className={`p-2.5 rounded-xl border text-left cursor-pointer active:scale-[0.97] stitch-transition ${
                  playingSnap === "latest"
                    ? "bg-success-soft border-success"
                    : "bg-primary-container/60 border-primary/40"
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[11px] font-bold text-primary">最新读的</span>
                  <span className="material-symbols-outlined text-[16px] text-primary" aria-hidden="true">
                    {playingSnap === "latest" ? "stop_circle" : "play_circle"}
                  </span>
                </div>
                <p className="font-headline text-[13px] font-bold text-on-surface truncate mt-0.5">
                  {latestVoice.word} · {latestVoice.score}分
                </p>
                <p className="font-mono text-[10.5px] text-primary">{latestVoice.date}</p>
              </button>
            </div>
          ) : firstVoice ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => playVoiceSnapshot("first", firstVoice.audioDataUrl)}
                className="flex-1 min-h-[42px] px-3 rounded-xl bg-surface-low border border-outline-variant/70 inline-flex items-center justify-center gap-1.5 font-headline text-[12px] font-bold text-on-surface cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px] text-primary" aria-hidden="true">
                  {playingSnap === "first" ? "stop_circle" : "play_circle"}
                </span>
                <span className="truncate">听首次录音 ({firstVoice.score}分)</span>
              </button>
              <button
                type="button"
                onClick={onGoToPronounce}
                className="min-h-[42px] px-3.5 rounded-xl bg-primary text-on-primary font-headline text-[12px] font-bold whitespace-nowrap shrink-0 cursor-pointer"
              >
                再录1次对比 →
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onGoToPronounce}
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-primary-container/75 text-on-primary-container font-headline text-[12.5px] font-bold flex items-center justify-between cursor-pointer active:scale-[0.98] stitch-transition"
            >
              <span>去发音教练录 2 段声音，亲自对比口音变化</span>
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                chevron_right
              </span>
            </button>
          )}
        </div>

        {/* Specific Sounds Improved List */}
        {accentWords.length > 0 && (
          <div className="pt-2.5 border-t border-outline-variant/60 space-y-1.5">
            <span className="text-[11.5px] font-semibold text-on-surface-variant block">
              重点攻克的发音词
            </span>
            <ul className="divide-y divide-outline-variant/50">
              {accentWords.map((card) => {
                const start = card.initialScore ?? card.lastScore;
                const diff = card.lastScore - start;
                return (
                  <li
                    key={card.id}
                    className="py-2 flex items-center justify-between gap-2 text-[12.5px]"
                  >
                    <div className="min-w-0">
                      <span className="font-headline font-bold text-on-surface">{card.word}</span>
                      <span className="text-[11.5px] text-on-surface-variant ml-2">
                        {card.focusTag}
                      </span>
                    </div>
                    <div className="font-mono text-[12px] tabular-nums shrink-0 flex items-center gap-1.5">
                      {diff > 0 ? (
                        <>
                          <span className="text-on-surface-variant">{start}→</span>
                          <span className="font-bold text-success">{card.lastScore}分</span>
                          <span className="text-[11px] font-bold text-success">+{diff}</span>
                        </>
                      ) : (
                        <span className="font-bold text-primary">{card.lastScore}分</span>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </section>

      {/* SECTION 2: SPEAKING SUMMARY & AUTO CHECK-IN CALENDAR */}
      <section className="bg-surface-lowest rounded-2xl border border-outline-variant p-4 shadow-sm space-y-3">
        <div className="grid grid-cols-3 divide-x divide-outline-variant/60 text-center">
          <div className="px-1">
            <p className="font-mono text-[20px] font-bold text-secondary tabular-nums leading-tight">
              {state.checkedInDates.length}天
            </p>
            <p className="text-[11px] text-on-surface-variant mt-0.5">坚持开口</p>
          </div>
          <div className="px-1">
            <p className="font-mono text-[20px] font-bold text-primary tabular-nums leading-tight">
              {state.totalSpokenTurns}句
            </p>
            <p className="text-[11px] text-on-surface-variant mt-0.5">累计开口</p>
          </div>
          <div className="px-1">
            <p className="font-mono text-[20px] font-bold text-tertiary tabular-nums leading-tight">
              {masteredVocabCount}词
            </p>
            <p className="text-[11px] text-on-surface-variant mt-0.5">张口会用</p>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-outline-variant/60">
          <span className="text-[12px] text-on-surface-variant">
            {isCheckedInToday ? "今天已开口练习，自动打卡完成" : "去开口说 1 句，马上自动打卡"}
          </span>
          {isCheckedInToday ? (
            <span className="font-headline text-[12px] font-bold text-success shrink-0">
              今日已打卡 ✓
            </span>
          ) : (
            <button
              type="button"
              onClick={onGoToSpeak}
              className="min-h-[36px] px-3.5 rounded-full bg-primary text-on-primary font-headline text-[12px] font-bold whitespace-nowrap shrink-0 cursor-pointer active:scale-95 stitch-transition"
            >
              去开口 →
            </button>
          )}
        </div>
      </section>

      <CheckInCalendarCard
        checkedInDates={state.checkedInDates}
        dailyCheckInCounts={state.dailyCheckInCounts}
      />

      {/* SECTION 3: COMPACT MOTIVATING BADGES */}
      <section className="bg-surface-lowest rounded-2xl border border-outline-variant p-4 shadow-sm space-y-3">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="font-headline text-[15.5px] font-bold text-on-surface">
            我的成长勋章
          </h2>
          <span className="font-mono text-[12px] font-bold text-primary tabular-nums">
            {unlockedCount}/{badges.length}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {badges.map((b) => (
            <div
              key={b.id}
              className={`p-3 rounded-xl border flex items-start gap-2.5 ${
                b.unlocked
                  ? "bg-spark-gold-soft/65 border-spark-gold/30"
                  : "bg-surface-low/70 border-outline-variant/60 opacity-70"
              }`}
            >
              <span
                className={`material-symbols-outlined text-[20px] shrink-0 mt-0.5 ${
                  b.unlocked ? "ms-filled text-spark-gold" : "text-on-surface-variant"
                }`}
                aria-hidden="true"
              >
                {b.icon}
              </span>
              <div className="min-w-0">
                <p className="font-headline text-[13px] font-bold text-on-surface truncate">
                  {b.title}
                </p>
                <p className="text-[11px] text-on-surface-variant truncate mt-0.5">{b.hint}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
