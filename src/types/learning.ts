export type ThemeId = "mecha" | "dino" | "patisserie" | "forest";
export type TargetLanguage = "en" | "fr" | "ja";
export type GoalTrackId = "textbook_mastery" | "daily_starter" | "ket_a2" | "pet_b1";
export type DifficultyLevel = "easy" | "standard" | "challenge";
export type PersonalityId = "sassy" | "coach" | "scholar" | "warm";
export type VoiceName = "Kore" | "Puck" | "Zephyr" | "Fenrir" | "Charon";
export type MainTab = "speak" | "read" | "growth" | "avatar";

export interface UnifiedSettings {
  childName: string;
  targetLanguage: TargetLanguage;
  goalTrack: GoalTrackId;
  difficultyLevel: DifficultyLevel;
  themeId: ThemeId;
  dailyMinutesGoal: number;
  dialectBreakEnabled: boolean;
  preferredDialectId: string;
  slowSpeech: boolean;
  showChineseHelper: boolean;
}

export interface CustomAvatarRecipe {
  skinTone: string;
  hairStyle: "bob" | "spiky" | "buns" | "curly" | "cap";
  hairColor: string;
  eyeStyle: "deadpan" | "starry" | "shades" | "wink";
  outfitStyle: "hoodie" | "mecha" | "cardigan" | "explorer";
  outfitColor: string;
  accessory: "headphones" | "stars" | "headband" | "visor" | "none";
  bgTint: string;
}

export interface Companion {
  id: string;
  name: string;
  titleZh: string;
  personality: PersonalityId;
  voiceName: VoiceName;
  catchphrase: string;
  catchphraseZh: string;
  avatarMode: "portrait" | "custom";
  portraitUrl?: string;
  recipe: CustomAvatarRecipe;
}

export interface TextbookVocab {
  word: string;
  phonetic: string;
  meaningZh: string;
  example: string;
}

export interface TextbookGrammar {
  pattern: string;
  explanationZh: string;
  example: string;
}

export interface SpeakingMission {
  id: string;
  titleZh: string;
  targetPhrase: string;
  hintEn: string;
  completed?: boolean;
}

export interface TextbookPack {
  id: string;
  unitTitle: string;
  sourceLabel: string;
  targetLanguage: TargetLanguage;
  sceneSummary: string;
  openingLine: string;
  openingLineZh: string;
  vocabulary: TextbookVocab[];
  grammarPatterns: TextbookGrammar[];
  missions: SpeakingMission[];
  createdAt: string;
}

export interface SpeakingScaffolds {
  keywords: string[];
  sentenceFrame: string;
  modelAnswer: string;
  modelAnswerZh: string;
}

export interface OralDiagnosis {
  stars: number;
  praiseZh: string;
  correctedSentence: string;
  grammarTipZh: string;
  pronunciationTipZh: string;
  nativeUpgrade: string;
  nativeUpgradeZh: string;
  keyWord?: {
    word: string;
    phonetic: string;
    meaningZh: string;
  };
  usedVocab: string[];
  activatedGrammar?: string;
  completedMissionIds: string[];
  errorTagZh?: string;
}

export interface ChatTurn {
  id: string;
  role: "user" | "assistant";
  text: string;
  zh?: string;
  diagnosis?: OralDiagnosis;
}

export type WordMasteryStatus = "new" | "practicing" | "mastered";

export interface MasteryWord {
  word: string;
  phonetic: string;
  meaningZh: string;
  source: "textbook" | "speaking" | "reading";
  spokenCount: number;
  status: WordMasteryStatus;
  lastPracticedAt: string;
}

export interface GrammarRecord {
  pattern: string;
  explanationZh: string;
  usedCount: number;
  lastUsedAt: string;
}

export interface ErrorLogItem {
  id: string;
  date: string;
  original: string;
  corrected: string;
  tipZh: string;
  pronunciationTipZh: string;
  tagZh: string;
}

export interface AdaptiveStory {
  id: string;
  title: string;
  titleZh: string;
  levelLabel: string;
  targetLanguage: TargetLanguage;
  paragraphs: string[];
  translationZh: string;
  glossary: Array<{ word: string; phonetic: string; meaningZh: string }>;
  quizQuestion: string;
  quizOptions: string[];
  quizAnswerIndex: number;
  writingPromptZh: string;
  writingStarter: string;
  focusWords: string[];
  createdAt: string;
}

export interface WritingPortfolioItem {
  id: string;
  storyTitle: string;
  childWriting: string;
  polishedText: string;
  praiseZh: string;
  tipZh: string;
  stars: number;
  createdAt: string;
}

export interface DialectQuizItem {
  id: string;
  dialectText: string;
  phoneticHint: string;
  mandarinMeaning: string;
  options: string[];
  answerIndex: number;
  cultureNote: string;
}

export interface DialectProfile {
  id: string;
  name: string;
  region: string;
  voiceStyle: string;
  voiceName: VoiceName;
  greetingDialect: string;
  greetingPhonetic: string;
  greetingMandarin: string;
  quickHints: string[];
  quizzes: DialectQuizItem[];
}

export interface QuestStage {
  id: string;
  goalTrack: GoalTrackId;
  order: number;
  title: string;
  subtitleZh: string;
  xpReward: number;
  questions: Array<{
    promptZh: string;
    questionEn: string;
    options: string[];
    answerIndex: number;
    explanationZh: string;
  }>;
}

export interface AppState {
  settings: UnifiedSettings;
  companions: Companion[];
  activeCompanionId: string;
  textbookPacks: TextbookPack[];
  activeTextbookId: string;
  masteryWords: MasteryWord[];
  grammarRecords: GrammarRecord[];
  errorLogs: ErrorLogItem[];
  stories: AdaptiveStory[];
  portfolio: WritingPortfolioItem[];
  completedQuestIds: string[];
  checkedInDates: string[];
  xp: number;
  totalSpokenTurns: number;
  totalReadingWords: number;
  dialectQuizSolvedIds: string[];
}
