import { useRef, type PointerEvent, type ReactNode } from "react";

interface LiquidGlassSurfaceProps {
  children: ReactNode;
  className?: string;
  as?: "section" | "div";
}

export function LiquidGlassSurface({
  children,
  className = "",
  as = "section",
}: LiquidGlassSurfaceProps) {
  const ref = useRef<HTMLElement | null>(null);

  const handlePointerMove = (e: PointerEvent<HTMLElement>) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    el.style.setProperty("--mx", `${x.toFixed(1)}%`);
    el.style.setProperty("--my", `${y.toFixed(1)}%`);
    el.style.setProperty("--hover-opacity", "1");
  };

  const handlePointerLeave = () => {
    const el = ref.current;
    if (!el) return;
    el.style.setProperty("--hover-opacity", "0");
  };

  if (as === "div") {
    return (
      <div
        ref={(node) => {
          ref.current = node;
        }}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        className={`liquid-glass-card rounded-3xl ${className}`}
      >
        {children}
      </div>
    );
  }

  return (
    <section
      ref={(node) => {
        ref.current = node;
      }}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={`liquid-glass-card rounded-3xl ${className}`}
    >
      {children}
    </section>
  );
}
