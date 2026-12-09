import { useState } from "react";
import { PERSONALITY_OPTIONS } from "../data/presets";
import { playSpeech } from "../lib/audio";
import type {
  Companion,
  CustomAvatarRecipe,
  PersonalityId,
  VoiceName,
} from "../types/learning";
import { CustomSvgAvatar } from "./CompanionAvatar";

interface AvatarWorkshopProps {
  companions: Companion[];
  activeCompanionId: string;
  onSelectCompanion: (id: string) => void;
  onSaveCompanion: (companion: Companion, setActive?: boolean) => void;
}

const SKIN_TONES = [
  { label: "白皙", value: "#FDE1CD" },
  { label: "自然", value: "#F3C39F" },
  { label: "小麦", value: "#D99B72" },
  { label: "健康棕", value: "#9D6545" },
];

const HAIR_STYLES: Array<{ id: CustomAvatarRecipe["hairStyle"]; label: string }> = [
  { id: "bob", label: "酷飒短发" },
  { id: "buns", label: "元气双丸子" },
  { id: "spiky", label: "动漫刺猬头" },
  { id: "curly", label: "蓬松卷发" },
  { id: "cap", label: "潮流棒球帽" },
];

const HAIR_COLORS = [
  { label: "极光紫", value: "#7C74C8" },
  { label: "深邃黑", value: "#1E293B" },
  { label: "暖栗棕", value: "#6B4226" },
  { label: "星光橙", value: "#EA580C" },
  { label: "莓果粉", value: "#DB2777" },
  { label: "森林青", value: "#0F766E" },
];

const EYE_STYLES: Array<{ id: CustomAvatarRecipe["eyeStyle"]; label: string }> = [
  { id: "deadpan", label: "拽姐半眯眼" },
  { id: "starry", label: "星星亮眼" },
  { id: "wink", label: "Wink 眨眼" },
  { id: "shades", label: "酷炫墨镜" },
];

const OUTFIT_STYLES: Array<{ id: CustomAvatarRecipe["outfitStyle"]; label: string }> = [
  { id: "hoodie", label: "街头卫衣" },
  { id: "mecha", label: "宇航机甲" },
  { id: "cardigan", label: "星星针织" },
  { id: "explorer", label: "恐龙马甲" },
];

const OUTFIT_COLORS = ["#475569", "#0B4F9C", "#15803D", "#BE185D", "#D97706", "#6D28D9"];

const ACCESSORIES: Array<{ id: CustomAvatarRecipe["accessory"]; label: string }> = [
  { id: "headphones", label: "头戴耳机" },
  { id: "headband", label: "运动发带" },
  { id: "stars", label: "星星发夹" },
  { id: "visor", label: "太空护目镜" },
  { id: "none", label: "无配饰" },
];

const VOICE_OPTIONS: Array<{ id: VoiceName; label: string }> = [
  { id: "Kore", label: "Kore · 酷爽美式少女" },
  { id: "Puck", label: "Puck · 活力阳光少年" },
  { id: "Zephyr", label: "Zephyr · 温柔甜美姐姐" },
  { id: "Fenrir", label: "Fenrir · 沉稳教练声线" },
  { id: "Charon", label: "Charon · 故事大王低音" },
];

