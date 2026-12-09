import { useState } from "react";
import {
  DIALECT_PROFILES,
  DIFFICULTY_OPTIONS,
  GOAL_TRACK_OPTIONS,
  LANGUAGE_OPTIONS,
  THEME_OPTIONS,
} from "../data/presets";
import { playSpeech } from "../lib/audio";
import type { UnifiedSettings } from "../types/learning";

interface MobileSettingsAndDialectPageProps {
  initialFocus: "settings" | "dialect";
  settings: UnifiedSettings;
  isCheckedInToday: boolean;
  streakDays: number;
  xp: number;
  solvedQuizIds: string[];
  onUpdateSettings: (patch: Partial<UnifiedSettings>) => void;
  onCheckInToday: () => void;
  onSolveQuiz: (quizId: string) => void;
}

interface DialectChatTurn {
  role: "user" | "assistant";
  text: string;
  phonetic?: string;
  mandarin?: string;
}

export function MobileSettingsAndDialectPage({
  initialFocus,
  settings,
  isCheckedInToday,
  streakDays,
  xp,
  solvedQuizIds,
  onUpdateSettings,
  onCheckInToday,
  onSolveQuiz,
}: MobileSettingsAndDialectPageProps) {
  const [dialectMode, setDialectMode] = useState<"quiz" | "chat">("quiz");
  const [quizSelection, setQuizSelection] = useState<Record<string, number>>({});
  const [chatHistory, setChatHistory] = useState<DialectChatTurn[]>([]);
  const [quickHints, setQuickHints] = useState<string[]>([]);
  const [chatDraft, setChatDraft] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [playingText, setPlayingText] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const dialect =
    DIALECT_PROFILES.find((d) => d.id === settings.preferredDialectId) ?? DIALECT_PROFILES[0];

  const activeTurns: DialectChatTurn[] =
    chatHistory.length > 0
      ? chatHistory
      : [
          {
            role: "assistant",
            text: dialect.greetingDialect,
            phonetic: dialect.greetingPhonetic,
            mandarin: dialect.greetingMandarin,
          },
        ];

  const activeHints = quickHints.length > 0 ? quickHints : dialect.quickHints;

  const speakDialect = (text: string) => {
    setPlayingText(text);
    void playSpeech({
      text,
      voiceName: dialect.voiceName,
      style: dialect.voiceStyle,
      onEnd: () => setPlayingText(null),
    });
  };

  const handleSelectDialect = (id: string) => {
    onUpdateSettings({ preferredDialectId: id });
    setChatHistory([]);
    setQuickHints([]);
    setErrorMsg(null);
  };

  const sendDialectMessage = async (text: string) => {
    const cleaned = text.trim();
    if (!cleaned || isSending) return;
    setErrorMsg(null);
    setChatDraft("");
    setIsSending(true);

    const nextTurns: DialectChatTurn[] = [...activeTurns, { role: "user", text: cleaned }];
    setChatHistory(nextTurns);

    try {
      const res = await fetch("/api/dialect/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          dialectName: dialect.name,
          userText: cleaned,
          history: nextTurns.map((t) => ({ role: t.role, text: t.text })),
        }),
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || "方言小剧场暂时忙碌，请再试一次");
      }
      const data = (await res.json()) as {
        dialectReply: string;
        phoneticHint: string;
        mandarinMeaning: string;
        nextHints: string[];
      };
      setChatHistory((prev) => [
        ...prev,
        {
          role: "assistant",
          text: data.dialectReply,
          phonetic: data.phoneticHint,
          mandarin: data.mandarinMeaning,
        },
      ]);
      if (data.nextHints?.length) setQuickHints(data.nextHints);
      speakDialect(data.dialectReply);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "发送失败");
    } finally {
      setIsSending(false);
    }
  };

  const dialectCard = (
    <section
      key="dialect-card"
      aria-label="课间方言小游戏"
      className="bg-surface-lowest rounded-xl border border-outline-variant p-4 shadow-sm space-y-3.5"
    >
      <span className="inline-block px-3 py-1 rounded-full bg-spark-gold-soft text-secondary font-label text-[12px] font-semibold">
        轻松感受家乡文化，不影响外语主线
      </span>
      <h1 className="font-headline text-[20px] font-bold text-on-surface leading-snug">
        课间 2 分钟 · 地方方言小游戏
      </h1>

      {/* 6 Dialect Pills */}
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="选择方言">
        {DIALECT_PROFILES.map((d) => {
          const active = d.id === dialect.id;
          return (
            <button
              key={d.id}
              type="button"
              onClick={() => handleSelectDialect(d.id)}
              className={`min-h-[38px] px-3 py-1 rounded-full font-headline text-[12px] font-bold active:scale-[0.96] stitch-transition cursor-pointer ${
                active
                  ? "bg-primary text-on-primary shadow-xs"
                  : "bg-surface-low border border-outline-variant text-on-surface"
              }`}
            >
              {d.name}
            </button>
          );
        })}
      </div>

      {/* Mode Switch: Quiz vs Live Dialect Theater */}
      <div className="grid grid-cols-2 gap-1.5 p-1 rounded-full bg-surface-low border border-outline-variant">
        <button
          type="button"
          onClick={() => setDialectMode("quiz")}
          className={`inline-flex items-center justify-center gap-1.5 min-h-[38px] rounded-full font-headline text-[12px] font-bold cursor-pointer stitch-transition ${
            dialectMode === "quiz"
              ? "bg-surface-lowest text-primary shadow-xs"
              : "text-on-surface-variant"
          }`}
        >
          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
            hearing
          </span>
          <span>听音猜意</span>
        </button>
        <button
          type="button"
          onClick={() => setDialectMode("chat")}
          className={`inline-flex items-center justify-center gap-1.5 min-h-[38px] rounded-full font-headline text-[12px] font-bold cursor-pointer stitch-transition ${
            dialectMode === "chat"
              ? "bg-surface-lowest text-primary shadow-xs"
              : "text-on-surface-variant"
          }`}
        >
          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
            theater_comedy
          </span>
          <span>家乡话小剧场</span>
        </button>
      </div>

      {dialectMode === "quiz" ? (
        <div className="space-y-3.5">
          {dialect.quizzes.map((q) => {
            const picked = quizSelection[q.id];
            const isSolved = solvedQuizIds.includes(q.id);
            const isPlaying = playingText === q.dialectText;
            return (
              <div key={q.id} className="space-y-2.5">
                <div className="p-3.5 rounded-xl bg-primary-container flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <span className="font-label text-[12px] text-primary font-semibold block">
                      谐音提示：{q.phoneticHint}
                    </span>
                    <p className="font-headline text-[16px] text-on-primary-container font-bold mt-0.5">
                      {q.dialectText}
                    </p>
                  </div>
                  <button
                    type="button"
                    aria-label="播放方言语音"
                    onClick={() => speakDialect(q.dialectText)}
                    className="w-11 h-11 rounded-full bg-primary text-on-primary inline-flex items-center justify-center shrink-0 active:scale-95 stitch-transition cursor-pointer shadow-xs"
                  >
                    <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                      {isPlaying ? "graphic_eq" : "volume_up"}
                    </span>
                  </button>
                </div>

                <div className="space-y-2">
                  {q.options.map((opt, idx) => {
                    const chosen = picked === idx;
                    const right = idx === q.answerIndex;
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          setQuizSelection((prev) => ({ ...prev, [q.id]: idx }));
                          if (right) onSolveQuiz(q.id);
                        }}
                        className={`w-full text-left min-h-[44px] px-3.5 py-2 rounded-lg border font-headline text-[14px] font-semibold active:scale-[0.98] stitch-transition cursor-pointer ${
                          chosen
                            ? right
                              ? "bg-success-soft border-success text-success"
                              : "bg-error-container border-error text-on-error-container"
                            : "bg-surface-low border-outline-variant text-on-surface"
                        }`}
                      >
                        {opt}
                        {chosen && right ? " ✓" : ""}
                      </button>
                    );
                  })}
                </div>

                {(picked !== undefined || isSolved) && (
                  <div className="p-3 rounded-lg bg-success-soft text-on-surface space-y-1 ios-enter">
                    <span className="font-label text-[12px] text-success font-bold block">
                      普通话意思：{q.mandarinMeaning}
                    </span>
                    <p className="text-[12px] leading-relaxed">{q.cultureNote}</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="space-y-3">
          <div className="space-y-2.5 max-h-[240px] overflow-y-auto pr-0.5">
            {activeTurns.map((t, idx) => {
              const isUser = t.role === "user";
              return (
                <div
                  key={idx}
                  className={`flex ${isUser ? "justify-end" : "justify-start"} ios-enter`}
                >
                  <div
                    className={`max-w-[88%] rounded-xl px-3.5 py-2.5 text-[13px] ${
                      isUser
                        ? "bg-primary text-on-primary rounded-tr-sm shadow-xs"
                        : "bg-surface-low border border-outline-variant text-on-surface rounded-tl-sm"
                    }`}
                  >
                    <p className="font-headline font-bold">{t.text}</p>
                    {t.mandarin && (
                      <p className="text-[12px] text-on-surface-variant mt-1">
                        普通话：{t.mandarin}
                      </p>
                    )}
                    {t.phonetic && (
                      <p className="text-[11px] font-mono text-on-surface-variant mt-0.5">
                        读音：{t.phonetic}
                      </p>
                    )}
                    {!isUser && (
                      <button
                        type="button"
                        onClick={() => speakDialect(t.text)}
                        className="mt-2 inline-flex items-center gap-1 min-h-[30px] px-2.5 py-0.5 rounded-full bg-surface-lowest border border-outline-variant text-primary font-headline text-[11px] font-bold cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                          volume_up
                        </span>
                        听一遍
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
            {isSending && (
              <div className="flex items-center gap-1.5 text-[12px] text-on-surface-variant">
                <span
                  className="material-symbols-outlined text-[15px] text-primary animate-spin"
                  aria-hidden="true"
                >
                  progress_activity
                </span>
                家乡小伙伴正在回复...
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-1.5">
            {activeHints.map((hint) => (
              <button
                key={hint}
                type="button"
                disabled={isSending}
                onClick={() => void sendDialectMessage(hint)}
                className="min-h-[36px] px-3 py-1 rounded-full bg-primary-container text-on-primary-container font-headline text-[12px] font-bold active:scale-[0.96] stitch-transition cursor-pointer disabled:opacity-50"
              >
                {hint}
              </button>
            ))}
          </div>

          {errorMsg && (
            <p className="text-[12px] px-3 py-2 rounded-lg bg-error-container text-on-error-container">
              {errorMsg}
            </p>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendDialectMessage(chatDraft);
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={chatDraft}
              onChange={(e) => setChatDraft(e.target.value)}
              placeholder={`用普通话或${dialect.name}回一句...`}
              className="flex-1 min-h-[42px] px-3.5 py-1.5 rounded-full bg-surface-low border border-outline-variant text-on-surface text-[13px] focus:outline-none focus:border-primary"
            />
            <button
              type="submit"
              disabled={isSending || !chatDraft.trim()}
              className="min-h-[42px] px-4 py-1.5 rounded-full bg-primary text-on-primary font-headline text-[13px] font-bold shadow-xs shrink-0 cursor-pointer disabled:opacity-50"
            >
              发送
            </button>
          </form>
        </div>
      )}
    </section>
  );

  const settingsCard = (
    <section
      key="settings-card"
      aria-label="同步学习设置与打卡"
      className="bg-surface-lowest rounded-xl border border-outline-variant p-4 shadow-sm space-y-4"
    >
      <div>
        <h2 className="font-headline text-[18px] font-bold text-on-surface">
          同步学习设置与打卡
        </h2>
        <p className="text-[12px] text-on-surface-variant mt-0.5">
          修改后全站口语、课本与分级阅读实时同步生效
        </p>
      </div>

      {/* Daily Check-in Bar */}
      <div className="p-3.5 rounded-xl bg-primary-container flex items-center justify-between gap-2">
        <div>
          <p className="font-headline text-[15px] font-bold text-on-primary-container">
            连续打卡 {streakDays} 天 · {xp.toLocaleString()} XP
          </p>
          <p className="font-label text-[12px] text-primary font-semibold">
            每日轻松目标：{settings.dailyMinutesGoal} 分钟开口
          </p>
        </div>
        <button
          type="button"
          onClick={onCheckInToday}
          disabled={isCheckedInToday}
          className={`font-mono text-[12px] font-bold px-3.5 py-2 rounded-full tabular-nums shrink-0 cursor-pointer stitch-transition active:scale-95 ${
            isCheckedInToday
              ? "bg-surface-lowest text-success cursor-default"
              : "bg-primary text-on-primary shadow-xs"
          }`}
        >
          {isCheckedInToday ? "已打卡 ✓" : "+25 XP 打卡"}
        </button>
      </div>

      {/* 4 Theme Swatches */}
      <div className="space-y-2">
        <span className="font-label text-[12px] font-semibold text-on-surface-variant block">
          主题换肤色卡（男生两款 · 女生两款）
        </span>
        <div className="grid grid-cols-2 gap-2">
          {THEME_OPTIONS.map((t) => {
            const active = settings.themeId === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => onUpdateSettings({ themeId: t.id })}
                className={`flex items-center gap-2 p-2.5 rounded-lg text-left cursor-pointer stitch-transition active:scale-[0.97] ${
                  active
                    ? "bg-primary-container border-2 border-primary"
                    : "bg-surface-low border border-outline-variant"
                }`}
              >
                <span
                  className="w-4 h-4 rounded-full shrink-0 border border-white/60"
                  style={{ backgroundColor: t.swatches[1] }}
                />
                <div className="min-w-0">
                  <span className="font-headline text-[12px] font-bold text-on-surface block truncate">
                    {t.name}
                  </span>
                  <span className="text-[10px] text-on-surface-variant block">{t.group}</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Target Language */}
      <div className="space-y-2">
        <span className="font-label text-[12px] font-semibold text-on-surface-variant block">
          主修外语（默认英语，保留多语种扩展）
        </span>
        <div className="flex flex-wrap gap-1.5">
          {LANGUAGE_OPTIONS.map((lang) => {
            const active = settings.targetLanguage === lang.id;
            return (
              <button
                key={lang.id}
                type="button"
                onClick={() => onUpdateSettings({ targetLanguage: lang.id })}
                className={`min-h-[38px] px-3.5 py-1 rounded-full font-headline text-[12px] font-bold active:scale-[0.96] stitch-transition cursor-pointer ${
                  active
                    ? "bg-primary text-on-primary shadow-xs"
                    : "bg-surface-low border border-outline-variant text-on-surface"
                }`}
              >
                {lang.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* 4 Goal Tracks */}
      <div className="space-y-2">
        <span className="font-label text-[12px] font-semibold text-on-surface-variant block">
          终极目标路线（可随时切换）
        </span>
        <div className="grid grid-cols-2 gap-2">
          {GOAL_TRACK_OPTIONS.map((goal) => {
            const active = settings.goalTrack === goal.id;
            return (
              <button
                key={goal.id}
                type="button"
                onClick={() => onUpdateSettings({ goalTrack: goal.id })}
                className={`p-2.5 rounded-lg text-left cursor-pointer stitch-transition ${
                  active
                    ? "bg-primary-container border-2 border-primary"
                    : "bg-surface-low border border-outline-variant"
                }`}
              >
                <span className="font-headline text-[12px] font-bold text-on-surface block truncate">
                  {goal.title.replace("计划", "").replace("冲刺", "").replace("突破", "")}
                  {active ? " ✓" : ""}
                </span>
                <span className="text-[11px] text-on-surface-variant block mt-0.5 truncate">
                  {goal.levelTag.split("·")[0].trim()}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 3 Difficulty Levels */}
      <div className="space-y-2">
        <span className="font-label text-[12px] font-semibold text-on-surface-variant block">
          互动难度调节
        </span>
        <div className="grid grid-cols-3 gap-1.5">
          {DIFFICULTY_OPTIONS.map((d) => {
            const active = settings.difficultyLevel === d.id;
            return (
              <button
                key={d.id}
                type="button"
                onClick={() => onUpdateSettings({ difficultyLevel: d.id })}
                className={`min-h-[38px] px-2 py-1.5 rounded-full font-headline text-[12px] font-bold active:scale-[0.96] stitch-transition cursor-pointer ${
                  active
                    ? "bg-primary text-on-primary shadow-xs"
                    : "bg-surface-low border border-outline-variant text-on-surface"
                }`}
              >
                {d.label}
              </button>
            );
          })}
        </div>
        <p className="text-[11px] text-on-surface-variant">
          {DIFFICULTY_OPTIONS.find((d) => d.id === settings.difficultyLevel)?.desc}
        </p>
      </div>

      {/* Dialect Break Switch */}
      <div className="pt-3 border-t border-outline-variant flex items-center justify-between gap-3">
        <div>
          <p className="font-headline text-[13px] font-bold text-on-surface">
            首页显示「课间方言彩蛋」入口
          </p>
          <p className="font-label text-[11px] text-on-surface-variant">
            辅助休息 2 分钟，不影响外语学习主线
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={settings.dialectBreakEnabled}
          onClick={() =>
            onUpdateSettings({ dialectBreakEnabled: !settings.dialectBreakEnabled })
          }
          className={`min-h-[34px] px-3 rounded-full font-headline text-[12px] font-bold cursor-pointer shrink-0 stitch-transition ${
            settings.dialectBreakEnabled
              ? "bg-primary text-on-primary"
              : "bg-surface-low border border-outline-variant text-on-surface-variant"
          }`}
        >
          {settings.dialectBreakEnabled ? "已开启" : "已关闭"}
        </button>
      </div>
    </section>
  );

  return (
    <div className="space-y-4 ios-enter">
      {initialFocus === "dialect" ? (
        <>
          {dialectCard}
          {settingsCard}
        </>
      ) : (
        <>
          {settingsCard}
          {dialectCard}
        </>
      )}
    </div>
  );
}
