import { useState } from "react";
import { AvatarWorkshop } from "./components/AvatarWorkshop";
import { GrowthDashboard } from "./components/GrowthDashboard";
import { MobileSettingsAndDialectPage } from "./components/SettingsDrawer";
import { ReadingWorkshop } from "./components/ReadingWorkshop";
import { SpeakingStudio } from "./components/SpeakingStudio";
import { useLearningStore } from "./lib/store";
import type { MainTab, ThemeId } from "./types/learning";

const NAV_ITEMS: Array<{ id: MainTab; shortLabel: string; icon: string }> = [
  { id: "speak", shortLabel: "口语", icon: "forum" },
  { id: "read", shortLabel: "阅读", icon: "menu_book" },
  { id: "growth", shortLabel: "成长", icon: "emoji_events" },
  { id: "avatar", shortLabel: "捏娃", icon: "face" },
];

const THEME_ICONS: Record<ThemeId, string> = {
  mecha: "auto_awesome",
  dino: "explore",
  patisserie: "bakery_dining",
  forest: "forest",
};

type OverlayPage = null | "settings" | "dialect";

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
  } = useLearningStore();

  const [activeTab, setActiveTab] = useState<MainTab>("speak");
  const [overlayPage, setOverlayPage] = useState<OverlayPage>(null);

  const brandIcon = THEME_ICONS[state.settings.themeId] ?? "auto_awesome";

  const handleTabChange = (tab: MainTab) => {
    setOverlayPage(null);
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="min-h-screen bg-surface-high/60 flex justify-center font-body text-on-surface">
      {/* iOS Mobile App Viewport Shell (100% on phones, centered 430px mobile app on wider screens) */}
      <div className="w-full max-w-[430px] min-h-screen bg-surface sm:border-x sm:border-outline-variant sm:shadow-xl flex flex-col relative">
        {/* iOS Sticky Top Navigation Bar */}
        <header className="sticky top-0 z-30 bg-surface-lowest border-b border-outline-variant">
          {overlayPage ? (
            <div className="px-4 min-h-[56px] flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setOverlayPage(null)}
                className="inline-flex items-center gap-1 min-h-[44px] text-primary font-headline text-[14px] font-bold cursor-pointer active:opacity-75"
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  arrow_back_ios_new
                </span>
                <span>返回</span>
              </button>
              <span className="font-headline text-[16px] font-bold text-on-surface">
                设置与课间游戏
              </span>
              <span className="w-12" aria-hidden="true" />
            </div>
          ) : (
            <div className="px-4 min-h-[56px] flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => handleTabChange("speak")}
                className="inline-flex items-center gap-2 cursor-pointer"
              >
                <span className="w-8 h-8 rounded-lg bg-primary text-on-primary inline-flex items-center justify-center shadow-sm">
                  <span
                    className="material-symbols-outlined ms-filled text-[18px]"
                    aria-hidden="true"
                  >
                    {brandIcon}
                  </span>
                </span>
                <span className="font-headline text-[16px] font-bold text-on-surface">
                  星语岛
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setOverlayPage("settings");
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-1.5 rounded-full bg-primary text-on-primary font-headline text-[12px] font-bold shadow-sm active:scale-[0.96] stitch-transition cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  tune
                </span>
                <span>设置与打卡</span>
              </button>
            </div>
          )}
        </header>

        {/* Mobile Main Scroll Content */}
        <main className="flex-1 px-4 py-4 pb-24 space-y-4">
          {overlayPage ? (
            <MobileSettingsAndDialectPage
              initialFocus={overlayPage}
              settings={state.settings}
              isCheckedInToday={isCheckedInToday}
              streakDays={state.checkedInDates.length}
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

              {activeTab === "avatar" && (
                <AvatarWorkshop
                  companions={state.companions}
                  activeCompanionId={state.activeCompanionId}
                  onSelectCompanion={selectCompanion}
                  onSaveCompanion={saveCompanion}
                />
              )}
            </>
          )}
        </main>

        {/* iOS Fixed Bottom 4-Tab Bar (Always visible, anchored cleanly to mobile shell width) */}
        <nav
          aria-label="iOS 底部导航"
          className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[430px] z-30 bg-surface-lowest border-t border-outline-variant"
        >
          <div className="grid grid-cols-4 h-16 px-2">
            {NAV_ITEMS.map((item) => {
              const active = !overlayPage && activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={active ? "page" : undefined}
                  onClick={() => handleTabChange(item.id)}
                  className={`flex flex-col items-center justify-center gap-0.5 cursor-pointer stitch-transition active:scale-95 ${
                    active ? "text-primary" : "text-on-surface-variant"
                  }`}
                >
                  <span
                    className={`material-symbols-outlined text-[22px] ${active ? "ms-filled" : ""}`}
                    aria-hidden="true"
                  >
                    {item.icon}
                  </span>
                  <span className="font-headline text-[12px] font-bold leading-4">
                    {item.shortLabel}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>
      </div>
    </div>
  );
}
