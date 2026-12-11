import { useState } from "react";
import { GOAL_TRACK_OPTIONS, HERO_ISLAND_IMAGE, QUEST_STAGES } from "../data/presets";
import type { AppState, GoalTrackId } from "../types/learning";
import { CheckInCalendarCard } from "./CheckInCalendarCard";

interface GrowthDashboardProps {
  state: AppState;
  isCheckedInToday: boolean;
  onCheckInToday: () => void;
  onSelectGoalTrack: (track: GoalTrackId) => void;
  onCompleteQuest: (questId: string, xpReward: number) => void;
}

type LedgerTab = "vocab" | "grammar" | "errors" | "portfolio";

export function GrowthDashboard({
  state,
  isCheckedInToday,
  onCheckInToday,
  onSelectGoalTrack,
  onCompleteQuest,
}: GrowthDashboardProps) {
  const [ledgerTab, setLedgerTab] = useState<LedgerTab>("vocab");
  const [activeQuestId, setActiveQuestId] = useState<string | null>(null);
  const [questAnswers, setQuestAnswers] = useState<Record<number, number>>({});
  const [heroImgError, setHeroImgError] = useState(false);
  const [showAllBadges, setShowAllBadges] = useState(false);

  const activeGoal =
    GOAL_TRACK_OPTIONS.find((g) => g.id === state.settings.goalTrack) ?? GOAL_TRACK_OPTIONS[0];

  const masteredVocabCount = state.masteryWords.filter((w) => w.spokenCount > 0).length;
  const activatedGrammarCount = state.grammarRecords.length;
  const activeQuest = QUEST_STAGES.find((q) => q.id === activeQuestId) ?? null;

  const progressMetrics = [
    {
      label: "开口核心词",
      displayValue: `${masteredVocabCount}/${activeGoal.vocabTarget}`,
      pct: Math.min(100, Math.round((masteredVocabCount / activeGoal.vocabTarget) * 100)),
      textColor: "text-primary",
      barColor: "bg-primary",
    },
    {
      label: "激活句型",
      displayValue: `${activatedGrammarCount}/${activeGoal.grammarTarget}`,
      pct: Math.min(100, Math.round((activatedGrammarCount / activeGoal.grammarTarget) * 100)),
      textColor: "text-tertiary",
      barColor: "bg-tertiary",
    },
    {
      label: "口语实战轮次",
      displayValue: `${state.totalSpokenTurns} 轮`,
      pct: Math.min(100, Math.round((state.totalSpokenTurns / activeGoal.speakingTarget) * 100)),
      textColor: "text-secondary",
      barColor: "bg-secondary",
    },
    {
      label: "分级阅读量",
      displayValue: `${state.totalReadingWords.toLocaleString()} 词`,
      pct: Math.min(
        100,
        Math.round((state.totalReadingWords / activeGoal.readingTargetWords) * 100)
      ),
      textColor: "text-on-surface",
      barColor: "bg-spark-gold",
    },
  ];

  const achievements = [
    {
      id: "ach_first_talk",
      icon: "emoji_events",
      title: "破冰开口小勇士",
      desc: "完成首次 AI 伙伴 5 轮连贯口语对话",
      unlocked: state.totalSpokenTurns >= 5,
    },
    {
      id: "ach_streak",
      icon: "local_fire_department",
      title: "每日星火打卡达人",
      desc: "完成今日学习打卡并坚持练习",
      unlocked: isCheckedInToday,
    },
    {
      id: "ach_vocab",
      icon: "photo_camera",
      title: "课本活学活用魔法师",
      desc: "口语实战中自然用出 5 个以上核心词",
      unlocked: masteredVocabCount >= 5,
    },
    {
      id: "ach_writer",
      icon: "menu_book",
      title: "绘本小作家",
      desc: "在阅读工坊完成 1 篇分级阅读与续写",
      unlocked: state.portfolio.length >= 1,
    },
    {
      id: "ach_dialect",
      icon: "workspace_premium",
      title: "家乡文化小通",
      desc: "课间休息完成 1 题地方方言听音猜意",
      unlocked: state.dialectQuizSolvedIds.length >= 1,
    },
  ];

  const unlockedList = achievements.filter((a) => a.unlocked);
  const unlockedSummaryText =
    unlockedList.length > 0
      ? unlockedList.map((a) => a.title).join(" · ")
      : "完成今日打卡或 5 轮开口即可解锁首枚徽章";

  const handleQuestOption = (qIndex: number, optIndex: number) => {
    setQuestAnswers((prev) => ({ ...prev, [qIndex]: optIndex }));
  };

  const finishQuest = () => {
    if (!activeQuest) return;
    onCompleteQuest(activeQuest.id, activeQuest.xpReward);
    setActiveQuestId(null);
    setQuestAnswers({});
  };

  const allQuestAnswered =
    activeQuest !== null &&
    activeQuest.questions.every((_, idx) => questAnswers[idx] !== undefined);

  return (
    <div className="space-y-4">
      {/* iOS Card 1: Goal Hero + 2x2 Goal Selector + Streak/Check-in Bar */}
      <section
        aria-label="终极目标与打卡"
        className="bg-surface-lowest rounded-xl border border-outline-variant p-4 shadow-sm space-y-3"
      >
        {!heroImgError ? (
          <img
            src={HERO_ISLAND_IMAGE}
            alt="语言探险岛插画"
            referrerPolicy="no-referrer"
            onError={() => setHeroImgError(true)}
            className="w-full h-40 object-cover rounded-lg border border-outline-variant"
          />
        ) : (
          <div className="w-full h-40 rounded-lg border border-outline-variant bg-surface-low flex flex-col items-center justify-center p-4 text-center gap-1.5">
            <span
              className="material-symbols-outlined ms-filled text-[36px] text-primary"
              aria-hidden="true"
            >
              emoji_events
            </span>
            <span className="font-headline text-[14px] font-bold text-on-surface">
              {activeGoal.milestoneLabel}
            </span>
          </div>
        )}

        <div className="space-y-0.5">
          <h1 className="font-headline text-[20px] font-bold text-on-surface leading-snug">
            {activeGoal.title.replace("计划", "").replace("冲刺", "").replace("突破", "")} · 探险岛
          </h1>
          <p className="text-[12px] text-on-surface-variant">{activeGoal.summary}</p>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {GOAL_TRACK_OPTIONS.map((g) => {
            const active = g.id === state.settings.goalTrack;
            const shortTitle = g.title
              .replace("计划", "")
              .replace("冲刺", "")
              .replace("突破", "");
            return (
              <button
                key={g.id}
                type="button"
                onClick={() => onSelectGoalTrack(g.id)}
                className={`p-2.5 rounded-lg text-left active:scale-[0.97] stitch-transition cursor-pointer ${
                  active
                    ? "bg-primary-container border-2 border-primary"
                    : "bg-surface-low border border-outline-variant"
                }`}
              >
                <span
                  className={`font-headline text-[12px] font-bold block truncate ${
                    active ? "text-on-primary-container" : "text-on-surface"
                  }`}
                >
                  {shortTitle}
                  {active ? " ✓" : ""}
                </span>
                <span
                  className={`font-label text-[11px] font-semibold block truncate mt-0.5 ${
                    active ? "text-primary" : "text-on-surface-variant"
                  }`}
                >
                  {g.levelTag.split("·")[0].trim()}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between gap-2 pt-2 border-t border-outline-variant">
          <div className="flex items-center gap-1.5 min-w-0">
            <span
              className="material-symbols-outlined ms-filled text-[18px] text-secondary shrink-0"
              aria-hidden="true"
            >
              local_fire_department
            </span>
            <span className="font-mono text-[14px] font-bold text-on-surface tabular-nums truncate">
              {state.checkedInDates.length}天 · {state.xp.toLocaleString()} XP
            </span>
          </div>

          <button
            type="button"
            onClick={onCheckInToday}
            disabled={isCheckedInToday}
            className={`min-h-[42px] px-4 py-2 rounded-full font-headline text-[12px] font-bold whitespace-nowrap shrink-0 active:scale-[0.97] stitch-transition cursor-pointer ${
              isCheckedInToday
                ? "bg-success-soft text-success cursor-default"
                : "bg-primary text-on-primary shadow-sm"
            }`}
          >
            {isCheckedInToday ? "今日已打卡 ✓" : "完成今日打卡"}
          </button>
        </div>
      </section>

      {/* iOS Card 2: Monthly / Weekly Check-in Activity Calendar */}
      <CheckInCalendarCard
        checkedInDates={state.checkedInDates}
        dailyCheckInCounts={state.dailyCheckInCounts}
      />

      {/* iOS Card 3: 2x2 Quantified Progress Grid */}
      <section aria-label="核心量化进度" className="grid grid-cols-2 gap-3">
        {progressMetrics.map((m) => (
          <article
            key={m.label}
            className="bg-surface-lowest rounded-xl border border-outline-variant p-3.5 shadow-sm space-y-2"
          >
            <span className="font-label text-[12px] font-semibold text-on-surface-variant block">
              {m.label}
            </span>
            <span
              className={`font-mono text-[22px] font-bold tabular-nums leading-7 block ${m.textColor}`}
            >
              {m.displayValue}
            </span>
            <div className="w-full h-2 rounded-full bg-surface-high overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${m.barColor}`}
                style={{ width: `${Math.max(8, m.pct)}%` }}
              />
            </div>
          </article>
        ))}
      </section>

      {/* iOS Card 3: Parent-Visible Real Growth Ledger (Mobile List Rows) */}
      <section className="bg-surface-lowest rounded-xl border border-outline-variant p-4 shadow-sm space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-headline text-[16px] font-bold text-on-surface">
            家长可见 · 真实进步账本
          </h2>
          <span className="font-label text-[11px] font-semibold text-on-surface-variant">
            实时同步
          </span>
        </div>

        <div
          role="tablist"
          aria-label="成长账本分类"
          className="flex gap-1.5 overflow-x-auto pb-1"
        >
          {(
            [
              { id: "vocab", label: "词库掌握" },
              { id: "grammar", label: "已激活语法" },
              { id: "errors", label: "发音纠错" },
              { id: "portfolio", label: "写作作品" },
            ] as Array<{ id: LedgerTab; label: string }>
          ).map((tab) => {
            const active = ledgerTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setLedgerTab(tab.id)}
                className={`min-h-[38px] px-3 py-1 rounded-full font-headline text-[12px] font-bold shrink-0 stitch-transition cursor-pointer ${
                  active
                    ? "bg-primary text-on-primary shadow-xs"
                    : "bg-surface-low border border-outline-variant text-on-surface"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {ledgerTab === "vocab" && (
          <ul className="divide-y divide-outline-variant">
            {state.masteryWords.slice(0, 10).map((w) => (
              <li key={w.word} className="py-2.5 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <span className="font-headline text-[15px] font-bold text-on-surface">
                    {w.word}
                  </span>
                  <span className="text-[12px] text-on-surface-variant ml-1.5">
                    {w.meaningZh} · {w.spokenCount}次
                  </span>
                </div>
                {w.status === "mastered" ? (
                  <span className="px-2.5 py-1 rounded-full bg-success-soft text-success font-label text-[11px] font-semibold shrink-0">
                    ✓ 已掌握
                  </span>
                ) : w.status === "practicing" ? (
                  <span className="px-2.5 py-1 rounded-full bg-primary-container text-primary font-label text-[11px] font-semibold shrink-0">
                    ● 练习中
                  </span>
                ) : (
                  <span className="px-2.5 py-1 rounded-full bg-surface-low border border-outline-variant text-on-surface-variant font-label text-[11px] font-semibold shrink-0">
                    ○ 新词
                  </span>
                )}
              </li>
            ))}
          </ul>
        )}

        {ledgerTab === "grammar" && (
          <div className="space-y-2">
            {state.grammarRecords.map((g) => (
              <div
                key={g.pattern}
                className="p-3 rounded-lg bg-surface-low border border-outline-variant flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <p className="font-headline font-bold text-[13px] text-on-surface truncate">
                    {g.pattern}
                  </p>
                  <p className="text-[12px] text-on-surface-variant mt-0.5">{g.explanationZh}</p>
                </div>
                <span
                  className={`px-2.5 py-1 rounded-full font-label text-[11px] font-semibold shrink-0 ${
                    g.usedCount >= 3
                      ? "bg-success-soft text-success"
                      : "bg-primary-container text-primary"
                  }`}
                >
                  {g.usedCount >= 3 ? `✓ ${g.usedCount}次` : `● ${g.usedCount}次`}
                </span>
              </div>
            ))}
          </div>
        )}

        {ledgerTab === "errors" && (
          <div className="space-y-2.5">
            {state.errorLogs.length === 0 ? (
              <p className="text-[13px] text-on-surface-variant py-4 text-center">
                完成几轮口语对话后，语法与发音纠错轨迹会自动汇总在这里。
              </p>
            ) : (
              state.errorLogs.slice(0, 6).map((err) => (
                <div
                  key={err.id}
                  className="p-3 rounded-lg bg-surface-low border border-outline-variant space-y-1 text-[12px]"
                >
                  <div className="flex items-center justify-between text-on-surface-variant">
                    <span className="px-2 py-0.5 rounded-full bg-surface-lowest border border-outline-variant font-semibold text-[11px]">
                      {err.tagZh}
                    </span>
                    <span className="font-mono text-[11px]">{err.date}</span>
                  </div>
                  <p className="text-on-surface-variant line-through">{err.original}</p>
                  <p className="font-headline font-bold text-[13px] text-primary">
                    {err.corrected}
                  </p>
                  <p className="text-on-surface">语法：{err.tipZh}</p>
                  <p className="text-on-surface-variant">发音：{err.pronunciationTipZh}</p>
                </div>
              ))
            )}
          </div>
        )}

        {ledgerTab === "portfolio" && (
          <div className="space-y-2">
            {state.portfolio.length === 0 ? (
              <p className="text-[13px] text-on-surface-variant py-4 text-center">
                去「阅读」完成故事小续写，作品会自动珍藏在这里。
              </p>
            ) : (
              state.portfolio.map((item) => (
                <div
                  key={item.id}
                  className="p-3 rounded-lg bg-surface-low border border-outline-variant space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-label text-[11px] font-bold text-primary truncate">
                      {item.storyTitle}
                    </span>
                    <span className="font-mono text-[12px] font-bold text-secondary shrink-0">
                      {item.stars}/5 ★
                    </span>
                  </div>
                  <p className="font-headline text-[13px] text-on-surface">“{item.childWriting}”</p>
                  <p className="text-[12px] text-on-surface-variant">示范：{item.polishedText}</p>
                </div>
              ))
            )}
          </div>
        )}
      </section>

      {/* iOS Card 4: Interactive Goal Quests */}
      <section className="bg-surface-lowest rounded-xl border border-outline-variant p-4 shadow-sm space-y-3">
        <h2 className="font-headline text-[16px] font-bold text-on-surface">匹配目标的趣味闯关</h2>

        {activeQuest ? (
          <div className="space-y-3 ios-enter">
            <div className="flex items-center justify-between gap-2 text-[13px]">
              <span className="font-headline font-bold text-primary">{activeQuest.title}</span>
              <button
                type="button"
                onClick={() => {
                  setActiveQuestId(null);
                  setQuestAnswers({});
                }}
                className="text-on-surface-variant font-semibold text-[12px] cursor-pointer"
              >
                返回列表
              </button>
            </div>

            {activeQuest.questions.map((q, qIdx) => {
              const picked = questAnswers[qIdx];
              return (
                <div
                  key={qIdx}
                  className="p-3 rounded-lg bg-surface-low border border-outline-variant space-y-2"
                >
                  <p className="text-[12px] text-on-surface-variant">{q.promptZh}</p>
                  <p className="font-headline text-[14px] font-bold text-on-surface">
                    {q.questionEn}
                  </p>
                  <div className="space-y-1.5">
                    {q.options.map((opt, optIdx) => {
                      const isSelected = picked === optIdx;
                      const isRight = optIdx === q.answerIndex;
                      return (
                        <button
                          key={optIdx}
                          type="button"
                          onClick={() => handleQuestOption(qIdx, optIdx)}
                          className={`w-full text-left min-h-[42px] px-3 py-2 rounded-lg border font-headline text-[13px] font-semibold cursor-pointer stitch-transition ${
                            isSelected
                              ? isRight
                                ? "bg-success-soft border-success text-success"
                                : "bg-error-container border-error text-on-error-container"
                              : "bg-surface-lowest border-outline-variant text-on-surface"
                          }`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                  {picked !== undefined && (
                    <p className="text-[12px] text-on-surface-variant pt-0.5">{q.explanationZh}</p>
                  )}
                </div>
              );
            })}

            <button
              type="button"
              disabled={!allQuestAnswered}
              onClick={finishQuest}
              className="w-full min-h-[44px] rounded-full bg-primary text-on-primary font-headline text-[13px] font-bold shadow-sm active:scale-[0.97] stitch-transition cursor-pointer disabled:opacity-45"
            >
              领取通关奖励 (+{activeQuest.xpReward} XP)
            </button>
          </div>
        ) : (
          <ul className="space-y-2">
            {QUEST_STAGES.map((quest) => {
              const done = state.completedQuestIds.includes(quest.id);
              const isCurrentGoal = quest.goalTrack === state.settings.goalTrack;
              return (
                <li
                  key={quest.id}
                  className={`p-3 rounded-lg border flex items-center justify-between gap-2.5 ${
                    done
                      ? "bg-success-soft/60 border-success/40"
                      : isCurrentGoal
                      ? "bg-primary-container/55 border-primary/40"
                      : "bg-surface-low border-outline-variant"
                  }`}
                >
                  <div className="min-w-0">
                    <p className="font-headline text-[14px] font-bold text-on-surface truncate">
                      {quest.title}
                    </p>
                    <p className="font-label text-[11px] text-on-surface-variant truncate">
                      {isCurrentGoal ? "推荐 · " : ""}
                      {quest.subtitleZh} · +{quest.xpReward} XP
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveQuestId(quest.id);
                      setQuestAnswers({});
                    }}
                    className={`min-h-[38px] px-3.5 py-1.5 rounded-full font-headline text-[12px] font-bold shrink-0 active:scale-[0.96] stitch-transition cursor-pointer ${
                      done
                        ? "bg-surface-lowest border border-outline-variant text-success"
                        : "bg-primary text-on-primary shadow-xs"
                    }`}
                  >
                    {done ? "已通关 ✓" : "去闯关"}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* iOS Card 5: Growth Achievement Badges */}
      <section className="bg-surface-lowest rounded-xl border border-outline-variant p-4 shadow-sm space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-headline text-[16px] font-bold text-on-surface">
            成长成就徽章（{unlockedList.length}/{achievements.length}）
          </h2>
          <button
            type="button"
            onClick={() => setShowAllBadges((v) => !v)}
            className="font-label text-[12px] font-semibold text-primary cursor-pointer"
          >
            {showAllBadges ? "收起" : "查看全部"}
          </button>
        </div>

        <div className="p-3 rounded-lg bg-spark-gold-soft flex items-center gap-3">
          <span
            className="material-symbols-outlined ms-filled text-[22px] text-secondary shrink-0"
            aria-hidden="true"
          >
            emoji_events
          </span>
          <span className="font-headline text-[13px] font-bold text-on-surface leading-snug">
            {unlockedSummaryText}
          </span>
        </div>

        {showAllBadges && (
          <ul className="space-y-2 pt-1 ios-enter">
            {achievements.map((ach) => (
              <li
                key={ach.id}
                className={`flex items-center gap-2.5 p-2.5 rounded-lg ${
                  ach.unlocked
                    ? "bg-spark-gold-soft/60"
                    : "bg-surface-low border border-outline-variant opacity-80"
                }`}
              >
                <span
                  className={`material-symbols-outlined text-[20px] shrink-0 ${
                    ach.unlocked ? "ms-filled text-spark-gold" : "text-on-surface-variant"
                  }`}
                  aria-hidden="true"
                >
                  {ach.icon}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-headline text-[13px] font-bold text-on-surface">{ach.title}</p>
                  <p className="font-label text-[11px] text-on-surface-variant">{ach.desc}</p>
                </div>
                <span
                  className={`font-label text-[11px] font-bold shrink-0 ${
                    ach.unlocked ? "text-spark-gold" : "text-on-surface-variant"
                  }`}
                >
                  {ach.unlocked ? "已解锁" : "待解锁"}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
