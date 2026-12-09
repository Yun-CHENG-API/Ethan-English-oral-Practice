import { useState } from "react";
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
  xl: "w-52 h-52 sm:w-56 sm:h-56",
};

export function CustomSvgAvatar({
  recipe,
  speaking = false,
  className = "w-full h-full",
}: {
  recipe: CustomAvatarRecipe;
  speaking?: boolean;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 200 200"
      className={className}
      role="img"
      aria-label="Custom cartoon AI companion avatar"
    >
      <rect x="0" y="0" width="200" height="200" rx="28" fill={recipe.bgTint || "#E8F1FF"} />
      <circle cx="34" cy="34" r="6" fill="#FFFFFF" opacity="0.7" />
      <circle cx="168" cy="46" r="4.5" fill="#FFFFFF" opacity="0.7" />
      <circle cx="162" cy="158" r="7" fill="#FFFFFF" opacity="0.55" />

      {recipe.hairStyle === "bob" && (
        <path
          d="M44 102 C42 52, 68 32, 100 32 C132 32, 158 52, 156 102 L152 132 C142 138, 130 132, 128 124 L72 124 C70 132, 58 138, 48 132 Z"
          fill={recipe.hairColor}
          stroke="#1E293B"
          strokeWidth="4.5"
          strokeLinejoin="round"
        />
      )}
      {recipe.hairStyle === "buns" && (
        <>
          <circle cx="54" cy="56" r="24" fill={recipe.hairColor} stroke="#1E293B" strokeWidth="4.5" />
          <circle cx="146" cy="56" r="24" fill={recipe.hairColor} stroke="#1E293B" strokeWidth="4.5" />
        </>
      )}

      <path
        d="M42 200 C46 154, 70 144, 100 144 C130 144, 154 154, 158 200 Z"
        fill={recipe.outfitColor}
        stroke="#1E293B"
        strokeWidth="4.5"
        strokeLinejoin="round"
      />
      {recipe.outfitStyle === "hoodie" && (
        <>
          <path d="M84 148 L84 180" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M116 148 L116 180" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" />
        </>
      )}
      {recipe.outfitStyle === "mecha" && (
        <path
          d="M72 152 L100 170 L128 152"
          fill="none"
          stroke="#F8FAFC"
          strokeWidth="4.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      {recipe.outfitStyle === "cardigan" && (
        <>
          <path d="M80 146 L100 176 L120 146" fill="#FFFFFF" stroke="#1E293B" strokeWidth="3.5" />
          <circle cx="100" cy="186" r="3.5" fill="#FDE047" />
        </>
      )}
      {recipe.outfitStyle === "explorer" && (
        <>
          <rect x="64" y="166" width="22" height="16" rx="4" fill="#FDE68A" stroke="#1E293B" strokeWidth="3" />
          <rect x="114" y="166" width="22" height="16" rx="4" fill="#FDE68A" stroke="#1E293B" strokeWidth="3" />
        </>
      )}

      <rect x="88" y="128" width="24" height="22" rx="8" fill={recipe.skinTone} stroke="#1E293B" strokeWidth="4" />
      <circle cx="53" cy="100" r="11" fill={recipe.skinTone} stroke="#1E293B" strokeWidth="4" />
      <circle cx="147" cy="100" r="11" fill={recipe.skinTone} stroke="#1E293B" strokeWidth="4" />

      <rect
        x="56"
        y="52"
        width="88"
        height="86"
        rx="40"
        fill={recipe.skinTone}
        stroke="#1E293B"
        strokeWidth="4.5"
      />

      <ellipse cx="73" cy="108" rx="8" ry="4.5" fill="#FB7185" opacity="0.45" />
      <ellipse cx="127" cy="108" rx="8" ry="4.5" fill="#FB7185" opacity="0.45" />

      {recipe.hairStyle === "bob" && (
        <path
          d="M54 84 C58 50, 82 40, 108 42 C132 44, 146 62, 146 84 C132 68, 114 60, 96 62 C78 64, 66 74, 54 84 Z"
          fill={recipe.hairColor}
          stroke="#1E293B"
          strokeWidth="4.5"
          strokeLinejoin="round"
        />
      )}
      {recipe.hairStyle === "spiky" && (
        <path
          d="M54 82 L60 44 L80 56 L98 30 L114 54 L136 40 L146 82 C130 66, 72 66, 54 82 Z"
          fill={recipe.hairColor}
          stroke="#1E293B"
          strokeWidth="4.5"
          strokeLinejoin="round"
        />
      )}
      {recipe.hairStyle === "buns" && (
        <path
          d="M54 84 C56 50, 78 42, 100 42 C122 42, 144 50, 146 84 C134 72, 118 68, 100 72 C82 68, 66 72, 54 84 Z"
          fill={recipe.hairColor}
          stroke="#1E293B"
          strokeWidth="4.5"
          strokeLinejoin="round"
        />
      )}
      {recipe.hairStyle === "curly" && (
        <g fill={recipe.hairColor} stroke="#1E293B" strokeWidth="4">
          <circle cx="66" cy="58" r="16" />
          <circle cx="88" cy="46" r="18" />
          <circle cx="114" cy="46" r="18" />
          <circle cx="134" cy="58" r="16" />
        </g>
      )}
      {recipe.hairStyle === "cap" && (
        <>
          <path
            d="M52 74 C56 42, 144 42, 148 74 Z"
            fill={recipe.hairColor}
            stroke="#1E293B"
            strokeWidth="4.5"
          />
          <path
            d="M46 74 L158 74 C162 74, 162 82, 152 82 L50 82 Z"
            fill={recipe.outfitColor}
            stroke="#1E293B"
            strokeWidth="4"
          />
        </>
      )}

      {recipe.eyeStyle === "deadpan" && (
        <g>
          <ellipse cx="80" cy="96" rx="9" ry="7" fill="#FFFFFF" stroke="#1E293B" strokeWidth="3.5" />
          <ellipse cx="120" cy="96" rx="9" ry="7" fill="#FFFFFF" stroke="#1E293B" strokeWidth="3.5" />
          <circle cx="81" cy="98" r="4" fill="#0F172A" />
          <circle cx="121" cy="98" r="4" fill="#0F172A" />
          <path d="M68 92 L92 94" stroke="#1E293B" strokeWidth="4.5" strokeLinecap="round" />
          <path d="M108 94 L132 92" stroke="#1E293B" strokeWidth="4.5" strokeLinecap="round" />
          <path d="M70 83 L88 85" stroke="#1E293B" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M112 85 L130 82" stroke="#1E293B" strokeWidth="3.5" strokeLinecap="round" />
        </g>
      )}
      {recipe.eyeStyle === "starry" && (
        <g>
          <circle cx="80" cy="96" r="8.5" fill="#0F172A" />
          <circle cx="120" cy="96" r="8.5" fill="#0F172A" />
          <circle cx="77" cy="93" r="3" fill="#FFFFFF" />
          <circle cx="117" cy="93" r="3" fill="#FFFFFF" />
          <circle cx="83" cy="99" r="1.6" fill="#FFFFFF" />
          <circle cx="123" cy="99" r="1.6" fill="#FFFFFF" />
          <path d="M70 82 Q80 78 88 82" fill="none" stroke="#1E293B" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M112 82 Q120 78 130 82" fill="none" stroke="#1E293B" strokeWidth="3.5" strokeLinecap="round" />
        </g>
      )}
      {recipe.eyeStyle === "wink" && (
        <g>
          <circle cx="80" cy="96" r="8" fill="#0F172A" />
          <circle cx="77" cy="93" r="2.8" fill="#FFFFFF" />
          <path d="M111 96 Q120 89 129 96" fill="none" stroke="#1E293B" strokeWidth="4" strokeLinecap="round" />
        </g>
      )}
      {recipe.eyeStyle === "shades" && (
        <g>
          <rect x="64" y="86" width="32" height="18" rx="6" fill="#0F172A" stroke="#1E293B" strokeWidth="3" />
          <rect x="104" y="86" width="32" height="18" rx="6" fill="#0F172A" stroke="#1E293B" strokeWidth="3" />
          <line x1="96" y1="94" x2="104" y2="94" stroke="#1E293B" strokeWidth="3.5" />
          <line x1="70" y1="92" x2="78" y2="92" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" opacity="0.65" />
          <line x1="110" y1="92" x2="118" y2="92" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" opacity="0.65" />
        </g>
      )}

      {speaking ? (
        <ellipse cx="100" cy="119" rx="9" ry="6.5" fill="#E11D48" stroke="#1E293B" strokeWidth="3.5" />
      ) : recipe.eyeStyle === "deadpan" ? (
        <path d="M92 119 Q102 121 110 116" fill="none" stroke="#1E293B" strokeWidth="3.5" strokeLinecap="round" />
      ) : (
        <path d="M88 116 Q100 127 112 116" fill="none" stroke="#1E293B" strokeWidth="3.5" strokeLinecap="round" />
      )}

      {recipe.accessory === "headphones" && (
        <g>
          <path
            d="M46 102 C44 46, 156 46, 154 102"
            fill="none"
            stroke="#F59E0B"
            strokeWidth="7"
            strokeLinecap="round"
          />
          <rect x="38" y="88" width="15" height="28" rx="7" fill="#1E293B" stroke="#F59E0B" strokeWidth="3" />
          <rect x="147" y="88" width="15" height="28" rx="7" fill="#1E293B" stroke="#F59E0B" strokeWidth="3" />
        </g>
      )}
      {recipe.accessory === "headband" && (
        <path
          d="M54 74 Q100 66 146 74 L146 84 Q100 76 54 84 Z"
          fill="#EF4444"
          stroke="#1E293B"
          strokeWidth="3.5"
        />
      )}
      {recipe.accessory === "stars" && (
        <g fill="#FACC15" stroke="#1E293B" strokeWidth="2.5">
          <polygon points="62,58 65,64 72,65 67,69 68,76 62,72 56,76 57,69 52,65 59,64" />
          <polygon points="138,58 141,64 148,65 143,69 144,76 138,72 132,76 133,69 128,65 135,64" />
        </g>
      )}
      {recipe.accessory === "visor" && (
        <path
          d="M50 96 C50 38, 150 38, 150 96"
          fill="none"
          stroke="#38BDF8"
          strokeWidth="5"
          strokeDasharray="8 6"
          opacity="0.85"
        />
      )}
    </svg>
  );
}

