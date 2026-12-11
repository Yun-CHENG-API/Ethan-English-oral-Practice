import { useState } from "react";
import { BLIND_BOX_DOLL_MOLDS, STUDIO_BACKDROP_OPTIONS } from "../data/presets";
import type { Companion, CustomAvatarRecipe } from "../types/learning";

interface CompanionAvatarProps {
  companion?: Companion;
  recipeOverride?: CustomAvatarRecipe;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  shape?: "rounded" | "circle";
  speaking?: boolean;
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<CompanionAvatarProps["size"]>, string> = {
  xs: "w-9 h-9",
  sm: "w-11 h-11",
  md: "w-14 h-14",
  lg: "w-16 h-16",
  xl: "w-52 h-64 sm:w-56 sm:h-72",
};

export function CompanionAvatar({
  companion,
  size = "md",
  shape = "rounded",
  speaking = false,
  className = "",
}: CompanionAvatarProps) {
  const [imgError, setImgError] = useState(false);

  const fallbackMold =
    BLIND_BOX_DOLL_MOLDS.find((m) => m.id === companion?.dollMoldId) ??
    BLIND_BOX_DOLL_MOLDS[0];

  const backdrop =
    STUDIO_BACKDROP_OPTIONS.find((b) => b.id === companion?.studioBackdrop) ??
    STUDIO_BACKDROP_OPTIONS[0];

  const resolvedSrc = !imgError && companion?.portraitUrl ? companion.portraitUrl : fallbackMold.imageUrl;
  const isCustomUpload = Boolean(companion?.isCustomUpload && !imgError);
  const isFullBody = size === "xl";

  return (
    <div
      className={`relative shrink-0 overflow-hidden border shadow-xs transition-transform duration-200 ${
        shape === "circle" ? "rounded-full" : "rounded-2xl"
      } ${SIZE_CLASSES[size]} ${
        speaking
          ? "scale-[1.04] border-primary ring-2 ring-primary-container"
          : "border-outline-variant/80"
      } ${className}`}
      style={{ background: backdrop.radialCss }}
    >
      <img
        src={resolvedSrc}
        alt={companion?.name || "3D 潮玩语音伙伴"}
        referrerPolicy="no-referrer"
        onError={() => {
          if (!imgError) setImgError(true);
        }}
        className={`h-full w-full transition-transform duration-200 ${
          isFullBody
            ? isCustomUpload
              ? "object-cover"
              : "object-contain p-1.5 mix-blend-multiply"
            : isCustomUpload
              ? "object-cover object-top"
              : "object-cover object-[50%_16%] scale-[1.22] mix-blend-multiply"
        }`}
      />
    </div>
  );
}
