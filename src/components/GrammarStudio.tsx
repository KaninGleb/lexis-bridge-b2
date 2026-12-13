import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  CheckCircle2,
  HelpCircle,
  PanelLeftOpen,
  Sparkles,
  X,
  XCircle,
} from 'lucide-react';
import { GRAMMAR_MODULES } from '../data/grammarModules';
import { GRAMMAR_EN_OVERLAY, translateExercisePrompt } from '../data/enContentOverlay';
import { useStudy } from '../context/StudyContext';
import { usePreferences } from '../context/PreferencesContext';
import { useFocusShortcut } from '../lib/useFocusShortcut';
import { readNavState, patchNavState } from '../lib/navStorage';
import { GrammarExercise } from '../types/learning';
import { FocusModeButton } from './FocusModeButton';

function normalizeAnswer(val: string): string {
  return val
    .trim()
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/\s+/g, ' ');
}

export function GrammarStudio({ initialModuleId }: { initialModuleId?: string }) {
  const { moduleProgress, recordGrammarAttempt } = useStudy();
  const { lang, pick } = usePreferences();

  const [selectedId, setSelectedId] = useState<string>(() => {
    if (initialModuleId && GRAMMAR_MODULES.some((m) => m.id === initialModuleId)) {
      return initialModuleId;
    }
    const saved = readNavState().grammarModuleId;
    if (saved && GRAMMAR_MODULES.some((m) => m.id === saved)) {
      return saved;
    }
    return GRAMMAR_MODULES[0].id;
  });
  const [mode, setMode] = useState<'theory' | 'practice'>('theory');
  const [focusMode, setFocusMode] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const toggleFocusMode = useCallback(() => {
    setFocusMode((f) => !f);
    setDrawerOpen(false);
  }, []);
  useFocusShortcut(toggleFocusMode);

  useEffect(() => {
    if (initialModuleId && GRAMMAR_MODULES.some((m) => m.id === initialModuleId)) {
      setSelectedId(initialModuleId);
      setMode('theory');
    }
  }, [initialModuleId]);

  useEffect(() => {
    patchNavState({ grammarModuleId: selectedId });
  }, [selectedId]);

  // Exercise state
  const [exIndex, setExIndex] = useState(0);
  const [textInput, setTextInput] = useState('');
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [checkedResult, setCheckedResult] = useState<{
    isCorrect: boolean;
    explanationRu: string;
    correctAnswer: string;
  } | null>(null);

  // AI extra drills per module
  const [aiDrillsByModule, setAiDrillsByModule] = useState<Record<string, GrammarExercise[]>>({});
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const activeModule = useMemo(
    () => GRAMMAR_MODULES.find((m) => m.id === selectedId) || GRAMMAR_MODULES[0],
    [selectedId],
  );
  const enOverlay = GRAMMAR_EN_OVERLAY[activeModule.id];

  const exercises = useMemo(
    () => [...activeModule.exercises, ...(aiDrillsByModule[activeModule.id] || [])],
    [activeModule, aiDrillsByModule],
  );

  const currentExercise = exercises[exIndex] || exercises[0];
  const modStats = moduleProgress[activeModule.id];

  const handleSelectModule = (id: string) => {
    setSelectedId(id);
    setExIndex(0);
    setTextInput('');
    setSelectedOption(null);
    setShowHint(false);
    setCheckedResult(null);
    setAiError(null);
    setDrawerOpen(false);
  };

  const handleCheck = async () => {
    if (!currentExercise) return;
    const rawUserAns =
      currentExercise.type === 'choice' ? selectedOption || '' : textInput;
    if (!rawUserAns.trim()) return;

    const normUser = normalizeAnswer(rawUserAns);
    const validSet = new Set(
      [currentExercise.answer, ...(currentExercise.acceptedAnswers || [])].map(normalizeAnswer),
    );
    const isCorrect = validSet.has(normUser);

    setCheckedResult({
      isCorrect,
      explanationRu: currentExercise.explanationRu,
      correctAnswer: currentExercise.answer,
    });

    await recordGrammarAttempt(
      activeModule.id,
      currentExercise.id,
      isCorrect,
      activeModule.exercises.length,
    );
  };

  const handleNext = () => {
    setTextInput('');
    setSelectedOption(null);
    setShowHint(false);
    setCheckedResult(null);
    if (exIndex + 1 < exercises.length) {
      setExIndex(exIndex + 1);
    } else {
      setExIndex(0);
    }
  };

  const handleGenerateAiDrills = async () => {
    setAiLoading(true);
    setAiError(null);
    try {
      const resp = await fetch('/api/ai/grammar-drill', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topicTitle: activeModule.titleEn,
          grammarRuleSummary: lang === 'en' ? enOverlay?.coreIdeaEn || activeModule.titleEn : activeModule.coreIdeaRu,
          uiLang: lang,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || pick('Не удалось сгенерировать задания.', 'Could not generate drills.'));
      const newItems: GrammarExercise[] = (data.items || []).map((it: any, idx: number) => ({
        id: `ai-${activeModule.id}-${Date.now()}-${idx}`,
        type: it.type === 'choice' || it.type === 'transform' ? it.type : 'gap',
        prompt: String(it.prompt || ''),
        options: Array.isArray(it.options) ? it.options.map(String) : undefined,
        answer: String(it.answer || ''),
        hintRu: String(it.hintRu || ''),
        explanationRu: String(it.explanationRu || ''),
      }));
      if (newItems.length > 0) {
        setAiDrillsByModule((prev) => ({
          ...prev,
          [activeModule.id]: [...(prev[activeModule.id] || []), ...newItems],
        }));
        setExIndex(exercises.length);
        setTextInput('');
        setSelectedOption(null);
        setCheckedResult(null);
        setMode('practice');
      }
    } catch (err) {
      setAiError(err instanceof Error ? err.message : pick('Ошибка AI-генератора.', 'AI generator error.'));
    } finally {
      setAiLoading(false);
    }
  };

  const renderModulesList = () => (
    <div className="bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] rounded-xl p-4 space-y-1.5 max-h-[680px] overflow-y-auto">
      <div className="px-2 py-1.5 text-xs font-semibold text-[#64748B] dark:text-[#94A3B8]">
        {pick('Программа (16 модулей)', 'Curriculum (16 Modules)')}
      </div>
      {GRAMMAR_MODULES.map((mod) => {
        const st = moduleProgress[mod.id];
        const active = mod.id === activeModule.id;
        const doneCount = st?.completedExerciseIds.length ?? 0;
        const modOverlay = GRAMMAR_EN_OVERLAY[mod.id];
        return (
          <button
            key={mod.id}
            onClick={() => handleSelectModule(mod.id)}
            className={`w-full text-left px-3 py-2.5 rounded-lg transition-colors flex items-start justify-between gap-2 cursor-pointer ${
              active
                ? 'bg-[#EFF6FF] dark:bg-[#1E3A8A]/45 text-[#1D4ED8] dark:text-[#60A5FA]'
                : 'hover:bg-[#F8FAFC] dark:hover:bg-[#1E293B] text-[#0F172A] dark:text-[#F1F5F9]'
            }`}
          >
            <div className="min-w-0">
              <div className="text-xs font-mono text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                {String(mod.order).padStart(2, '0')} · {mod.level} · {mod.estimatedMinutes} {pick('мин', 'min')}
              </div>
              <div className={`text-sm font-medium mt-0.5 leading-snug ${active ? 'font-semibold' : ''}`}>
                {mod.titleEn}
              </div>
              <div className="text-xs text-[#475569] dark:text-[#94A3B8] mt-0.5 truncate">
                {lang === 'en' ? modOverlay?.summaryEn || mod.titleEn : mod.titleRu}
              </div>
            </div>
            <span className="text-xs font-mono tabular-nums text-[#64748B] dark:text-[#94A3B8] shrink-0 pt-0.5">
              {st?.mastered ? '✓ ' : ''}
              {doneCount}/{mod.exercises.length}
            </span>
          </button>
        );
      })}
    </div>
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
            {pick('Грамматический мост B1 → B2', 'B1 → B2 Grammar Bridge')}
          </h1>
          <p className="text-sm text-[#475569] dark:text-[#94A3B8] mt-1">
            {pick(
              '16 структурированных мастерских с разбором типичных ошибок русскоязычных разработчиков',
              '16 structured workshops targeting high-frequency B1 → B2 accuracy traps and upgrades',
            )}
          </p>
        </div>

        <FocusModeButton
          focusMode={focusMode}
          onToggle={toggleFocusMode}
          label={focusMode ? pick('Показать модули', 'Show modules') : pick('Режим фокуса', 'Focus mode')}
          className="self-start sm:self-auto"
        />
      </div>

      {/* Slide-over Module Drawer when in Focus Mode */}
      <AnimatePresence>
        {focusMode && drawerOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-[#0F172A]/45 dark:bg-black/65 flex"
            onClick={() => setDrawerOpen(false)}
          >
            <motion.div
              initial={{ x: -320 }}
              animate={{ x: 0 }}
              exit={{ x: -320 }}
              transition={{ duration: 0.18, ease: 'easeOut' }}
              onClick={(e) => e.stopPropagation()}
              className="w-[min(92vw,380px)] h-full bg-[#F8FAFC] dark:bg-[#0B1120] border-r border-[#E2E8F0] dark:border-[#1E293B] p-4 overflow-y-auto space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                  {pick('Грамматические модули', 'Grammar Modules')}
                </span>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label={pick('Закрыть панель', 'Close panel')}
                  className="p-1.5 text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] rounded-md cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              {renderModulesList()}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <div
        className={
          focusMode
            ? 'max-w-[840px] mx-auto'
            : 'grid grid-cols-1 lg:grid-cols-12 gap-8 items-start'
        }
      >
        {!focusMode && <aside className="lg:col-span-4">{renderModulesList()}</aside>}

        {/* Right: Active Module Workspace */}
        <div className={`${focusMode ? '' : 'lg:col-span-8'} bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] rounded-xl p-6 sm:p-8 space-y-6`}>
          {focusMode && (
            <div className="flex items-center justify-between pb-3 border-b border-[#E2E8F0] dark:border-[#1E293B]">
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#1D4ED8] dark:text-[#60A5FA] bg-[#EFF6FF] dark:bg-[#1E3A8A]/40 rounded-lg cursor-pointer"
              >
                <PanelLeftOpen className="w-3.5 h-3.5" />
                {pick('Выбрать модуль', 'Switch module')}
              </button>
              <span className="text-xs font-mono text-[#64748B] dark:text-[#94A3B8]">
                {pick('Режим фокуса', 'Focus mode')}
              </span>
            </div>
          )}

          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-[#E2E8F0] dark:border-[#1E293B]">
            <div>
              <div className="text-xs font-mono text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                {pick(
                  `Модуль ${activeModule.order} из ${GRAMMAR_MODULES.length} · Уровень ${activeModule.level}`,
                  `Module ${activeModule.order} of ${GRAMMAR_MODULES.length} · Level ${activeModule.level}`,
                )}
                {modStats &&
                  pick(
                    ` · Выполнено ${modStats.completedExerciseIds.length}/${activeModule.exercises.length}`,
                    ` · Completed ${modStats.completedExerciseIds.length}/${activeModule.exercises.length}`,
                  )}
              </div>
              <h2 className="font-display text-2xl font-semibold text-[#0F172A] dark:text-[#F1F5F9] mt-1">
                {activeModule.titleEn}
              </h2>
              <p className="text-sm text-[#475569] dark:text-[#94A3B8] mt-1">
                {lang === 'en' ? enOverlay?.summaryEn || activeModule.summaryRu : activeModule.summaryRu}
              </p>
            </div>

            <div className="flex items-center gap-1 p-1 bg-[#F1F5F9] dark:bg-[#0B1120] rounded-lg self-start shrink-0">
              <button
                onClick={() => setMode('theory')}
                className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  mode === 'theory'
                    ? 'bg-white dark:bg-[#1E293B] text-[#0F172A] dark:text-[#F1F5F9] shadow-sm font-semibold'
                    : 'text-[#475569] dark:text-[#94A3B8]'
                }`}
              >
                {pick('Теория и ловушки', 'Theory & Traps')}
              </button>
              <button
                onClick={() => setMode('practice')}
                className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  mode === 'practice'
                    ? 'bg-white dark:bg-[#1E293B] text-[#0F172A] dark:text-[#F1F5F9] shadow-sm font-semibold'
                    : 'text-[#475569] dark:text-[#94A3B8]'
                }`}
              >
                {pick(`Тренажёр (${exercises.length})`, `Practice (${exercises.length})`)}
              </button>
            </div>
          </div>

          <AnimatePresence mode="wait">
            {mode === 'theory' ? (
              <motion.div
                key={`theory-${activeModule.id}`}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.16, ease: 'easeOut' }}
                className="space-y-7"
              >
                <div className="space-y-2">
                  <h3 className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                    {pick('Суть правила', 'Core Rule')}
                  </h3>
                  <p className="text-sm text-[#334155] dark:text-[#CBD5E1] leading-relaxed">
                    {lang === 'en' ? enOverlay?.coreIdeaEn || activeModule.coreIdeaRu : activeModule.coreIdeaRu}
                  </p>
                </div>

                <div className="space-y-3">
                  <h3 className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                    {pick('Ключевые формулы', 'Key Patterns')}
                  </h3>
                  <div className="divide-y divide-[#E2E8F0] dark:divide-[#1E293B] border border-[#E2E8F0] dark:border-[#1E293B] rounded-lg">
                    {activeModule.formulas.map((f, idx) => (
                      <div key={idx} className="p-3.5 grid grid-cols-1 sm:grid-cols-12 gap-2 items-baseline">
                        <div className="sm:col-span-3 text-xs font-semibold text-[#1D4ED8] dark:text-[#60A5FA]">
                          {f.label}
                        </div>
                        <div className="sm:col-span-4 font-mono text-xs text-[#0F172A] dark:text-[#F1F5F9]">
                          {f.structure}
                        </div>
                        <div className="sm:col-span-5 text-xs en-prose text-[#334155] dark:text-[#CBD5E1]">
                          “{f.example}”
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-3">
                  <h3 className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                    {pick('Типичные ловушки русскоязычных', 'Common Accuracy Traps')}
                  </h3>
                  <div className="space-y-3">
                    {activeModule.trapsRu.map((t, idx) => (
                      <div key={idx} className="p-4 bg-[#F8FAFC] dark:bg-[#0B1120] border border-[#E2E8F0] dark:border-[#1E293B] rounded-lg space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="inline-flex items-center gap-1 font-medium text-[#DC2626] dark:text-[#F87171]">
                            <XCircle className="w-3.5 h-3.5" /> {pick('Ошибочно:', 'Avoid:')}
                          </span>
                          <span className="line-through text-[#64748B] dark:text-[#94A3B8]">{t.wrong}</span>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="inline-flex items-center gap-1 font-medium text-[#059669] dark:text-[#34D399]">
                            <CheckCircle2 className="w-3.5 h-3.5" /> {pick('Верно:', 'Natural:')}
                          </span>
                          <span className="font-medium text-[#0F172A] dark:text-[#F1F5F9]">{t.right}</span>
                        </div>
                        <p className="text-xs text-[#475569] dark:text-[#94A3B8] pt-1">
                          {lang === 'en' ? enOverlay?.trapsNotesEn[idx] || t.noteRu : t.noteRu}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-3">
                  <h3 className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                    {pick('Апгрейд речи: B1 → B2', 'Fluency Upgrade: B1 → B2')}
                  </h3>
                  {activeModule.b1VsB2Upgrade.map((up, idx) => (
                    <div key={idx} className="p-4 border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC]/50 dark:bg-[#0B1120]/50 rounded-lg space-y-2 text-sm">
                      <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                        {pick('Базовый B1:', 'Basic B1:')} “{up.b1}”
                      </div>
                      <div className="text-sm font-medium text-[#1D4ED8] dark:text-[#60A5FA]">
                        {pick('Уверенный B2:', 'Confident B2:')} “{up.b2}”
                      </div>
                      <div className="text-xs text-[#475569] dark:text-[#94A3B8]">
                        {lang === 'en' ? enOverlay?.upgradeWhyEn[idx] || up.whyRu : up.whyRu}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="pt-2">
                  <button
                    onClick={() => setMode('practice')}
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#1D4ED8] dark:bg-[#3B82F6] hover:bg-[#1E40AF] dark:hover:bg-[#2563EB] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {pick(`Перейти к практике (${exercises.length} заданий)`, `Start practice (${exercises.length} drills)`)}
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key={`practice-${activeModule.id}`}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.16, ease: 'easeOut' }}
                className="space-y-6"
              >
                {/* Exercise Progress Dots / Tabs */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {exercises.map((ex, idx) => {
                      const done = modStats?.completedExerciseIds.includes(ex.id);
                      return (
                        <button
                          key={ex.id}
                          onClick={() => {
                            setExIndex(idx);
                            setTextInput('');
                            setSelectedOption(null);
                            setShowHint(false);
                            setCheckedResult(null);
                          }}
                          className={`w-8 h-8 rounded-md text-xs font-mono tabular-nums border transition-colors cursor-pointer ${
                            idx === exIndex
                              ? 'bg-[#1D4ED8] dark:bg-[#3B82F6] text-white border-[#1D4ED8] dark:border-[#3B82F6]'
                              : done
                                ? 'bg-[#ECFDF5] dark:bg-[#064E3B]/45 text-[#059669] dark:text-[#34D399] border-[#A7F3D0] dark:border-[#047857]'
                                : 'bg-[#F8FAFC] dark:bg-[#0B1120] text-[#475569] dark:text-[#94A3B8] border-[#E2E8F0] dark:border-[#1E293B] hover:border-[#94A3B8] dark:hover:border-[#334155]'
                          }`}
                        >
                          {idx + 1}
                        </button>
                      );
                    })}
                  </div>

                  <button
                    onClick={handleGenerateAiDrills}
                    disabled={aiLoading}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#1D4ED8] dark:text-[#60A5FA] bg-[#EFF6FF] dark:bg-[#1E3A8A]/45 hover:bg-[#DBEAFE] dark:hover:bg-[#1E3A8A]/70 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    {aiLoading
                      ? pick('Генерируем...', 'Generating...')
                      : pick('+ 4 задания от AI', '+ 4 AI Drills')}
                  </button>
                </div>

                {aiError && (
                  <div className="p-3 bg-[#FEF2F2] dark:bg-[#7F1D1D]/30 border border-[#FECACA] dark:border-[#991B1B] rounded-lg text-xs text-[#DC2626] dark:text-[#F87171]">
                    {aiError}
                  </div>
                )}

                {currentExercise && (
                  <div className="p-6 bg-[#F8FAFC] dark:bg-[#0B1120] border border-[#E2E8F0] dark:border-[#1E293B] rounded-xl space-y-5">
                    <div className="flex items-center justify-between gap-2 text-xs text-[#64748B] dark:text-[#94A3B8]">
                      <span className="font-mono">
                        {pick(`Задание ${exIndex + 1} из ${exercises.length}`, `Drill ${exIndex + 1} of ${exercises.length}`)} ·{' '}
                        {currentExercise.type === 'choice'
                          ? pick('Выбор формы', 'Multiple Choice')
                          : currentExercise.type === 'gap'
                            ? pick('Заполните пропуск', 'Fill the Gap')
                            : currentExercise.type === 'error'
                              ? pick('Исправьте ошибку', 'Error Correction')
                              : pick('Трансформация B2', 'B2 Transformation')}
                      </span>
                      {(lang === 'ru' || currentExercise.id.startsWith('ai-')) && (
                        <button
                          onClick={() => setShowHint((s) => !s)}
                          className="inline-flex items-center gap-1 text-[#1D4ED8] dark:text-[#60A5FA] hover:underline cursor-pointer"
                        >
                          <HelpCircle className="w-3.5 h-3.5" />
                          {showHint ? pick('Скрыть подсказку', 'Hide hint') : pick('Подсказка', 'Hint')}
                        </button>
                      )}
                    </div>

                    <p className="text-base en-prose text-[#0F172A] dark:text-[#F1F5F9] leading-relaxed">
                      {translateExercisePrompt(currentExercise.prompt, lang)}
                    </p>

                    {showHint && (
                      <div className="p-3 bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] rounded-lg text-xs text-[#475569] dark:text-[#CBD5E1]">
                        {currentExercise.hintRu}
                      </div>
                    )}

                    {currentExercise.type === 'choice' && currentExercise.options ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {currentExercise.options.map((opt) => (
                          <button
                            key={opt}
                            disabled={Boolean(checkedResult)}
                            onClick={() => setSelectedOption(opt)}
                            className={`p-3.5 text-left text-sm en-prose rounded-lg border transition-colors cursor-pointer ${
                              selectedOption === opt
                                ? 'bg-[#EFF6FF] dark:bg-[#1E3A8A]/45 border-[#1D4ED8] dark:border-[#3B82F6] text-[#1D4ED8] dark:text-[#60A5FA] font-semibold'
                                : 'bg-white dark:bg-[#111827] border-[#E2E8F0] dark:border-[#1E293B] text-[#0F172A] dark:text-[#F1F5F9] hover:border-[#94A3B8] dark:hover:border-[#334155]'
                            }`}
                          >
                            {opt}
                          </button>
                        ))}
                      </div>
                    ) : (
                      <input
                        type="text"
                        value={textInput}
                        disabled={Boolean(checkedResult)}
                        onChange={(e) => setTextInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && !checkedResult) handleCheck();
                        }}
                        placeholder={
                          currentExercise.type === 'gap'
                            ? pick('Введите недостающее слово или форму глагола...', 'Type the missing word or verb form...')
                            : pick('Введите исправленное или перефразированное предложение...', 'Type the corrected or rewritten sentence...')
                        }
                        className="w-full px-4 py-3 text-sm bg-white dark:bg-[#111827] text-[#0F172A] dark:text-[#F1F5F9] border border-[#E2E8F0] dark:border-[#334155] rounded-lg focus:outline-none focus:border-[#1D4ED8] dark:focus:border-[#3B82F6]"
                      />
                    )}

                    {checkedResult ? (
                      <div
                        className={`p-4 rounded-lg border space-y-2 ${
                          checkedResult.isCorrect
                            ? 'bg-[#ECFDF5] dark:bg-[#064E3B]/40 border-[#A7F3D0] dark:border-[#047857]'
                            : 'bg-[#FEF2F2] dark:bg-[#7F1D1D]/40 border-[#FECACA] dark:border-[#991B1B]'
                        }`}
                      >
                        <div className="flex items-center gap-2 text-sm font-semibold">
                          {checkedResult.isCorrect ? (
                            <span className="text-[#059669] dark:text-[#34D399] flex items-center gap-1.5">
                              <CheckCircle2 className="w-4 h-4" /> {pick('Верно!', 'Correct!')}
                            </span>
                          ) : (
                            <span className="text-[#DC2626] dark:text-[#F87171] flex items-center gap-1.5">
                              <XCircle className="w-4 h-4" /> {pick('Есть неточность', 'Not quite')}
                            </span>
                          )}
                        </div>
                        {!checkedResult.isCorrect && (
                          <div className="text-xs text-[#0F172A] dark:text-[#F1F5F9]">
                            <span className="font-semibold">{pick('Эталонный ответ: ', 'Target answer: ')}</span>
                            {checkedResult.correctAnswer}
                          </div>
                        )}
                        {(lang === 'ru' || currentExercise.id.startsWith('ai-')) && (
                          <p className="text-xs text-[#334155] dark:text-[#CBD5E1] leading-relaxed">
                            {checkedResult.explanationRu}
                          </p>
                        )}
                        <div className="pt-2">
                          <button
                            onClick={handleNext}
                            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#1D4ED8] dark:bg-[#3B82F6] hover:bg-[#1E40AF] dark:hover:bg-[#2563EB] rounded-lg transition-colors cursor-pointer"
                          >
                            {pick('Следующее задание', 'Next drill')}
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        onClick={handleCheck}
                        disabled={
                          currentExercise.type === 'choice' ? !selectedOption : !textInput.trim()
                        }
                        className="px-5 py-2.5 text-sm font-semibold text-white bg-[#1D4ED8] dark:bg-[#3B82F6] hover:bg-[#1E40AF] dark:hover:bg-[#2563EB] disabled:opacity-50 rounded-lg transition-colors cursor-pointer"
                      >
                        {pick('Проверить ответ', 'Check answer')}
                      </button>
                    )}
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
