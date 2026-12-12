import { useRef, useState, type ReactNode } from "react";
import {
  HERO_ISLAND_IMAGE,
  PERSONALITY_OPTIONS,
  STORYBOOK_GALLERY_PRESETS,
} from "../data/presets";
import { playSpeech, stopActiveAudio } from "../lib/audio";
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
  onClaimStoryReward: (xpReward?: number) => void;
  onOpenDialectBreak: () => void;
}

const FRESH_STORY_TOPICS = [
  "A talking cloud visits the playground",
  "The secret garden behind the school library",
  "A friendly baby panda borrows a skateboard",
  "Building a treehouse radio station",
  "A rainy-day pancake race in the kitchen",
  "Finding a glowing seashell on the beach",
  "A funny robot helps pack a school backpack",
  "Spotting shooting stars from the balcony",
];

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
  onSaveStory,
  onSaveWriting,
  onClaimStoryReward,
}: ReadingWorkshopProps) {
  const [galleryPage, setGalleryPage] = useState(0);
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

  // Single unified reward state (either oral retell OR 1-tap story question unlocks +35 XP & next book)
  const [quizChoice, setQuizChoice] = useState<number | null>(null);
  const [rewardedStoryIds, setRewardedStoryIds] = useState<string[]>([]);
  const [isRecordingRetell, setIsRecordingRetell] = useState(false);
  const [isEvaluatingRetell, setIsEvaluatingRetell] = useState(false);
  const [retellTranscript, setRetellTranscript] = useState("");
  const [latestFeedback, setLatestFeedback] = useState<WritingPortfolioItem | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [playingText, setPlayingText] = useState<string | null>(null);
  const [topicCursor, setTopicCursor] = useState(0);

  const readerCardRef = useRef<HTMLElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const personalityMeta =
    PERSONALITY_OPTIONS.find((p) => p.id === companion.personality) ?? PERSONALITY_OPTIONS[0];

  const totalPages = Math.max(1, Math.ceil(STORYBOOK_GALLERY_PRESETS.length / 4));
  const visiblePresets = STORYBOOK_GALLERY_PRESETS.slice(
    (galleryPage % totalPages) * 4,
    (galleryPage % totalPages) * 4 + 4
  );

  const activePreset =
    STORYBOOK_GALLERY_PRESETS.find((p) => p.id === selectedPresetId) ??
    STORYBOOK_GALLERY_PRESETS[0];

  const rawStory: AdaptiveStory =
    usingCustomStory && customStory ? customStory : activePreset.story;

  // Defensive normalization so no generated or cached story can ever crash the UI
  const currentStory: AdaptiveStory = {
    ...rawStory,
    paragraphs:
      Array.isArray(rawStory.paragraphs) && rawStory.paragraphs.length > 0
        ? rawStory.paragraphs
        : ["Let's enjoy a bright new story together with your favorite words!"],
    glossary: Array.isArray(rawStory.glossary) ? rawStory.glossary : [],
    focusWords: Array.isArray(rawStory.focusWords) ? rawStory.focusWords : [],
    quizOptions:
      Array.isArray(rawStory.quizOptions) && rawStory.quizOptions.length > 0
        ? rawStory.quizOptions
        : ["A fun adventure", "A rainy nap", "A quiet bus ride"],
  };

  const isRewardClaimed = rewardedStoryIds.includes(currentStory.id);

  const focusWords = Array.from(
    new Set([
      ...activeTextbook.vocabulary.map((v) => v.word),
      ...masteryWords.slice(0, 6).map((w) => w.word),
    ])
  )
    .filter(Boolean)
    .slice(0, 8);

  const resetChallengeState = () => {
    setQuizChoice(null);
    setLatestFeedback(null);
    setRetellTranscript("");
    setShowTranslation(false);
    setLitWords([]);
    setErrorMsg(null);
  };

  const handleSelectGalleryPreset = (presetId: string) => {
    const preset =
      STORYBOOK_GALLERY_PRESETS.find((p) => p.id === presetId) ?? STORYBOOK_GALLERY_PRESETS[0];
    setSelectedPresetId(preset.id);
    setUsingCustomStory(false);
    resetChallengeState();
    setSelectedGlossaryWord(preset.story.glossary[0] ?? null);
    window.setTimeout(() => {
      readerCardRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 60);
  };

  const handleRefreshGalleryBatch = () => {
    const nextPage = (galleryPage + 1) % totalPages;
    setGalleryPage(nextPage);
    const firstInBatch = STORYBOOK_GALLERY_PRESETS[nextPage * 4];
    if (firstInBatch) {
      setSelectedPresetId(firstInBatch.id);
      setUsingCustomStory(false);
      resetChallengeState();
      setSelectedGlossaryWord(firstInBatch.story.glossary[0] ?? null);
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
    resetChallengeState();

    const nextTopic = FRESH_STORY_TOPICS[topicCursor % FRESH_STORY_TOPICS.length];
    setTopicCursor((c) => c + 1);

    try {
      const avoidTitles = [
        ...STORYBOOK_GALLERY_PRESETS.map((p) => p.story.title),
        ...stories.slice(0, 5).map((s) => s.title),
      ];

      const res = await fetch("/api/reading/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetLanguage: settings.targetLanguage,
          goalTrack: settings.goalTrack,
          difficultyLevel: settings.difficultyLevel,
          focusWords,
          topic: `${nextTopic} (${activeTextbook.unitTitle})`,
          companionName: companion.name,
          avoidTitles,
        }),
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || "生成专属新绘本失败，请稍后重试");
      }
      const data = (await res.json()) as Partial<AdaptiveStory>;
      const safeParagraphs =
        Array.isArray(data.paragraphs) && data.paragraphs.length > 0
          ? data.paragraphs
          : [
              `${companion.name} smiles and opens a brand-new storybook with you today!`,
              `Together, you use "${focusWords.slice(0, 2).join('" and "') || "adventure"}" to create a joyful surprise.`,
            ];
      const safeGlossary =
        Array.isArray(data.glossary) && data.glossary.length > 0
          ? data.glossary
          : focusWords.slice(0, 4).map((w) => ({ word: w, phonetic: "", meaningZh: "本篇核心词" }));
      const safeQuizOptions =
        Array.isArray(data.quizOptions) && data.quizOptions.length >= 2
          ? data.quizOptions
          : [`${companion.name} starts a fun new adventure`, "Everyone stays asleep all day", "It rains candy inside"];

      const story: AdaptiveStory = {
        id: `story_${Date.now()}`,
        title: data.title || `${companion.name}'s Fresh Story`,
        titleZh: data.titleZh || `${companion.name} 的全新绘本`,
        levelLabel: data.levelLabel || "蓝思 320L · 专属定制",
        targetLanguage: settings.targetLanguage,
        focusWords,
        paragraphs: safeParagraphs,
        translationZh: data.translationZh || "点击上方蓝色生词可随时听发音跟读！",
        glossary: safeGlossary,
        quizQuestion: data.quizQuestion || `What happens in ${companion.name}'s story?`,
        quizOptions: safeQuizOptions,
        quizAnswerIndex:
          typeof data.quizAnswerIndex === "number" &&
          data.quizAnswerIndex >= 0 &&
          data.quizAnswerIndex < safeQuizOptions.length
            ? data.quizAnswerIndex
            : 0,
        writingPromptZh: data.writingPromptZh || "开口用 1 句话复述这个故事，领走 +35 XP 奖励！",
        writingStarter: data.writingStarter || `In this story, ${companion.name}...`,
        createdAt: new Date().toISOString().slice(0, 10),
      };

      setCustomStory(story);
      setUsingCustomStory(true);
      setSelectedGlossaryWord(story.glossary[0] ?? null);
      onSaveStory(story);
      window.setTimeout(() => {
        readerCardRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 80);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "新绘本生成暂时遇到波动，请再点一次重试");
    } finally {
      setIsGenerating(false);
    }
  };

  const grantRewardForCurrentStory = () => {
    if (rewardedStoryIds.includes(currentStory.id)) return;
    setRewardedStoryIds((prev) => [...prev, currentStory.id]);
    onClaimStoryReward(35);
  };

  const handleQuizPick = (idx: number) => {
    setQuizChoice(idx);
    if (idx === currentStory.quizAnswerIndex) {
      grantRewardForCurrentStory();
    }
  };

  const evaluateSpokenRetell = async (spokenText: string) => {
    const cleaned = spokenText.trim();
    if (!cleaned) return;
    setIsEvaluatingRetell(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/reading/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          storyTitle: currentStory.title,
          writingPromptZh: currentStory.writingPromptZh,
          childWriting: cleaned,
          targetLanguage: settings.targetLanguage,
        }),
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || "口语复述点评暂时不可用，请重试");
      }
      const data = (await res.json()) as {
        stars: number;
        praiseZh: string;
        polishedText: string;
        tipZh: string;
      };
      const item: WritingPortfolioItem = {
        id: `retell_${Date.now()}`,
        storyTitle: currentStory.title,
        childWriting: cleaned,
        polishedText: data.polishedText,
        praiseZh: data.praiseZh,
        tipZh: data.tipZh,
        stars: data.stars,
        createdAt: new Date().toISOString().slice(0, 10),
      };
      setLatestFeedback(item);
      if (!rewardedStoryIds.includes(currentStory.id)) {
        setRewardedStoryIds((prev) => [...prev, currentStory.id]);
      }
      onSaveWriting(item);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "复述评价失败，请重试");
    } finally {
      setIsEvaluatingRetell(false);
    }
  };

  const toggleRetellRecording = async () => {
    setErrorMsg(null);
    if (isRecordingRetell) {
      mediaRecorderRef.current?.stop();
      setIsRecordingRetell(false);
      return;
    }

    stopActiveAudio();
    if (!navigator.mediaDevices?.getUserMedia) {
      setErrorMsg("当前浏览器不支持麦克风，可以直接点下方 1 题快选领奖！");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported("audio/webm") ? "audio/webm" : "audio/mp4";
      const recorder = new MediaRecorder(stream, { mimeType });
      chunksRef.current = [];

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((track) => track.stop());
        const blob = new Blob(chunksRef.current, { type: mimeType });
        if (blob.size < 400) return;

        setIsEvaluatingRetell(true);
        try {
          const base64 = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => {
              const str = String(reader.result || "");
              resolve(str.split(",")[1] || "");
            };
            reader.onerror = () => reject(new Error("读取录音失败"));
            reader.readAsDataURL(blob);
          });

          const res = await fetch("/api/transcribe", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              audioBase64: base64,
              mimeType,
              targetLanguage: settings.targetLanguage,
            }),
          });
          if (!res.ok) {
            throw new Error("语音识别失败，请再试一次");
          }
          const data = (await res.json()) as { transcript: string };
          if (data.transcript) {
            setRetellTranscript(data.transcript);
            await evaluateSpokenRetell(data.transcript);
          } else {
            setErrorMsg("没听清刚才那句话，请靠近麦克风再试一次。");
            setIsEvaluatingRetell(false);
          }
        } catch (err) {
          setErrorMsg(err instanceof Error ? err.message : "语音识别失败");
          setIsEvaluatingRetell(false);
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecordingRetell(true);
    } catch {
      setErrorMsg("无法访问麦克风，请允许麦克风权限或直接点下方 1 题快选领奖。");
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
      {/* 1. REFRESHABLE PICTURE BOOK SHELF */}
      <section aria-label="多图绘本展示墙" className="flex flex-col gap-2.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="font-headline text-[17px] font-bold text-on-surface">
              今日绘本画廊
            </h2>
            <p className="text-[11px] text-on-surface-variant">
              点封面伴读 · 可随时换一批或用词库生成新绘本
            </p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleRefreshGalleryBatch}
              className="liquid-glass-pill inline-flex items-center gap-1 min-h-[34px] px-2.5 rounded-full text-on-surface font-headline text-[11.5px] font-bold active:scale-95 stitch-transition cursor-pointer"
            >
              <span className="material-symbols-outlined text-[15px] text-primary" aria-hidden="true">
                refresh
              </span>
              <span>换一批</span>
            </button>
            <button
              type="button"
              disabled={isGenerating}
              onClick={() => void generateStory()}
              className="inline-flex items-center gap-1 min-h-[34px] px-2.5 rounded-full bg-primary text-on-primary font-headline text-[11.5px] font-bold shadow-xs active:scale-95 stitch-transition cursor-pointer disabled:opacity-55"
            >
              <span
                className={`material-symbols-outlined text-[15px] ${isGenerating ? "animate-spin" : ""}`}
                aria-hidden="true"
              >
                {isGenerating ? "progress_activity" : "auto_awesome"}
              </span>
              <span>{isGenerating ? "生成中" : "AI 新绘本"}</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          {visiblePresets.map((card) => {
            const active = !usingCustomStory && selectedPresetId === card.id;
            const claimed = rewardedStoryIds.includes(card.story.id);
            return (
              <button
                key={card.id}
                type="button"
                onClick={() => handleSelectGalleryPreset(card.id)}
                className={`group relative rounded-2xl overflow-hidden shadow-sm text-left active:scale-[0.98] stitch-transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                  active ? "border-2 border-primary" : "border border-outline-variant"
                }`}
              >
                <img
                  src={card.imageUrl}
                  alt={card.imageAlt}
                  className="w-full h-32 object-cover"
                />
                <div
                  className="absolute inset-0 bg-gradient-to-t from-on-surface/90 via-on-surface/35 to-transparent"
                  aria-hidden="true"
                />
                <span
                  className={`absolute top-2 left-2 px-2 py-0.5 rounded-full text-[10.5px] font-bold ${
                    claimed
                      ? "bg-success text-white font-label"
                      : active
                      ? "bg-primary text-on-primary font-label"
                      : "bg-surface-lowest/95 text-on-surface font-mono tabular-nums"
                  }`}
                >
                  {claimed ? "已领奖 ★" : active ? "正在读" : card.lexile}
                </span>
                <div className="absolute bottom-2 left-2.5 right-2.5">
                  <p className="font-headline text-[13.5px] font-bold text-on-primary leading-tight truncate">
                    {card.shortTitle}
                  </p>
                  <p className="font-label text-[10.5px] text-on-primary/90 truncate mt-0.5">
                    {card.wordsCaption}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Newly AI-generated stories pill strip so kids can revisit generated books */}
        {stories.length > 0 && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            <span className="text-[11px] font-semibold text-on-surface-variant shrink-0">
              AI 定制：
            </span>
            {stories.slice(0, 4).map((st) => {
              const active = usingCustomStory && customStory?.id === st.id;
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => {
                    setCustomStory(st);
                    setUsingCustomStory(true);
                    resetChallengeState();
                    setSelectedGlossaryWord(st.glossary?.[0] ?? null);
                  }}
                  className={`inline-flex items-center gap-1 min-h-[30px] px-2.5 rounded-full text-[11.5px] font-headline font-semibold shrink-0 cursor-pointer active:scale-95 stitch-transition ${
                    active
                      ? "bg-primary text-on-primary"
                      : "liquid-glass-pill text-on-surface"
                  }`}
                >
                  <span className="material-symbols-outlined text-[13px]" aria-hidden="true">
                    auto_awesome
                  </span>
                  <span className="max-w-[130px] truncate">{st.title}</span>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {errorMsg && (
        <div className="text-[12px] px-3.5 py-2.5 rounded-xl bg-error-container text-on-error-container font-medium">
          {errorMsg}
        </div>
      )}

      {/* 2. INTERACTIVE PICTURE BOOK READER CARD */}
      <article
        ref={readerCardRef}
        className="liquid-glass-card rounded-[24px] overflow-hidden ios-enter scroll-mt-4"
      >
        <div
          className="h-1.5 w-full bg-gradient-to-r from-tertiary via-primary to-secondary"
          aria-hidden="true"
        />

        <div className="p-4 flex flex-col gap-3.5">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <span className="font-label text-[11.5px] font-semibold text-tertiary block">
                {usingCustomStory
                  ? `AI 用你的词库定制 · ${currentStory.levelLabel}`
                  : `${activePreset.lexile} 分级伴读`}
              </span>
              <h3 className="font-headline text-[18px] font-bold text-on-surface leading-snug">
                {currentStory.title}
              </h3>
            </div>
            <button
              type="button"
              aria-label="朗读整篇绘本"
              onClick={() => readAloud(currentStory.paragraphs.join(" "))}
              className="inline-flex items-center justify-center w-11 h-11 rounded-full liquid-orb-cta text-on-primary active:scale-95 stitch-transition shrink-0 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                {playingText === currentStory.paragraphs.join(" ") ? "graphic_eq" : "volume_up"}
              </span>
            </button>
          </div>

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

          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setShowTranslation((v) => !v)}
              className="inline-flex items-center gap-1 min-h-[34px] px-3 rounded-full bg-white/80 border border-outline-variant text-on-surface font-headline text-[12px] font-bold cursor-pointer active:scale-95 stitch-transition"
            >
              <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                translate
              </span>
              <span>{showTranslation ? "隐藏中文" : "看中文大意"}</span>
            </button>
            <span className="text-[11px] text-on-surface-variant">
              点蓝色生词跟读（{litCount}/{totalVocabCount}）
            </span>
          </div>

          {showTranslation && (
            <p className="p-3 rounded-xl bg-tertiary-container text-on-tertiary-container text-[13px] leading-relaxed ios-enter">
              {currentStory.translationZh}
            </p>
          )}

          {selectedGlossaryWord && (
            <button
              type="button"
              onClick={() => readAloud(selectedGlossaryWord.word)}
              className="w-full text-left p-3 rounded-xl bg-white/80 border border-outline-variant flex items-center justify-between gap-2 cursor-pointer active:scale-[0.99] stitch-transition"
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
        </div>
      </article>

      {/* 3. ONE SINGLE CLEAR REWARD CHALLENGE (Speak 1 Sentence OR Tap 1 Answer -> Win +35 XP & Auto Check-in!) */}
      <article className="liquid-glass-card rounded-[24px] p-4 space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="font-headline text-[16px] font-bold text-on-surface">
              读完通关领奖励
            </h3>
            <p className="text-[11.5px] text-on-surface-variant mt-0.5">
              开口复述 1 句（或答对下方 1 题）即可领奖并自动打卡
            </p>
          </div>
          <span
            className={`px-2.5 py-1 rounded-full font-mono text-[12px] font-bold shrink-0 ${
              isRewardClaimed
                ? "bg-success-soft text-success"
                : "bg-spark-gold-soft text-secondary"
            }`}
          >
            {isRewardClaimed ? "已领 +35 XP ★" : "+35 XP ★"}
          </span>
        </div>

        {/* Primary Voice Retell Reward Button */}
        <div className="p-3 rounded-2xl bg-white/80 border border-outline-variant/80 space-y-2.5">
          <p className="text-[12.5px] text-on-surface font-medium leading-snug">
            🎤 {currentStory.writingPromptZh}
          </p>
          <p className="text-[11.5px] text-primary font-headline font-semibold">
            参考开头：{currentStory.writingStarter}
          </p>
          <button
            type="button"
            disabled={isEvaluatingRetell}
            onClick={() => void toggleRetellRecording()}
            className={`w-full min-h-[46px] px-4 rounded-full font-headline text-[13.5px] font-bold inline-flex items-center justify-center gap-2 shadow-sm active:scale-[0.97] stitch-transition cursor-pointer disabled:opacity-55 ${
              isRecordingRetell
                ? "bg-error text-on-primary animate-pulse"
                : "liquid-orb-cta text-on-primary"
            }`}
          >
            <span className="material-symbols-outlined ms-filled text-[20px]" aria-hidden="true">
              {isRecordingRetell ? "stop_circle" : "mic"}
            </span>
            <span>
              {isRecordingRetell
                ? "正在听你复述… 点一下结束领奖"
                : isEvaluatingRetell
                ? "AI 正在评星发奖励..."
                : "开口说 1 句复述 · 领 +35 XP"}
            </span>
          </button>

          {retellTranscript && (
            <p className="text-[12px] text-on-surface-variant">
              你刚刚说了：“{retellTranscript}”
            </p>
          )}
        </div>

        {/* Optional 1-Tap Quick Answer Alternative for Younger Kids */}
        <div className="space-y-2 pt-1">
          <p className="font-headline text-[13px] font-bold text-on-surface">
            或 1 秒快选答对领奖：{currentStory.quizQuestion}
          </p>
          <div className="space-y-1.5">
            {currentStory.quizOptions.map((opt, idx) => {
              const chosen = quizChoice === idx;
              const isCorrect = idx === currentStory.quizAnswerIndex;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleQuizPick(idx)}
                  className={`w-full text-left min-h-[40px] px-3.5 py-2 rounded-xl border font-headline text-[13px] font-semibold active:scale-[0.98] stitch-transition cursor-pointer ${
                    chosen
                      ? isCorrect
                        ? "bg-success-soft border-success text-success"
                        : "bg-error-container border-error text-on-error-container"
                      : "bg-white/75 border-outline-variant text-on-surface"
                  }`}
                >
                  {opt} {chosen && isCorrect ? "✓ 答对啦！" : ""}
                </button>
              );
            })}
          </div>
        </div>

        {/* Celebratory Reward Unlocked Banner + One-Tap Auto-Refresh Next Story */}
        {(isRewardClaimed || latestFeedback) && (
          <div className="p-3.5 rounded-2xl bg-spark-gold-soft border border-secondary/20 space-y-2.5 ios-enter">
            <div className="flex items-center justify-between gap-2">
              <span className="font-headline text-[13.5px] font-bold text-on-surface">
                🎉 通关领奖成功 · +35 XP · 今日已自动打卡！
              </span>
              {latestFeedback && (
                <span className="font-mono text-[12.5px] font-bold text-secondary shrink-0">
                  {latestFeedback.stars}/5 ★
                </span>
              )}
            </div>
            {latestFeedback && (
              <div className="text-[12.5px] space-y-1">
                <p className="text-on-surface">{latestFeedback.praiseZh}</p>
                <p className="text-on-surface-variant">更地道：{latestFeedback.polishedText}</p>
              </div>
            )}
            <button
              type="button"
              disabled={isGenerating}
              onClick={() => void generateStory()}
              className="w-full min-h-[42px] px-4 rounded-full bg-primary text-on-primary font-headline text-[13px] font-bold inline-flex items-center justify-center gap-1.5 shadow-xs active:scale-[0.97] stitch-transition cursor-pointer disabled:opacity-55"
            >
              <span
                className={`material-symbols-outlined text-[17px] ${isGenerating ? "animate-spin" : ""}`}
                aria-hidden="true"
              >
                {isGenerating ? "progress_activity" : "auto_awesome"}
              </span>
              <span>{isGenerating ? "正在为你生成下一本新绘本..." : "生成下一本全新绘本 →"}</span>
            </button>
          </div>
        )}
      </article>
    </div>
  );
}
