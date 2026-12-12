import { useEffect, useState } from "react";
import {
  DEFAULT_COMPANIONS,
  INITIAL_GRAMMAR_RECORDS,
  INITIAL_MASTERY_WORDS,
  SAMPLE_TEXTBOOKS,
} from "../data/presets";
import { createSeedWeakPhonemes } from "../data/pronunciationPresets";
import type {
  AccentProgressPoint,
  AdaptiveStory,
  AppState,
  CoachLanguageId,
  Companion,
  ErrorLogItem,
  HskkEvaluation,
  MembershipPlanId,
  OralDiagnosis,
  PronunciationAssessment,
  TextbookPack,
  UnifiedSettings,
  VoiceSnapshot,
  WritingPortfolioItem,
} from "../types/learning";

const STORAGE_KEY = "lingospark_state_v2";

function getOffsetDateIso(daysAgo: number): string {
  const d = new Date(Date.now() - daysAgo * 86400000);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function getTodayIso(): string {
  return getOffsetDateIso(0);
}

function getYesterdayIso(): string {
  return getOffsetDateIso(1);
}

function createSeedDailyCounts(): Record<string, number> {
  return {
    [getOffsetDateIso(1)]: 4,
    [getOffsetDateIso(2)]: 5,
    [getOffsetDateIso(3)]: 2,
    [getOffsetDateIso(5)]: 3,
    [getOffsetDateIso(6)]: 1,
    [getOffsetDateIso(8)]: 5,
    [getOffsetDateIso(10)]: 3,
    [getOffsetDateIso(12)]: 2,
  };
}

function createSeedAccentHistory(): AccentProgressPoint[] {
  return [
    {
      id: "acc_seed_1",
      date: getOffsetDateIso(10),
      label: "起始测音",
      languageId: "en",
      overallScore: 72,
      toneScore: 70,
      phonemeScore: 73,
    },
    {
      id: "acc_seed_2",
      date: getOffsetDateIso(7),
      label: "开口跟读",
      languageId: "en",
      overallScore: 76,
      toneScore: 75,
      phonemeScore: 77,
    },
    {
      id: "acc_seed_3",
      date: getOffsetDateIso(4),
      label: "错音复测",
      languageId: "zh",
      overallScore: 80,
      toneScore: 79,
      phonemeScore: 81,
    },
    {
      id: "acc_seed_4",
      date: getOffsetDateIso(2),
      label: "5词测音",
      languageId: "en",
      overallScore: 84,
      toneScore: 83,
      phonemeScore: 85,
    },
    {
      id: "acc_seed_5",
      date: getOffsetDateIso(1),
      label: "日常开口",
      languageId: "en",
      overallScore: 87,
      toneScore: 86,
      phonemeScore: 88,
    },
  ];
}

function incrementDailyCount(
  counts: Record<string, number> | undefined,
  dateIso: string,
  delta = 1
): Record<string, number> {
  const base = counts ?? {};
  return {
    ...base,
    [dateIso]: (base[dateIso] ?? 0) + delta,
  };
}

function createInitialState(): AppState {
  return {
    settings: {
      childName: "乐乐",
      country: "中国",
      city: "上海",
      studyDuration: "1 - 2 年",
      avatarDataUrl: "",
      grade: "小学三年级",
      school: "星光实验小学",
      motto: "每天看一集英文动画，勇敢开口说！",
      levelLabel: "待完成 5 分钟水平自测",
      interests: ["皮克斯动画", "恐龙探险", "自然科普"],
      joinedSquadId: "",
      targetLanguage: "en",
      goalTrack: "textbook_mastery",
      difficultyLevel: "standard",
      themeId: "mecha",
      dailyMinutesGoal: 15,
      dialectBreakEnabled: true,
      preferredDialectId: "sichuan",
      slowSpeech: false,
      showChineseHelper: true,
    },
    companions: DEFAULT_COMPANIONS,
    activeCompanionId: DEFAULT_COMPANIONS[0].id,
    textbookPacks: SAMPLE_TEXTBOOKS,
    activeTextbookId: SAMPLE_TEXTBOOKS[0].id,
    masteryWords: INITIAL_MASTERY_WORDS,
    grammarRecords: INITIAL_GRAMMAR_RECORDS,
    errorLogs: [
      {
        id: "err_seed_1",
        date: getYesterdayIso(),
        original: "I very like go picnic with friend.",
        corrected: "I really like going on a picnic with my friends.",
        tipZh: "英语里不能说 very like，改用 really like；like 后动词要加 -ing。",
        pronunciationTipZh: "注意 picnic 重音在第一音节 PIC-nic，friends 尾音 /dz/ 要轻轻发出来。",
        tagZh: "固定搭配",
      },
    ],
    stories: [],
    portfolio: [],
    completedQuestIds: [],
    checkedInDates: Object.keys(createSeedDailyCounts()),
    dailyCheckInCounts: createSeedDailyCounts(),
    xp: 120,
    totalSpokenTurns: 6,
    totalReadingWords: 180,
    dialectQuizSolvedIds: [],
    pronunciationCoach: {
      selectedLanguage: "zh",
      membershipPlan: "free",
      dailyUsageDate: getTodayIso(),
      dailyFreeChecksUsed: 0,
      dailyFreeLimit: 5,
      completedFreeTestsCount: 0,
      weakPhonemes: createSeedWeakPhonemes(getTodayIso()).map((w) => ({
        ...w,
        initialScore: w.lastScore,
      })),
      hskkHistory: [],
      gameHighScore: 0,
      accentHistory: createSeedAccentHistory(),
      voiceSnapshots: {
        first: null,
        latest: null,
      },
    },
    completedVideoIds: [],
    videoSummaries: [],
    radarScores: {
      speaking: 62,
      listening: 68,
      reading: 65,
      grammar: 58,
      writing: 55,
    },
    latestAssessment: null,
  };
}

export function loadInitialState(): AppState {
  if (typeof window === "undefined") return createInitialState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw) as Partial<AppState>;
    const defaults = createInitialState();
    const mergedCounts: Record<string, number> = {
      ...(parsed.dailyCheckInCounts ?? defaults.dailyCheckInCounts),
    };
    const mergedDates = new Set<string>(parsed.checkedInDates ?? defaults.checkedInDates);
    for (const dateIso of mergedDates) {
      if (!mergedCounts[dateIso]) {
        mergedCounts[dateIso] = 1;
      }
    }
    for (const dateIso of Object.keys(mergedCounts)) {
      if (mergedCounts[dateIso] > 0) mergedDates.add(dateIso);
    }

    return {
      ...defaults,
      ...parsed,
      checkedInDates: Array.from(mergedDates),
      dailyCheckInCounts: mergedCounts,
      completedVideoIds: Array.isArray(parsed.completedVideoIds) ? parsed.completedVideoIds : [],
      videoSummaries: Array.isArray(parsed.videoSummaries) ? parsed.videoSummaries : [],
      radarScores: {
        ...defaults.radarScores,
        ...(parsed.radarScores ?? {}),
      },
      latestAssessment: parsed.latestAssessment ?? null,
      settings: {
        ...defaults.settings,
        ...(parsed.settings ?? {}),
        interests:
          Array.isArray(parsed.settings?.interests) && parsed.settings.interests.length > 0
            ? parsed.settings.interests
            : defaults.settings.interests,
      },
      companions: (() => {
        if (!parsed.companions || parsed.companions.length === 0) return defaults.companions;
        const defaultById = new Map(defaults.companions.map((c) => [c.id, c]));
        const upgraded = parsed.companions.map((saved) => {
          const freshDefault = defaultById.get(saved.id);
          if (freshDefault) {
            return {
              ...freshDefault,
              moodTag: saved.moodTag ?? freshDefault.moodTag,
              studioBackdrop: saved.studioBackdrop ?? freshDefault.studioBackdrop,
            };
          }
          // Migrate legacy custom SVG, star_ portraits, or removed reference molds onto original 3D blind-box molds
          const removedMoldIds = new Set(["mold_zoe", "mold_leo", "mold_nova", "mold_milo"]);
          const isLegacyImage =
            !saved.portraitUrl ||
            saved.portraitUrl.includes("star_") ||
            saved.portraitUrl.includes("doll_zoe_") ||
            saved.portraitUrl.includes("doll_leo_") ||
            saved.portraitUrl.includes("doll_nova_") ||
            saved.portraitUrl.includes("doll_milo_") ||
            (saved.dollMoldId ? removedMoldIds.has(saved.dollMoldId) : false);
          if (isLegacyImage) {
            const matchedDefault =
              defaults.companions.find((d) => d.personality === saved.personality) ??
              defaults.companions[0];
            return {
              ...saved,
              avatarMode: "portrait" as const,
              portraitUrl: matchedDefault.portraitUrl,
              dollMoldId: matchedDefault.dollMoldId,
              moodTag: saved.moodTag ?? matchedDefault.moodTag,
              studioBackdrop: saved.studioBackdrop ?? matchedDefault.studioBackdrop,
              outfitNoteZh: matchedDefault.outfitNoteZh,
              editionCode: saved.editionCode ?? "CUSTOM",
            };
          }
          return saved;
        });
        const existingIds = new Set(upgraded.map((c) => c.id));
        const missingDefaults = defaults.companions.filter((d) => !existingIds.has(d.id));
        return [...upgraded, ...missingDefaults];
      })(),
      textbookPacks:
        parsed.textbookPacks && parsed.textbookPacks.length > 0
          ? parsed.textbookPacks
          : defaults.textbookPacks,
      pronunciationCoach: (() => {
        const saved = parsed.pronunciationCoach;
        const today = getTodayIso();
        if (!saved) return defaults.pronunciationCoach;
        const sameDay = saved.dailyUsageDate === today;
        return {
          ...defaults.pronunciationCoach,
          ...saved,
          dailyUsageDate: today,
          dailyFreeChecksUsed: sameDay ? (saved.dailyFreeChecksUsed ?? 0) : 0,
          weakPhonemes:
            Array.isArray(saved.weakPhonemes) && saved.weakPhonemes.length > 0
              ? saved.weakPhonemes.map((w) => ({
                  ...w,
                  initialScore: w.initialScore ?? w.lastScore,
                }))
              : defaults.pronunciationCoach.weakPhonemes,
          hskkHistory: Array.isArray(saved.hskkHistory) ? saved.hskkHistory : [],
          accentHistory:
            Array.isArray(saved.accentHistory) && saved.accentHistory.length > 0
              ? saved.accentHistory
              : defaults.pronunciationCoach.accentHistory,
          voiceSnapshots: {
            first: saved.voiceSnapshots?.first ?? null,
            latest: saved.voiceSnapshots?.latest ?? null,
          },
        };
      })(),
    };
  } catch {
    return createInitialState();
  }
}

