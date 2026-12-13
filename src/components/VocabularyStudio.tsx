import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Check,
  Layers,
  PanelLeftOpen,
  Pause,
  Play,
  Plus,
  RotateCw,
  Search,
  Square,
  Volume2,
  X,
} from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { usePreferences } from '../context/PreferencesContext';
import { VOCAB_DECKS } from '../data/vocabDecks';
import { DECK_DESCRIPTION_EN } from '../data/enContentOverlay';
import { FlashcardItem, SrsRating } from '../types/learning';
import { previewIntervalLabel } from '../lib/srs';
import {
  playDictionaryOrTts,
  speakWithBrowserTts,
  stopAudioPlayback,
  togglePauseAudioPlayback,
  useAudioPlayback,
} from '../lib/audio';
import { useFocusShortcut } from '../lib/useFocusShortcut';
import { readNavState, patchNavState } from '../lib/navStorage';
import { TooltipIconButton } from './TooltipIconButton';
import { FocusModeButton } from './FocusModeButton';

type VocabTab = 'review' | 'explorer' | 'decks';

interface LookupResult {
  word: string;
  ipa: string;
  audioUrl: string;
  translationRu: string;
  b2Example: string;
  b2TipRu: string;
  cefrHint: string;
  relatedWords: string[];
  meanings: Array<{
    partOfSpeech: string;
    definitions: Array<{ definition: string; example: string }>;
    synonyms: string[];
  }>;
}

