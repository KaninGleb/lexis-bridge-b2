export type CefrLevel = 'A2' | 'B1' | 'B1+' | 'B2';

export type SkillDomain =
  | 'vocabulary'
  | 'grammar'
  | 'listening'
  | 'speaking'
  | 'reading'
  | 'writing';

export interface VocabDeckMeta {
  id: string;
  titleEn: string;
  titleRu: string;
  descriptionRu: string;
  levelRange: string;
  category: 'Core B2' | 'Tech & Work' | 'Phrasal & Idioms' | 'Academic';
}

export interface FlashcardItem {
  id: string;
  deckId: string;
  word: string;
  ipa: string;
  partOfSpeech: string;
  level: CefrLevel;
  translationRu: string;
  definitionEn: string;
  exampleEn: string;
  exampleRu: string;
  collocations: string[];
  nuanceRu?: string;
  isCustom?: boolean;
}

export type SrsRating = 'again' | 'hard' | 'good' | 'easy';

export interface VocabProgressRecord {
  wordId: string;
  intervalDays: number;
  easeFactor: number;
  repetitions: number;
  status: 'new' | 'learning' | 'mastered';
  nextReviewAt: number; // epoch ms
  lastReviewedAt: number; // epoch ms
  // Optional payload for user-created custom cards
  customCard?: FlashcardItem;
}

export interface GrammarTrap {
  wrong: string;
  right: string;
  noteRu: string;
}

export interface GrammarFormula {
  label: string;
  structure: string;
  example: string;
}

export type GrammarExerciseType = 'choice' | 'gap' | 'transform' | 'error';

export interface GrammarExercise {
  id: string;
  type: GrammarExerciseType;
  prompt: string;
  options?: string[];
  answer: string;
  acceptedAnswers?: string[];
  hintRu: string;
  explanationRu: string;
}

export interface GrammarModule {
  id: string;
  order: number;
  titleEn: string;
  titleRu: string;
  level: CefrLevel;
  estimatedMinutes: number;
  summaryRu: string;
  coreIdeaRu: string;
  formulas: GrammarFormula[];
  trapsRu: GrammarTrap[];
  b1VsB2Upgrade: {
    b1: string;
    b2: string;
    whyRu: string;
  }[];
  exercises: GrammarExercise[];
}

export interface ModuleProgressRecord {
  moduleId: string;
  completedExerciseIds: string[];
  correctCount: number;
  attemptCount: number;
  bestScore: number;
  mastered: boolean;
  updatedAt: number;
}

export interface ListeningLine {
  speaker: string;
  text: string;
  style?: string;
}

export interface ListeningQuestion {
  id: string;
  question: string;
  options: string[];
  answerIndex: number;
  explanationRu: string;
}

export interface ListeningGapItem {
  id: string;
  sentenceWithBlank: string;
  answer: string;
  hintRu: string;
}

export interface ListeningScenario {
  id: string;
  titleEn: string;
  titleRu: string;
  level: CefrLevel;
  mode: 'single' | 'dialogue';
  topicTag: string;
  durationHint: string;
  contextRu: string;
  lines: ListeningLine[];
  questions: ListeningQuestion[];
  dictationGaps: ListeningGapItem[];
}

export type SpeakingCategory =
  | 'Tech & Career'
  | 'Everyday & Routine'
  | 'Travel & Relocation'
  | 'Hobbies & Culture'
  | 'B2 Exam & Debate';

export interface SpeakingScenario {
  id: string;
  titleEn: string;
  titleRu: string;
  level: CefrLevel;
  mode: 'roleplay' | 'monologue';
  category: SpeakingCategory;
  contextRu: string;
  openingPromptEn: string;
  targetStructures: string[];
  usefulVocabulary: string[];
  starterIdeasRu: string[];
  sampleOpenersEn: string[];
}

