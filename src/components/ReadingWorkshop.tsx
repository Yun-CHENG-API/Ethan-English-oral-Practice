import { useRef, useState, type ReactNode } from "react";
import {
  PERSONALITY_OPTIONS,
  STORYBOOK_GALLERY_PRESETS,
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

function highlightFocusWords(
  paragraph: string,
  words: string[],
  onTapWord: (word: string) => void
): ReactNode {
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
      <button
        key={i}
        type="button"
        onClick={() => onTapWord(part)}
        className="px-1.5 py-0.5 mx-0.5 rounded bg-primary-container text-on-primary-container font-semibold cursor-pointer active:scale-95 stitch-transition inline"
      >
        {part}
      </button>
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
  const [selectedPresetId, setSelectedPresetId] = useState<string>(
    STORYBOOK_GALLERY_PRESETS[0].id
  );
  const [customStory, setCustomStory] = useState<AdaptiveStory | null>(stories[0] ?? null);
  const [usingCustomStory, setUsingCustomStory] = useState<boolean>(false);
  const [litWords, setLitWords] = useState<string[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [showTranslation, setShowTranslation] = useState(false);
  const [selectedGlossaryWord, setSelectedGlossaryWord] = useState<{
    word: string;
    phonetic: string;
    meaningZh: string;
  } | null>(STORYBOOK_GALLERY_PRESETS[0].story.glossary[0] ?? null);
  const [quizChoice, setQuizChoice] = useState<number | null>(null);
  const [writingDraft, setWritingDraft] = useState("");
  const [isGrading, setIsGrading] = useState(false);
  const [latestFeedback, setLatestFeedback] = useState<WritingPortfolioItem | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [playingText, setPlayingText] = useState<string | null>(null);
  const readerCardRef = useRef<HTMLElement | null>(null);

  const personalityMeta =
    PERSONALITY_OPTIONS.find((p) => p.id === companion.personality) ?? PERSONALITY_OPTIONS[0];

  const activePreset =
    STORYBOOK_GALLERY_PRESETS.find((p) => p.id === selectedPresetId) ??
    STORYBOOK_GALLERY_PRESETS[0];

  const currentStory: AdaptiveStory =
    usingCustomStory && customStory ? customStory : activePreset.story;

  const focusWords = Array.from(
    new Set([
      ...activeTextbook.vocabulary.map((v) => v.word),
      ...masteryWords.slice(0, 6).map((w) => w.word),
    ])
  ).slice(0, 8);

  const handleSelectGalleryPreset = (presetId: string) => {
    const preset =
      STORYBOOK_GALLERY_PRESETS.find((p) => p.id === presetId) ?? STORYBOOK_GALLERY_PRESETS[0];
    setSelectedPresetId(preset.id);
    setUsingCustomStory(false);
    setQuizChoice(null);
    setLatestFeedback(null);
    setShowTranslation(false);
    setSelectedGlossaryWord(preset.story.glossary[0] ?? null);
    setLitWords([]);
    window.setTimeout(() => {
      readerCardRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 60);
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

  const handleTapHighlightedWord = (wordRaw: string) => {
    const lower = wordRaw.toLowerCase();
    setLitWords((prev) => (prev.includes(lower) ? prev : [...prev, lower]));
    const found = currentStory.glossary.find((g) => g.word.toLowerCase() === lower);
    if (found) {
      setSelectedGlossaryWord(found);
    } else {
      setSelectedGlossaryWord({
        word: wordRaw,
        phonetic: "",
        meaningZh: "故事核心词（点右侧喇叭听读音）",
      });
    }
    readAloud(wordRaw);
  };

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
          topic: `${activePreset.shortTitle} (${activeTextbook.unitTitle})`,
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
      setCustomStory(story);
      setUsingCustomStory(true);
      setSelectedGlossaryWord(story.glossary[0] ?? null);
      setLitWords([]);
      setWritingDraft("");
      onSaveStory(story);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "故事生成失败");
    } finally {
      setIsGenerating(false);
    }
  };

  const submitWriting = async () => {
    if (!writingDraft.trim()) return;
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

  const targetVocabList = Array.from(
    new Set([
      ...currentStory.focusWords.map((w) => w.toLowerCase()),
      ...currentStory.glossary.map((g) => g.word.toLowerCase()),
    ])
  );
  const totalVocabCount = Math.max(1, currentStory.glossary.length || targetVocabList.length);
  const litCount = Math.min(totalVocabCount, Math.max(litWords.length, 0));

  return (
    <div className="space-y-4">
      {/* 2. MULTI-IMAGE STORYBOOK GALLERY (Flagship 2x2 Photo-Card Scrim Style) */}
      <section aria-label="多图绘本展示墙" className="flex flex-col gap-2.5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-headline text-[18px] font-bold text-on-surface">
              今日定制绘本画廊
            </h2>
            <p className="text-[11px] text-on-surface-variant">
              点击任一封面立即在下方展开伴读故事、测验与续写
            </p>
          </div>
          <span className="font-mono text-[12px] font-bold tabular-nums px-2.5 py-0.5 rounded-full bg-primary-container text-on-primary-container shrink-0">
            4 本绘本
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3">
          {STORYBOOK_GALLERY_PRESETS.map((card) => {
            const active = !usingCustomStory && selectedPresetId === card.id;
            return (
              <button
                key={card.id}
                type="button"
                onClick={() => handleSelectGalleryPreset(card.id)}
                className={`group relative rounded-xl overflow-hidden shadow-sm text-left active:scale-[0.98] stitch-transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                  active ? "border-2 border-primary" : "border border-outline-variant"
                }`}
              >
                <img
                  src={card.imageUrl}
                  alt={card.imageAlt}
                  className="w-full h-36 object-cover"
                />
                <div
                  className="absolute inset-0 bg-gradient-to-t from-on-surface/90 via-on-surface/35 to-transparent"
                  aria-hidden="true"
                />
                <span
                  className={`absolute top-2 left-2 px-2 py-0.5 rounded-full text-[11px] font-bold ${
                    active
                      ? "bg-primary text-on-primary font-label"
                      : "bg-surface-lowest/95 text-on-surface font-mono tabular-nums"
                  }`}
                >
                  {active ? "正在读" : card.lexile}
                </span>
                <div className="absolute bottom-2.5 left-2.5 right-2.5">
                  <p className="font-headline text-[14px] font-bold text-on-primary leading-tight">
                    {card.shortTitle}
                  </p>
                  <p className="font-label text-[11px] text-on-primary/90 truncate mt-0.5">
                    {card.wordsCaption}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {errorMsg && (
        <div className="text-[12px] px-3 py-2 rounded-lg bg-error-container text-on-error-container">
          {errorMsg}
        </div>
      )}

      {/* 3. INTERACTIVE MICRO-STORY READER CARD (With 3-Color Flagship Top Accent Bar) */}
      <article
        ref={readerCardRef}
        className="bg-surface-lowest rounded-xl border border-outline-variant overflow-hidden shadow-sm ios-enter scroll-mt-4"
      >
        <div
          className="h-1.5 w-full bg-gradient-to-r from-tertiary via-primary to-secondary"
          aria-hidden="true"
        />

        <div className="p-4 flex flex-col gap-3.5">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <span className="font-label text-[12px] font-semibold text-tertiary block">
                {usingCustomStory ? "AI 词库专属生成 · 伴读模式" : `第 1 页 · ${activePreset.lexile} 伴读模式`}
              </span>
              <h3 className="font-headline text-[18px] font-bold text-on-surface leading-snug">
                {currentStory.title}
              </h3>
            </div>
            <button
              type="button"
              aria-label="朗读本页故事"
              onClick={() => readAloud(currentStory.paragraphs.join(" "))}
              className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-primary-container text-on-primary-container hover:bg-surface-variant active:scale-95 stitch-transition shrink-0 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                {playingText === currentStory.paragraphs.join(" ") ? "graphic_eq" : "volume_up"}
              </span>
            </button>
          </div>

          {/* Story Paragraphs with Tappable Highlighted Vocab */}
          <div className="space-y-3">
            {currentStory.paragraphs.map((para, idx) => (
              <p
                key={idx}
                className="font-body text-[15px] leading-[1.7] text-on-surface text-pretty"
              >
                {highlightFocusWords(
                  para,
                  [...currentStory.focusWords, ...currentStory.glossary.map((g) => g.word)],
                  handleTapHighlightedWord
                )}
              </p>
            ))}
          </div>

          {/* Quick Translation Toggle & Active Word Phonetic Card */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowTranslation((v) => !v)}
              className="inline-flex items-center gap-1 min-h-[34px] px-3 py-1 rounded-full bg-surface-low border border-outline-variant text-on-surface font-headline text-[12px] font-bold cursor-pointer active:scale-95 stitch-transition"
            >
              <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                translate
              </span>
              <span>{showTranslation ? "隐藏中文大意" : "查看中文大意"}</span>
            </button>
            <span className="text-[11px] text-on-surface-variant">点蓝色生词可听发音</span>
          </div>

          {showTranslation && (
            <p className="p-3 rounded-lg bg-tertiary-container text-on-tertiary-container text-[13px] leading-relaxed ios-enter">
              {currentStory.translationZh}
            </p>
          )}

          {selectedGlossaryWord && (
            <button
              type="button"
              onClick={() => readAloud(selectedGlossaryWord.word)}
              className="w-full text-left p-3 rounded-lg bg-surface-low border border-outline-variant flex items-center justify-between gap-2 cursor-pointer active:scale-[0.99] stitch-transition"
            >
              <div>
                <span className="font-headline text-[15px] font-bold text-primary">
                  {selectedGlossaryWord.word}
                </span>
                {selectedGlossaryWord.phonetic && (
                  <span className="font-mono text-[12px] text-on-surface-variant ml-2">
                    {selectedGlossaryWord.phonetic}
                  </span>
                )}
                <p className="text-[12px] text-on-surface-variant mt-0.5">
                  {selectedGlossaryWord.meaningZh}
                </p>
              </div>
              <span className="material-symbols-outlined text-[20px] text-primary shrink-0" aria-hidden="true">
                volume_up
              </span>
            </button>
          )}

          {/* Bottom Bar: Lit Words Counter + Flagship Gradient AI Story CTA */}
          <div className="flex items-center justify-between pt-2.5 border-t border-outline-variant gap-2">
            <span className="font-label text-[12px] font-semibold text-on-surface-variant shrink-0">
              点亮生词 {litCount} / {totalVocabCount}
            </span>
            <button
              type="button"
              disabled={isGenerating}
              onClick={() => void generateStory()}
              className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded-full bg-gradient-to-r from-primary to-tertiary text-on-primary font-headline text-[13px] font-bold shadow-sm active:scale-[0.97] stitch-transition cursor-pointer disabled:opacity-55"
            >
              <span
                className={`material-symbols-outlined ms-filled text-[18px] ${
                  isGenerating ? "animate-spin" : ""
                }`}
                aria-hidden="true"
              >
                {isGenerating ? "progress_activity" : "auto_awesome"}
              </span>
              <span>{isGenerating ? "定制新故事中..." : "用我的词库生成新故事"}</span>
            </button>
          </div>
        </div>
      </article>

      {/* 1. Comprehension Quiz */}
      <article className="bg-surface-lowest rounded-xl border border-outline-variant p-4 shadow-sm space-y-3">
        <h3 className="font-headline text-[16px] font-bold text-on-surface">
          1. 读懂了吗？小测验
        </h3>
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
          <h3 className="font-headline text-[16px] font-bold text-on-surface">
            2. 读后写 1–2 句
          </h3>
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
          <h3 className="font-headline text-[16px] font-bold text-on-surface">
            我的阅读微作品集
          </h3>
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
    </div>
  );
}
