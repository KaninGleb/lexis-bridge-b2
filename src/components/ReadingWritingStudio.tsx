import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  BookOpen,
  Check,
  CheckCircle2,
  Loader2,
  PanelLeftOpen,
  Pause,
  PenTool,
  Play,
  Plus,
  Search,
  Square,
  Volume2,
  X,
} from 'lucide-react';
import { READING_ARTICLES, WRITING_TASKS } from '../data/readingAndWriting';
import { useStudy } from '../context/StudyContext';
import { usePreferences } from '../context/PreferencesContext';
import {
  speakWithBrowserTts,
  stopAudioPlayback,
  togglePauseAudioPlayback,
  useAudioPlayback,
} from '../lib/audio';
import { useFocusShortcut } from '../lib/useFocusShortcut';
import { readNavState, patchNavState } from '../lib/navStorage';
import { TooltipIconButton } from './TooltipIconButton';
import { FocusModeButton } from './FocusModeButton';

interface WordModalData {
  word: string;
  ipa: string;
  partOfSpeech: string;
  translationRu: string;
  definitionEn: string;
  b2Example: string;
  collocations: string[];
}

interface WritingFeedback {
  cefrLevel: string;
  overallScore: number;
  criteria: {
    taskAchievement: number;
    coherence: number;
    lexicalResource: number;
    grammaticalRange: number;
  };
  summaryRu: string;
  strengthsRu: string[];
  improvementsRu: string[];
  correctedSentences: Array<{ original: string; improved: string; explanationRu: string }>;
  b2RewriteSample: string;
}

