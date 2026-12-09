import { useState, type ReactNode } from "react";
import {
  DIFFICULTY_OPTIONS,
  GOAL_TRACK_OPTIONS,
  HERO_ISLAND_IMAGE,
  PERSONALITY_OPTIONS,
} from "../data/presets";
import { playSpeech } from "../lib/audio";
import type {
  AdaptiveStory,
  Companion,
  MasteryWord,
  TextbookPack,
  UnifiedSettings,
  WritingPortfolioItem,
} from "../types/learning";

interface ReadingWorkshopProps {
  settings: UnifiedSettings;
  companion: Companion;
  activeTextbook: TextbookPack;
  masteryWords: MasteryWord[];
  stories: AdaptiveStory[];
  portfolio: WritingPortfolioItem[];
  onSaveStory: (story: AdaptiveStory) => void;
  onSaveWriting: (item: WritingPortfolioItem) => void;
  onOpenDialectBreak: () => void;
}

const STORY_TOPICS = ["周末野餐", "课本新词大冒险", "校园神秘宝藏日", "太空站小宠物"];

function highlightFocusWords(paragraph: string, words: string[]): ReactNode {
  const cleaned = words
    .map((w) => w.trim())
    .filter((w) => w.length >= 2)
    .sort((a, b) => b.length - a.length);
  if (cleaned.length === 0) return paragraph;

  const escaped = cleaned.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const regex = new RegExp(`\\b(${escaped.join("|")})\\b`, "gi");
  const parts = paragraph.split(regex);
  const lowerSet = new Set(cleaned.map((w) => w.toLowerCase()));

  return parts.map((part, i) =>
    lowerSet.has(part.toLowerCase()) ? (
      <span key={i} className="font-headline font-bold text-primary">
        {part}
      </span>
    ) : (
      <span key={i}>{part}</span>
    )
  );
}

