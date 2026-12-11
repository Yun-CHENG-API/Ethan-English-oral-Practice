import { useEffect, useRef, useState } from "react";
import { onAuthStateChanged, type User } from "firebase/auth";
import { GrowthDashboard } from "./components/GrowthDashboard";
import { OfflineIndicator } from "./components/OfflineIndicator";
import { ProfileAndSquadHub } from "./components/ProfileAndSquadHub";
import { PronunciationCoach } from "./components/PronunciationCoach";
import { PWAInstallButton } from "./components/PWAInstallButton";
import { ReadingWorkshop } from "./components/ReadingWorkshop";
import { MobileSettingsAndDialectPage } from "./components/SettingsDrawer";
import { SpeakingStudio } from "./components/SpeakingStudio";
import { VideoTheater } from "./components/VideoTheater";
import { auth } from "./firebase";
import {
  fetchUserProfile,
  saveVideoSummaryToCloud,
  syncSquadMemberProgress,
  syncUserProfile,
} from "./lib/cloudSync";
import { useLearningStore } from "./lib/store";
import type { MainTab, ThemeId, VideoSummaryRecord } from "./types/learning";

const THEME_ICONS: Record<ThemeId, string> = {
  mecha: "auto_awesome",
  dino: "explore",
  patisserie: "bakery_dining",
  forest: "forest",
};

type OverlayPage = null | "settings" | "dialect";

const PAGE_HEADER_COPY: Record<MainTab, { title: string; subtitle: string }> = {
  speak: {
    title: "口语实战与课本对话",
    subtitle: "防冷场开口脚手架 · 实时发音与语法诊断",
  },
  pronounce: {
    title: "AI 发音教练 · 8 语种",
    subtitle: "免注册 5 词逐音评分 · 每日 5 分钟纠音 · HSKK 模拟",
  },
  video: {
    title: "YouTube 动画与电影看听",
    subtitle: "看完动画概括内容 · 通过 AI 验证解锁下一集",
  },
  read: {
    title: "分级绘本多图工坊",
    subtitle: "蓝思 320L · 用刚学的词读懂 4 个奇幻故事",
  },
  growth: {
    title: "目标路线与成长账本",
    subtitle: "真实开口词句沉淀 · 每日打卡方块热力图",
  },
  profile: {
    title: "个人中心与打卡小队",
    subtitle: "年级学校档案 · 邀请码小队每日打卡进度对比",
  },
};