export function CompanionAvatar({
  companion,
  recipeOverride,
  size = "md",
  shape = "rounded",
  speaking = false,
  className = "",
}: CompanionAvatarProps) {
  const [imgError, setImgError] = useState(false);
  const usePortrait =
    !recipeOverride && companion?.avatarMode === "portrait" && companion.portraitUrl && !imgError;

  return (
    <div
      className={`relative shrink-0 overflow-hidden border shadow-sm transition-transform duration-200 ${
        shape === "circle" ? "rounded-full" : "rounded-xl"
      } ${SIZE_CLASSES[size]} ${
        speaking ? "scale-[1.03] border-primary ring-2 ring-primary-container" : "border-outline-variant"
      } bg-surface-low ${className}`}
    >
      {usePortrait ? (
        <img
          src={companion!.portraitUrl}
          alt={companion!.name}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        <CustomSvgAvatar
          recipe={
            recipeOverride ??
            companion?.recipe ?? {
              skinTone: "#FDE1CD",
              hairStyle: "bob",
              hairColor: "#7C74C8",
              eyeStyle: "deadpan",
              outfitStyle: "hoodie",
              outfitColor: "#475569",
              accessory: "headphones",
              bgTint: "#E8F1FF",
            }
          }
          speaking={speaking}
        />
      )}
    </div>
  );
}
