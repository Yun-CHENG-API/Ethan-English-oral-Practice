import { useEffect, useRef, useState } from "react";
import {
  DIFFICULTY_OPTIONS,
  GOAL_TRACK_OPTIONS,
  LANGUAGE_OPTIONS,
  PERSONALITY_OPTIONS,
} from "../data/presets";
import { playSpeech, stopActiveAudio } from "../lib/audio";
import type {
  ChatTurn,
  Companion,
  OralDiagnosis,
  SpeakingScaffolds,
  TextbookPack,
  UnifiedSettings,
} from "../types/learning";
import { CompanionAvatar } from "./CompanionAvatar";

interface SpeakingStudioProps {
  settings: UnifiedSettings;
  companion: Companion;
  textbookPacks: TextbookPack[];
  activeTextbook: TextbookPack;
  onSelectTextbook: (id: string) => void;
  onAddTextbook: (pack: TextbookPack) => void;
  onRecordSpeaking: (utterance: string, diagnosis: OralDiagnosis, textbookId: string) => void;
  onUpdateSettings: (patch: Partial<UnifiedSettings>) => void;
  onGoToReading: () => void;
  onOpenDialectBreak: () => void;
}

function getInitialScaffolds(pack: TextbookPack): SpeakingScaffolds {
  const firstMission = pack.missions[0];
  return {
    keywords: pack.vocabulary.slice(0, 4).map((v) => v.word),
    sentenceFrame: pack.grammarPatterns[0]?.example || "I think we should ___ because ___.",
    modelAnswer:
      firstMission?.hintEn || "I want to prepare fruit salad because it is delicious!",
    modelAnswerZh: firstMission?.titleZh || "用课本新词直接回应伙伴",
  };
}

