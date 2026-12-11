import { useEffect, useRef, useState } from "react";
import {
  CHINESE_TOOL_SAMPLES,
  COACH_LANGUAGES,
  HSKK_MOCK_PROMPTS,
  MEMBERSHIP_PLANS,
  TONE_GAME_BANK,
} from "../data/pronunciationPresets";
import { playSpeech, stopActiveAudio } from "../lib/audio";
import type {
  CoachLanguageId,
  HskkEvaluation,
  HskkLevelId,
  MembershipPlanId,
  PronunciationAssessment,
  PronunciationCoachState,
  VoiceName,
} from "../types/learning";

type CoachSubTab = "test" | "daily" | "hskk" | "tool";
type DailyBlock = "drill" | "srs" | "game";

interface ChineseToolResult {
  fullPhonetic: string;
  overallTipZh: string;
  trickyTags: string[];
  units: Array<{
    unit: string;
    phonetic: string;
    toneLabel: string;
    difficulty: "easy" | "tricky";
    mouthTipZh: string;
  }>;
}

interface PronunciationCoachProps {
  coachState: PronunciationCoachState;
  voiceName: VoiceName;
  onSelectLanguage: (lang: CoachLanguageId) => void;
  onSelectPlan: (plan: MembershipPlanId) => void;
  onRecordAssessment: (
    assessment: PronunciationAssessment,
    meta?: {
      phonetic?: string;
      meaningZh?: string;
      countTowardDailyFreeLimit?: boolean;
      completedFull5WordTest?: boolean;
    }
  ) => void;
  onRecordHskk: (evaluation: HskkEvaluation) => void;
  onRecordGameWin: (score: number) => void;
}

function getScoreBadgeClasses(status: "accurate" | "close" | "needs_work") {
  if (status === "accurate") {
    return {
      text: "text-success",
      bg: "bg-success-soft",
      label: "准确",
    };
  }
  if (status === "close") {
    return {
      text: "text-warning",
      bg: "bg-warning-soft",
      label: "微偏",
    };
  }
  return {
    text: "text-error",
    bg: "bg-error-container",
    label: "需纠音",
  };
}

