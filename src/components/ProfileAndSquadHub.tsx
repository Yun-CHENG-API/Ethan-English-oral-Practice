import { useEffect, useRef, useState, type ChangeEvent } from "react";
import type { User } from "firebase/auth";
import { GOAL_TRACK_OPTIONS, LANGUAGE_OPTIONS } from "../data/presets";
import {
  createStudySquad,
  fetchSquadInfo,
  getTodayIsoDate,
  joinStudySquad,
  leaveStudySquad,
  normalizeInviteCode,
  signInWithGoogle,
  signOutUser,
  subscribeToSquadMembers,
  syncSquadMemberProgress,
  syncUserProfile,
} from "../lib/cloudSync";
import type {
  AppState,
  Companion,
  PlacementAssessmentResult,
  SquadMemberProgress,
  StudySquadInfo,
  UnifiedSettings,
  VoiceName,
} from "../types/learning";
import { AvatarWorkshop } from "./AvatarWorkshop";
import { LiquidGlassSurface } from "./LiquidGlassSurface";
import { QuickPlacementTest } from "./QuickPlacementTest";

interface ProfileAndSquadHubProps {
  state: AppState;
  user: User | null;
  authLoading: boolean;
  voiceName: VoiceName;
  initialSubTab?: "profile" | "squad" | "avatar";
  onUpdateSettings: (patch: Partial<UnifiedSettings>) => void;
  onSavePlacementAssessment: (result: PlacementAssessmentResult) => void;
  onSelectCompanion: (id: string) => void;
  onSaveCompanion: (companion: Companion, setActive?: boolean) => void;
  onCheckInToday: () => void;
  isCheckedInToday: boolean;
}

const GRADE_OPTIONS = [
  "幼儿园大班",
  "小学一年级",
  "小学二年级",
  "小学三年级",
  "小学四年级",
  "小学五年级",
  "小学六年级",
  "初中一年级",
  "初中二年级",
  "初中三年级",
];

const COUNTRY_PRESETS = ["中国", "法国", "美国", "英国", "加拿大", "新加坡", "日本", "澳大利亚"];

const STUDY_DURATION_OPTIONS = [
  "刚开始（不到 6 个月）",
  "半年 - 1 年",
  "1 - 2 年",
  "2 - 3 年",
  "3 - 5 年",
  "5 年以上",
];

const INTEREST_PRESETS = [
  "皮克斯动画",
  "恐龙探险",
  "自然科普",
  "宇宙机甲",
  "儿童电影",
  "侦探故事",
  "动物世界",
  "校园日常",
];

