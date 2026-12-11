import { useRef, useState, type ChangeEvent } from "react";
import {
  BLIND_BOX_DOLL_MOLDS,
  DOLL_MOOD_OPTIONS,
  PERSONALITY_OPTIONS,
  STUDIO_BACKDROP_OPTIONS,
} from "../data/presets";
import { playSpeech } from "../lib/audio";
import type {
  Companion,
  DollMoodId,
  PersonalityId,
  StudioBackdropId,
  VoiceName,
} from "../types/learning";
import { LiquidGlassSurface } from "./LiquidGlassSurface";

interface AvatarWorkshopProps {
  companions: Companion[];
  activeCompanionId: string;
  onSelectCompanion: (id: string) => void;
  onSaveCompanion: (companion: Companion, setActive?: boolean) => void;
}

type CameraAngleId = "front" | "three_quarter" | "closeup" | "low_angle";

const CAMERA_ANGLES: Array<{
  id: CameraAngleId;
  label: string;
  code: string;
  transformClass: string;
}> = [
  {
    id: "front",
    label: "正面全身",
    code: "FRONT",
    transformClass: "scale-100 translate-y-0 rotate-0",
  },
  {
    id: "three_quarter",
    label: "3/4 视角",
    code: "3/4 VIEW",
    transformClass: "scale-[1.05] -translate-y-0.5 [transform:perspective(760px)_rotateY(-12deg)_scale(1.05)]",
  },
  {
    id: "closeup",
    label: "大头特写",
    code: "CLOSE-UP",
    transformClass: "scale-[1.52] translate-y-[16%]",
  },
  {
    id: "low_angle",
    label: "微仰酷拍",
    code: "LOW ANGLE",
    transformClass: "[transform:perspective(720px)_rotateX(8deg)_scale(1.08)] -translate-y-1",
  },
];

const VOICE_OPTIONS: Array<{ id: VoiceName; label: string }> = [
  { id: "Kore", label: "Kore · 酷爽美式少女" },
  { id: "Puck", label: "Puck · 活力阳光少年" },
  { id: "Zephyr", label: "Zephyr · 温柔甜美姐姐" },
  { id: "Fenrir", label: "Fenrir · 酷帅低音少年" },
  { id: "Charon", label: "Charon · 故事大王低音" },
];

const AI_STYLE_SUGGESTIONS = [
  "戴蓝色针织帽挂复古随身听的酷酷女孩",
  "背胶片相机穿焦糖工装马甲的帅气少年",
  "戴橘色飞行护目镜的太空探险男孩",
  "戴星星发夹背可颂小包的甜点烘焙少女",
];

function compressUploadedDollImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxWidth = 540;
        const maxHeight = 720;
        const ratio = Math.min(maxWidth / img.width, maxHeight / img.height, 1);
        const targetW = Math.round(img.width * ratio);
        const targetH = Math.round(img.height * ratio);
        const canvas = document.createElement("canvas");
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("图片处理失败"));
          return;
        }
        ctx.fillStyle = "#F7F6F3";
        ctx.fillRect(0, 0, targetW, targetH);
        ctx.drawImage(img, 0, 0, targetW, targetH);
        resolve(canvas.toDataURL("image/jpeg", 0.86));
      };
      img.onerror = () => reject(new Error("无法读取该图片，请换一张 PNG/JPG"));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error("文件读取失败"));
    reader.readAsDataURL(file);
  });
}

