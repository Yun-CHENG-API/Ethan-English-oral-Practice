export type ThemeId = "mecha" | "dino" | "patisserie" | "forest";
export type TargetLanguage = "en" | "fr" | "ja";
export type CoachLanguageId = "zh" | "en" | "fr" | "ja" | "es" | "de" | "ko" | "it";
export type GoalTrackId = "textbook_mastery" | "daily_starter" | "ket_a2" | "pet_b1";
export type DifficultyLevel = "easy" | "standard" | "challenge";
export type PersonalityId = "sassy" | "coach" | "scholar" | "warm";
export type VoiceName = "Kore" | "Puck" | "Zephyr" | "Fenrir" | "Charon";
export type MainTab = "speak" | "pronounce" | "video" | "read" | "growth" | "profile";
export type MembershipPlanId = "free" | "monthly" | "annual" | "lifetime";
export type HskkLevelId = "beginner" | "intermediate" | "advanced";

export interface LanguageRadarScores {
  speaking: number;
  listening: number;
  reading: number;
  grammar: number;
  writing: number;
}

export interface PlacementAssessmentResult {
  completedAt: string;
  targetLanguage: TargetLanguage;
  durationSeconds: number;
  overallScore: number;
  cefrLevel: string;
  lexileLevel: string;
  levelLabel: string;
  recommendedDifficulty: DifficultyLevel;
  radarScores: LanguageRadarScores;
  strengthZh: string;
  nextFocusZh: string;
  parentNoteZh: string;
}

export interface UnifiedSettings {
  childName: string;
  country: string;
  city: string;
  studyDuration: string;
  avatarDataUrl: string;
  grade: string;
  school: string;
  motto: string;
  levelLabel: string;
  interests: string[];
  joinedSquadId: string;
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

export interface CartoonVideoItem {
  id: string;
  videoId: string;
  title: string;
  titleZh: string;
  language: TargetLanguage;
  category: "动画片" | "儿童电影片段" | "分级动画故事";
  difficulty: DifficultyLevel;
  durationLabel: string;
  sourceChannel: string;
  summaryPromptZh: string;
  referenceContext: string;
  keyWords: Array<{ word: string; meaningZh: string }>;
}

export interface VideoSummaryEvaluation {
  passed: boolean;
  score: number;
  praiseZh: string;
  feedbackZh: string;
  keyTakeaway: string;
  suggestedSentence: string;
}

export interface VideoSummaryRecord {
  id: string;
  videoId: string;
  videoTitle: string;
  language: TargetLanguage;
  summaryText: string;
  score: number;
  feedbackZh: string;
  createdAt: string;
}

export interface StudySquadInfo {
  squadId: string;
  name: string;
  goalLabel: string;
  ownerId: string;
  ownerName: string;
}

export interface SquadMemberProgress {
  uid: string;
  squadId: string;
  childName: string;
  grade: string;
  school: string;
  themeId: ThemeId;
  targetLanguage: TargetLanguage;
  todayDate: string;
  todayCount: number;
  dailyGoalCount: number;
  streakDays: number;
  xp: number;
  completedVideoCount: number;
  recentDates: string[];
}

export type DollMoodId =
  | "CALM"
  | "CURIOUS"
  | "DETERMINED"
  | "RELAXED"
  | "SURPRISED"
  | "NERVOUS"
  | "SAD"
  | "SILLY";

export type StudioBackdropId =
  | "gallery"
  | "sky_mist"
  | "peach_studio"
  | "sage_clay"
  | "lilac_soft"
  | "warm_sand";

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
  dollMoldId?: string;
  moodTag?: DollMoodId;
  studioBackdrop?: StudioBackdropId;
  outfitNoteZh?: string;
  editionCode?: string;
  isCustomUpload?: boolean;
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

export interface PhonemeUnitScore {
  unit: string;
  phonetic: string;
  toneLabel?: string;
  toneScore?: number;
  phonemeScore: number;
  status: "accurate" | "close" | "needs_work";
  tipZh: string;
}

export interface PronunciationAssessment {
  targetText: string;
  languageId: CoachLanguageId;
  heardText: string;
  overallScore: number;
  toneAccuracyScore: number;
  phonemeAccuracyScore: number;
  fluencyScore: number;
  summaryZh: string;
  mouthGuideZh: string;
  units: PhonemeUnitScore[];
  weakFocusTags: string[];
}

export interface WeakPhonemeCard {
  id: string;
  languageId: CoachLanguageId;
  word: string;
  phonetic: string;
  meaningZh: string;
  focusTag: string;
  tipZh: string;
  initialScore?: number;
  lastScore: number;
  intervalDays: number;
  dueDate: string;
  reviewCount: number;
}

export interface AccentProgressPoint {
  id: string;
  date: string;
  label: string;
  languageId: CoachLanguageId;
  overallScore: number;
  toneScore: number;
  phonemeScore: number;
}

export interface VoiceSnapshot {
  id: string;
  word: string;
  languageId: CoachLanguageId;
  score: number;
  date: string;
  audioDataUrl: string;
}

export interface HskkEvaluation {
  id: string;
  level: HskkLevelId;
  promptTitle: string;
  transcript: string;
  totalScore: number;
  pronunciationScore: number;
  toneScore: number;
  fluencyScore: number;
  passStatus: "通过" | "接近过线" | "需冲刺";
  feedbackZh: string;
  weakSounds: string[];
  improvedSample: string;
  createdAt: string;
}

export interface PronunciationCoachState {
  selectedLanguage: CoachLanguageId;
  membershipPlan: MembershipPlanId;
  dailyUsageDate: string;
  dailyFreeChecksUsed: number;
  dailyFreeLimit: number;
  completedFreeTestsCount: number;
  weakPhonemes: WeakPhonemeCard[];
  hskkHistory: HskkEvaluation[];
  gameHighScore: number;
  accentHistory: AccentProgressPoint[];
  voiceSnapshots: {
    first: VoiceSnapshot | null;
    latest: VoiceSnapshot | null;
  };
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
  dailyCheckInCounts: Record<string, number>;
  xp: number;
  totalSpokenTurns: number;
  totalReadingWords: number;
  dialectQuizSolvedIds: string[];
  pronunciationCoach: PronunciationCoachState;
  completedVideoIds: string[];
  videoSummaries: VideoSummaryRecord[];
  radarScores: LanguageRadarScores;
  latestAssessment: PlacementAssessmentResult | null;
}
