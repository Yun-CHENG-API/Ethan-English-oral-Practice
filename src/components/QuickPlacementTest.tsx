import { useEffect, useRef, useState } from "react";
import { PLACEMENT_TEST_PACKS } from "../data/placementTestPresets";
import { AudioRecorder, playSpeech } from "../lib/audio";
import type {
  PlacementAssessmentResult,
  TargetLanguage,
  VoiceName,
} from "../types/learning";

interface QuickPlacementTestProps {
  targetLanguage: TargetLanguage;
  grade: string;
  studyDuration: string;
  voiceName: VoiceName;
  onComplete: (result: PlacementAssessmentResult) => void;
  onCancel: () => void;
}

const TOTAL_SECONDS = 300; // Strict 5-minute maximum

export function QuickPlacementTest({
  targetLanguage,
  grade,
  studyDuration,
  voiceName,
  onComplete,
  onCancel,
}: QuickPlacementTestProps) {
  const pack = PLACEMENT_TEST_PACKS[targetLanguage] ?? PLACEMENT_TEST_PACKS.en;

  const [step, setStep] = useState<number>(1); // 1=Listening, 2=Reading, 3=Grammar, 4=Speaking, 5=Writing
  const [secondsLeft, setSecondsLeft] = useState<number>(TOTAL_SECONDS);
  const [listeningChoice, setListeningChoice] = useState<number | null>(null);
  const [readingChoice, setReadingChoice] = useState<number | null>(null);
  const [grammarChoices, setGrammarChoices] = useState<Record<string, number>>({});
  const [speakingAnswer, setSpeakingAnswer] = useState<string>("");
  const [writingAnswer, setWritingAnswer] = useState<string>("");

  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<PlacementAssessmentResult | null>(null);

  const recorderRef = useRef<AudioRecorder | null>(null);

  useEffect(() => {
    if (result) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [result]);

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const formattedClock = `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;

  const handlePlayListening = (slow = false) => {
    setIsPlayingAudio(true);
    void playSpeech({
      text: pack.listening.audioScript,
      voiceName,
      playbackRate: slow ? 0.82 : 1.0,
      onEnd: () => setIsPlayingAudio(false),
    });
  };

  const handleToggleMic = async () => {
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
            targetLanguage,
          }),
        });
        if (!res.ok) throw new Error("语音识别暂时不可用，请直接打字输入回答。");
        const data = (await res.json()) as { transcript?: string };
        if (data.transcript) {
          setSpeakingAnswer((prev) =>
            prev.trim() ? `${prev.trim()} ${data.transcript}` : data.transcript!
          );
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
      setErrorMsg("无法开启麦克风，可以直接用文字输入你的口语回答。");
    }
  };

  const handleSubmitAssessment = async () => {
    setErrorMsg(null);
    setIsEvaluating(true);

    const listeningCorrect = listeningChoice === pack.listening.answerIndex;
    const readingCorrect = readingChoice === pack.reading.answerIndex;
    const grammarCorrectCount = pack.grammar.filter(
      (q) => grammarChoices[q.id] === q.answerIndex
    ).length;

    const elapsed = Math.max(15, TOTAL_SECONDS - secondsLeft);

    try {
      const res = await fetch("/api/assessment/evaluate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetLanguage,
          grade,
          studyDuration,
          durationSeconds: elapsed,
          listeningCorrect,
          readingCorrect,
          grammarCorrectCount,
          grammarTotal: pack.grammar.length,
          speakingPrompt: pack.speakingPrompt.promptTarget,
          speakingResponse: speakingAnswer.trim(),
          writingPrompt: pack.writingPrompt.promptTarget,
          writingResponse: writingAnswer.trim(),
        }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || "水平评测生成失败，请重试。");
      }

      const data = (await res.json()) as PlacementAssessmentResult;
      setResult(data);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "测评提交失败，请重试。");
    } finally {
      setIsEvaluating(false);
    }
  };

  const canProceed =
    (step === 1 && listeningChoice !== null) ||
    (step === 2 && readingChoice !== null) ||
    (step === 3 && pack.grammar.every((q) => grammarChoices[q.id] !== undefined)) ||
    (step === 4 && speakingAnswer.trim().length >= 2) ||
    (step === 5 && writingAnswer.trim().length >= 2);

  if (result) {
    return (
      <section className="bg-surface-lowest rounded-xl border-2 border-primary p-4 shadow-md space-y-3.5 ios-enter">
        <div className="flex items-center justify-between gap-2">
          <div>
            <span className="font-label text-[11px] font-bold text-success block">
              ✓ 5 分钟 AI 定级完成 · 用时 {Math.floor(result.durationSeconds / 60)}分
              {result.durationSeconds % 60}秒
            </span>
            <h3 className="font-headline text-[18px] font-bold text-on-surface mt-0.5">
              定级结果：{result.levelLabel}
            </h3>
          </div>
          <span className="px-3 py-1 rounded-full bg-primary text-on-primary font-mono text-[16px] font-extrabold tabular-nums">
            {result.overallScore}分
          </span>
        </div>

        <div className="grid grid-cols-5 gap-1.5">
          {[
            { label: "口语", score: result.radarScores.speaking },
            { label: "听力", score: result.radarScores.listening },
            { label: "阅读", score: result.radarScores.reading },
            { label: "语法", score: result.radarScores.grammar },
            { label: "写作", score: result.radarScores.writing },
          ].map((d) => (
            <div
              key={d.label}
              className="rounded-lg bg-surface-low border border-outline-variant py-2 px-1 text-center"
            >
              <span className="font-mono text-[15px] font-bold text-primary block tabular-nums">
                {d.score}
              </span>
              <span className="font-label text-[11px] font-semibold text-on-surface-variant">
                {d.label}
              </span>
            </div>
          ))}
        </div>

        <div className="p-3 rounded-lg bg-success-soft text-success text-[12px] space-y-1">
          <p className="font-headline font-bold">亮点优势：{result.strengthZh}</p>
        </div>

        <div className="p-3 rounded-lg bg-surface-low border border-outline-variant text-[12px] text-on-surface space-y-1">
          <p>
            <span className="font-headline font-bold text-primary">下一步提升：</span>
            {result.nextFocusZh}
          </p>
          <p className="text-on-surface-variant">{result.parentNoteZh}</p>
        </div>

        <button
          type="button"
          onClick={() => onComplete(result)}
          className="w-full min-h-[44px] rounded-full bg-gradient-to-r from-primary to-tertiary text-on-primary font-headline text-[14px] font-bold shadow-sm cursor-pointer active:scale-[0.98] stitch-transition"
        >
          同步到学生档案与五维雷达图 (+30 XP)
        </button>
      </section>
    );
  }

  return (
    <section className="bg-surface-lowest rounded-xl border-2 border-primary p-4 shadow-md space-y-3.5 ios-enter">
      {/* Header + Live 5:00 Countdown */}
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <span className="font-label text-[11px] font-bold text-primary block">
            {pack.languageLabel} · 5 分钟快速定级自测
          </span>
          <h3 className="font-headline text-[16px] font-bold text-on-surface">
            第 {step} / 5 关：
            {step === 1
              ? "听力能力"
              : step === 2
              ? "阅读理解"
              : step === 3
              ? "语法掌握"
              : step === 4
              ? "口语表达"
              : "写作能力"}
          </h3>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span
            className={`px-2.5 py-1 rounded-full font-mono text-[12px] font-bold tabular-nums inline-flex items-center gap-1 ${
              secondsLeft <= 45
                ? "bg-error-container text-on-error-container"
                : "bg-primary-container text-on-primary-container"
            }`}
          >
            <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
              timer
            </span>
            {formattedClock}
          </span>
          <button
            type="button"
            onClick={onCancel}
            className="text-[12px] font-headline font-semibold text-on-surface-variant hover:text-on-surface cursor-pointer"
          >
            退出
          </button>
        </div>
      </div>

      {/* 5-Step Progress Dots */}
      <div className="grid grid-cols-5 gap-1.5">
        {[1, 2, 3, 4, 5].map((n) => (
          <div
            key={n}
            className={`h-1.5 rounded-full transition-all ${
              n <= step ? "bg-primary" : "bg-surface-high"
            }`}
          />
        ))}
      </div>

      {/* STEP 1: LISTENING */}
      {step === 1 && (
        <div className="space-y-3">
          <div className="p-3.5 rounded-xl bg-primary-container/50 border border-primary/30 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="font-headline text-[13px] font-bold text-on-surface">
                点击收听一段 10 秒小对话
              </p>
              <p className="text-[11px] text-on-surface-variant">可以重听或切换慢速</p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => handlePlayListening(false)}
                className="min-h-[38px] px-3 rounded-full bg-primary text-on-primary font-headline text-[12px] font-bold inline-flex items-center gap-1 cursor-pointer active:scale-95"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  {isPlayingAudio ? "graphic_eq" : "volume_up"}
                </span>
                <span>播放</span>
              </button>
              <button
                type="button"
                onClick={() => handlePlayListening(true)}
                className="min-h-[38px] px-2.5 rounded-full bg-surface-lowest border border-outline-variant text-on-surface font-headline text-[12px] font-bold cursor-pointer active:scale-95"
              >
                慢速
              </button>
            </div>
          </div>

          <p className="font-headline text-[14px] font-bold text-on-surface">
            {pack.listening.questionZh}
          </p>
          <div className="space-y-2">
            {pack.listening.options.map((opt, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setListeningChoice(idx)}
                className={`w-full text-left min-h-[42px] px-3.5 py-2 rounded-lg border font-headline text-[13px] font-semibold cursor-pointer stitch-transition ${
                  listeningChoice === idx
                    ? "bg-primary-container border-2 border-primary text-on-primary-container"
                    : "bg-surface-low border-outline-variant text-on-surface"
                }`}
              >
                {opt}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* STEP 2: READING */}
      {step === 2 && (
        <div className="space-y-3">
          <div className="p-3.5 rounded-xl bg-surface-low border border-outline-variant">
            <p className="font-body text-[14px] leading-relaxed text-on-surface">
              {pack.reading.passage}
            </p>
          </div>
          <p className="font-headline text-[14px] font-bold text-on-surface">
            {pack.reading.questionZh}
          </p>
          <div className="space-y-2">
            {pack.reading.options.map((opt, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setReadingChoice(idx)}
                className={`w-full text-left min-h-[42px] px-3.5 py-2 rounded-lg border font-headline text-[13px] font-semibold cursor-pointer stitch-transition ${
                  readingChoice === idx
                    ? "bg-primary-container border-2 border-primary text-on-primary-container"
                    : "bg-surface-low border-outline-variant text-on-surface"
                }`}
              >
                {opt}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* STEP 3: GRAMMAR */}
      {step === 3 && (
        <div className="space-y-3">
          {pack.grammar.map((q, qIdx) => (
            <div
              key={q.id}
              className="p-3 rounded-xl bg-surface-low border border-outline-variant space-y-2"
            >
              <p className="text-[11px] font-semibold text-on-surface-variant">
                题 {qIdx + 1} · {q.questionZh}
              </p>
              <p className="font-headline text-[14px] font-bold text-on-surface">
                {q.promptTarget}
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                {q.options.map((opt, optIdx) => (
                  <button
                    key={optIdx}
                    type="button"
                    onClick={() => setGrammarChoices((prev) => ({ ...prev, [q.id]: optIdx }))}
                    className={`min-h-[38px] px-3 rounded-lg border font-headline text-[13px] font-semibold cursor-pointer stitch-transition ${
                      grammarChoices[q.id] === optIdx
                        ? "bg-primary-container border-2 border-primary text-on-primary-container"
                        : "bg-surface-lowest border-outline-variant text-on-surface"
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* STEP 4: SPEAKING */}
      {step === 4 && (
        <div className="space-y-3">
          <div className="p-3 rounded-xl bg-tertiary-container/60 text-on-tertiary-container space-y-1">
            <p className="text-[12px] font-semibold">{pack.speakingPrompt.instructionZh}</p>
            <p className="font-headline text-[14px] font-bold">{pack.speakingPrompt.promptTarget}</p>
          </div>

          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setSpeakingAnswer(pack.speakingPrompt.starterHint)}
              className="text-[11px] font-headline font-bold text-primary cursor-pointer"
            >
              参考句型开头
            </button>
            <button
              type="button"
              disabled={isTranscribing}
              onClick={() => void handleToggleMic()}
              className={`inline-flex items-center gap-1 min-h-[34px] px-3.5 rounded-full font-headline text-[12px] font-bold cursor-pointer active:scale-95 stitch-transition ${
                isRecording
                  ? "bg-error text-on-error animate-pulse"
                  : "bg-primary text-on-primary"
              }`}
            >
              <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                {isRecording ? "stop" : "mic"}
              </span>
              <span>{isRecording ? "停止录音" : isTranscribing ? "转写中..." : "按此语音回答"}</span>
            </button>
          </div>

          <textarea
            rows={2}
            value={speakingAnswer}
            onChange={(e) => setSpeakingAnswer(e.target.value)}
            placeholder={pack.speakingPrompt.starterHint}
            className="w-full rounded-xl bg-surface-low border border-outline-variant p-3 text-[14px] text-on-surface focus:outline-none focus:border-primary"
          />
        </div>
      )}

      {/* STEP 5: WRITING */}
      {step === 5 && (
        <div className="space-y-3">
          <div className="p-3 rounded-xl bg-tertiary-container/60 text-on-tertiary-container space-y-1">
            <p className="text-[12px] font-semibold">{pack.writingPrompt.instructionZh}</p>
            <p className="font-headline text-[14px] font-bold">{pack.writingPrompt.promptTarget}</p>
          </div>

          <textarea
            rows={3}
            value={writingAnswer}
            onChange={(e) => setWritingAnswer(e.target.value)}
            placeholder={pack.writingPrompt.starterHint}
            className="w-full rounded-xl bg-surface-low border border-outline-variant p-3 text-[14px] text-on-surface focus:outline-none focus:border-primary"
          />
        </div>
      )}

      {errorMsg && (
        <p className="text-[12px] px-3 py-2 rounded-lg bg-error-container text-on-error-container">
          {errorMsg}
        </p>
      )}

      {/* Footer Nav */}
      <div className="flex items-center justify-between gap-2 pt-1">
        {step > 1 ? (
          <button
            type="button"
            onClick={() => setStep((s) => s - 1)}
            className="min-h-[42px] px-4 rounded-full bg-surface-low border border-outline-variant text-on-surface font-headline text-[13px] font-bold cursor-pointer"
          >
            上一关
          </button>
        ) : (
          <span className="text-[11px] text-on-surface-variant">全程控制在 5 分钟内</span>
        )}

        {step < 5 ? (
          <button
            type="button"
            disabled={!canProceed}
            onClick={() => setStep((s) => s + 1)}
            className="min-h-[42px] px-5 rounded-full bg-primary text-on-primary font-headline text-[13px] font-bold shadow-sm cursor-pointer active:scale-95 disabled:opacity-45"
          >
            下一关 →
          </button>
        ) : (
          <button
            type="button"
            disabled={isEvaluating || !canProceed}
            onClick={() => void handleSubmitAssessment()}
            className="min-h-[42px] px-5 rounded-full bg-gradient-to-r from-secondary to-primary text-on-primary font-headline text-[13px] font-bold shadow-sm cursor-pointer active:scale-95 disabled:opacity-45"
          >
            {isEvaluating ? "AI 生成定级报告中..." : "提交并生成能力雷达图"}
          </button>
        )}
      </div>
    </section>
  );
}