function getLast7DaysIso(): Array<{ iso: string; shortLabel: string }> {
  const days: Array<{ iso: string; shortLabel: string }> = [];
  for (let offset = 6; offset >= 0; offset--) {
    const d = new Date(Date.now() - offset * 86400000);
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
      d.getDate()
    ).padStart(2, "0")}`;
    const shortLabel = offset === 0 ? "今" : `${d.getDate()}`;
    days.push({ iso, shortLabel });
  }
  return days;
}

function compressAvatarImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("读取图片失败，请换一张 JPG/PNG 照片。"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("该照片格式暂无法解析，请换一张 JPG 或 PNG 照片。"));
      img.onload = () => {
        const size = 160;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("浏览器不支持图片裁剪。"));
          return;
        }
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        const dataUrl = canvas.toDataURL("image/jpeg", 0.78);
        resolve(dataUrl);
      };
      img.src = String(reader.result || "");
    };
    reader.readAsDataURL(file);
  });
}

export function ProfileAndSquadHub({
  state,
  user,
  authLoading,
  voiceName,
  initialSubTab = "profile",
  onUpdateSettings,
  onSavePlacementAssessment,
  onSelectCompanion,
  onSaveCompanion,
  onCheckInToday,
  isCheckedInToday,
}: ProfileAndSquadHubProps) {
  const [subTab, setSubTab] = useState<"profile" | "squad" | "avatar">(initialSubTab);
  const [showPlacementTest, setShowPlacementTest] = useState(false);

  // Editable Student Profile Form State
  const [childName, setChildName] = useState(state.settings.childName);
  const [country, setCountry] = useState(state.settings.country);
  const [city, setCity] = useState(state.settings.city);
  const [studyDuration, setStudyDuration] = useState(state.settings.studyDuration);
  const [avatarDataUrl, setAvatarDataUrl] = useState(state.settings.avatarDataUrl);
  const [grade, setGrade] = useState(state.settings.grade);
  const [school, setSchool] = useState(state.settings.school);
  const [motto, setMotto] = useState(state.settings.motto);
  const [interests, setInterests] = useState<string[]>(state.settings.interests);
  const [dailyMinutesGoal, setDailyMinutesGoal] = useState(state.settings.dailyMinutesGoal);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [profileNotice, setProfileNotice] = useState<string | null>(null);
  const [avatarError, setAvatarError] = useState<string | null>(null);

  const avatarInputRef = useRef<HTMLInputElement | null>(null);

  // Squad State
  const [squadInfo, setSquadInfo] = useState<StudySquadInfo | null>(null);
  const [squadMembers, setSquadMembers] = useState<SquadMemberProgress[]>([]);
  const [squadLoading, setSquadLoading] = useState(false);
  const [squadError, setSquadError] = useState<string | null>(null);
  const [squadNotice, setSquadNotice] = useState<string | null>(null);
  const [inviteCodeInput, setInviteCodeInput] = useState("");
  const [newSquadName, setNewSquadName] = useState("");
  const [newSquadGoal, setNewSquadGoal] = useState("每天 15 分钟动画看听 + 口语打卡");
  const [copiedCode, setCopiedCode] = useState(false);
  const [authActionBusy, setAuthActionBusy] = useState(false);

  // Sync local form state when cloud profile updates settings
  useEffect(() => {
    setChildName(state.settings.childName);
    setCountry(state.settings.country);
    setCity(state.settings.city);
    setStudyDuration(state.settings.studyDuration);
    setAvatarDataUrl(state.settings.avatarDataUrl);
    setGrade(state.settings.grade);
    setSchool(state.settings.school);
    setMotto(state.settings.motto);
    setInterests(state.settings.interests);
    setDailyMinutesGoal(state.settings.dailyMinutesGoal);
  }, [
    state.settings.childName,
    state.settings.country,
    state.settings.city,
    state.settings.studyDuration,
    state.settings.avatarDataUrl,
    state.settings.grade,
    state.settings.school,
    state.settings.motto,
    state.settings.interests,
    state.settings.dailyMinutesGoal,
  ]);

  // Load squad info and subscribe to real-time member progress
  useEffect(() => {
    const code = normalizeInviteCode(state.settings.joinedSquadId || "");
    if (!user || !code) {
      setSquadInfo(null);
      setSquadMembers([]);
      return;
    }

    let active = true;
    setSquadLoading(true);
    setSquadError(null);

    void fetchSquadInfo(code)
      .then((info) => {
        if (!active) return;
        setSquadInfo(info);
        if (!info) {
          setSquadError("该小队已解散或邀请码无效，你可以重新创建或加入新小队。");
        }
      })
      .catch(() => {
        if (active) setSquadError("获取小队信息失败，请稍后重试。");
      })
      .finally(() => {
        if (active) setSquadLoading(false);
      });

    const unsub = subscribeToSquadMembers(
      code,
      (members) => {
        if (!active) return;
        setSquadMembers(members);
      },
      (msg) => {
        if (active) setSquadError(msg);
      }
    );

    return () => {
      active = false;
      unsub();
    };
  }, [user, state.settings.joinedSquadId]);

  const handleAvatarFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setAvatarError(null);
    try {
      const compressed = await compressAvatarImage(file);
      setAvatarDataUrl(compressed);
      onUpdateSettings({ avatarDataUrl: compressed });
      setProfileNotice("头像已更新！记得点下方“保存学生档案”同步到云端。");
    } catch (err) {
      setAvatarError(err instanceof Error ? err.message : "上传头像失败，请重试。");
    }
  };

  const handleRemoveAvatar = () => {
    setAvatarDataUrl("");
    onUpdateSettings({ avatarDataUrl: "" });
  };

  const handleGoogleSignIn = async () => {
    setAuthActionBusy(true);
    setSquadError(null);
    setProfileNotice(null);
    try {
      await signInWithGoogle();
      setProfileNotice("已连接 Google 账号，学生档案与小队进度将实时同步到云端！");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "登录取消或失败";
      if (!/popup-closed-by-user/i.test(msg)) {
        setSquadError(`登录失败：${msg}`);
      }
    } finally {
      setAuthActionBusy(false);
    }
  };

  const handleSignOut = async () => {
    setAuthActionBusy(true);
    try {
      await signOutUser();
      setSquadInfo(null);
      setSquadMembers([]);
      setProfileNotice("已退出云端账号，本地学习记录仍会安全保留。");
    } finally {
      setAuthActionBusy(false);
    }
  };

  const toggleInterest = (tag: string) => {
    setInterests((prev) => {
      if (prev.includes(tag)) {
        return prev.length > 1 ? prev.filter((t) => t !== tag) : prev;
      }
      if (prev.length >= 6) return [...prev.slice(1), tag];
      return [...prev, tag];
    });
  };

  const handleSaveProfile = async () => {
    const cleanName = childName.trim() || "乐乐";
    const cleanCountry = country.trim();
    const cleanCity = city.trim();
    const cleanSchool = school.trim();
    const cleanMotto = motto.trim() || "每天看一集英文动画，勇敢开口说！";
    const patch: Partial<UnifiedSettings> = {
      childName: cleanName,
      country: cleanCountry,
      city: cleanCity,
      studyDuration,
      avatarDataUrl,
      grade,
      school: cleanSchool,
      motto: cleanMotto,
      interests,
      dailyMinutesGoal,
    };

    onUpdateSettings(patch);
    setIsSavingProfile(true);
    setProfileNotice(null);

    try {
      if (user) {
        const nextState: AppState = {
          ...state,
          settings: { ...state.settings, ...patch },
        };
        await syncUserProfile(user.uid, nextState);
        if (nextState.settings.joinedSquadId) {
          await syncSquadMemberProgress(user.uid, nextState.settings.joinedSquadId, nextState);
        }
        setProfileNotice("学生档案已保存并同步到云端与打卡小队！");
      } else {
        setProfileNotice("学生档案已保存在本机（登录 Google 账号后可跨设备云同步）。");
      }
    } catch {
      setProfileNotice("已保存在本机，云端同步稍后会自动重试。");
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleAssessmentFinished = (result: PlacementAssessmentResult) => {
    onSavePlacementAssessment(result);
    setShowPlacementTest(false);
    setProfileNotice(`已完成 5 分钟 AI 定级自测！当前等级更新为「${result.levelLabel}」，五维雷达图已刷新。`);
  };

  const handleCreateSquad = async () => {
    if (!user) return;
    setSquadError(null);
    setSquadNotice(null);
    setSquadLoading(true);
    try {
      const created = await createStudySquad(
        user.uid,
        state,
        newSquadName || `${state.settings.childName}的学习打卡小队`,
        newSquadGoal
      );
      onUpdateSettings({ joinedSquadId: created.squadId });
      setSquadInfo(created);
      setNewSquadName("");
      setSquadNotice(`小队「${created.name}」已创建！把邀请码 ${created.squadId} 发给小伙伴吧。`);
    } catch (err) {
      setSquadError(err instanceof Error ? err.message : "创建小队失败，请稍后重试。");
    } finally {
      setSquadLoading(false);
    }
  };

  const handleJoinSquad = async () => {
    if (!user) return;
    setSquadError(null);
    setSquadNotice(null);
    setSquadLoading(true);
    try {
      const joined = await joinStudySquad(user.uid, state, inviteCodeInput);
      onUpdateSettings({ joinedSquadId: joined.squadId });
      setSquadInfo(joined);
      setInviteCodeInput("");
      setSquadNotice(`欢迎加入「${joined.name}」！你的每日打卡进度已自动同步给队友。`);
    } catch (err) {
      setSquadError(err instanceof Error ? err.message : "加入小队失败，请核对 6 位邀请码。");
    } finally {
      setSquadLoading(false);
    }
  };

  const handleSyncNow = async () => {
    if (!user || !state.settings.joinedSquadId) return;
    setSquadLoading(true);
    setSquadError(null);
    try {
      await syncSquadMemberProgress(user.uid, state.settings.joinedSquadId, state);
      setSquadNotice("今日打卡进度已刷新并同步给小队全员！");
    } catch {
      setSquadError("同步进度失败，请稍后重试。");
    } finally {
      setSquadLoading(false);
    }
  };

  const handleLeaveSquad = async () => {
    if (!user || !state.settings.joinedSquadId) return;
    setSquadLoading(true);
    setSquadError(null);
    try {
      await leaveStudySquad(user.uid, state.settings.joinedSquadId, state);
      onUpdateSettings({ joinedSquadId: "" });
      setSquadInfo(null);
      setSquadMembers([]);
      setSquadNotice("你已退出当前小队，可以随时加入或创建新小队。");
    } catch {
      setSquadError("退出小队时发生异常，请重试。");
    } finally {
      setSquadLoading(false);
    }
  };

  const handleCopyInviteCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      setSquadNotice(`邀请码：${code}（长按可手动复制）`);
    }
  };

  const todayIso = getTodayIsoDate();
  const todayCount = state.dailyCheckInCounts[todayIso] ?? 0;
  const last7Days = getLast7DaysIso();
  const activeGoal =
    GOAL_TRACK_OPTIONS.find((g) => g.id === state.settings.goalTrack) ?? GOAL_TRACK_OPTIONS[0];
  const activeLang =
    LANGUAGE_OPTIONS.find((l) => l.id === state.settings.targetLanguage) ?? LANGUAGE_OPTIONS[0];

  const locationDisplay = [state.settings.country, state.settings.city].filter(Boolean).join(" · ");
  const displayAvatar = avatarDataUrl || user?.photoURL || "";

  const squadTodayCheckedInCount = squadMembers.filter(
    (m) => m.todayDate === todayIso && m.todayCount > 0
  ).length;
  const squadTodayTotalCount = squadMembers.reduce(
    (sum, m) => sum + (m.todayDate === todayIso ? m.todayCount : 0),
    0
  );
  const squadTopStreak = squadMembers.reduce((max, m) => Math.max(max, m.streakDays), 0);

  return (
    <div className="space-y-4">
      {/* Fluid Sliding Liquid Glass Sub-Tab Switcher: 学生档案 | 打卡小队 | 伙伴捏娃 */}
      <div
        role="tablist"
        aria-label="个人中心功能切换"
        className="liquid-glass-track relative grid grid-cols-3 p-1 rounded-2xl"
      >
        <div
          aria-hidden="true"
          className="liquid-glass-thumb pointer-events-none absolute top-1 bottom-1 left-1 w-[calc((100%-8px)/3)] rounded-[13px]"
          style={{
            transform: `translateX(${
              subTab === "profile" ? 0 : subTab === "squad" ? 100 : 200
            }%)`,
          }}
        />
        {(
          [
            { id: "profile", label: "学生档案", icon: "badge" },
            { id: "squad", label: "打卡小队", icon: "groups" },
            { id: "avatar", label: "伙伴捏娃", icon: "face_retouching_natural" },
          ] as const
        ).map((item) => {
          const active = subTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSubTab(item.id)}
              className={`relative z-10 min-h-[38px] rounded-[13px] font-headline text-[12.5px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors duration-200 ${
                active ? "text-on-surface" : "text-on-surface-variant hover:text-on-surface"
              }`}
            >
              <span
                className={`material-symbols-outlined text-[16px] ${
                  active ? "text-primary ms-filled" : ""
                }`}
                aria-hidden="true"
              >
                {item.icon}
              </span>
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* ================================================================
          SUB-TAB 1: 学生档案 (Baseball-Style Scouting Card + 5-Axis Radar + 5-Min Test)
      ================================================================ */}
      {subTab === "profile" && (
        <div className="space-y-4 ios-enter">
          {/* Interactive 5-Minute AI Placement Test Panel */}
          {showPlacementTest && (
            <QuickPlacementTest
              targetLanguage={state.settings.targetLanguage}
              grade={state.settings.grade}
              studyDuration={state.settings.studyDuration}
              voiceName={voiceName}
              onComplete={handleAssessmentFinished}
              onCancel={() => setShowPlacementTest(false)}
            />
          )}

          {/* Hidden File Input for Child Avatar Photo Upload */}
          <input
            ref={avatarInputRef}
            type="file"
            accept="image/*"
            onChange={(e) => void handleAvatarFileChange(e)}
            className="hidden"
          />

          {/* Liquid Glass Student Scouting Hero Card */}
          <LiquidGlassSurface className="overflow-hidden">
            <div className="p-4 space-y-3.5">
              {/* Top Row: Uploadable Kid Avatar + Name / Grade / Country & City */}
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => avatarInputRef.current?.click()}
                    aria-label="上传小朋友头像"
                    className="relative group w-16 h-16 rounded-2xl shrink-0 cursor-pointer active:scale-95 stitch-transition"
                  >
                    {displayAvatar ? (
                      <img
                        src={displayAvatar}
                        alt={state.settings.childName}
                        referrerPolicy="no-referrer"
                        className="w-16 h-16 rounded-2xl object-cover border-2 border-white shadow-md"
                      />
                    ) : (
                      <div className="w-16 h-16 rounded-2xl liquid-orb-cta text-on-primary flex items-center justify-center font-headline text-[24px] font-bold">
                        {(state.settings.childName || "乐").slice(0, 1)}
                      </div>
                    )}
                    <span className="liquid-glass-pill absolute -bottom-1 -right-1 w-6 h-6 rounded-full text-primary flex items-center justify-center">
                      <span className="material-symbols-outlined text-[13px]" aria-hidden="true">
                        photo_camera
                      </span>
                    </span>
                  </button>

                  <div className="min-w-0">
                    <h2 className="font-headline text-[19px] font-bold tracking-[-0.02em] text-on-surface truncate">
                      {state.settings.childName}
                    </h2>
                    <p className="text-[12px] text-on-surface-variant truncate mt-0.5">
                      {state.settings.grade}
                      {locationDisplay ? ` · ${locationDisplay}` : ""}
                    </p>
                    <p className="text-[11px] text-on-surface-variant/85 truncate mt-0.5">
                      {state.settings.school || "未填写学校"} · 学{activeLang.label.split(" ")[0]} {state.settings.studyDuration}
                    </p>
                  </div>
                </div>

                <span
                  className={`inline-flex items-center min-h-[32px] px-3 rounded-full font-headline text-[11.5px] font-bold shrink-0 ${
                    isCheckedInToday
                      ? "bg-success-soft text-success"
                      : "bg-surface-low border border-outline-variant text-on-surface-variant"
                  }`}
                >
                  {isCheckedInToday ? "已自动打卡 ✓" : "待练习打卡"}
                </span>
              </div>

              {avatarError && (
                <p className="text-[12px] px-3 py-2 rounded-lg bg-error-container text-on-error-container">
                  {avatarError}
                </p>
              )}

              <div className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-surface-low border border-outline-variant/70">
                <div className="min-w-0">
                  <p className="text-[11px] text-on-surface-variant">当前语言定级</p>
                  <p className="font-headline text-[13.5px] font-bold text-on-surface truncate">
                    {state.settings.levelLabel}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setShowPlacementTest(true);
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  className="min-h-[36px] px-3.5 rounded-full bg-primary-container text-on-primary-container font-headline text-[12px] font-bold whitespace-nowrap shrink-0 cursor-pointer active:scale-[0.97] stitch-transition"
                >
                  {state.latestAssessment ? "重新自测" : "5分钟自测"}
                </button>
              </div>

              {/* Latest Assessment Insight Card (if evaluated) */}
              {state.latestAssessment && (
                <div className="p-3 rounded-lg bg-spark-gold-soft/75 border border-outline-variant text-[12px] space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-headline font-bold text-on-surface">
                      AI 实测定级：{state.latestAssessment.levelLabel}
                    </span>
                    <span className="font-mono text-[11px] text-on-surface-variant">
                      {state.latestAssessment.completedAt}
                    </span>
                  </div>
                  <p className="text-on-surface">优势：{state.latestAssessment.strengthZh}</p>
                  <p className="text-on-surface-variant">建议：{state.latestAssessment.nextFocusZh}</p>
                </div>
              )}

              {/* 4-Card Learning Profile Metrics (Age-Appropriate Student Stats) */}
              <div className="grid grid-cols-2 gap-2.5">
                <div className="p-2.5 rounded-lg bg-surface-low border border-outline-variant">
                  <span className="font-label text-[11px] font-semibold text-on-surface-variant block">
                    国家 / 城市与学籍
                  </span>
                  <span className="font-headline text-[13px] font-bold text-on-surface block truncate mt-0.5">
                    {locationDisplay || "点击下方填写"}
                  </span>
                  <span className="text-[11px] text-on-surface-variant block truncate">
                    {state.settings.grade} · {state.settings.school || "未填写学校"}
                  </span>
                </div>

                <div className="p-2.5 rounded-lg bg-surface-low border border-outline-variant">
                  <span className="font-label text-[11px] font-semibold text-on-surface-variant block">
                    外语学习时长 & 定级
                  </span>
                  <span className="font-headline text-[13px] font-bold text-primary block truncate mt-0.5">
                    {activeLang.label.split(" ")[0]} · {state.settings.studyDuration}
                  </span>
                  <span className="text-[11px] text-on-surface-variant block truncate">
                    {state.settings.levelLabel}
                  </span>
                </div>

                <div className="p-2.5 rounded-lg bg-surface-low border border-outline-variant">
                  <span className="font-label text-[11px] font-semibold text-on-surface-variant block">
                    学习坚持度
                  </span>
                  <span className="font-mono text-[15px] font-bold text-secondary tabular-nums block mt-0.5">
                    {state.checkedInDates.length} 天 · 今日 {todayCount} 次
                  </span>
                  <span className="text-[11px] text-on-surface-variant block">
                    每日目标 {state.settings.dailyMinutesGoal} 分钟
                  </span>
                </div>

                <div className="p-2.5 rounded-lg bg-surface-low border border-outline-variant">
                  <span className="font-label text-[11px] font-semibold text-on-surface-variant block">
                    目标路线 & 动画解锁
                  </span>
                  <span className="font-headline text-[13px] font-bold text-tertiary block truncate mt-0.5">
                    {activeGoal.title.replace("计划", "")}
                  </span>
                  <span className="text-[11px] text-on-surface-variant block truncate">
                    动画已解锁 {state.completedVideoIds.length} 集
                    {state.settings.joinedSquadId ? ` · 小队 ${state.settings.joinedSquadId}` : ""}
                  </span>
                </div>
              </div>

              {/* Cloud Account Sync Bar */}
              <div className="pt-2.5 border-t border-outline-variant flex items-center justify-between gap-2">
                {authLoading ? (
                  <span className="text-[12px] text-on-surface-variant">正在检查云端登录状态...</span>
                ) : user ? (
                  <>
                    <div className="min-w-0">
                      <span className="inline-flex items-center gap-1 font-label text-[11px] font-bold text-success">
                        <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                          cloud_done
                        </span>
                        云端已连接
                      </span>
                      <p className="text-[11px] text-on-surface-variant truncate">
                        {user.displayName || user.email}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={authActionBusy}
                      onClick={() => void handleSignOut()}
                      className="min-h-[34px] px-3 rounded-full bg-surface-low border border-outline-variant text-on-surface-variant font-headline text-[12px] font-bold cursor-pointer active:scale-95 stitch-transition shrink-0"
                    >
                      退出账号
                    </button>
                  </>
                ) : (
                  <>
                    <div className="min-w-0">
                      <span className="font-headline text-[12px] font-bold text-on-surface block">
                        开启云端同步与小队对比
                      </span>
                      <span className="text-[11px] text-on-surface-variant block">
                        登录 Google 账号后可加入邀请码学习小队
                      </span>
                    </div>
                    <button
                      type="button"
                      disabled={authActionBusy}
                      onClick={() => void handleGoogleSignIn()}
                      className="min-h-[36px] px-3.5 rounded-full bg-primary text-on-primary font-headline text-[12px] font-bold shadow-xs cursor-pointer active:scale-95 stitch-transition shrink-0"
                    >
                      {authActionBusy ? "登录中..." : "Google 登录"}
                    </button>
                  </>
                )}
              </div>
            </div>
          </LiquidGlassSurface>

          {/* Editable Student Archive Form */}
          <section className="bg-surface-lowest rounded-xl border border-outline-variant p-4 shadow-sm space-y-3.5">
            <div className="flex items-center justify-between">
              <h3 className="font-headline text-[16px] font-bold text-on-surface">
                编辑学生档案信息
              </h3>
              <span className="font-label text-[11px] font-semibold text-on-surface-variant">
                等级由 5 分钟自测生成
              </span>
            </div>

            <div className="space-y-3">
              {/* Avatar Upload Row */}
              <div className="p-3 rounded-xl bg-surface-low border border-outline-variant flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  {displayAvatar ? (
                    <img
                      src={displayAvatar}
                      alt="当前头像"
                      className="w-11 h-11 rounded-full object-cover border border-primary shrink-0"
                    />
                  ) : (
                    <div className="w-11 h-11 rounded-full bg-primary-container text-primary flex items-center justify-center font-headline text-[16px] font-bold shrink-0">
                      {(childName || "乐").slice(0, 1)}
                    </div>
                  )}
                  <div className="min-w-0">
                    <span className="font-headline text-[13px] font-bold text-on-surface block">
                      小朋友专属头像
                    </span>
                    <span className="text-[11px] text-on-surface-variant block">
                      支持相册上传或拍照，自动居中裁切
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => avatarInputRef.current?.click()}
                    className="min-h-[34px] px-3 rounded-full bg-primary text-on-primary font-headline text-[12px] font-bold cursor-pointer active:scale-95"
                  >
                    上传头像
                  </button>
                  {avatarDataUrl && (
                    <button
                      type="button"
                      onClick={handleRemoveAvatar}
                      className="min-h-[34px] px-2.5 rounded-full bg-surface-lowest border border-outline-variant text-on-surface-variant font-headline text-[11px] font-semibold cursor-pointer"
                    >
                      移除
                    </button>
                  )}
                </div>
              </div>

              <div>
                <label className="font-label text-[12px] font-semibold text-on-surface-variant block mb-1">
                  孩子昵称
                </label>
                <input
                  type="text"
                  maxLength={24}
                  value={childName}
                  onChange={(e) => setChildName(e.target.value)}
                  placeholder="例如：乐乐 / Ethan"
                  className="w-full min-h-[42px] px-3 rounded-lg bg-surface-low border border-outline-variant text-[14px] text-on-surface focus:outline-none focus:border-primary"
                />
              </div>

              {/* Country & City Row */}
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="font-label text-[12px] font-semibold text-on-surface-variant block mb-1">
                    所在国家
                  </label>
                  <input
                    type="text"
                    list="country-suggestions"
                    maxLength={30}
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    placeholder="如：中国 / 法国"
                    className="w-full min-h-[42px] px-3 rounded-lg bg-surface-low border border-outline-variant text-[13px] text-on-surface focus:outline-none focus:border-primary"
                  />
                  <datalist id="country-suggestions">
                    {COUNTRY_PRESETS.map((c) => (
                      <option key={c} value={c} />
                    ))}
                  </datalist>
                </div>

                <div>
                  <label className="font-label text-[12px] font-semibold text-on-surface-variant block mb-1">
                    所在城市
                  </label>
                  <input
                    type="text"
                    maxLength={30}
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="如：上海 / 巴黎"
                    className="w-full min-h-[42px] px-3 rounded-lg bg-surface-low border border-outline-variant text-[13px] text-on-surface focus:outline-none focus:border-primary"
                  />
                </div>
              </div>

              {/* Grade & Study Duration Row */}
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="font-label text-[12px] font-semibold text-on-surface-variant block mb-1">
                    几年级
                  </label>
                  <select
                    value={grade}
                    onChange={(e) => setGrade(e.target.value)}
                    className="w-full min-h-[42px] px-2.5 rounded-lg bg-surface-low border border-outline-variant text-[13px] text-on-surface focus:outline-none focus:border-primary"
                  >
                    {GRADE_OPTIONS.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="font-label text-[12px] font-semibold text-on-surface-variant block mb-1">
                    学习{activeLang.label.split(" ")[0]}的时间
                  </label>
                  <select
                    value={studyDuration}
                    onChange={(e) => setStudyDuration(e.target.value)}
                    className="w-full min-h-[42px] px-2.5 rounded-lg bg-surface-low border border-outline-variant text-[13px] text-on-surface focus:outline-none focus:border-primary"
                  >
                    {STUDY_DURATION_OPTIONS.map((dur) => (
                      <option key={dur} value={dur}>
                        {dur}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="font-label text-[12px] font-semibold text-on-surface-variant block mb-1">
                    所在学校
                  </label>
                  <input
                    type="text"
                    maxLength={60}
                    value={school}
                    onChange={(e) => setSchool(e.target.value)}
                    placeholder="如：星光实验小学"
                    className="w-full min-h-[42px] px-3 rounded-lg bg-surface-low border border-outline-variant text-[13px] text-on-surface focus:outline-none focus:border-primary"
                  />
                </div>

                <div>
                  <label className="font-label text-[12px] font-semibold text-on-surface-variant block mb-1">
                    每日打卡目标
                  </label>
                  <select
                    value={dailyMinutesGoal}
                    onChange={(e) => setDailyMinutesGoal(Number(e.target.value))}
                    className="w-full min-h-[42px] px-2.5 rounded-lg bg-surface-low border border-outline-variant text-[13px] text-on-surface focus:outline-none focus:border-primary"
                  >
                    {[10, 15, 20, 30, 45].map((mins) => (
                      <option key={mins} value={mins}>
                        每天 {mins} 分钟
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Assessment-Derived Language Level Box (No manual guessing!) */}
              <div className="p-3 rounded-xl bg-primary-container/40 border border-primary/30 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <span className="font-label text-[11px] font-semibold text-on-surface-variant block">
                    当前语言水平定级（由 5 分钟自测生成）
                  </span>
                  <span className="font-headline text-[14px] font-bold text-primary block truncate mt-0.5">
                    {state.settings.levelLabel}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setShowPlacementTest(true);
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  className="min-h-[34px] px-3 rounded-full bg-primary text-on-primary font-headline text-[12px] font-bold shrink-0 cursor-pointer active:scale-95"
                >
                  {state.latestAssessment ? "重测" : "去自测"}
                </button>
              </div>

              <div>
                <label className="font-label text-[12px] font-semibold text-on-surface-variant block mb-1">
                  我的学习小目标 / 座右铭
                </label>
                <input
                  type="text"
                  maxLength={80}
                  value={motto}
                  onChange={(e) => setMotto(e.target.value)}
                  placeholder="每天看一集英文动画，勇敢开口说！"
                  className="w-full min-h-[42px] px-3 rounded-lg bg-surface-low border border-outline-variant text-[13px] text-on-surface focus:outline-none focus:border-primary"
                />
              </div>

              <div>
                <span className="font-label text-[12px] font-semibold text-on-surface-variant block mb-1.5">
                  喜欢的动画与阅读主题（最多 6 个）
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {INTEREST_PRESETS.map((tag) => {
                    const selected = interests.includes(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => toggleInterest(tag)}
                        className={`px-3 py-1 rounded-full text-[12px] font-headline font-bold cursor-pointer stitch-transition ${
                          selected
                            ? "bg-primary-container text-on-primary-container border border-primary"
                            : "bg-surface-low text-on-surface-variant border border-outline-variant"
                        }`}
                      >
                        {selected ? `✓ ${tag}` : tag}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {profileNotice && (
              <p className="text-[12px] px-3 py-2 rounded-lg bg-success-soft text-success font-medium">
                {profileNotice}
              </p>
            )}

            <button
              type="button"
              disabled={isSavingProfile}
              onClick={() => void handleSaveProfile()}
              className="w-full min-h-[44px] rounded-full bg-gradient-to-r from-primary to-tertiary text-on-primary font-headline text-[14px] font-bold shadow-sm active:scale-[0.98] stitch-transition cursor-pointer disabled:opacity-55"
            >
              {isSavingProfile ? "保存同步中..." : "保存学生档案"}
            </button>
          </section>
        </div>
      )}

      {/* ================================================================
          SUB-TAB 2: 打卡小队 (Invite-Code Study Squad & Daily Comparison)
      ================================================================ */}
      {subTab === "squad" && (
        <div className="space-y-4 ios-enter">
          {!user ? (
            <section className="bg-surface-lowest rounded-xl border border-outline-variant p-5 shadow-sm text-center space-y-3">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-primary-container text-primary flex items-center justify-center">
                <span className="material-symbols-outlined ms-filled text-[30px]" aria-hidden="true">
                  groups
                </span>
              </div>
              <div className="space-y-1">
                <h2 className="font-headline text-[18px] font-bold text-on-surface">
                  学习打卡小队 · 邀请码 PK
                </h2>
                <p className="text-[13px] text-on-surface-variant leading-relaxed">
                  创建 6 位邀请码小队或输入同学发来的邀请码加入，实时对比每个小伙伴每天的打卡次数、连续天数与动画解锁进度！
                </p>
              </div>
              {squadError && (
                <p className="text-[12px] px-3 py-2 rounded-lg bg-error-container text-on-error-container">
                  {squadError}
                </p>
              )}
              <button
                type="button"
                disabled={authActionBusy || authLoading}
                onClick={() => void handleGoogleSignIn()}
                className="w-full min-h-[44px] rounded-full bg-gradient-to-r from-primary to-tertiary text-on-primary font-headline text-[14px] font-bold shadow-sm cursor-pointer active:scale-[0.98] stitch-transition"
              >
                {authActionBusy ? "连接账号中..." : "使用 Google 账号登录，开启学习小队"}
              </button>
            </section>
          ) : state.settings.joinedSquadId && squadInfo ? (
            <>
              <section className="bg-surface-lowest rounded-xl border border-outline-variant overflow-hidden shadow-sm">
                <div className="bg-gradient-to-r from-primary to-tertiary text-on-primary p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className="font-label text-[11px] font-semibold text-on-primary/85 block">
                        学习打卡小队 · 队长 {squadInfo.ownerName}
                      </span>
                      <h2 className="font-headline text-[18px] font-bold leading-snug truncate">
                        {squadInfo.name}
                      </h2>
                      <p className="text-[12px] text-on-primary/90 mt-0.5">{squadInfo.goalLabel}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleCopyInviteCode(squadInfo.squadId)}
                      className="px-3 py-1.5 rounded-xl bg-surface-lowest text-primary font-mono text-[14px] font-bold tracking-widest shadow-sm cursor-pointer active:scale-95 stitch-transition shrink-0 text-center"
                    >
                      <span className="block leading-none">{squadInfo.squadId}</span>
                      <span className="font-label text-[10px] font-semibold text-on-surface-variant block mt-1">
                        {copiedCode ? "已复制 ✓" : "点此复制邀请码"}
                      </span>
                    </button>
                  </div>

                  <div className="grid grid-cols-3 gap-2 pt-1">
                    <div className="rounded-lg bg-surface-lowest/15 border border-surface-lowest/25 px-2.5 py-2 text-center">
                      <span className="font-mono text-[16px] font-bold block tabular-nums">
                        {squadTodayCheckedInCount}/{Math.max(1, squadMembers.length)}
                      </span>
                      <span className="font-label text-[11px] text-on-primary/90">今日已打卡</span>
                    </div>
                    <div className="rounded-lg bg-surface-lowest/15 border border-surface-lowest/25 px-2.5 py-2 text-center">
                      <span className="font-mono text-[16px] font-bold block tabular-nums">
                        {squadTodayTotalCount} 次
                      </span>
                      <span className="font-label text-[11px] text-on-primary/90">小队今日练习</span>
                    </div>
                    <div className="rounded-lg bg-surface-lowest/15 border border-surface-lowest/25 px-2.5 py-2 text-center">
                      <span className="font-mono text-[16px] font-bold block tabular-nums">
                        {squadTopStreak} 天
                      </span>
                      <span className="font-label text-[11px] text-on-primary/90">小队最高连胜</span>
                    </div>
                  </div>
                </div>

                <div className="px-4 py-2.5 bg-surface-low border-t border-outline-variant flex items-center justify-between gap-2">
                  <button
                    type="button"
                    disabled={squadLoading}
                    onClick={() => void handleSyncNow()}
                    className="inline-flex items-center gap-1 min-h-[34px] px-3 rounded-full bg-primary-container text-on-primary-container font-headline text-[12px] font-bold cursor-pointer active:scale-95 stitch-transition"
                  >
                    <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                      sync
                    </span>
                    <span>同步我的今日进度</span>
                  </button>

                  <button
                    type="button"
                    disabled={squadLoading}
                    onClick={() => void handleLeaveSquad()}
                    className="text-[12px] font-headline font-semibold text-on-surface-variant hover:text-error cursor-pointer"
                  >
                    退出小队
                  </button>
                </div>
              </section>

              {squadNotice && (
                <p className="text-[12px] px-3 py-2 rounded-lg bg-success-soft text-success">
                  {squadNotice}
                </p>
              )}
              {squadError && (
                <p className="text-[12px] px-3 py-2 rounded-lg bg-error-container text-on-error-container">
                  {squadError}
                </p>
              )}

              <section className="bg-surface-lowest rounded-xl border border-outline-variant p-4 shadow-sm space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-headline text-[16px] font-bold text-on-surface">
                    每日打卡进度实时对比（{squadMembers.length} 人）
                  </h3>
                  <span className="font-label text-[11px] font-semibold text-primary">
                    按今日练习排序
                  </span>
                </div>

                <div className="space-y-3">
                  {squadMembers.map((member, index) => {
                    const isMe = member.uid === user.uid;
                    const memberTodayCount = member.todayDate === todayIso ? member.todayCount : 0;
                    const checkedInToday = memberTodayCount > 0;
                    const pct = Math.min(
                      100,
                      Math.round((memberTodayCount / Math.max(1, member.dailyGoalCount)) * 100)
                    );
                    const dateSet = new Set(member.recentDates);
                    if (checkedInToday) dateSet.add(todayIso);

                    return (
                      <article
                        key={member.uid}
                        className={`p-3 rounded-xl border space-y-2.5 ${
                          isMe
                            ? "bg-primary-container/35 border-primary"
                            : "bg-surface-low border-outline-variant"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              className={`w-7 h-7 rounded-full font-mono text-[12px] font-bold inline-flex items-center justify-center shrink-0 ${
                                index === 0
                                  ? "bg-spark-gold text-on-surface"
                                  : index === 1
                                  ? "bg-primary text-on-primary"
                                  : "bg-surface-lowest border border-outline-variant text-on-surface-variant"
                              }`}
                            >
                              #{index + 1}
                            </span>
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="font-headline text-[14px] font-bold text-on-surface truncate">
                                  {member.childName}
                                </span>
                                {isMe && (
                                  <span className="px-1.5 py-0.5 rounded bg-primary text-on-primary text-[10px] font-bold">
                                    我
                                  </span>
                                )}
                              </div>
                              <p className="text-[11px] text-on-surface-variant truncate">
                                {member.grade || "小学"}
                                {member.school ? ` · ${member.school}` : ""}
                              </p>
                            </div>
                          </div>

                          <span
                            className={`px-2.5 py-1 rounded-full font-label text-[11px] font-bold shrink-0 ${
                              checkedInToday
                                ? "bg-success-soft text-success"
                                : "bg-surface-lowest border border-outline-variant text-on-surface-variant"
                            }`}
                          >
                            {checkedInToday ? `今日已打卡 ${memberTodayCount}次` : "今日待打卡"}
                          </span>
                        </div>

                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="text-on-surface-variant">
                              今日进度：{memberTodayCount} / {member.dailyGoalCount} 次任务
                            </span>
                            <span className="font-mono font-bold text-primary tabular-nums">
                              🔥 {member.streakDays}天 · ⭐ {member.xp} · 🎬 {member.completedVideoCount}集
                            </span>
                          </div>
                          <div className="w-full h-2 rounded-full bg-surface-lowest border border-outline-variant/60 overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all duration-300 ${
                                checkedInToday
                                  ? "bg-gradient-to-r from-primary to-tertiary"
                                  : "bg-outline-variant"
                              }`}
                              style={{ width: `${Math.max(checkedInToday ? 14 : 4, pct)}%` }}
                            />
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-1 pt-0.5">
                          <span className="text-[10px] text-on-surface-variant shrink-0">近7日</span>
                          <div className="grid grid-cols-7 gap-1 flex-1 max-w-[210px]">
                            {last7Days.map((day) => {
                              const done = dateSet.has(day.iso);
                              return (
                                <div
                                  key={day.iso}
                                  title={`${day.iso} ${done ? "已打卡" : "未打卡"}`}
                                  className={`h-5 rounded-md font-mono text-[10px] font-bold flex items-center justify-center ${
                                    done
                                      ? "bg-primary text-on-primary"
                                      : "bg-surface-lowest border border-outline-variant text-on-surface-variant/70"
                                  }`}
                                >
                                  {day.shortLabel}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>
            </>
          ) : (
            <div className="space-y-4">
              {squadNotice && (
                <p className="text-[12px] px-3 py-2 rounded-lg bg-success-soft text-success">
                  {squadNotice}
                </p>
              )}
              {squadError && (
                <p className="text-[12px] px-3 py-2 rounded-lg bg-error-container text-on-error-container">
                  {squadError}
                </p>
              )}

              <section className="bg-surface-lowest rounded-xl border border-outline-variant p-4 shadow-sm space-y-3">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined ms-filled text-[22px] text-primary" aria-hidden="true">
                    key
                  </span>
                  <div>
                    <h3 className="font-headline text-[16px] font-bold text-on-surface">
                      输入邀请码加入小队
                    </h3>
                    <p className="text-[12px] text-on-surface-variant">
                      输入同学或家长发来的 6 位邀请码，立即比拼每日打卡！
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    maxLength={6}
                    value={inviteCodeInput}
                    onChange={(e) => setInviteCodeInput(normalizeInviteCode(e.target.value))}
                    placeholder="如：STAR8K"
                    className="flex-1 min-h-[44px] px-3.5 rounded-xl bg-surface-low border border-outline-variant font-mono text-[16px] font-bold tracking-widest uppercase text-on-surface focus:outline-none focus:border-primary"
                  />
                  <button
                    type="button"
                    disabled={squadLoading || inviteCodeInput.length !== 6}
                    onClick={() => void handleJoinSquad()}
                    className="min-h-[44px] px-5 rounded-full bg-primary text-on-primary font-headline text-[13px] font-bold shadow-sm cursor-pointer active:scale-95 stitch-transition disabled:opacity-45 shrink-0"
                  >
                    {squadLoading ? "加入中..." : "加入小队"}
                  </button>
                </div>
              </section>

              <section className="bg-surface-lowest rounded-xl border border-outline-variant p-4 shadow-sm space-y-3">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined ms-filled text-[22px] text-secondary" aria-hidden="true">
                    group_add
                  </span>
                  <div>
                    <h3 className="font-headline text-[16px] font-bold text-on-surface">
                      创建我的打卡小队
                    </h3>
                    <p className="text-[12px] text-on-surface-variant">
                      自动生成专属 6 位邀请码，邀请 2–10 位好朋友一起打卡监督
                    </p>
                  </div>
                </div>

                <div className="space-y-2.5">
                  <div>
                    <label className="font-label text-[12px] font-semibold text-on-surface-variant block mb-1">
                      小队名称
                    </label>
                    <input
                      type="text"
                      maxLength={30}
                      value={newSquadName}
                      onChange={(e) => setNewSquadName(e.target.value)}
                      placeholder={`${state.settings.grade}英语打卡冲刺队`}
                      className="w-full min-h-[42px] px-3 rounded-lg bg-surface-low border border-outline-variant text-[14px] text-on-surface focus:outline-none focus:border-primary"
                    />
                  </div>
                  <div>
                    <label className="font-label text-[12px] font-semibold text-on-surface-variant block mb-1">
                      小队每日打卡约定
                    </label>
                    <input
                      type="text"
                      maxLength={50}
                      value={newSquadGoal}
                      onChange={(e) => setNewSquadGoal(e.target.value)}
                      placeholder="每天 15 分钟动画看听 + 口语打卡"
                      className="w-full min-h-[42px] px-3 rounded-lg bg-surface-low border border-outline-variant text-[13px] text-on-surface focus:outline-none focus:border-primary"
                    />
                  </div>
                </div>

                <button
                  type="button"
                  disabled={squadLoading}
                  onClick={() => void handleCreateSquad()}
                  className="w-full min-h-[44px] rounded-full bg-gradient-to-r from-secondary to-primary text-on-primary font-headline text-[14px] font-bold shadow-sm cursor-pointer active:scale-[0.98] stitch-transition disabled:opacity-50"
                >
                  {squadLoading ? "创建中..." : "创建小队并生成 6 位邀请码"}
                </button>
              </section>
            </div>
          )}
        </div>
      )}

      {/* ================================================================
          SUB-TAB 3: 伙伴捏娃 (Existing AvatarWorkshop Preserved 100%)
      ================================================================ */}
      {subTab === "avatar" && (
        <div className="ios-enter">
          <AvatarWorkshop
            companions={state.companions}
            activeCompanionId={state.activeCompanionId}
            onSelectCompanion={onSelectCompanion}
            onSaveCompanion={onSaveCompanion}
          />
        </div>
      )}
    </div>
  );
}
