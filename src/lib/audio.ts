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