export function ReadingWorkshop({
  settings,
  companion,
  activeTextbook,
  masteryWords,
  stories,
  portfolio,
  onSaveStory,
  onSaveWriting,
  onOpenDialectBreak,
}: ReadingWorkshopProps) {
  const [selectedTopic, setSelectedTopic] = useState(STORY_TOPICS[0]);
  const [currentStory, setCurrentStory] = useState<AdaptiveStory | null>(stories[0] ?? null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [showTranslation, setShowTranslation] = useState(false);
  const [selectedGlossaryWord, setSelectedGlossaryWord] = useState<{
    word: string;
    phonetic: string;
    meaningZh: string;
  } | null>(stories[0]?.glossary[0] ?? null);
  const [quizChoice, setQuizChoice] = useState<number | null>(null);
  const [writingDraft, setWritingDraft] = useState("");
  const [isGrading, setIsGrading] = useState(false);
  const [latestFeedback, setLatestFeedback] = useState<WritingPortfolioItem | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [playingText, setPlayingText] = useState<string | null>(null);
  const [coverError, setCoverError] = useState(false);

  const goalMeta =
    GOAL_TRACK_OPTIONS.find((g) => g.id === settings.goalTrack) ?? GOAL_TRACK_OPTIONS[0];
  const diffMeta =
    DIFFICULTY_OPTIONS.find((d) => d.id === settings.difficultyLevel) ?? DIFFICULTY_OPTIONS[1];
  const personalityMeta =
    PERSONALITY_OPTIONS.find((p) => p.id === companion.personality) ?? PERSONALITY_OPTIONS[0];

  const focusWords = Array.from(
    new Set([
      ...activeTextbook.vocabulary.map((v) => v.word),
      ...masteryWords.slice(0, 6).map((w) => w.word),
    ])
  ).slice(0, 8);

  const generateStory = async () => {
    setErrorMsg(null);
    setIsGenerating(true);
    setQuizChoice(null);
    setLatestFeedback(null);
    setShowTranslation(false);

    try {
      const res = await fetch("/api/reading/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetLanguage: settings.targetLanguage,
          goalTrack: settings.goalTrack,
          difficultyLevel: settings.difficultyLevel,
          focusWords,
          topic: `${selectedTopic} (${activeTextbook.unitTitle})`,
          companionName: companion.name,
        }),
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || "生成专属微故事失败，请重试");
      }
      const data = (await res.json()) as Omit<
        AdaptiveStory,
        "id" | "targetLanguage" | "focusWords" | "createdAt"
      >;
      const story: AdaptiveStory = {
        ...data,
        id: `story_${Date.now()}`,
        targetLanguage: settings.targetLanguage,
        focusWords,
        createdAt: new Date().toISOString().slice(0, 10),
      };
      setCurrentStory(story);
      setSelectedGlossaryWord(story.glossary[0] ?? null);
      setWritingDraft("");
      onSaveStory(story);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "故事生成失败");
    } finally {
      setIsGenerating(false);
    }
  };

  const submitWriting = async () => {
    if (!currentStory || !writingDraft.trim()) return;
    setErrorMsg(null);
    setIsGrading(true);
    try {
      const res = await fetch("/api/reading/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          storyTitle: currentStory.title,
          writingPromptZh: currentStory.writingPromptZh,
          childWriting: writingDraft.trim(),
          targetLanguage: settings.targetLanguage,
        }),
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || "批改服务暂时不可用，请重试");
      }
      const data = (await res.json()) as {
        stars: number;
        praiseZh: string;
        polishedText: string;
        tipZh: string;
      };
      const item: WritingPortfolioItem = {
        id: `write_${Date.now()}`,
        storyTitle: currentStory.title,
        childWriting: writingDraft.trim(),
        polishedText: data.polishedText,
        praiseZh: data.praiseZh,
        tipZh: data.tipZh,
        stars: data.stars,
        createdAt: new Date().toISOString().slice(0, 10),
      };
      setLatestFeedback(item);
      onSaveWriting(item);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "批改失败，请重试");
    } finally {
      setIsGrading(false);
    }
  };

  const readAloud = (text: string) => {
    setPlayingText(text);
    void playSpeech({
      text,
      voiceName: companion.voiceName,
      style: personalityMeta.voiceStyle,
      playbackRate: settings.slowSpeech ? 0.84 : 1.0,
      onEnd: () => setPlayingText(null),
    });
  };

  const storyWordCount = currentStory
    ? currentStory.paragraphs.join(" ").split(/\s+/).filter(Boolean).length
    : 0;

  return (
    <div className="space-y-4">
      {/* iOS Top Generator Card */}
      <section className="bg-surface-lowest rounded-xl border border-outline-variant p-4 shadow-sm space-y-3">
        <p className="font-label text-[12px] font-semibold text-tertiary">
          说 → 读 → 写 闭环 · {goalMeta.levelTag.split("·")[0].trim()} / {diffMeta.label}
        </p>
        <h1 className="font-headline text-[20px] font-bold text-on-surface">
          专属 i+1 分级微阅读工坊
        </h1>
        <button
          type="button"
          disabled={isGenerating}
          onClick={() => void generateStory()}
          className="w-full inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-full bg-secondary text-on-secondary font-headline text-[14px] font-bold shadow-sm active:scale-[0.97] stitch-transition cursor-pointer disabled:opacity-55"
        >
          <span
            className={`material-symbols-outlined text-[18px] ${
              isGenerating ? "animate-spin" : ""
            }`}
            aria-hidden="true"
          >
            {isGenerating ? "progress_activity" : "auto_stories"}
          </span>
          <span>{isGenerating ? "正在定制今日故事..." : "用我的词库生成今日故事"}</span>
        </button>

        <div className="flex gap-2 overflow-x-auto pb-1">
          {STORY_TOPICS.map((topic) => {
            const active = selectedTopic === topic;
            return (
              <button
                key={topic}
                type="button"
                onClick={() => setSelectedTopic(topic)}
                className={`min-h-[38px] px-3.5 py-1.5 rounded-full font-headline text-[12px] font-bold shrink-0 active:scale-[0.96] stitch-transition cursor-pointer ${
                  active
                    ? "bg-primary text-on-primary"
                    : "bg-surface-low border border-outline-variant text-on-surface"
                }`}
              >
                {topic}
              </button>
            );
          })}
        </div>

        <p className="font-label text-[12px] text-on-surface-variant">
          将融入目标词：
          <span className="font-headline font-bold text-primary">
            {focusWords.slice(0, 4).join(" · ")}
          </span>
        </p>

        {errorMsg && (
          <div className="text-[12px] px-3 py-2 rounded-lg bg-error-container text-on-error-container">
            {errorMsg}
          </div>
        )}
      </section>

      {/* Story Card */}
      {!currentStory ? (
        <section className="bg-surface-lowest rounded-xl border border-outline-variant p-5 text-center shadow-sm space-y-3">
          {!coverError && (
            <img
              src={HERO_ISLAND_IMAGE}
              alt="星语岛绘本插画"
              referrerPolicy="no-referrer"
              onError={() => setCoverError(true)}
              className="w-full h-40 object-cover rounded-lg border border-outline-variant"
            />
          )}
          <h2 className="font-headline text-[16px] font-bold text-on-surface">
            点上方按钮生成你的专属微故事
          </h2>
          <p className="text-[13px] text-on-surface-variant leading-relaxed">
            把今天课本的 {focusWords.slice(0, 4).join("、")} 编进好玩的故事里，边听边读，读完还能写 1–2 句小续写！
          </p>
        </section>
      ) : (
        <>
          <article className="bg-surface-lowest rounded-xl border border-outline-variant p-4 shadow-sm space-y-4 ios-enter">
            {!coverError && (
              <img
                src={HERO_ISLAND_IMAGE}
                alt="故事绘本插画"
                referrerPolicy="no-referrer"
                onError={() => setCoverError(true)}
                className="w-full h-44 object-cover rounded-lg border border-outline-variant"
              />
            )}

            <div className="space-y-1">
              <h2 className="font-headline text-[18px] font-bold text-on-surface leading-snug">
                {currentStory.title}
              </h2>
              <p className="text-[13px] text-on-surface-variant">
                {currentStory.titleZh} · 约 {storyWordCount} 词
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => readAloud(currentStory.paragraphs.join(" "))}
                className="flex-1 inline-flex items-center justify-center gap-1.5 min-h-[42px] px-3 py-2 rounded-full bg-primary-container text-on-primary-container font-headline text-[12px] font-bold active:scale-[0.96] stitch-transition cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  {playingText === currentStory.paragraphs.join(" ") ? "graphic_eq" : "play_circle"}
                </span>
                <span>全文伴读</span>
              </button>
              <button
                type="button"
                onClick={() => setShowTranslation((v) => !v)}
                className="flex-1 inline-flex items-center justify-center gap-1.5 min-h-[42px] px-3 py-2 rounded-full bg-surface-low border border-outline-variant text-on-surface font-headline text-[12px] font-bold active:scale-[0.96] stitch-transition cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  translate
                </span>
                <span>{showTranslation ? "隐藏大意" : "中文大意"}</span>
              </button>
            </div>

            {showTranslation && (
              <p className="p-3 rounded-lg bg-tertiary-container text-on-tertiary-container text-[13px] leading-relaxed ios-enter">
                {currentStory.translationZh}
              </p>
            )}

            {/* Paragraphs with Circular Speaker */}
            <div className="space-y-3">
              {currentStory.paragraphs.map((para, idx) => {
                const isReadingPara = playingText === para;
                return (
                  <div key={idx} className="flex items-start gap-2.5">
                    <button
                      type="button"
                      aria-label={`朗读第 ${idx + 1} 段`}
                      onClick={() => readAloud(para)}
                      className={`w-9 h-9 rounded-full border inline-flex items-center justify-center shrink-0 mt-0.5 active:scale-95 stitch-transition cursor-pointer ${
                        isReadingPara
                          ? "bg-primary text-on-primary border-primary"
                          : "bg-surface-low border-outline-variant text-primary"
                      }`}
                    >
                      <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                        {isReadingPara ? "graphic_eq" : "volume_up"}
                      </span>
                    </button>
                    <p className="text-[14px] text-on-surface leading-relaxed">
                      {highlightFocusWords(para, [
                        ...currentStory.focusWords,
                        ...currentStory.glossary.map((g) => g.word),
                      ])}
                    </p>
                  </div>
                );
              })}
            </div>

            {/* Glossary Word Pills + Active Word Banner */}
            <div className="space-y-2.5 pt-2 border-t border-outline-variant">
              <div className="flex gap-1.5 overflow-x-auto pb-1">
                {currentStory.glossary.map((g) => {
                  const selected = selectedGlossaryWord?.word === g.word;
                  return (
                    <button
                      key={g.word}
                      type="button"
                      onClick={() => {
                        setSelectedGlossaryWord(g);
                        readAloud(g.word);
                      }}
                      className={`min-h-[36px] px-3 py-1 rounded-full font-headline text-[12px] font-bold shrink-0 cursor-pointer ${
                        selected
                          ? "bg-primary text-on-primary"
                          : "bg-surface-low border border-outline-variant text-on-surface"
                      }`}
                    >
                      {g.word}
                    </button>
                  );
                })}
              </div>

              {selectedGlossaryWord && (
                <button
                  type="button"
                  onClick={() => readAloud(selectedGlossaryWord.word)}
                  className="w-full text-left p-3 rounded-lg bg-primary-container text-on-primary-container flex items-center justify-between gap-2 cursor-pointer"
                >
                  <div>
                    <span className="font-headline text-[15px] font-bold">
                      {selectedGlossaryWord.word}
                    </span>
                    {selectedGlossaryWord.phonetic && (
                      <span className="font-mono text-[13px] ml-2">
                        {selectedGlossaryWord.phonetic}
                      </span>
                    )}
                    <p className="text-[12px] mt-0.5">{selectedGlossaryWord.meaningZh}</p>
                  </div>
                  <span className="material-symbols-outlined text-[20px] shrink-0" aria-hidden="true">
                    volume_up
                  </span>
                </button>
              )}
            </div>
          </article>

          {/* 1. Comprehension Quiz */}
          <article className="bg-surface-lowest rounded-xl border border-outline-variant p-4 shadow-sm space-y-3">
            <h2 className="font-headline text-[16px] font-bold text-on-surface">
              1. 读懂了吗？小测验
            </h2>
            <p className="font-headline text-[14px] font-semibold text-on-surface">
              {currentStory.quizQuestion}
            </p>
            <div className="space-y-2">
              {currentStory.quizOptions.map((opt, idx) => {
                const chosen = quizChoice === idx;
                const isCorrect = idx === currentStory.quizAnswerIndex;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setQuizChoice(idx)}
                    className={`w-full text-left min-h-[44px] px-3.5 py-2 rounded-lg border font-headline text-[14px] font-semibold active:scale-[0.98] stitch-transition cursor-pointer ${
                      chosen
                        ? isCorrect
                          ? "bg-success-soft border-success text-success"
                          : "bg-error-container border-error text-on-error-container"
                        : "bg-surface-low border-outline-variant text-on-surface"
                    }`}
                  >
                    {opt} {chosen && isCorrect ? "✓" : ""}
                  </button>
                );
              })}
            </div>
          </article>

          {/* 2. Micro-Writing */}
          <article className="bg-surface-lowest rounded-xl border border-outline-variant p-4 shadow-sm space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-headline text-[16px] font-bold text-on-surface">
                2. 读后写 1–2 句
              </h2>
              <button
                type="button"
                onClick={() => setWritingDraft(currentStory.writingStarter)}
                className="min-h-[34px] px-3 py-1 rounded-full bg-primary-container text-on-primary-container font-headline text-[12px] font-bold active:scale-[0.96] stitch-transition cursor-pointer"
              >
                用开头帮忙
              </button>
            </div>
            <p className="text-[12px] text-on-surface-variant">{currentStory.writingPromptZh}</p>
            <textarea
              rows={2}
              aria-label="小续写输入框"
              value={writingDraft}
              onChange={(e) => setWritingDraft(e.target.value)}
              placeholder={currentStory.writingStarter}
              className="w-full rounded-lg bg-surface-low border border-outline-variant text-[14px] p-3 text-on-surface focus:outline-none focus:border-primary"
            />
            <button
              type="button"
              disabled={isGrading || !writingDraft.trim()}
              onClick={() => void submitWriting()}
              className="w-full min-h-[44px] px-4 py-2 rounded-full bg-primary text-on-primary font-headline text-[14px] font-bold shadow-sm active:scale-[0.97] stitch-transition cursor-pointer disabled:opacity-45"
            >
              {isGrading ? "AI 温柔批改中..." : "提交我的小续写"}
            </button>

            {latestFeedback && (
              <div className="p-3.5 rounded-lg bg-spark-gold-soft border border-outline-variant space-y-1.5 ios-enter">
                <div className="flex items-center justify-between">
                  <span className="font-headline text-[13px] font-bold text-on-surface">
                    {companion.name} 的温柔评语
                  </span>
                  <span className="font-mono text-[13px] font-bold text-secondary">
                    {latestFeedback.stars}/5 ★
                  </span>
                </div>
                <p className="text-[13px] text-on-surface">{latestFeedback.praiseZh}</p>
                <p className="text-[12px] text-on-surface-variant">
                  润色：{latestFeedback.polishedText}
                </p>
                {settings.dialectBreakEnabled && (
                  <button
                    type="button"
                    onClick={onOpenDialectBreak}
                    className="text-[12px] font-headline font-bold text-secondary hover:underline cursor-pointer pt-1 block"
                  >
                    写完啦！课间玩一局家乡话小游戏放松一下 →
                  </button>
                )}
              </div>
            )}
          </article>

          {/* Reading Portfolio */}
          {portfolio.length > 0 && (
            <article className="bg-surface-lowest rounded-xl border border-outline-variant p-4 shadow-sm space-y-2.5">
              <h2 className="font-headline text-[16px] font-bold text-on-surface">
                我的阅读微作品集
              </h2>
              <ul className="space-y-2">
                {portfolio.slice(0, 3).map((item) => (
                  <li
                    key={item.id}
                    className="p-3 rounded-lg bg-surface-low border border-outline-variant space-y-1"
                  >
                    <div className="flex items-center justify-between text-[12px]">
                      <span className="font-label font-semibold text-primary truncate">
                        {item.storyTitle}
                      </span>
                      <span className="font-mono font-bold text-secondary shrink-0">
                        {item.stars}/5 ★
                      </span>
                    </div>
                    <p className="font-headline text-[13px] text-on-surface">“{item.childWriting}”</p>
                  </li>
                ))}
              </ul>
            </article>
          )}
        </>
      )}
    </div>
  );
}