export function AvatarWorkshop({
  companions,
  activeCompanionId,
  onSelectCompanion,
  onSaveCompanion,
}: AvatarWorkshopProps) {
  const initialActive =
    companions.find((c) => c.id === activeCompanionId) ?? companions[0];

  const [selectedMoldId, setSelectedMoldId] = useState<string>(
    initialActive?.dollMoldId || BLIND_BOX_DOLL_MOLDS[0].id
  );
  const [customPortraitUrl, setCustomPortraitUrl] = useState<string | null>(
    initialActive?.isCustomUpload && initialActive.portraitUrl ? initialActive.portraitUrl : null
  );
  const [name, setName] = useState(initialActive?.name || BLIND_BOX_DOLL_MOLDS[0].name);
  const [outfitNoteZh, setOutfitNoteZh] = useState(
    initialActive?.outfitNoteZh || BLIND_BOX_DOLL_MOLDS[0].outfitNoteZh
  );
  const [moodTag, setMoodTag] = useState<DollMoodId>(initialActive?.moodTag || "DETERMINED");
  const [studioBackdrop, setStudioBackdrop] = useState<StudioBackdropId>(
    initialActive?.studioBackdrop || "sky_mist"
  );
  const [personality, setPersonality] = useState<PersonalityId>(
    initialActive?.personality || "sassy"
  );
  const [voiceName, setVoiceName] = useState<VoiceName>(initialActive?.voiceName || "Kore");
  const [catchphrase, setCatchphrase] = useState(
    initialActive?.catchphrase || BLIND_BOX_DOLL_MOLDS[0].catchphrase
  );
  const [catchphraseZh, setCatchphraseZh] = useState(
    initialActive?.catchphraseZh || BLIND_BOX_DOLL_MOLDS[0].catchphraseZh
  );

  const [cameraAngle, setCameraAngle] = useState<CameraAngleId>("front");
  const [stylePrompt, setStylePrompt] = useState("");
  const [isDesigning, setIsDesigning] = useState(false);
  const [isTestingVoice, setIsTestingVoice] = useState(false);
  const [designNote, setDesignNote] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [savedToast, setSavedToast] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const currentMold =
    BLIND_BOX_DOLL_MOLDS.find((m) => m.id === selectedMoldId) ?? BLIND_BOX_DOLL_MOLDS[0];
  const currentBackdrop =
    STUDIO_BACKDROP_OPTIONS.find((b) => b.id === studioBackdrop) ?? STUDIO_BACKDROP_OPTIONS[0];
  const currentMood =
    DOLL_MOOD_OPTIONS.find((m) => m.id === moodTag) ?? DOLL_MOOD_OPTIONS[0];
  const personalityMeta =
    PERSONALITY_OPTIONS.find((p) => p.id === personality) ?? PERSONALITY_OPTIONS[0];
  const activeAngle =
    CAMERA_ANGLES.find((a) => a.id === cameraAngle) ?? CAMERA_ANGLES[0];

  const displayImageUrl = customPortraitUrl || currentMold.imageUrl;
  const isCustomUpload = Boolean(customPortraitUrl);

  const customSavedCompanions = companions.filter((c) => c.id.startsWith("custom_"));

  const handleSelectMold = (mold: (typeof BLIND_BOX_DOLL_MOLDS)[number]) => {
    setSelectedMoldId(mold.id);
    setCustomPortraitUrl(null);
    setName(mold.name);
    setOutfitNoteZh(mold.outfitNoteZh);
    setMoodTag(mold.defaultMood);
    setStudioBackdrop(mold.defaultBackdrop);
    setPersonality(mold.defaultPersonality);
    setVoiceName(mold.defaultVoice);
    setCatchphrase(mold.catchphrase);
    setCatchphraseZh(mold.catchphraseZh);
    setDesignNote(null);
    setUploadError(null);

    const matchingPreset = companions.find(
      (c) => !c.id.startsWith("custom_") && c.dollMoldId === mold.id
    );
    if (matchingPreset) {
      onSelectCompanion(matchingPreset.id);
    }
  };

  const handlePickSavedCompanion = (comp: Companion) => {
    onSelectCompanion(comp.id);
    setSelectedMoldId(comp.dollMoldId || BLIND_BOX_DOLL_MOLDS[0].id);
    setCustomPortraitUrl(comp.isCustomUpload && comp.portraitUrl ? comp.portraitUrl : null);
    setName(comp.name);
    setOutfitNoteZh(comp.outfitNoteZh || currentMold.outfitNoteZh);
    setMoodTag(comp.moodTag || "CALM");
    setStudioBackdrop(comp.studioBackdrop || "gallery");
    setPersonality(comp.personality);
    setVoiceName(comp.voiceName);
    setCatchphrase(comp.catchphrase);
    setCatchphraseZh(comp.catchphraseZh);
    setDesignNote(null);
  };

  const handleUploadCustomDoll = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploadError(null);
    try {
      const dataUrl = await compressUploadedDollImage(file);
      setCustomPortraitUrl(dataUrl);
      setOutfitNoteZh("自定义上传 · 专属潮玩手办造型");
      setDesignNote("已导入你的专属潮玩图片，点击「保存并启用」即可在口语对话中出场。");
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "图片上传失败，请重试");
    }
  };

  const handleTestVoice = () => {
    setIsTestingVoice(true);
    void playSpeech({
      text: catchphrase || "Hey there! Ready for our speaking adventure today?",
      voiceName,
      style: `${personalityMeta.voiceStyle}. Current mood: ${currentMood.id.toLowerCase()}.`,
      onEnd: () => setIsTestingVoice(false),
    });
  };

  const handleAiStyleMatch = async (promptOverride?: string) => {
    const query = (promptOverride ?? stylePrompt).trim();
    if (!query) return;
    if (promptOverride) setStylePrompt(promptOverride);

    setIsDesigning(true);
    setDesignNote(null);
    try {
      const res = await fetch("/api/companion/design", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ inspiration: query }),
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || "生成盲盒设定失败，请重试");
      }
      const data = (await res.json()) as {
        name?: string;
        titleZh?: string;
        dollMoldId?: string;
        moodTag?: DollMoodId;
        studioBackdrop?: StudioBackdropId;
        outfitNoteZh?: string;
        personality?: PersonalityId;
        voiceName?: VoiceName;
        catchphrase?: string;
        catchphraseZh?: string;
      };

      const matchedMold =
        BLIND_BOX_DOLL_MOLDS.find((m) => m.id === data.dollMoldId) ?? BLIND_BOX_DOLL_MOLDS[0];

      setSelectedMoldId(matchedMold.id);
      setCustomPortraitUrl(null);
      setName(data.name?.trim() || matchedMold.name);
      setOutfitNoteZh(data.outfitNoteZh?.trim() || matchedMold.outfitNoteZh);

      if (data.moodTag && DOLL_MOOD_OPTIONS.some((m) => m.id === data.moodTag)) {
        setMoodTag(data.moodTag);
      } else {
        setMoodTag(matchedMold.defaultMood);
      }

      if (
        data.studioBackdrop &&
        STUDIO_BACKDROP_OPTIONS.some((b) => b.id === data.studioBackdrop)
      ) {
        setStudioBackdrop(data.studioBackdrop);
      } else {
        setStudioBackdrop(matchedMold.defaultBackdrop);
      }

      if (data.personality && ["sassy", "coach", "scholar", "warm"].includes(data.personality)) {
        setPersonality(data.personality);
      } else {
        setPersonality(matchedMold.defaultPersonality);
      }

      if (
        data.voiceName &&
        ["Kore", "Puck", "Zephyr", "Fenrir", "Charon"].includes(data.voiceName)
      ) {
        setVoiceName(data.voiceName);
      } else {
        setVoiceName(matchedMold.defaultVoice);
      }

      setCatchphrase(data.catchphrase?.trim() || matchedMold.catchphrase);
      setCatchphraseZh(data.catchphraseZh?.trim() || matchedMold.catchphraseZh);
      setDesignNote(`已为你匹配 ${matchedMold.editionCode} 潮玩素体与专属人设，点击「保存并启用」即可生效。`);
    } catch (err) {
      setDesignNote(err instanceof Error ? err.message : "生成失败，请重试");
    } finally {
      setIsDesigning(false);
    }
  };

  const handleSaveCompanion = () => {
    const cleanName = name.trim() || currentMold.name;
    const activeBase = companions.find((c) => c.id === activeCompanionId);
    const shouldUpdatePreset =
      activeBase &&
      !activeBase.id.startsWith("custom_") &&
      !isCustomUpload &&
      activeBase.dollMoldId === currentMold.id &&
      cleanName === activeBase.name;

    const companionToSave: Companion = {
      id: shouldUpdatePreset ? activeBase.id : `custom_${Date.now()}`,
      name: cleanName,
      titleZh: isCustomUpload
        ? `专属上传手办 · ${personalityMeta.label}`
        : `${currentMold.shortLabel} · ${personalityMeta.label}`,
      personality,
      voiceName,
      catchphrase: catchphrase.trim() || currentMold.catchphrase,
      catchphraseZh: catchphraseZh.trim() || currentMold.catchphraseZh,
      avatarMode: "portrait",
      portraitUrl: displayImageUrl,
      dollMoldId: isCustomUpload ? "uploaded" : currentMold.id,
      moodTag,
      studioBackdrop,
      outfitNoteZh: outfitNoteZh.trim() || currentMold.outfitNoteZh,
      editionCode: isCustomUpload ? "CUSTOM" : currentMold.editionCode,
      isCustomUpload,
      recipe: activeBase?.recipe ?? {
        skinTone: "#FDE1CD",
        hairStyle: "bob",
        hairColor: "#2C221E",
        eyeStyle: "deadpan",
        outfitStyle: "hoodie",
        outfitColor: "#334155",
        accessory: "headphones",
        bgTint: currentBackdrop.bgHex,
      },
    };

    onSaveCompanion(companionToSave, true);
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 2400);
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-baseline justify-between px-0.5">
        <div>
          <h1 className="font-headline text-[20px] font-bold text-on-surface tracking-tight">
            3D 潮玩盲盒捏娃工坊
          </h1>
          <p className="text-[12px] text-on-surface-variant mt-0.5">
            盲盒级 3D 手办造型 · 8 种性格表情库 · 自定义声线陪伴开口
          </p>
        </div>
        <span className="font-mono text-[12px] font-semibold text-on-surface-variant tabular-nums">
          {isCustomUpload ? "CUSTOM" : currentMold.editionCode}
        </span>
      </div>

      {/* Hero Blind-Box Liquid Glass Museum Showcase Stage */}
      <LiquidGlassSurface className="overflow-hidden">
        {/* Studio Pedestal Display */}
        <div
          className="relative w-full aspect-[4/4.2] overflow-hidden flex items-center justify-center px-6 pt-5 pb-7 transition-colors duration-300"
          style={{ background: currentBackdrop.radialCss }}
        >
          {/* Subtle Top Left Editorial Spec */}
          <div className="liquid-glass-pill absolute top-3.5 left-3.5 z-10 flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10.5px] font-mono font-semibold text-slate-600">
            <span>{isCustomUpload ? "CUSTOM" : currentMold.editionCode}</span>
            <span aria-hidden="true">/</span>
            <span>{activeAngle.code}</span>
          </div>

          {/* Subtle Top Right Mood Spec */}
          <div className="liquid-glass-pill absolute top-3.5 right-3.5 z-10 px-2.5 py-1 rounded-full text-[10.5px] font-mono font-semibold text-slate-700">
            {currentMood.id} · {currentMood.labelZh}
          </div>

          {/* 3D Vinyl Figurine Render */}
          <div className="relative h-full w-full flex items-center justify-center">
            <img
              src={displayImageUrl}
              alt={name || "3D 潮玩伙伴"}
              referrerPolicy="no-referrer"
              className={`max-h-[90%] max-w-[82%] object-contain transition-transform duration-200 ease-out will-change-transform ${
                isCustomUpload ? "rounded-2xl shadow-md" : "mix-blend-multiply"
              } ${activeAngle.transformClass} ${
                isTestingVoice ? "scale-[1.03]" : ""
              }`}
            />
            {!isCustomUpload && cameraAngle !== "closeup" && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 w-36 h-3.5 rounded-full bg-slate-900/12 blur-md"
              />
            )}
          </div>

          {/* Bottom Floating Liquid Glass Camera Angle Switcher */}
          <div className="liquid-glass-pill absolute bottom-3 left-1/2 -translate-x-1/2 z-10 flex items-center gap-1 p-1 rounded-2xl">
            {CAMERA_ANGLES.map((angle) => {
              const active = cameraAngle === angle.id;
              return (
                <button
                  key={angle.id}
                  type="button"
                  onClick={() => setCameraAngle(angle.id)}
                  className={`min-h-[30px] px-2.5 py-1 rounded-xl text-[11px] font-headline font-semibold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                    active
                      ? "bg-slate-900 text-white shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {angle.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Nameplate + Studio Lighting Swatches */}
        <div className="p-4 border-t border-white/70 space-y-3.5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="font-headline text-[17px] font-bold tracking-[-0.02em] text-on-surface truncate">
                {name || currentMold.name}
              </h2>
              <p className="text-[12px] text-on-surface-variant mt-0.5 leading-relaxed">
                {outfitNoteZh}
              </p>
            </div>
            <button
              type="button"
              onClick={handleTestVoice}
              className="liquid-glass-pill inline-flex items-center gap-1 min-h-[38px] px-3.5 py-1.5 rounded-full text-[12px] font-headline font-semibold text-on-surface whitespace-nowrap shrink-0 active:scale-[0.97] stitch-transition cursor-pointer"
            >
              <span className="material-symbols-outlined text-[16px] text-primary" aria-hidden="true">
                {isTestingVoice ? "graphic_eq" : "volume_up"}
              </span>
              <span>{isTestingVoice ? "试听中" : "试听"}</span>
            </button>
          </div>

          {/* Studio Lighting Backdrop Selector */}
          <div className="flex items-center justify-between gap-2 pt-2 border-t border-outline-variant">
            <span className="text-[12px] font-medium text-on-surface-variant whitespace-nowrap shrink-0">
              展柜灯光 · {currentBackdrop.label}
            </span>
            <div className="flex items-center gap-2">
              {STUDIO_BACKDROP_OPTIONS.map((bg) => {
                const selected = studioBackdrop === bg.id;
                return (
                  <button
                    key={bg.id}
                    type="button"
                    aria-label={`展柜背景 ${bg.label}`}
                    onClick={() => setStudioBackdrop(bg.id)}
                    className={`w-7 h-7 rounded-full transition-transform cursor-pointer ${
                      selected
                        ? "border-2 border-primary scale-110 ring-2 ring-primary/20"
                        : "border border-slate-300/80 hover:scale-105"
                    }`}
                    style={{ backgroundColor: bg.swatchHex }}
                  />
                );
              })}
            </div>
          </div>
        </div>
      </LiquidGlassSurface>

      {/* Section 2: 6 Studio 3D Blind-Box Figurines + Upload Own Render */}
      <section className="bg-surface-lowest rounded-2xl border border-outline-variant p-4 shadow-sm space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="font-headline text-[15px] font-bold text-on-surface">
              原创 3D 盲盒造型库（{BLIND_BOX_DOLL_MOLDS.length} 款）
            </h2>
            <p className="text-[11px] text-on-surface-variant mt-0.5">
              全部为纯原创潮玩造型，也可上传你自己的 3D 捏娃图片
            </p>
          </div>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1 min-h-[38px] px-3 py-1.5 rounded-xl bg-surface-low border border-outline-variant text-[12px] font-headline font-bold text-on-surface whitespace-nowrap shrink-0 active:scale-[0.97] transition-transform cursor-pointer"
          >
            <span className="material-symbols-outlined text-[16px] text-primary" aria-hidden="true">
              add_photo_alternate
            </span>
            <span>上传娃图</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={(e) => void handleUploadCustomDoll(e)}
            className="hidden"
          />
        </div>

        {uploadError && (
          <p className="text-[12px] text-rose-600 font-medium">{uploadError}</p>
        )}

        <div className="grid grid-cols-2 gap-2.5">
          {BLIND_BOX_DOLL_MOLDS.map((mold) => {
            const isSelected = !isCustomUpload && selectedMoldId === mold.id;
            const bgMeta =
              STUDIO_BACKDROP_OPTIONS.find((b) => b.id === mold.defaultBackdrop) ??
              STUDIO_BACKDROP_OPTIONS[0];
            return (
              <button
                key={mold.id}
                type="button"
                onClick={() => handleSelectMold(mold)}
                className={`group rounded-xl overflow-hidden text-left transition-all active:scale-[0.97] cursor-pointer ${
                  isSelected
                    ? "border-2 border-primary bg-surface-lowest shadow-sm"
                    : "border border-outline-variant bg-surface-low/60 hover:border-slate-400"
                }`}
              >
                <div
                  className="aspect-[4/4.3] w-full flex items-center justify-center p-2 overflow-hidden"
                  style={{ background: bgMeta.radialCss }}
                >
                  <img
                    src={mold.imageUrl}
                    alt={mold.name}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-contain mix-blend-multiply transition-transform duration-200 group-hover:scale-[1.04]"
                  />
                </div>
                <div className="px-2.5 py-2 bg-surface-lowest border-t border-outline-variant/60">
                  <div className="flex items-center justify-between gap-1">
                    <p className="font-headline text-[13px] font-bold text-on-surface truncate">
                      {mold.name}
                    </p>
                    <span className="font-mono text-[10px] text-on-surface-variant shrink-0">
                      {mold.editionCode}
                    </span>
                  </div>
                  <p className="text-[11px] text-on-surface-variant truncate mt-0.5">
                    {mold.shortLabel}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Saved Custom Companions Strip */}
        {customSavedCompanions.length > 0 && (
          <div className="pt-2 border-t border-outline-variant/60 space-y-2">
            <span className="text-[11px] font-semibold text-on-surface-variant block">
              已收藏的定制伙伴 ({customSavedCompanions.length})
            </span>
            <div className="flex gap-2 overflow-x-auto pb-1">
              {customSavedCompanions.map((comp) => {
                const active = comp.id === activeCompanionId;
                return (
                  <button
                    key={comp.id}
                    type="button"
                    onClick={() => handlePickSavedCompanion(comp)}
                    className={`flex items-center gap-2 min-h-[44px] pl-1.5 pr-3 py-1 rounded-xl shrink-0 cursor-pointer transition-colors ${
                      active
                        ? "border-2 border-primary bg-primary-container/25"
                        : "border border-outline-variant bg-surface-low"
                    }`}
                  >
                    <img
                      src={comp.portraitUrl || BLIND_BOX_DOLL_MOLDS[0].imageUrl}
                      alt={comp.name}
                      referrerPolicy="no-referrer"
                      className="w-8 h-8 rounded-lg object-cover object-top bg-white"
                    />
                    <span className="font-headline text-[12px] font-bold text-on-surface whitespace-nowrap">
                      {comp.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* Section 3: AI Blind-Box Style Matcher */}
      <section className="bg-surface-lowest rounded-2xl border border-outline-variant p-4 shadow-sm space-y-3">
        <div>
          <h2 className="font-headline text-[15px] font-bold text-on-surface">
            AI 潮玩人设一键匹配
          </h2>
          <p className="text-[11px] text-on-surface-variant mt-0.5">
            描述穿搭、配饰或性格，自动匹配最贴合的 3D 盲盒造型、表情与口头禅
          </p>
        </div>

        <div className="flex gap-2">
          <input
            type="text"
            aria-label="输入喜欢的潮玩伙伴风格"
            value={stylePrompt}
            onChange={(e) => setStylePrompt(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                void handleAiStyleMatch();
              }
            }}
            placeholder="例如：戴蓝色针织帽挂随身听的酷酷女孩..."
            className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-surface-low border border-outline-variant text-on-surface text-[13px] focus:outline-none focus:border-primary"
          />
          <button
            type="button"
            disabled={isDesigning || !stylePrompt.trim()}
            onClick={() => void handleAiStyleMatch()}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-secondary text-on-secondary font-headline text-[13px] font-bold whitespace-nowrap shrink-0 active:scale-[0.97] transition-transform cursor-pointer disabled:opacity-50"
          >
            {isDesigning ? "匹配中" : "AI 匹配"}
          </button>
        </div>

        <div className="flex gap-1.5 overflow-x-auto pb-0.5">
          {AI_STYLE_SUGGESTIONS.map((tip) => (
            <button
              key={tip}
              type="button"
              onClick={() => void handleAiStyleMatch(tip)}
              disabled={isDesigning}
              className="min-h-[34px] px-3 py-1 rounded-lg bg-surface-low border border-outline-variant/80 text-[11px] text-on-surface-variant hover:text-on-surface whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              {tip}
            </button>
          ))}
        </div>

        {designNote && <p className="text-[12px] text-primary font-medium">{designNote}</p>}
      </section>

      {/* Section 4: Character-Sheet Expression Library (8 Moods) + Speaking Personality */}
      <section className="bg-surface-lowest rounded-2xl border border-outline-variant p-4 shadow-sm space-y-4">
        <div className="space-y-2.5">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="font-headline text-[15px] font-bold text-on-surface">
              角色表情库
            </h2>
            <span className="text-[11px] text-on-surface-variant">
              {currentMood.cueZh}
            </span>
          </div>

          <div className="grid grid-cols-4 gap-2">
            {DOLL_MOOD_OPTIONS.map((m) => {
              const active = moodTag === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMoodTag(m.id)}
                  className={`min-h-[48px] px-2 py-1.5 rounded-xl text-center transition-colors active:scale-[0.97] cursor-pointer ${
                    active
                      ? "bg-primary text-on-primary shadow-xs"
                      : "bg-surface-low border border-outline-variant text-on-surface"
                  }`}
                >
                  <span className="block font-headline text-[12px] font-bold leading-tight">
                    {m.labelZh}
                  </span>
                  <span
                    className={`block font-mono text-[9px] mt-0.5 tracking-tight ${
                      active ? "text-on-primary/80" : "text-on-surface-variant"
                    }`}
                  >
                    {m.id}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2 pt-3 border-t border-outline-variant/60">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="font-headline text-[14px] font-bold text-on-surface">
              说话性格
            </h3>
            <span className="text-[11px] text-on-surface-variant truncate">
              {personalityMeta.desc}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {PERSONALITY_OPTIONS.map((p) => {
              const active = personality === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPersonality(p.id)}
                  className={`min-h-[44px] px-3 py-2 rounded-xl font-headline text-[13px] font-bold text-left transition-colors active:scale-[0.97] cursor-pointer ${
                    active
                      ? "bg-slate-900 text-white"
                      : "bg-surface-low border border-outline-variant text-on-surface"
                  }`}
                >
                  {p.label}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Section 5: Nickname, Voice, Catchphrase & Save CTA */}
      <section className="bg-surface-lowest rounded-2xl border border-outline-variant p-4 shadow-sm space-y-3.5">
        <div className="grid grid-cols-2 gap-2.5">
          <div className="space-y-1">
            <label
              htmlFor="doll-nickname-input"
              className="text-[12px] font-medium text-on-surface-variant block"
            >
              伙伴昵称
            </label>
            <input
              id="doll-nickname-input"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-surface-low border border-outline-variant text-on-surface font-headline text-[13px] font-semibold focus:outline-none focus:border-primary"
            />
          </div>

          <div className="space-y-1">
            <label
              htmlFor="doll-voice-select"
              className="text-[12px] font-medium text-on-surface-variant block"
            >
              AI 声线
            </label>
            <select
              id="doll-voice-select"
              value={voiceName}
              onChange={(e) => setVoiceName(e.target.value as VoiceName)}
              className="w-full min-h-[44px] px-2.5 py-2 rounded-xl bg-surface-low border border-outline-variant text-on-surface font-headline text-[12px] font-semibold focus:outline-none focus:border-primary"
            >
              {VOICE_OPTIONS.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="space-y-1">
          <label
            htmlFor="doll-catchphrase-input"
            className="text-[12px] font-medium text-on-surface-variant block"
          >
            专属外语开场口头禅
          </label>
          <input
            id="doll-catchphrase-input"
            type="text"
            value={catchphrase}
            onChange={(e) => setCatchphrase(e.target.value)}
            className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-surface-low border border-outline-variant text-on-surface text-[13px] focus:outline-none focus:border-primary"
          />
          <p className="text-[11px] text-on-surface-variant px-0.5">{catchphraseZh}</p>
        </div>

        <div className="grid grid-cols-2 gap-2.5 pt-1">
          <button
            type="button"
            onClick={handleTestVoice}
            className="inline-flex items-center justify-center gap-1.5 min-h-[46px] px-4 py-2 rounded-xl bg-surface-low border border-outline-variant font-headline text-[13px] font-bold text-on-surface active:scale-[0.97] transition-transform cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px] text-primary" aria-hidden="true">
              {isTestingVoice ? "graphic_eq" : "volume_up"}
            </span>
            <span>{isTestingVoice ? "试听中..." : "试听音色"}</span>
          </button>

          <button
            type="button"
            onClick={handleSaveCompanion}
            className="inline-flex items-center justify-center gap-1.5 min-h-[46px] px-4 py-2 rounded-xl bg-primary text-on-primary font-headline text-[13px] font-bold shadow-sm active:scale-[0.97] transition-transform cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              check_circle
            </span>
            <span>{savedToast ? "已启用伙伴" : "保存并启用"}</span>
          </button>
        </div>
      </section>
    </div>
  );
}