export function PronunciationCoach({
  coachState,
  voiceName,
  onSelectLanguage,
  onSelectPlan,
  onRecordAssessment,
  onRecordHskk,
  onRecordGameWin,
}: PronunciationCoachProps) {
  const [subTab, setSubTab] = useState<CoachSubTab>("test");
  const [dailyBlock, setDailyBlock] = useState<DailyBlock>("drill");
  const [showPricingModal, setShowPricingModal] = useState(false);

  // 5-word free diagnostic state
  const [testIndex, setTestIndex] = useState(0);
  const [testResults, setTestResults] = useState<Record<string, PronunciationAssessment>>({});
  const [isRecording, setIsRecording] = useState(false);
  const [recordingContext, setRecordingContext] = useState<
    null | "test" | "drill" | "hskk" | "tool"
  >(null);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [coachError, setCoachError] = useState<string | null>(null);
  const [speakingId, setSpeakingId] = useState<string | null>(null);

  // Daily 5-min drill state
  const [selectedDrillId, setSelectedDrillId] = useState<string | null>(null);
  const [drillAssessment, setDrillAssessment] = useState<PronunciationAssessment | null>(null);

  // Tone mini-game state
  const [gameIndex, setGameIndex] = useState(0);
  const [gameSelectedOpt, setGameSelectedOpt] = useState<number | null>(null);
  const [gameScore, setGameScore] = useState(0);
  const [gameStreak, setGameStreak] = useState(0);

  // HSKK exam simulator state
  const [hskkLevel, setHskkLevel] = useState<HskkLevelId>("beginner");
  const [hskkTextAnswer, setHskkTextAnswer] = useState("");
  const [hskkResult, setHskkResult] = useState<HskkEvaluation | null>(null);
  const [hskkTimerSec, setHskkTimerSec] = useState(0);
  const [isHskkTimerRunning, setIsHskkTimerRunning] = useState(false);

  // Free Chinese pronunciation & custom text tool state
  const [toolText, setToolText] = useState(CHINESE_TOOL_SAMPLES[0].text);
  const [toolResult, setToolResult] = useState<ChineseToolResult | null>(null);
  const [toolAssessment, setToolAssessment] = useState<PronunciationAssessment | null>(null);
  const [isAnalyzingTool, setIsAnalyzingTool] = useState(false);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  const activeLang =
    COACH_LANGUAGES.find((l) => l.id === coachState.selectedLanguage) ?? COACH_LANGUAGES[0];
  const currentTestWord = activeLang.testWords[testIndex] ?? activeLang.testWords[0];
  const currentTestResult = testResults[currentTestWord.id] ?? null;
  const completedInLang = activeLang.testWords.filter((w) => Boolean(testResults[w.id]));
  const allFiveDone = completedInLang.length === activeLang.testWords.length;

  const isPro = coachState.membershipPlan !== "free";
  const remainingFree = Math.max(0, coachState.dailyFreeLimit - coachState.dailyFreeChecksUsed);

  const langWeakCards = coachState.weakPhonemes.filter(
    (c) => c.languageId === coachState.selectedLanguage
  );
  const effectiveDrillCards =
    langWeakCards.length > 0 ? langWeakCards : coachState.weakPhonemes;
  const activeDrillCard =
    effectiveDrillCards.find((c) => c.id === selectedDrillId) ?? effectiveDrillCards[0] ?? null;

  const currentHskkPrompt =
    HSKK_MOCK_PROMPTS.find((p) => p.level === hskkLevel) ?? HSKK_MOCK_PROMPTS[0];

  const currentGameItem = TONE_GAME_BANK[gameIndex % TONE_GAME_BANK.length];

  useEffect(() => {
    setTestIndex(0);
    setCoachError(null);
    setDrillAssessment(null);
  }, [coachState.selectedLanguage]);

  useEffect(() => {
    if (!isHskkTimerRunning) return;
    const id = window.setInterval(() => {
      setHskkTimerSec((prev) => {
        if (prev <= 1) {
          setIsHskkTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [isHskkTimerRunning]);

  useEffect(() => {
    return () => {
      stopActiveAudio();
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
        mediaRecorderRef.current.stop();
      }
    };
  }, []);

  const handlePlaySample = async (text: string, id: string, slow = false) => {
    setSpeakingId(id);
    await playSpeech({
      text,
      voiceName,
      playbackRate: slow ? 0.74 : 1.0,
      style: "Clear, standard pronunciation coach modeling exact tones and phonemes",
      onEnd: () => setSpeakingId((curr) => (curr === id ? null : curr)),
    });
  };

  const evaluatePronunciation = async (params: {
    context: "test" | "drill" | "tool";
    targetText: string;
    languageId: CoachLanguageId;
    audioBase64?: string;
    mimeType?: string;
    spokenText?: string;
    phonetic?: string;
    meaningZh?: string;
    wordKey?: string;
  }) => {
    if (params.context !== "test" && !isPro && remainingFree <= 0) {
      setCoachError("今日免费 AI 纠音次数（5/5）已用完，升级 Pro 解锁无限练习与完整间隔复习。");
      setShowPricingModal(true);
      return;
    }

    setCoachError(null);
    setIsEvaluating(true);
    try {
      const res = await fetch("/api/pronounce/assess", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetText: params.targetText,
          languageId: params.languageId,
          audioBase64: params.audioBase64,
          mimeType: params.mimeType,
          spokenText: params.spokenText,
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "发音评测暂时繁忙，请重试。");
      }
      const data = (await res.json()) as PronunciationAssessment;

      if (params.context === "test" && params.wordKey) {
        const nextMap = { ...testResults, [params.wordKey]: data };
        setTestResults(nextMap);
        const justFinishedAll5 =
          activeLang.testWords.every((w) => Boolean(nextMap[w.id])) && !allFiveDone;
        onRecordAssessment(data, {
          phonetic: params.phonetic,
          meaningZh: params.meaningZh,
          countTowardDailyFreeLimit: false,
          completedFull5WordTest: justFinishedAll5,
        });
      } else if (params.context === "drill") {
        setDrillAssessment(data);
        onRecordAssessment(data, {
          phonetic: params.phonetic,
          meaningZh: params.meaningZh,
          countTowardDailyFreeLimit: true,
        });
      } else {
        setToolAssessment(data);
        onRecordAssessment(data, {
          phonetic: params.phonetic,
          meaningZh: "自定义文本精练",
          countTowardDailyFreeLimit: true,
        });
      }
    } catch (err) {
      setCoachError(err instanceof Error ? err.message : "发音评测失败，请重试。");
    } finally {
      setIsEvaluating(false);
    }
  };

  const evaluateHskk = async (payload: {
    audioBase64?: string;
    mimeType?: string;
    spokenText?: string;
  }) => {
    if (!isPro && hskkLevel !== "beginner" && coachState.hskkHistory.length >= 1) {
      setCoachError("免费档支持体验 HSKK 初级模拟，升级 Pro 解锁中/高级无限模考与进阶声调报告。");
      setShowPricingModal(true);
      return;
    }

    setCoachError(null);
    setIsEvaluating(true);
    setIsHskkTimerRunning(false);
    try {
      const res = await fetch("/api/pronounce/hskk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          level: hskkLevel,
          promptTitle: currentHskkPrompt.titleZh,
          promptText: currentHskkPrompt.promptText,
          audioBase64: payload.audioBase64,
          mimeType: payload.mimeType,
          spokenText: payload.spokenText,
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "HSKK 评分失败，请重试。");
      }
      const data = (await res.json()) as HskkEvaluation;
      setHskkResult(data);
      onRecordHskk(data);
    } catch (err) {
      setCoachError(err instanceof Error ? err.message : "HSKK 模拟评分失败，请重试。");
    } finally {
      setIsEvaluating(false);
    }
  };

  const toggleRecording = async (
    context: "test" | "drill" | "hskk" | "tool",
    onCaptured: (audioBase64: string, mimeType: string) => Promise<void>
  ) => {
    setCoachError(null);
    if (isRecording) {
      mediaRecorderRef.current?.stop();
      setIsRecording(false);
      setRecordingContext(null);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported("audio/webm")
        ? "audio/webm"
        : "audio/mp4";
      const recorder = new MediaRecorder(stream, { mimeType });
      audioChunksRef.current = [];

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) audioChunksRef.current.push(ev.data);
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(audioChunksRef.current, { type: mimeType });
        if (blob.size < 350) {
          setCoachError("录音时间太短，请靠近麦克风完整读出后再点停止。");
          return;
        }
        try {
          const ab = await blob.arrayBuffer();
          const bytes = new Uint8Array(ab);
          let binary = "";
          const chunk = 0x8000;
          for (let i = 0; i < bytes.length; i += chunk) {
            binary += String.fromCharCode.apply(
              null,
              Array.from(bytes.subarray(i, i + chunk))
            );
          }
          const base64 = btoa(binary);
          await onCaptured(base64, mimeType);
        } catch {
          setCoachError("读取录音失败，请重试或点击快速体验按钮。");
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
      setRecordingContext(context);
      if (context === "hskk") {
        setHskkTimerSec(currentHskkPrompt.targetSeconds);
        setIsHskkTimerRunning(true);
      }
    } catch {
      setCoachError("无法访问麦克风，请允许浏览器麦克风权限，或使用下方的无麦快速体验按钮。");
    }
  };

  const handleAnalyzeChineseTool = async (overrideText?: string) => {
    const query = (overrideText ?? toolText).trim();
    if (!query) {
      setCoachError("请输入想拆解声调和发音的中文句子。");
      return;
    }
    if (!isPro && query.length > 35) {
      setCoachError("免费中文工具支持 35 字以内即时拆解，升级 Pro 解锁长文本自定义逐音分析。");
      setShowPricingModal(true);
      return;
    }
    setCoachError(null);
    setToolAssessment(null);
    setIsAnalyzingTool(true);
    try {
      const res = await fetch("/api/pronounce/chinese-tool", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: query, languageId: "zh" }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "中文发音分析失败，请重试。");
      }
      const data = (await res.json()) as ChineseToolResult;
      setToolResult(data);
    } catch (err) {
      setCoachError(err instanceof Error ? err.message : "中文发音拆解失败，请重试。");
    } finally {
      setIsAnalyzingTool(false);
    }
  };

  const handleSelectGameOption = (idx: number) => {
    if (gameSelectedOpt !== null) return;
    setGameSelectedOpt(idx);
    if (idx === currentGameItem.answerIndex) {
      const nextScore = gameScore + 20;
      setGameScore(nextScore);
      setGameStreak((s) => s + 1);
      onRecordGameWin(nextScore);
    } else {
      setGameStreak(0);
    }
  };

  const renderUnitBreakdown = (assessment: PronunciationAssessment) => (
    <div className="space-y-3 pt-2 border-t border-outline-variant/60">
      <div className="flex items-end justify-between gap-2">
        <div>
          <p className="text-[12px] text-on-surface-variant">AI 综合发音评分</p>
          <p className="font-mono text-[28px] font-bold text-primary leading-none tabular-nums">
            {assessment.overallScore}
            <span className="text-[13px] font-normal text-on-surface-variant ml-1">/ 100</span>
          </p>
        </div>
        <div className="text-right text-[12px] text-on-surface-variant font-mono tabular-nums space-y-0.5">
          <p>
            声调/重音 <strong className="text-on-surface">{assessment.toneAccuracyScore}</strong>
          </p>
          <p>
            音素清晰 <strong className="text-on-surface">{assessment.phonemeAccuracyScore}</strong>
            <span className="mx-1.5 text-outline">·</span>
            流畅 <strong className="text-on-surface">{assessment.fluencyScore}</strong>
          </p>
        </div>
      </div>

      <p className="text-[13px] text-on-surface leading-relaxed">{assessment.summaryZh}</p>

      {/* Per-tone & per-phoneme breakdown grid */}
      <div className="grid grid-cols-2 gap-2">
        {assessment.units.map((u, idx) => {
          const style = getScoreBadgeClasses(u.status);
          return (
            <div
              key={`${u.unit}_${idx}`}
              className="p-2.5 rounded-xl bg-surface-low border border-outline-variant/70 space-y-1.5"
            >
              <div className="flex items-baseline justify-between gap-1">
                <div className="min-w-0">
                  <span className="font-headline text-[16px] font-bold text-on-surface">
                    {u.unit}
                  </span>
                  <span className="text-[12px] text-on-surface-variant ml-1.5 font-mono">
                    {u.phonetic}
                  </span>
                </div>
                <span className={`text-[11px] font-bold shrink-0 ${style.text}`}>
                  {style.label}
                </span>
              </div>

              <div className="flex items-center justify-between text-[11px] text-on-surface-variant font-mono tabular-nums">
                <span>
                  {u.toneLabel || "重音"} {u.toneScore ?? u.phonemeScore}
                </span>
                <span>音素 {u.phonemeScore}</span>
              </div>

              <div className="h-1.5 w-full rounded-full bg-surface-high overflow-hidden">
                <div
                  className={`h-full rounded-full ${
                    u.status === "accurate"
                      ? "bg-success"
                      : u.status === "close"
                      ? "bg-spark-gold"
                      : "bg-error"
                  }`}
                  style={{ width: `${Math.max(12, u.phonemeScore)}%` }}
                />
              </div>

              <p className="text-[11px] text-on-surface-variant leading-snug">{u.tipZh}</p>
            </div>
          );
        })}
      </div>

      <div className="p-3 rounded-xl bg-tertiary-container text-on-tertiary-container text-[12px] leading-relaxed">
        <span className="font-headline font-bold">口型与舌位建议：</span>
        {assessment.mouthGuideZh}
      </div>
    </div>
  );

  const avgFiveScore = allFiveDone
    ? Math.round(
        completedInLang.reduce((sum, w) => sum + (testResults[w.id]?.overallScore ?? 80), 0) /
          completedInLang.length
      )
    : 0;

  return (
    <div className="space-y-4 ios-enter">
      {/* Top Freemium Quota Bar & Pro Upgrade Trigger */}
      <section className="bg-surface-lowest rounded-2xl border border-outline-variant p-3.5 shadow-sm space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h1 className="font-headline text-[17px] font-bold text-on-surface leading-tight">
              AI 发音教练
            </h1>
            <p className="text-[12px] text-on-surface-variant mt-0.5 truncate">
              {isPro ? (
                <>
                  Pro 会员已解锁
                  <span className="mx-1.5" aria-hidden="true">·</span>
                  8 语种无限练与 HSKK 全套模拟
                </>
              ) : (
                <>
                  免注册 5 词测音
                  <span className="mx-1.5" aria-hidden="true">·</span>
                  今日精练剩余{" "}
                  <span className="font-mono font-bold text-primary tabular-nums">
                    {remainingFree}/{coachState.dailyFreeLimit}
                  </span>
                </>
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowPricingModal(true)}
            className={`min-h-[40px] px-3.5 py-1.5 rounded-full font-headline text-[12px] font-bold whitespace-nowrap shrink-0 cursor-pointer active:scale-[0.96] stitch-transition ${
              isPro
                ? "bg-spark-gold-soft text-warning border border-spark-gold/40"
                : "bg-secondary text-on-secondary shadow-sm"
            }`}
          >
            {isPro ? "管理会员" : "解锁 Pro"}
          </button>
        </div>

        {/* 8-Language Selector */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 -mx-1 px-1">
          {COACH_LANGUAGES.map((lang) => {
            const active = lang.id === coachState.selectedLanguage;
            return (
              <button
                key={lang.id}
                type="button"
                onClick={() => onSelectLanguage(lang.id)}
                className={`min-h-[38px] px-3 py-1.5 rounded-xl font-headline text-[12px] font-bold whitespace-nowrap shrink-0 cursor-pointer stitch-transition ${
                  active
                    ? "bg-primary text-on-primary shadow-sm"
                    : "bg-surface-low text-on-surface-variant border border-outline-variant/60"
                }`}
              >
                {lang.nameZh}
                {lang.id === "zh" ? " · 重点" : ""}
              </button>
            );
          })}
        </div>

        {/* 4-Mode Segmented Control */}
        <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-surface-low border border-outline-variant/60">
          {(
            [
              { id: "test", label: "5词测音" },
              { id: "daily", label: "5分钟练" },
              { id: "hskk", label: "HSKK模拟" },
              { id: "tool", label: "中文工具" },
            ] as Array<{ id: CoachSubTab; label: string }>
          ).map((item) => {
            const active = subTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setSubTab(item.id);
                  setCoachError(null);
                }}
                className={`min-h-[38px] rounded-lg font-headline text-[12px] font-bold whitespace-nowrap cursor-pointer stitch-transition ${
                  active
                    ? "bg-surface-lowest text-primary shadow-xs"
                    : "text-on-surface-variant"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </section>

      {coachError && (
        <div className="px-3.5 py-2.5 rounded-xl bg-error-container text-on-error-container text-[12px] leading-relaxed">
          {coachError}
        </div>
      )}

      {/* SUB-TAB 1: NO-SIGNUP FREE 5-WORD DIAGNOSTIC TEST */}
      {subTab === "test" && (
        <section className="bg-surface-lowest rounded-2xl border border-outline-variant p-4 shadow-sm space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[12px] text-on-surface-variant">
                免注册免费测试 · {activeLang.nativeName}
              </p>
              <h2 className="font-headline text-[16px] font-bold text-on-surface mt-0.5">
                先测 5 个词，查出声调与音素弱项
              </h2>
            </div>
            <span className="font-mono text-[13px] font-bold text-primary tabular-nums shrink-0">
              {completedInLang.length}/5
            </span>
          </div>

          {/* 5-Word Stepper */}
          <div className="grid grid-cols-5 gap-1.5">
            {activeLang.testWords.map((item, idx) => {
              const done = Boolean(testResults[item.id]);
              const active = idx === testIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTestIndex(idx)}
                  className={`min-h-[40px] rounded-xl font-headline text-[12px] font-bold cursor-pointer stitch-transition flex flex-col items-center justify-center ${
                    active
                      ? "bg-primary text-on-primary shadow-xs"
                      : done
                      ? "bg-success-soft text-success border border-success/30"
                      : "bg-surface-low text-on-surface-variant border border-outline-variant/60"
                  }`}
                >
                  <span className="truncate max-w-full px-1">{item.word}</span>
                </button>
              );
            })}
          </div>

          {/* Focal Word Card */}
          <div className="p-4 rounded-2xl bg-surface-low border border-outline-variant/70 text-center space-y-2">
            <p className="text-[12px] text-on-surface-variant">
              第 {testIndex + 1} 词 · {currentTestWord.focusTag}
            </p>
            <p className="font-headline text-[30px] font-extrabold text-on-surface tracking-tight">
              {currentTestWord.word}
            </p>
            <p className="font-mono text-[15px] font-semibold text-primary">
              {currentTestWord.phonetic}
            </p>
            <p className="text-[12px] text-on-surface-variant">{currentTestWord.meaningZh}</p>

            <div className="flex items-center justify-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => handlePlaySample(currentTestWord.word, `norm_${currentTestWord.id}`, false)}
                className="inline-flex items-center gap-1 min-h-[40px] px-3.5 rounded-full bg-surface-lowest border border-outline-variant text-on-surface font-headline text-[12px] font-bold cursor-pointer active:scale-95 stitch-transition"
              >
                <span className="material-symbols-outlined text-[16px] text-primary" aria-hidden="true">
                  {speakingId === `norm_${currentTestWord.id}` ? "graphic_eq" : "volume_up"}
                </span>
                <span>标准示范</span>
              </button>
              <button
                type="button"
                onClick={() => handlePlaySample(currentTestWord.word, `slow_${currentTestWord.id}`, true)}
                className="inline-flex items-center gap-1 min-h-[40px] px-3.5 rounded-full bg-surface-lowest border border-outline-variant text-on-surface font-headline text-[12px] font-bold cursor-pointer active:scale-95 stitch-transition"
              >
                <span className="material-symbols-outlined text-[16px] text-tertiary" aria-hidden="true">
                  slow_motion_video
                </span>
                <span>0.75x 慢读</span>
              </button>
            </div>
          </div>

          {/* Recording & Instant Evaluation Actions */}
          <div className="space-y-2">
            <button
              type="button"
              disabled={isEvaluating}
              onClick={() =>
                void toggleRecording("test", async (audioBase64, mimeType) => {
                  await evaluatePronunciation({
                    context: "test",
                    targetText: currentTestWord.word,
                    languageId: activeLang.id,
                    audioBase64,
                    mimeType,
                    phonetic: currentTestWord.phonetic,
                    meaningZh: currentTestWord.meaningZh,
                    wordKey: currentTestWord.id,
                  });
                })
              }
              className={`w-full min-h-[48px] rounded-full font-headline text-[14px] font-bold flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98] stitch-transition disabled:opacity-55 ${
                isRecording && recordingContext === "test"
                  ? "bg-secondary text-on-secondary shadow-md"
                  : "bg-primary text-on-primary shadow-sm"
              }`}
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                {isEvaluating
                  ? "progress_activity"
                  : isRecording && recordingContext === "test"
                  ? "stop_circle"
                  : "mic"}
              </span>
              <span>
                {isEvaluating
                  ? "AI 正在逐音素与逐声调打分..."
                  : isRecording && recordingContext === "test"
                  ? "正在录音 · 点此停止并打分"
                  : "点击录音 · 评测每个声调与音素"}
              </span>
            </button>

            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                disabled={isEvaluating || isRecording}
                onClick={() =>
                  void evaluatePronunciation({
                    context: "test",
                    targetText: currentTestWord.word,
                    languageId: activeLang.id,
                    spokenText: currentTestWord.word,
                    phonetic: currentTestWord.phonetic,
                    meaningZh: currentTestWord.meaningZh,
                    wordKey: currentTestWord.id,
                  })
                }
                className="text-[12px] font-semibold text-primary underline underline-offset-4 min-h-[40px] cursor-pointer disabled:opacity-50"
              >
                暂不方便开麦？一键生成该词逐音诊断示例
              </button>

              {testIndex < activeLang.testWords.length - 1 && (
                <button
                  type="button"
                  onClick={() => setTestIndex((i) => Math.min(activeLang.testWords.length - 1, i + 1))}
                  className="min-h-[40px] px-3 rounded-full bg-surface-low text-on-surface font-headline text-[12px] font-bold cursor-pointer"
                >
                  下一词 →
                </button>
              )}
            </div>
          </div>

          {currentTestResult && renderUnitBreakdown(currentTestResult)}

          {/* 5-Word Complete Summary -> Auto-scheduled 5-Min Daily Plan */}
          {allFiveDone && (
            <div className="p-4 rounded-2xl bg-primary-container text-on-primary-container space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="font-headline text-[15px] font-bold">
                  5 词诊断完成 · 综合 {avgFiveScore} 分
                </h3>
                <span className="font-mono text-[12px] font-bold">+30 XP</span>
              </div>
              <p className="text-[12px] leading-relaxed">
                系统已将低于 88 分的声调与音素加入你的错音库，并自动排好今天的 5 分钟纠音、间隔复习和小游戏。
              </p>
              <button
                type="button"
                onClick={() => {
                  setSubTab("daily");
                  setDailyBlock("drill");
                }}
                className="w-full min-h-[44px] rounded-full bg-primary text-on-primary font-headline text-[13px] font-bold cursor-pointer"
              >
                去开启今日 5 分钟针对性练习
              </button>
            </div>
          )}
        </section>
      )}

      {/* SUB-TAB 2: DAILY ~5-MIN TARGETED PLAN (DRILL + SRS + TONE GAME) */}
      {subTab === "daily" && (
        <section className="bg-surface-lowest rounded-2xl border border-outline-variant p-4 shadow-sm space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-[12px] text-on-surface-variant">
                按错音自动排课 · 每日约 5 分钟
              </p>
              <h2 className="font-headline text-[16px] font-bold text-on-surface mt-0.5">
                错音精练 · 间隔复习 · 辨调小游戏
              </h2>
            </div>
            <span className="font-mono text-[12px] text-primary font-bold tabular-nums shrink-0">
              {effectiveDrillCards.length} 错音
            </span>
          </div>

          <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-surface-low border border-outline-variant/60">
            {(
              [
                { id: "drill", label: "错音精练 2分" },
                { id: "srs", label: "间隔复习 1.5分" },
                { id: "game", label: "辨调游戏 1.5分" },
              ] as Array<{ id: DailyBlock; label: string }>
            ).map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => setDailyBlock(b.id)}
                className={`min-h-[38px] rounded-lg font-headline text-[12px] font-bold cursor-pointer stitch-transition ${
                  dailyBlock === b.id
                    ? "bg-surface-lowest text-primary shadow-xs"
                    : "text-on-surface-variant"
                }`}
              >
                {b.label}
              </button>
            ))}
          </div>

          {/* Block A: Targeted Error Drills */}
          {dailyBlock === "drill" && activeDrillCard && (
            <div className="space-y-3">
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                {effectiveDrillCards.slice(0, 8).map((card) => {
                  const selected = card.id === activeDrillCard.id;
                  return (
                    <button
                      key={card.id}
                      type="button"
                      onClick={() => {
                        setSelectedDrillId(card.id);
                        setDrillAssessment(null);
                      }}
                      className={`min-h-[36px] px-3 rounded-xl font-headline text-[12px] font-bold whitespace-nowrap shrink-0 cursor-pointer ${
                        selected
                          ? "bg-secondary text-on-secondary"
                          : "bg-surface-low text-on-surface-variant border border-outline-variant/60"
                      }`}
                    >
                      {card.word} · {card.lastScore}分
                    </button>
                  );
                })}
              </div>

              <div className="p-4 rounded-2xl bg-surface-low border border-outline-variant/70 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[12px] font-semibold text-secondary">
                    重点攻克：{activeDrillCard.focusTag}
                  </span>
                  <span className="font-mono text-[12px] text-on-surface-variant tabular-nums">
                    上次 {activeDrillCard.lastScore} 分
                  </span>
                </div>
                <p className="font-headline text-[24px] font-extrabold text-on-surface">
                  {activeDrillCard.word}{" "}
                  <span className="font-mono text-[15px] font-semibold text-primary">
                    {activeDrillCard.phonetic}
                  </span>
                </p>
                <p className="text-[12px] text-on-surface-variant leading-relaxed">
                  {activeDrillCard.tipZh}
                </p>
                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => handlePlaySample(activeDrillCard.word, `drill_${activeDrillCard.id}`, true)}
                    className="inline-flex items-center gap-1 min-h-[40px] px-3.5 rounded-full bg-surface-lowest border border-outline-variant text-on-surface font-headline text-[12px] font-bold cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[16px] text-primary" aria-hidden="true">
                      volume_up
                    </span>
                    <span>慢速听示范</span>
                  </button>
                  <button
                    type="button"
                    disabled={isEvaluating}
                    onClick={() =>
                      void toggleRecording("drill", async (audioBase64, mimeType) => {
                        await evaluatePronunciation({
                          context: "drill",
                          targetText: activeDrillCard.word,
                          languageId: activeDrillCard.languageId,
                          audioBase64,
                          mimeType,
                          phonetic: activeDrillCard.phonetic,
                          meaningZh: activeDrillCard.meaningZh,
                        });
                      })
                    }
                    className={`flex-1 inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3.5 rounded-full font-headline text-[12px] font-bold cursor-pointer disabled:opacity-55 ${
                      isRecording && recordingContext === "drill"
                        ? "bg-secondary text-on-secondary"
                        : "bg-primary text-on-primary"
                    }`}
                  >
                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                      {isRecording && recordingContext === "drill" ? "stop_circle" : "mic"}
                    </span>
                    <span>
                      {isEvaluating
                        ? "打分中..."
                        : isRecording && recordingContext === "drill"
                        ? "停止并复测"
                        : "跟读复测"}
                    </span>
                  </button>
                </div>
              </div>

              {drillAssessment && renderUnitBreakdown(drillAssessment)}
            </div>
          )}

          {/* Block B: Spaced Repetition (SRS) */}
          {dailyBlock === "srs" && (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-[12px] text-on-surface-variant">
                <span>艾宾浩斯错音间隔排期（1天 → 2天 → 4天 → 7天）</span>
                <span className="font-mono font-bold text-primary">
                  {isPro ? "Pro 全量解锁" : "免费试看 1 张"}
                </span>
              </div>

              <div className="divide-y divide-outline-variant/60 border border-outline-variant/70 rounded-xl overflow-hidden bg-surface-low/50">
                {effectiveDrillCards.map((card, idx) => {
                  const locked = !isPro && idx > 0;
                  return (
                    <div
                      key={card.id}
                      className="p-3 flex items-center justify-between gap-3 bg-surface-lowest"
                    >
                      <div className="min-w-0">
                        <p className="font-headline text-[14px] font-bold text-on-surface truncate">
                          {card.word}{" "}
                          <span className="font-mono text-[12px] font-normal text-primary">
                            {card.phonetic}
                          </span>
                        </p>
                        <p className="text-[11px] text-on-surface-variant mt-0.5 truncate">
                          {card.focusTag} · 间隔 {card.intervalDays} 天 · 到期 {card.dueDate}
                        </p>
                      </div>
                      {locked ? (
                        <button
                          type="button"
                          onClick={() => setShowPricingModal(true)}
                          className="min-h-[36px] px-3 rounded-full bg-spark-gold-soft text-warning font-headline text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          Pro 解锁
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedDrillId(card.id);
                            setDailyBlock("drill");
                          }}
                          className="min-h-[36px] px-3 rounded-full bg-primary-container text-on-primary-container font-headline text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          去复习
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>

              {!isPro && (
                <button
                  type="button"
                  onClick={() => setShowPricingModal(true)}
                  className="w-full min-h-[44px] rounded-full bg-secondary text-on-secondary font-headline text-[13px] font-bold cursor-pointer"
                >
                  解锁 Pro 完整间隔复习曲线与无限纠音
                </button>
              )}
            </div>
          )}

          {/* Block C: Interactive Tone & Minimal-Pair Mini-Game */}
          {dailyBlock === "game" && (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-[12px] text-on-surface-variant font-mono tabular-nums">
                <span>
                  本局得分 <strong className="text-primary">{gameScore}</strong> · 连胜{" "}
                  <strong className="text-spark-gold">{gameStreak}</strong>
                </span>
                <span>历史最高 {coachState.gameHighScore}</span>
              </div>

              <div className="p-4 rounded-2xl bg-surface-low border border-outline-variant/70 text-center space-y-2.5">
                <p className="text-[12px] text-on-surface-variant">{currentGameItem.promptZh}</p>
                <p className="font-headline text-[24px] font-extrabold text-on-surface">
                  {currentGameItem.displayWord}
                </p>
                <button
                  type="button"
                  onClick={() =>
                    handlePlaySample(currentGameItem.spokenText, `game_${currentGameItem.id}`, false)
                  }
                  className="inline-flex items-center gap-1.5 min-h-[42px] px-5 rounded-full bg-primary text-on-primary font-headline text-[13px] font-bold cursor-pointer active:scale-95 stitch-transition"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    {speakingId === `game_${currentGameItem.id}` ? "graphic_eq" : "volume_up"}
                  </span>
                  <span>点击听发音</span>
                </button>
              </div>

              <div className="grid grid-cols-1 gap-2">
                {currentGameItem.options.map((opt, idx) => {
                  const answered = gameSelectedOpt !== null;
                  const isCorrect = idx === currentGameItem.answerIndex;
                  const isPicked = idx === gameSelectedOpt;
                  let cls =
                    "bg-surface-lowest border-outline-variant text-on-surface";
                  if (answered && isCorrect) {
                    cls = "bg-success-soft border-success text-success";
                  } else if (answered && isPicked && !isCorrect) {
                    cls = "bg-error-container border-error text-on-error-container";
                  }
                  return (
                    <button
                      key={opt.label}
                      type="button"
                      disabled={answered}
                      onClick={() => handleSelectGameOption(idx)}
                      className={`min-h-[48px] px-3.5 py-2.5 rounded-xl border text-left cursor-pointer stitch-transition ${cls}`}
                    >
                      <p className="font-headline text-[13px] font-bold">{opt.label}</p>
                      <p className="text-[11px] opacity-80 mt-0.5">{opt.detail}</p>
                    </button>
                  );
                })}
              </div>

              {gameSelectedOpt !== null && (
                <div className="p-3 rounded-xl bg-tertiary-container text-on-tertiary-container space-y-2">
                  <p className="text-[12px] leading-relaxed">
                    <strong>
                      {gameSelectedOpt === currentGameItem.answerIndex ? "答对啦！+20 分 · " : "差点点！"}
                    </strong>
                    {currentGameItem.explanationZh}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setGameIndex((i) => i + 1);
                      setGameSelectedOpt(null);
                    }}
                    className="min-h-[40px] px-4 rounded-full bg-tertiary text-on-tertiary font-headline text-[12px] font-bold cursor-pointer"
                  >
                    下一关挑战 →
                  </button>
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {/* SUB-TAB 3: HSKK ORAL EXAM SIMULATOR */}
      {subTab === "hskk" && (
        <section className="bg-surface-lowest rounded-2xl border border-outline-variant p-4 shadow-sm space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[12px] text-on-surface-variant">
                面向中文学习者与 HSK 口试备考
              </p>
              <h2 className="font-headline text-[16px] font-bold text-on-surface mt-0.5">
                HSKK 口语全真模拟考场
              </h2>
            </div>
            <span className="font-mono text-[12px] font-bold text-secondary tabular-nums shrink-0">
              {isHskkTimerRunning ? `剩余 ${hskkTimerSec}s` : `${currentHskkPrompt.targetSeconds}s 作答`}
            </span>
          </div>

          {/* Level Selector */}
          <div className="grid grid-cols-3 gap-1.5">
            {(
              [
                { id: "beginner", label: "HSKK 初级" },
                { id: "intermediate", label: "HSKK 中级" },
                { id: "advanced", label: "HSKK 高级" },
              ] as Array<{ id: HskkLevelId; label: string }>
            ).map((lv) => (
              <button
                key={lv.id}
                type="button"
                onClick={() => {
                  setHskkLevel(lv.id);
                  setHskkResult(null);
                  setHskkTextAnswer("");
                  setIsHskkTimerRunning(false);
                }}
                className={`min-h-[40px] rounded-xl font-headline text-[12px] font-bold cursor-pointer stitch-transition ${
                  hskkLevel === lv.id
                    ? "bg-primary text-on-primary shadow-xs"
                    : "bg-surface-low text-on-surface-variant border border-outline-variant/60"
                }`}
              >
                {lv.label}
              </button>
            ))}
          </div>

          {/* Exam Prompt Card */}
          <div className="p-4 rounded-2xl bg-surface-low border border-outline-variant/70 space-y-2">
            <p className="text-[12px] font-semibold text-primary">
              {currentHskkPrompt.levelLabel} · {currentHskkPrompt.partLabel}
            </p>
            <h3 className="font-headline text-[15px] font-bold text-on-surface">
              {currentHskkPrompt.titleZh}
            </h3>
            <p className="text-[14px] text-on-surface leading-relaxed">
              {currentHskkPrompt.promptText}
            </p>
            <p className="text-[12px] text-on-surface-variant">{currentHskkPrompt.pinyinHint}</p>
            <p className="text-[11px] text-tertiary pt-1">考官提示：{currentHskkPrompt.tipsZh}</p>
            <div className="pt-1">
              <button
                type="button"
                onClick={() =>
                  handlePlaySample(currentHskkPrompt.promptText, `hskk_p_${currentHskkPrompt.id}`, false)
                }
                className="inline-flex items-center gap-1 min-h-[38px] px-3.5 rounded-full bg-surface-lowest border border-outline-variant text-on-surface font-headline text-[12px] font-bold cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px] text-primary" aria-hidden="true">
                  volume_up
                </span>
                <span>听考官播报题干</span>
              </button>
            </div>
          </div>

          {/* Record or Text Mock Submit */}
          <div className="space-y-2.5">
            <button
              type="button"
              disabled={isEvaluating}
              onClick={() =>
                void toggleRecording("hskk", async (audioBase64, mimeType) => {
                  await evaluateHskk({ audioBase64, mimeType });
                })
              }
              className={`w-full min-h-[48px] rounded-full font-headline text-[14px] font-bold flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98] stitch-transition disabled:opacity-55 ${
                isRecording && recordingContext === "hskk"
                  ? "bg-secondary text-on-secondary"
                  : "bg-primary text-on-primary shadow-sm"
              }`}
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                {isEvaluating
                  ? "progress_activity"
                  : isRecording && recordingContext === "hskk"
                  ? "stop_circle"
                  : "mic"}
              </span>
              <span>
                {isEvaluating
                  ? "HSKK AI 考官正在打分..."
                  : isRecording && recordingContext === "hskk"
                  ? "停止录音并提交评分"
                  : "开始模拟录音作答"}
              </span>
            </button>

            <div className="space-y-1.5">
              <textarea
                rows={2}
                value={hskkTextAnswer}
                onChange={(e) => setHskkTextAnswer(e.target.value)}
                placeholder="无麦模式：也可直接输入你的普通话作答或点下方填入范例体验评分..."
                className="w-full p-3 rounded-xl bg-surface-low border border-outline-variant text-[13px] text-on-surface focus:outline-none focus:border-primary"
              />
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setHskkTextAnswer(currentHskkPrompt.sampleAnswer)}
                  className="text-[12px] text-primary font-semibold underline underline-offset-4 min-h-[38px] cursor-pointer"
                >
                  填入高分范例试测
                </button>
                <button
                  type="button"
                  disabled={isEvaluating || !hskkTextAnswer.trim()}
                  onClick={() => void evaluateHskk({ spokenText: hskkTextAnswer })}
                  className="min-h-[40px] px-4 rounded-full bg-tertiary text-on-tertiary font-headline text-[12px] font-bold cursor-pointer disabled:opacity-45"
                >
                  提交文本评分
                </button>
              </div>
            </div>
          </div>

          {/* HSKK Official-Style Scorecard */}
          {hskkResult && (
            <div className="p-4 rounded-2xl bg-surface-low border border-outline-variant space-y-3">
              <div className="flex items-end justify-between">
                <div>
                  <p className="text-[12px] text-on-surface-variant">HSKK 预估成绩</p>
                  <p className="font-mono text-[30px] font-bold text-primary leading-none tabular-nums">
                    {hskkResult.totalScore}
                    <span className="text-[13px] font-normal text-on-surface-variant ml-1">
                      / 100 · {hskkResult.passStatus}
                    </span>
                  </p>
                </div>
                <div className="text-right font-mono text-[12px] text-on-surface-variant tabular-nums">
                  <p>发音 {hskkResult.pronunciationScore} · 声调 {hskkResult.toneScore}</p>
                  <p>流畅度 {hskkResult.fluencyScore}</p>
                </div>
              </div>
              <p className="text-[13px] text-on-surface leading-relaxed">{hskkResult.feedbackZh}</p>
              <p className="text-[12px] text-secondary font-semibold">
                建议重点纠音：{hskkResult.weakSounds.join(" · ")}
              </p>
              <div className="p-3 rounded-xl bg-surface-lowest border border-outline-variant/60 text-[12px] text-on-surface space-y-1">
                <p className="font-headline font-bold text-primary">高分示范表达：</p>
                <p className="leading-relaxed">{hskkResult.improvedSample}</p>
              </div>
            </div>
          )}
        </section>
      )}

      {/* SUB-TAB 4: FREE CHINESE PRONUNCIATION TOOL & CUSTOM TEXT ANALYZER */}
      {subTab === "tool" && (
        <section className="bg-surface-lowest rounded-2xl border border-outline-variant p-4 shadow-sm space-y-4">
          <div>
            <p className="text-[12px] text-on-surface-variant">
              免注册开放工具 · 自然流量获客页
            </p>
            <h2 className="font-headline text-[16px] font-bold text-on-surface mt-0.5">
              免费中文发音与声调拆解工具
            </h2>
          </div>

          {/* Sample Sentence Quick Picks */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {CHINESE_TOOL_SAMPLES.map((sample) => (
              <button
                key={sample.label}
                type="button"
                onClick={() => {
                  setToolText(sample.text);
                  void handleAnalyzeChineseTool(sample.text);
                }}
                className="min-h-[36px] px-3 rounded-xl bg-surface-low border border-outline-variant/70 text-on-surface font-headline text-[12px] font-bold whitespace-nowrap shrink-0 cursor-pointer"
              >
                {sample.label}
              </button>
            ))}
          </div>

          <div className="space-y-2">
            <textarea
              rows={2}
              value={toolText}
              onChange={(e) => setToolText(e.target.value)}
              placeholder="输入任意中文句子、绕口令或 HSKK 备考文本（Pro 解锁长文本自定义分析）..."
              className="w-full p-3 rounded-xl bg-surface-low border border-outline-variant text-[13px] text-on-surface focus:outline-none focus:border-primary"
            />
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={isAnalyzingTool}
                onClick={() => void handleAnalyzeChineseTool()}
                className="flex-1 min-h-[44px] rounded-full bg-primary text-on-primary font-headline text-[13px] font-bold cursor-pointer disabled:opacity-55"
              >
                {isAnalyzingTool ? "正在标注声调与难音..." : "一键标声调 & 拆解难音"}
              </button>
              <button
                type="button"
                onClick={() => handlePlaySample(toolText, "tool_slow", true)}
                className="min-h-[44px] px-3.5 rounded-full bg-surface-low border border-outline-variant text-on-surface font-headline text-[12px] font-bold cursor-pointer shrink-0"
              >
                慢读示范
              </button>
            </div>
          </div>

          {toolResult && (
            <div className="space-y-3 pt-2 border-t border-outline-variant/60">
              <div className="p-3 rounded-xl bg-primary-container text-on-primary-container space-y-1">
                <p className="font-mono text-[13px] font-bold leading-relaxed">
                  {toolResult.fullPhonetic}
                </p>
                <p className="text-[12px] leading-relaxed">{toolResult.overallTipZh}</p>
              </div>

              <div className="grid grid-cols-3 gap-1.5">
                {toolResult.units.map((u, i) => (
                  <div
                    key={`${u.unit}_${i}`}
                    className={`p-2 rounded-xl border text-center space-y-0.5 ${
                      u.difficulty === "tricky"
                        ? "bg-warning-soft/70 border-spark-gold/50"
                        : "bg-surface-low border-outline-variant/60"
                    }`}
                  >
                    <p className="font-headline text-[16px] font-bold text-on-surface">{u.unit}</p>
                    <p className="font-mono text-[11px] font-semibold text-primary">{u.phonetic}</p>
                    <p className="text-[10px] text-on-surface-variant">
                      {u.toneLabel}
                      {u.difficulty === "tricky" ? " · 易错" : ""}
                    </p>
                  </div>
                ))}
              </div>

              <button
                type="button"
                disabled={isEvaluating}
                onClick={() =>
                  void toggleRecording("tool", async (audioBase64, mimeType) => {
                    await evaluatePronunciation({
                      context: "tool",
                      targetText: toolText.trim(),
                      languageId: "zh",
                      audioBase64,
                      mimeType,
                      phonetic: toolResult.fullPhonetic,
                    });
                  })
                }
                className={`w-full min-h-[44px] rounded-full font-headline text-[13px] font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                  isRecording && recordingContext === "tool"
                    ? "bg-secondary text-on-secondary"
                    : "bg-tertiary text-on-tertiary"
                }`}
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  {isRecording && recordingContext === "tool" ? "stop_circle" : "mic"}
                </span>
                <span>
                  {isEvaluating
                    ? "正在逐字打分..."
                    : isRecording && recordingContext === "tool"
                    ? "停止录音并评测这句话"
                    : "录音评测这句话的声调与发音"}
                </span>
              </button>

              {toolAssessment && renderUnitBreakdown(toolAssessment)}
            </div>
          )}
        </section>
      )}

      {/* FREEMIUM PRICING BOTTOM SHEET MODAL (Monthly / Annual / Lifetime) */}
      {showPricingModal && (
        <div
          className="fixed inset-0 z-50 bg-on-surface/50 backdrop-blur-xs flex items-end justify-center"
          role="dialog"
          aria-modal="true"
          aria-label="升级 AI 发音教练 Pro 会员"
        >
          <div className="w-full max-w-[430px] max-h-[88vh] overflow-y-auto bg-surface-lowest rounded-t-3xl p-5 space-y-4 shadow-2xl">
            <div className="w-10 h-1 rounded-full bg-outline-variant mx-auto" />
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="font-headline text-[18px] font-bold text-on-surface">
                  升级 AI 发音教练 Pro
                </h2>
                <p className="text-[12px] text-on-surface-variant mt-0.5">
                  免费档每日限 5 次 · Pro 解锁 8 语种无限练、间隔复习、自定义文本与 HSKK 进阶分析
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowPricingModal(false)}
                aria-label="关闭弹窗"
                className="w-10 h-10 rounded-full bg-surface-low text-on-surface inline-flex items-center justify-center cursor-pointer shrink-0"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            <div className="space-y-2.5">
              {MEMBERSHIP_PLANS.map((plan) => {
                const selected = coachState.membershipPlan === plan.id;
                return (
                  <button
                    key={plan.id}
                    type="button"
                    onClick={() => {
                      onSelectPlan(plan.id);
                      setShowPricingModal(false);
                      setCoachError(null);
                    }}
                    className={`w-full text-left p-4 rounded-2xl border cursor-pointer stitch-transition space-y-1.5 ${
                      selected
                        ? "bg-primary-container border-primary"
                        : plan.id === "annual"
                        ? "bg-surface-low border-secondary/60"
                        : "bg-surface-lowest border-outline-variant"
                    }`}
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-headline text-[15px] font-bold text-on-surface">
                        {plan.nameZh}
                        {plan.badge ? (
                          <span className="text-[11px] font-semibold text-secondary ml-2">
                            {plan.badge}
                          </span>
                        ) : null}
                      </span>
                      <span className="font-mono text-[16px] font-bold text-primary tabular-nums">
                        {plan.priceLabel}
                      </span>
                    </div>
                    <p className="text-[12px] text-on-surface-variant">{plan.subLabel}</p>
                    <p className="text-[11px] text-on-surface-variant pt-1">
                      {plan.perks.join(" · ")}
                    </p>
                  </button>
                );
              })}
            </div>

            {isPro && (
              <button
                type="button"
                onClick={() => {
                  onSelectPlan("free");
                  setShowPricingModal(false);
                }}
                className="w-full min-h-[42px] rounded-full bg-surface-low text-on-surface-variant font-headline text-[12px] font-bold cursor-pointer"
              >
                切回免费档（体验每日 5 次限额）
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
