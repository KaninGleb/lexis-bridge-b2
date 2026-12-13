import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  GraduationCap,
  Layers,
  Volume2,
} from 'lucide-react';
import { CURRICULUM_8_WEEKS } from '../data/curriculum8Weeks';
import { GRAMMAR_MODULES } from '../data/grammarModules';
import { VOCAB_DECKS, ALL_FLASHCARDS } from '../data/vocabDecks';
import {
  CURRICULUM_EN_OVERLAY,
  DECK_DESCRIPTION_EN,
  GRAMMAR_EN_OVERLAY,
} from '../data/enContentOverlay';
import { useStudy } from '../context/StudyContext';
import { usePreferences } from '../context/PreferencesContext';
import { speakWithBrowserTts } from '../lib/audio';
import { TooltipIconButton } from './TooltipIconButton';
import { AppSection } from './DashboardView';

interface CurriculumRoadmapViewProps {
  onNavigate: (
    section: AppSection,
    subTab?: string,
    target?: { deckId?: string; moduleId?: string; targetId?: string },
  ) => void;
}

export function CurriculumRoadmapView({ onNavigate }: CurriculumRoadmapViewProps) {
  const { vocabProgress, moduleProgress, sessions } = useStudy();
  const { lang, pick } = usePreferences();
  const [selectedWeekNum, setSelectedWeekNum] = useState<number>(1);

  const weekProgressMap = useMemo(() => {
    const map: Record<
      number,
      {
        pct: number;
        grammarDone: number;
        grammarTotal: number;
        vocabStudied: number;
        vocabTotal: number;
        missionsDone: number;
      }
    > = {};

    CURRICULUM_8_WEEKS.forEach((wk) => {
      let grammarDone = 0;
      let grammarTotal = 0;
      wk.grammarModuleIds.forEach((mId) => {
        const mod = GRAMMAR_MODULES.find((m) => m.id === mId);
        const totalEx = mod?.exercises.length || 8;
        grammarTotal += totalEx;
        grammarDone += Math.min(totalEx, moduleProgress[mId]?.completedExerciseIds.length || 0);
      });

      const weekCards = ALL_FLASHCARDS.filter((c) => wk.vocabDeckIds.includes(c.deckId));
      const vocabTotal = weekCards.length;
      const vocabStudied = weekCards.filter((c) => Boolean(vocabProgress[c.id])).length;

      const missionsDone = wk.practiceMissions.filter((m) =>
        sessions.some((s) => {
          if (s.type !== m.subTab) return false;
          const keywords = m.targetId.split('-').slice(2);
          return keywords.some((kw) => kw.length >= 3 && s.title.toLowerCase().includes(kw));
        }),
      ).length;

      const grammarPart = grammarTotal > 0 ? (grammarDone / grammarTotal) * 50 : 0;
      const vocabPart =
        vocabTotal > 0 ? Math.min(1, vocabStudied / Math.max(10, vocabTotal * 0.5)) * 35 : 0;
      const missionPart =
        wk.practiceMissions.length > 0 ? (missionsDone / wk.practiceMissions.length) * 15 : 0;
      const pct = Math.min(100, Math.round(grammarPart + vocabPart + missionPart));

      map[wk.week] = {
        pct,
        grammarDone,
        grammarTotal,
        vocabStudied,
        vocabTotal,
        missionsDone,
      };
    });

    return map;
  }, [vocabProgress, moduleProgress, sessions]);

  const activeWeek =
    CURRICULUM_8_WEEKS.find((w) => w.week === selectedWeekNum) || CURRICULUM_8_WEEKS[0];
  const activeStats = weekProgressMap[activeWeek.week];
  const weekOverlay = CURRICULUM_EN_OVERLAY[activeWeek.week];

  const overallCoursePct = Math.round(
    CURRICULUM_8_WEEKS.reduce((acc, w) => acc + (weekProgressMap[w.week]?.pct || 0), 0) /
      CURRICULUM_8_WEEKS.length,
  );

  const checklistItems =
    lang === 'en' && weekOverlay?.checklistEn
      ? weekOverlay.checklistEn
      : activeWeek.weeklyChecklistRu;

  return (
    <div className="space-y-8">
      {/* Header Summary Card */}
      <section className="bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] rounded-xl p-6 sm:p-8 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="text-xs font-mono text-[#1D4ED8] dark:text-[#60A5FA] tabular-nums">
              {pick(
                'Структурированная программа · 8 недель · 16 модулей · 12 колод',
                'Structured Curriculum · 8 Weeks · 16 Modules · 12 Decks',
              )}
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
              {pick(
                'Интенсивный мост A2/B1 → Upper-Intermediate B2',
                'Intensive A2/B1 → Upper-Intermediate B2 Bridge',
              )}
            </h2>
            <p className="text-sm text-[#475569] dark:text-[#94A3B8] max-w-3xl leading-relaxed">
              {pick(
                'Пошаговый маршрут по 2 грамматических модуля в неделю с подробной теорией на русском языке, подобранными колодами слов и целевыми заданиями. Прогресс каждой недели считается автоматически по выполненным упражнениям.',
                'Step-by-step track covering 2 grammar modules per week with clear study guides, curated SM-2 vocabulary sets, and targeted practice missions. Weekly progress updates strictly from completed exercises.',
              )}
            </p>
          </div>
          <div className="bg-[#F8FAFC] dark:bg-[#0B1120] border border-[#E2E8F0] dark:border-[#1E293B] rounded-xl px-5 py-4 shrink-0 text-right">
            <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">
              {pick('Пройдено программы', 'Course Completion')}
            </div>
            <div className="font-mono text-3xl font-semibold text-[#1D4ED8] dark:text-[#60A5FA] tabular-nums mt-0.5">
              {overallCoursePct}%
            </div>
            <div className="text-[11px] text-[#475569] dark:text-[#94A3B8] mt-0.5">
              {pick('8 недель · ~36 часов', '8 weeks · ~36 hours')}
            </div>
          </div>
        </div>

        {/* 8-Week Selector Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5 pt-2">
          {CURRICULUM_8_WEEKS.map((wk) => {
            const st = weekProgressMap[wk.week];
            const isActive = wk.week === activeWeek.week;
            return (
              <button
                key={wk.week}
                onClick={() => setSelectedWeekNum(wk.week)}
                className={`p-3 rounded-lg border text-left transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-[#EFF6FF] dark:bg-[#1E3A8A]/40 border-[#1D4ED8] dark:border-[#3B82F6] text-[#0F172A] dark:text-[#F1F5F9]'
                    : 'bg-[#F8FAFC] dark:bg-[#0B1120] border-[#E2E8F0] dark:border-[#1E293B] hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B] text-[#475569] dark:text-[#94A3B8]'
                }`}
              >
                <div className="flex items-center justify-between gap-1 text-[11px] font-mono tabular-nums">
                  <span
                    className={
                      isActive
                        ? 'text-[#1D4ED8] dark:text-[#60A5FA] font-semibold'
                        : 'text-[#64748B] dark:text-[#94A3B8]'
                    }
                  >
                    {pick(`Нед. ${wk.week}`, `Wk ${wk.week}`)}
                  </span>
                  <span
                    className={
                      st.pct >= 80
                        ? 'text-[#059669] dark:text-[#34D399] font-semibold'
                        : 'text-[#0F172A] dark:text-[#F1F5F9]'
                    }
                  >
                    {st.pct}%
                  </span>
                </div>
                <div className="text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mt-1 line-clamp-1">
                  {wk.cefrStage}
                </div>
                <div className="w-full h-1.5 bg-[#E2E8F0] dark:bg-[#1E293B] rounded-full overflow-hidden mt-2">
                  <div
                    className={`h-full rounded-full ${
                      st.pct >= 80
                        ? 'bg-[#059669] dark:bg-[#10B981]'
                        : 'bg-[#1D4ED8] dark:bg-[#3B82F6]'
                    }`}
                    style={{ width: `${Math.max(0, Math.min(100, st.pct))}%` }}
                  />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Active Week Detailed Workspace */}
      <AnimatePresence mode="wait">
        <motion.section
          key={activeWeek.week}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.16, ease: 'easeOut' }}
          className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
        >
          {/* Left: Grammar Explanations + Traps + Checklist */}
          <div className="lg:col-span-7 bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] rounded-xl p-6 sm:p-8 space-y-6">
            <div className="space-y-2 border-b border-[#E2E8F0] dark:border-[#1E293B] pb-5">
              <div className="flex flex-wrap items-center gap-3 text-xs font-mono text-[#475569] dark:text-[#94A3B8] tabular-nums">
                <span className="text-[#1D4ED8] dark:text-[#60A5FA] font-semibold">
                  {activeWeek.cefrStage}
                </span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />~{activeWeek.hoursEstimate}{' '}
                  {pick('ч.', 'hrs')}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {pick('Выполнено:', 'Completed:')} {activeStats.pct}%
                </span>
              </div>
              <h3 className="font-display text-2xl font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                {lang === 'en' ? activeWeek.titleEn : activeWeek.titleRu}
              </h3>
              {lang === 'ru' && (
                <p className="text-xs font-mono text-[#64748B] dark:text-[#94A3B8]">
                  {activeWeek.titleEn}
                </p>
              )}
              <p className="text-sm text-[#475569] dark:text-[#CBD5E1] leading-relaxed pt-1">
                {lang === 'en' && weekOverlay ? weekOverlay.goalEn : activeWeek.goalRu}
              </p>
            </div>

            {/* Comprehensive Grammar Guide */}
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                <GraduationCap className="w-4 h-4 text-[#1D4ED8] dark:text-[#60A5FA]" />
                {pick(
                  'Грамматический конспект недели (на русском)',
                  'Weekly Grammar Guide (English)',
                )}
              </div>
              <p className="text-sm text-[#0F172A] dark:text-[#E2E8F0] leading-relaxed bg-[#F8FAFC] dark:bg-[#0B1120] border border-[#E2E8F0] dark:border-[#1E293B] rounded-lg p-4">
                {lang === 'en' && weekOverlay
                  ? weekOverlay.grammarGuideEn
                  : activeWeek.grammarGuideRu}
              </p>
              <div className="p-4 bg-[#FFFBEB] dark:bg-[#78350F]/25 border border-[#FDE68A] dark:border-[#92400E] rounded-lg space-y-1">
                <div className="text-xs font-semibold text-[#B45309] dark:text-[#FBBF24]">
                  {pick('Типичная ловушка русскоязычных', 'Common Accuracy Trap')}
                </div>
                <p className="text-xs text-[#78350F] dark:text-[#FDE68A] leading-relaxed">
                  {lang === 'en' && weekOverlay
                    ? weekOverlay.trapFocusEn
                    : activeWeek.russianTrapFocusRu}
                </p>
              </div>
            </div>

            {/* 2 Grammar Modules for the Week */}
            <div className="space-y-3">
              <div className="text-xs font-semibold text-[#64748B] dark:text-[#94A3B8]">
                {pick(
                  `Грамматические мастерские этой недели (${activeStats.grammarDone} / ${activeStats.grammarTotal} задач)`,
                  `Grammar Workshops This Week (${activeStats.grammarDone} / ${activeStats.grammarTotal} tasks)`,
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {activeWeek.grammarModuleIds.map((mId) => {
                  const mod = GRAMMAR_MODULES.find((m) => m.id === mId);
                  if (!mod) return null;
                  const mp = moduleProgress[mod.id];
                  const doneCount = mp?.completedExerciseIds.length || 0;
                  const total = mod.exercises.length;
                  const modEn = GRAMMAR_EN_OVERLAY[mod.id];
                  return (
                    <div
                      key={mod.id}
                      className="p-4 bg-[#F8FAFC] dark:bg-[#0B1120] border border-[#E2E8F0] dark:border-[#1E293B] rounded-lg flex flex-col justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                          <span>
                            {pick(`Модуль ${mod.order}`, `Module ${mod.order}`)} · {mod.level}
                          </span>
                          <span
                            className={
                              mp?.mastered
                                ? 'text-[#059669] dark:text-[#34D399] font-semibold'
                                : ''
                            }
                          >
                            {doneCount}/{total}
                          </span>
                        </div>
                        <div className="text-sm font-semibold en-prose">{mod.titleEn}</div>
                        <div className="text-xs text-[#475569] dark:text-[#94A3B8] line-clamp-2">
                          {lang === 'en' ? modEn?.summaryEn || mod.titleEn : mod.titleRu}
                        </div>
                      </div>
                      <button
                        onClick={() => onNavigate('grammar', undefined, { moduleId: mod.id })}
                        className="inline-flex items-center justify-between px-3 py-2 text-xs font-semibold text-[#1D4ED8] dark:text-[#60A5FA] bg-white dark:bg-[#111827] hover:bg-[#EFF6FF] dark:hover:bg-[#1E3A8A]/35 border border-[#E2E8F0] dark:border-[#334155] rounded-md transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <span>{pick('Открыть теорию и практику', 'Open theory & drills')}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Weekly Checklist */}
            <div className="space-y-2 pt-2 border-t border-[#E2E8F0] dark:border-[#1E293B]">
              <div className="text-xs font-semibold text-[#64748B] dark:text-[#94A3B8]">
                {pick('Критерии завершения недели', 'Weekly Completion Checklist')}
              </div>
              <ul className="space-y-2">
                {checklistItems.map((item, idx) => {
                  const checked =
                    (idx === 0 &&
                      activeStats.grammarDone >= Math.ceil(activeStats.grammarTotal * 0.6)) ||
                    (idx === 1 && activeStats.vocabStudied >= 10) ||
                    (idx === 2 && activeStats.missionsDone >= 1);
                  return (
                    <li
                      key={item}
                      className="flex items-start gap-2.5 text-xs text-[#475569] dark:text-[#94A3B8]"
                    >
                      <CheckCircle2
                        className={`w-4 h-4 shrink-0 mt-0.5 ${
                          checked
                            ? 'text-[#059669] dark:text-[#34D399]'
                            : 'text-[#CBD5E1] dark:text-[#475569]'
                        }`}
                      />
                      <span
                        className={
                          checked
                            ? 'text-[#0F172A] dark:text-[#F1F5F9] font-medium'
                            : ''
                        }
                      >
                        {item}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>

          {/* Right: Vocabulary Sets + Spotlight B2 Words + Practice Missions */}
          <div className="lg:col-span-5 space-y-6">
            {/* Curated Vocabulary Decks */}
            <div className="bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] rounded-xl p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                  <Layers className="w-4 h-4 text-[#1D4ED8] dark:text-[#60A5FA]" />
                  {pick('Словарь недели (SM-2)', 'Weekly Vocabulary (SM-2)')}
                </div>
                <span className="text-xs font-mono text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                  {activeStats.vocabStudied} / {activeStats.vocabTotal}{' '}
                  {pick('изучено', 'studied')}
                </span>
              </div>

              <div className="space-y-2.5">
                {activeWeek.vocabDeckIds.map((dId) => {
                  const deck = VOCAB_DECKS.find((d) => d.id === dId);
                  if (!deck) return null;
                  const cardsInDeck = ALL_FLASHCARDS.filter((c) => c.deckId === deck.id);
                  const studiedInDeck = cardsInDeck.filter((c) =>
                    Boolean(vocabProgress[c.id]),
                  ).length;
                  return (
                    <div
                      key={deck.id}
                      className="p-3.5 bg-[#F8FAFC] dark:bg-[#0B1120] border border-[#E2E8F0] dark:border-[#1E293B] rounded-lg space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs font-mono text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                        <span>{deck.levelRange}</span>
                        <span>
                          {studiedInDeck}/{cardsInDeck.length} {pick('карт', 'cards')}
                        </span>
                      </div>
                      <div className="text-sm font-semibold en-prose">{deck.titleEn}</div>
                      <div className="text-xs text-[#475569] dark:text-[#94A3B8] line-clamp-2">
                        {lang === 'en'
                          ? DECK_DESCRIPTION_EN[deck.id] || deck.descriptionRu
                          : deck.titleRu}
                      </div>
                      <button
                        onClick={() => onNavigate('vocabulary', undefined, { deckId: deck.id })}
                        className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8] rounded-md transition-colors whitespace-nowrap cursor-pointer"
                      >
                        {pick('Учить колоду в SM-2', 'Study Deck in SM-2')}
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* Spotlight Words Preview */}
              <div className="pt-2 border-t border-[#E2E8F0] dark:border-[#1E293B] space-y-2">
                <div className="text-xs font-semibold text-[#64748B] dark:text-[#94A3B8]">
                  {pick('Фокус-слова недели', 'Spotlight B2 Vocabulary')}
                </div>
                <div className="divide-y divide-[#E2E8F0] dark:divide-[#1E293B]">
                  {activeWeek.spotlightWords.map((sw) => {
                    const swEn = weekOverlay?.spotlightEn?.[sw.word];
                    return (
                      <div
                        key={sw.word}
                        className="py-2.5 flex items-start justify-between gap-3"
                      >
                        <div className="space-y-0.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-semibold en-prose">{sw.word}</span>
                            <span className="text-xs text-[#1D4ED8] dark:text-[#60A5FA]">
                              — {lang === 'en' && swEn ? swEn.gloss : sw.translationRu}
                            </span>
                          </div>
                          <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                            {lang === 'en' && swEn ? swEn.usageNote : sw.usageNoteRu}
                          </p>
                        </div>
                        <TooltipIconButton
                          onClick={() =>
                            speakWithBrowserTts(sw.word, 0.95, sw.word, { forceProgress: false })
                          }
                          tooltip={pick('Слушать', 'Play')}
                          ariaLabel={pick(`Произнести ${sw.word}`, `Pronounce ${sw.word}`)}
                          variant="ghost"
                          size="sm"
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                        </TooltipIconButton>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Weekly Practice Missions */}
            <div className="bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] rounded-xl p-6 space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                <BookOpen className="w-4 h-4 text-[#1D4ED8] dark:text-[#60A5FA]" />
                {pick('Речевые и текстовые миссии недели', 'Weekly Speaking & Text Missions')}
              </div>
              <div className="space-y-2.5">
                {activeWeek.practiceMissions.map((m) => (
                  <button
                    key={m.targetId}
                    onClick={() => onNavigate(m.section, m.subTab, { targetId: m.targetId })}
                    className="w-full p-3.5 text-left bg-[#F8FAFC] dark:bg-[#0B1120] hover:bg-[#EFF6FF] dark:hover:bg-[#1E3A8A]/35 border border-[#E2E8F0] dark:border-[#1E293B] hover:border-[#1D4ED8] dark:hover:border-[#3B82F6] rounded-lg transition-colors flex items-center justify-between gap-3 cursor-pointer"
                  >
                    <div>
                      <div className="text-[11px] font-mono text-[#1D4ED8] dark:text-[#60A5FA]">
                        {m.subTab === 'listening'
                          ? pick('Аудирование', 'Listening')
                          : m.subTab === 'speaking'
                          ? pick('Устная речь', 'Speaking')
                          : m.subTab === 'reading'
                          ? pick('Чтение B2', 'Reading B2')
                          : pick('Письмо B2', 'Writing B2')}
                      </div>
                      <div className="text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mt-0.5">
                        {lang === 'en' && weekOverlay?.missionsEn?.[m.targetId]
                          ? weekOverlay.missionsEn[m.targetId]
                          : m.labelRu}
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-[#1D4ED8] dark:text-[#60A5FA] shrink-0" />
                  </button>
                ))}
              </div>
            </div>
          </div>
        </motion.section>
      </AnimatePresence>
    </div>
  );
}
