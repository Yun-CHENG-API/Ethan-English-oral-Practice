import { useEffect, useState } from "react";
import {
  DEFAULT_COMPANIONS,
  INITIAL_GRAMMAR_RECORDS,
  INITIAL_MASTERY_WORDS,
  SAMPLE_TEXTBOOKS,
} from "../data/presets";
import type {
  AdaptiveStory,
  AppState,
  Companion,
  ErrorLogItem,
  OralDiagnosis,
  TextbookPack,
  UnifiedSettings,
  WritingPortfolioItem,
} from "../types/learning";

const STORAGE_KEY = "lingospark_state_v2";

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function getYesterdayIso(): string {
  const d = new Date(Date.now() - 86400000);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function createInitialState(): AppState {
  return {
    settings: {
      childName: "乐乐",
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
    checkedInDates: [getYesterdayIso()],
    xp: 120,
    totalSpokenTurns: 6,
    totalReadingWords: 180,
    dialectQuizSolvedIds: [],
  };
}

export function loadInitialState(): AppState {
  if (typeof window === "undefined") return createInitialState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw) as Partial<AppState>;
    const defaults = createInitialState();
    return {
      ...defaults,
      ...parsed,
      settings: {
        ...defaults.settings,
        ...(parsed.settings ?? {}),
      },
      companions:
        parsed.companions && parsed.companions.length > 0
          ? parsed.companions
          : defaults.companions,
      textbookPacks:
        parsed.textbookPacks && parsed.textbookPacks.length > 0
          ? parsed.textbookPacks
          : defaults.textbookPacks,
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

      return {
        ...prev,
        textbookPacks: [pack, ...prev.textbookPacks],
        activeTextbookId: pack.id,
        masteryWords: [...newWords, ...prev.masteryWords],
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

      // 5. Auto check-in today on real speaking turn
      const nextCheckedIn = prev.checkedInDates.includes(today)
        ? prev.checkedInDates
        : [...prev.checkedInDates, today];

      return {
        ...prev,
        textbookPacks: updatedPacks,
        masteryWords: nextWords.slice(0, 120),
        grammarRecords: nextGrammar.slice(0, 40),
        errorLogs: nextErrors.slice(0, 30),
        checkedInDates: nextCheckedIn,
        totalSpokenTurns: prev.totalSpokenTurns + 1,
        xp: prev.xp + 15 + (diagnosis.stars >= 4 ? 5 : 0),
      };
    });
  };

  const saveStory = (story: AdaptiveStory) => {
    const wordCount = story.paragraphs.join(" ").split(/\s+/).filter(Boolean).length;
    setState((prev) => ({
      ...prev,
      stories: [story, ...prev.stories].slice(0, 15),
      totalReadingWords: prev.totalReadingWords + wordCount,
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
      xp: prev.xp + 25,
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
    completeQuest,
    saveCompanion,
    selectCompanion,
    solveDialectQuiz,
  };
}
