import { useEffect, type CSSProperties } from "react";

export interface CelebrationPayload {
  id: number;
  title: string;
  subtitle?: string;
  xp?: number;
  tone?: "gold" | "success" | "accent";
}

interface CelebrationOverlayProps {
  event: CelebrationPayload | null;
  onDone: (id: number) => void;
}

const CONFETTI_PARTICLES: Array<{
  tx: string;
  ty: string;
  rot: string;
  color: string;
  size: number;
  delay: string;
  shape: "circle" | "pill" | "star";
}> = [
  { tx: "-110px", ty: "-72px", rot: "-140deg", color: "#F59E0B", size: 9, delay: "0ms", shape: "star" },
  { tx: "-74px", ty: "-102px", rot: "120deg", color: "#2563EB", size: 8, delay: "30ms", shape: "circle" },
  { tx: "-32px", ty: "-116px", rot: "-95deg", color: "#EC4899", size: 10, delay: "15ms", shape: "pill" },
  { tx: "18px", ty: "-118px", rot: "160deg", color: "#10B981", size: 9, delay: "40ms", shape: "star" },
  { tx: "66px", ty: "-104px", rot: "-170deg", color: "#F59E0B", size: 8, delay: "20ms", shape: "pill" },
  { tx: "108px", ty: "-74px", rot: "145deg", color: "#0EA5E9", size: 10, delay: "35ms", shape: "circle" },
  { tx: "-124px", ty: "-20px", rot: "200deg", color: "#10B981", size: 8, delay: "45ms", shape: "pill" },
  { tx: "124px", ty: "-18px", rot: "-190deg", color: "#EC4899", size: 9, delay: "50ms", shape: "star" },
  { tx: "-86px", ty: "34px", rot: "130deg", color: "#3B82F6", size: 7, delay: "60ms", shape: "circle" },
  { tx: "88px", ty: "36px", rot: "-120deg", color: "#F59E0B", size: 8, delay: "55ms", shape: "circle" },
  { tx: "-42px", ty: "54px", rot: "90deg", color: "#0EA5E9", size: 9, delay: "70ms", shape: "pill" },
  { tx: "46px", ty: "50px", rot: "-110deg", color: "#10B981", size: 9, delay: "65ms", shape: "star" },
];

export function playCelebrationChime(strong = false) {
  if (typeof window === "undefined") return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = strong ? [523.25, 659.25, 783.99, 1046.5] : [523.25, 659.25, 783.99];
    const now = ctx.currentTime;

    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, now + i * 0.085);
      gain.gain.setValueAtTime(0.0001, now + i * 0.085);
      gain.gain.exponentialRampToValueAtTime(0.11, now + i * 0.085 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.085 + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.085);
      osc.stop(now + i * 0.085 + 0.3);
    });

    window.setTimeout(() => {
      void ctx.close().catch(() => {});
    }, 900);
  } catch {
    // Ignore autoplay restriction silently
  }
}

export function CelebrationOverlay({ event, onDone }: CelebrationOverlayProps) {
  useEffect(() => {
    if (!event) return;
    playCelebrationChime(Boolean(event.xp && event.xp >= 25));
    const timer = window.setTimeout(() => onDone(event.id), 1950);
    return () => window.clearTimeout(timer);
  }, [event, onDone]);

  if (!event) return null;

  const iconName =
    event.tone === "accent"
      ? "graphic_eq"
      : event.tone === "success"
      ? "verified"
      : "stars";

  return (
    <div
      key={event.id}
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 top-20 z-50 flex justify-center"
    >
      <div className="celebration-toast relative flex items-center gap-3 px-4 py-3 rounded-2xl bg-surface-lowest border border-spark-gold/45 shadow-xl backdrop-blur-xl max-w-[340px]">
        {/* Radiating lightweight confetti particles */}
        <div className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
          {CONFETTI_PARTICLES.map((p, idx) => {
            const style = {
              "--tx": p.tx,
              "--ty": p.ty,
              "--rot": p.rot,
              width: p.shape === "pill" ? `${p.size + 4}px` : `${p.size}px`,
              height: p.shape === "pill" ? `${Math.max(4, p.size - 3)}px` : `${p.size}px`,
              backgroundColor: p.color,
              animationDelay: p.delay,
              borderRadius: p.shape === "circle" ? "9999px" : p.shape === "pill" ? "9999px" : "2px",
            } as CSSProperties;
            return <span key={idx} style={style} className="confetti-piece absolute block" />;
          })}
        </div>

        <span className="star-pop w-10 h-10 rounded-full bg-spark-gold-soft text-spark-gold inline-flex items-center justify-center shrink-0 shadow-xs">
          <span className="material-symbols-outlined ms-filled text-[22px]" aria-hidden="true">
            {iconName}
          </span>
        </span>

        <div className="min-w-0">
          <p className="font-headline text-[14.5px] font-extrabold text-on-surface leading-tight truncate">
            {event.title}
          </p>
          {event.subtitle && (
            <p className="text-[11.5px] text-on-surface-variant leading-snug mt-0.5 truncate">
              {event.subtitle}
            </p>
          )}
        </div>

        {typeof event.xp === "number" && event.xp > 0 && (
          <span className="shrink-0 font-mono text-[13px] font-extrabold text-spark-gold tabular-nums pl-1">
            +{event.xp} XP
          </span>
        )}
      </div>
    </div>
  );
}