export function ReadingWritingStudio({
  initialTab = 'reading',
  initialTargetId,
  onTabChange,
}: {
  initialTab?: 'reading' | 'writing';
  initialTargetId?: string;
  onTabChange?: (tab: 'reading' | 'writing') => void;
}) {
  const { allCards, sessions, addCustomCard, recordPracticeSession } = useStudy();
  const { lang, pick } = usePreferences();
  const audioPlayback = useAudioPlayback();

  const [studioTab, setStudioTab] = useState<'reading' | 'writing'>(initialTab);
  const [focusMode, setFocusMode] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const toggleFocusMode = useCallback(() => {
    setFocusMode((f) => !f);
    setDrawerOpen(false);
  }, []);
  useFocusShortcut(toggleFocusMode);

  const savedWordSet = useMemo(
    () => new Set(allCards.map((c) => c.word.trim().toLowerCase())),
    [allCards],
  );

  // Reading filter & state
  const [readLevelFilter, setReadLevelFilter] = useState<'All' | 'B1' | 'B1+' | 'B2'>('All');
  const [readAttemptFilter, setReadAttemptFilter] = useState<'all' | 'untried' | 'tried'>('all');
  const [readSearch, setReadSearch] = useState('');
  const [selectedArticleId, setSelectedArticleId] = useState(() => {
    if (
      initialTab === 'reading' &&
      initialTargetId &&
      READING_ARTICLES.some((a) => a.id === initialTargetId)
    ) {
      return initialTargetId;
    }
    const saved = readNavState().articleId;
    if (saved && READING_ARTICLES.some((a) => a.id === saved)) {
      return saved;
    }
    return READING_ARTICLES[0].id;
  });
  const [compAnswers, setCompAnswers] = useState<Record<string, number>>({});
  const [wfAnswers, setWfAnswers] = useState<Record<string, string>>({});
  const [ocAnswers, setOcAnswers] = useState<Record<string, string>>({});
  const [ktAnswers, setKtAnswers] = useState<Record<string, string>>({});
  const [readingChecked, setReadingChecked] = useState(false);
  const [cardImgFailed, setCardImgFailed] = useState(false);

  // Click-word lookup
  const [wordData, setWordData] = useState<WordModalData | null>(null);
  const [wordLoading, setWordLoading] = useState(false);
  const [savedWordMsg, setSavedWordMsg] = useState<string | null>(null);
  const [activeWordClip, setActiveWordClip] = useState<string | null>(null);

  // Writing state
  const [writeAttemptFilter, setWriteAttemptFilter] = useState<'all' | 'untried' | 'tried'>('all');
  const [selectedTaskId, setSelectedTaskId] = useState(() => {
    if (
      initialTab === 'writing' &&
      initialTargetId &&
      WRITING_TASKS.some((t) => t.id === initialTargetId)
    ) {
      return initialTargetId;
    }
    const saved = readNavState().writingTaskId;
    if (saved && WRITING_TASKS.some((t) => t.id === saved)) {
      return saved;
    }
    return WRITING_TASKS[0].id;
  });
  const [essayText, setEssayText] = useState('');
  const [writingLoading, setWritingLoading] = useState(false);
  const [writingError, setWritingError] = useState<string | null>(null);
  const [writingFeedback, setWritingFeedback] = useState<WritingFeedback | null>(null);

  useEffect(() => {
    patchNavState({
      articleId: selectedArticleId,
      writingTaskId: selectedTaskId,
    });
  }, [selectedArticleId, selectedTaskId]);

  const readAttemptCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    const titleToId = new Map(READING_ARTICLES.map((a) => [a.titleEn, a.id]));
    sessions.forEach((s) => {
      if (s.type === 'reading') {
        const id = titleToId.get(s.title);
        if (id) counts[id] = (counts[id] || 0) + 1;
      }
    });
    return counts;
  }, [sessions]);

  const writeAttemptCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    const titleToId = new Map(WRITING_TASKS.map((t) => [t.titleEn, t.id]));
    sessions.forEach((s) => {
      if (s.type === 'writing') {
        const id = titleToId.get(s.title);
        if (id) counts[id] = (counts[id] || 0) + 1;
      }
    });
    return counts;
  }, [sessions]);

  const filteredArticles = useMemo(() => {
    const q = readSearch.trim().toLowerCase();
    return READING_ARTICLES.filter((a) => {
      if (readLevelFilter !== 'All' && a.level !== readLevelFilter) return false;
      const attempts = readAttemptCounts[a.id] || 0;
      if (readAttemptFilter === 'untried' && attempts > 0) return false;
      if (readAttemptFilter === 'tried' && attempts === 0) return false;
      if (!q) return true;
      return (
        a.titleRu.toLowerCase().includes(q) ||
        a.titleEn.toLowerCase().includes(q) ||
        a.topic.toLowerCase().includes(q)
      );
    });
  }, [readLevelFilter, readAttemptFilter, readAttemptCounts, readSearch]);

  const filteredWritingTasks = useMemo(() => {
    return WRITING_TASKS.filter((t) => {
      const attempts = writeAttemptCounts[t.id] || 0;
      if (writeAttemptFilter === 'untried') return attempts === 0;
      if (writeAttemptFilter === 'tried') return attempts > 0;
      return true;
    });
  }, [writeAttemptCounts, writeAttemptFilter]);

  const activeArticle =
    READING_ARTICLES.find((a) => a.id === selectedArticleId) || READING_ARTICLES[0];
  const activeTask =
    WRITING_TASKS.find((t) => t.id === selectedTaskId) || WRITING_TASKS[0];

  const handleSelectArticle = (id: string) => {
    setSelectedArticleId(id);
    setCompAnswers({});
    setWfAnswers({});
    setOcAnswers({});
    setKtAnswers({});
    setReadingChecked(false);
    setWordData(null);
    setDrawerOpen(false);
  };

  const handleWordClick = async (rawToken: string, paragraph: string) => {
    const clean = rawToken.replace(/[^a-zA-Z'-]/g, '');
    if (clean.length < 2) return;
    setWordLoading(true);
    setSavedWordMsg(null);
    try {
      const resp = await fetch('/api/ai/translate-word', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ word: clean, contextSentence: paragraph.slice(0, 350), uiLang: lang }),
      });
      const data = await resp.json();
      if (resp.ok) setWordData(data);
    } catch {
      // ignore transient error
    } finally {
      setWordLoading(false);
    }
  };

  const handlePronounceWord = async (word: string) => {
    if (activeWordClip === word && audioPlayback.status !== 'idle') {
      togglePauseAudioPlayback();
      return;
    }
    setActiveWordClip(word);
    await speakWithBrowserTts(word, 0.95, word, { forceProgress: false });
    setActiveWordClip((curr) => (curr === word ? null : curr));
  };

  const handleSaveWord = async () => {
    if (!wordData) return;
    if (savedWordSet.has(wordData.word.trim().toLowerCase())) return;
    await addCustomCard({
      deckId: 'custom',
      word: wordData.word,
      ipa: wordData.ipa,
      partOfSpeech: wordData.partOfSpeech,
      level: 'B2',
      translationRu: wordData.translationRu,
      definitionEn: wordData.definitionEn,
      exampleEn: wordData.b2Example,
      exampleRu: '',
      collocations: wordData.collocations || [],
    });
    setSavedWordMsg(
      pick(
        `"${wordData.word}" добавлено в ваши карточки SM-2.`,
        `"${wordData.word}" added to your SM-2 flashcards.`,
      ),
    );
  };

  const handleCheckReading = async () => {
    setReadingChecked(true);
    const norm = (s: string) => s.trim().toLowerCase().replace(/[’‘]/g, "'");
    const total =
      activeArticle.comprehensionQuestions.length +
      activeArticle.wordFormation.length +
      activeArticle.openCloze.length +
      activeArticle.keyTransformations.length;
    let correct = 0;

    activeArticle.comprehensionQuestions.forEach((q) => {
      if (compAnswers[q.id] === q.answerIndex) correct += 1;
    });
    activeArticle.wordFormation.forEach((w) => {
      const val = norm(wfAnswers[w.id] || '');
      const valid = [w.answer, ...(w.acceptedAnswers || [])].map(norm);
      if (valid.includes(val)) correct += 1;
    });
    activeArticle.openCloze.forEach((o) => {
      const val = norm(ocAnswers[o.id] || '');
      const valid = [o.answer, ...(o.acceptedAnswers || [])].map(norm);
      if (valid.includes(val)) correct += 1;
    });
    activeArticle.keyTransformations.forEach((k) => {
      const val = norm(ktAnswers[k.id] || '');
      const valid = [k.answer, ...(k.acceptedAnswers || [])].map(norm);
      if (valid.includes(val)) correct += 1;
    });

    const score = Math.round((correct / Math.max(1, total)) * 100);
    await recordPracticeSession(
      {
        type: 'reading',
        title: activeArticle.titleEn,
        cefrEstimate: activeArticle.level,
        score,
        summaryRu: pick(
          `Чтение и Use of English: верно ${correct} из ${total} (${score}%).`,
          `Reading & Use of English: ${correct} of ${total} correct (${score}%).`,
        ),
      },
      'reading',
    );
  };

  const handleSubmitWriting = async () => {
    setWritingLoading(true);
    setWritingError(null);
    try {
      const resp = await fetch('/api/ai/writing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          taskTitle: activeTask.titleEn,
          taskType: activeTask.taskType,
          promptText: activeTask.promptEn,
          userEssay: essayText,
          uiLang: lang,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || pick('Не удалось проверить текст.', 'Could not evaluate text.'));
      setWritingFeedback(data);

      await recordPracticeSession(
        {
          type: 'writing',
          title: activeTask.titleEn,
          cefrEstimate: data.cefrLevel || 'B1+',
          score: Number(data.overallScore || 70),
          summaryRu: data.summaryRu || '',
          userText: essayText,
        },
        'writing',
      );
    } catch (err) {
      setWritingError(err instanceof Error ? err.message : pick('Ошибка проверки письма.', 'Writing evaluation error.'));
    } finally {
      setWritingLoading(false);
    }
  };

  const wordCount = essayText.trim() ? essayText.trim().split(/\s+/).length : 0;

  const renderArticleListCard = () => (
    <div className="bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] rounded-xl overflow-hidden">
      <div className="h-32 bg-[#F1F5F9] dark:bg-[#1E293B] border-b border-[#E2E8F0] dark:border-[#1E293B]">
        {!cardImgFailed ? (
          <img
            src="/src/assets/images/reading_library_card_1797060545310.jpg"
            alt={pick('Стопка классических книг в библиотеке', 'Stack of classic books in a library')}
            referrerPolicy="no-referrer"
            onError={() => setCardImgFailed(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-[#64748B] dark:text-[#94A3B8]">
            <BookOpen className="w-8 h-8" />
          </div>
        )}
      </div>

      {/* Search, level & attempt filter */}
      <div className="p-3 border-b border-[#E2E8F0] dark:border-[#1E293B] space-y-2">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-[#64748B] dark:text-[#94A3B8] absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={readSearch}
            onChange={(e) => setReadSearch(e.target.value)}
            placeholder={pick('Поиск статьи или темы...', 'Search article or topic...')}
            className="w-full pl-8 pr-3 py-1.5 text-xs bg-[#F8FAFC] dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] border border-[#E2E8F0] dark:border-[#334155] rounded-md focus:outline-none focus:border-[#1D4ED8] dark:focus:border-[#3B82F6]"
          />
        </div>
        <div className="flex items-center gap-1">
          {(['All', 'B1', 'B1+', 'B2'] as const).map((lvl) => (
            <button
              key={lvl}
              type="button"
              onClick={() => setReadLevelFilter(lvl)}
              className={`flex-1 py-1 text-[11px] font-mono rounded-md border transition-colors cursor-pointer ${
                readLevelFilter === lvl
                  ? 'bg-[#1D4ED8] dark:bg-[#3B82F6] text-white border-[#1D4ED8] dark:border-[#3B82F6]'
                  : 'bg-white dark:bg-[#0B1120] text-[#475569] dark:text-[#94A3B8] border-[#E2E8F0] dark:border-[#1E293B] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
              }`}
            >
              {lvl === 'All' ? pick('Все', 'All') : lvl}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-1 p-0.5 bg-[#F1F5F9] dark:bg-[#0B1120] rounded-lg">
          {(
            [
              { id: 'all', ru: 'Все', en: 'All' },
              { id: 'untried', ru: 'Новые', en: 'New' },
              { id: 'tried', ru: 'Начатые', en: 'Started' },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setReadAttemptFilter(f.id)}
              className={`py-1 px-2 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                f.id === 'all' ? 'shrink-0' : 'flex-1 text-center'
              } ${
                readAttemptFilter === f.id
                  ? 'bg-white dark:bg-[#1E293B] text-[#0F172A] dark:text-[#F1F5F9] shadow-xs font-semibold'
                  : 'text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
              }`}
            >
              {pick(f.ru, f.en)}
            </button>
          ))}
        </div>
      </div>

      <div className="p-3 space-y-1 max-h-[360px] overflow-y-auto">
        {filteredArticles.map((art) => {
          const attempts = readAttemptCounts[art.id] || 0;
          return (
            <button
              key={art.id}
              onClick={() => handleSelectArticle(art.id)}
              className={`w-full text-left px-3 py-2.5 rounded-lg transition-colors cursor-pointer ${
                art.id === activeArticle.id
                  ? 'bg-[#EFF6FF] dark:bg-[#1E3A8A]/45 text-[#1D4ED8] dark:text-[#60A5FA]'
                  : 'hover:bg-[#F8FAFC] dark:hover:bg-[#1E293B] text-[#0F172A] dark:text-[#F1F5F9]'
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-[#64748B] dark:text-[#94A3B8]">
                <span className="truncate">
                  {art.level} · {art.topic} · {art.readTimeMin} {pick('мин', 'min')}
                </span>
                {attempts > 0 && (
                  <span
                    className="inline-flex items-center gap-1.5 text-[11px] font-mono tabular-nums text-[#1D4ED8] dark:text-[#60A5FA] shrink-0"
                    title={pick(`Попыток: ${attempts}`, `Attempts: ${attempts}`)}
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-[#1D4ED8] dark:bg-[#60A5FA]" />
                    {attempts}×
                  </span>
                )}
              </div>
              <div className="text-sm font-medium mt-0.5">{lang === 'en' ? art.titleEn : art.titleRu}</div>
            </button>
          );
        })}
        {filteredArticles.length === 0 && (
          <div className="p-3 text-xs text-[#64748B] dark:text-[#94A3B8]">
            {pick('Статьи по фильтру не найдены.', 'No matching articles found.')}
          </div>
        )}
      </div>
    </div>
  );

  const renderClickDictionaryCard = () => {
    const isThisWordActive = Boolean(
      wordData && activeWordClip === wordData.word && audioPlayback.status !== 'idle',
    );
    return (
      <div className="bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] rounded-xl p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
            {pick('Клик-словарь', 'Click-Dictionary')}
          </h3>
          {wordData && (
            <button
              onClick={() => setWordData(null)}
              aria-label={pick('Очистить слово', 'Clear word')}
              className="text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
        {wordLoading ? (
          <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
            {pick('Переводим выбранное слово...', 'Looking up selected word...')}
          </p>
        ) : wordData ? (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-baseline gap-2.5 flex-wrap">
                  <span className="text-lg font-bold en-prose text-[#0F172A] dark:text-[#F1F5F9]">
                    {wordData.word}
                  </span>
                  <span className="ipa-text text-sm sm:text-base text-[#334155] dark:text-[#CBD5E1]">
                    {wordData.ipa}
                  </span>
                </div>
              </div>
              <div className="w-[78px] flex items-center justify-end gap-1.5 shrink-0">
                <TooltipIconButton
                  size="sm"
                  variant={isThisWordActive ? 'primary' : 'primary'}
                  onClick={() => handlePronounceWord(wordData.word)}
                  tooltip={
                    isThisWordActive
                      ? audioPlayback.status === 'playing'
                        ? pick('Пауза', 'Pause')
                        : pick('Дальше', 'Resume')
                      : pick('Слушать', 'Play')
                  }
                >
                  {isThisWordActive ? (
                    audioPlayback.status === 'playing' ? (
                      <Pause className="w-3.5 h-3.5" />
                    ) : (
                      <Play className="w-3.5 h-3.5 fill-current" />
                    )
                  ) : (
                    <Volume2 className="w-4 h-4" />
                  )}
                </TooltipIconButton>
                {isThisWordActive && (
                  <TooltipIconButton
                    size="sm"
                    variant="danger"
                    onClick={() => {
                      stopAudioPlayback();
                      setActiveWordClip(null);
                    }}
                    tooltip={pick('Стоп', 'Stop')}
                  >
                    <Square className="w-3 h-3 fill-current" />
                  </TooltipIconButton>
                )}
              </div>
            </div>
            {wordData.translationRu && (
              <div className="text-sm font-semibold text-[#1D4ED8] dark:text-[#60A5FA]">
                {wordData.translationRu}
              </div>
            )}
            <p className="text-xs text-[#475569] dark:text-[#CBD5E1]">{wordData.definitionEn}</p>
            {wordData.collocations?.length > 0 && (
              <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                {pick('Связки: ', 'Collocations: ')}
                <span className="en-prose text-[#334155] dark:text-[#CBD5E1]">
                  {wordData.collocations.slice(0, 3).join(' · ')}
                </span>
              </div>
            )}
            {(() => {
              const isWordSaved = savedWordSet.has(wordData.word.trim().toLowerCase());
              return (
                <button
                  type="button"
                  disabled={isWordSaved}
                  onClick={handleSaveWord}
                  className={`w-full py-2 text-xs font-semibold rounded-lg transition-colors inline-flex items-center justify-center gap-1.5 ${
                    isWordSaved
                      ? 'bg-[#ECFDF5] dark:bg-[#064E3B]/45 text-[#059669] dark:text-[#34D399] border border-[#A7F3D0] dark:border-[#047857]'
                      : 'text-white bg-[#059669] hover:bg-[#047857] cursor-pointer'
                  }`}
                >
                  {isWordSaved ? (
                    <>
                      <Check className="w-3.5 h-3.5" /> {pick('Добавлено в словарь', 'Saved to deck')}
                    </>
                  ) : (
                    <>
                      <Plus className="w-3.5 h-3.5" /> {pick('Сохранить в карточки SM-2', 'Save to SM-2 flashcards')}
                    </>
                  )}
                </button>
              );
            })()}
            {savedWordMsg && <p className="text-xs text-[#059669] dark:text-[#34D399]">{savedWordMsg}</p>}
          </div>
        ) : (
          <p className="text-xs text-[#64748B] dark:text-[#94A3B8] leading-relaxed">
            {pick(
              'Нажмите на любое незнакомое слово в тексте — здесь появятся транскрипция, перевод и кнопка сохранения в колоду.',
              'Click any unfamiliar word in the article to inspect its IPA, B2 context meaning, and save it to your SM-2 deck.',
            )}
          </p>
        )}
      </div>
    );
  };

  const renderWritingSidebarContent = () => (
    <div className="space-y-5">
      <div className="bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] rounded-xl p-4 space-y-2.5 max-h-[480px] overflow-y-auto">
        <div className="px-1 text-xs font-semibold text-[#64748B] dark:text-[#94A3B8]">
          {pick(`Задания формата B2 (${WRITING_TASKS.length})`, `B2 Writing Tasks (${WRITING_TASKS.length})`)}
        </div>
        <div className="flex items-center gap-1 p-0.5 bg-[#F1F5F9] dark:bg-[#0B1120] rounded-lg">
          {(
            [
              { id: 'all', ru: 'Все', en: 'All' },
              { id: 'untried', ru: 'Новые', en: 'New' },
              { id: 'tried', ru: 'Начатые', en: 'Started' },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setWriteAttemptFilter(f.id)}
              className={`py-1 px-2 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                f.id === 'all' ? 'shrink-0' : 'flex-1 text-center'
              } ${
                writeAttemptFilter === f.id
                  ? 'bg-white dark:bg-[#1E293B] text-[#0F172A] dark:text-[#F1F5F9] shadow-xs font-semibold'
                  : 'text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
              }`}
            >
              {pick(f.ru, f.en)}
            </button>
          ))}
        </div>
        <div className="space-y-1">
          {filteredWritingTasks.map((task) => {
            const attempts = writeAttemptCounts[task.id] || 0;
            return (
              <button
                key={task.id}
                onClick={() => {
                  setSelectedTaskId(task.id);
                  setWritingFeedback(null);
                  setWritingError(null);
                  setDrawerOpen(false);
                }}
                className={`w-full text-left px-3 py-2.5 rounded-lg transition-colors cursor-pointer ${
                  task.id === activeTask.id
                    ? 'bg-[#EFF6FF] dark:bg-[#1E3A8A]/45 text-[#1D4ED8] dark:text-[#60A5FA]'
                    : 'hover:bg-[#F8FAFC] dark:hover:bg-[#1E293B] text-[#0F172A] dark:text-[#F1F5F9]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-[#64748B] dark:text-[#94A3B8]">
                  <span className="truncate">
                    {task.level} · {task.taskType} · {task.wordCountTarget}
                  </span>
                  {attempts > 0 && (
                    <span
                      className="inline-flex items-center gap-1.5 text-[11px] font-mono tabular-nums text-[#1D4ED8] dark:text-[#60A5FA] shrink-0"
                      title={pick(`Проверок: ${attempts}`, `Attempts: ${attempts}`)}
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-[#1D4ED8] dark:bg-[#60A5FA]" />
                      {attempts}×
                    </span>
                  )}
                </div>
                <div className="text-sm font-medium mt-0.5">{lang === 'en' ? task.titleEn : task.titleRu}</div>
              </button>
            );
          })}
          {filteredWritingTasks.length === 0 && (
            <div className="p-3 text-xs text-[#64748B] dark:text-[#94A3B8]">
              {writeAttemptFilter === 'tried'
                ? pick('Начатых заданий письма пока нет.', 'No started writing tasks yet.')
                : pick('Новых заданий письма не осталось.', 'No new writing tasks remaining.')}
            </div>
          )}
        </div>
      </div>

      {lang === 'ru' && (
        <div className="bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] rounded-xl p-5 space-y-3">
          <h3 className="text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]">Чек-лист структуры</h3>
          <ul className="space-y-2">
            {activeTask.structureChecklistRu.map((step, idx) => (
              <li key={idx} className="text-xs text-[#475569] dark:text-[#94A3B8] flex items-start gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#60A5FA] shrink-0 mt-0.5" />
                <span>{step}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#0F172A] dark:text-[#F1F5F9]">
            {pick('Чтение, Use of English и Письмо B2', 'Reading, Use of English & B2 Writing')}
          </h1>
          <p className="text-sm text-[#475569] dark:text-[#94A3B8] mt-1">
            {pick(
              `${READING_ARTICLES.length} статей со словарём по клику, экзаменационные трансформации и ${WRITING_TASKS.length} заданий письма B2`,
              `${READING_ARTICLES.length} articles with instant click-dictionary, Use of English drills, and ${WRITING_TASKS.length} B2 writing tasks`,
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <FocusModeButton
            focusMode={focusMode}
            onToggle={toggleFocusMode}
            label={
              focusMode
                ? studioTab === 'reading'
                  ? pick('Показать статьи', 'Show articles')
                  : pick('Показать задания', 'Show tasks')
                : studioTab === 'reading'
                  ? pick('Скрыть статьи', 'Hide articles')
                  : pick('Режим фокуса', 'Focus mode')
            }
          />

          <div className="flex items-center gap-1 p-1 bg-[#F1F5F9] dark:bg-[#111827] border border-transparent dark:border-[#1E293B] rounded-lg">
            <button
              onClick={() => {
                setStudioTab('reading');
                onTabChange?.('reading');
              }}
              className={`px-4 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                studioTab === 'reading'
                  ? 'bg-white dark:bg-[#1E293B] text-[#0F172A] dark:text-[#F1F5F9] shadow-sm font-semibold'
                  : 'text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
              }`}
            >
              {pick(`Чтение (${READING_ARTICLES.length})`, `Reading (${READING_ARTICLES.length})`)}
            </button>
            <button
              onClick={() => {
                setStudioTab('writing');
                onTabChange?.('writing');
              }}
              className={`px-4 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                studioTab === 'writing'
                  ? 'bg-white dark:bg-[#1E293B] text-[#0F172A] dark:text-[#F1F5F9] shadow-sm font-semibold'
                  : 'text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
              }`}
            >
              {pick(`Письмо B2 (${WRITING_TASKS.length})`, `B2 Writing (${WRITING_TASKS.length})`)}
            </button>
          </div>
        </div>
      </div>

      {/* Slide-over Drawer for Reading articles or Writing tasks when Focus Mode is ON */}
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
                  {studioTab === 'reading'
                    ? pick('Список статей B1–B2', 'B1–B2 Articles')
                    : pick('Задания письма B2', 'B2 Writing Tasks')}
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
              {studioTab === 'reading' ? renderArticleListCard() : renderWritingSidebarContent()}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence mode="wait">
        {/* TAB 1: READING & USE OF ENGLISH */}
        {studioTab === 'reading' ? (
          <motion.div
            key="reading-tab"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16 }}
            className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
          >
            {/* Normal mode: left sidebar holds article picker + click-dictionary */}
            {!focusMode && (
              <aside className="lg:col-span-4 space-y-5">
                {renderArticleListCard()}
                {renderClickDictionaryCard()}
              </aside>
            )}

            {/* Article + Exercises */}
            <div className="lg:col-span-8 bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] rounded-xl p-6 sm:p-8 space-y-8">
              {focusMode && (
                <div className="flex items-center justify-between pb-3 border-b border-[#E2E8F0] dark:border-[#1E293B]">
                  <button
                    type="button"
                    onClick={() => setDrawerOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#1D4ED8] dark:text-[#60A5FA] bg-[#EFF6FF] dark:bg-[#1E3A8A]/40 rounded-lg cursor-pointer"
                  >
                    <PanelLeftOpen className="w-3.5 h-3.5" />
                    {pick('Выбрать статью', 'Choose article')}
                  </button>
                  <span className="text-xs font-mono text-[#64748B] dark:text-[#94A3B8]">
                    {pick('Фокус-чтение · словарь справа', 'Focus reading · dictionary docked')}
                  </span>
                </div>
              )}

              <div className="space-y-2 pb-5 border-b border-[#E2E8F0] dark:border-[#1E293B]">
                <div className="text-xs font-mono text-[#64748B] dark:text-[#94A3B8]">
                  {activeArticle.level} · {activeArticle.topic} · {activeArticle.readTimeMin}{' '}
                  {pick('мин чтения', 'min read')}
                </div>
                <h2 className="text-2xl sm:text-3xl font-bold en-prose text-[#0F172A] dark:text-[#F1F5F9]">
                  {activeArticle.titleEn}
                </h2>
                {lang === 'ru' && (
                  <p className="text-sm text-[#475569] dark:text-[#94A3B8]">{activeArticle.titleRu}</p>
                )}
              </div>

              <div className="space-y-4">
                {activeArticle.paragraphs.map((para, pIdx) => (
                  <p key={pIdx} className="text-base en-prose text-[#0F172A] dark:text-[#F1F5F9] leading-relaxed">
                    {para.split(' ').map((tok, tIdx) => (
                      <button
                        key={tIdx}
                        onClick={() => handleWordClick(tok, para)}
                        className="hover:bg-[#EFF6FF] dark:hover:bg-[#1E3A8A]/50 hover:text-[#1D4ED8] dark:hover:text-[#93C5FD] rounded px-0.5 transition-colors inline cursor-pointer"
                      >
                        {tok}{' '}
                      </button>
                    ))}
                  </p>
                ))}
              </div>

              {/* Key Words strip */}
              <div className="p-4 bg-[#F8FAFC] dark:bg-[#0B1120] border border-[#E2E8F0] dark:border-[#1E293B] rounded-lg space-y-2">
                <div className="text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                  {pick('Ключевая лексика статьи', 'Key Article Vocabulary')}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {activeArticle.keyWords.map((kw) => (
                    <div key={kw.word} className="text-xs text-[#334155] dark:text-[#CBD5E1]">
                      <button
                        type="button"
                        onClick={() => handleWordClick(kw.word, activeArticle.paragraphs[0] || kw.word)}
                        className="font-semibold text-[#1D4ED8] dark:text-[#60A5FA] hover:underline cursor-pointer"
                      >
                        {kw.word}
                      </button>
                      {lang === 'ru' && (
                        <>
                          {' '}
                          — {kw.translationRu}{' '}
                          <span className="text-[#64748B] dark:text-[#94A3B8]">({kw.noteRu})</span>
                        </>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Reading Comprehension + Use of English */}
              <div className="space-y-6 pt-4 border-t border-[#E2E8F0] dark:border-[#1E293B]">
                <h3 className="text-xl font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                  {pick('Практика B2: Понимание и Use of English', 'B2 Practice: Comprehension & Use of English')}
                </h3>

                {/* Comprehension */}
                <div className="space-y-4">
                  {activeArticle.comprehensionQuestions.map((q, idx) => (
                    <div key={q.id} className="space-y-2">
                      <div className="text-sm en-prose text-[#0F172A] dark:text-[#F1F5F9]">
                        {idx + 1}. {q.question}
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {q.options.map((opt, oIdx) => {
                          const chosen = compAnswers[q.id] === oIdx;
                          const isRight = readingChecked && oIdx === q.answerIndex;
                          const isWrong = readingChecked && chosen && oIdx !== q.answerIndex;
                          return (
                            <button
                              key={oIdx}
                              onClick={() =>
                                !readingChecked && setCompAnswers((p) => ({ ...p, [q.id]: oIdx }))
                              }
                              className={`p-3 text-left text-xs rounded-lg border transition-colors cursor-pointer ${
                                isRight
                                  ? 'bg-[#ECFDF5] dark:bg-[#064E3B]/45 border-[#059669] text-[#059669] dark:text-[#34D399] font-medium'
                                  : isWrong
                                    ? 'bg-[#FEF2F2] dark:bg-[#7F1D1D]/40 border-[#DC2626] text-[#DC2626] dark:text-[#F87171]'
                                    : chosen
                                      ? 'bg-[#EFF6FF] dark:bg-[#1E3A8A]/45 border-[#1D4ED8] dark:border-[#3B82F6] text-[#1D4ED8] dark:text-[#60A5FA]'
                                      : 'bg-[#F8FAFC] dark:bg-[#0B1120] border-[#E2E8F0] dark:border-[#1E293B] text-[#334155] dark:text-[#CBD5E1]'
                              }`}
                            >
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                      {readingChecked && lang === 'ru' && (
                        <p className="text-xs text-[#475569] dark:text-[#94A3B8]">{q.explanationRu}</p>
                      )}
                    </div>
                  ))}
                </div>

                {/* Word Formation */}
                <div className="space-y-3">
                  <div className="text-xs font-semibold text-[#64748B] dark:text-[#94A3B8]">
                    {pick(
                      'Word Formation (словообразование от корня в скобках)',
                      'Word Formation (derive the right form from the root)',
                    )}
                  </div>
                  {activeArticle.wordFormation.map((wf) => {
                    const val = (wfAnswers[wf.id] || '').trim().toLowerCase();
                    const ok = [wf.answer, ...(wf.acceptedAnswers || [])]
                      .map((x) => x.toLowerCase())
                      .includes(val);
                    return (
                      <div key={wf.id} className="p-3.5 bg-[#F8FAFC] dark:bg-[#0B1120] border border-[#E2E8F0] dark:border-[#1E293B] rounded-lg space-y-2">
                        <div className="text-sm en-prose text-[#0F172A] dark:text-[#F1F5F9]">
                          {wf.sentenceWithBlank}
                        </div>
                        <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                          <input
                            type="text"
                            disabled={readingChecked}
                            value={wfAnswers[wf.id] || ''}
                            onChange={(e) =>
                              setWfAnswers((p) => ({ ...p, [wf.id]: e.target.value }))
                            }
                            placeholder={pick(`Форма от ${wf.baseWord}...`, `Form of ${wf.baseWord}...`)}
                            className="flex-1 px-3 py-2 text-xs bg-white dark:bg-[#111827] text-[#0F172A] dark:text-[#F1F5F9] border border-[#E2E8F0] dark:border-[#334155] rounded-md"
                          />
                          {readingChecked && (
                            <span
                              className={`text-xs font-mono ${
                                ok ? 'text-[#059669] dark:text-[#34D399]' : 'text-[#DC2626] dark:text-[#F87171]'
                              }`}
                            >
                              {ok ? pick('Верно', 'Correct') : pick(`Ответ: ${wf.answer}`, `Answer: ${wf.answer}`)}
                            </span>
                          )}
                        </div>
                        {readingChecked && lang === 'ru' && (
                          <p className="text-xs text-[#475569] dark:text-[#94A3B8]">{wf.explanationRu}</p>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Open Cloze */}
                <div className="space-y-3">
                  <div className="text-xs font-semibold text-[#64748B] dark:text-[#94A3B8]">
                    {pick('Open Cloze (вставьте одно недостающее слово)', 'Open Cloze (fill in one missing word)')}
                  </div>
                  {activeArticle.openCloze.map((oc) => {
                    const val = (ocAnswers[oc.id] || '').trim().toLowerCase();
                    const valid = [oc.answer, ...(oc.acceptedAnswers || [])].map((x) =>
                      x.toLowerCase(),
                    );
                    const ok = valid.includes(val);
                    return (
                      <div key={oc.id} className="p-3.5 bg-[#F8FAFC] dark:bg-[#0B1120] border border-[#E2E8F0] dark:border-[#1E293B] rounded-lg space-y-2">
                        <div className="text-sm en-prose text-[#0F172A] dark:text-[#F1F5F9]">
                          {oc.sentenceWithBlank}
                        </div>
                        <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                          <input
                            type="text"
                            disabled={readingChecked}
                            value={ocAnswers[oc.id] || ''}
                            onChange={(e) =>
                              setOcAnswers((p) => ({ ...p, [oc.id]: e.target.value }))
                            }
                            placeholder={
                              lang === 'en' ? 'Enter one missing word...' : `Подсказка: ${oc.hintRu}`
                            }
                            className="flex-1 px-3 py-2 text-xs bg-white dark:bg-[#111827] text-[#0F172A] dark:text-[#F1F5F9] border border-[#E2E8F0] dark:border-[#334155] rounded-md"
                          />
                          {readingChecked && (
                            <span
                              className={`text-xs font-mono ${
                                ok ? 'text-[#059669] dark:text-[#34D399]' : 'text-[#DC2626] dark:text-[#F87171]'
                              }`}
                            >
                              {ok ? pick('Верно', 'Correct') : pick(`Ответ: ${oc.answer}`, `Answer: ${oc.answer}`)}
                            </span>
                          )}
                        </div>
                        {readingChecked && lang === 'ru' && (
                          <p className="text-xs text-[#475569] dark:text-[#94A3B8]">{oc.explanationRu}</p>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Key Word Transformations */}
                <div className="space-y-3">
                  <div className="text-xs font-semibold text-[#64748B] dark:text-[#94A3B8]">
                    {pick(
                      'Key Word Transformation (вставьте фрагмент с ключевым словом)',
                      'Key Word Transformation (complete using the keyword)',
                    )}
                  </div>
                  {activeArticle.keyTransformations.map((kt) => {
                    const val = (ktAnswers[kt.id] || '').trim().toLowerCase();
                    const valid = [kt.answer, ...(kt.acceptedAnswers || [])].map((x) =>
                      x.toLowerCase(),
                    );
                    const ok = valid.includes(val);
                    return (
                      <div key={kt.id} className="p-3.5 bg-[#F8FAFC] dark:bg-[#0B1120] border border-[#E2E8F0] dark:border-[#1E293B] rounded-lg space-y-2">
                        <div className="text-xs text-[#475569] dark:text-[#94A3B8]">
                          {pick('Исходное: ', 'Original: ')}
                          <span className="en-prose text-[#0F172A] dark:text-[#F1F5F9]">
                            {kt.originalSentence}
                          </span>
                        </div>
                        <div className="text-xs font-mono font-semibold text-[#1D4ED8] dark:text-[#60A5FA]">
                          {pick('Ключ:', 'Keyword:')} {kt.keyword}
                        </div>
                        <div className="text-sm en-prose text-[#0F172A] dark:text-[#F1F5F9]">
                          {kt.targetTemplate}
                        </div>
                        {kt.hintRu && lang === 'ru' && (
                          <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                            Подсказка: {kt.hintRu}
                          </div>
                        )}
                        <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                          <input
                            type="text"
                            disabled={readingChecked}
                            value={ktAnswers[kt.id] || ''}
                            onChange={(e) =>
                              setKtAnswers((p) => ({ ...p, [kt.id]: e.target.value }))
                            }
                            placeholder={pick('Вставьте пропущенную часть...', 'Type the missing phrase...')}
                            className="flex-1 px-3 py-2 text-xs bg-white dark:bg-[#111827] text-[#0F172A] dark:text-[#F1F5F9] border border-[#E2E8F0] dark:border-[#334155] rounded-md"
                          />
                          {readingChecked && (
                            <span
                              className={`text-xs font-mono ${
                                ok ? 'text-[#059669] dark:text-[#34D399]' : 'text-[#DC2626] dark:text-[#F87171]'
                              }`}
                            >
                              {ok ? pick('Верно', 'Correct') : pick(`Ответ: ${kt.answer}`, `Answer: ${kt.answer}`)}
                            </span>
                          )}
                        </div>
                        {readingChecked && lang === 'ru' && (
                          <p className="text-xs text-[#475569] dark:text-[#94A3B8]">{kt.explanationRu}</p>
                        )}
                      </div>
                    );
                  })}
                </div>

                <button
                  onClick={handleCheckReading}
                  disabled={readingChecked}
                  className="px-5 py-2.5 text-sm font-semibold text-white bg-[#1D4ED8] dark:bg-[#3B82F6] hover:bg-[#1E40AF] dark:hover:bg-[#2563EB] disabled:opacity-50 rounded-lg transition-colors cursor-pointer"
                >
                  {readingChecked
                    ? pick('Ответы проверены и сохранены', 'Answers checked & saved')
                    : pick('Проверить все задания', 'Check all exercises')}
                </button>
              </div>
            </div>

            {/* Focus mode Reading special rule: keep Click-Dictionary permanently docked on the right */}
            {focusMode && (
              <aside className="lg:col-span-4 lg:sticky lg:top-24">
                {renderClickDictionaryCard()}
              </aside>
            )}
          </motion.div>
        ) : (
          /* TAB 2: WRITING STUDIO */
          <motion.div
            key="writing-tab"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16 }}
            className={
              focusMode
                ? 'max-w-[840px] mx-auto'
                : 'grid grid-cols-1 lg:grid-cols-12 gap-8 items-start'
            }
          >
            {!focusMode && (
              <aside className="lg:col-span-4">{renderWritingSidebarContent()}</aside>
            )}

            <div className={`${focusMode ? '' : 'lg:col-span-8'} bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] rounded-xl p-6 sm:p-8 space-y-6`}>
              {focusMode && (
                <div className="flex items-center justify-between pb-3 border-b border-[#E2E8F0] dark:border-[#1E293B]">
                  <button
                    type="button"
                    onClick={() => setDrawerOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#1D4ED8] dark:text-[#60A5FA] bg-[#EFF6FF] dark:bg-[#1E3A8A]/40 rounded-lg cursor-pointer"
                  >
                    <PanelLeftOpen className="w-3.5 h-3.5" />
                    {pick('Выбрать задание', 'Switch task')}
                  </button>
                  <span className="text-xs font-mono text-[#64748B] dark:text-[#94A3B8]">
                    {pick('Режим фокуса', 'Focus mode')}
                  </span>
                </div>
              )}

              <div className="space-y-2 pb-4 border-b border-[#E2E8F0] dark:border-[#1E293B]">
                <div className="text-xs font-mono text-[#64748B] dark:text-[#94A3B8]">
                  {activeTask.level} · {activeTask.taskType} · {pick('Объём:', 'Target:')} {activeTask.wordCountTarget}
                </div>
                <h2 className="text-2xl font-bold en-prose text-[#0F172A] dark:text-[#F1F5F9]">
                  {activeTask.titleEn}
                </h2>
                <p className="text-sm en-prose bg-[#F8FAFC] dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] border border-[#E2E8F0] dark:border-[#1E293B] rounded-lg p-4 leading-relaxed">
                  {activeTask.promptEn}
                </p>
                {lang === 'ru' && (
                  <p className="text-xs text-[#475569] dark:text-[#94A3B8]">{activeTask.instructionsRu}</p>
                )}
              </div>

              {/* Connector helper buttons */}
              <div className="space-y-2">
                <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                  {pick('Вставить B2-связку в текст:', 'Insert a B2 connector:')}
                </div>
                <div className="flex flex-wrap gap-2">
                  {activeTask.targetConnectors.map((conn) => (
                    <button
                      key={conn}
                      type="button"
                      onClick={() =>
                        setEssayText((prev) =>
                          prev ? `${prev.trimEnd()} ${conn}, ` : `${conn}, `,
                        )
                      }
                      className="px-2.5 py-1 text-xs font-medium text-[#1D4ED8] dark:text-[#60A5FA] bg-[#EFF6FF] dark:bg-[#1E3A8A]/45 hover:bg-[#DBEAFE] dark:hover:bg-[#1E3A8A]/70 rounded-md transition-colors cursor-pointer"
                    >
                      + {conn}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <textarea
                  rows={9}
                  value={essayText}
                  onChange={(e) => setEssayText(e.target.value)}
                  placeholder={pick(
                    'Напишите ваш текст на английском здесь (рекомендуется 120–180 слов)...',
                    'Write your English response here (aim for 140–190 words)...',
                  )}
                  className="w-full px-4 py-3 text-sm en-prose bg-[#F8FAFC] dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] border border-[#E2E8F0] dark:border-[#334155] rounded-lg focus:outline-none focus:border-[#1D4ED8] dark:focus:border-[#3B82F6] leading-relaxed"
                />
                <div className="flex items-center justify-between text-xs text-[#64748B] dark:text-[#94A3B8] font-mono tabular-nums">
                  <span>{pick('Слов:', 'Words:')} {wordCount}</span>
                  <span>{pick('Цель:', 'Target:')} {activeTask.wordCountTarget}</span>
                </div>
              </div>

              {writingError && (
                <div className="p-3 bg-[#FEF2F2] dark:bg-[#7F1D1D]/30 border border-[#FECACA] dark:border-[#991B1B] rounded-lg text-xs text-[#DC2626] dark:text-[#F87171]">
                  {writingError}
                </div>
              )}

              <button
                onClick={handleSubmitWriting}
                disabled={writingLoading || essayText.trim().length < 25}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#1D4ED8] dark:bg-[#3B82F6] hover:bg-[#1E40AF] dark:hover:bg-[#2563EB] disabled:opacity-50 rounded-lg transition-colors cursor-pointer"
              >
                {writingLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    {pick('Проверяем по критериям Cambridge B2...', 'Grading with Cambridge B2 rubric...')}
                  </>
                ) : (
                  <>
                    <PenTool className="w-4 h-4" />
                    {pick('Отправить на проверку B2', 'Submit for B2 review')}
                  </>
                )}
              </button>

              {writingFeedback && (
                <div className="pt-6 border-t border-[#E2E8F0] dark:border-[#1E293B] space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                        {pick('Итоговая оценка', 'Overall Assessment')}
                      </div>
                      <div className="text-2xl font-bold text-[#1D4ED8] dark:text-[#60A5FA]">
                        {pick('Уровень', 'Level')} {writingFeedback.cefrLevel} · {writingFeedback.overallScore}/100
                      </div>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono tabular-nums">
                      <div className="p-2.5 bg-[#F8FAFC] dark:bg-[#0B1120] border border-[#E2E8F0] dark:border-[#1E293B] rounded-lg">
                        <div className="text-[#64748B] dark:text-[#94A3B8]">{pick('Задача', 'Content')}</div>
                        <div className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                          {writingFeedback.criteria.taskAchievement}/25
                        </div>
                      </div>
                      <div className="p-2.5 bg-[#F8FAFC] dark:bg-[#0B1120] border border-[#E2E8F0] dark:border-[#1E293B] rounded-lg">
                        <div className="text-[#64748B] dark:text-[#94A3B8]">{pick('Связность', 'Coherence')}</div>
                        <div className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                          {writingFeedback.criteria.coherence}/25
                        </div>
                      </div>
                      <div className="p-2.5 bg-[#F8FAFC] dark:bg-[#0B1120] border border-[#E2E8F0] dark:border-[#1E293B] rounded-lg">
                        <div className="text-[#64748B] dark:text-[#94A3B8]">{pick('Лексика', 'Lexis')}</div>
                        <div className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                          {writingFeedback.criteria.lexicalResource}/25
                        </div>
                      </div>
                      <div className="p-2.5 bg-[#F8FAFC] dark:bg-[#0B1120] border border-[#E2E8F0] dark:border-[#1E293B] rounded-lg">
                        <div className="text-[#64748B] dark:text-[#94A3B8]">{pick('Грамматика', 'Grammar')}</div>
                        <div className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                          {writingFeedback.criteria.grammaticalRange}/25
                        </div>
                      </div>
                    </div>
                  </div>

                  <p className="text-sm text-[#475569] dark:text-[#CBD5E1] leading-relaxed">
                    {writingFeedback.summaryRu}
                  </p>

                  {writingFeedback.correctedSentences.length > 0 && (
                    <div className="space-y-2">
                      <h4 className="text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                        {pick('Точечные правки', 'Targeted Corrections')}
                      </h4>
                      {writingFeedback.correctedSentences.map((cs, idx) => (
                        <div key={idx} className="p-3 bg-[#F8FAFC] dark:bg-[#0B1120] border border-[#E2E8F0] dark:border-[#1E293B] rounded-lg text-xs space-y-1">
                          <div className="line-through text-[#DC2626] dark:text-[#F87171]">{cs.original}</div>
                          <div className="font-semibold text-[#059669] dark:text-[#34D399]">→ {cs.improved}</div>
                          <div className="text-[#475569] dark:text-[#94A3B8]">{cs.explanationRu}</div>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="p-4 bg-[#EFF6FF]/40 dark:bg-[#1E3A8A]/25 border border-[#DBEAFE] dark:border-[#1E3A8A] rounded-lg space-y-1.5">
                    <div className="text-xs font-semibold text-[#1D4ED8] dark:text-[#60A5FA]">
                      {pick('Образец переформулировки на уверенном B2', 'Model B2 Rewrite')}
                    </div>
                    <p className="text-sm en-prose text-[#0F172A] dark:text-[#F1F5F9] leading-relaxed">
                      {writingFeedback.b2RewriteSample}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
