import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Download,
  Headphones,
  HelpCircle,
  Mic,
  PenTool,
  RefreshCw,
  Upload,
  X,
} from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { usePreferences } from '../context/PreferencesContext';
import { GRAMMAR_MODULES } from '../data/grammarModules';
import { DIAGNOSTIC_QUESTIONS } from '../data/diagnosticQuiz';
import { CURRICULUM_8_WEEKS } from '../data/curriculum8Weeks';
import { LISTENING_SCENARIOS, SPEAKING_SCENARIOS } from '../data/listeningAndSpeaking';
import { READING_ARTICLES, WRITING_TASKS } from '../data/readingAndWriting';
import { DIAGNOSTIC_EXPLANATION_EN, GRAMMAR_EN_OVERLAY } from '../data/enContentOverlay';
import { CefrLevel, SkillDomain } from '../types/learning';
import { SkillRadar3D, SkillRadarDatum } from './SkillRadar3D';
import { CurriculumRoadmapView } from './CurriculumRoadmapView';
import { readNavState, patchNavState } from '../lib/navStorage';

export type AppSection =
  | 'dashboard'
  | 'vocabulary'
  | 'grammar'
  | 'audio-speaking'
  | 'reading-writing';

export interface NavigationTarget {
  deckId?: string;
  moduleId?: string;
  targetId?: string;
}

interface DashboardViewProps {
  onNavigate: (section: AppSection, subTab?: string, target?: NavigationTarget) => void;
}

interface SkillMetaSpec {
  key: SkillDomain;
  labelRu: string;
  labelEn: string;
  shortLabelRu: string;
  shortLabelEn: string;
  section: AppSection;
  subTab?: string;
  ruleTextRu: string;
  ruleTextEn: string;
}

const SKILL_META: SkillMetaSpec[] = [
  {
    key: 'vocabulary',
    labelRu: 'Лексика (SM-2)',
    labelEn: 'Vocabulary (SM-2)',
    shortLabelRu: 'Лексика',
    shortLabelEn: 'Vocab',
    section: 'vocabulary',
    ruleTextRu: '+1% за карту в работе / +2% за закреплённую',
    ruleTextEn: '+1% per active card / +2% per mastered card',
  },
  {
    key: 'grammar',
    labelRu: 'Грамматика B2',
    labelEn: 'Grammar B2',
    shortLabelRu: 'Грамм.',
    shortLabelEn: 'Grammar',
    section: 'grammar',
    ruleTextRu: '+2% за верное упражнение модуля',
    ruleTextEn: '+2% per solved module drill',
  },
  {
    key: 'listening',
    labelRu: 'Аудирование',
    labelEn: 'Listening',
    shortLabelRu: 'Аудио',
    shortLabelEn: 'Listening',
    section: 'audio-speaking',
    subTab: 'listening',
    ruleTextRu: '+4–6% за завершённый разбор аудио',
    ruleTextEn: '+4–6% per completed audio check',
  },
  {
    key: 'speaking',
    labelRu: 'Устная речь',
    labelEn: 'Speaking',
    shortLabelRu: 'Речь',
    shortLabelEn: 'Speaking',
    section: 'audio-speaking',
    subTab: 'speaking',
    ruleTextRu: '+4–6% за диалог или монолог с AI',
    ruleTextEn: '+4–6% per AI roleplay or monologue',
  },
  {
    key: 'reading',
    labelRu: 'Чтение и Use of English',
    labelEn: 'Reading & Use of English',
    shortLabelRu: 'Чтение',
    shortLabelEn: 'Reading',
    section: 'reading-writing',
    subTab: 'reading',
    ruleTextRu: '+4–6% за текст и трансформации',
    ruleTextEn: '+4–6% per article & transformation',
  },
  {
    key: 'writing',
    labelRu: 'Письмо B2',
    labelEn: 'Writing B2',
    shortLabelRu: 'Письмо',
    shortLabelEn: 'Writing',
    section: 'reading-writing',
    subTab: 'writing',
    ruleTextRu: '+4–6% за проверенное эссе CEFR',
    ruleTextEn: '+4–6% per CEFR-reviewed essay',
  },
];

