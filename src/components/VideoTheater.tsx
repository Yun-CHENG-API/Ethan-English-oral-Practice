import { useEffect, useRef, useState } from "react";
import { LANGUAGE_OPTIONS } from "../data/presets";
import { extractYouTubeVideoId, getVideosForLanguage } from "../data/videoPresets";
import { AudioRecorder, playSpeech } from "../lib/audio";
import type {
  CartoonVideoItem,
  Companion,
  TargetLanguage,
  UnifiedSettings,
  VideoSummaryEvaluation,
  VideoSummaryRecord,
} from "../types/learning";

interface VideoTheaterProps {
  settings: UnifiedSettings;
  companion: Companion;
  completedVideoIds: string[];
  videoSummaries: VideoSummaryRecord[];
  onChangeTargetLanguage: (lang: TargetLanguage) => void;
  onVideoSummaryPassed: (record: VideoSummaryRecord) => void;
}

export function VideoTheater({
  settings,
  companion,
  completedVideoIds,
  videoSummaries,
  onChangeTargetLanguage,
  onVideoSummaryPassed,
}: VideoTheaterProps) {
  const languageVideos = getVideosForLanguage(settings.targetLanguage);
  const [customVideos, setCustomVideos] = useState<CartoonVideoItem[]>([]);
  const playlist = [...customVideos.filter((v) => v.language === settings.targetLanguage), ...languageVideos];

  const [currentIndex, setCurrentIndex] = useState(0);
  const [summaryText, setSummaryText] = useState("");
  const [isVerifying, setIsVerifying] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [evaluation, setEvaluation] = useState<VideoSummaryEvaluation | null>(null);
  const [unlockedForCurrent, setUnlockedForCurrent] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showCustomUrlBox, setShowCustomUrlBox] = useState(false);
  const [customUrlInput, setCustomUrlInput] = useState("");
  const [customTitleInput, setCustomTitleInput] = useState("");
  const [playingWord, setPlayingWord] = useState<string | null>(null);

  const recorderRef = useRef<AudioRecorder | null>(null);

  // Reset index & gate when target language changes
  useEffect(() => {
    setCurrentIndex(0);
    setSummaryText("");
    setEvaluation(null);
    setUnlockedForCurrent(false);
    setErrorMsg(null);
  }, [settings.targetLanguage]);

  const safeIndex = currentIndex % Math.max(1, playlist.length);
  const currentVideo = playlist[safeIndex] ?? languageVideos[0];

  const isAlreadyUnlocked = unlockedForCurrent;
  const completedCountInLang = playlist.filter((v) => completedVideoIds.includes(v.videoId)).length;

  const handleTapWord = (word: string) => {
    setPlayingWord(word);
    void playSpeech({
      text: word,
      voiceName: companion.voiceName,
      playbackRate: settings.slowSpeech ? 0.84 : 1.0,
      onEnd: () => setPlayingWord(null),
    });
  };

  const handleToggleRecord = async () => {
    setErrorMsg(null);
    if (isRecording) {
      try {
        setIsRecording(false);
        setIsTranscribing(true);
        const rec = recorderRef.current;
        if (!rec) return;
        const { base64, mimeType } = await rec.stop();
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
          throw new Error("语音识别暂时不可用，请直接打字输入概括。");
        }
        const data = (await res.json()) as { transcript?: string };
        if (data.transcript) {
          setSummaryText((prev) => (prev.trim() ? `${prev.trim()} ${data.transcript}` : data.transcript!));
        }
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : "录音识别失败，请改为文字输入。");
      } finally {
        setIsTranscribing(false);
      }
      return;
    }

    try {
      const rec = new AudioRecorder();
      recorderRef.current = rec;
      await rec.start();
      setIsRecording(true);
    } catch {
      setErrorMsg("无法开启麦克风权限，请直接用文字概括视频内容。");
    }
  };

  const handleVerifySummary = async () => {
    const clean = summaryText.trim();
    if (clean.length < 4) {
      setErrorMsg("请至少写或说出 1 句完整的视频内容概括（比如主角做了什么），才能解锁下一集哦！");
      return;
    }

    setErrorMsg(null);
    setIsVerifying(true);
    setEvaluation(null);

    try {
      const res = await fetch("/api/video/verify-summary", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          videoTitle: `${currentVideo.title} (${currentVideo.titleZh})`,
          referenceContext: currentVideo.referenceContext,
          targetLanguage: currentVideo.language,
          childSummary: clean,
        }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || "AI 审核概括暂时繁忙，请稍后再点一次提交。");
      }

      const data = (await res.json()) as VideoSummaryEvaluation;
      setEvaluation(data);

      if (data.passed) {
        setUnlockedForCurrent(true);
        const record: VideoSummaryRecord = {
          id: `vsum_${Date.now()}_${currentVideo.videoId}`,
          videoId: currentVideo.videoId,
          videoTitle: currentVideo.titleZh || currentVideo.title,
          language: currentVideo.language,
          summaryText: clean,
          score: data.score,
          feedbackZh: data.praiseZh || data.feedbackZh,
          createdAt: new Date().toISOString().slice(0, 10),
        };
        onVideoSummaryPassed(record);
      } else {
        setUnlockedForCurrent(false);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "概括验证失败，请重试。");
    } finally {
      setIsVerifying(false);
    }
  };

  const handleRefreshNextVideo = () => {
    // Hard gate: MUST pass summary verification for the current video first!
    if (!isAlreadyUnlocked) {
      setErrorMsg("🔒 请先完成当前视频的内容概括并通过审核，才能刷新下一个视频！");
      return;
    }
    const nextIdx = (safeIndex + 1) % playlist.length;
    setCurrentIndex(nextIdx);
    setSummaryText("");
    setEvaluation(null);
    setUnlockedForCurrent(false);
    setErrorMsg(null);
  };

  const handleAddCustomYouTube = () => {
    const vid = extractYouTubeVideoId(customUrlInput);
    if (!vid) {
      setErrorMsg("请输入有效的 YouTube 视频链接（如 https://www.youtube.com/watch?v=...）");
      return;
    }
    const title = customTitleInput.trim() || "自定义儿童动画片段";
    const newItem: CartoonVideoItem = {
      id: `vid_custom_${Date.now()}`,
      videoId: vid,
      title,
      titleZh: title,
      language: settings.targetLanguage,
      category: "动画片",
      difficulty: settings.difficultyLevel,
      durationLabel: "自定义片源",
      sourceChannel: "YouTube 自定义",
      summaryPromptZh: `看完《${title}》后，用 1–2 句简单的话概括视频里讲了什么故事或角色做了什么！`,
      referenceContext: `A child-selected YouTube kids cartoon or children's movie clip titled "${title}" for learning ${settings.targetLanguage}. Evaluate whether the child wrote a genuine, meaningful, coherent summary describing characters, actions, or events from a cartoon/movie clip rather than gibberish or empty filler.`,
      keyWords: [
        { word: "character", meaningZh: "角色" },
        { word: "story", meaningZh: "故事" },
        { word: "funny", meaningZh: "有趣的" },
      ],
    };

    setCustomVideos((prev) => [newItem, ...prev]);
    setCurrentIndex(0);
    setSummaryText("");
    setEvaluation(null);
    setUnlockedForCurrent(false);
    setShowCustomUrlBox(false);
    setCustomUrlInput("");
    setCustomTitleInput("");
    setErrorMsg(null);
  };

  return (
    <div className="space-y-4">
      {/* Top Language Filter & Episode Progress Strip */}
      <section className="bg-surface-lowest rounded-xl border border-outline-variant p-3.5 shadow-sm space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <span className="material-symbols-outlined ms-filled text-[20px] text-secondary" aria-hidden="true">
              smart_display
            </span>
            <h2 className="font-headline text-[16px] font-bold text-on-surface">
              YouTube 动画与儿童电影看听
            </h2>
          </div>
          <span className="font-mono text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-primary-container text-on-primary-container tabular-nums">
            已通关 {completedCountInLang}/{playlist.length}
          </span>
        </div>

        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 overflow-x-auto">
            {LANGUAGE_OPTIONS.map((lang) => {
              const active = settings.targetLanguage === lang.id;
              return (
                <button
                  key={lang.id}
                  type="button"
                  onClick={() => onChangeTargetLanguage(lang.id)}
                  className={`px-3 py-1 rounded-full font-headline text-[12px] font-bold cursor-pointer stitch-transition shrink-0 ${
                    active
                      ? "bg-primary text-on-primary shadow-xs"
                      : "bg-surface-low border border-outline-variant text-on-surface-variant"
                  }`}
                >
                  {lang.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setShowCustomUrlBox((v) => !v)}
            className="text-[11px] font-headline font-bold text-primary hover:underline shrink-0 cursor-pointer"
          >
            {showCustomUrlBox ? "收起链接" : "+ 粘贴 YouTube"}
          </button>
        </div>

        {showCustomUrlBox && (
          <div className="p-3 rounded-lg bg-surface-low border border-outline-variant space-y-2 ios-enter">
            <p className="text-[11px] text-on-surface-variant">
              粘贴任何适合孩子的 YouTube 动画/儿童电影链接，同样需要看完概括后才能解锁下一集：
            </p>
            <input
              type="text"
              value={customUrlInput}
              onChange={(e) => setCustomUrlInput(e.target.value)}
              placeholder="https://www.youtube.com/watch?v=..."
              className="w-full min-h-[38px] px-3 rounded-lg bg-surface-lowest border border-outline-variant text-[12px] text-on-surface focus:outline-none focus:border-primary"
            />
            <div className="flex gap-2">
              <input
                type="text"
                value={customTitleInput}
                onChange={(e) => setCustomTitleInput(e.target.value)}
                placeholder="片名（可选，如：小猪佩奇去野餐）"
                className="flex-1 min-h-[38px] px-3 rounded-lg bg-surface-lowest border border-outline-variant text-[12px] text-on-surface focus:outline-none focus:border-primary"
              />
              <button
                type="button"
                onClick={handleAddCustomYouTube}
                className="min-h-[38px] px-3.5 rounded-full bg-primary text-on-primary font-headline text-[12px] font-bold cursor-pointer shrink-0"
              >
                载入观看
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Main YouTube Embedded Player Card */}
      <article className="bg-surface-lowest rounded-xl border border-outline-variant overflow-hidden shadow-sm">
        <div className="h-1.5 w-full bg-gradient-to-r from-secondary via-primary to-tertiary" />

        {/* 16:9 YouTube Iframe */}
        <div className="relative w-full aspect-video bg-on-surface">
          <iframe
            key={currentVideo.videoId}
            src={`https://www.youtube.com/embed/${currentVideo.videoId}?rel=0&modestbranding=1`}
            title={currentVideo.title}
            className="w-full h-full border-0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
          />
        </div>

        <div className="p-4 space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="px-2 py-0.5 rounded-full bg-secondary-container text-on-secondary-container font-label text-[11px] font-bold">
                  {currentVideo.category}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-surface-low border border-outline-variant font-label text-[11px] font-semibold text-on-surface-variant">
                  {currentVideo.sourceChannel} · {currentVideo.durationLabel}
                </span>
                <span className="font-mono text-[11px] font-bold text-primary">
                  第 {safeIndex + 1}/{playlist.length} 集
                </span>
              </div>
              <h3 className="font-headline text-[17px] font-bold text-on-surface leading-snug mt-1.5">
                {currentVideo.titleZh}
              </h3>
              <p className="text-[12px] text-on-surface-variant">{currentVideo.title}</p>
            </div>
          </div>

          {/* Pre-listening Vocabulary Chips (Tap to Hear) */}
          <div className="space-y-1.5">
            <span className="font-label text-[11px] font-semibold text-on-surface-variant block">
              听看热身词（点击听发音）：
            </span>
            <div className="flex flex-wrap gap-1.5">
              {currentVideo.keyWords.map((kw) => (
                <button
                  key={kw.word}
                  type="button"
                  onClick={() => handleTapWord(kw.word)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[12px] font-headline font-bold cursor-pointer active:scale-95 stitch-transition ${
                    playingWord === kw.word
                      ? "bg-primary text-on-primary"
                      : "bg-primary-container text-on-primary-container"
                  }`}
                >
                  <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                    volume_up
                  </span>
                  <span>{kw.word}</span>
                  <span className="font-normal opacity-80">{kw.meaningZh}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between pt-1 border-t border-outline-variant text-[11px] text-on-surface-variant">
            <span>来源：YouTube 儿童动画/短片</span>
            <a
              href={`https://www.youtube.com/watch?v=${currentVideo.videoId}`}
              target="_blank"
              rel="noopener noreferrer"
              className="font-headline font-semibold text-primary hover:underline"
            >
              若视频无法加载点此去 YouTube 观看 ↗
            </a>
          </div>
        </div>
      </article>

      {/* MANDATORY SUMMARY GATE CARD (Locks "Next Video" Until Verified!) */}
      <section className="bg-surface-lowest rounded-xl border border-outline-variant p-4 shadow-sm space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className={`material-symbols-outlined ms-filled text-[22px] shrink-0 ${
                isAlreadyUnlocked ? "text-success" : "text-secondary"
              }`}
              aria-hidden="true"
            >
              {isAlreadyUnlocked ? "lock_open" : "lock"}
            </span>
            <div className="min-w-0">
              <h3 className="font-headline text-[16px] font-bold text-on-surface">
                {isAlreadyUnlocked ? "概括审核通过！已解锁下一集" : "看完概括内容，解锁下一个视频"}
              </h3>
              <p className="text-[11px] text-on-surface-variant">
                {isAlreadyUnlocked
                  ? "太棒了！已自动计入今日打卡 (+25 XP)，现在可以刷新下一个视频。"
                  : "必须先简单概括本集视频讲了什么，AI 确认看懂后才会解锁下一集哦"}
              </p>
            </div>
          </div>
        </div>

        <div className="p-3 rounded-lg bg-tertiary-container/70 text-on-tertiary-container text-[13px] leading-relaxed">
          <span className="font-headline font-bold">听后思考：</span>
          {currentVideo.summaryPromptZh}
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label
              htmlFor="video-summary-input"
              className="font-label text-[12px] font-semibold text-on-surface-variant"
            >
              我的视频内容概括（支持英文、目标语或中文简单句）
            </label>
            <button
              type="button"
              disabled={isTranscribing}
              onClick={() => void handleToggleRecord()}
              className={`inline-flex items-center gap-1 min-h-[32px] px-3 rounded-full font-headline text-[12px] font-bold cursor-pointer active:scale-95 stitch-transition ${
                isRecording
                  ? "bg-error text-on-error animate-pulse"
                  : "bg-primary-container text-on-primary-container"
              }`}
            >
              <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                {isRecording ? "stop" : "mic"}
              </span>
              <span>{isRecording ? "点击停止" : isTranscribing ? "识别中..." : "语音口述"}</span>
            </button>
          </div>

          <textarea
            id="video-summary-input"
            rows={3}
            value={summaryText}
            onChange={(e) => setSummaryText(e.target.value)}
            placeholder="例如：Bluey found a pretty shell on the beach and walked bravely by herself to find her mum."
            className="w-full rounded-xl bg-surface-low border border-outline-variant p-3 text-[14px] text-on-surface focus:outline-none focus:border-primary"
          />
        </div>

        {errorMsg && (
          <div className="text-[12px] px-3 py-2 rounded-lg bg-error-container text-on-error-container">
            {errorMsg}
          </div>
        )}

        {/* Evaluation Feedback Card */}
        {evaluation && (
          <div
            className={`p-3.5 rounded-xl border space-y-1.5 ios-enter ${
              evaluation.passed
                ? "bg-success-soft border-success/40"
                : "bg-spark-gold-soft border-secondary/40"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className={`font-headline text-[14px] font-bold ${
                  evaluation.passed ? "text-success" : "text-secondary"
                }`}
              >
                {evaluation.passed ? "✓ 听懂啦！概括过关" : "还差一点点，再补充一句试试"}
              </span>
              <span className="font-mono text-[13px] font-bold text-on-surface tabular-nums">
                {evaluation.score} 分
              </span>
            </div>
            <p className="text-[13px] text-on-surface">{evaluation.praiseZh}</p>
            <p className="text-[12px] text-on-surface-variant">{evaluation.feedbackZh}</p>
            {evaluation.suggestedSentence && (
              <div className="pt-1.5 border-t border-outline-variant/50 flex items-center justify-between gap-2">
                <p className="text-[12px] font-headline font-semibold text-primary">
                  地道表达参考：{evaluation.suggestedSentence}
                </p>
                <button
                  type="button"
                  onClick={() => handleTapWord(evaluation.suggestedSentence)}
                  className="w-8 h-8 rounded-full bg-surface-lowest border border-outline-variant text-primary inline-flex items-center justify-center shrink-0 cursor-pointer"
                  aria-label="听地道示范句"
                >
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    volume_up
                  </span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* Primary Action Buttons: Submit Summary + Locked/Unlocked Next Video Button */}
        <div className="grid grid-cols-1 gap-2.5 pt-1">
          <button
            type="button"
            disabled={isVerifying || !summaryText.trim()}
            onClick={() => void handleVerifySummary()}
            className="w-full min-h-[44px] px-4 rounded-full bg-primary text-on-primary font-headline text-[14px] font-bold shadow-sm active:scale-[0.98] stitch-transition cursor-pointer disabled:opacity-45 inline-flex items-center justify-center gap-1.5"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              {isVerifying ? "progress_activity" : "fact_check"}
            </span>
            <span>{isVerifying ? "AI 老师检查概括中..." : "提交视频概括并验证"}</span>
          </button>

          <button
            type="button"
            disabled={!isAlreadyUnlocked}
            onClick={handleRefreshNextVideo}
            className={`w-full min-h-[46px] px-4 rounded-full font-headline text-[14px] font-bold inline-flex items-center justify-center gap-1.5 stitch-transition ${
              isAlreadyUnlocked
                ? "bg-gradient-to-r from-secondary to-primary text-on-primary shadow-md cursor-pointer active:scale-[0.98]"
                : "bg-surface-high text-on-surface-variant border border-outline-variant cursor-not-allowed opacity-75"
            }`}
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              {isAlreadyUnlocked ? "skip_next" : "lock"}
            </span>
            <span>
              {isAlreadyUnlocked
                ? "已解锁！刷新下一个视频 →"
                : "完成本集内容概括后才能刷新下一个视频"}
            </span>
          </button>
        </div>
      </section>

      {/* Past Verified Video Summaries Log */}
      {videoSummaries.length > 0 && (
        <section className="bg-surface-lowest rounded-xl border border-outline-variant p-4 shadow-sm space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="font-headline text-[15px] font-bold text-on-surface">
              已解锁的动画观影笔记（{videoSummaries.length}）
            </h3>
          </div>
          <ul className="space-y-2">
            {videoSummaries.slice(0, 4).map((item) => (
              <li
                key={item.id}
                className="p-3 rounded-lg bg-surface-low border border-outline-variant space-y-1"
              >
                <div className="flex items-center justify-between gap-2 text-[12px]">
                  <span className="font-headline font-bold text-primary truncate">
                    {item.videoTitle}
                  </span>
                  <span className="font-mono font-bold text-success shrink-0">
                    {item.score}分 ✓
                  </span>
                </div>
                <p className="text-[12px] text-on-surface">“{item.summaryText}”</p>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