export function VocabularyStudio({ initialDeckId }: { initialDeckId?: string }) {
  const { allCards, dueCards, vocabProgress, reviewCard, addCustomCard } = useStudy();
  const { lang, pick } = usePreferences();
  const audioPlayback = useAudioPlayback();

  const [activeTab, setActiveTab] = useState<VocabTab>(() =>
    initialDeckId ? 'review' : readNavState().vocabTab,
  );
  const [selectedDeckId, setSelectedDeckId] = useState<string>(() => {
    if (initialDeckId) return initialDeckId;
    const saved = readNavState().vocabDeckId;
    if (
      saved === 'all' ||
      saved === 'custom' ||
      VOCAB_DECKS.some((d) => d.id === saved)
    ) {
      return saved;
    }
    return 'all';
  });
  const [flipped, setFlipped] = useState(false);
  const [sessionReviewed, setSessionReviewed] = useState(0);
  const [focusMode, setFocusMode] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [activeWordClip, setActiveWordClip] = useState<string | null>(null);

  const toggleFocusMode = useCallback(() => {
    setFocusMode((f) => !f);
    setDrawerOpen(false);
  }, []);
  useFocusShortcut(toggleFocusMode, activeTab === 'review');

  const savedWordSet = useMemo(
    () => new Set(allCards.map((c) => c.word.trim().toLowerCase())),
    [allCards],
  );

  useEffect(() => {
    if (initialDeckId) {
      setSelectedDeckId(initialDeckId);
      setActiveTab('review');
      setFlipped(false);
    }
  }, [initialDeckId]);

  useEffect(() => {
    patchNavState({ vocabTab: activeTab, vocabDeckId: selectedDeckId });
  }, [activeTab, selectedDeckId]);

  // Dictionary explorer state
  const [searchQuery, setSearchQuery] = useState('');
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [lookupResult, setLookupResult] = useState<LookupResult | null>(null);
  const [addedFeedback, setAddedFeedback] = useState<string | null>(null);

  // Deck browser filter
  const [deckSearch, setDeckSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');

  const activeQueue = useMemo(() => {
    const base = dueCards.length > 0 ? dueCards : allCards;
    if (selectedDeckId === 'all') return base;
    if (selectedDeckId === 'custom') return base.filter((c) => c.isCustom);
    return base.filter((c) => c.deckId === selectedDeckId);
  }, [dueCards, allCards, selectedDeckId]);

  const currentCard: FlashcardItem | undefined = activeQueue[0];

  const handleRate = useCallback(
    async (rating: SrsRating) => {
      if (!currentCard) return;
      setFlipped(false);
      setSessionReviewed((n) => n + 1);
      await reviewCard(currentCard.id, rating);
    },
    [currentCard, reviewCard],
  );

  // Keyboard shortcuts in review tab
  useEffect(() => {
    if (activeTab !== 'review') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.code === 'Space') {
        e.preventDefault();
        setFlipped((f) => !f);
      } else if (flipped && currentCard) {
        if (e.key === '1') handleRate('again');
        if (e.key === '2') handleRate('hard');
        if (e.key === '3') handleRate('good');
        if (e.key === '4') handleRate('easy');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeTab, flipped, currentCard, handleRate]);

  const handleSpeakShort = async (clipKey: string, word: string, audioUrl?: string) => {
    if (activeWordClip === clipKey && audioPlayback.status !== 'idle') {
      togglePauseAudioPlayback();
      return;
    }
    setActiveWordClip(clipKey);
    if (audioUrl) {
      await playDictionaryOrTts(word, audioUrl);
    } else {
      await speakWithBrowserTts(word, 0.95, word, { forceProgress: false });
    }
    setActiveWordClip((curr) => (curr === clipKey ? null : curr));
  };

  const handleLookup = async (e?: React.FormEvent, overrideWord?: string) => {
    if (e) e.preventDefault();
    const target = (overrideWord ?? searchQuery).trim();
    if (!target) return;
    setLookupLoading(true);
    setLookupError(null);
    setAddedFeedback(null);
    try {
      const resp = await fetch(`/api/dictionary/${encodeURIComponent(target)}?uiLang=${lang}`);
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || pick('Не удалось найти слово.', 'Word not found.'));
      setLookupResult(data);
    } catch (err) {
      setLookupError(err instanceof Error ? err.message : pick('Ошибка обращения к словарю.', 'Dictionary lookup failed.'));
    } finally {
      setLookupLoading(false);
    }
  };

  const handleSaveLookupToDeck = async () => {
    if (!lookupResult) return;
    if (savedWordSet.has(lookupResult.word.trim().toLowerCase())) return;
    await addCustomCard({
      deckId: 'custom',
      word: lookupResult.word,
      ipa: lookupResult.ipa || '',
      partOfSpeech: lookupResult.meanings[0]?.partOfSpeech || 'word',
      level: 'B2',
      translationRu: lookupResult.translationRu || lookupResult.meanings[0]?.definitions[0]?.definition || '',
      definitionEn: lookupResult.meanings[0]?.definitions[0]?.definition || '',
      exampleEn: lookupResult.b2Example || lookupResult.meanings[0]?.definitions[0]?.example || '',
      exampleRu: '',
      collocations: lookupResult.relatedWords.slice(0, 4),
      nuanceRu: lookupResult.b2TipRu || undefined,
    });
    setAddedFeedback(
      pick(
        `Слово "${lookupResult.word}" добавлено в ваши личные карточки SM-2.`,
        `"${lookupResult.word}" added to your personal SM-2 deck.`,
      ),
    );
  };

  const filteredBrowserCards = useMemo(() => {
    const q = deckSearch.trim().toLowerCase();
    return allCards.filter((card) => {
      const deckOk =
        selectedDeckId === 'all'
          ? true
          : selectedDeckId === 'custom'
            ? Boolean(card.isCustom)
            : card.deckId === selectedDeckId;
      if (!deckOk) return false;
      if (!q) return true;
      return (
        card.word.toLowerCase().includes(q) ||
        card.translationRu.toLowerCase().includes(q) ||
        card.definitionEn.toLowerCase().includes(q)
      );
    });
  }, [allCards, selectedDeckId, deckSearch]);

  const renderDeckSidebar = () => (
    <div className="bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] rounded-xl p-5 space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
          {pick('Выбор колоды', 'Select Deck')}
        </h2>
        <span className="text-xs font-mono text-[#64748B] dark:text-[#94A3B8] tabular-nums">
          {pick('Сессия:', 'Session:')} {sessionReviewed}
        </span>
      </div>
      <div className="space-y-1 max-h-[420px] overflow-y-auto pr-1">
        <button
          onClick={() => {
            setSelectedDeckId('all');
            setFlipped(false);
            setDrawerOpen(false);
          }}
          className={`w-full text-left px-3 py-2.5 rounded-lg text-xs transition-colors flex items-center justify-between gap-2 cursor-pointer ${
            selectedDeckId === 'all'
              ? 'bg-[#EFF6FF] dark:bg-[#1E3A8A]/45 text-[#1D4ED8] dark:text-[#60A5FA] font-semibold'
              : 'text-[#475569] dark:text-[#94A3B8] hover:bg-[#F8FAFC] dark:hover:bg-[#1E293B]'
          }`}
        >
          <span>{pick('Все темы (общая очередь)', 'All topics (combined queue)')}</span>
          <span className="font-mono tabular-nums">{dueCards.length}</span>
        </button>

        {VOCAB_DECKS.map((deck) => {
          const deckDue = dueCards.filter((c) => c.deckId === deck.id).length;
          return (
            <button
              key={deck.id}
              onClick={() => {
                setSelectedDeckId(deck.id);
                setFlipped(false);
                setDrawerOpen(false);
              }}
              className={`w-full text-left px-3 py-2.5 rounded-lg text-xs transition-colors flex items-center justify-between gap-2 cursor-pointer ${
                selectedDeckId === deck.id
                  ? 'bg-[#EFF6FF] dark:bg-[#1E3A8A]/45 text-[#1D4ED8] dark:text-[#60A5FA] font-semibold'
                  : 'text-[#475569] dark:text-[#94A3B8] hover:bg-[#F8FAFC] dark:hover:bg-[#1E293B]'
              }`}
            >
              <span className="truncate">{lang === 'en' ? deck.titleEn : deck.titleRu}</span>
              <span className="font-mono tabular-nums shrink-0">{deckDue}</span>
            </button>
          );
        })}
      </div>
    </div>
  );

  const isCurrentCardPlaying = Boolean(
    currentCard && activeWordClip === `card-${currentCard.id}` && audioPlayback.status !== 'idle',
  );
  const isLookupPlaying = Boolean(
    lookupResult && activeWordClip === `lookup-${lookupResult.word}` && audioPlayback.status !== 'idle',
  );

  return (
    <div className="space-y-8">
      {/* Header + Segmented Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
            {pick('Словарь и интервальное повторение', 'Vocabulary & Spaced Repetition')}
          </h1>
          <p className="text-sm text-[#475569] dark:text-[#94A3B8] mt-1">
            {pick(
              `${allCards.length} карточек в базе · ${dueCards.length} ждут повторения сейчас · Алгоритм SM-2`,
              `${allCards.length} cards in deck · ${dueCards.length} due now · SM-2 algorithm`,
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          {activeTab === 'review' && (
            <FocusModeButton
              focusMode={focusMode}
              onToggle={toggleFocusMode}
              label={focusMode ? pick('Показать колоды', 'Show decks') : pick('Режим фокуса', 'Focus mode')}
            />
          )}

          <div className="flex items-center gap-1 p-1 bg-[#F1F5F9] dark:bg-[#111827] border border-transparent dark:border-[#1E293B] rounded-lg">
            <button
              onClick={() => setActiveTab('review')}
              className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'review'
                  ? 'bg-white dark:bg-[#1E293B] text-[#0F172A] dark:text-[#F1F5F9] shadow-sm font-semibold'
                  : 'text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
              }`}
            >
              {pick(`Тренировка (${dueCards.length})`, `Review (${dueCards.length})`)}
            </button>
            <button
              onClick={() => setActiveTab('explorer')}
              className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'explorer'
                  ? 'bg-white dark:bg-[#1E293B] text-[#0F172A] dark:text-[#F1F5F9] shadow-sm font-semibold'
                  : 'text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
              }`}
            >
              {pick('Живой словарь (API)', 'Live Dictionary (API)')}
            </button>
            <button
              onClick={() => setActiveTab('decks')}
              className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'decks'
                  ? 'bg-white dark:bg-[#1E293B] text-[#0F172A] dark:text-[#F1F5F9] shadow-sm font-semibold'
                  : 'text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
              }`}
            >
              {pick('Все 12 колод', 'All 12 Decks')}
            </button>
          </div>
        </div>
      </div>

      {/* Slide-over Deck Drawer in Focus Mode */}
      <AnimatePresence>
        {activeTab === 'review' && focusMode && drawerOpen && (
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
              className="w-[min(92vw,360px)] h-full bg-[#F8FAFC] dark:bg-[#0B1120] border-r border-[#E2E8F0] dark:border-[#1E293B] p-4 overflow-y-auto space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                  {pick('Колоды словаря', 'Vocabulary Decks')}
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
              {renderDeckSidebar()}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* TAB 1: SM-2 Flashcard Trainer */}
      <AnimatePresence mode="wait">
        {activeTab === 'review' && (
          <motion.div
            key="review"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16, ease: 'easeOut' }}
            className={
              focusMode
                ? 'max-w-[780px] mx-auto'
                : 'grid grid-cols-1 lg:grid-cols-12 gap-8 items-start'
            }
          >
            {!focusMode && <div className="lg:col-span-4">{renderDeckSidebar()}</div>}

            {/* Active Flashcard Stage */}
            <div className={`${focusMode ? '' : 'lg:col-span-8'} space-y-5`}>
              {focusMode && (
                <div className="flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => setDrawerOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#1D4ED8] dark:text-[#60A5FA] bg-[#EFF6FF] dark:bg-[#1E3A8A]/40 rounded-lg cursor-pointer"
                  >
                    <PanelLeftOpen className="w-3.5 h-3.5" />
                    {pick('Сменить колоду', 'Switch deck')}
                  </button>
                  <span className="text-xs font-mono text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                    {pick('Сессия:', 'Session:')} {sessionReviewed}
                  </span>
                </div>
              )}

              {currentCard ? (
                <>
                  <div className="bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] rounded-xl p-6 sm:p-10 min-h-[340px] flex flex-col justify-between">
                    <div className="flex items-center justify-between gap-4">
                      <div className="text-sm font-medium text-[#475569] dark:text-[#94A3B8] font-mono tabular-nums">
                        {currentCard.level} · {currentCard.partOfSpeech}
                        {vocabProgress[currentCard.id] && (
                          <>
                            {' · '}
                            {pick('Повторений:', 'Reps:')} {vocabProgress[currentCard.id].repetitions}
                          </>
                        )}
                      </div>

                      <div className="w-[84px] flex items-center justify-end gap-1.5 shrink-0">
                        <TooltipIconButton
                          variant="primary"
                          onClick={() => handleSpeakShort(`card-${currentCard.id}`, currentCard.word)}
                          tooltip={
                            isCurrentCardPlaying
                              ? audioPlayback.status === 'playing'
                                ? pick('Пауза', 'Pause')
                                : pick('Дальше', 'Resume')
                              : pick('Слушать', 'Play')
                          }
                        >
                          {isCurrentCardPlaying ? (
                            audioPlayback.status === 'playing' ? (
                              <Pause className="w-4 h-4" />
                            ) : (
                              <Play className="w-4 h-4 fill-current" />
                            )
                          ) : (
                            <Volume2 className="w-4 h-4" />
                          )}
                        </TooltipIconButton>
                        {isCurrentCardPlaying && (
                          <TooltipIconButton
                            variant="danger"
                            onClick={() => {
                              stopAudioPlayback();
                              setActiveWordClip(null);
                            }}
                            tooltip={pick('Стоп', 'Stop')}
                          >
                            <Square className="w-3.5 h-3.5 fill-current" />
                          </TooltipIconButton>
                        )}
                      </div>
                    </div>

                    <div className="py-6 space-y-4">
                      <div>
                        <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#0F172A] dark:text-[#F1F5F9] tracking-tight">
                          {currentCard.word}
                        </h2>
                        {currentCard.ipa && (
                          <div className="ipa-text text-base sm:text-lg font-medium text-[#334155] dark:text-[#CBD5E1] mt-1.5">
                            {currentCard.ipa}
                          </div>
                        )}
                      </div>

                      <p className="text-base en-prose text-[#0F172A] dark:text-[#F1F5F9] leading-relaxed">
                        “{currentCard.exampleEn}”
                      </p>

                      {flipped ? (
                        <div className="pt-5 border-t border-[#E2E8F0] dark:border-[#1E293B] space-y-3">
                          {lang === 'ru' && (
                            <div className="text-lg font-semibold text-[#1D4ED8] dark:text-[#60A5FA]">
                              {currentCard.translationRu}
                            </div>
                          )}
                          <p
                            className={`${
                              lang === 'en'
                                ? 'text-base font-medium text-[#1D4ED8] dark:text-[#60A5FA]'
                                : 'text-sm text-[#0F172A] dark:text-[#F1F5F9]'
                            } en-prose`}
                          >
                            {currentCard.definitionEn}
                          </p>
                          {lang === 'ru' && currentCard.exampleRu && (
                            <p className="text-sm text-[#64748B] dark:text-[#94A3B8] italic">
                              {currentCard.exampleRu}
                            </p>
                          )}
                          {currentCard.collocations.length > 0 && (
                            <div className="text-xs text-[#475569] dark:text-[#94A3B8]">
                              <span className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                                {pick('Коллокации: ', 'Collocations: ')}
                              </span>
                              <span className="en-prose text-[#334155] dark:text-[#CBD5E1]">
                                {currentCard.collocations.join(' · ')}
                              </span>
                            </div>
                          )}
                          {lang === 'ru' && currentCard.nuanceRu && (
                            <div className="p-3 bg-[#F8FAFC] dark:bg-[#0B1120] border border-[#E2E8F0] dark:border-[#1E293B] rounded-lg text-xs text-[#334155] dark:text-[#CBD5E1]">
                              {currentCard.nuanceRu}
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="pt-4">
                          <button
                            onClick={() => setFlipped(true)}
                            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#1D4ED8] dark:bg-[#3B82F6] hover:bg-[#1E40AF] dark:hover:bg-[#2563EB] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <RotateCw className="w-4 h-4" />
                            {pick('Показать перевод и нюансы', 'Show definition & collocations')}
                          </button>
                        </div>
                      )}
                    </div>

                    {flipped && (
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-4 border-t border-[#E2E8F0] dark:border-[#1E293B]">
                        {(
                          [
                            {
                              id: 'again',
                              labelRu: '1 · Снова',
                              labelEn: '1 · Again',
                              cls: 'hover:border-[#DC2626] text-[#DC2626] dark:text-[#F87171]',
                            },
                            {
                              id: 'hard',
                              labelRu: '2 · Трудно',
                              labelEn: '2 · Hard',
                              cls: 'hover:border-[#D97706] text-[#D97706] dark:text-[#FBBF24]',
                            },
                            {
                              id: 'good',
                              labelRu: '3 · Хорошо',
                              labelEn: '3 · Good',
                              cls: 'hover:border-[#1D4ED8] dark:hover:border-[#3B82F6] text-[#1D4ED8] dark:text-[#60A5FA]',
                            },
                            {
                              id: 'easy',
                              labelRu: '4 · Легко',
                              labelEn: '4 · Easy',
                              cls: 'hover:border-[#059669] text-[#059669] dark:text-[#34D399]',
                            },
                          ] as const
                        ).map((btn) => (
                          <button
                            key={btn.id}
                            onClick={() => handleRate(btn.id)}
                            className={`p-3 bg-[#F8FAFC] dark:bg-[#0B1120] border border-[#E2E8F0] dark:border-[#1E293B] rounded-lg text-left transition-colors cursor-pointer ${btn.cls}`}
                          >
                            <div className="text-xs font-semibold">
                              {lang === 'en' ? btn.labelEn : btn.labelRu}
                            </div>
                            <div className="text-[11px] font-mono text-[#64748B] dark:text-[#94A3B8] tabular-nums mt-0.5">
                              {previewIntervalLabel(vocabProgress[currentCard.id], btn.id)}
                            </div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                  <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                    {pick(
                      'Горячие клавиши: Space — перевернуть карточку, 1–4 — оценить запоминание.',
                      'Shortcuts: Space — flip card, 1–4 — rate recall.',
                    )}
                  </p>
                </>
              ) : (
                <div className="bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] rounded-xl p-10 text-center space-y-3">
                  <Check className="w-8 h-8 text-[#059669] dark:text-[#34D399] mx-auto" />
                  <h3 className="font-display text-xl font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                    {pick('Все карточки в этой колоде повторены', 'All due cards in this deck are reviewed')}
                  </h3>
                  <p className="text-sm text-[#475569] dark:text-[#94A3B8]">
                    {pick(
                      'Выберите другую тему или найдите новые слова B2 во вкладке живого словаря.',
                      'Switch to another deck or discover new B2 words in the Live Dictionary tab.',
                    )}
                  </p>
                </div>
              )}
            </div>
          </motion.div>
        )}

        {/* TAB 2: Live Open Dictionary Explorer */}
        {activeTab === 'explorer' && (
          <motion.div
            key="explorer"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16, ease: 'easeOut' }}
            className="bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] rounded-xl p-6 sm:p-8 space-y-6"
          >
            <div className="max-w-2xl space-y-2">
              <h2 className="font-display text-xl font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                {pick(
                  'Поиск слова через открытые API (DictionaryAPI + Datamuse)',
                  'Live Word Lookup (DictionaryAPI + Datamuse)',
                )}
              </h2>
              <p className="text-sm text-[#475569] dark:text-[#94A3B8]">
                {pick(
                  'Введите любое английское слово — получите транскрипцию IPA, озвучку носителя, синонимы, перевод и сохраните в свою колоду SM-2.',
                  'Enter any English word for crisp IPA phonetics, native audio, synonyms, B2 usage guidance, and one-click saving to SM-2.',
                )}
              </p>
            </div>

            <form onSubmit={(e) => handleLookup(e)} className="flex flex-col sm:flex-row gap-3 max-w-2xl">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#64748B] dark:text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={pick(
                    'Например: resilience, workaround, ubiquitous...',
                    'Try: resilience, workaround, ubiquitous...',
                  )}
                  className="w-full pl-10 pr-4 py-2.5 text-sm bg-[#F8FAFC] dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] border border-[#E2E8F0] dark:border-[#334155] rounded-lg focus:outline-none focus:border-[#1D4ED8] dark:focus:border-[#3B82F6]"
                />
              </div>
              <button
                type="submit"
                disabled={lookupLoading}
                className="px-5 py-2.5 text-sm font-semibold text-white bg-[#1D4ED8] dark:bg-[#3B82F6] hover:bg-[#1E40AF] dark:hover:bg-[#2563EB] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {lookupLoading ? pick('Ищем...', 'Searching...') : pick('Найти слово', 'Look up')}
              </button>
            </form>

            {lookupError && (
              <div className="p-4 bg-[#FEF2F2] dark:bg-[#7F1D1D]/30 border border-[#FECACA] dark:border-[#991B1B] rounded-lg text-sm text-[#DC2626] dark:text-[#F87171]">
                {lookupError}
              </div>
            )}

            {lookupResult && (
              <div className="pt-6 border-t border-[#E2E8F0] dark:border-[#1E293B] space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex items-baseline gap-3 flex-wrap">
                      <h3 className="font-display text-2xl font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                        {lookupResult.word}
                      </h3>
                      <span className="ipa-text text-base text-[#334155] dark:text-[#CBD5E1]">
                        {lookupResult.ipa}
                      </span>
                      <span className="text-xs font-mono text-[#1D4ED8] dark:text-[#60A5FA]">
                        {lookupResult.cefrHint}
                      </span>
                    </div>
                    {lookupResult.translationRu && (
                      <div className="text-base font-medium text-[#1D4ED8] dark:text-[#60A5FA] mt-1">
                        {lookupResult.translationRu}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2.5">
                    <div className="flex items-center gap-1.5">
                      <TooltipIconButton
                        onClick={() =>
                          handleSpeakShort(
                            `lookup-${lookupResult.word}`,
                            lookupResult.word,
                            lookupResult.audioUrl,
                          )
                        }
                        tooltip={
                          isLookupPlaying
                            ? audioPlayback.status === 'playing'
                              ? pick('Пауза', 'Pause')
                              : pick('Дальше', 'Resume')
                            : pick('Слушать', 'Play')
                        }
                        variant="primary"
                      >
                        {isLookupPlaying ? (
                          audioPlayback.status === 'playing' ? (
                            <Pause className="w-4 h-4" />
                          ) : (
                            <Play className="w-4 h-4 fill-current" />
                          )
                        ) : (
                          <Volume2 className="w-4 h-4" />
                        )}
                      </TooltipIconButton>
                      {isLookupPlaying && (
                        <TooltipIconButton
                          variant="danger"
                          onClick={() => {
                            stopAudioPlayback();
                            setActiveWordClip(null);
                          }}
                          tooltip={pick('Стоп', 'Stop')}
                        >
                          <Square className="w-3.5 h-3.5 fill-current" />
                        </TooltipIconButton>
                      )}
                    </div>
                    {(() => {
                      const isLookupSaved = savedWordSet.has(lookupResult.word.trim().toLowerCase());
                      return (
                        <button
                          type="button"
                          disabled={isLookupSaved}
                          onClick={handleSaveLookupToDeck}
                          className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                            isLookupSaved
                              ? 'bg-[#ECFDF5] dark:bg-[#064E3B]/45 text-[#059669] dark:text-[#34D399] border border-[#A7F3D0] dark:border-[#047857]'
                              : 'text-white bg-[#059669] hover:bg-[#047857] cursor-pointer'
                          }`}
                        >
                          {isLookupSaved ? (
                            <>
                              <Check className="w-4 h-4" />
                              {pick('Добавлено', 'Saved')}
                            </>
                          ) : (
                            <>
                              <Plus className="w-4 h-4" />
                              {pick('В мои карточки', 'Add to my cards')}
                            </>
                          )}
                        </button>
                      );
                    })()}
                  </div>
                </div>

                {addedFeedback && (
                  <div className="p-3 bg-[#ECFDF5] dark:bg-[#064E3B]/35 border border-[#A7F3D0] dark:border-[#047857] rounded-lg text-xs text-[#059669] dark:text-[#34D399]">
                    {addedFeedback}
                  </div>
                )}

                {lookupResult.b2Example && (
                  <div className="p-4 bg-[#F8FAFC] dark:bg-[#0B1120] border border-[#E2E8F0] dark:border-[#1E293B] rounded-lg space-y-1">
                    <div className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
                      {pick('Пример уровня B2', 'B2 Context Example')}
                    </div>
                    <p className="text-sm text-[#0F172A] dark:text-[#F1F5F9]">“{lookupResult.b2Example}”</p>
                    {lookupResult.b2TipRu && (
                      <p className="text-xs text-[#475569] dark:text-[#CBD5E1] pt-1">
                        {lookupResult.b2TipRu}
                      </p>
                    )}
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-3">
                    <h4 className="text-xs font-semibold text-[#64748B] dark:text-[#94A3B8]">
                      {pick('Значения (DictionaryAPI)', 'Definitions (DictionaryAPI)')}
                    </h4>
                    {lookupResult.meanings.map((m, idx) => (
                      <div key={idx} className="space-y-1.5">
                        <div className="text-xs font-mono font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                          {m.partOfSpeech}
                        </div>
                        {m.definitions.map((d, dIdx) => (
                          <div key={dIdx} className="text-sm text-[#334155] dark:text-[#CBD5E1]">
                            • {d.definition}
                            {d.example && (
                              <div className="text-xs text-[#64748B] dark:text-[#94A3B8] ml-3 mt-0.5">
                                “{d.example}”
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    ))}
                  </div>

                  {lookupResult.relatedWords.length > 0 && (
                    <div className="space-y-3">
                      <h4 className="text-xs font-semibold text-[#64748B] dark:text-[#94A3B8]">
                        {pick('Близкие слова и ассоциации (Datamuse)', 'Related Words (Datamuse)')}
                      </h4>
                      <div className="flex flex-wrap gap-2">
                        {lookupResult.relatedWords.map((rw) => (
                          <button
                            key={rw}
                            onClick={() => {
                              setSearchQuery(rw);
                              handleLookup(undefined, rw);
                            }}
                            className="px-3 py-1.5 text-xs font-medium text-[#0F172A] dark:text-[#F1F5F9] bg-[#F1F5F9] dark:bg-[#1E293B] hover:bg-[#E2E8F0] dark:hover:bg-[#334155] rounded-lg transition-colors cursor-pointer"
                          >
                            {rw}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </motion.div>
        )}

        {/* TAB 3: Browse All 12 Decks */}
        {activeTab === 'decks' && (
          <motion.div
            key="decks"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16, ease: 'easeOut' }}
            className="space-y-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1 p-1 bg-[#F1F5F9] dark:bg-[#111827] border border-transparent dark:border-[#1E293B] rounded-lg">
                {['All', 'Core B2', 'Tech & Work', 'Phrasal & Idioms', 'Academic'].map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setCategoryFilter(cat)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      categoryFilter === cat
                        ? 'bg-white dark:bg-[#1E293B] text-[#0F172A] dark:text-[#F1F5F9] shadow-sm'
                        : 'text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
                    }`}
                  >
                    {cat === 'All' ? pick('Все категории', 'All categories') : cat}
                  </button>
                ))}
              </div>

              <div className="relative w-full sm:w-64">
                <Search className="w-4 h-4 text-[#64748B] dark:text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={deckSearch}
                  onChange={(e) => setDeckSearch(e.target.value)}
                  placeholder={pick('Фильтр по слову или переводу...', 'Filter by word or meaning...')}
                  className="w-full pl-9 pr-3 py-2 text-xs bg-white dark:bg-[#111827] text-[#0F172A] dark:text-[#F1F5F9] border border-[#E2E8F0] dark:border-[#334155] rounded-lg focus:outline-none focus:border-[#1D4ED8] dark:focus:border-[#3B82F6]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {VOCAB_DECKS.filter((d) => categoryFilter === 'All' || d.category === categoryFilter).map(
                (deck) => {
                  const cardsInDeck = allCards.filter((c) => c.deckId === deck.id);
                  const mastered = cardsInDeck.filter(
                    (c) => vocabProgress[c.id]?.status === 'mastered',
                  ).length;
                  const isSelected = selectedDeckId === deck.id;
                  return (
                    <button
                      key={deck.id}
                      onClick={() => setSelectedDeckId(isSelected ? 'all' : deck.id)}
                      className={`text-left p-5 bg-white dark:bg-[#111827] border rounded-xl transition-colors cursor-pointer ${
                        isSelected
                          ? 'border-[#1D4ED8] dark:border-[#3B82F6] bg-[#EFF6FF]/30 dark:bg-[#1E3A8A]/30'
                          : 'border-[#E2E8F0] dark:border-[#1E293B] hover:border-[#94A3B8] dark:hover:border-[#334155]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-xs text-[#64748B] dark:text-[#94A3B8] font-mono tabular-nums mb-2">
                        <span>
                          {deck.levelRange} · {deck.category}
                        </span>
                        <span>
                          {mastered}/{cardsInDeck.length}
                        </span>
                      </div>
                      <h3 className="text-base font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                        {lang === 'en' ? deck.titleEn : deck.titleRu}
                      </h3>
                      <p className="text-xs text-[#475569] dark:text-[#94A3B8] mt-1 leading-relaxed">
                        {lang === 'en'
                          ? DECK_DESCRIPTION_EN[deck.id] || deck.titleEn
                          : deck.descriptionRu}
                      </p>
                    </button>
                  );
                },
              )}
            </div>

            <div className="bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] rounded-xl overflow-hidden">
              <div className="px-5 py-3.5 border-b border-[#E2E8F0] dark:border-[#1E293B] flex items-center justify-between">
                <span className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9] flex items-center gap-2">
                  <Layers className="w-4 h-4 text-[#1D4ED8] dark:text-[#60A5FA]" />
                  {pick(`Список слов (${filteredBrowserCards.length})`, `Word List (${filteredBrowserCards.length})`)}
                </span>
                {selectedDeckId !== 'all' && (
                  <button
                    onClick={() => setActiveTab('review')}
                    className="text-xs font-semibold text-[#1D4ED8] dark:text-[#60A5FA] hover:underline cursor-pointer"
                  >
                    {pick('Учить выбранную колоду →', 'Study selected deck →')}
                  </button>
                )}
              </div>
              <div className="divide-y divide-[#E2E8F0] dark:divide-[#1E293B] max-h-[460px] overflow-y-auto">
                {filteredBrowserCards.slice(0, 120).map((card) => {
                  const st = vocabProgress[card.id]?.status || 'new';
                  return (
                    <div key={card.id} className="px-5 py-3 flex items-center justify-between gap-4">
                      <div className="min-w-0">
                        <div className="flex items-baseline gap-2.5 flex-wrap">
                          <span className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                            {card.word}
                          </span>
                          <span className="ipa-text text-sm text-[#334155] dark:text-[#CBD5E1]">
                            {card.ipa}
                          </span>
                          <span className="text-xs font-mono text-[#64748B] dark:text-[#94A3B8]">
                            {card.level}
                          </span>
                        </div>
                        <div className="text-xs text-[#475569] dark:text-[#94A3B8] mt-0.5">
                          {lang === 'en' ? card.definitionEn : card.translationRu}
                        </div>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <span className="text-xs font-mono text-[#64748B] dark:text-[#94A3B8]">
                          {st === 'mastered'
                            ? pick('Освоено', 'Mastered')
                            : st === 'learning'
                              ? pick('В работе', 'Learning')
                              : pick('Новое', 'New')}
                        </span>
                        <TooltipIconButton
                          size="sm"
                          variant="ghost"
                          onClick={() => handleSpeakShort(`list-${card.id}`, card.word)}
                          tooltip={pick('Слушать', 'Play')}
                        >
                          <Volume2 className="w-4 h-4" />
                        </TooltipIconButton>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