export function DashboardView({ onNavigate }: DashboardViewProps) {
  const {
    user,
    profile,
    vocabProgress,
    moduleProgress,
    sessions,
    allCards,
    dueCards,
    signInWithGoogle,
    completeDiagnostic,
    recalculateSkillScoresFromHistory,
    exportProgressJson,
    importProgressJson,
  } = useStudy();
  const { theme, lang, pick } = usePreferences();

  const [dashboardMode, setDashboardMode] = useState<'overview' | 'curriculum'>(
    () => readNavState().dashboardMode,
  );
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [diagOpen, setDiagOpen] = useState(false);
  const [diagIndex, setDiagIndex] = useState(0);
  const [diagAnswers, setDiagAnswers] = useState<Record<string, number>>({});
  const [diagResult, setDiagResult] = useState<{ scorePct: number; estimate: CefrLevel } | null>(
    null,
  );
  const [backupNotice, setBackupNotice] = useState<string | null>(null);
  const [showScoringInfo, setShowScoringInfo] = useState(false);
  const [recalcBusy, setRecalcBusy] = useState(false);

  useEffect(() => {
    patchNavState({ dashboardMode });
  }, [dashboardMode]);

  useEffect(() => {
    if (!diagOpen) return;
    const html = document.documentElement;
    const body = document.body;
    const prevHtmlOverflow = html.style.overflow;
    const prevBodyOverflow = body.style.overflow;
    const prevBodyPaddingRight = body.style.paddingRight;
    const prevBodyOverscroll = body.style.overscrollBehavior;

    const beforeWidth = html.clientWidth;
    html.style.overflow = 'hidden';
    body.style.overflow = 'hidden';
    body.style.overscrollBehavior = 'none';
    const afterWidth = html.clientWidth;
    if (afterWidth > beforeWidth) {
      body.style.paddingRight = `${afterWidth - beforeWidth}px`;
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setDiagOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      html.style.overflow = prevHtmlOverflow;
      body.style.overflow = prevBodyOverflow;
      body.style.paddingRight = prevBodyPaddingRight;
      body.style.overscrollBehavior = prevBodyOverscroll;
    };
  }, [diagOpen]);

  const vocabValues = Object.values(vocabProgress);
  const masteredCardsCount = vocabValues.filter((v) => v.status === 'mastered').length;
  const learningCardsCount = vocabValues.filter((v) => v.status === 'learning').length;
  const untouchedCardsCount = Math.max(
    0,
    allCards.length - masteredCardsCount - learningCardsCount,
  );

  const modValues = Object.values(moduleProgress);
  const masteredModulesCount = modValues.filter((m) => m.mastered).length;
  const totalGrammarSolved = modValues.reduce((acc, m) => acc + m.completedExerciseIds.length, 0);
  const totalGrammarExercises = GRAMMAR_MODULES.reduce((acc, m) => acc + m.exercises.length, 0);

  const avgReadiness = Math.round(
    Object.values(profile.skillScores).reduce((acc, v) => acc + v, 0) / 6,
  );

  const nextGrammarModule =
    GRAMMAR_MODULES.find((m) => !moduleProgress[m.id]?.mastered) || GRAMMAR_MODULES[0];

  const skillFactMap: Record<SkillDomain, string> = useMemo(() => {
    const countType = (t: string) => sessions.filter((s) => s.type === t).length;
    return {
      vocabulary: `${masteredCardsCount + learningCardsCount} / ${allCards.length} ${pick('карт', 'cards')}`,
      grammar: `${totalGrammarSolved} / ${totalGrammarExercises} ${pick('задач', 'drills')}`,
      listening: `${countType('listening')} / ${LISTENING_SCENARIOS.length} ${pick('сценариев', 'tracks')}`,
      speaking: `${countType('speaking')} ${pick('сессий речи', 'sessions')}`,
      reading: `${countType('reading')} / ${READING_ARTICLES.length} ${pick('текстов', 'articles')}`,
      writing: `${countType('writing')} / ${WRITING_TASKS.length} ${pick('тем', 'tasks')}`,
    };
  }, [
    masteredCardsCount,
    learningCardsCount,
    allCards.length,
    totalGrammarSolved,
    totalGrammarExercises,
    sessions,
    pick,
  ]);

  const radarData: SkillRadarDatum[] = useMemo(
    () =>
      SKILL_META.map((item) => ({
        key: item.key,
        label: pick(item.labelRu, item.labelEn),
        shortLabel: pick(item.shortLabelRu, item.shortLabelEn),
        score: profile.skillScores[item.key] ?? 0,
        factSummary: `${skillFactMap[item.key]} · ${pick(item.ruleTextRu, item.ruleTextEn)}`,
      })),
    [profile.skillScores, skillFactMap, pick],
  );

  const chronologicalSessions = useMemo(
    () => [...sessions].sort((a, b) => a.createdAt - b.createdAt).slice(-12),
    [sessions],
  );

  const curriculumOverallPct = useMemo(() => {
    const modulePart =
      totalGrammarExercises > 0 ? (totalGrammarSolved / totalGrammarExercises) * 55 : 0;
    const vocabPart =
      allCards.length > 0
        ? Math.min(
            1,
            (masteredCardsCount + learningCardsCount) / Math.max(50, allCards.length * 0.5),
          ) * 30
        : 0;
    const practicePart = Math.min(1, sessions.length / 12) * 15;
    return Math.min(100, Math.round(modulePart + vocabPart + practicePart));
  }, [
    totalGrammarSolved,
    totalGrammarExercises,
    allCards.length,
    masteredCardsCount,
    learningCardsCount,
    sessions.length,
  ]);

  const handleRecalculate = async () => {
    setRecalcBusy(true);
    try {
      await recalculateSkillScoresFromHistory();
    } finally {
      setRecalcBusy(false);
    }
  };

  const handleDiagSelect = (optIdx: number) => {
    const q = DIAGNOSTIC_QUESTIONS[diagIndex];
    const nextAnswers = { ...diagAnswers, [q.id]: optIdx };
    setDiagAnswers(nextAnswers);

    if (diagIndex + 1 < DIAGNOSTIC_QUESTIONS.length) {
      setDiagIndex(diagIndex + 1);
    } else {
      let correct = 0;
      DIAGNOSTIC_QUESTIONS.forEach((item) => {
        if (nextAnswers[item.id] === item.answerIndex) correct += 1;
      });
      const pct = Math.round((correct / DIAGNOSTIC_QUESTIONS.length) * 100);
      const estimate: CefrLevel =
        pct >= 82 ? 'B2' : pct >= 60 ? 'B1+' : pct >= 38 ? 'B1' : 'A2';
      setDiagResult({ scorePct: pct, estimate });
      completeDiagnostic(pct, estimate, {});
    }
  };

  const handleExport = () => {
    const json = exportProgressJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `lexisbridge-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setBackupNotice(
      pick(
        'Резервная копия прогресса скачана в JSON.',
        'Progress backup downloaded as JSON.',
      ),
    );
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const ok = await importProgressJson(text);
    setBackupNotice(
      ok
        ? pick('Прогресс успешно восстановлен из JSON.', 'Progress restored from JSON backup.')
        : pick('Не удалось прочитать файл резервной копии.', 'Could not parse backup JSON file.'),
    );
    e.target.value = '';
  };

  const donutRadius = 38;
  const donutCircumference = 2 * Math.PI * donutRadius;
  const safeTotalCards = Math.max(1, allCards.length);
  const masteredLen = (masteredCardsCount / safeTotalCards) * donutCircumference;
  const learningLen = (learningCardsCount / safeTotalCards) * donutCircumference;

  const isDark = theme === 'dark';

  return (
    <div className="space-y-10">
      {/* Workspace Mode Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-1 p-1 bg-[#F1F5F9] dark:bg-[#1E293B] rounded-lg self-start">
          <button
            onClick={() => setDashboardMode('overview')}
            className={`px-4 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              dashboardMode === 'overview'
                ? 'bg-white dark:bg-[#111827] text-[#0F172A] dark:text-[#F1F5F9] shadow-sm'
                : 'text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
            }`}
          >
            {pick('Обзор и 3D-аналитика', 'Overview & 3D Analytics')}
          </button>
          <button
            onClick={() => setDashboardMode('curriculum')}
            className={`px-4 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              dashboardMode === 'curriculum'
                ? 'bg-white dark:bg-[#111827] text-[#0F172A] dark:text-[#F1F5F9] shadow-sm'
                : 'text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
            }`}
          >
            {pick('Программа 8 недель A2/B1 → B2', '8-Week Bridge A2/B1 → B2')}
          </button>
        </div>

        <div className="text-xs font-mono text-[#64748B] dark:text-[#94A3B8] tabular-nums">
          {pick(
            `Прогресс программы: ${curriculumOverallPct}% · ${CURRICULUM_8_WEEKS.length} недель`,
            `Curriculum Progress: ${curriculumOverallPct}% · ${CURRICULUM_8_WEEKS.length} weeks`,
          )}
        </div>
      </div>

      <AnimatePresence mode="wait">
        {dashboardMode === 'curriculum' ? (
          <motion.div
            key="curriculum"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16, ease: 'easeOut' }}
          >
            <CurriculumRoadmapView onNavigate={onNavigate} />
          </motion.div>
        ) : (
          <motion.div
            key="overview"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16, ease: 'easeOut' }}
            className="space-y-10"
          >
            {/* Hero Split */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] rounded-xl overflow-hidden">
              <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-between gap-6">
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#475569] dark:text-[#94A3B8] font-mono tabular-nums">
                    <span>
                      {pick(`Маршрут ${profile.currentEstimate} → B2`, `Track ${profile.currentEstimate} → B2`)}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {dueCards.length} {pick('карт на сегодня', 'cards due today')}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {user
                        ? pick('Синхронизация Firebase активна', 'Firebase Cloud Sync active')
                        : pick('Локальный режим предпросмотра', 'Local Preview Storage')}
                    </span>
                  </div>

                  <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#0F172A] dark:text-[#F1F5F9] tracking-tight leading-tight text-balance max-w-2xl">
                    {pick(
                      'Системный переход от базового среднего уровня к уверенному English B2',
                      'Systematic bridge from lower-intermediate to confident English B2',
                    )}
                  </h1>

                  <p className="text-base text-[#475569] dark:text-[#CBD5E1] leading-relaxed max-w-2xl">
                    {pick(
                      'Структурированная 8-недельная программа и студия тренажёров: 300+ карточек SM-2, 16 грамматических модулей на русском, аудирование, разговорный AI-тренер и чтение со словарём. Прогресс начинается строго с 0% и фиксирует только выполненные задания.',
                      'Structured 8-week curriculum and practice studio: 300+ SM-2 flashcards, 16 focused grammar workshops, listening labs, an AI speaking partner, and interactive reading. Readiness starts strictly at 0% and counts completed practice only.',
                    )}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <button
                    onClick={() => setDashboardMode('curriculum')}
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {pick('Программа 8 недель', '8-Week Curriculum')}
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => onNavigate('vocabulary')}
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9] bg-[#F1F5F9] dark:bg-[#1E293B] hover:bg-[#E2E8F0] dark:hover:bg-[#334155] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {pick(`Карточки на сегодня (${dueCards.length})`, `Due Cards (${dueCards.length})`)}
                  </button>
                  <button
                    onClick={() => {
                      setDiagIndex(0);
                      setDiagAnswers({});
                      setDiagResult(null);
                      setDiagOpen(true);
                    }}
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-[#475569] dark:text-[#CBD5E1] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {profile.diagnosticCompleted
                      ? pick('Пересдать срез', 'Retake Diagnostic')
                      : pick('Определить уровень', 'Placement Check')}
                  </button>
                  {!user && (
                    <button
                      onClick={signInWithGoogle}
                      className="inline-flex items-center gap-2 px-3 py-2.5 text-sm font-medium text-[#1D4ED8] dark:text-[#60A5FA] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {pick('Облако Google', 'Google Cloud Sync')}
                    </button>
                  )}
                </div>
              </div>

              <div className="lg:col-span-5 min-h-[240px] lg:min-h-full bg-[#F1F5F9] dark:bg-[#0B1120] border-t lg:border-t-0 lg:border-l border-[#E2E8F0] dark:border-[#1E293B]">
                {!heroImgFailed ? (
                  <img
                    src="/src/assets/images/study_desk_hero_1797060544572.jpg"
                    alt={pick(
                      'Рабочий стол студии изучения английского языка с тетрадью и чернилами',
                      'Academic English study desk with notebook and fountain pen',
                    )}
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgFailed(true)}
                    className="w-full h-full object-cover dark:brightness-90 dark:contrast-105"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center text-[#475569] dark:text-[#94A3B8]">
                    <BookOpen className="w-10 h-10 text-[#1D4ED8] dark:text-[#60A5FA] mb-3" />
                    <p className="font-display text-lg font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                      LexisBridge B2 Studio
                    </p>
                    <p className="text-xs mt-1">
                      {pick(
                        '300+ карточек · 16 тем грамматики · 6 тренажёров',
                        '300+ flashcards · 16 grammar modules · 6 practice studios',
                      )}
                    </p>
                  </div>
                )}
              </div>
            </section>

            {/* 4-Column KPI Strip */}
            <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] rounded-xl p-5">
                <div className="text-xs text-[#64748B] dark:text-[#94A3B8] mb-1">
                  {pick('Готовность к B2', 'B2 Readiness')}
                </div>
                <div className="font-mono text-2xl font-semibold text-[#0F172A] dark:text-[#F1F5F9] tabular-nums">
                  {avgReadiness}%
                </div>
                <div className="text-xs text-[#475569] dark:text-[#94A3B8] mt-1">
                  {pick(`Ориентир: ${profile.currentEstimate} · с 0%`, `Estimate: ${profile.currentEstimate} · from 0%`)}
                </div>
              </div>

              <div className="bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] rounded-xl p-5">
                <div className="text-xs text-[#64748B] dark:text-[#94A3B8] mb-1">
                  {pick('Словарь SM-2', 'SM-2 Vocabulary')}
                </div>
                <div className="font-mono text-2xl font-semibold text-[#0F172A] dark:text-[#F1F5F9] tabular-nums">
                  {masteredCardsCount + learningCardsCount} / {allCards.length}
                </div>
                <div className="text-xs text-[#475569] dark:text-[#94A3B8] mt-1">
                  {pick(`Закреплено: ${masteredCardsCount}`, `Mastered: ${masteredCardsCount}`)}
                </div>
              </div>

              <div className="bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] rounded-xl p-5">
                <div className="text-xs text-[#64748B] dark:text-[#94A3B8] mb-1">
                  {pick('Грамматика B1→B2', 'Grammar B1→B2')}
                </div>
                <div className="font-mono text-2xl font-semibold text-[#0F172A] dark:text-[#F1F5F9] tabular-nums">
                  {masteredModulesCount} / {GRAMMAR_MODULES.length}
                </div>
                <div className="text-xs text-[#475569] dark:text-[#94A3B8] mt-1">
                  {pick(`Задач решено: ${totalGrammarSolved}`, `Drills solved: ${totalGrammarSolved}`)}
                </div>
              </div>

              <div className="bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] rounded-xl p-5">
                <div className="text-xs text-[#64748B] dark:text-[#94A3B8] mb-1">
                  {pick('Ритм и опыт', 'Streak & XP')}
                </div>
                <div className="font-mono text-2xl font-semibold text-[#0F172A] dark:text-[#F1F5F9] tabular-nums">
                  {profile.streakDays} {pick('дн.', 'd.')} · {profile.totalXp} XP
                </div>
                <div className="text-xs text-[#475569] dark:text-[#94A3B8] mt-1">
                  {pick(`Занятий в истории: ${sessions.length}`, `Logged sessions: ${sessions.length}`)}
                </div>
              </div>
            </section>

            {/* Main 2-Column Workspace */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              {/* Left: Transparent 0%-Start Skill Readiness Profile */}
              <div className="lg:col-span-7 bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] rounded-xl p-6 sm:p-8 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div>
                    <h2 className="font-display text-xl font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                      {pick('Профиль навыков на пути к B2', 'Skill Readiness Profile to B2')}
                    </h2>
                    <p className="text-sm text-[#475569] dark:text-[#94A3B8] mt-1">
                      {pick(
                        'Старт с 0%: проценты растут только за выполненные задания в тренажёрах.',
                        'Starts at 0%: percentages advance strictly from completed studio exercises.',
                      )}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => setShowScoringInfo((v) => !v)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#475569] dark:text-[#CBD5E1] bg-[#F8FAFC] dark:bg-[#0B1120] hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#334155] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <HelpCircle className="w-3.5 h-3.5" />
                      {pick('Формула', 'Formula')}
                    </button>
                    <button
                      onClick={handleRecalculate}
                      disabled={recalcBusy}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#1D4ED8] dark:text-[#60A5FA] bg-[#EFF6FF] dark:bg-[#1E3A8A]/45 hover:bg-[#DBEAFE] dark:hover:bg-[#1E3A8A]/70 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${recalcBusy ? 'animate-spin' : ''}`} />
                      {pick('Пересчитать', 'Recalculate')}
                    </button>
                  </div>
                </div>

                {showScoringInfo && (
                  <div className="p-4 bg-[#F8FAFC] dark:bg-[#0B1120] border border-[#E2E8F0] dark:border-[#1E293B] rounded-lg text-xs text-[#475569] dark:text-[#CBD5E1] space-y-1.5">
                    <div className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                      {pick(
                        'Как начисляются проценты готовности (0% → 100%)',
                        'How Readiness Percentages Are Calculated (0% → 100%)',
                      )}
                    </div>
                    <p>
                      {pick(
                        'Каждый навык стартует с 0%. Порог уверенного B2 — 80%. При нажатии «Пересчитать» проценты синхронизируются с вашей фактической историей без снижения уже набранного прогресса: +1% за активную и +2% за закреплённую карту SM-2, +2% за уникальное грамматическое упражнение, +4–6% за каждую практику аудирования, говорения, чтения и письма.',
                        'Every domain begins at 0%, with 80% marking solid B2 readiness. Clicking Recalculate syncs scores with your recorded history without ever reducing earned progress: +1% per active or +2% per mastered SM-2 card, +2% per unique solved grammar drill, and +4–6% per completed listening, speaking, reading, or writing session.',
                      )}
                    </p>
                  </div>
                )}

                <div className="divide-y divide-[#E2E8F0] dark:divide-[#1E293B]">
                  {SKILL_META.map((item) => {
                    const score = profile.skillScores[item.key] ?? 0;
                    const factLabel = skillFactMap[item.key];
                    return (
                      <button
                        key={item.key}
                        onClick={() => onNavigate(item.section, item.subTab)}
                        className="w-full py-4 flex items-center justify-between gap-4 text-left hover:bg-[#F8FAFC] dark:hover:bg-[#1E293B]/60 transition-colors px-2 -mx-2 rounded-lg cursor-pointer"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2 mb-1">
                            <span className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                              {pick(item.labelRu, item.labelEn)}
                            </span>
                            <span className="text-xs font-mono text-[#0F172A] dark:text-[#F1F5F9] font-semibold tabular-nums">
                              {score}%
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-2 text-[11px] text-[#64748B] dark:text-[#94A3B8] font-mono tabular-nums mb-2">
                            <span>
                              {pick('Факт:', 'Actual:')} {factLabel}
                            </span>
                            <span className="hidden sm:inline">
                              {pick(item.ruleTextRu, item.ruleTextEn)}
                            </span>
                          </div>
                          <div className="w-full h-2 bg-[#F1F5F9] dark:bg-[#1E293B] rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all duration-300 ${
                                score >= 80
                                  ? 'bg-[#059669] dark:bg-[#10B981]'
                                  : 'bg-[#1D4ED8] dark:bg-[#3B82F6]'
                              }`}
                              style={{ width: `${Math.min(100, Math.max(0, score))}%` }}
                            />
                          </div>
                        </div>
                        <ArrowRight className="w-4 h-4 text-[#64748B] dark:text-[#94A3B8] shrink-0" />
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Right: Daily Study Plan & Quick Launchers */}
              <div className="lg:col-span-5 space-y-6">
                <div className="bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] rounded-xl p-6 space-y-4">
                  <h2 className="font-display text-xl font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                    {pick('Рекомендуемый шаг на сегодня', 'Recommended Step Today')}
                  </h2>
                  <p className="text-sm text-[#475569] dark:text-[#94A3B8] leading-relaxed">
                    {pick(
                      'Оптимальный цикл для 8-недельного моста к B2: 15 карточек SM-2, 1 тема грамматики и 1 речевая или текстовая практика.',
                      'Balanced daily loop for the 8-week B2 bridge: 15 SM-2 flashcards, 1 grammar module, and 1 speaking or text session.',
                    )}
                  </p>

                  <div className="space-y-3 pt-1">
                    <button
                      onClick={() =>
                        onNavigate('grammar', undefined, { moduleId: nextGrammarModule.id })
                      }
                      className="w-full p-4 text-left bg-[#F8FAFC] dark:bg-[#0B1120] hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#1E293B] rounded-lg transition-colors flex items-center justify-between gap-3 cursor-pointer"
                    >
                      <div>
                        <div className="text-xs text-[#1D4ED8] dark:text-[#60A5FA] font-medium">
                          {pick(
                            `Грамматика · Модуль ${nextGrammarModule.order}`,
                            `Grammar · Module ${nextGrammarModule.order}`,
                          )}
                        </div>
                        <div className="text-sm font-semibold en-prose mt-0.5">
                          {nextGrammarModule.titleEn}
                        </div>
                        <div className="text-xs text-[#475569] dark:text-[#94A3B8] mt-0.5">
                          {lang === 'en'
                            ? GRAMMAR_EN_OVERLAY[nextGrammarModule.id]?.summaryEn ||
                              nextGrammarModule.titleEn
                            : nextGrammarModule.titleRu}
                        </div>
                      </div>
                      <ArrowRight className="w-4 h-4 text-[#1D4ED8] dark:text-[#60A5FA] shrink-0" />
                    </button>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <button
                        onClick={() => onNavigate('audio-speaking', 'listening')}
                        className="p-3 bg-[#F8FAFC] dark:bg-[#0B1120] hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#1E293B] rounded-lg text-left transition-colors cursor-pointer"
                      >
                        <Headphones className="w-4 h-4 text-[#1D4ED8] dark:text-[#60A5FA] mb-1.5" />
                        <div className="text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                          {pick('Аудирование', 'Listening')}
                        </div>
                        <div className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                          {LISTENING_SCENARIOS.length} {pick('сценариев', 'tracks')}
                        </div>
                      </button>
                      <button
                        onClick={() => onNavigate('audio-speaking', 'speaking')}
                        className="p-3 bg-[#F8FAFC] dark:bg-[#0B1120] hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#1E293B] rounded-lg text-left transition-colors cursor-pointer"
                      >
                        <Mic className="w-4 h-4 text-[#1D4ED8] dark:text-[#60A5FA] mb-1.5" />
                        <div className="text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                          {pick('Разговор', 'Speaking')}
                        </div>
                        <div className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                          {SPEAKING_SCENARIOS.length} {pick('тем · AI', 'topics · AI')}
                        </div>
                      </button>
                      <button
                        onClick={() => onNavigate('reading-writing', 'writing')}
                        className="p-3 bg-[#F8FAFC] dark:bg-[#0B1120] hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#1E293B] rounded-lg text-left transition-colors cursor-pointer"
                      >
                        <PenTool className="w-4 h-4 text-[#1D4ED8] dark:text-[#60A5FA] mb-1.5" />
                        <div className="text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                          {pick('Письмо B2', 'Writing B2')}
                        </div>
                        <div className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                          {WRITING_TASKS.length} {pick('заданий B2', 'B2 tasks')}
                        </div>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Data Backup & Recent Sessions */}
                <div className="bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] rounded-xl p-6 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                      {pick('История практик и экспорт', 'Practice History & Backup')}
                    </h3>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={handleExport}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#0F172A] dark:text-[#F1F5F9] bg-[#F1F5F9] dark:bg-[#1E293B] hover:bg-[#E2E8F0] dark:hover:bg-[#334155] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        JSON
                      </button>
                      <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#0F172A] dark:text-[#F1F5F9] bg-[#F1F5F9] dark:bg-[#1E293B] hover:bg-[#E2E8F0] dark:hover:bg-[#334155] rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0">
                        <Upload className="w-3.5 h-3.5" />
                        {pick('Импорт', 'Import')}
                        <input type="file" accept=".json" onChange={handleImport} className="hidden" />
                      </label>
                    </div>
                  </div>

                  {backupNotice && (
                    <p className="text-xs text-[#059669] dark:text-[#34D399] flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      {backupNotice}
                    </p>
                  )}

                  {sessions.length === 0 ? (
                    <p className="text-xs text-[#64748B] dark:text-[#94A3B8] leading-relaxed">
                      {pick(
                        'Здесь будут сохраняться ваши оценки за разговорные диалоги, эссе, аудирование и входной тест.',
                        'Your scores from speaking dialogues, essays, listening checks, and placement tests will appear here.',
                      )}
                    </p>
                  ) : (
                    <ul className="divide-y divide-[#E2E8F0] dark:divide-[#1E293B]">
                      {sessions.slice(0, 4).map((s) => (
                        <li key={s.id} className="py-2.5 flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] truncate">
                              {s.title}
                            </div>
                            <div className="text-[11px] text-[#64748B] dark:text-[#94A3B8] mt-0.5 line-clamp-1">
                              {s.summaryRu}
                            </div>
                          </div>
                          <span className="text-xs font-mono font-medium text-[#1D4ED8] dark:text-[#60A5FA] tabular-nums shrink-0">
                            {s.cefrEstimate} · {s.score}%
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </section>

            {/* Extended Progress Analytics & Three.js 3D Skill Radar */}
            <section className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
                <div>
                  <h2 className="font-display text-2xl font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                    {pick(
                      'Расширенная аналитика и 3D-модель прогресса',
                      'Extended Analytics & 3D Skill Model',
                    )}
                  </h2>
                  <p className="text-sm text-[#475569] dark:text-[#94A3B8] mt-0.5">
                    {pick(
                      'Вращайте 3D-радар, сравнивайте текущую форму с ориентиром B2 (80%) и отслеживайте динамику практик.',
                      'Orbit the 3D radar, compare your current profile with the B2 (80%) target shell, and track practice trends.',
                    )}
                  </p>
                </div>
                <button
                  onClick={() => setDashboardMode('curriculum')}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D4ED8] dark:text-[#60A5FA] hover:underline self-start sm:self-auto whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {pick('Открыть 8-недельный учебный план', 'Open 8-week curriculum plan')}
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                {/* Left: Interactive Three.js 3D Skill Radar */}
                <div className="lg:col-span-7">
                  <SkillRadar3D
                    skills={radarData}
                    onSelectSkill={(key) => {
                      const meta = SKILL_META.find((m) => m.key === key);
                      if (meta) onNavigate(meta.section, meta.subTab);
                    }}
                  />
                </div>

                {/* Right: Extended Charts */}
                <div className="lg:col-span-5 space-y-6">
                  {/* Donut Breakdown of Vocabulary SM-2 */}
                  <div className="bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] rounded-xl p-6 space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                        {pick('Структура словаря SM-2', 'SM-2 Vocabulary Breakdown')}
                      </h3>
                      <span className="text-xs font-mono text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                        {pick('Всего:', 'Total:')} {allCards.length}
                      </span>
                    </div>

                    <div className="flex items-center gap-6">
                      <div className="relative w-28 h-28 shrink-0">
                        <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
                          <circle
                            cx="50"
                            cy="50"
                            r={donutRadius}
                            fill="none"
                            stroke={isDark ? '#1E293B' : '#F1F5F9'}
                            strokeWidth="12"
                          />
                          {learningLen > 0 && (
                            <circle
                              cx="50"
                              cy="50"
                              r={donutRadius}
                              fill="none"
                              stroke={isDark ? '#3B82F6' : '#1D4ED8'}
                              strokeWidth="12"
                              strokeDasharray={`${learningLen} ${donutCircumference}`}
                              strokeDashoffset={-masteredLen}
                            />
                          )}
                          {masteredLen > 0 && (
                            <circle
                              cx="50"
                              cy="50"
                              r={donutRadius}
                              fill="none"
                              stroke={isDark ? '#10B981' : '#059669'}
                              strokeWidth="12"
                              strokeDasharray={`${masteredLen} ${donutCircumference}`}
                              strokeDashoffset={0}
                            />
                          )}
                        </svg>
                        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                          <span className="font-mono text-base font-semibold text-[#0F172A] dark:text-[#F1F5F9] tabular-nums">
                            {Math.round(
                              ((masteredCardsCount + learningCardsCount) / safeTotalCards) * 100,
                            )}
                            %
                          </span>
                          <span className="text-[10px] text-[#64748B] dark:text-[#94A3B8]">
                            {pick('активно', 'active')}
                          </span>
                        </div>
                      </div>

                      <div className="flex-1 space-y-2 text-xs font-mono tabular-nums">
                        <div className="flex items-center justify-between gap-2">
                          <span className="flex items-center gap-2 text-[#0F172A] dark:text-[#F1F5F9]">
                            <span className="w-2.5 h-2.5 rounded-sm bg-[#059669] dark:bg-[#10B981] inline-block" />
                            {pick('Закреплено', 'Mastered')}
                          </span>
                          <span className="text-[#0F172A] dark:text-[#F1F5F9]">
                            {masteredCardsCount}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="flex items-center gap-2 text-[#0F172A] dark:text-[#F1F5F9]">
                            <span className="w-2.5 h-2.5 rounded-sm bg-[#1D4ED8] dark:bg-[#3B82F6] inline-block" />
                            {pick('В изучении', 'Learning')}
                          </span>
                          <span className="text-[#0F172A] dark:text-[#F1F5F9]">
                            {learningCardsCount}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="flex items-center gap-2 text-[#64748B] dark:text-[#94A3B8]">
                            <span className="w-2.5 h-2.5 rounded-sm bg-[#E2E8F0] dark:bg-[#334155] inline-block" />
                            {pick('Осталось', 'Remaining')}
                          </span>
                          <span className="text-[#64748B] dark:text-[#94A3B8]">
                            {untouchedCardsCount}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Session Score Trend SVG Chart */}
                  <div className="bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] rounded-xl p-6 space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                        {pick('График точности по практикам', 'Practice Accuracy Trend')}
                      </h3>
                      <span className="text-xs font-mono text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                        {chronologicalSessions.length} {pick('записей', 'entries')}
                      </span>
                    </div>

                    {chronologicalSessions.length === 0 ? (
                      <div className="p-4 bg-[#F8FAFC] dark:bg-[#0B1120] border border-[#E2E8F0] dark:border-[#1E293B] rounded-lg text-xs text-[#475569] dark:text-[#94A3B8] leading-relaxed">
                        {pick(
                          'График появится после первой завершённой проверки: аудирования, устного диалога, чтения или письма B2.',
                          'This trend chart appears after your first completed listening, speaking, reading, or writing evaluation.',
                        )}
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <svg viewBox="0 0 320 110" className="w-full h-28 overflow-visible">
                          {[25, 50, 75, 100].map((v) => {
                            const y = 95 - (v / 100) * 80;
                            return (
                              <g key={v}>
                                <line
                                  x1="24"
                                  y1={y}
                                  x2="312"
                                  y2={y}
                                  stroke={isDark ? '#1E293B' : '#E2E8F0'}
                                  strokeDasharray="3 3"
                                />
                                <text
                                  x="0"
                                  y={y + 3}
                                  fontSize="9"
                                  fill={isDark ? '#94A3B8' : '#64748B'}
                                  fontFamily="monospace"
                                >
                                  {v}
                                </text>
                              </g>
                            );
                          })}

                          {chronologicalSessions.length > 1 && (
                            <polyline
                              fill="none"
                              stroke={isDark ? '#60A5FA' : '#1D4ED8'}
                              strokeWidth="2.2"
                              points={chronologicalSessions
                                .map((s, i) => {
                                  const x =
                                    28 +
                                    (i / Math.max(1, chronologicalSessions.length - 1)) * 276;
                                  const y =
                                    95 - (Math.min(100, Math.max(0, s.score)) / 100) * 80;
                                  return `${x},${y}`;
                                })
                                .join(' ')}
                            />
                          )}

                          {chronologicalSessions.map((s, i) => {
                            const x =
                              chronologicalSessions.length === 1
                                ? 166
                                : 28 + (i / (chronologicalSessions.length - 1)) * 276;
                            const y = 95 - (Math.min(100, Math.max(0, s.score)) / 100) * 80;
                            return (
                              <g key={s.id}>
                                <circle
                                  cx={x}
                                  cy={y}
                                  r="4"
                                  fill={isDark ? '#3B82F6' : '#1D4ED8'}
                                  stroke={isDark ? '#0B1120' : '#FFFFFF'}
                                  strokeWidth="1.5"
                                />
                                <text
                                  x={x}
                                  y={y - 8}
                                  textAnchor="middle"
                                  fontSize="9"
                                  fill={isDark ? '#F1F5F9' : '#0F172A'}
                                  fontFamily="monospace"
                                >
                                  {s.score}%
                                </text>
                              </g>
                            );
                          })}
                        </svg>
                        <div className="flex items-center justify-between text-[11px] font-mono text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                          <span>{pick('Ранние попытки', 'Earlier sessions')}</span>
                          <span>
                            {pick('Последняя:', 'Latest:')}{' '}
                            {chronologicalSessions[chronologicalSessions.length - 1].score}%
                          </span>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* 8-Week Course Progress Strip */}
                  <div className="bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] rounded-xl p-6 space-y-3">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                        {pick('8-недельный мост A2/B1 → B2', '8-Week A2/B1 → B2 Bridge')}
                      </span>
                      <span className="font-mono text-[#1D4ED8] dark:text-[#60A5FA] font-semibold tabular-nums">
                        {curriculumOverallPct}%
                      </span>
                    </div>
                    <div className="w-full h-2 bg-[#F1F5F9] dark:bg-[#1E293B] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#1D4ED8] dark:bg-[#3B82F6] rounded-full transition-all duration-300"
                        style={{ width: `${curriculumOverallPct}%` }}
                      />
                    </div>
                    <button
                      onClick={() => setDashboardMode('curriculum')}
                      className="w-full py-2 text-xs font-semibold text-[#1D4ED8] dark:text-[#60A5FA] bg-[#EFF6FF] dark:bg-[#1E3A8A]/45 hover:bg-[#DBEAFE] dark:hover:bg-[#1E3A8A]/70 rounded-lg transition-colors cursor-pointer"
                    >
                      {pick('Открыть план по неделям (1–8)', 'Open Weekly Roadmap (Weeks 1–8)')}
                    </button>
                  </div>
                </div>
              </div>
            </section>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Diagnostic Placement Modal */}
      {diagOpen && (
        <div
          onClick={() => setDiagOpen(false)}
          className="fixed inset-0 z-50 bg-[#0F172A]/60 dark:bg-black/75 flex items-center justify-center p-4 overscroll-contain"
        >
          <div
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] rounded-xl max-w-2xl w-full p-6 sm:p-8 space-y-6 max-h-[90vh] overflow-y-auto overscroll-contain"
          >
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-xl font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                  {pick('Экспресс-диагностика A2 → B2', 'Quick Placement Check A2 → B2')}
                </h2>
                <p className="text-xs text-[#64748B] dark:text-[#94A3B8] font-mono tabular-nums mt-0.5">
                  {diagResult
                    ? pick('Диагностика завершена', 'Diagnostic completed')
                    : pick(
                        `Вопрос ${diagIndex + 1} из ${DIAGNOSTIC_QUESTIONS.length} · ${DIAGNOSTIC_QUESTIONS[diagIndex].area}`,
                        `Question ${diagIndex + 1} of ${DIAGNOSTIC_QUESTIONS.length} · ${DIAGNOSTIC_QUESTIONS[diagIndex].area}`,
                      )}
                </p>
              </div>
              <button
                onClick={() => setDiagOpen(false)}
                aria-label={pick('Закрыть диагностику', 'Close diagnostic')}
                className="p-2 text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] rounded-lg hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {!diagResult ? (
              <div className="space-y-4">
                <div className="w-full h-1.5 bg-[#F1F5F9] dark:bg-[#1E293B] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#1D4ED8] dark:bg-[#3B82F6] transition-all"
                    style={{
                      width: `${Math.round(((diagIndex + 1) / DIAGNOSTIC_QUESTIONS.length) * 100)}%`,
                    }}
                  />
                </div>
                <p className="text-base en-prose leading-relaxed">
                  {DIAGNOSTIC_QUESTIONS[diagIndex].prompt}
                </p>
                <div className="space-y-2.5">
                  {DIAGNOSTIC_QUESTIONS[diagIndex].options.map((opt, idx) => (
                    <button
                      key={opt}
                      onClick={() => handleDiagSelect(idx)}
                      className="w-full text-left px-4 py-3 text-sm en-prose bg-[#F8FAFC] dark:bg-[#0B1120] hover:bg-[#EFF6FF] dark:hover:bg-[#1E3A8A]/40 hover:border-[#1D4ED8] dark:hover:border-[#3B82F6] border border-[#E2E8F0] dark:border-[#1E293B] rounded-lg transition-colors cursor-pointer"
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-5">
                <div className="p-5 bg-[#F8FAFC] dark:bg-[#0B1120] border border-[#E2E8F0] dark:border-[#1E293B] rounded-xl flex items-center justify-between gap-4">
                  <div>
                    <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                      {pick('Ваш ориентировочный уровень', 'Estimated CEFR Level')}
                    </div>
                    <div className="font-display text-3xl font-semibold text-[#1D4ED8] dark:text-[#60A5FA] mt-1">
                      {diagResult.estimate}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                      {pick('Точность', 'Accuracy')}
                    </div>
                    <div className="font-mono text-2xl font-semibold text-[#0F172A] dark:text-[#F1F5F9] tabular-nums mt-1">
                      {diagResult.scorePct}%
                    </div>
                  </div>
                </div>

                <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                  {DIAGNOSTIC_QUESTIONS.map((q) => {
                    const userPick = diagAnswers[q.id];
                    const isRight = userPick === q.answerIndex;
                    return (
                      <div
                        key={q.id}
                        className="p-3 border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#0B1120] rounded-lg text-xs space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2 font-medium">
                          <span className="text-[#0F172A] dark:text-[#F1F5F9]">{q.prompt}</span>
                          <span
                            className={
                              isRight
                                ? 'text-[#059669] dark:text-[#34D399]'
                                : 'text-[#DC2626] dark:text-[#F87171]'
                            }
                          >
                            {isRight ? pick('Верно', 'Correct') : pick('Ошибка', 'Incorrect')}
                          </span>
                        </div>
                        <p className="text-[#475569] dark:text-[#94A3B8]">
                          {lang === 'en'
                            ? DIAGNOSTIC_EXPLANATION_EN[q.id] || q.explanationRu
                            : q.explanationRu}
                        </p>
                      </div>
                    );
                  })}
                </div>

                <button
                  onClick={() => setDiagOpen(false)}
                  className="w-full py-2.5 text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8] rounded-lg transition-colors cursor-pointer"
                >
                  {pick('Сохранить результат и вернуться к занятиям', 'Save Result & Return')}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