export default function App() {
  const {
    state,
    activeCompanion,
    activeTextbook,
    isCheckedInToday,
    updateSettings,
    checkInToday,
    addTextbookPack,
    selectTextbookPack,
    recordSpeakingOutcome,
    saveStory,
    saveWritingPortfolio,
    completeQuest,
    saveCompanion,
    selectCompanion,
    solveDialectQuiz,
    setCoachLanguage,
    setMembershipPlan,
    recordPronunciationAttempt,
    recordHskkEvaluation,
    recordToneGameWin,
    recordVideoSummary,
    savePlacementAssessment,
    applyCloudProfile,
  } = useLearningStore();

  const [activeTab, setActiveTab] = useState<MainTab>("speak");
  const [profileInitialSubTab, setProfileInitialSubTab] = useState<"profile" | "squad" | "avatar">(
    "profile"
  );
  const [overlayPage, setOverlayPage] = useState<OverlayPage>(null);
  const [openSnapRequested, setOpenSnapRequested] = useState(false);

  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const hydratedUidRef = useRef<string | null>(null);

  // Listen to Firebase Google Auth state & hydrate cloud profile on sign-in
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthLoading(false);
      if (!firebaseUser) {
        hydratedUidRef.current = null;
      }
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!user || hydratedUidRef.current === user.uid) return;
    hydratedUidRef.current = user.uid;

    void fetchUserProfile(user.uid)
      .then((cloudData) => {
        if (cloudData) {
          applyCloudProfile(cloudData);
        } else {
          return syncUserProfile(user.uid, state);
        }
      })
      .catch((err) => {
        console.warn("Initial profile sync warning:", err);
      });
  }, [user]);

  // Debounced background sync of check-in progress, radar scores & XP to Firestore + Study Squad
  const syncSignature = `${state.xp}|${state.checkedInDates.length}|${
    Object.values(state.dailyCheckInCounts).reduce((a, b) => a + b, 0)
  }|${state.completedVideoIds.length}|${state.settings.joinedSquadId}|${state.settings.targetLanguage}|${state.settings.themeId}|${state.radarScores.speaking},${state.radarScores.listening},${state.radarScores.reading},${state.radarScores.grammar},${state.radarScores.writing}|${state.settings.levelLabel}`;

  useEffect(() => {
    if (!user) return;
    const timer = window.setTimeout(() => {
      void syncUserProfile(user.uid, state).catch((err) => {
        console.warn("Background user sync skipped:", err);
      });
      if (state.settings.joinedSquadId) {
        void syncSquadMemberProgress(user.uid, state.settings.joinedSquadId, state).catch((err) => {
          console.warn("Background squad sync skipped:", err);
        });
      }
    }, 1200);
    return () => window.clearTimeout(timer);
  }, [user, syncSignature]);

  const brandIcon = THEME_ICONS[state.settings.themeId] ?? "auto_awesome";
  const streakDays = state.checkedInDates.length;

  const handleTabChange = (tab: MainTab) => {
    setOverlayPage(null);
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleOpenProfileSubTab = (sub: "profile" | "squad" | "avatar") => {
    setProfileInitialSubTab(sub);
    handleTabChange("profile");
  };

  const handleCenterSnapFab = () => {
    setOverlayPage(null);
    setActiveTab("speak");
    setOpenSnapRequested(true);
  };

  const handleVideoSummaryPassed = (record: VideoSummaryRecord) => {
    recordVideoSummary(record);
    if (user) {
      void saveVideoSummaryToCloud(user.uid, record).catch((err) => {
        console.warn("Cloud video summary save warning:", err);
      });
    }
  };

  const headerMeta = overlayPage
    ? {
        title: overlayPage === "dialect" ? "课间 2 分钟 · 方言小游戏" : "同步设置与主题换肤",
        subtitle: "全局实时生效 · 4 套主题皮肤与家长打卡设置",
      }
    : PAGE_HEADER_COPY[activeTab];

  const isStudioTab =
    !overlayPage && (activeTab === "speak" || activeTab === "pronounce" || activeTab === "video");

  const studioTabIndex = activeTab === "speak" ? 0 : activeTab === "pronounce" ? 1 : 2;

  return (
    <div className="min-h-screen text-on-surface font-body antialiased sm:py-4 sm:px-3">
      {/* Flagship Liquid Glass Mobile Shell */}
      <div className="liquid-shell min-h-screen sm:min-h-[calc(100vh-2rem)] w-full max-w-[436px] mx-auto sm:rounded-[38px] flex flex-col relative pb-28 sm:overflow-x-clip">
        <OfflineIndicator />
        {/* 1. FLOATING TRANSLUCENT LIQUID GLASS TOP BAR */}
        <header className="liquid-glass-header sticky top-0 z-30 px-4 py-3 sm:rounded-t-[38px]">
          <div className="flex items-center justify-between gap-2">
            {overlayPage ? (
              <button
                type="button"
                onClick={() => setOverlayPage(null)}
                className="liquid-glass-pill inline-flex items-center gap-1 min-h-[38px] px-3.5 rounded-full text-on-surface font-headline text-[13px] font-semibold cursor-pointer active:scale-95 stitch-transition"
              >
                <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                  arrow_back_ios_new
                </span>
                <span>返回</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleTabChange("speak")}
                className="flex items-center gap-2.5 min-w-0 cursor-pointer text-left group"
              >
                <span className="w-9 h-9 rounded-2xl liquid-orb-cta text-on-primary inline-flex items-center justify-center shrink-0 transition-transform duration-200 group-active:scale-95">
                  <span
                    className="material-symbols-outlined ms-filled text-[18px]"
                    aria-hidden="true"
                  >
                    {brandIcon}
                  </span>
                </span>
                <div className="min-w-0">
                  <span className="font-headline text-[16px] font-bold tracking-[-0.02em] text-on-surface leading-tight block truncate">
                    星语岛
                  </span>
                  <span className="font-label text-[11px] font-medium text-on-surface-variant leading-none block truncate mt-0.5">
                    {state.settings.childName} · {state.settings.grade}
                  </span>
                </div>
              </button>
            )}

            {/* Minimal Unified Frosted Glass Metric Capsule + PWA Install + Settings Orb */}
            <div className="flex items-center gap-1.5 shrink-0">
              <PWAInstallButton />
              <div className="liquid-glass-pill inline-flex items-center rounded-full p-0.5">
                <button
                  type="button"
                  onClick={() => handleOpenProfileSubTab("squad")}
                  aria-label={`连续打卡 ${streakDays} 天，查看小队对比`}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-on-surface hover:bg-white/60 cursor-pointer active:scale-95 stitch-transition"
                >
                  <span
                    className="material-symbols-outlined ms-filled text-[14px] text-secondary"
                    aria-hidden="true"
                  >
                    local_fire_department
                  </span>
                  <span className="font-mono text-[11.5px] font-semibold tabular-nums">
                    {streakDays}d
                  </span>
                </button>
                <span className="w-px h-3.5 bg-on-surface/10" aria-hidden="true" />
                <button
                  type="button"
                  onClick={() => handleTabChange("growth")}
                  aria-label={`当前经验 ${state.xp} XP`}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-primary hover:bg-white/60 cursor-pointer active:scale-95 stitch-transition"
                >
                  <span
                    className="material-symbols-outlined ms-filled text-[14px]"
                    aria-hidden="true"
                  >
                    stars
                  </span>
                  <span className="font-mono text-[11.5px] font-semibold tabular-nums">
                    {state.xp}
                  </span>
                </button>
              </div>

              <button
                type="button"
                aria-label="同步设置与换肤"
                onClick={() => {
                  setOverlayPage((curr) => (curr === "settings" ? null : "settings"));
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className={`liquid-glass-pill w-9 h-9 rounded-full inline-flex items-center justify-center cursor-pointer active:scale-95 stitch-transition ${
                  overlayPage === "settings" ? "text-primary ring-2 ring-primary/25" : "text-on-surface"
                }`}
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  tune
                </span>
              </button>
            </div>
          </div>
        </header>

        {/* 2. AIRY EDITORIAL TITLE BLOCK + SLIDING LIQUID GLASS STUDIO SWITCHER */}
        <section className="px-4 pt-4 pb-2 space-y-3">
          <div className="px-0.5">
            <h1 className="font-headline text-[22px] font-bold tracking-[-0.03em] text-on-surface leading-tight text-balance">
              {headerMeta.title}
            </h1>
            <p className="font-body text-[12.5px] text-on-surface-variant mt-1 leading-relaxed">
              {headerMeta.subtitle}
            </p>
          </div>

          {isStudioTab && (
            <div
              role="tablist"
              aria-label="口语学习模式切换"
              className="liquid-glass-track relative grid grid-cols-3 p-1 rounded-2xl"
            >
              {/* Animated Sliding Liquid Glass Lens Thumb */}
              <div
                aria-hidden="true"
                className="liquid-glass-thumb pointer-events-none absolute top-1 bottom-1 left-1 w-[calc((100%-8px)/3)] rounded-[13px]"
                style={{ transform: `translateX(${studioTabIndex * 100}%)` }}
              />
              {(
                [
                  { id: "speak", label: "口语对话", icon: "forum" },
                  { id: "pronounce", label: "发音教练", icon: "graphic_eq" },
                  { id: "video", label: "动画看听", icon: "smart_display" },
                ] as const
              ).map((tab) => {
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => handleTabChange(tab.id)}
                    className={`relative z-10 inline-flex items-center justify-center gap-1.5 min-h-[38px] px-2 rounded-[13px] font-headline text-[12.5px] font-semibold whitespace-nowrap cursor-pointer transition-colors duration-200 ${
                      active ? "text-on-surface" : "text-on-surface-variant hover:text-on-surface"
                    }`}
                  >
                    <span
                      className={`material-symbols-outlined text-[16px] transition-colors ${
                        active ? "text-primary ms-filled" : ""
                      }`}
                      aria-hidden="true"
                    >
                      {tab.icon}
                    </span>
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* 3. MAIN SCROLL CONTENT */}
        <main className="flex-1 px-4 pt-2 pb-8 space-y-4">
          {overlayPage ? (
            <MobileSettingsAndDialectPage
              initialFocus={overlayPage}
              settings={state.settings}
              isCheckedInToday={isCheckedInToday}
              streakDays={streakDays}
              xp={state.xp}
              solvedQuizIds={state.dialectQuizSolvedIds}
              onUpdateSettings={updateSettings}
              onCheckInToday={checkInToday}
              onSolveQuiz={solveDialectQuiz}
            />
          ) : (
            <>
              {activeTab === "speak" && (
                <SpeakingStudio
                  settings={state.settings}
                  companion={activeCompanion}
                  textbookPacks={state.textbookPacks}
                  activeTextbook={activeTextbook}
                  openSnapRequested={openSnapRequested}
                  onConsumeSnapRequest={() => setOpenSnapRequested(false)}
                  onSelectTextbook={selectTextbookPack}
                  onAddTextbook={addTextbookPack}
                  onRecordSpeaking={recordSpeakingOutcome}
                  onUpdateSettings={updateSettings}
                  onGoToReading={() => handleTabChange("read")}
                  onOpenDialectBreak={() => {
                    setOverlayPage("dialect");
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                />
              )}

              {activeTab === "pronounce" && (
                <PronunciationCoach
                  coachState={state.pronunciationCoach}
                  voiceName={activeCompanion.voiceName}
                  onSelectLanguage={setCoachLanguage}
                  onSelectPlan={setMembershipPlan}
                  onRecordAssessment={recordPronunciationAttempt}
                  onRecordHskk={recordHskkEvaluation}
                  onRecordGameWin={recordToneGameWin}
                />
              )}

              {activeTab === "video" && (
                <VideoTheater
                  settings={state.settings}
                  companion={activeCompanion}
                  completedVideoIds={state.completedVideoIds}
                  videoSummaries={state.videoSummaries}
                  onChangeTargetLanguage={(lang) => updateSettings({ targetLanguage: lang })}
                  onVideoSummaryPassed={handleVideoSummaryPassed}
                />
              )}

              {activeTab === "read" && (
                <ReadingWorkshop
                  settings={state.settings}
                  companion={activeCompanion}
                  activeTextbook={activeTextbook}
                  masteryWords={state.masteryWords}
                  stories={state.stories}
                  portfolio={state.portfolio}
                  onSaveStory={saveStory}
                  onSaveWriting={saveWritingPortfolio}
                  onOpenDialectBreak={() => {
                    setOverlayPage("dialect");
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                />
              )}

              {activeTab === "growth" && (
                <GrowthDashboard
                  state={state}
                  isCheckedInToday={isCheckedInToday}
                  onCheckInToday={checkInToday}
                  onSelectGoalTrack={(track) => updateSettings({ goalTrack: track })}
                  onCompleteQuest={completeQuest}
                />
              )}

              {activeTab === "profile" && (
                <ProfileAndSquadHub
                  key={profileInitialSubTab}
                  state={state}
                  user={user}
                  authLoading={authLoading}
                  voiceName={activeCompanion.voiceName}
                  initialSubTab={profileInitialSubTab}
                  onUpdateSettings={updateSettings}
                  onSavePlacementAssessment={savePlacementAssessment}
                  onSelectCompanion={selectCompanion}
                  onSaveCompanion={saveCompanion}
                  onCheckInToday={checkInToday}
                  isCheckedInToday={isCheckedInToday}
                />
              )}
            </>
          )}
        </main>

        {/* 4. DETACHED FLOATING LIQUID GLASS ISLAND BOTTOM DOCK */}
        <nav
          aria-label="主导航"
          className="liquid-glass-dock fixed bottom-3.5 left-1/2 -translate-x-1/2 w-[calc(100%-24px)] max-w-[408px] rounded-[28px] px-2 py-1.5 z-30"
        >
          <div className="grid grid-cols-5 items-center">
            <button
              type="button"
              aria-current={isStudioTab ? "page" : undefined}
              onClick={() => handleTabChange("speak")}
              className={`flex flex-col items-center justify-center gap-0.5 min-h-[48px] rounded-2xl cursor-pointer stitch-transition active:scale-95 ${
                isStudioTab
                  ? "bg-white/75 text-primary shadow-xs"
                  : "text-on-surface-variant hover:text-on-surface"
              }`}
            >
              <span
                className={`material-symbols-outlined text-[21px] ${
                  isStudioTab ? "ms-filled" : ""
                }`}
                aria-hidden="true"
              >
                record_voice_over
              </span>
              <span className="font-headline text-[10.5px] font-semibold leading-none">口语</span>
            </button>

            <button
              type="button"
              aria-current={!overlayPage && activeTab === "read" ? "page" : undefined}
              onClick={() => handleTabChange("read")}
              className={`flex flex-col items-center justify-center gap-0.5 min-h-[48px] rounded-2xl cursor-pointer stitch-transition active:scale-95 ${
                !overlayPage && activeTab === "read"
                  ? "bg-white/75 text-primary shadow-xs"
                  : "text-on-surface-variant hover:text-on-surface"
              }`}
            >
              <span
                className={`material-symbols-outlined text-[21px] ${
                  !overlayPage && activeTab === "read" ? "ms-filled" : ""
                }`}
                aria-hidden="true"
              >
                menu_book
              </span>
              <span className="font-headline text-[10.5px] font-semibold leading-none">绘本</span>
            </button>

            {/* Center Sculpted Liquid Glass Camera Orb */}
            <div className="flex flex-col items-center justify-center">
              <button
                type="button"
                aria-label="拍课本变实战"
                onClick={handleCenterSnapFab}
                className="liquid-orb-cta w-12 h-12 -mt-4 rounded-full text-on-primary inline-flex items-center justify-center active:scale-92 stitch-transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <span
                  className="material-symbols-outlined ms-filled text-[23px]"
                  aria-hidden="true"
                >
                  photo_camera
                </span>
              </button>
              <span className="font-headline text-[10px] font-semibold text-primary mt-1 leading-none">
                拍课本
              </span>
            </div>

            <button
              type="button"
              aria-current={!overlayPage && activeTab === "growth" ? "page" : undefined}
              onClick={() => handleTabChange("growth")}
              className={`flex flex-col items-center justify-center gap-0.5 min-h-[48px] rounded-2xl cursor-pointer stitch-transition active:scale-95 ${
                !overlayPage && activeTab === "growth"
                  ? "bg-white/75 text-primary shadow-xs"
                  : "text-on-surface-variant hover:text-on-surface"
              }`}
            >
              <span
                className={`material-symbols-outlined text-[21px] ${
                  !overlayPage && activeTab === "growth" ? "ms-filled" : ""
                }`}
                aria-hidden="true"
              >
                emoji_events
              </span>
              <span className="font-headline text-[10.5px] font-semibold leading-none">成长</span>
            </button>

            <button
              type="button"
              aria-current={!overlayPage && activeTab === "profile" ? "page" : undefined}
              onClick={() => handleOpenProfileSubTab("profile")}
              className={`flex flex-col items-center justify-center gap-0.5 min-h-[48px] rounded-2xl cursor-pointer stitch-transition active:scale-95 ${
                !overlayPage && activeTab === "profile"
                  ? "bg-white/75 text-primary shadow-xs"
                  : "text-on-surface-variant hover:text-on-surface"
              }`}
            >
              <span
                className={`material-symbols-outlined text-[21px] ${
                  !overlayPage && activeTab === "profile" ? "ms-filled" : ""
                }`}
                aria-hidden="true"
              >
                account_circle
              </span>
              <span className="font-headline text-[10.5px] font-semibold leading-none">我的</span>
            </button>
          </div>
        </nav>
      </div>
    </div>
  );
}
