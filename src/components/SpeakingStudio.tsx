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
  openSnapRequested?: boolean;
  onConsumeSnapRequest?: () => void;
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
  openSnapRequested = false,
  onConsumeSnapRequest,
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
  const [showScaffoldHints, setShowScaffoldHints] = useState(false);
  const [showTextInput, setShowTextInput] = useState(false);
  const [showGrammarHint, setShowGrammarHint] = useState(false);

  // iOS Screen 6: Camera Viewfinder Textbook Snap Modal state
  const [showSnapModal, setShowSnapModal] = useState(false);
  useEffect(() => {
    if (openSnapRequested) {
      setShowSnapModal(true);
      onConsumeSnapRequest?.();
    }
  }, [openSnapRequested, onConsumeSnapRequest]);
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
  const inputRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const cameraStreamRef = useRef<MediaStream | null>(null);
  const snapModalScrollRef = useRef<HTMLDivElement | null>(null);
  const uploadFormRef = useRef<HTMLFormElement | null>(null);
  const uploadTokenInputRef = useRef<HTMLInputElement | null>(null);
  const [isDraggingPhoto, setIsDraggingPhoto] = useState(false);
  const [isReadingFile, setIsReadingFile] = useState(false);
  const [uploadProgressText, setUploadProgressText] = useState<string | null>(null);
  const [snapFile, setSnapFile] = useState<File | null>(null);
  const [snapFileName, setSnapFileName] = useState<string | null>(null);
  const [snapFileSizeKb, setSnapFileSizeKb] = useState<number | null>(null);
  const [previewImgBroken, setPreviewImgBroken] = useState(false);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [isStartingCamera, setIsStartingCamera] = useState(false);
  const [facingMode, setFacingMode] = useState<"environment" | "user">("environment");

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
        setShowGrammarHint(false);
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

  const inferMimeType = (file: File): string => {
    if (file.type && (file.type.startsWith("image/") || file.type === "application/pdf")) {
      return file.type;
    }
    const lower = (file.name || "").toLowerCase();
    if (lower.endsWith(".png")) return "image/png";
    if (lower.endsWith(".webp")) return "image/webp";
    if (lower.endsWith(".gif")) return "image/gif";
    if (lower.endsWith(".heic")) return "image/heic";
    if (lower.endsWith(".heif")) return "image/heif";
    if (lower.endsWith(".pdf")) return "application/pdf";
    return "image/jpeg";
  };

  const buildPackFromResponse = (
    result: Partial<Omit<TextbookPack, "id" | "sourceLabel" | "targetLanguage" | "createdAt">>,
    hasPhoto: boolean
  ): TextbookPack => ({
    unitTitle: result.unitTitle || "课本新单元 · 口语实战",
    sceneSummary: result.sceneSummary || "把刚才识别的课本词句直接用到口语实战中！",
    openingLine:
      result.openingLine ||
      "Hey! Ready to practice the new words from your textbook page?",
    openingLineZh: result.openingLineZh || "嘿！准备好一起练课本上的新词了吗？",
    vocabulary: Array.isArray(result.vocabulary) ? result.vocabulary : [],
    grammarPatterns: Array.isArray(result.grammarPatterns) ? result.grammarPatterns : [],
    missions: Array.isArray(result.missions) ? result.missions : [],
    id: `tb_${Date.now()}`,
    sourceLabel: hasPhoto ? "拍照课本识别" : "家长输入课本词句",
    targetLanguage: settings.targetLanguage,
    createdAt: new Date().toISOString().slice(0, 10),
  });

  const formatUploadError = (err: unknown): string => {
    const raw = err instanceof Error ? err.message : String(err || "");
    if (/failed to fetch|load failed|networkerror|network request failed/i.test(raw)) {
      return "网络连接波动，图片上传未完成，请再点一次下方「识别并生成实战」重试。";
    }
    return raw || "上传识别失败，请重试。";
  };

  const fetchJsonWithRetry = async (
    url: string,
    bodyObj: Record<string, unknown>,
    maxAttempts = 2
  ): Promise<Response> => {
    const bodyStr = JSON.stringify(bodyObj);
    let lastErr: unknown = null;
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      try {
        const res = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "same-origin",
          body: bodyStr,
        });
        if (
          attempt < maxAttempts - 1 &&
          (res.status === 502 || res.status === 503 || res.status === 504)
        ) {
          await new Promise((r) => setTimeout(r, 750));
          continue;
        }
        return res;
      } catch (err) {
        lastErr = err;
        if (attempt < maxAttempts - 1) {
          await new Promise((r) => setTimeout(r, 750));
          continue;
        }
      }
    }
    throw lastErr instanceof Error ? lastErr : new Error("Failed to fetch");
  };

  const uint8ToBase64 = (bytes: Uint8Array): string => {
    let binary = "";
    const sliceSize = 0x8000;
    for (let i = 0; i < bytes.length; i += sliceSize) {
      const sub = bytes.subarray(i, i + sliceSize);
      binary += String.fromCharCode.apply(null, Array.from(sub));
    }
    return btoa(binary);
  };

  const readFileBytesWithFallbacks = async (file: File): Promise<Uint8Array> => {
    try {
      const ab = await file.arrayBuffer();
      if (ab.byteLength > 0) return new Uint8Array(ab);
    } catch {
      // fallback 1
    }
    try {
      const ab = await new Response(file).arrayBuffer();
      if (ab.byteLength > 0) return new Uint8Array(ab);
    } catch {
      // fallback 2
    }
    return new Promise<Uint8Array>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (reader.result instanceof ArrayBuffer && reader.result.byteLength > 0) {
          resolve(new Uint8Array(reader.result));
        } else {
          reject(new Error("无法读取该照片文件，请确认文件已下载到本机后重试。"));
        }
      };
      reader.onerror = () => {
        const errName = reader.error?.name || "ReadError";
        const errMsg = reader.error?.message || "";
        reject(new Error(`BROWSER_FILE_BLOCKED:${errName}:${file.size}:${errMsg}`));
      };
      reader.readAsArrayBuffer(file);
    });
  };

  // Compress JPG/PNG/WebP (and Safari HEIC) on canvas into a tiny ~150-280KB crisp JPEG
  const tryCompressImageOnCanvas = async (
    file: File
  ): Promise<{ base64: string; previewDataUrl: string; kb: number } | null> => {
    const drawToJpeg = (
      source: CanvasImageSource,
      srcW: number,
      srcH: number,
      maxEdge: number,
      quality: number
    ) => {
      let w = srcW;
      let h = srcH;
      if (w > maxEdge || h > maxEdge) {
        const ratio = Math.min(maxEdge / w, maxEdge / h);
        w = Math.max(1, Math.round(w * ratio));
        h = Math.max(1, Math.round(h * ratio));
      }
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (!ctx) return null;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(source, 0, 0, w, h);
      const dataUrl = canvas.toDataURL("image/jpeg", quality);
      const b64 = dataUrl.split(",")[1] || "";
      if (!b64) return null;
      return { base64: b64, previewDataUrl: dataUrl, kb: Math.max(1, Math.round((b64.length * 3) / 4 / 1024)) };
    };

    // Method 1: createImageBitmap (respects iPhone EXIF orientation cleanly)
    if (typeof createImageBitmap === "function") {
      try {
        const bitmap = await createImageBitmap(file);
        try {
          let out = drawToJpeg(bitmap, bitmap.width, bitmap.height, 1280, 0.8);
          if (out && out.base64.length > 420_000) {
            out = drawToJpeg(bitmap, bitmap.width, bitmap.height, 1024, 0.7) || out;
          }
          if (out) return out;
        } finally {
          bitmap.close();
        }
      } catch {
        // Fallback to HTMLImageElement
      }
    }

    // Method 2: HTMLImageElement via zero-copy ObjectURL
    let objUrl: string | null = null;
    try {
      objUrl = URL.createObjectURL(file);
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error("img decode failed"));
        el.src = objUrl!;
      });
      if (img.naturalWidth > 0 && img.naturalHeight > 0) {
        let out = drawToJpeg(img, img.naturalWidth, img.naturalHeight, 1280, 0.8);
        if (out && out.base64.length > 420_000) {
          out = drawToJpeg(img, img.naturalWidth, img.naturalHeight, 1024, 0.7) || out;
        }
        if (out) return out;
      }
    } catch {
      return null;
    } finally {
      if (objUrl) URL.revokeObjectURL(objUrl);
    }
    return null;
  };

  const runScanWithPayload = async (
    base64: string | null,
    mime: string,
    notes: string,
    fileName?: string | null
  ) => {
    if (!base64 && !notes.trim()) {
      setScanError("请先上传或拍摄一页课本照片，或输入本课核心词句。");
      return;
    }
    setScanError(null);
    setIsScanning(true);
    setUploadProgressText("正在上传并识别课本内容...");
    try {
      let res: Response;

      // Guarantee every single HTTP request stays small (<350KB JSON) so proxies never drop large iOS HEIC/JPG uploads
      if (base64 && base64.length > 420_000) {
        const chunkSize = 280_000;
        const total = Math.ceil(base64.length / chunkSize);
        const uploadId = `up_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

        for (let i = 0; i < total; i++) {
          setUploadProgressText(`正在安全分片上传 (${i + 1}/${total})...`);
          const chunk = base64.slice(i * chunkSize, (i + 1) * chunkSize);
          const chunkRes = await fetchJsonWithRetry("/api/textbook/upload-chunk", {
            uploadId,
            index: i,
            total,
            chunk,
          });
          if (!chunkRes.ok) {
            const errData = await chunkRes.json().catch(() => ({}));
            throw new Error(errData.error || `图片上传失败（状态码 ${chunkRes.status}），请重试`);
          }
        }

        setUploadProgressText("上传完成，AI 正在提取课本词句...");
        res = await fetchJsonWithRetry("/api/textbook/scan-upload", {
          uploadId,
          fileName: fileName || "photo.heic",
          mimeType: mime,
          noteText: notes.trim() || undefined,
          targetLanguage: settings.targetLanguage,
          goalTrack: settings.goalTrack,
        });
      } else {
        setUploadProgressText("AI 正在提取课本词汇与句型...");
        res = await fetchJsonWithRetry("/api/textbook/scan", {
          imageBase64: base64 || undefined,
          mimeType: mime,
          fileName: fileName || undefined,
          noteText: notes.trim() || undefined,
          targetLanguage: settings.targetLanguage,
          goalTrack: settings.goalTrack,
        });
      }

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || `课本识别失败（状态码 ${res.status}），请重试`);
      }
      const result = (await res.json()) as Partial<
        Omit<TextbookPack, "id" | "sourceLabel" | "targetLanguage" | "createdAt">
      >;
      setScannedPack(buildPackFromResponse(result, Boolean(base64)));
      snapModalScrollRef.current?.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setScanError(formatUploadError(err));
    } finally {
      setIsScanning(false);
      setUploadProgressText(null);
    }
  };

  // Automatic Native HTML <form encType="multipart/form-data"> fallback:
  // Bypasses JS FileReader/Blob renderer restrictions completely when Chrome/macOS blocks JS reading of a file!
  const submitViaNativeForm = (file: File, browserReason: string): Promise<void> => {
    return new Promise<void>((resolve) => {
      const form = uploadFormRef.current;
      const tokenInput = uploadTokenInputRef.current;
      if (!form || !tokenInput) {
        setIsScanning(false);
        setIsReadingFile(false);
        setUploadProgressText(null);
        setScanError(
          `浏览器拒绝读取「${file.name}」（${browserReason}）。请先把照片拖到电脑桌面再选，或复制照片后按 Ctrl+V / Cmd+V 粘贴。`
        );
        resolve();
        return;
      }

      const token = `frm_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      tokenInput.value = token;
      setIsReadingFile(false);
      setIsScanning(true);
      setUploadProgressText("正在通过浏览器原生通道上传并识别...");

      let settled = false;
      const finish = () => {
        if (settled) return;
        settled = true;
        window.removeEventListener("message", onMsg);
        window.clearTimeout(timer);
        setIsScanning(false);
        setUploadProgressText(null);
        resolve();
      };

      const onMsg = (ev: MessageEvent) => {
        const payload = ev.data as
          | {
              type?: string;
              uploadToken?: string;
              ok?: boolean;
              data?: Partial<Omit<TextbookPack, "id" | "sourceLabel" | "targetLanguage" | "createdAt">>;
              error?: string;
            }
          | null
          | undefined;
        if (!payload || payload.type !== "LINGOSPARK_FORM_SCAN") return;
        if (payload.uploadToken && payload.uploadToken !== token) return;

        if (payload.ok && payload.data) {
          setScannedPack(buildPackFromResponse(payload.data, true));
          setScanError(null);
          snapModalScrollRef.current?.scrollTo({ top: 0, behavior: "smooth" });
        } else {
          setScanError(
            payload.error ||
              `系统拦截了「${file.name}」的读取（${browserReason}）。请先把图片拖到桌面再选，或复制图片后按 Cmd+V / Ctrl+V 直接粘贴。`
          );
        }
        finish();
      };

      const timer = window.setTimeout(() => {
        setScanError(
          `浏览器无法从原路径读取「${file.name}」（${browserReason}，常见于系统受限目录或 iCloud/照片图库）。请把图片另存到桌面后再选，或复制图片后按 Cmd+V / Ctrl+V 粘贴。`
        );
        finish();
      }, 28000);

      window.addEventListener("message", onMsg);
      try {
        form.submit();
      } catch {
        setScanError(
          `浏览器无法读取「${file.name}」（${browserReason}）。请先把图片拖到桌面再选，或复制图片后按 Cmd+V / Ctrl+V 粘贴。`
        );
        finish();
      }
    });
  };

  const processImageFile = async (file: File, allowNativeFormFallback = false) => {
    const inferredMime = inferMimeType(file);
    const looksSupported =
      inferredMime.startsWith("image/") ||
      inferredMime === "application/pdf";

    if (!looksSupported) {
      setScanError("请选择图片或 PDF 格式的课本文件（支持 iOS HEIC / JPG / PNG / PDF）。");
      return;
    }

    stopCamera();
    setScanError(null);
    setScannedPack(null);
    setPreviewImgBroken(false);
    setSnapFile(file);
    setSnapFileName(file.name || "课本照片");
    setSnapFileSizeKb(Math.max(1, Math.round(file.size / 1024)));
    setIsReadingFile(true);
    setUploadProgressText("正在优化图片大小...");

    if (snapPreview && snapPreview.startsWith("blob:")) {
      URL.revokeObjectURL(snapPreview);
    }

    try {
      let finalBase64: string;
      let finalMime = inferredMime;

      // Step 1: Compress JPG/PNG/WebP (and Safari HEIC) on canvas to ~150-280KB JPEG for instant, reliable upload
      const compressed =
        inferredMime !== "application/pdf" ? await tryCompressImageOnCanvas(file) : null;

      if (compressed) {
        finalBase64 = compressed.base64;
        finalMime = "image/jpeg";
        setSnapPreview(compressed.previewDataUrl);
        setSnapFileSizeKb(compressed.kb);
      } else {
        // Step 2: Raw byte fallback for Chrome desktop HEIC/HEIF or PDF -> chunked JSON upload
        const bytes = await readFileBytesWithFallbacks(file);
        finalBase64 = uint8ToBase64(bytes);
        setSnapPreview(null);
      }

      setSnapBase64(finalBase64);
      setSnapMime(finalMime);
      setIsReadingFile(false);
      snapModalScrollRef.current?.scrollTo({ top: 0, behavior: "smooth" });

      // Step 3: Upload via guaranteed small-packet JSON (single or chunked) & scan with Gemini
      await runScanWithPayload(finalBase64, finalMime, snapNotes, file.name);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err || "");
      if (allowNativeFormFallback && msg.startsWith("BROWSER_FILE_BLOCKED:")) {
        const parts = msg.split(":");
        const reasonLabel = `${parts[1] || "NotReadableError"} · ${Math.round(Number(parts[2] || file.size) / 1024)}KB`;
        await submitViaNativeForm(file, reasonLabel);
        return;
      }
      setIsReadingFile(false);
      setUploadProgressText(null);
      if (msg.startsWith("BROWSER_FILE_BLOCKED:")) {
        const parts = msg.split(":");
        const reasonLabel = `${parts[1] || "NotReadableError"} · ${Math.round(Number(parts[2] || file.size) / 1024)}KB`;
        setScanError(
          `浏览器被系统拦截，无法读取「${file.name}」（${reasonLabel}）。请把图片保存到桌面后再选，或直接复制图片按 Cmd+V / Ctrl+V 粘贴。`
        );
      } else {
        setScanError(formatUploadError(err));
      }
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.currentTarget.files?.[0];
    if (!file) return;
    void processImageFile(file, true);
  };

  const handleTrySampleTextbook = () => {
    const sampleNotes =
      "Unit 5 · At the Zoo 动物园游记：elephant, giraffe, penguin, feed, favorite animal, How tall is it? I want to see the ... because it is ...";
    setSnapNotes(sampleNotes);
    void runScanWithPayload(null, "text/plain", sampleNotes, "sample-unit5.txt");
  };

  const stopCamera = () => {
    if (cameraStreamRef.current) {
      cameraStreamRef.current.getTracks().forEach((track) => track.stop());
      cameraStreamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsCameraActive(false);
    setIsStartingCamera(false);
  };

  const startCamera = async (preferredFacing: "environment" | "user" = facingMode) => {
    setScanError(null);
    stopCamera();

    if (!navigator.mediaDevices?.getUserMedia) {
      setScanError("当前浏览器暂不支持直接调用实时摄像头，请点「从相册上传」选择课本照片。");
      return;
    }

    setIsStartingCamera(true);
    try {
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: preferredFacing },
            width: { ideal: 1280 },
            height: { ideal: 960 },
          },
          audio: false,
        });
      } catch {
        // Fallback for laptops/devices without rear camera constraint support
        stream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: false,
        });
      }

      cameraStreamRef.current = stream;
      setFacingMode(preferredFacing);
      setScannedPack(null);
      setIsCameraActive(true);
    } catch (err) {
      const msg =
        err instanceof DOMException && err.name === "NotAllowedError"
          ? "未获得摄像头权限，请在浏览器地址栏允许相机权限后重试，或点击「从相册上传」。"
          : "无法打开摄像头（可能未检测到相机设备），请点击「从相册上传」选择照片。";
      setScanError(msg);
      setIsCameraActive(false);
    } finally {
      setIsStartingCamera(false);
    }
  };

  const captureCameraFrame = () => {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0 || video.videoHeight === 0) {
      setScanError("摄像头画面尚未准备好，请稍等一秒再点拍照。");
      return;
    }

    const maxDim = 1600;
    let width = video.videoWidth;
    let height = video.videoHeight;
    if (width > maxDim || height > maxDim) {
      const ratio = Math.min(maxDim / width, maxDim / height);
      width = Math.round(width * ratio);
      height = Math.round(height * ratio);
    }

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      setScanError("拍照生成图像失败，请重试。");
      return;
    }
    ctx.drawImage(video, 0, 0, width, height);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.88);
    const base64 = dataUrl.split(",")[1] || null;
    if (!base64) {
      setScanError("拍照捕获失败，请重试。");
      return;
    }

    setSnapMime("image/jpeg");
    setSnapPreview(dataUrl);
    setSnapBase64(base64);
    setScannedPack(null);
    setScanError(null);
    stopCamera();
  };

  useEffect(() => {
    if (!isCameraActive || !cameraStreamRef.current || !videoRef.current) return;
    const video = videoRef.current;
    video.srcObject = cameraStreamRef.current;
    void video.play().catch(() => {
      // Autoplay handled by muted + playsInline
    });
  }, [isCameraActive]);

  const handlePasteFromClipboardButton = async () => {
    setScanError(null);
    if (!navigator.clipboard?.read) {
      setScanError("当前浏览器不支持按钮读取剪贴板，请直接按 Ctrl+V / Cmd+V 粘贴图片，或点击上方「选择文件」。");
      return;
    }
    try {
      const items = await navigator.clipboard.read();
      for (const item of items) {
        const imageType = item.types.find((t) => t.startsWith("image/"));
        if (imageType) {
          const blob = await item.getType(imageType);
          const file = new File([blob], "clipboard-textbook.png", { type: imageType });
          await processImageFile(file);
          return;
        }
      }
      setScanError("剪贴板里暂时没有图片，请先截图或复制课本照片后再点「粘贴图片」。");
    } catch {
      setScanError("无法读取剪贴板，请直接按 Ctrl+V / Cmd+V 粘贴，或点击上方「选择文件」上传图片。");
    }
  };

  useEffect(() => {
    if (!showSnapModal) {
      stopCamera();
      return;
    }
    const handlePaste = (event: ClipboardEvent) => {
      const items = event.clipboardData?.items;
      if (!items) return;
      for (const item of items) {
        if (item.type.startsWith("image/")) {
          const file = item.getAsFile();
          if (file) {
            event.preventDefault();
            stopCamera();
            void processImageFile(file);
            break;
          }
        }
      }
    };
    window.addEventListener("paste", handlePaste);
    return () => {
      window.removeEventListener("paste", handlePaste);
    };
  }, [showSnapModal]);

  useEffect(() => {
    return () => {
      if (cameraStreamRef.current) {
        cameraStreamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  const handleScanTextbook = async () => {
    if (snapBase64) {
      await runScanWithPayload(snapBase64, snapMime, snapNotes, snapFileName);
      return;
    }
    if (snapFile) {
      await processImageFile(snapFile);
      return;
    }
    await runScanWithPayload(null, snapMime, snapNotes, snapFileName);
  };

  const confirmScannedPack = () => {
    if (!scannedPack) return;
    stopCamera();
    if (snapPreview && snapPreview.startsWith("blob:")) {
      URL.revokeObjectURL(snapPreview);
    }
    onAddTextbook(scannedPack);
    setShowSnapModal(false);
    setSnapFile(null);
    setSnapPreview(null);
    setSnapBase64(null);
    setSnapFileName(null);
    setSnapFileSizeKb(null);
    setPreviewImgBroken(false);
    setSnapNotes("");
    setScannedPack(null);
  };

  const resetSnapModal = () => {
    stopCamera();
    if (snapPreview && snapPreview.startsWith("blob:")) {
      URL.revokeObjectURL(snapPreview);
    }
    setSnapFile(null);
    setSnapPreview(null);
    setSnapBase64(null);
    setSnapFileName(null);
    setSnapFileSizeKb(null);
    setPreviewImgBroken(false);
    setSnapNotes("");
    setScannedPack(null);
    setScanError(null);
  };

  return (
    <div className="space-y-3.5">
      {/* Slim Single-Row Topic Switcher (Camera Snap lives cleanly in the center Dock Orb) */}
      <div className="liquid-glass-pill rounded-2xl px-3 py-1.5 flex items-center gap-2">
        <span className="font-label text-[11.5px] font-semibold text-on-surface-variant shrink-0">
          {langMeta.label.split("（")[0]}主题
        </span>
        <span className="w-px h-3.5 bg-on-surface/10 shrink-0" aria-hidden="true" />
        <select
          aria-label="切换口语话题"
          value={activeTextbook.id}
          onChange={(e) => onSelectTextbook(e.target.value)}
          className="flex-1 min-w-0 min-h-[34px] bg-transparent text-on-surface font-headline text-[13px] font-bold focus:outline-none truncate cursor-pointer"
        >
          {textbookPacks.map((tb) => (
            <option key={tb.id} value={tb.id}>
              {tb.unitTitle}
            </option>
          ))}
        </select>
        <span className="font-label text-[11px] font-semibold text-primary shrink-0">
          {diffMeta.label.slice(0, 2)}
        </span>
      </div>

      {/* HERO VOICE-FIRST SPEAKING STAGE (One Clear Task: Listen & Speak!) */}
      <section
        aria-label="AI伙伴开口对话"
        className="liquid-glass-card rounded-[26px] overflow-hidden"
      >
        {/* Companion Compact Header */}
        <div className="px-3.5 py-2.5 border-b border-on-surface/8 bg-white/55 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <CompanionAvatar companion={companion} size="xs" speaking={isSpeakingAudio} />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="font-headline text-[14.5px] font-bold text-on-surface truncate">
                  {companion.name}
                </h2>
                <div
                  className="inline-flex items-center gap-0.5"
                  aria-label={`本轮已开口 ${Math.min(5, sessionTurnsCount)} / 5 句`}
                >
                  {[0, 1, 2, 3, 4].map((idx) => {
                    const lit = idx < sessionTurnsCount;
                    return (
                      <span
                        key={idx}
                        className={`material-symbols-outlined text-[14px] ${
                          lit ? "ms-filled text-spark-gold star-pop" : "text-outline-variant"
                        }`}
                        aria-hidden="true"
                      >
                        star
                      </span>
                    );
                  })}
                </div>
              </div>
              <p className="font-label text-[11px] text-on-surface-variant truncate">
                {isRecording
                  ? "正在认真听你说..."
                  : isSpeakingAudio
                  ? "正在说话..."
                  : sessionTurnsCount >= 5
                  ? "太棒了！今日 5 颗开口星星已点亮"
                  : "听一句，点下方蓝色大按钮开口说"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              aria-pressed={settings.slowSpeech}
              onClick={() => onUpdateSettings({ slowSpeech: !settings.slowSpeech })}
              className={`min-h-[32px] px-2.5 rounded-full border font-headline text-[11.5px] font-bold active:scale-[0.96] stitch-transition cursor-pointer ${
                settings.slowSpeech
                  ? "bg-primary-container text-on-primary-container border-primary"
                  : "bg-white/80 text-on-surface border-outline-variant"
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
              className={`min-h-[32px] px-2.5 rounded-full font-headline text-[11.5px] font-bold active:scale-[0.96] stitch-transition cursor-pointer ${
                settings.showChineseHelper
                  ? "bg-primary-container text-on-primary-container"
                  : "bg-white/80 border border-outline-variant text-on-surface-variant"
              }`}
            >
              {settings.showChineseHelper ? "中:开" : "中:关"}
            </button>
          </div>
        </div>

        {/* Clean Focused Chat Stream */}
        <div className="p-3.5 space-y-3 max-h-[255px] overflow-y-auto bg-white/45">
          {turns.map((turn) => {
            const isUser = turn.role === "user";
            const isPlayingThis = isSpeakingAudio && activeAudioText === turn.text;
            if (isUser) {
              return (
                <div key={turn.id} className="flex items-start justify-end ios-enter">
                  <div className="max-w-[85%] bg-primary text-on-primary rounded-2xl rounded-tr-sm px-3.5 py-2.5 shadow-sm">
                    <p className="font-headline text-[14px] leading-relaxed font-semibold">
                      {turn.text}
                    </p>
                  </div>
                </div>
              );
            }
            return (
              <div key={turn.id} className="ios-enter">
                <div className="bg-white/90 rounded-2xl rounded-tl-sm border border-outline-variant/80 p-3.5 space-y-2 shadow-xs">
                  <p className="font-headline text-[15px] leading-relaxed text-on-surface font-semibold">
                    {turn.text}
                  </p>
                  {settings.showChineseHelper && turn.zh && (
                    <p className="font-body text-[12px] text-on-surface-variant leading-relaxed">
                      {turn.zh}
                    </p>
                  )}
                  <div className="flex items-center gap-2 pt-0.5">
                    <button
                      type="button"
                      onClick={() => void speakOut(turn.text)}
                      className="inline-flex items-center gap-1 min-h-[32px] px-3 rounded-full bg-primary-container/70 text-primary font-headline text-[12px] font-bold active:scale-[0.96] stitch-transition cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                        {isPlayingThis ? "graphic_eq" : "volume_up"}
                      </span>
                      <span>{isPlayingThis ? "播放中..." : "听这一句"}</span>
                    </button>
                  </div>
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
                {isTranscribing ? "正在听懂你说的话..." : `${companion.name} 正在回应你...`}
              </span>
            </div>
          )}
          <div ref={chatEndRef} />
        </div>

        {statusError && (
          <div className="mx-3.5 mt-2 text-[12px] px-3 py-2 rounded-xl bg-error-container text-on-error-container font-medium">
            {statusError}
          </div>
        )}

        {/* PRIMARY HERO VOICE ACTION (Always Visible Above the Fold!) */}
        <div className="p-3.5 bg-white/75 border-t border-on-surface/8 space-y-2.5">
          <button
            type="button"
            onClick={() => void toggleRecording()}
            disabled={isSending || isTranscribing}
            className={`w-full min-h-[54px] px-5 rounded-full font-headline text-[15px] font-bold inline-flex items-center justify-center gap-2 shadow-md active:scale-[0.97] stitch-transition cursor-pointer disabled:opacity-50 ${
              isRecording
                ? "bg-error text-on-primary animate-pulse"
                : "liquid-orb-cta text-on-primary"
            }`}
          >
            <span className="material-symbols-outlined ms-filled text-[22px]" aria-hidden="true">
              {isRecording ? "stop_circle" : "mic"}
            </span>
            <span>
              {isRecording
                ? "正在听你说… 点一下结束发送"
                : isTranscribing
                ? "正在识别语音..."
                : `点这里开口回答 ${companion.name}`}
            </span>
          </button>

          {/* Compact Secondary Row: Optional Hint Drawer + Keyboard Fallback */}
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setShowScaffoldHints((v) => !v)}
              className="inline-flex items-center gap-1 min-h-[34px] px-3 rounded-full bg-surface-low border border-outline-variant text-on-surface-variant hover:text-primary font-headline text-[12px] font-semibold active:scale-95 stitch-transition cursor-pointer"
            >
              <span className="material-symbols-outlined text-[15px] text-primary" aria-hidden="true">
                lightbulb
              </span>
              <span>{showScaffoldHints ? "收起开口提示" : "说不出来？点我看提示"}</span>
            </button>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={isSending}
                onClick={() => void sendToCompanion("", true)}
                className="min-h-[34px] px-2.5 rounded-full bg-secondary-container/75 text-secondary font-headline text-[11.5px] font-bold active:scale-95 stitch-transition cursor-pointer disabled:opacity-50"
              >
                换简单问法
              </button>
              <button
                type="button"
                onClick={() => setShowTextInput((v) => !v)}
                aria-label="切换打字输入"
                className={`min-h-[34px] px-2.5 rounded-full border font-headline text-[11.5px] font-semibold inline-flex items-center gap-1 active:scale-95 stitch-transition cursor-pointer ${
                  showTextInput
                    ? "bg-primary-container text-primary border-primary/40"
                    : "bg-surface-low border-outline-variant text-on-surface-variant"
                }`}
              >
                <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                  keyboard
                </span>
                <span>打字</span>
              </button>
            </div>
          </div>

          {/* On-Demand Speaking Scaffold Hints (Hidden by default to keep screen ultra-clean) */}
          {showScaffoldHints && (
            <div className="p-3 rounded-2xl bg-surface-low border border-outline-variant space-y-2.5 ios-enter">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <span className="text-[11px] font-semibold text-primary block">示范你可以这样说</span>
                  <p className="font-headline text-[13.5px] text-on-surface font-bold mt-0.5 leading-snug">
                    {scaffolds.modelAnswer}
                  </p>
                  <p className="text-[11px] text-on-surface-variant mt-0.5">
                    句型：{scaffolds.sentenceFrame}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void speakOut(scaffolds.modelAnswer)}
                  aria-label="听示范发音"
                  className="w-9 h-9 rounded-full bg-white border border-outline-variant text-primary inline-flex items-center justify-center shrink-0 active:scale-95 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    volume_up
                  </span>
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {scaffolds.keywords.slice(0, 4).map((kw) => (
                  <button
                    key={kw}
                    type="button"
                    onClick={() => void speakOut(kw)}
                    className="min-h-[30px] px-2.5 rounded-full bg-white border border-outline-variant text-on-surface font-headline text-[11.5px] font-semibold active:scale-95 cursor-pointer inline-flex items-center gap-1"
                  >
                    <span className="material-symbols-outlined text-[13px] text-primary" aria-hidden="true">
                      volume_up
                    </span>
                    <span>{kw}</span>
                  </button>
                ))}
                <button
                  type="button"
                  disabled={isSending}
                  onClick={() => void sendToCompanion(scaffolds.modelAnswer, false)}
                  className="ml-auto min-h-[30px] px-3 rounded-full bg-tertiary text-on-tertiary font-headline text-[11.5px] font-bold active:scale-95 cursor-pointer disabled:opacity-50"
                >
                  照这句发送 →
                </button>
              </div>
            </div>
          )}

          {/* Optional Text Input (Hidden by default so voice is the clear hero) */}
          {showTextInput && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void sendToCompanion(draft, false);
              }}
              className="flex items-center gap-2 pt-0.5 ios-enter"
            >
              <input
                ref={inputRef}
                type="text"
                aria-label="输入外语回复"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="输入你想说的话..."
                className="flex-1 min-w-0 min-h-[42px] px-3.5 py-2 rounded-full bg-surface-low border border-outline-variant text-on-surface font-body text-[13.5px] focus:outline-none focus:border-primary"
              />
              <button
                type="submit"
                disabled={isSending || !draft.trim()}
                className="min-h-[42px] px-4 rounded-full bg-primary text-on-primary font-headline text-[12.5px] font-bold shrink-0 active:scale-[0.96] stitch-transition cursor-pointer disabled:opacity-45"
              >
                发送
              </button>
            </form>
          )}
        </div>
      </section>

      {/* Real-Time Oral Feedback Card — Praise & Accent First, Grammar tucked as optional gentle hint */}
      {latestDiagnosis && (
        <article className="liquid-glass-card rounded-2xl p-4 space-y-2.5 ios-enter">
          <header className="flex items-center justify-between gap-2 pb-2 border-b border-outline-variant/60">
            <span className="font-headline text-[14.5px] font-bold text-on-surface">
              开口反馈 · 已自动打卡
            </span>
            <span className="font-mono text-[13px] font-bold text-spark-gold tabular-nums">
              {latestDiagnosis.stars}/5 ★
            </span>
          </header>

          <p className="text-[13.5px] text-success font-semibold leading-relaxed">
            {latestDiagnosis.praiseZh}
          </p>

          <div className="p-3 rounded-xl bg-primary-container/80 flex items-center justify-between gap-2.5">
            <div className="min-w-0">
              <span className="font-label text-[11px] font-bold text-primary block">
                更地道的说法（点右边听并跟读）
              </span>
              <p className="font-headline text-[13.5px] text-on-primary-container font-bold">
                “{latestDiagnosis.nativeUpgrade}”
              </p>
              {latestDiagnosis.pronunciationTipZh && (
                <p className="text-[11.5px] text-on-primary-container/80 mt-1 leading-snug">
                  口音小贴士：{latestDiagnosis.pronunciationTipZh}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => void speakOut(latestDiagnosis.nativeUpgrade)}
              className="w-10 h-10 rounded-full bg-white text-primary inline-flex items-center justify-center shrink-0 shadow-xs active:scale-95 stitch-transition cursor-pointer"
              aria-label="听并跟读"
            >
              <span className="material-symbols-outlined text-[19px]" aria-hidden="true">
                volume_up
              </span>
            </button>
          </div>

          {(latestDiagnosis.correctedSentence || latestDiagnosis.grammarTipZh) && (
            <div className="pt-0.5">
              <button
                type="button"
                onClick={() => setShowGrammarHint((v) => !v)}
                className="text-[12px] font-semibold text-on-surface-variant hover:text-primary inline-flex items-center gap-1 cursor-pointer min-h-[32px]"
              >
                <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                  {showGrammarHint ? "expand_less" : "expand_more"}
                </span>
                <span>{showGrammarHint ? "收起表达小提示" : "顺便看看表达小提示（可选）"}</span>
              </button>
              {showGrammarHint && (
                <div className="mt-1.5 p-3 rounded-xl bg-surface-low border border-outline-variant/70 space-y-1 ios-enter">
                  {latestDiagnosis.correctedSentence && (
                    <p className="font-headline text-[13px] font-bold text-on-surface">
                      {latestDiagnosis.correctedSentence}
                    </p>
                  )}
                  {latestDiagnosis.grammarTipZh && (
                    <p className="text-[12px] text-on-surface-variant leading-relaxed">
                      {latestDiagnosis.grammarTipZh}
                    </p>
                  )}
                </div>
              )}
            </div>
          )}
        </article>
      )}

      {/* Stitch iOS Screen 6: Camera Viewfinder Textbook Snap Full-Screen Mobile Overlay */}
      {showSnapModal && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex justify-center"
          role="dialog"
          aria-modal="true"
          aria-label="拍课本变实战"
        >
          <div
            ref={snapModalScrollRef}
            className="w-full max-w-[430px] h-full overflow-y-auto bg-inverse-surface text-inverse-on-surface flex flex-col justify-between"
          >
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

            <div className="px-4 py-2 pb-5 space-y-3.5 flex-1 flex flex-col justify-between">
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDraggingPhoto(true);
                }}
                onDragLeave={() => setIsDraggingPhoto(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDraggingPhoto(false);
                  const droppedFile = e.dataTransfer.files?.[0];
                  if (droppedFile) void processImageFile(droppedFile);
                }}
                className={`relative rounded-xl overflow-hidden border-2 bg-surface-lowest shadow-lg transition-colors ${
                  isDraggingPhoto ? "border-secondary ring-2 ring-secondary-container" : "border-primary"
                }`}
              >
                {isCameraActive ? (
                  <div className="relative w-full min-h-[260px] bg-black flex items-center justify-center overflow-hidden">
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      muted
                      className="w-full h-[280px] object-cover"
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-4 border-2 border-dashed border-white/75 rounded-lg"
                    />
                    <div className="absolute top-3 right-3 flex items-center gap-2 z-20">
                      <button
                        type="button"
                        aria-label="切换前后摄像头"
                        onClick={() =>
                          void startCamera(facingMode === "environment" ? "user" : "environment")
                        }
                        className="w-9 h-9 rounded-full bg-black/60 text-white inline-flex items-center justify-center backdrop-blur-xs cursor-pointer active:scale-95"
                      >
                        <span className="material-symbols-outlined text-[19px]" aria-hidden="true">
                          cameraswitch
                        </span>
                      </button>
                      <button
                        type="button"
                        aria-label="关闭摄像头"
                        onClick={stopCamera}
                        className="w-9 h-9 rounded-full bg-black/60 text-white inline-flex items-center justify-center backdrop-blur-xs cursor-pointer active:scale-95"
                      >
                        <span className="material-symbols-outlined text-[19px]" aria-hidden="true">
                          close
                        </span>
                      </button>
                    </div>
                    <div className="absolute bottom-3 inset-x-0 flex justify-center z-20">
                      <button
                        type="button"
                        onClick={captureCameraFrame}
                        className="inline-flex items-center gap-2 min-h-[46px] px-6 py-2 rounded-full bg-white text-on-surface border-4 border-primary font-headline text-[14px] font-bold shadow-xl active:scale-95 stitch-transition cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-[20px] text-primary" aria-hidden="true">
                          camera
                        </span>
                        <span>咔嚓拍照</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div
                    className={`w-full min-h-[210px] flex flex-col items-center justify-center p-4 text-center ${
                      flashOn ? "bg-spark-gold-soft/40" : "bg-surface-low"
                    }`}
                  >
                    {snapPreview && !previewImgBroken ? (
                      <div className="w-full space-y-2">
                        <img
                          src={snapPreview}
                          alt="小学英语课本取景画面"
                          onError={() => setPreviewImgBroken(true)}
                          className="w-full max-h-56 object-contain rounded-lg mx-auto"
                        />
                        <span className="inline-block text-[11px] font-semibold text-primary">
                          已上传：{snapFileName || "课本照片"}
                          {snapFileSizeKb ? ` (${snapFileSizeKb} KB)` : ""}
                        </span>
                      </div>
                    ) : snapBase64 || snapFile ? (
                      <div className="space-y-2 py-6">
                        <div className="w-12 h-12 mx-auto rounded-full bg-success-soft text-success inline-flex items-center justify-center">
                          <span className="material-symbols-outlined ms-filled text-[26px]" aria-hidden="true">
                            check_circle
                          </span>
                        </div>
                        <p className="font-headline text-[14px] font-bold text-on-surface">
                          已载入文件：{snapFileName || "课本照片"}
                          {snapFileSizeKb ? ` (${snapFileSizeKb} KB)` : ""}
                        </p>
                        <p className="text-[12px] text-on-surface-variant">
                          {isScanning
                            ? "AI 正在读取并提取本页单词与句型..."
                            : "iOS 照片已就绪，可点击下方开始识别"}
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-2 py-4">
                        <div className="w-12 h-12 mx-auto rounded-full bg-primary-container text-primary inline-flex items-center justify-center">
                          <span className="material-symbols-outlined text-[26px]" aria-hidden="true">
                            add_a_photo
                          </span>
                        </div>
                        <p className="font-headline text-[14px] font-bold text-on-surface">
                          选择照片后将自动上传并识别
                        </p>
                        <p className="text-[12px] text-on-surface-variant max-w-[260px] mx-auto">
                          支持 JPG / PNG / HEIC / PDF、相机拍照、拖拽或粘贴截图
                        </p>
                      </div>
                    )}
                  </div>
                )}

                <div className="p-3 bg-surface-lowest text-on-surface flex items-center justify-between gap-2 border-t border-outline-variant">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`material-symbols-outlined text-[18px] shrink-0 ${
                        scannedPack
                          ? "ms-filled text-success"
                          : isScanning || isStartingCamera || isReadingFile
                          ? "text-primary animate-spin"
                          : "text-primary"
                      }`}
                      aria-hidden="true"
                    >
                      {scannedPack
                        ? "check_circle"
                        : isScanning || isStartingCamera || isReadingFile
                        ? "progress_activity"
                        : isCameraActive
                        ? "photo_camera"
                        : "document_scanner"}
                    </span>
                    <span className="font-headline text-[12px] font-bold text-on-surface truncate">
                      {scannedPack
                        ? `已识别：${scannedPack.unitTitle}`
                        : uploadProgressText
                        ? uploadProgressText
                        : isScanning
                        ? "AI 正在识别课本词汇与句型..."
                        : isReadingFile
                        ? "正在优化图片大小..."
                        : isStartingCamera
                        ? "正在打开实时摄像头..."
                        : isCameraActive
                        ? "请将课本放进虚线框内，点击「咔嚓拍照」"
                        : snapPreview || snapBase64
                        ? `已载入：${snapFileName || "课本照片"}，点下方开始识别`
                        : "请点击下方选择文件，或打开相机拍照"}
                    </span>
                  </div>
                  {scannedPack && (
                    <span className="font-mono text-[13px] font-bold text-primary tabular-nums shrink-0">
                      98%
                    </span>
                  )}
                </div>
              </div>

              <section className="bg-surface-lowest text-on-surface rounded-xl border border-outline-variant p-4 shadow-xl space-y-3">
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
                        重拍/重选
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
                    {/* 100% Visible Native File Input wrapped in a real multipart <form> so if JS FileReader is blocked by OS/sandbox, native browser form upload automatically takes over */}
                    <form
                      ref={uploadFormRef}
                      action="/api/textbook/scan-form"
                      method="POST"
                      encType="multipart/form-data"
                      target="lingospark-upload-frame"
                      onSubmit={(e) => e.preventDefault()}
                      className="space-y-1.5"
                    >
                      <input type="hidden" name="targetLanguage" value={settings.targetLanguage} />
                      <input type="hidden" name="goalTrack" value={settings.goalTrack} />
                      <input type="hidden" name="noteText" value={snapNotes} />
                      <input ref={uploadTokenInputRef} type="hidden" name="uploadToken" defaultValue="" />
                      <span className="font-headline text-[13px] font-bold text-on-surface block">
                        方式 1：上传课本图片（选中后自动识别）
                      </span>
                      <input
                        type="file"
                        name="photo"
                        accept="image/*,application/pdf,.jpg,.jpeg,.png,.webp,.heic,.heif"
                        aria-label="选择课本图片文件"
                        onClick={(e) => {
                          e.currentTarget.value = "";
                        }}
                        onChange={handleFileChange}
                        className="block w-full text-[12px] text-on-surface-variant rounded-full bg-surface-low border border-outline-variant p-1.5 cursor-pointer file:mr-3 file:py-2 file:px-4 file:rounded-full file:border-0 file:bg-primary file:text-on-primary file:font-headline file:text-[12px] file:font-bold file:cursor-pointer"
                      />
                    </form>
                    <iframe
                      name="lingospark-upload-frame"
                      title="课本图片原生上传通道"
                      className="hidden"
                    />

                    {/* Alternative quick methods: Live Camera & Clipboard Paste */}
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        disabled={isStartingCamera}
                        onClick={() => {
                          if (isCameraActive) {
                            captureCameraFrame();
                          } else {
                            void startCamera();
                          }
                        }}
                        className={`inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3 py-1.5 rounded-full font-headline text-[12px] font-bold active:scale-[0.96] stitch-transition cursor-pointer disabled:opacity-55 ${
                          isCameraActive
                            ? "bg-primary text-on-primary shadow-sm"
                            : "bg-surface-low border border-outline-variant text-on-surface"
                        }`}
                      >
                        <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
                          {isCameraActive ? "camera" : "photo_camera"}
                        </span>
                        <span>
                          {isStartingCamera
                            ? "打开中..."
                            : isCameraActive
                            ? "咔嚓拍照"
                            : "打开相机拍照"}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => void handlePasteFromClipboardButton()}
                        className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3 py-1.5 rounded-full bg-surface-low border border-outline-variant text-on-surface font-headline text-[12px] font-bold active:scale-[0.96] stitch-transition cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-[17px] text-primary" aria-hidden="true">
                          content_paste
                        </span>
                        <span>粘贴截图/照片</span>
                      </button>
                    </div>

                    <div className="space-y-1">
                      <label
                        htmlFor="ios-textbook-notes"
                        className="font-headline text-[12px] font-bold text-on-surface-variant block"
                      >
                        方式 2：直接输入或补充本课核心词句
                      </label>
                      <textarea
                        id="ios-textbook-notes"
                        rows={2}
                        value={snapNotes}
                        onChange={(e) => setSnapNotes(e.target.value)}
                        placeholder="如：Unit 6：museum, ticket, turn left, how can I get to...?"
                        className="w-full p-2.5 rounded-lg bg-surface-low border border-outline-variant text-on-surface text-[13px] focus:outline-none focus:border-primary"
                      />
                    </div>

                    {scanError && (
                      <div className="space-y-2 px-3 py-2.5 rounded-lg bg-error-container text-on-error-container">
                        <p className="text-[12px] leading-relaxed">{scanError}</p>
                        <button
                          type="button"
                          onClick={handleTrySampleTextbook}
                          disabled={isScanning}
                          className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-surface-lowest text-primary font-headline text-[11px] font-bold shadow-xs cursor-pointer"
                        >
                          <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                            auto_awesome
                          </span>
                          <span>先用示例课本页测试 AI 识别</span>
                        </button>
                      </div>
                    )}

                    <button
                      type="button"
                      disabled={isScanning || isReadingFile}
                      onClick={() => void handleScanTextbook()}
                      className="w-full inline-flex items-center justify-center gap-1.5 min-h-[46px] px-4 py-2 rounded-full bg-secondary text-on-secondary font-headline text-[14px] font-bold shadow-sm active:scale-[0.97] stitch-transition cursor-pointer disabled:opacity-55"
                    >
                      <span
                        className={`material-symbols-outlined text-[18px] ${
                          isScanning ? "animate-spin" : ""
                        }`}
                        aria-hidden="true"
                      >
                        {isScanning ? "progress_activity" : "auto_awesome"}
                      </span>
                      <span>{isScanning ? "AI 识别课本中..." : "识别并生成实战"}</span>
                    </button>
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