export function useLearningStore() {
  const [state, setState] = useState<AppState>(loadInitialState);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota issues gracefully
    }
  }, [state]);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", state.settings.themeId);
  }, [state.settings.themeId]);

  const updateSettings = (patch: Partial<UnifiedSettings>) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
  };

  const checkInToday = () => {
    const today = getTodayIso();
    setState((prev) => {
      if (prev.checkedInDates.includes(today)) return prev;
      return {
        ...prev,
        checkedInDates: [...prev.checkedInDates, today],
        dailyCheckInCounts: incrementDailyCount(prev.dailyCheckInCounts, today, 1),
        xp: prev.xp + 25,
      };
    });
  };

  const addTextbookPack = (pack: TextbookPack) => {
    const today = getTodayIso();
    setState((prev) => {
      const existingWords = new Set(prev.masteryWords.map((w) => w.word.toLowerCase()));
      const newWords = pack.vocabulary
        .filter((v) => !existingWords.has(v.word.toLowerCase()))
        .map((v) => ({
          word: v.word,
          phonetic: v.phonetic || "",
          meaningZh: v.meaningZh,
          source: "textbook" as const,
          spokenCount: 0,
          status: "new" as const,
          lastPracticedAt: today,
        }));

      const nextCheckedIn = prev.checkedInDates.includes(today)
        ? prev.checkedInDates
        : [...prev.checkedInDates, today];

      return {
        ...prev,
        textbookPacks: [pack, ...prev.textbookPacks],
        activeTextbookId: pack.id,
        masteryWords: [...newWords, ...prev.masteryWords],
        checkedInDates: nextCheckedIn,
        dailyCheckInCounts: incrementDailyCount(prev.dailyCheckInCounts, today, 1),
        xp: prev.xp + 20,
      };
    });
  };

  const selectTextbookPack = (id: string) => {
    setState((prev) => ({ ...prev, activeTextbookId: id }));
  };

  const recordSpeakingOutcome = (
    userUtterance: string,
    diagnosis: OralDiagnosis,
    activeTextbookId: string
  ) => {
    const today = getTodayIso();
    setState((prev) => {
      // 1. Update textbook mission checkmarks
      const updatedPacks = prev.textbookPacks.map((pack) => {
        if (pack.id !== activeTextbookId) return pack;
        const completedSet = new Set(diagnosis.completedMissionIds || []);
        const lowerUtterance = userUtterance.toLowerCase();
        return {
          ...pack,
          missions: pack.missions.map((m) => {
            if (m.completed) return m;
            const phraseMatches = m.targetPhrase
              .toLowerCase()
              .split("/")
              .some((part) => part.trim().length > 2 && lowerUtterance.includes(part.trim()));
            return completedSet.has(m.id) || phraseMatches ? { ...m, completed: true } : m;
          }),
        };
      });

      // 2. Update mastery words (words actually spoken!)
      const nextWords = [...prev.masteryWords];
      const usedList = new Set(
        (diagnosis.usedVocab || []).map((w) => w.trim().toLowerCase()).filter(Boolean)
      );
      if (diagnosis.keyWord?.word) {
        usedList.add(diagnosis.keyWord.word.trim().toLowerCase());
      }

      for (const wordLower of usedList) {
        const idx = nextWords.findIndex((w) => w.word.toLowerCase() === wordLower);
        if (idx >= 0) {
          const updatedCount = nextWords[idx].spokenCount + 1;
          nextWords[idx] = {
            ...nextWords[idx],
            spokenCount: updatedCount,
            status: updatedCount >= 3 ? "mastered" : "practicing",
            lastPracticedAt: today,
          };
        } else {
          const isKey = diagnosis.keyWord?.word.toLowerCase() === wordLower;
          nextWords.unshift({
            word: isKey ? diagnosis.keyWord!.word : wordLower,
            phonetic: isKey ? diagnosis.keyWord!.phonetic : "",
            meaningZh: isKey ? diagnosis.keyWord!.meaningZh : "口语实战新词",
            source: "speaking",
            spokenCount: 1,
            status: "practicing",
            lastPracticedAt: today,
          });
        }
      }

      // 3. Update activated grammar
      const nextGrammar = [...prev.grammarRecords];
      if (diagnosis.activatedGrammar && diagnosis.activatedGrammar.trim()) {
        const pattern = diagnosis.activatedGrammar.trim();
        const gIdx = nextGrammar.findIndex(
          (g) => g.pattern.toLowerCase() === pattern.toLowerCase()
        );
        if (gIdx >= 0) {
          nextGrammar[gIdx] = {
            ...nextGrammar[gIdx],
            usedCount: nextGrammar[gIdx].usedCount + 1,
            lastUsedAt: today,
          };
        } else {
          nextGrammar.unshift({
            pattern,
            explanationZh: diagnosis.grammarTipZh || "口语已激活句型",
            usedCount: 1,
            lastUsedAt: today,
          });
        }
      }

      // 4. Append error log if there's an actual correction different from input
      const nextErrors = [...prev.errorLogs];
      const normalizedOrig = userUtterance.trim().toLowerCase().replace(/[.!?]/g, "");
      const normalizedCorr = (diagnosis.correctedSentence || "")
        .trim()
        .toLowerCase()
        .replace(/[.!?]/g, "");
      if (normalizedCorr && normalizedOrig && normalizedOrig !== normalizedCorr) {
        const item: ErrorLogItem = {
          id: `err_${Date.now()}`,
          date: today,
          original: userUtterance.trim(),
          corrected: diagnosis.correctedSentence.trim(),
          tipZh: diagnosis.grammarTipZh,
          pronunciationTipZh: diagnosis.pronunciationTipZh,
          tagZh: diagnosis.errorTagZh || "表达优化",
        };
        nextErrors.unshift(item);
      }

      // 5. Auto check-in today on real speaking turn & append accent progress point
      const nextCheckedIn = prev.checkedInDates.includes(today)
        ? prev.checkedInDates
        : [...prev.checkedInDates, today];
      const estimatedScore = Math.min(96, Math.max(70, 62 + diagnosis.stars * 7));
      const speakPoint: AccentProgressPoint = {
        id: `acc_spk_${Date.now()}`,
        date: today,
        label: "开口对话",
        languageId: prev.settings.targetLanguage,
        overallScore: estimatedScore,
        toneScore: estimatedScore,
        phonemeScore: estimatedScore,
      };
      const nextAccentHistory = [
        ...(prev.pronunciationCoach.accentHistory ?? []),
        speakPoint,
      ].slice(-18);

      return {
        ...prev,
        textbookPacks: updatedPacks,
        masteryWords: nextWords.slice(0, 120),
        grammarRecords: nextGrammar.slice(0, 40),
        errorLogs: nextErrors.slice(0, 30),
        checkedInDates: nextCheckedIn,
        dailyCheckInCounts: incrementDailyCount(prev.dailyCheckInCounts, today, 1),
        totalSpokenTurns: prev.totalSpokenTurns + 1,
        xp: prev.xp + 15 + (diagnosis.stars >= 4 ? 5 : 0),
        pronunciationCoach: {
          ...prev.pronunciationCoach,
          accentHistory: nextAccentHistory,
        },
      };
    });
  };

  const saveStory = (story: AdaptiveStory) => {
    const today = getTodayIso();
    const wordCount = story.paragraphs.join(" ").split(/\s+/).filter(Boolean).length;
    setState((prev) => ({
      ...prev,
      stories: [story, ...prev.stories].slice(0, 15),
      totalReadingWords: prev.totalReadingWords + wordCount,
      checkedInDates: prev.checkedInDates.includes(today)
        ? prev.checkedInDates
        : [...prev.checkedInDates, today],
      dailyCheckInCounts: incrementDailyCount(prev.dailyCheckInCounts, today, 1),
      xp: prev.xp + 20,
    }));
  };

  const saveWritingPortfolio = (item: WritingPortfolioItem) => {
    const today = getTodayIso();
    setState((prev) => ({
      ...prev,
      portfolio: [item, ...prev.portfolio].slice(0, 20),
      checkedInDates: prev.checkedInDates.includes(today)
        ? prev.checkedInDates
        : [...prev.checkedInDates, today],
      dailyCheckInCounts: incrementDailyCount(prev.dailyCheckInCounts, today, 1),
      xp: prev.xp + 35,
    }));
  };

  const recordStoryReward = (xpReward = 35) => {
    const today = getTodayIso();
    setState((prev) => ({
      ...prev,
      checkedInDates: prev.checkedInDates.includes(today)
        ? prev.checkedInDates
        : [...prev.checkedInDates, today],
      dailyCheckInCounts: incrementDailyCount(prev.dailyCheckInCounts, today, 1),
      xp: prev.xp + xpReward,
    }));
  };

  const completeQuest = (questId: string, xpReward: number) => {
    const today = getTodayIso();
    setState((prev) => {
      const already = prev.completedQuestIds.includes(questId);
      return {
        ...prev,
        completedQuestIds: already ? prev.completedQuestIds : [...prev.completedQuestIds, questId],
        checkedInDates: prev.checkedInDates.includes(today)
          ? prev.checkedInDates
          : [...prev.checkedInDates, today],
        dailyCheckInCounts: incrementDailyCount(prev.dailyCheckInCounts, today, 1),
        xp: already ? prev.xp + 10 : prev.xp + xpReward,
      };
    });
  };

  const saveCompanion = (companion: Companion, setActive = true) => {
    setState((prev) => {
      const exists = prev.companions.some((c) => c.id === companion.id);
      const nextCompanions = exists
        ? prev.companions.map((c) => (c.id === companion.id ? companion : c))
        : [companion, ...prev.companions];
      return {
        ...prev,
        companions: nextCompanions,
        activeCompanionId: setActive ? companion.id : prev.activeCompanionId,
      };
    });
  };

  const selectCompanion = (id: string) => {
    setState((prev) => ({ ...prev, activeCompanionId: id }));
  };

  const solveDialectQuiz = (quizId: string) => {
    setState((prev) => {
      if (prev.dialectQuizSolvedIds.includes(quizId)) return prev;
      return {
        ...prev,
        dialectQuizSolvedIds: [...prev.dialectQuizSolvedIds, quizId],
      };
    });
  };

  const setCoachLanguage = (lang: CoachLanguageId) => {
    setState((prev) => ({
      ...prev,
      pronunciationCoach: {
        ...prev.pronunciationCoach,
        selectedLanguage: lang,
      },
    }));
  };

  const setMembershipPlan = (plan: MembershipPlanId) => {
    setState((prev) => ({
      ...prev,
      pronunciationCoach: {
        ...prev.pronunciationCoach,
        membershipPlan: plan,
      },
    }));
  };

  const recordPronunciationAttempt = (
    assessment: PronunciationAssessment,
    meta: {
      phonetic?: string;
      meaningZh?: string;
      countTowardDailyFreeLimit?: boolean;
      completedFull5WordTest?: boolean;
      audioDataUrl?: string;
    } = {}
  ) => {
    const today = getTodayIso();
    const nextDateIso = (days: number) => {
      const d = new Date(Date.now() + days * 86400000);
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    };

    setState((prev) => {
      const pc = prev.pronunciationCoach;
      const isSameDay = pc.dailyUsageDate === today;
      const currentUsed = isSameDay ? pc.dailyFreeChecksUsed : 0;
      const nextUsed =
        meta.countTowardDailyFreeLimit && pc.membershipPlan === "free"
          ? currentUsed + 1
          : currentUsed;

      // Update or add weak phoneme card for SRS spaced repetition, preserving initialScore to measure improvement!
      const nextWeak = [...pc.weakPhonemes];
      const existingIdx = nextWeak.findIndex(
        (c) =>
          c.word.toLowerCase() === assessment.targetText.trim().toLowerCase() &&
          c.languageId === assessment.languageId
      );

      if (assessment.overallScore < 88 || existingIdx >= 0) {
        const focusTag =
          assessment.weakFocusTags[0] ||
          assessment.units.find((u) => u.status !== "accurate")?.toneLabel ||
          "声调与音准";
        const tipZh =
          assessment.mouthGuideZh ||
          assessment.units.find((u) => u.status !== "accurate")?.tipZh ||
          assessment.summaryZh;

        if (existingIdx >= 0) {
          const prevCard = nextWeak[existingIdx];
          const passed = assessment.overallScore >= 85;
          const nextInterval = passed
            ? Math.min(14, Math.max(1, prevCard.intervalDays * 2))
            : 1;
          nextWeak[existingIdx] = {
            ...prevCard,
            initialScore: prevCard.initialScore ?? prevCard.lastScore,
            lastScore: assessment.overallScore,
            tipZh,
            focusTag,
            intervalDays: nextInterval,
            dueDate: passed ? nextDateIso(nextInterval) : today,
            reviewCount: prevCard.reviewCount + 1,
          };
        } else {
          nextWeak.unshift({
            id: `wp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            languageId: assessment.languageId,
            word: assessment.targetText.trim(),
            phonetic:
              meta.phonetic ||
              assessment.units.map((u) => u.phonetic).filter(Boolean).join(" "),
            meaningZh: meta.meaningZh || assessment.summaryZh.slice(0, 26),
            focusTag,
            tipZh,
            initialScore: assessment.overallScore,
            lastScore: assessment.overallScore,
            intervalDays: 1,
            dueDate: today,
            reviewCount: 0,
          });
        }
      }

      const accentPoint: AccentProgressPoint = {
        id: `acc_${Date.now()}`,
        date: today,
        label: assessment.targetText.trim().slice(0, 12),
        languageId: assessment.languageId,
        overallScore: assessment.overallScore,
        toneScore: assessment.toneAccuracyScore,
        phonemeScore: assessment.phonemeAccuracyScore,
      };
      const nextAccentHistory = [...(pc.accentHistory ?? []), accentPoint].slice(-18);

      // Save lightweight real voice before/after snapshots (capped at ~220KB base64 for safe localStorage)
      let nextSnapshots = pc.voiceSnapshots ?? { first: null, latest: null };
      if (meta.audioDataUrl && meta.audioDataUrl.length < 220_000) {
        const snap: VoiceSnapshot = {
          id: `vs_${Date.now()}`,
          word: assessment.targetText.trim().slice(0, 24),
          languageId: assessment.languageId,
          score: assessment.overallScore,
          date: today,
          audioDataUrl: meta.audioDataUrl,
        };
        nextSnapshots = {
          first: nextSnapshots.first ?? snap,
          latest: snap,
        };
      }

      const nextCheckedIn = prev.checkedInDates.includes(today)
        ? prev.checkedInDates
        : [...prev.checkedInDates, today];

      return {
        ...prev,
        checkedInDates: nextCheckedIn,
        dailyCheckInCounts: incrementDailyCount(prev.dailyCheckInCounts, today, 1),
        xp: prev.xp + (meta.completedFull5WordTest ? 30 : 12),
        pronunciationCoach: {
          ...pc,
          dailyUsageDate: today,
          dailyFreeChecksUsed: nextUsed,
          completedFreeTestsCount:
            pc.completedFreeTestsCount + (meta.completedFull5WordTest ? 1 : 0),
          weakPhonemes: nextWeak.slice(0, 30),
          accentHistory: nextAccentHistory,
          voiceSnapshots: nextSnapshots,
        },
      };
    });
  };

  const recordHskkEvaluation = (evaluation: HskkEvaluation) => {
    const today = getTodayIso();
    setState((prev) => ({
      ...prev,
      checkedInDates: prev.checkedInDates.includes(today)
        ? prev.checkedInDates
        : [...prev.checkedInDates, today],
      dailyCheckInCounts: incrementDailyCount(prev.dailyCheckInCounts, today, 1),
      xp: prev.xp + 35,
      pronunciationCoach: {
        ...prev.pronunciationCoach,
        hskkHistory: [evaluation, ...prev.pronunciationCoach.hskkHistory].slice(0, 15),
      },
    }));
  };

  const recordToneGameWin = (score: number) => {
    const today = getTodayIso();
    setState((prev) => ({
      ...prev,
      checkedInDates: prev.checkedInDates.includes(today)
        ? prev.checkedInDates
        : [...prev.checkedInDates, today],
      dailyCheckInCounts: incrementDailyCount(prev.dailyCheckInCounts, today, 1),
      xp: prev.xp + 15,
      pronunciationCoach: {
        ...prev.pronunciationCoach,
        gameHighScore: Math.max(prev.pronunciationCoach.gameHighScore, score),
      },
    }));
  };

  const recordVideoSummary = (record: import("../types/learning").VideoSummaryRecord) => {
    const today = getTodayIso();
    setState((prev) => {
      const alreadyCompleted = prev.completedVideoIds.includes(record.videoId);
      const nextCompleted = alreadyCompleted
        ? prev.completedVideoIds
        : [...prev.completedVideoIds, record.videoId];
      const nextCheckedIn = prev.checkedInDates.includes(today)
        ? prev.checkedInDates
        : [...prev.checkedInDates, today];
      return {
        ...prev,
        completedVideoIds: nextCompleted,
        videoSummaries: [record, ...prev.videoSummaries].slice(0, 30),
        checkedInDates: nextCheckedIn,
        dailyCheckInCounts: incrementDailyCount(prev.dailyCheckInCounts, today, 1),
        xp: prev.xp + (alreadyCompleted ? 10 : 25),
      };
    });
  };

  const savePlacementAssessment = (
    result: import("../types/learning").PlacementAssessmentResult
  ) => {
    const today = getTodayIso();
    setState((prev) => ({
      ...prev,
      radarScores: result.radarScores,
      latestAssessment: result,
      settings: {
        ...prev.settings,
        levelLabel: result.levelLabel,
        difficultyLevel: result.recommendedDifficulty,
      },
      checkedInDates: prev.checkedInDates.includes(today)
        ? prev.checkedInDates
        : [...prev.checkedInDates, today],
      dailyCheckInCounts: incrementDailyCount(prev.dailyCheckInCounts, today, 1),
      xp: prev.xp + 30,
    }));
  };

  const applyCloudProfile = (cloudData: Record<string, unknown>) => {
    setState((prev) => {
      const nextSettings: UnifiedSettings = {
        ...prev.settings,
        childName:
          typeof cloudData.childName === "string" && cloudData.childName.trim()
            ? cloudData.childName
            : prev.settings.childName,
        country:
          typeof cloudData.country === "string" && cloudData.country.trim()
            ? cloudData.country
            : prev.settings.country,
        city:
          typeof cloudData.city === "string" && cloudData.city.trim()
            ? cloudData.city
            : prev.settings.city,
        studyDuration:
          typeof cloudData.studyDuration === "string" && cloudData.studyDuration.trim()
            ? cloudData.studyDuration
            : prev.settings.studyDuration,
        avatarDataUrl:
          typeof cloudData.avatarDataUrl === "string" && cloudData.avatarDataUrl.startsWith("data:image/")
            ? cloudData.avatarDataUrl
            : prev.settings.avatarDataUrl,
        grade:
          typeof cloudData.grade === "string" && cloudData.grade.trim()
            ? cloudData.grade
            : prev.settings.grade,
        school:
          typeof cloudData.school === "string" ? cloudData.school : prev.settings.school,
        motto: typeof cloudData.motto === "string" ? cloudData.motto : prev.settings.motto,
        levelLabel:
          typeof cloudData.levelLabel === "string" && cloudData.levelLabel.trim()
            ? cloudData.levelLabel
            : prev.settings.levelLabel,
        interests:
          Array.isArray(cloudData.interests) && cloudData.interests.length > 0
            ? cloudData.interests.map((x) => String(x))
            : prev.settings.interests,
        joinedSquadId:
          typeof cloudData.joinedSquadId === "string"
            ? cloudData.joinedSquadId
            : prev.settings.joinedSquadId,
        dailyMinutesGoal:
          typeof cloudData.dailyMinutesGoal === "number"
            ? cloudData.dailyMinutesGoal
            : prev.settings.dailyMinutesGoal,
      };
      const cloudXp = typeof cloudData.xp === "number" ? cloudData.xp : prev.xp;
      const cloudDates = Array.isArray(cloudData.recentCheckIns)
        ? cloudData.recentCheckIns.map((x) => String(x))
        : [];
      const mergedDates = Array.from(new Set([...prev.checkedInDates, ...cloudDates]));
      const mergedCounts = { ...prev.dailyCheckInCounts };
      for (const d of cloudDates) {
        if (!mergedCounts[d]) mergedCounts[d] = 1;
      }
      const todayIso = getTodayIso();
      if (cloudData.todayDate === todayIso && typeof cloudData.todayCount === "number") {
        mergedCounts[todayIso] = Math.max(mergedCounts[todayIso] ?? 0, cloudData.todayCount);
      }

      const rawRadar = cloudData.radarScores as Record<string, unknown> | undefined;
      const nextRadar =
        rawRadar && typeof rawRadar === "object"
          ? {
              speaking: typeof rawRadar.speaking === "number" ? rawRadar.speaking : prev.radarScores.speaking,
              listening: typeof rawRadar.listening === "number" ? rawRadar.listening : prev.radarScores.listening,
              reading: typeof rawRadar.reading === "number" ? rawRadar.reading : prev.radarScores.reading,
              grammar: typeof rawRadar.grammar === "number" ? rawRadar.grammar : prev.radarScores.grammar,
              writing: typeof rawRadar.writing === "number" ? rawRadar.writing : prev.radarScores.writing,
            }
          : prev.radarScores;

      return {
        ...prev,
        settings: nextSettings,
        radarScores: nextRadar,
        xp: Math.max(prev.xp, cloudXp),
        checkedInDates: mergedDates,
        dailyCheckInCounts: mergedCounts,
      };
    });
  };

  const activeCompanion =
    state.companions.find((c) => c.id === state.activeCompanionId) ?? state.companions[0];

  const activeTextbook =
    state.textbookPacks.find((t) => t.id === state.activeTextbookId) ?? state.textbookPacks[0];

  const isCheckedInToday = state.checkedInDates.includes(getTodayIso());

  return {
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
    recordStoryReward,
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
  };
}