export function AvatarWorkshop({
  companions,
  activeCompanionId,
  onSelectCompanion,
  onSaveCompanion,
}: AvatarWorkshopProps) {
  const initialActive =
    companions.find((c) => c.id === activeCompanionId) ?? companions[0];

  const [name, setName] = useState(initialActive?.name || "Zoe 拽姐");
  const [personality, setPersonality] = useState<PersonalityId>(
    initialActive?.personality || "sassy"
  );
  const [voiceName, setVoiceName] = useState<VoiceName>(initialActive?.voiceName || "Kore");
  const [catchphrase, setCatchphrase] = useState(
    initialActive?.catchphrase || "Come on, one cool English sentence—show me!"
  );
  const [catchphraseZh, setCatchphraseZh] = useState(
    initialActive?.catchphraseZh || "别怕说错，张嘴说出来才算赢！"
  );
  const [recipe, setRecipe] = useState<CustomAvatarRecipe>(
    initialActive?.recipe || {
      skinTone: "#FDE1CD",
      hairStyle: "bob",
      hairColor: "#7C74C8",
      eyeStyle: "deadpan",
      outfitStyle: "hoodie",
      outfitColor: "#475569",
      accessory: "headphones",
      bgTint: "#E8F1FF",
    }
  );
  const [isCustomEdited, setIsCustomEdited] = useState(
    initialActive?.avatarMode === "custom"
  );

  const [starInspiration, setStarInspiration] = useState("");
  const [isDesigning, setIsDesigning] = useState(false);
  const [isTestingVoice, setIsTestingVoice] = useState(false);
  const [designNote, setDesignNote] = useState<string | null>(null);
  const [savedToast, setSavedToast] = useState(false);
  const [showMoreSculpt, setShowMoreSculpt] = useState(false);

  const activeCompanion =
    companions.find((c) => c.id === activeCompanionId) ?? companions[0];

  const personalityMeta =
    PERSONALITY_OPTIONS.find((p) => p.id === personality) ?? PERSONALITY_OPTIONS[0];
  const currentHairLabel =
    HAIR_STYLES.find((h) => h.id === recipe.hairStyle)?.label ?? "定制发型";
  const currentEyeLabel =
    EYE_STYLES.find((e) => e.id === recipe.eyeStyle)?.label ?? "灵动眼神";

  const handlePickPreset = (comp: Companion) => {
    onSelectCompanion(comp.id);
    setName(comp.name);
    setPersonality(comp.personality);
    setVoiceName(comp.voiceName);
    setCatchphrase(comp.catchphrase);
    setCatchphraseZh(comp.catchphraseZh);
    setRecipe(comp.recipe);
    setIsCustomEdited(comp.avatarMode === "custom");
    setDesignNote(null);
  };

  const patchRecipe = (patch: Partial<CustomAvatarRecipe>) => {
    setRecipe((prev) => ({ ...prev, ...patch }));
    setIsCustomEdited(true);
  };

  const handleTestVoice = () => {
    setIsTestingVoice(true);
    void playSpeech({
      text: catchphrase || "Hey there! Ready for our speaking adventure today?",
      voiceName,
      style: personalityMeta.voiceStyle,
      onEnd: () => setIsTestingVoice(false),
    });
  };

  const handleAiCartoonize = async () => {
    if (!starInspiration.trim()) return;
    setIsDesigning(true);
    setDesignNote(null);
    try {
      const res = await fetch("/api/companion/design", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ inspiration: starInspiration.trim() }),
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || "生成角色设定失败，请重试");
      }
      const data = (await res.json()) as {
        name: string;
        personality: PersonalityId;
        voiceName: VoiceName;
        catchphrase: string;
        catchphraseZh: string;
        hairStyle: CustomAvatarRecipe["hairStyle"];
        hairColor: string;
        eyeStyle: CustomAvatarRecipe["eyeStyle"];
        outfitStyle: CustomAvatarRecipe["outfitStyle"];
        outfitColor: string;
        accessory: CustomAvatarRecipe["accessory"];
        skinTone: string;
        bgTint: string;
      };

      setName(data.name || "星际小偶像");
      if (["sassy", "coach", "scholar", "warm"].includes(data.personality)) {
        setPersonality(data.personality);
      }
      if (["Kore", "Puck", "Zephyr", "Fenrir", "Charon"].includes(data.voiceName)) {
        setVoiceName(data.voiceName);
      }
      setCatchphrase(data.catchphrase || catchphrase);
      setCatchphraseZh(data.catchphraseZh || catchphraseZh);
      setRecipe({
        skinTone: data.skinTone || "#FDE1CD",
        hairStyle: HAIR_STYLES.some((h) => h.id === data.hairStyle) ? data.hairStyle : "spiky",
        hairColor: data.hairColor || "#0B4F9C",
        eyeStyle: EYE_STYLES.some((e) => e.id === data.eyeStyle) ? data.eyeStyle : "starry",
        outfitStyle: OUTFIT_STYLES.some((o) => o.id === data.outfitStyle)
          ? data.outfitStyle
          : "hoodie",
        outfitColor: data.outfitColor || "#0B4F9C",
        accessory: ACCESSORIES.some((a) => a.id === data.accessory)
          ? data.accessory
          : "headphones",
        bgTint: data.bgTint || "#E8F1FF",
      });
      setIsCustomEdited(true);
      setDesignNote("已生成专属卡通伙伴！可继续微调或点击「保存并启用」。");
    } catch (err) {
      setDesignNote(err instanceof Error ? err.message : "生成失败，请重试");
    } finally {
      setIsDesigning(false);
    }
  };

  const handleSaveCustom = () => {
    const cleanName = name.trim() || "我的专属伙伴";
    const newBuddy: Companion = {
      id: `custom_${Date.now()}`,
      name: cleanName,
      titleZh: `自定义捏娃 · ${personalityMeta.label}`,
      personality,
      voiceName,
      catchphrase: catchphrase.trim() || "Let's talk and level up today!",
      catchphraseZh: catchphraseZh.trim() || "今天一起开口升级吧！",
      avatarMode: "custom",
      recipe,
    };
    onSaveCompanion(newBuddy, true);
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 2600);
  };

  return (
    <div className="space-y-4">
      {/* iOS Section 1: Horizontal Scrollable Star Archetype Cards */}
      <section aria-label="明星风格卡通原型库" className="space-y-2.5">
        <h1 className="font-headline text-[20px] font-bold text-on-surface">
          AI 虚拟伙伴捏娃工坊
        </h1>

        <div className="flex gap-3 overflow-x-auto pb-2">
          {companions.map((comp) => {
            const isSelected = comp.id === activeCompanionId;
            const pMeta =
              PERSONALITY_OPTIONS.find((p) => p.id === comp.personality) ?? PERSONALITY_OPTIONS[0];
            return (
              <button
                key={comp.id}
                type="button"
                onClick={() => handlePickPreset(comp)}
                className={`w-40 shrink-0 bg-surface-lowest rounded-xl p-3 shadow-sm space-y-2 text-left active:scale-[0.97] stitch-transition cursor-pointer ${
                  isSelected
                    ? "border-2 border-primary"
                    : "border border-outline-variant"
                }`}
              >
                <div className="w-full h-28 rounded-lg overflow-hidden bg-surface-low border border-outline-variant/60">
                  {comp.avatarMode === "portrait" && comp.portraitUrl ? (
                    <img
                      src={comp.portraitUrl}
                      alt={comp.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <CustomSvgAvatar recipe={comp.recipe} />
                  )}
                </div>
                <div>
                  <p className="font-headline text-[14px] font-bold text-on-surface truncate">
                    {comp.name}
                    {isSelected ? " ✓" : ""}
                  </p>
                  <p className="font-label text-[11px] text-on-surface-variant truncate">
                    {pMeta.label} · {comp.voiceName}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* iOS Section 2: Unified Live Preview + AI Cartoonizer + Sculpt Controls */}
      <section className="bg-surface-lowest rounded-xl border border-outline-variant p-4 shadow-sm space-y-4">
        {/* Centered Live Preview Stage */}
        <div className="p-4 rounded-xl bg-surface-low border border-outline-variant flex flex-col items-center gap-2 text-center">
          <div
            className={`w-40 h-40 rounded-xl overflow-hidden border border-outline-variant shadow-sm bg-surface-lowest ${
              isTestingVoice ? "ring-2 ring-primary ring-offset-2" : ""
            }`}
          >
            {isCustomEdited || !activeCompanion?.portraitUrl ? (
              <CustomSvgAvatar recipe={recipe} speaking={isTestingVoice} />
            ) : (
              <img
                src={activeCompanion.portraitUrl}
                alt={name}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            )}
          </div>
          <p className="font-headline text-[15px] font-bold text-on-surface">
            {name || "我的专属伙伴"}
          </p>
          <p className="font-label text-[12px] text-on-surface-variant">
            {personalityMeta.label} · {currentHairLabel} · {currentEyeLabel}
          </p>
        </div>

        {/* Dashed AI Star-Vibe Cartoonizer */}
        <div className="p-3.5 rounded-xl border-2 border-dashed border-outline-variant bg-surface-low space-y-2">
          <span className="font-headline text-[12px] font-bold text-on-surface block">
            AI 一键卡通化捏娃
          </span>
          <div className="flex gap-2">
            <input
              type="text"
              aria-label="输入喜欢的风格"
              value={starInspiration}
              onChange={(e) => setStarInspiration(e.target.value)}
              placeholder="输入喜欢的明星/英雄风格..."
              className="w-full min-h-[44px] px-3.5 py-2 rounded-full bg-surface-lowest border border-outline-variant text-on-surface text-[13px] focus:outline-none focus:border-primary"
            />
            <button
              type="button"
              disabled={isDesigning || !starInspiration.trim()}
              onClick={() => void handleAiCartoonize()}
              className="min-h-[44px] px-4 py-2 rounded-full bg-secondary text-on-secondary font-headline text-[12px] font-bold shrink-0 active:scale-[0.96] stitch-transition cursor-pointer disabled:opacity-50"
            >
              {isDesigning ? "生成中" : "生成"}
            </button>
          </div>
          {designNote && <p className="text-[12px] text-primary font-medium">{designNote}</p>}
        </div>

        {/* Speaking Personality Pills */}
        <div className="space-y-2">
          <span className="font-label text-[12px] font-semibold text-on-surface-variant block">
            说话性格
          </span>
          <div className="flex flex-wrap gap-2">
            {PERSONALITY_OPTIONS.map((p) => {
              const active = personality === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPersonality(p.id)}
                  className={`min-h-[40px] px-3.5 py-1.5 rounded-full font-headline text-[12px] font-bold active:scale-[0.96] stitch-transition cursor-pointer ${
                    active
                      ? "bg-primary text-on-primary shadow-xs"
                      : "bg-surface-low border border-outline-variant text-on-surface"
                  }`}
                >
                  {p.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Nickname & Voice Select */}
        <div className="grid grid-cols-2 gap-2.5">
          <div className="space-y-1">
            <label
              htmlFor="ios-nickname-input"
              className="font-label text-[11px] font-semibold text-on-surface-variant block"
            >
              伙伴昵称
            </label>
            <input
              id="ios-nickname-input"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full min-h-[42px] px-3 py-1.5 rounded-lg bg-surface-low border border-outline-variant text-on-surface font-headline text-[13px] font-semibold focus:outline-none focus:border-primary"
            />
          </div>

          <div className="space-y-1">
            <label
              htmlFor="ios-voice-select"
              className="font-label text-[11px] font-semibold text-on-surface-variant block"
            >
              AI 声线
            </label>
            <select
              id="ios-voice-select"
              value={voiceName}
              onChange={(e) => setVoiceName(e.target.value as VoiceName)}
              className="w-full min-h-[42px] px-2.5 py-1.5 rounded-lg bg-surface-low border border-outline-variant text-on-surface font-headline text-[12px] font-semibold focus:outline-none focus:border-primary"
            >
              {VOICE_OPTIONS.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Toggle for Detailed Appearance Sculpting */}
        <button
          type="button"
          onClick={() => setShowMoreSculpt((v) => !v)}
          className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg bg-surface-low border border-outline-variant font-headline text-[13px] font-bold text-on-surface cursor-pointer"
        >
          <span>精细外观定制（肤色 / 发型 / 眼神 / 穿搭配饰）</span>
          <span className="material-symbols-outlined text-[18px] text-primary" aria-hidden="true">
            {showMoreSculpt ? "expand_less" : "expand_more"}
          </span>
        </button>

        {showMoreSculpt && (
          <div className="space-y-3.5 pt-1 ios-enter">
            {/* Skin & Hair Colors */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <span className="font-label text-[11px] font-semibold text-on-surface-variant block">
                  肤色
                </span>
                <div className="flex items-center gap-2">
                  {SKIN_TONES.map((s) => (
                    <button
                      key={s.value}
                      type="button"
                      aria-label={s.label}
                      onClick={() => patchRecipe({ skinTone: s.value })}
                      className={`w-7 h-7 rounded-full cursor-pointer ${
                        recipe.skinTone === s.value
                          ? "border-2 border-primary ring-2 ring-primary-container"
                          : "border border-outline-variant"
                      }`}
                      style={{ backgroundColor: s.value }}
                    />
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="font-label text-[11px] font-semibold text-on-surface-variant block">
                  发色
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  {HAIR_COLORS.map((c) => (
                    <button
                      key={c.value}
                      type="button"
                      aria-label={c.label}
                      onClick={() => patchRecipe({ hairColor: c.value })}
                      className={`w-6 h-6 rounded-full cursor-pointer ${
                        recipe.hairColor === c.value
                          ? "border-2 border-primary ring-2 ring-primary-container"
                          : "border border-outline-variant"
                      }`}
                      style={{ backgroundColor: c.value }}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Hairstyles */}
            <div className="space-y-1.5">
              <span className="font-label text-[11px] font-semibold text-on-surface-variant block">
                发型
              </span>
              <div className="flex flex-wrap gap-1.5">
                {HAIR_STYLES.map((h) => (
                  <button
                    key={h.id}
                    type="button"
                    onClick={() => patchRecipe({ hairStyle: h.id })}
                    className={`min-h-[36px] px-3 py-1 rounded-full font-headline text-[12px] font-bold cursor-pointer ${
                      recipe.hairStyle === h.id
                        ? "bg-primary text-on-primary"
                        : "bg-surface-low border border-outline-variant text-on-surface"
                    }`}
                  >
                    {h.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Eyes */}
            <div className="space-y-1.5">
              <span className="font-label text-[11px] font-semibold text-on-surface-variant block">
                眼神表情
              </span>
              <div className="flex flex-wrap gap-1.5">
                {EYE_STYLES.map((e) => (
                  <button
                    key={e.id}
                    type="button"
                    onClick={() => patchRecipe({ eyeStyle: e.id })}
                    className={`min-h-[36px] px-3 py-1 rounded-full font-headline text-[12px] font-bold cursor-pointer ${
                      recipe.eyeStyle === e.id
                        ? "bg-primary text-on-primary"
                        : "bg-surface-low border border-outline-variant text-on-surface"
                    }`}
                  >
                    {e.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Outfits + Outfit Colors */}
            <div className="space-y-1.5">
              <span className="font-label text-[11px] font-semibold text-on-surface-variant block">
                穿搭与配色
              </span>
              <div className="flex flex-wrap gap-1.5">
                {OUTFIT_STYLES.map((o) => (
                  <button
                    key={o.id}
                    type="button"
                    onClick={() => patchRecipe({ outfitStyle: o.id })}
                    className={`min-h-[36px] px-3 py-1 rounded-full font-headline text-[12px] font-bold cursor-pointer ${
                      recipe.outfitStyle === o.id
                        ? "bg-primary text-on-primary"
                        : "bg-surface-low border border-outline-variant text-on-surface"
                    }`}
                  >
                    {o.label}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2 pt-1">
                {OUTFIT_COLORS.map((color) => (
                  <button
                    key={color}
                    type="button"
                    aria-label={`穿搭颜色 ${color}`}
                    onClick={() => patchRecipe({ outfitColor: color })}
                    className={`w-6 h-6 rounded-full cursor-pointer ${
                      recipe.outfitColor === color
                        ? "border-2 border-primary ring-2 ring-primary-container"
                        : "border border-outline-variant"
                    }`}
                    style={{ backgroundColor: color }}
                  />
                ))}
              </div>
            </div>

            {/* Accessories */}
            <div className="space-y-1.5">
              <span className="font-label text-[11px] font-semibold text-on-surface-variant block">
                潮流配饰
              </span>
              <div className="flex flex-wrap gap-1.5">
                {ACCESSORIES.map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => patchRecipe({ accessory: a.id })}
                    className={`min-h-[36px] px-3 py-1 rounded-full font-headline text-[12px] font-bold cursor-pointer ${
                      recipe.accessory === a.id
                        ? "bg-primary text-on-primary"
                        : "bg-surface-low border border-outline-variant text-on-surface"
                    }`}
                  >
                    {a.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Dual Bottom CTA Buttons */}
        <div className="grid grid-cols-2 gap-2.5 pt-2">
          <button
            type="button"
            onClick={handleTestVoice}
            className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3 py-2 rounded-full bg-surface-low border border-outline-variant font-headline text-[13px] font-bold text-on-surface active:scale-[0.97] stitch-transition cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px] text-primary" aria-hidden="true">
              {isTestingVoice ? "graphic_eq" : "volume_up"}
            </span>
            <span>{isTestingVoice ? "试听中..." : "试听音色"}</span>
          </button>

          <button
            type="button"
            onClick={handleSaveCustom}
            className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3 py-2 rounded-full bg-primary text-on-primary font-headline text-[13px] font-bold shadow-sm active:scale-[0.97] stitch-transition cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              check_circle
            </span>
            <span>{savedToast ? "已启用 ✓" : "保存并启用"}</span>
          </button>
        </div>
      </section>
    </div>
  );
}