export interface SpeakingTurnFeedback {
  cefrEstimate: string;
  score: number;
  grammarFeedbackRu: string;
  corrections: Array<{ original: string; corrected: string; reasonRu: string }>;
  nativeB2Upgrade: string;
  suggestedVocab: Array<{ word: string; ipa: string; translationRu: string; example: string }>;
}

export interface SpeakingTurn {
  role: 'user' | 'assistant';
  text: string;
  feedback?: SpeakingTurnFeedback;
}

export interface SpeakingDialogueRecord {
  id: string;
  scenarioId: string;
  scenarioTitleEn: string;
  scenarioTitleRu: string;
  mode: 'roleplay' | 'monologue';
  turnCount: number;
  lastCefr: string;
  lastScore: number;
  turns: SpeakingTurn[];
  createdAt: number;
  updatedAt: number;
}

export interface ReadingWordFormItem {
  id: string;
  sentenceWithBlank: string;
  baseWord: string;
  answer: string;
  acceptedAnswers?: string[];
  explanationRu: string;
}

export interface ReadingOpenClozeItem {
  id: string;
  sentenceWithBlank: string;
  answer: string;
  acceptedAnswers?: string[];
  hintRu: string;
  explanationRu: string;
}

export interface ReadingKeyTransformItem {
  id: string;
  originalSentence: string;
  keyword: string;
  targetTemplate: string;
  answer: string;
  acceptedAnswers?: string[];
  hintRu?: string;
  explanationRu: string;
}

export interface ReadingArticle {
  id: string;
  titleEn: string;
  titleRu: string;
  level: CefrLevel;
  topic: string;
  readTimeMin: number;
  paragraphs: string[];
  keyWords: { word: string; translationRu: string; noteRu: string }[];
  comprehensionQuestions: ListeningQuestion[];
  wordFormation: ReadingWordFormItem[];
  openCloze: ReadingOpenClozeItem[];
  keyTransformations: ReadingKeyTransformItem[];
}

export interface WritingTask {
  id: string;
  titleEn: string;
  titleRu: string;
  taskType:
    | 'Opinion Essay'
    | 'Formal Email'
    | 'Technical Proposal'
    | 'Product Review'
    | 'Informal Letter'
    | 'Report';
  level: CefrLevel;
  wordCountTarget: string;
  promptEn: string;
  instructionsRu: string;
  structureChecklistRu: string[];
  targetConnectors: string[];
}

export interface PracticeSessionRecord {
  id: string;
  type: 'speaking' | 'writing' | 'listening' | 'reading' | 'diagnostic';
  title: string;
  cefrEstimate: string;
  score: number;
  summaryRu: string;
  userText?: string;
  createdAt: number;
}

export interface UserStudyProfile {
  uid: string;
  displayName: string;
  email: string;
  currentEstimate: CefrLevel;
  targetLevel: 'B2';
  streakDays: number;
  lastActiveDate: string; // YYYY-MM-DD
  totalXp: number;
  diagnosticCompleted: boolean;
  skillScores: Record<SkillDomain, number>; // 0..100 towards B2 readiness
  createdAt: number;
  updatedAt: number;
}

export interface DiagnosticQuestion {
  id: string;
  area: 'Grammar' | 'Vocabulary' | 'Use of English' | 'Reading Nuance';
  level: CefrLevel;
  prompt: string;
  options: string[];
  answerIndex: number;
  explanationRu: string;
}

export interface CurriculumWeekPlan {
  week: number;
  titleRu: string;
  titleEn: string;
  cefrStage: string;
  hoursEstimate: number;
  goalRu: string;
  grammarGuideRu: string;
  russianTrapFocusRu: string;
  grammarModuleIds: string[];
  vocabDeckIds: string[];
  spotlightWords: Array<{ word: string; translationRu: string; usageNoteRu: string }>;
  practiceMissions: Array<{
    labelRu: string;
    section: 'audio-speaking' | 'reading-writing';
    subTab: 'listening' | 'speaking' | 'reading' | 'writing';
    targetId: string;
  }>;
  weeklyChecklistRu: string[];
}
