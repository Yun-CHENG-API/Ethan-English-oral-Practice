const audioCache = new Map<string, string>();
let activeAudio: HTMLAudioElement | null = null;

export function stopActiveAudio() {
  if (activeAudio) {
    activeAudio.pause();
    activeAudio.currentTime = 0;
    activeAudio = null;
  }
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }
}

export async function playSpeech(options: {
  text: string;
  voiceName?: string;
  style?: string;
  playbackRate?: number;
  onStart?: () => void;
  onEnd?: () => void;
}): Promise<{ ok: boolean; error?: string }> {
  const { text, voiceName = "Kore", style, playbackRate = 1.0, onStart, onEnd } = options;
  const trimmed = text.trim();
  if (!trimmed) return { ok: false, error: "Empty text" };

  stopActiveAudio();
  const cacheKey = `${voiceName}::${style || ""}::${trimmed}`;

  try {
    let dataUrl = audioCache.get(cacheKey);
    if (!dataUrl) {
      const res = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: trimmed, voiceName, style }),
      });
      if (!res.ok) {
        const errPayload = await res.json().catch(() => ({}));
        throw new Error(errPayload.error || `TTS request failed (${res.status})`);
      }
      const data = (await res.json()) as { audioBase64: string; mimeType: string };
      dataUrl = `data:${data.mimeType || "audio/wav"};base64,${data.audioBase64}`;
      audioCache.set(cacheKey, dataUrl);
    }

    const audio = new Audio(dataUrl);
    audio.playbackRate = playbackRate;
    activeAudio = audio;
    audio.onplay = () => onStart?.();
    audio.onended = () => {
      if (activeAudio === audio) activeAudio = null;
      onEnd?.();
    };
    audio.onerror = () => {
      if (activeAudio === audio) activeAudio = null;
      onEnd?.();
    };
    await audio.play();
    return { ok: true };
  } catch (err) {
    // Graceful browser fallback only if server audio fails (still report error message for transparency)
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      try {
        const utter = new SpeechSynthesisUtterance(trimmed);
        utter.rate = playbackRate;
        utter.onstart = () => onStart?.();
        utter.onend = () => onEnd?.();
        window.speechSynthesis.speak(utter);
      } catch {
        onEnd?.();
      }
    } else {
      onEnd?.();
    }
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Audio playback unavailable",
    };
  }
}

export class AudioRecorder {
  private mediaRecorder: MediaRecorder | null = null;
  private stream: MediaStream | null = null;
  private chunks: Blob[] = [];
  private mimeType = "audio/webm";

  async start(): Promise<void> {
    if (!navigator.mediaDevices?.getUserMedia) {
      throw new Error("当前浏览器不支持录音");
    }
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    this.stream = stream;
    const preferred = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4"];
    const supported = preferred.find((m) => MediaRecorder.isTypeSupported(m));
    this.mimeType = supported ? supported.split(";")[0] : "audio/webm";
    const recorder = supported
      ? new MediaRecorder(stream, { mimeType: supported })
      : new MediaRecorder(stream);
    this.chunks = [];
    recorder.ondataavailable = (ev) => {
      if (ev.data.size > 0) this.chunks.push(ev.data);
    };
    this.mediaRecorder = recorder;
    recorder.start();
  }

  stop(): Promise<{ base64: string; mimeType: string }> {
    return new Promise((resolve, reject) => {
      const recorder = this.mediaRecorder;
      if (!recorder) {
        reject(new Error("录音尚未开始"));
        return;
      }
      recorder.onstop = () => {
        const blob = new Blob(this.chunks, { type: this.mimeType });
        this.stream?.getTracks().forEach((t) => t.stop());
        this.stream = null;
        this.mediaRecorder = null;

        const reader = new FileReader();
        reader.onloadend = () => {
          const result = typeof reader.result === "string" ? reader.result : "";
          const base64 = result.includes(",") ? result.split(",")[1] : result;
          resolve({ base64, mimeType: this.mimeType });
        };
        reader.onerror = () => reject(new Error("读取录音数据失败"));
        reader.readAsDataURL(blob);
      };
      recorder.stop();
    });
  }
}