export function SpeakingStudio({
  settings,
  companion,
  textbookPacks,
  activeTextbook,
  onSelectTextbook,
  onAddTextbook,
  onRecordSpeaking,
  onUpdateSettings,
  onGoToReading,
  onOpenDialectBreak,
}: SpeakingStudioProps) {
  const [turns, setTurns] = useState<ChatTurn[]>([
    {
      id: `init_${activeTextbook.id}`,
      role: "assistant",
      text: activeTextbook.openingLine,
      zh: activeTextbook.openingLineZh,
    },
  ]);
  const [scaffolds, setScaffolds] = useState<SpeakingScaffolds>(() =>
    getInitialScaffolds(activeTextbook)
  );
  const [latestDiagnosis, setLatestDiagnosis] = useState<OralDiagnosis | null>(null);
  const [draft, setDraft] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [isSpeakingAudio, setIsSpeakingAudio] = useState(false);
  const [activeAudioText, setActiveAudioText] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [sessionTurnsCount, setSessionTurnsCount] = useState(0);

  // iOS Screen 6: Camera Viewfinder Textbook Snap Modal state
  const [showSnapModal, setShowSnapModal] = useState(false);
  const [flashOn, setFlashOn] = useState(false);
  const [snapPreview, setSnapPreview] = useState<string | null>(null);
  const [snapBase64, setSnapBase64] = useState<string | null>(null);
  const [snapMime, setSnapMime] = useState("image/jpeg");
  const [snapNotes, setSnapNotes] = useState("");
  const [isScanning, setIsScanning] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [scannedPack, setScannedPack] = useState<TextbookPack | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const personalityMeta =
    PERSONALITY_OPTIONS.find((p) => p.id === companion.personality) ?? PERSONALITY_OPTIONS[0];
  const goalMeta =
    GOAL_TRACK_OPTIONS.find((g) => g.id === settings.goalTrack) ?? GOAL_TRACK_OPTIONS[0];
  const diffMeta =
    DIFFICULTY_OPTIONS.find((d) => d.id === settings.difficultyLevel) ?? DIFFICULTY_OPTIONS[1];
  const langMeta =
    LANGUAGE_OPTIONS.find((l) => l.id === settings.targetLanguage) ?? LANGUAGE_OPTIONS[0];

  useEffect(() => {
    stopActiveAudio();
    setTurns([
      {
        id: `init_${activeTextbook.id}`,
        role: "assistant",
        text: activeTextbook.openingLine,
        zh: activeTextbook.openingLineZh,
      },
    ]);
    setScaffolds(getInitialScaffolds(activeTextbook));
    setLatestDiagnosis(null);
    setStatusError(null);
  }, [activeTextbook.id]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [turns, isSending]);

  const speakOut = async (text: string) => {
    setStatusError(null);
    setActiveAudioText(text);
    const res = await playSpeech({
      text,
      voiceName: companion.voiceName,
      style: personalityMeta.voiceStyle,
      playbackRate: settings.slowSpeech ? 0.84 : 1.0,
      onStart: () => setIsSpeakingAudio(true),
      onEnd: () => {
        setIsSpeakingAudio(false);
        setActiveAudioText(null);
      },
    });
    if (!res.ok && res.error) {
      setActiveAudioText(null);
      setStatusError(`语音播放提示：${res.error}`);
    }
  };

  const sendToCompanion = async (text: string, isStuckHelp = false) => {
    const cleaned = text.trim();
    if (!isStuckHelp && !cleaned) return;
    if (isSending) return;

    setStatusError(null);
    setIsSending(true);
    if (!isStuckHelp) setDraft("");

    const nextHistory: ChatTurn[] = isStuckHelp
      ? turns
      : [...turns, { id: `u_${Date.now()}`, role: "user", text: cleaned }];
    setTurns(nextHistory);

    try {
      const pendingMissions = activeTextbook.missions
        .filter((m) => !m.completed)
        .map((m) => ({ id: m.id, titleZh: m.titleZh, targetPhrase: m.targetPhrase }));

      const res = await fetch("/api/speak/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userMessage: cleaned,
          isStuckHelp,
          history: nextHistory.map((t) => ({ role: t.role, text: t.text })),
          companion: {
            name: companion.name,
            personality: companion.personality,
            catchphrase: companion.catchphrase,
          },
          targetLanguage: settings.targetLanguage,
          goalTrack: settings.goalTrack,
          difficultyLevel: settings.difficultyLevel,
          sceneTitle: `${activeTextbook.unitTitle} — ${activeTextbook.sceneSummary}`,
          targetVocab: activeTextbook.vocabulary.map((v) => v.word),
          targetPatterns: activeTextbook.grammarPatterns.map((g) => g.pattern),
          pendingMissions,
        }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || "AI 对话服务暂时不可用，请重试");
      }

      const data = (await res.json()) as {
        replyText: string;
        replyZh: string;
        scaffolds: SpeakingScaffolds;
        diagnosis: OralDiagnosis;
      };

      const assistantTurn: ChatTurn = {
        id: `a_${Date.now()}`,
        role: "assistant",
        text: data.replyText,
        zh: data.replyZh,
        diagnosis: isStuckHelp ? undefined : data.diagnosis,
      };
      setTurns((prev) => [...prev, assistantTurn]);
      if (data.scaffolds) setScaffolds(data.scaffolds);
      if (!isStuckHelp && data.diagnosis) {
        setLatestDiagnosis(data.diagnosis);
        onRecordSpeaking(cleaned, data.diagnosis, activeTextbook.id);
        setSessionTurnsCount((c) => c + 1);
      }

      void speakOut(data.replyText);
    } catch (err) {
      setStatusError(err instanceof Error ? err.message : "发送失败，请重试");
    } finally {
      setIsSending(false);
    }
  };

  const toggleRecording = async () => {
    setStatusError(null);
    if (isRecording) {
      mediaRecorderRef.current?.stop();
      setIsRecording(false);
      return;
    }

    stopActiveAudio();
    if (!navigator.mediaDevices?.getUserMedia) {
      setStatusError("当前浏览器不支持麦克风录音，可直接点下方脚手架或输入文字练习。");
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

        setIsTranscribing(true);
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
            const errData = await res.json().catch(() => ({}));
            throw new Error(errData.error || "语音识别失败，请重试");
          }
          const data = (await res.json()) as { transcript: string };
          if (data.transcript) {
            await sendToCompanion(data.transcript, false);
          } else {
            setStatusError("没听清刚才那句话，请靠近麦克风再试一次。");
          }
        } catch (err) {
          setStatusError(err instanceof Error ? err.message : "语音识别失败");
        } finally {
          setIsTranscribing(false);
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
    } catch {
      setStatusError("无法访问麦克风，请检查权限或使用下方的开口脚手架练习。");
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setScanError("请选择清晰的课本照片（JPG/PNG）。");
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setScanError("图片超过 8MB，请换一张轻一点的照片。");
      return;
    }
    setScanError(null);
    setScannedPack(null);
    setSnapMime(file.type);
    const reader = new FileReader();
    reader.onloadend = () => {
      const dataUrl = String(reader.result || "");
      setSnapPreview(dataUrl);
      setSnapBase64(dataUrl.split(",")[1] || null);
    };
    reader.readAsDataURL(file);
  };

  const handleScanTextbook = async () => {
    if (!snapBase64 && !snapNotes.trim()) {
      setScanError("请先拍照/上传一页课本照片，或输入本课核心词句。");
      return;
    }
    setScanError(null);
    setIsScanning(true);
    try {
      const res = await fetch("/api/textbook/scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageBase64: snapBase64 || undefined,
          mimeType: snapMime,
          noteText: snapNotes.trim() || undefined,
          targetLanguage: settings.targetLanguage,
          goalTrack: settings.goalTrack,
        }),
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || "课本识别失败，请重试");
      }
      const result = (await res.json()) as Omit<
        TextbookPack,
        "id" | "sourceLabel" | "targetLanguage" | "createdAt"
      >;
      const newPack: TextbookPack = {
        ...result,
        id: `tb_${Date.now()}`,
        sourceLabel: snapBase64 ? "拍照课本识别" : "家长输入课本词句",
        targetLanguage: settings.targetLanguage,
        createdAt: new Date().toISOString().slice(0, 10),
      };
      setScannedPack(newPack);
    } catch (err) {
      setScanError(err instanceof Error ? err.message : "课本解析出错，请重试");
    } finally {
      setIsScanning(false);
    }
  };

  const confirmScannedPack = () => {
    if (!scannedPack) return;
    onAddTextbook(scannedPack);
    setShowSnapModal(false);
    setSnapPreview(null);
    setSnapBase64(null);
    setSnapNotes("");
    setScannedPack(null);
  };

  const resetSnapModal = () => {
    setSnapPreview(null);
    setSnapBase64(null);
    setSnapNotes("");
    setScannedPack(null);
    setScanError(null);
  };

  const completedMissionsCount = activeTextbook.missions.filter((m) => m.completed).length;
  const allMissionsDone =
    activeTextbook.missions.length > 0 && completedMissionsCount === activeTextbook.missions.length;

  return (
    <div className="space-y-4">
      {/* iOS Top Context Card */}
      <section
        aria-label="当前课本单元"
        className="bg-surface-lowest rounded-xl border border-outline-variant p-4 shadow-sm space-y-3"
      >
        <div className="space-y-1">
          <p className="font-label text-[12px] font-semibold text-on-surface-variant">
            {langMeta.label} · {goalMeta.title.replace("计划", "").replace("冲刺", "").replace("突破", "")} · {diffMeta.label}
          </p>
          <h1 className="font-headline text-[20px] font-bold text-on-surface leading-snug">
            {activeTextbook.unitTitle}
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <select
            aria-label="切换课本单元"
            value={activeTextbook.id}
            onChange={(e) => onSelectTextbook(e.target.value)}
            className="flex-1 min-w-0 min-h-[44px] pl-3.5 pr-7 py-2 rounded-full bg-surface-low border border-outline-variant text-on-surface font-headline text-[12px] font-bold focus:outline-none focus:border-primary truncate"
          >
            {textbookPacks.map((tb) => (
              <option key={tb.id} value={tb.id}>
                {tb.unitTitle}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setShowSnapModal(true)}
            className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded-full bg-secondary text-on-secondary font-headline text-[12px] font-bold shadow-sm active:scale-[0.96] stitch-transition shrink-0 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              photo_camera
            </span>
            <span>拍课本</span>
          </button>
        </div>
      </section>

      {/* iOS Companion Dialogue Stage */}
      <section
        aria-label="AI伙伴对话舞台"
        className="bg-surface-lowest rounded-xl border border-outline-variant shadow-sm overflow-hidden"
      >
        {/* Companion Compact Header */}
        <div className="p-3.5 border-b border-outline-variant bg-surface-low flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <CompanionAvatar companion={companion} size="sm" speaking={isSpeakingAudio} />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h2 className="font-headline text-[15px] font-bold text-on-surface truncate">
                  {companion.name}
                </h2>
                <span className="w-2 h-2 rounded-full bg-success shrink-0" />
              </div>
              <p className="font-label text-[12px] text-on-surface-variant truncate">
                {isRecording
                  ? "正在听你开口说..."
                  : isSpeakingAudio
                  ? "正在播报语音..."
                  : `${personalityMeta.label} · 在线陪练`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              aria-pressed={settings.slowSpeech}
              onClick={() => onUpdateSettings({ slowSpeech: !settings.slowSpeech })}
              className={`min-h-[38px] px-2.5 py-1 rounded-full border font-headline text-[12px] font-bold active:scale-[0.96] stitch-transition cursor-pointer ${
                settings.slowSpeech
                  ? "bg-primary-container text-on-primary-container border-primary"
                  : "bg-surface-lowest text-on-surface border-outline-variant"
              }`}
            >
              {settings.slowSpeech ? "0.8x" : "1.0x"}
            </button>
            <button
              type="button"
              aria-pressed={settings.showChineseHelper}
              onClick={() =>
                onUpdateSettings({ showChineseHelper: !settings.showChineseHelper })
              }
              className={`min-h-[38px] px-2.5 py-1 rounded-full font-headline text-[12px] font-bold active:scale-[0.96] stitch-transition cursor-pointer ${
                settings.showChineseHelper
                  ? "bg-primary-container text-on-primary-container"
                  : "bg-surface-lowest border border-outline-variant text-on-surface-variant"
              }`}
            >
              {settings.showChineseHelper ? "中:开" : "中:关"}
            </button>
          </div>
        </div>

        {/* Chat Stream */}
        <div className="p-3.5 space-y-3.5 max-h-[330px] overflow-y-auto bg-surface-lowest">
          {turns.map((turn) => {
            const isUser = turn.role === "user";
            const isPlayingThis = isSpeakingAudio && activeAudioText === turn.text;
            if (isUser) {
              return (
                <div key={turn.id} className="flex items-start justify-end ios-enter">
                  <div className="max-w-[85%] bg-primary text-on-primary rounded-xl rounded-tr-sm p-3.5 shadow-sm">
                    <p className="font-headline text-[14px] leading-relaxed font-semibold">
                      {turn.text}
                    </p>
                  </div>
                </div>
              );
            }
            return (
              <div key={turn.id} className="flex items-start gap-2.5 ios-enter">
                <CompanionAvatar
                  companion={companion}
                  size="xs"
                  shape="circle"
                  speaking={isPlayingThis}
                  className="mt-1 !w-8 !h-8"
                />
                <div className="flex-1 min-w-0 bg-surface-low rounded-xl rounded-tl-sm border border-outline-variant p-3.5 space-y-1.5">
                  <p className="font-headline text-[14px] leading-relaxed text-on-surface font-semibold">
                    {turn.text}
                  </p>
                  {settings.showChineseHelper && turn.zh && (
                    <p className="font-label text-[12px] text-on-surface-variant leading-relaxed">
                      {turn.zh}
                    </p>
                  )}
                  <button
                    type="button"
                    onClick={() => void speakOut(turn.text)}
                    className="inline-flex items-center gap-1 min-h-[34px] px-3 py-1 rounded-full bg-surface-lowest border border-outline-variant text-primary font-headline text-[12px] font-bold active:scale-[0.96] stitch-transition cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                      {isPlayingThis ? "graphic_eq" : "volume_up"}
                    </span>
                    <span>{isPlayingThis ? "播放中" : "再听一遍"}</span>
                  </button>
                </div>
              </div>
            );
          })}

          {(isSending || isTranscribing) && (
            <div className="flex items-center gap-2 text-[12px] text-on-surface-variant pl-1">
              <span className="material-symbols-outlined text-[16px] text-primary animate-spin" aria-hidden="true">
                progress_activity
              </span>
              <span>
                {isTranscribing ? "正在识别语音..." : `${companion.name} 正在思考回应...`}
              </span>
            </div>
          )}
          <div ref={chatEndRef} />
        </div>

        {/* Dashed Anti-Dead-Air Speaking Scaffolds */}
        <div className="mx-3.5 mb-3.5 p-3.5 rounded-xl border-2 border-dashed border-outline-variant bg-surface-low space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="font-headline text-[14px] font-bold text-on-surface inline-flex items-center gap-1.5">
              <span className="material-symbols-outlined text-[18px] text-primary" aria-hidden="true">
                lightbulb
              </span>
              防冷场开口脚手架
            </span>
            <button
              type="button"
              disabled={isSending}
              onClick={() => void sendToCompanion("", true)}
              className="min-h-[34px] px-3 py-1 rounded-full bg-secondary-container text-secondary font-headline text-[12px] font-bold active:scale-[0.96] stitch-transition cursor-pointer shrink-0 disabled:opacity-50"
            >
              换简单问法
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {scaffolds.keywords.map((kw) => (
              <button
                key={kw}
                type="button"
                onClick={() => {
                  setDraft((prev) => (prev ? `${prev} ${kw}` : kw));
                  inputRef.current?.focus();
                }}
                className="min-h-[36px] px-3 py-1 rounded-full bg-surface-lowest border border-outline-variant text-primary font-headline text-[12px] font-bold active:scale-[0.96] stitch-transition cursor-pointer"
              >
                + {kw}
              </button>
            ))}
          </div>

          <div className="p-3 rounded-lg bg-surface-lowest border border-outline-variant space-y-2">
            <p className="font-headline text-[13px] text-on-surface leading-snug font-semibold">
              {scaffolds.modelAnswer}
            </p>
            <p className="text-[11px] text-on-surface-variant">
              句型：{scaffolds.sentenceFrame}
            </p>
            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              <button
                type="button"
                onClick={() => {
                  setDraft(scaffolds.sentenceFrame.replace(/___/g, "").trim());
                  inputRef.current?.focus();
                }}
                className="min-h-[36px] px-3 py-1 rounded-full bg-primary-container text-on-primary-container font-headline text-[12px] font-bold active:scale-[0.96] stitch-transition cursor-pointer"
              >
                填入句型
              </button>
              <button
                type="button"
                onClick={() => void speakOut(scaffolds.modelAnswer)}
                className="min-h-[36px] px-3 py-1 rounded-full bg-surface-low border border-outline-variant text-on-surface font-headline text-[12px] font-bold active:scale-[0.96] stitch-transition cursor-pointer"
              >
                听示范
              </button>
              <button
                type="button"
                disabled={isSending}
                onClick={() => void sendToCompanion(scaffolds.modelAnswer, false)}
                className="min-h-[36px] px-3 py-1 rounded-full bg-tertiary text-on-tertiary font-headline text-[12px] font-bold active:scale-[0.96] stitch-transition cursor-pointer disabled:opacity-50"
              >
                照这样说
              </button>
            </div>
          </div>
        </div>

        {statusError && (
          <div className="mx-3.5 mb-3 text-[12px] px-3 py-2 rounded-lg bg-error-container text-on-error-container font-medium">
            {statusError}
          </div>
        )}

        {/* iOS Voice & Text Input Bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendToCompanion(draft, false);
          }}
          className="p-3 border-t border-outline-variant bg-surface-lowest flex items-center gap-2"
        >
          <button
            type="button"
            onClick={() => void toggleRecording()}
            disabled={isSending || isTranscribing}
            className={`inline-flex items-center justify-center gap-1 min-h-[44px] px-3.5 py-2 rounded-full font-headline text-[12px] font-bold shadow-sm active:scale-[0.96] stitch-transition shrink-0 cursor-pointer disabled:opacity-50 ${
              isRecording ? "bg-error text-on-primary" : "bg-secondary text-on-secondary"
            }`}
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              {isRecording ? "stop_circle" : "mic"}
            </span>
            <span>{isRecording ? "停止" : "开口说"}</span>
          </button>

          <input
            ref={inputRef}
            type="text"
            aria-label="输入英语回复"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="点左边说，或打字..."
            className="flex-1 min-w-0 min-h-[44px] px-3.5 py-2 rounded-full bg-surface-low border border-outline-variant text-on-surface font-body text-[14px] focus:outline-none focus:border-primary"
          />

          <button
            type="submit"
            disabled={isSending || !draft.trim()}
            className="min-h-[44px] px-4 py-2 rounded-full bg-primary text-on-primary font-headline text-[12px] font-bold shrink-0 active:scale-[0.96] stitch-transition cursor-pointer disabled:opacity-45"
          >
            发送
          </button>
        </form>
      </section>

      {/* iOS Compact Real-Time Oral Diagnosis Card */}
      <article className="bg-surface-lowest rounded-xl border border-outline-variant p-4 shadow-sm space-y-3">
        <header className="flex items-center justify-between gap-2 pb-2 border-b border-outline-variant">
          <h2 className="font-headline text-[16px] font-bold text-on-surface">实时口语诊断卡</h2>
          {latestDiagnosis ? (
            <span className="px-2.5 py-1 rounded-full bg-spark-gold-soft text-secondary font-mono text-[13px] font-bold tabular-nums">
              {latestDiagnosis.stars}/5 ★
            </span>
          ) : (
            <span className="font-label text-[12px] text-on-surface-variant">开口后自动生成</span>
          )}
        </header>

        {!latestDiagnosis ? (
          <div className="space-y-2 text-[13px]">
            <div className="p-3 rounded-lg bg-success-soft space-y-0.5">
              <span className="font-headline text-[12px] font-bold text-success block">
                三明治温和纠错
              </span>
              <p className="text-on-surface">
                开口说一句后，立即生成：亮点表扬 + 语法与发音重音提醒 + 一键跟读地道升级句。
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-2.5 ios-enter">
            <div className="p-3 rounded-lg bg-success-soft space-y-0.5">
              <span className="font-headline text-[12px] font-bold text-success block">
                亮点表扬
              </span>
              <p className="text-[13px] text-on-surface leading-relaxed">
                {latestDiagnosis.praiseZh}
              </p>
            </div>

            <div className="p-3 rounded-lg bg-surface-low border border-outline-variant space-y-1">
              <span className="font-headline text-[12px] font-bold text-primary block">
                语法优化 · 发音提醒
              </span>
              <p className="font-headline text-[13px] font-bold text-primary">
                {latestDiagnosis.correctedSentence}
              </p>
              <p className="text-[12px] text-on-surface leading-relaxed">
                {latestDiagnosis.grammarTipZh} {latestDiagnosis.pronunciationTipZh}
              </p>
            </div>

            <div className="p-3 rounded-lg bg-primary-container flex items-center justify-between gap-2.5">
              <div className="min-w-0">
                <span className="font-label text-[11px] font-bold text-primary block">
                  地道升级表达
                </span>
                <p className="font-headline text-[13px] text-on-primary-container font-bold">
                  “{latestDiagnosis.nativeUpgrade}”
                </p>
              </div>
              <button
                type="button"
                onClick={() => void speakOut(latestDiagnosis.nativeUpgrade)}
                className="w-10 h-10 rounded-full bg-surface-lowest text-primary inline-flex items-center justify-center shrink-0 shadow-xs active:scale-95 stitch-transition cursor-pointer"
                aria-label="听并跟读"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  volume_up
                </span>
              </button>
            </div>
          </div>
        )}
      </article>

      {/* iOS Textbook Speaking Missions Card */}
      <article className="bg-surface-lowest rounded-xl border border-outline-variant p-4 shadow-sm space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-headline text-[16px] font-bold text-on-surface">
            课本实战任务（{completedMissionsCount}/{activeTextbook.missions.length}）
          </h2>
          <span className="font-mono text-[13px] font-bold text-tertiary tabular-nums">
            +45 XP
          </span>
        </div>

        <ul className="space-y-2">
          {activeTextbook.missions.map((mission) => (
            <li
              key={mission.id}
              className={`flex items-start gap-2.5 p-2.5 rounded-lg ${
                mission.completed
                  ? "bg-success-soft"
                  : "bg-surface-low border border-outline-variant"
              }`}
            >
              <span
                className={`material-symbols-outlined text-[18px] shrink-0 mt-0.5 ${
                  mission.completed ? "ms-filled text-success" : "text-outline"
                }`}
                aria-hidden="true"
              >
                {mission.completed ? "check_circle" : "radio_button_unchecked"}
              </span>
              <div className="min-w-0">
                <span className="text-[13px] font-semibold text-on-surface block">
                  {mission.titleZh}
                </span>
                <span className="text-[11px] font-mono text-primary">{mission.targetPhrase}</span>
              </div>
            </li>
          ))}
        </ul>

        {/* Core Words Horizontal Scroll */}
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {activeTextbook.vocabulary.map((v) => (
            <button
              key={v.word}
              type="button"
              onClick={() => void speakOut(v.word)}
              className="inline-flex items-center gap-1 min-h-[36px] px-3 py-1 rounded-full bg-surface-low border border-outline-variant text-on-surface font-headline text-[12px] font-bold shrink-0 active:scale-[0.96] stitch-transition cursor-pointer"
            >
              <span className="material-symbols-outlined text-[15px] text-primary" aria-hidden="true">
                volume_up
              </span>
              <span>{v.word}</span>
            </button>
          ))}
        </div>

        {(allMissionsDone || sessionTurnsCount >= 2) && (
          <button
            type="button"
            onClick={onGoToReading}
            className="w-full flex items-center justify-between p-3 rounded-xl bg-primary-container text-on-primary-container font-headline text-[13px] font-bold active:scale-[0.98] stitch-transition cursor-pointer"
          >
            <span className="inline-flex items-center gap-2">
              <span className="material-symbols-outlined text-[18px] text-primary" aria-hidden="true">
                auto_stories
              </span>
              把今天新词变成专属微故事读一读
            </span>
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              chevron_right
            </span>
          </button>
        )}

        {settings.dialectBreakEnabled && (
          <button
            type="button"
            onClick={onOpenDialectBreak}
            className="w-full flex items-center justify-between p-3 rounded-xl bg-spark-gold-soft border border-outline-variant active:scale-[0.98] stitch-transition cursor-pointer"
          >
            <span className="inline-flex items-center gap-2 font-headline text-[13px] font-bold text-on-surface">
              <span className="material-symbols-outlined text-[18px] text-spark-gold" aria-hidden="true">
                sports_esports
              </span>
              课间放松 2 分钟 · 家乡话小游戏
            </span>
            <span className="material-symbols-outlined text-[18px] text-on-surface-variant" aria-hidden="true">
              chevron_right
            </span>
          </button>
        )}
      </article>

      {/* Stitch iOS Screen 6: Camera Viewfinder Textbook Snap Full-Screen Mobile Overlay */}
      {showSnapModal && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex justify-center"
          role="dialog"
          aria-modal="true"
          aria-label="拍课本变实战"
        >
          <div className="w-full max-w-[430px] h-full overflow-y-auto bg-inverse-surface text-inverse-on-surface flex flex-col justify-between">
            <header className="px-4 pt-3 pb-2 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowSnapModal(false);
                  resetSnapModal();
                }}
                className="inline-flex items-center gap-1 min-h-[42px] px-3 rounded-full bg-surface-lowest text-on-surface font-headline text-[12px] font-bold active:scale-[0.96] stitch-transition cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  close
                </span>
                <span>取消</span>
              </button>
              <span className="font-headline text-[16px] font-bold text-inverse-on-surface">
                拍课本变实战
              </span>
              <button
                type="button"
                aria-label="切换闪光灯"
                onClick={() => setFlashOn((f) => !f)}
                className={`w-11 h-11 rounded-full inline-flex items-center justify-center active:scale-[0.95] stitch-transition cursor-pointer ${
                  flashOn
                    ? "bg-spark-gold-soft text-spark-gold"
                    : "bg-surface-lowest text-on-surface"
                }`}
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  {flashOn ? "flash_on" : "flash_off"}
                </span>
              </button>
            </header>

            <div className="px-4 py-2 pb-5 space-y-4 flex-1 flex flex-col justify-between">
              <div className="relative rounded-xl overflow-hidden border-2 border-primary bg-surface-lowest shadow-lg">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handleFileChange}
                  className="hidden"
                />

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className={`w-full min-h-[260px] flex flex-col items-center justify-center p-4 text-center cursor-pointer ${
                    flashOn ? "bg-spark-gold-soft/40" : "bg-surface-low"
                  }`}
                >
                  {snapPreview ? (
                    <img
                      src={snapPreview}
                      alt="小学英语课本取景画面"
                      className="w-full max-h-72 object-contain rounded-lg"
                    />
                  ) : (
                    <div className="space-y-2 py-8">
                      <div className="w-14 h-14 mx-auto rounded-full bg-primary-container text-primary inline-flex items-center justify-center">
                        <span className="material-symbols-outlined text-[28px]" aria-hidden="true">
                          photo_camera
                        </span>
                      </div>
                      <p className="font-headline text-[15px] font-bold text-on-surface">
                        点击拍照或选择课本照片
                      </p>
                      <p className="text-[12px] text-on-surface-variant max-w-[240px] mx-auto">
                        拍下英语课本单词表或对话页，AI 自动提取词汇与口语任务
                      </p>
                    </div>
                  )}
                </button>

                <div className="p-3 bg-surface-lowest text-on-surface flex items-center justify-between gap-2 border-t border-outline-variant">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`material-symbols-outlined text-[18px] shrink-0 ${
                        scannedPack
                          ? "ms-filled text-success"
                          : isScanning
                          ? "text-primary animate-spin"
                          : "text-primary"
                      }`}
                      aria-hidden="true"
                    >
                      {scannedPack
                        ? "check_circle"
                        : isScanning
                        ? "progress_activity"
                        : "document_scanner"}
                    </span>
                    <span className="font-headline text-[12px] font-bold text-on-surface truncate">
                      {scannedPack
                        ? `已识别：${scannedPack.unitTitle}`
                        : isScanning
                        ? "正在识别课本词汇与句型..."
                        : snapPreview
                        ? "已载入课本照片，准备提取"
                        : "请拍摄课本页面或下方输入词句"}
                    </span>
                  </div>
                  {scannedPack && (
                    <span className="font-mono text-[13px] font-bold text-primary tabular-nums shrink-0">
                      98%
                    </span>
                  )}
                </div>
              </div>

              <section className="bg-surface-lowest text-on-surface rounded-xl border border-outline-variant p-4 shadow-xl space-y-3.5">
                {scannedPack ? (
                  <>
                    <div className="flex items-center justify-between">
                      <h3 className="font-headline text-[15px] font-bold text-on-surface">
                        提取到的本页核心内容
                      </h3>
                      <span className="px-2.5 py-1 rounded-full bg-primary-container text-on-primary-container font-label text-[12px] font-semibold">
                        {scannedPack.vocabulary.length} 词 · {scannedPack.grammarPatterns.length} 句型
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {scannedPack.vocabulary.map((v) => (
                        <span
                          key={v.word}
                          className="px-3 py-1 rounded-full bg-surface-low border border-outline-variant font-headline text-[12px] font-bold text-on-surface"
                        >
                          {v.word}
                        </span>
                      ))}
                    </div>

                    {scannedPack.grammarPatterns[0] && (
                      <div className="p-3 rounded-lg bg-tertiary-container text-on-tertiary-container">
                        <span className="font-label text-[12px] block font-semibold">核心句型：</span>
                        <p className="font-headline text-[14px] font-bold">
                          “{scannedPack.grammarPatterns[0].pattern}”
                        </p>
                      </div>
                    )}

                    <div className="flex items-center gap-2.5 pt-1">
                      <button
                        type="button"
                        onClick={resetSnapModal}
                        className="min-h-[44px] px-4 py-2 rounded-full bg-surface-low border border-outline-variant text-on-surface font-headline text-[12px] font-bold shrink-0 cursor-pointer"
                      >
                        重拍
                      </button>
                      <button
                        type="button"
                        onClick={confirmScannedPack}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded-full bg-secondary text-on-secondary font-headline text-[14px] font-bold shadow-sm active:scale-[0.97] stitch-transition cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                          auto_awesome
                        </span>
                        <span>生成口语实战与任务</span>
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="space-y-1.5">
                      <label
                        htmlFor="ios-textbook-notes"
                        className="font-headline text-[13px] font-bold text-on-surface block"
                      >
                        也可直接输入本课核心词句
                      </label>
                      <textarea
                        id="ios-textbook-notes"
                        rows={2}
                        value={snapNotes}
                        onChange={(e) => setSnapNotes(e.target.value)}
                        placeholder="如：Unit 6：museum, ticket, turn left, how can I get to...?"
                        className="w-full p-3 rounded-lg bg-surface-low border border-outline-variant text-on-surface text-[13px] focus:outline-none focus:border-primary"
                      />
                    </div>

                    {scanError && (
                      <p className="text-[12px] px-3 py-2 rounded-lg bg-error-container text-on-error-container">
                        {scanError}
                      </p>
                    )}

                    <div className="flex items-center gap-2.5 pt-1">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="min-h-[44px] px-4 py-2 rounded-full bg-surface-low border border-outline-variant text-on-surface font-headline text-[12px] font-bold shrink-0 cursor-pointer"
                      >
                        {snapPreview ? "重拍" : "拍照/选图"}
                      </button>
                      <button
                        type="button"
                        disabled={isScanning}
                        onClick={() => void handleScanTextbook()}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded-full bg-secondary text-on-secondary font-headline text-[14px] font-bold shadow-sm active:scale-[0.97] stitch-transition cursor-pointer disabled:opacity-55"
                      >
                        <span
                          className={`material-symbols-outlined text-[18px] ${
                            isScanning ? "animate-spin" : ""
                          }`}
                          aria-hidden="true"
                        >
                          {isScanning ? "progress_activity" : "auto_awesome"}
                        </span>
                        <span>{isScanning ? "识别中..." : "识别并生成实战"}</span>
                      </button>
                    </div>
                  </>
                )}
              </section>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
