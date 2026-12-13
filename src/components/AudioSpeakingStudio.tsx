import React, { useState, useRef, useMemo, useCallback, useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Check,
  CheckCircle2,
  Headphones,
  History,
  Lightbulb,
  Loader2,
  MessageSquarePlus,
  Mic,
  PanelLeftOpen,
  Pause,
  Play,
  Plus,
  Send,
  Square,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import { LISTENING_SCENARIOS, SPEAKING_SCENARIOS } from '../data/listeningAndSpeaking';
import { useStudy } from '../context/StudyContext';
import { usePreferences } from '../context/PreferencesContext';
import {
  attachHtmlAudioPlayback,
  base64ToBlobUrl,
  setAudioPlaybackRate,
  speakWithBrowserTts,
  stopAudioPlayback,
  syncHtmlAudioState,
  togglePauseAudioPlayback,
  useAudioPlayback,
} from '../lib/audio';
import { useFocusShortcut } from '../lib/useFocusShortcut';
import { readNavState, patchNavState } from '../lib/navStorage';
import { SpeakingCategory, SpeakingDialogueRecord, SpeakingTurn } from '../types/learning';
import { TooltipIconButton } from './TooltipIconButton';
import { FocusModeButton } from './FocusModeButton';

interface WordLookupPopup {
  word: string;
  ipa: string;
  partOfSpeech: string;
  translationRu: string;
  definitionEn: string;
  b2Example: string;
  collocations: string[];
}

const SPEAKING_CATEGORIES: Array<{ id: 'All' | SpeakingCategory; labelRu: string; labelEn: string }> = [
  { id: 'All', labelRu: 'Все темы', labelEn: 'All topics' },
  { id: 'Everyday & Routine', labelRu: 'Повседневность', labelEn: 'Everyday & Routine' },
  { id: 'Travel & Relocation', labelRu: 'Поездки и жильё', labelEn: 'Travel & Relocation' },
  { id: 'Hobbies & Culture', labelRu: 'Хобби и досуг', labelEn: 'Hobbies & Culture' },
  { id: 'Tech & Career', labelRu: 'IT и карьера', labelEn: 'Tech & Career' },
  { id: 'B2 Exam & Debate', labelRu: 'Монологи B2', labelEn: 'B2 Exam & Debate' },
];

export function AudioSpeakingStudio({
  initialTab = 'listening',
  initialTargetId,
  onTabChange,
}: {
  initialTab?: 'listening' | 'speaking';
  initialTargetId?: string;
  onTabChange?: (tab: 'listening' | 'speaking') => void;
}) {
  const {
    allCards,
    sessions,
    addCustomCard,
    recordPracticeSession,
    speakingHistory,
    saveSpeakingDialogue,
    deleteSpeakingDialogue,
  } = useStudy();
  const { lang, pick } = usePreferences();
  const audioPlayback = useAudioPlayback();

  const [studioTab, setStudioTab] = useState<'listening' | 'speaking'>(initialTab);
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

  // Listening state
  const [listenAttemptFilter, setListenAttemptFilter] = useState<'all' | 'untried' | 'tried'>('all');
  const [selectedListenId, setSelectedListenId] = useState(() => {
    if (
      initialTab === 'listening' &&
      initialTargetId &&
      LISTENING_SCENARIOS.some((s) => s.id === initialTargetId)
    ) {
      return initialTargetId;
    }
    const saved = readNavState().listenId;
    if (saved && LISTENING_SCENARIOS.some((s) => s.id === saved)) {
      return saved;
    }
    return LISTENING_SCENARIOS[0].id;
  });
  const [audioUrls, setAudioUrls] = useState<Record<string, string>>({});
  const [ttsLoading, setTtsLoading] = useState(false);
  const [ttsError, setTtsError] = useState<string | null>(null);
  const [playbackRate, setPlaybackRate] = useState<number>(1.0);
  const [showTranscript, setShowTranscript] = useState(false);
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [gapAnswers, setGapAnswers] = useState<Record<string, string>>({});
  const [listenChecked, setListenChecked] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const ttsAbortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      ttsAbortRef.current?.abort();
    };
  }, []);

  // Click-word popup inside transcript
  const [wordPopup, setWordPopup] = useState<WordLookupPopup | null>(null);
  const [wordPopupLoading, setWordPopupLoading] = useState(false);
  const [wordSavedNotice, setWordSavedNotice] = useState<string | null>(null);

  // Speaking state
  const [speakSidebarTab, setSpeakSidebarTab] = useState<'scenarios' | 'history'>('scenarios');
  const [speakCategory, setSpeakCategory] = useState<'All' | SpeakingCategory>('All');
  const [speakAttemptFilter, setSpeakAttemptFilter] = useState<'all' | 'untried' | 'tried'>('all');
  const [selectedSpeakId, setSelectedSpeakId] = useState(() => {
    if (
      initialTab === 'speaking' &&
      initialTargetId &&
      SPEAKING_SCENARIOS.some((s) => s.id === initialTargetId)
    ) {
      return initialTargetId;
    }
    const saved = readNavState().speakId;
    if (saved && SPEAKING_SCENARIOS.some((s) => s.id === saved)) {
      return saved;
    }
    return SPEAKING_SCENARIOS[0].id;
  });
  const [activeDialogueId, setActiveDialogueId] = useState<string | null>(null);
  const [turns, setTurns] = useState<SpeakingTurn[]>([]);
  const [speakInput, setSpeakInput] = useState('');
  const [showStarterIdeas, setShowStarterIdeas] = useState(true);
  const [activeSpeechClipId, setActiveSpeechClipId] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [speakLoading, setSpeakLoading] = useState(false);
  const [speakError, setSpeakError] = useState<string | null>(null);
  const [savedVocabWords, setSavedVocabWords] = useState<Record<string, boolean>>({});
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const [bannerImgFailed, setBannerImgFailed] = useState(false);

  useEffect(() => {
    patchNavState({
      listenId: selectedListenId,
      speakId: selectedSpeakId,
    });
  }, [selectedListenId, selectedSpeakId]);

  const activeListen =
    LISTENING_SCENARIOS.find((s) => s.id === selectedListenId) || LISTENING_SCENARIOS[0];
  const activeSpeak =
    SPEAKING_SCENARIOS.find((s) => s.id === selectedSpeakId) || SPEAKING_SCENARIOS[0];

  const listenAttemptCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    const titleToId = new Map(LISTENING_SCENARIOS.map((s) => [s.titleEn, s.id]));
    sessions.forEach((s) => {
      if (s.type === 'listening') {
        const id = titleToId.get(s.title);
        if (id) counts[id] = (counts[id] || 0) + 1;
      }
    });
    return counts;
  }, [sessions]);

  const speakAttemptCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    speakingHistory.forEach((h) => {
      if (h.scenarioId) {
        counts[h.scenarioId] = (counts[h.scenarioId] || 0) + 1;
      }
    });
    const titleToId = new Map(SPEAKING_SCENARIOS.map((s) => [s.titleEn, s.id]));
    sessions.forEach((s) => {
      if (s.type === 'speaking') {
        const id = titleToId.get(s.title);
        if (id && !counts[id]) counts[id] = 1;
      }
    });
    return counts;
  }, [speakingHistory, sessions]);

  const filteredListeningScenarios = useMemo(() => {
    return LISTENING_SCENARIOS.filter((s) => {
      const attempts = listenAttemptCounts[s.id] || 0;
      if (listenAttemptFilter === 'untried') return attempts === 0;
      if (listenAttemptFilter === 'tried') return attempts > 0;
      return true;
    });
  }, [listenAttemptCounts, listenAttemptFilter]);

  const filteredSpeakingScenarios = useMemo(() => {
    return SPEAKING_SCENARIOS.filter((s) => {
      if (speakCategory !== 'All' && s.category !== speakCategory) return false;
      const attempts = speakAttemptCounts[s.id] || 0;
      if (speakAttemptFilter === 'untried') return attempts === 0;
      if (speakAttemptFilter === 'tried') return attempts > 0;
      return true;
    });
  }, [speakCategory, speakAttemptCounts, speakAttemptFilter]);

  const handleSelectListen = (id: string) => {
    ttsAbortRef.current?.abort();
    ttsAbortRef.current = null;
    setTtsLoading(false);
    stopAudioPlayback();
    setSelectedListenId(id);
    setShowTranscript(false);
    setQuizAnswers({});
    setGapAnswers({});
    setListenChecked(false);
    setTtsError(null);
    setWordPopup(null);
    setDrawerOpen(false);
  };

  const handleGenerateAudio = async () => {
    if (ttsLoading) {
      ttsAbortRef.current?.abort();
      ttsAbortRef.current = null;
      setTtsLoading(false);
      return;
    }

    if (audioUrls[activeListen.id]) {
      if (audioRef.current) {
        audioRef.current.playbackRate = playbackRate;
        attachHtmlAudioPlayback(audioRef.current, activeListen.titleEn, { showProgress: true });
        audioRef.current.play();
      }
      return;
    }

    const controller = new AbortController();
    ttsAbortRef.current = controller;
    setTtsLoading(true);
    setTtsError(null);
    try {
      const payload =
        activeListen.mode === 'dialogue'
          ? { mode: 'dialogue', lines: activeListen.lines }
          : {
              mode: 'single',
              text: activeListen.lines.map((l) => l.text).join(' '),
              style: activeListen.lines[0]?.style,
            };

      const resp = await fetch('/api/ai/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || pick('Не удалось синтезировать аудио.', 'Could not synthesize audio.'));

      const blobUrl = base64ToBlobUrl(data.audioBase64, data.mimeType || 'audio/wav');
      setAudioUrls((prev) => ({ ...prev, [activeListen.id]: blobUrl }));
    } catch (err) {
      if (
        controller.signal.aborted ||
        (err instanceof DOMException && err.name === 'AbortError') ||
        (err instanceof Error && err.name === 'AbortError')
      ) {
        return;
      }
      setTtsError(
        (err instanceof Error ? err.message : pick('Ошибка генерации аудио.', 'Audio generation failed.')) +
          pick(
            ' Вы можете временно использовать встроенную браузерную озвучку.',
            ' You can use the quick browser voice option right next to it.',
          ),
      );
    } finally {
      if (ttsAbortRef.current === controller) {
        ttsAbortRef.current = null;
        setTtsLoading(false);
      }
    }
  };

  const handleBrowserListenFallback = async () => {
    const clipId = `listen-${activeListen.id}`;
    if (activeSpeechClipId === clipId && audioPlayback.status !== 'idle') {
      togglePauseAudioPlayback();
      return;
    }
    const fullText = activeListen.lines.map((l) => l.text).join(' ');
    setActiveSpeechClipId(clipId);
    await speakWithBrowserTts(fullText, playbackRate, activeListen.titleEn, { forceProgress: true });
    setActiveSpeechClipId((curr) => (curr === clipId ? null : curr));
  };

  const handleSpeakClip = async (clipId: string, text: string, label?: string) => {
    if (activeSpeechClipId === clipId && audioPlayback.status !== 'idle') {
      togglePauseAudioPlayback();
      return;
    }
    setActiveSpeechClipId(clipId);
    await speakWithBrowserTts(text, 0.95, label);
    setActiveSpeechClipId((curr) => (curr === clipId ? null : curr));
  };

  const handleStopClip = () => {
    stopAudioPlayback();
    setActiveSpeechClipId(null);
  };

  const handleCheckListening = async () => {
    setListenChecked(true);
    const total = activeListen.questions.length + activeListen.dictationGaps.length;
    let correct = 0;
    activeListen.questions.forEach((q) => {
      if (quizAnswers[q.id] === q.answerIndex) correct += 1;
    });
    activeListen.dictationGaps.forEach((g) => {
      if ((gapAnswers[g.id] || '').trim().toLowerCase() === g.answer.toLowerCase()) {
        correct += 1;
      }
    });
    const score = Math.round((correct / Math.max(1, total)) * 100);
    await recordPracticeSession(
      {
        type: 'listening',
        title: activeListen.titleEn,
        cefrEstimate: activeListen.level,
        score,
        summaryRu: pick(
          `Аудирование: верно ${correct} из ${total} (${score}%).`,
          `Listening check: ${correct} of ${total} correct (${score}%).`,
        ),
      },
      'listening',
    );
  };

  const handleWordClick = async (rawWord: string, contextSentence: string) => {
    const clean = rawWord.replace(/[^a-zA-Z'-]/g, '');
    if (clean.length < 2) return;
    setWordPopupLoading(true);
    setWordSavedNotice(null);
    try {
      const resp = await fetch('/api/ai/translate-word', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ word: clean, contextSentence, uiLang: lang }),
      });
      const data = await resp.json();
      if (resp.ok) setWordPopup(data);
    } catch {
      // ignore transient click error
    } finally {
      setWordPopupLoading(false);
    }
  };

  const handleSaveWordPopup = async () => {
    if (!wordPopup) return;
    if (savedWordSet.has(wordPopup.word.trim().toLowerCase())) return;
    await addCustomCard({
      deckId: 'custom',
      word: wordPopup.word,
      ipa: wordPopup.ipa,
      partOfSpeech: wordPopup.partOfSpeech,
      level: 'B2',
      translationRu: wordPopup.translationRu,
      definitionEn: wordPopup.definitionEn,
      exampleEn: wordPopup.b2Example,
      exampleRu: '',
      collocations: wordPopup.collocations || [],
    });
    setWordSavedNotice(
      pick(
        `"${wordPopup.word}" сохранено в ваши карточки SM-2.`,
        `"${wordPopup.word}" saved to your SM-2 deck.`,
      ),
    );
  };

  // Speaking Lab handlers
  const handleSelectSpeak = (id: string) => {
    stopAudioPlayback();
    setActiveSpeechClipId(null);
    setSelectedSpeakId(id);
    setActiveDialogueId(null);
    setTurns([]);
    setSpeakInput('');
    setSpeakError(null);
    setDrawerOpen(false);
  };

  const handleStartFreshDialogue = () => {
    stopAudioPlayback();
    setActiveSpeechClipId(null);
    setActiveDialogueId(null);
    setTurns([]);
    setSpeakInput('');
    setSpeakError(null);
  };

  const handleLoadDialogueFromHistory = (record: SpeakingDialogueRecord) => {
    stopAudioPlayback();
    setActiveSpeechClipId(null);
    setSelectedSpeakId(record.scenarioId);
    setActiveDialogueId(record.id);
    setTurns(record.turns || []);
    setSpeakInput('');
    setSpeakError(null);
    setDrawerOpen(false);
  };

  const startRecording = async () => {
    setSpeakError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : 'audio/mp4';
      const recorder = new MediaRecorder(stream, { mimeType });
      audioChunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) audioChunksRef.current.push(ev.data);
      };
      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(audioChunksRef.current, { type: mimeType });
        if (blob.size < 200) {
          setSpeakError(
            pick(
              'Запись слишком короткая. Попробуйте сказать фразу чуть дольше.',
              'Recording is too short. Try speaking a bit longer.',
            ),
          );
          return;
        }
        setTranscribing(true);
        try {
          const reader = new FileReader();
          const base64: string = await new Promise((resolve, reject) => {
            reader.onloadend = () => {
              const res = String(reader.result || '');
              resolve(res.split(',')[1] || '');
            };
            reader.onerror = reject;
            reader.readAsDataURL(blob);
          });
          const resp = await fetch('/api/ai/transcribe', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ audioBase64: base64, mimeType }),
          });
          const data = await resp.json();
          if (!resp.ok) throw new Error(data.error || pick('Не удалось распознать речь.', 'Could not transcribe speech.'));
          if (data.transcript) {
            setSpeakInput((prev) => (prev ? `${prev} ${data.transcript}` : data.transcript));
          }
        } catch (err) {
          setSpeakError(err instanceof Error ? err.message : pick('Ошибка транскрибации речи.', 'Transcription failed.'));
        } finally {
          setTranscribing(false);
        }
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
    } catch {
      setSpeakError(
        pick(
          'Доступ к микрофону не выдан. Вы можете ввести ответ текстом ниже.',
          'Microphone permission was not granted. You can type your response below.',
        ),
      );
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const handleSendSpeakingTurn = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const message = speakInput.trim();
    if (!message || speakLoading) return;

    setSpeakError(null);
    setSpeakLoading(true);
    const historyPayload = [
      { role: 'assistant' as const, text: activeSpeak.openingPromptEn },
      ...turns.map((t) => ({ role: t.role, text: t.text })),
    ];

    try {
      const resp = await fetch('/api/ai/speaking', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          scenarioTitle: activeSpeak.titleEn,
          scenarioContext: activeSpeak.contextRu,
          mode: activeSpeak.mode,
          history: historyPayload,
          userMessage: message,
          uiLang: lang,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || pick('Ошибка AI-тренажёра речи.', 'AI Speaking Coach error.'));

      const nextTurns: SpeakingTurn[] = [
        ...turns,
        { role: 'user', text: message },
        {
          role: 'assistant',
          text: data.reply,
          feedback: {
            cefrEstimate: data.cefrEstimate,
            score: data.score,
            grammarFeedbackRu: data.grammarFeedbackRu,
            corrections: data.corrections || [],
            nativeB2Upgrade: data.nativeB2Upgrade,
            suggestedVocab: data.suggestedVocab || [],
          },
        },
      ];

      setTurns(nextTurns);
      setSpeakInput('');

      const savedId = await saveSpeakingDialogue({
        id: activeDialogueId || undefined,
        scenarioId: activeSpeak.id,
        scenarioTitleEn: activeSpeak.titleEn,
        scenarioTitleRu: activeSpeak.titleRu,
        mode: activeSpeak.mode,
        lastCefr: data.cefrEstimate || 'B1+',
        lastScore: Number(data.score || 70),
        turns: nextTurns,
      });
      setActiveDialogueId(savedId);

      await recordPracticeSession(
        {
          type: 'speaking',
          title: activeSpeak.titleEn,
          cefrEstimate: data.cefrEstimate || 'B1+',
          score: Number(data.score || 70),
          summaryRu: data.grammarFeedbackRu || '',
          userText: message,
        },
        'speaking',
      );
    } catch (err) {
      setSpeakError(err instanceof Error ? err.message : pick('Ошибка оценки речи.', 'Error evaluating speech.'));
    } finally {
      setSpeakLoading(false);
    }
  };

  const renderListeningSidebarContent = () => (
    <div className="bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] rounded-xl overflow-hidden">
      <div className="h-36 bg-[#F1F5F9] dark:bg-[#1E293B] border-b border-[#E2E8F0] dark:border-[#1E293B]">
        {!bannerImgFailed ? (
          <img
            src="/src/assets/images/listening_studio_banner_1797060544069.jpg"
            alt={pick('Наушники и блокнот в студии аудирования', 'Headphones and notebook in the listening studio')}
            referrerPolicy="no-referrer"
            onError={() => setBannerImgFailed(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-[#64748B] dark:text-[#94A3B8]">
            <Headphones className="w-8 h-8" />
          </div>
        )}
      </div>

      <div className="px-3 pt-3 pb-2 border-b border-[#E2E8F0] dark:border-[#1E293B]">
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
              onClick={() => setListenAttemptFilter(f.id)}
              className={`py-1 px-2 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                f.id === 'all' ? 'shrink-0' : 'flex-1 text-center'
              } ${
                listenAttemptFilter === f.id
                  ? 'bg-white dark:bg-[#1E293B] text-[#0F172A] dark:text-[#F1F5F9] shadow-xs font-semibold'
                  : 'text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
              }`}
            >
              {pick(f.ru, f.en)}
            </button>
          ))}
        </div>
      </div>

      <div className="p-3 space-y-1 max-h-[500px] overflow-y-auto">
        {filteredListeningScenarios.map((sc) => {
          const attempts = listenAttemptCounts[sc.id] || 0;
          return (
            <button
              key={sc.id}
              onClick={() => handleSelectListen(sc.id)}
              className={`w-full text-left px-3 py-2.5 rounded-lg transition-colors cursor-pointer ${
                sc.id === activeListen.id
                  ? 'bg-[#EFF6FF] dark:bg-[#1E3A8A]/45 text-[#1D4ED8] dark:text-[#60A5FA]'
                  : 'hover:bg-[#F8FAFC] dark:hover:bg-[#1E293B] text-[#0F172A] dark:text-[#F1F5F9]'
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-[#64748B] dark:text-[#94A3B8]">
                <span className="truncate">
                  {sc.level} ·{' '}
                  {sc.mode === 'dialogue' ? pick('Диалог', 'Dialogue') : pick('Монолог', 'Monologue')} ·{' '}
                  {sc.durationHint}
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
              <div className="text-sm font-medium mt-0.5">{lang === 'en' ? sc.titleEn : sc.titleRu}</div>
            </button>
          );
        })}
        {filteredListeningScenarios.length === 0 && (
          <div className="p-3 text-xs text-[#64748B] dark:text-[#94A3B8]">
            {listenAttemptFilter === 'tried'
              ? pick('Начатых сценариев аудирования пока нет.', 'No started listening tracks yet.')
              : pick('Новых сценариев аудирования не осталось.', 'No new listening tracks remaining.')}
          </div>
        )}
      </div>
    </div>
  );

  const renderSpeakingSidebarContent = () => (
    <div className="bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] rounded-xl p-4 space-y-4">
      <div className="grid grid-cols-2 gap-1 p-1 bg-[#F1F5F9] dark:bg-[#0B1120] rounded-lg">
        <button
          type="button"
          onClick={() => setSpeakSidebarTab('scenarios')}
          className={`px-3 py-2 text-xs font-medium rounded-md transition-colors cursor-pointer ${
            speakSidebarTab === 'scenarios'
              ? 'bg-white dark:bg-[#1E293B] text-[#0F172A] dark:text-[#F1F5F9] shadow-sm font-semibold'
              : 'text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
          }`}
        >
          {pick(`Сценарии (${SPEAKING_SCENARIOS.length})`, `Scenarios (${SPEAKING_SCENARIOS.length})`)}
        </button>
        <button
          type="button"
          onClick={() => setSpeakSidebarTab('history')}
          className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md transition-colors cursor-pointer ${
            speakSidebarTab === 'history'
              ? 'bg-white dark:bg-[#1E293B] text-[#0F172A] dark:text-[#F1F5F9] shadow-sm font-semibold'
              : 'text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
          }`}
        >
          <History className="w-3.5 h-3.5" />
          {pick(`История (${speakingHistory.length})`, `History (${speakingHistory.length})`)}
        </button>
      </div>

      {speakSidebarTab === 'scenarios' ? (
        <div className="space-y-3">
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
                onClick={() => setSpeakAttemptFilter(f.id)}
                className={`py-1 px-2 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  f.id === 'all' ? 'shrink-0' : 'flex-1 text-center'
                } ${
                  speakAttemptFilter === f.id
                    ? 'bg-white dark:bg-[#1E293B] text-[#0F172A] dark:text-[#F1F5F9] shadow-xs font-semibold'
                    : 'text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
                }`}
              >
                {pick(f.ru, f.en)}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-1.5">
            {SPEAKING_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSpeakCategory(cat.id)}
                className={`px-2.5 py-1 text-[11px] font-medium rounded-md border transition-colors cursor-pointer ${
                  speakCategory === cat.id
                    ? 'bg-[#1D4ED8] dark:bg-[#3B82F6] text-white border-[#1D4ED8] dark:border-[#3B82F6]'
                    : 'bg-[#F8FAFC] dark:bg-[#0B1120] text-[#475569] dark:text-[#94A3B8] border-[#E2E8F0] dark:border-[#1E293B] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
                }`}
              >
                {lang === 'en' ? cat.labelEn : cat.labelRu}
              </button>
            ))}
          </div>

          <div className="space-y-1.5 max-h-[520px] overflow-y-auto pr-1">
            {filteredSpeakingScenarios.map((sc) => {
              const attempts = speakAttemptCounts[sc.id] || 0;
              return (
                <button
                  key={sc.id}
                  onClick={() => handleSelectSpeak(sc.id)}
                  className={`w-full text-left px-3 py-2.5 rounded-lg transition-colors cursor-pointer ${
                    sc.id === activeSpeak.id && !activeDialogueId
                      ? 'bg-[#EFF6FF] dark:bg-[#1E3A8A]/45 text-[#1D4ED8] dark:text-[#60A5FA]'
                      : sc.id === activeSpeak.id
                        ? 'bg-[#F1F5F9] dark:bg-[#1E293B] text-[#0F172A] dark:text-[#F1F5F9]'
                        : 'hover:bg-[#F8FAFC] dark:hover:bg-[#1E293B]/60 text-[#0F172A] dark:text-[#F1F5F9]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-[#64748B] dark:text-[#94A3B8]">
                    <span className="truncate">
                      {sc.level} ·{' '}
                      {sc.mode === 'roleplay' ? pick('Диалог', 'Dialogue') : pick('Монолог', 'Monologue')} ·{' '}
                      {sc.category}
                    </span>
                    {attempts > 0 && (
                      <span
                        className="inline-flex items-center gap-1.5 text-[11px] font-mono tabular-nums text-[#1D4ED8] dark:text-[#60A5FA] shrink-0"
                        title={pick(`Диалогов: ${attempts}`, `Sessions: ${attempts}`)}
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-[#1D4ED8] dark:bg-[#60A5FA]" />
                        {attempts}×
                      </span>
                    )}
                  </div>
                  <div className="text-sm font-medium mt-0.5">{lang === 'en' ? sc.titleEn : sc.titleRu}</div>
                </button>
              );
            })}
            {filteredSpeakingScenarios.length === 0 && (
              <div className="p-3 text-xs text-[#64748B] dark:text-[#94A3B8]">
                {pick('По выбранным фильтрам сценариев пока нет.', 'No speaking scenarios match the current filter.')}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-2 max-h-[580px] overflow-y-auto pr-1">
          {speakingHistory.length === 0 ? (
            <div className="p-4 bg-[#F8FAFC] dark:bg-[#0B1120] border border-[#E2E8F0] dark:border-[#1E293B] rounded-lg text-xs text-[#64748B] dark:text-[#94A3B8] leading-relaxed">
              {pick(
                'Здесь будут сохраняться ваши прошлые диалоги и монологи. Отправьте первый ответ в любом сценарии — беседа появится в списке и сохранится при перезагрузке.',
                'Your past dialogues and monologues will be saved here. Send your first turn in any scenario to save the session across reloads.',
              )}
            </div>
          ) : (
            speakingHistory.map((dlg) => {
              const isLoaded = activeDialogueId === dlg.id;
              return (
                <div
                  key={dlg.id}
                  className={`p-3 rounded-lg border transition-colors ${
                    isLoaded
                      ? 'bg-[#EFF6FF] dark:bg-[#1E3A8A]/40 border-[#BFDBFE] dark:border-[#1E3A8A]'
                      : 'bg-[#F8FAFC] dark:bg-[#0B1120] border-[#E2E8F0] dark:border-[#1E293B] hover:border-[#CBD5E1] dark:hover:border-[#334155]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => handleLoadDialogueFromHistory(dlg)}
                      className="flex-1 text-left cursor-pointer min-w-0"
                    >
                      <div className="text-[11px] font-mono text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                        {new Date(dlg.updatedAt).toLocaleDateString(lang === 'en' ? 'en-US' : 'ru-RU')} · {dlg.lastCefr} · {dlg.lastScore}%
                      </div>
                      <div className="text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mt-0.5 truncate">
                        {lang === 'en' ? dlg.scenarioTitleEn : dlg.scenarioTitleRu}
                      </div>
                      <div className="text-[11px] text-[#475569] dark:text-[#94A3B8] mt-0.5 truncate">
                        {pick('Реплик:', 'Turns:')} {Math.ceil(dlg.turnCount / 2)} ·{' '}
                        {dlg.turns.find((t) => t.role === 'user')?.text || ''}
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (activeDialogueId === dlg.id) setActiveDialogueId(null);
                        deleteSpeakingDialogue(dlg.id);
                      }}
                      aria-label={pick('Удалить диалог из истории', 'Delete dialogue from history')}
                      className="p-1.5 text-[#64748B] dark:text-[#94A3B8] hover:text-[#DC2626] dark:hover:text-[#F87171] rounded-md hover:bg-white dark:hover:bg-[#1E293B] transition-colors shrink-0 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );

  const isListenTtsActive =
    activeSpeechClipId === `listen-${activeListen.id}` && audioPlayback.status !== 'idle';

  return (
    <div className="space-y-8">
      {/* Header & Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#0F172A] dark:text-[#F1F5F9]">
            {pick('Аудирование и разговорная практика', 'Listening & AI Speaking Studio')}
          </h1>
          <p className="text-sm text-[#475569] dark:text-[#94A3B8] mt-1">
            {pick(
              'Живой синтез диалогов, диктанты, запись голоса, подсказки тем и сохраняемая история переписок',
              'Live dialogue synthesis, listening dictation, voice recording, starter ideas, and persistent conversation history',
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <FocusModeButton
            focusMode={focusMode}
            onToggle={toggleFocusMode}
            label={
              focusMode
                ? pick('Показать список', 'Show list')
                : pick('Режим фокуса', 'Focus mode')
            }
          />

          <div className="flex items-center gap-1 p-1 bg-[#F1F5F9] dark:bg-[#111827] border border-transparent dark:border-[#1E293B] rounded-lg">
            <button
              onClick={() => {
                setStudioTab('listening');
                onTabChange?.('listening');
              }}
              className={`px-4 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                studioTab === 'listening'
                  ? 'bg-white dark:bg-[#1E293B] text-[#0F172A] dark:text-[#F1F5F9] shadow-sm font-semibold'
                  : 'text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
              }`}
            >
              {pick(`Аудирование (${LISTENING_SCENARIOS.length})`, `Listening (${LISTENING_SCENARIOS.length})`)}
            </button>
            <button
              onClick={() => {
                setStudioTab('speaking');
                onTabChange?.('speaking');
              }}
              className={`px-4 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                studioTab === 'speaking'
                  ? 'bg-white dark:bg-[#1E293B] text-[#0F172A] dark:text-[#F1F5F9] shadow-sm font-semibold'
                  : 'text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
              }`}
            >
              {pick(`Разговор с AI (${SPEAKING_SCENARIOS.length})`, `AI Speaking (${SPEAKING_SCENARIOS.length})`)}
            </button>
          </div>
        </div>
      </div>

      {/* Slide-over Drawer when in Focus Mode */}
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
                  {studioTab === 'listening'
                    ? pick('Сценарии аудирования', 'Listening scenarios')
                    : pick('Сценарии и история', 'Scenarios & history')}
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
              {studioTab === 'listening' ? renderListeningSidebarContent() : renderSpeakingSidebarContent()}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence mode="wait">
        {/* TAB 1: LISTENING STUDIO */}
        {studioTab === 'listening' ? (
          <motion.div
            key="listening-tab"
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
              <aside className="lg:col-span-4 space-y-4">
                {renderListeningSidebarContent()}
              </aside>
            )}

            {/* Listening Stage */}
            <div className={`${focusMode ? '' : 'lg:col-span-8'} bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] rounded-xl p-6 sm:p-8 space-y-6`}>
              {focusMode && (
                <div className="flex items-center justify-between pb-3 border-b border-[#E2E8F0] dark:border-[#1E293B]">
                  <button
                    type="button"
                    onClick={() => setDrawerOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#1D4ED8] dark:text-[#60A5FA] bg-[#EFF6FF] dark:bg-[#1E3A8A]/40 rounded-lg cursor-pointer"
                  >
                    <PanelLeftOpen className="w-3.5 h-3.5" />
                    {pick('Сменить сценарий', 'Switch scenario')}
                  </button>
                  <span className="text-xs font-mono text-[#64748B] dark:text-[#94A3B8]">
                    {pick('Режим фокуса', 'Focus mode')}
                  </span>
                </div>
              )}

              <div className="space-y-1">
                <div className="text-xs font-mono text-[#64748B] dark:text-[#94A3B8]">
                  {activeListen.level} · {activeListen.topicTag} · {activeListen.durationHint}
                </div>
                <h2 className="text-2xl font-bold en-prose text-[#0F172A] dark:text-[#F1F5F9]">
                  {activeListen.titleEn}
                </h2>
                {lang === 'ru' && (
                  <p className="text-sm text-[#475569] dark:text-[#94A3B8]">{activeListen.contextRu}</p>
                )}
              </div>

              {/* Audio Player Controls */}
              <div className="p-5 bg-[#F8FAFC] dark:bg-[#0B1120] border border-[#E2E8F0] dark:border-[#1E293B] rounded-xl space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={handleGenerateAudio}
                      title={
                        ttsLoading
                          ? pick('Нажмите ещё раз, чтобы отменить генерацию', 'Click again to cancel synthesis')
                          : undefined
                      }
                      className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        ttsLoading
                          ? 'bg-[#1E40AF] dark:bg-[#2563EB] hover:bg-[#DC2626] dark:hover:bg-[#DC2626]'
                          : 'bg-[#1D4ED8] dark:bg-[#3B82F6] hover:bg-[#1E40AF] dark:hover:bg-[#2563EB]'
                      }`}
                    >
                      {ttsLoading ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          {pick('Синтез AI · Отменить', 'Synthesizing · Cancel')}
                        </>
                      ) : (
                        <>
                          <Play className="w-4 h-4 fill-current" />
                          {audioUrls[activeListen.id]
                            ? pick('Аудиозапись AI', 'Play AI audio')
                            : pick('Создать живое аудио', 'Generate AI audio')}
                        </>
                      )}
                    </button>

                    {/* Icon-only quick browser voice + pause/stop inside fixed-width slot */}
                    <div className="inline-flex items-center gap-1.5 min-w-[122px]">
                      <TooltipIconButton
                        onClick={handleBrowserListenFallback}
                        tooltip={
                          isListenTtsActive
                            ? audioPlayback.status === 'playing'
                              ? pick('Пауза', 'Pause')
                              : pick('Дальше', 'Resume')
                            : pick('Слушать', 'Play')
                        }
                        variant={isListenTtsActive ? 'primary' : 'neutral'}
                      >
                        {isListenTtsActive ? (
                          audioPlayback.status === 'playing' ? (
                            <Pause className="w-4 h-4" />
                          ) : (
                            <Play className="w-4 h-4 fill-current" />
                          )
                        ) : (
                          <Volume2 className="w-4 h-4" />
                        )}
                      </TooltipIconButton>

                      <div className="w-[78px] flex items-center gap-1.5">
                        {audioPlayback.status !== 'idle' && (
                          <>
                            {!isListenTtsActive && (
                              <TooltipIconButton
                                onClick={togglePauseAudioPlayback}
                                tooltip={
                                  audioPlayback.status === 'playing'
                                    ? pick('Пауза', 'Pause')
                                    : pick('Дальше', 'Resume')
                                }
                              >
                                {audioPlayback.status === 'playing' ? (
                                  <Pause className="w-4 h-4" />
                                ) : (
                                  <Play className="w-4 h-4 fill-current" />
                                )}
                              </TooltipIconButton>
                            )}
                            <TooltipIconButton
                              onClick={handleStopClip}
                              tooltip={pick('Стоп', 'Stop')}
                              variant="danger"
                            >
                              <Square className="w-3.5 h-3.5 fill-current" />
                            </TooltipIconButton>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 p-1 bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] rounded-lg">
                    {[0.85, 1.0, 1.15].map((spd) => (
                      <button
                        key={spd}
                        onClick={() => {
                          setPlaybackRate(spd);
                          if (audioRef.current) audioRef.current.playbackRate = spd;
                          setAudioPlaybackRate(spd);
                        }}
                        className={`px-2.5 py-1 text-xs font-mono rounded transition-colors cursor-pointer ${
                          playbackRate === spd
                            ? 'bg-[#1D4ED8] dark:bg-[#3B82F6] text-white'
                            : 'text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
                        }`}
                      >
                        {spd}x
                      </button>
                    ))}
                  </div>
                </div>

                {audioUrls[activeListen.id] && (
                  <audio
                    ref={audioRef}
                    controls
                    autoPlay
                    src={audioUrls[activeListen.id]}
                    onPlay={(e) => {
                      e.currentTarget.playbackRate = playbackRate;
                      attachHtmlAudioPlayback(e.currentTarget, activeListen.titleEn, {
                        showProgress: true,
                      });
                    }}
                    onPause={(e) => {
                      if (!e.currentTarget.ended) {
                        syncHtmlAudioState(e.currentTarget, 'paused', activeListen.titleEn);
                      }
                    }}
                    onEnded={(e) => {
                      syncHtmlAudioState(e.currentTarget, 'idle', '');
                    }}
                    className="w-full"
                  />
                )}

                {ttsError && (
                  <div className="text-xs text-[#DC2626] dark:text-[#F87171] bg-[#FEF2F2] dark:bg-[#7F1D1D]/30 border border-[#FECACA] dark:border-[#991B1B] rounded-lg p-3">
                    {ttsError}
                  </div>
                )}

                <div className="flex items-center justify-between pt-1">
                  <button
                    onClick={() => setShowTranscript((s) => !s)}
                    className="text-xs font-semibold text-[#1D4ED8] dark:text-[#60A5FA] hover:underline cursor-pointer"
                  >
                    {showTranscript
                      ? pick('Скрыть транскрипт', 'Hide transcript')
                      : pick('Показать интерактивный транскрипт', 'Show interactive transcript')}
                  </button>
                  <span className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                    {pick('Нажмите на любое слово в тексте для перевода', 'Click any word in the transcript for a gloss')}
                  </span>
                </div>

                {showTranscript && (
                  <div className="p-4 bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] rounded-lg space-y-3">
                    {activeListen.lines.map((line, lIdx) => (
                      <div key={lIdx} className="text-sm leading-relaxed en-prose text-[#0F172A] dark:text-[#F1F5F9]">
                        <span className="font-mono text-xs font-semibold text-[#1D4ED8] dark:text-[#60A5FA] mr-2">
                          {line.speaker}:
                        </span>
                        {line.text.split(' ').map((token, tIdx) => (
                          <button
                            key={tIdx}
                            onClick={() => handleWordClick(token, line.text)}
                            className="hover:bg-[#EFF6FF] dark:hover:bg-[#1E3A8A]/50 hover:text-[#1D4ED8] dark:hover:text-[#93C5FD] rounded px-0.5 transition-colors inline cursor-pointer"
                          >
                            {token}{' '}
                          </button>
                        ))}
                      </div>
                    ))}
                  </div>
                )}

                {(wordPopupLoading || wordPopup) && (
                  <div className="p-4 bg-white dark:bg-[#111827] border border-[#1D4ED8]/30 dark:border-[#3B82F6]/40 rounded-lg space-y-2">
                    {wordPopupLoading ? (
                      <div className="text-xs text-[#475569] dark:text-[#94A3B8]">
                        {pick('Переводим слово в контексте...', 'Looking up word in context...')}
                      </div>
                    ) : (
                      wordPopup && (
                        <>
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-baseline gap-2.5 flex-wrap">
                              <span className="font-semibold en-prose text-[#0F172A] dark:text-[#F1F5F9]">
                                {wordPopup.word}
                              </span>
                              <span className="ipa-text text-sm text-[#334155] dark:text-[#CBD5E1]">
                                {wordPopup.ipa}
                              </span>
                              {wordPopup.translationRu && (
                                <span className="text-xs text-[#1D4ED8] dark:text-[#60A5FA] font-medium">
                                  {wordPopup.translationRu}
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <TooltipIconButton
                                size="sm"
                                variant="primary"
                                onClick={() =>
                                  speakWithBrowserTts(wordPopup.word, 0.95, wordPopup.word, {
                                    forceProgress: false,
                                  })
                                }
                                tooltip={pick('Слушать', 'Play')}
                              >
                                <Volume2 className="w-3.5 h-3.5" />
                              </TooltipIconButton>
                              {(() => {
                                const isPopupWordSaved = savedWordSet.has(
                                  wordPopup.word.trim().toLowerCase(),
                                );
                                return (
                                  <button
                                    type="button"
                                    disabled={isPopupWordSaved}
                                    onClick={handleSaveWordPopup}
                                    className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-md transition-colors ${
                                      isPopupWordSaved
                                        ? 'bg-[#ECFDF5] dark:bg-[#064E3B]/45 text-[#059669] dark:text-[#34D399] border border-[#A7F3D0] dark:border-[#047857]'
                                        : 'text-white bg-[#059669] hover:bg-[#047857] cursor-pointer'
                                    }`}
                                  >
                                    {isPopupWordSaved ? (
                                      <>
                                        <Check className="w-3 h-3" /> {pick('Добавлено', 'Saved')}
                                      </>
                                    ) : (
                                      <>
                                        <Plus className="w-3 h-3" /> {pick('В карточки', 'Save card')}
                                      </>
                                    )}
                                  </button>
                                );
                              })()}
                              <button
                                onClick={() => setWordPopup(null)}
                                aria-label={pick('Закрыть', 'Close')}
                                className="p-1 text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] cursor-pointer"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                          <p className="text-xs text-[#475569] dark:text-[#CBD5E1]">{wordPopup.definitionEn}</p>
                          {wordSavedNotice && (
                            <div className="text-xs text-[#059669] dark:text-[#34D399]">{wordSavedNotice}</div>
                          )}
                        </>
                      )
                    )}
                  </div>
                )}
              </div>

              {/* Comprehension + Dictation */}
              <div className="space-y-6">
                <div className="space-y-4">
                  <h3 className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                    {pick('1. Понимание смысла', '1. Listening Comprehension')}
                  </h3>
                  {activeListen.questions.map((q, idx) => (
                    <div key={q.id} className="space-y-2">
                      <p className="text-sm en-prose text-[#0F172A] dark:text-[#F1F5F9]">
                        {idx + 1}. {q.question}
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {q.options.map((opt, oIdx) => {
                          const chosen = quizAnswers[q.id] === oIdx;
                          const isRight = listenChecked && oIdx === q.answerIndex;
                          const isWrong = listenChecked && chosen && oIdx !== q.answerIndex;
                          return (
                            <button
                              key={oIdx}
                              onClick={() =>
                                !listenChecked && setQuizAnswers((p) => ({ ...p, [q.id]: oIdx }))
                              }
                              className={`p-3 text-left text-xs rounded-lg border transition-colors cursor-pointer ${
                                isRight
                                  ? 'bg-[#ECFDF5] dark:bg-[#064E3B]/45 border-[#059669] text-[#059669] dark:text-[#34D399] font-medium'
                                  : isWrong
                                    ? 'bg-[#FEF2F2] dark:bg-[#7F1D1D]/40 border-[#DC2626] text-[#DC2626] dark:text-[#F87171]'
                                    : chosen
                                      ? 'bg-[#EFF6FF] dark:bg-[#1E3A8A]/45 border-[#1D4ED8] dark:border-[#3B82F6] text-[#1D4ED8] dark:text-[#60A5FA] font-medium'
                                      : 'bg-[#F8FAFC] dark:bg-[#0B1120] border-[#E2E8F0] dark:border-[#1E293B] text-[#334155] dark:text-[#CBD5E1]'
                              }`}
                            >
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                      {listenChecked && lang === 'ru' && (
                        <p className="text-xs text-[#475569] dark:text-[#94A3B8]">{q.explanationRu}</p>
                      )}
                    </div>
                  ))}
                </div>

                <div className="space-y-3 pt-4 border-t border-[#E2E8F0] dark:border-[#1E293B]">
                  <h3 className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                    {pick(
                      '2. Диктант на слух (впишите услышанные слова B2)',
                      '2. Listening Dictation (fill in the B2 phrases you heard)',
                    )}
                  </h3>
                  {activeListen.dictationGaps.map((g) => {
                    const userVal = (gapAnswers[g.id] || '').trim().toLowerCase();
                    const correct = userVal === g.answer.toLowerCase();
                    return (
                      <div key={g.id} className="p-3.5 bg-[#F8FAFC] dark:bg-[#0B1120] border border-[#E2E8F0] dark:border-[#1E293B] rounded-lg space-y-2">
                        <div className="text-sm en-prose text-[#0F172A] dark:text-[#F1F5F9]">
                          {g.sentenceWithBlank}
                        </div>
                        <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                          <input
                            type="text"
                            disabled={listenChecked}
                            value={gapAnswers[g.id] || ''}
                            onChange={(e) =>
                              setGapAnswers((p) => ({ ...p, [g.id]: e.target.value }))
                            }
                            placeholder={
                              lang === 'en'
                                ? 'Type the missing B2 word or phrase...'
                                : `Подсказка: ${g.hintRu}`
                            }
                            className="flex-1 px-3 py-2 text-xs bg-white dark:bg-[#111827] text-[#0F172A] dark:text-[#F1F5F9] border border-[#E2E8F0] dark:border-[#334155] rounded-md focus:outline-none focus:border-[#1D4ED8] dark:focus:border-[#3B82F6]"
                          />
                          {listenChecked && (
                            <span
                              className={`text-xs font-mono font-medium ${
                                correct ? 'text-[#059669] dark:text-[#34D399]' : 'text-[#DC2626] dark:text-[#F87171]'
                              }`}
                            >
                              {correct
                                ? pick('Верно', 'Correct')
                                : pick(`Ответ: ${g.answer}`, `Answer: ${g.answer}`)}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                <button
                  onClick={handleCheckListening}
                  disabled={listenChecked}
                  className="px-5 py-2.5 text-sm font-semibold text-white bg-[#1D4ED8] dark:bg-[#3B82F6] hover:bg-[#1E40AF] dark:hover:bg-[#2563EB] disabled:opacity-50 rounded-lg transition-colors cursor-pointer"
                >
                  {listenChecked
                    ? pick('Результаты сохранены', 'Results saved')
                    : pick('Проверить ответы', 'Check answers')}
                </button>
              </div>
            </div>
          </motion.div>
        ) : (
          /* TAB 2: SPEAKING LAB */
          <motion.div
            key="speaking-tab"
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
              <aside className="lg:col-span-4">{renderSpeakingSidebarContent()}</aside>
            )}

            {/* Right Panel: Active Speaking Workspace */}
            <div className={`${focusMode ? '' : 'lg:col-span-8'} bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] rounded-xl p-6 sm:p-8 space-y-6`}>
              {focusMode && (
                <div className="flex items-center justify-between pb-3 border-b border-[#E2E8F0] dark:border-[#1E293B]">
                  <button
                    type="button"
                    onClick={() => setDrawerOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#1D4ED8] dark:text-[#60A5FA] bg-[#EFF6FF] dark:bg-[#1E3A8A]/40 rounded-lg cursor-pointer"
                  >
                    <PanelLeftOpen className="w-3.5 h-3.5" />
                    {pick('Сценарии и история', 'Scenarios & history')}
                  </button>
                  <span className="text-xs font-mono text-[#64748B] dark:text-[#94A3B8]">
                    {pick('Режим фокуса', 'Focus mode')}
                  </span>
                </div>
              )}

              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-[#E2E8F0] dark:border-[#1E293B]">
                <div className="space-y-1.5">
                  <div className="text-xs font-mono text-[#64748B] dark:text-[#94A3B8]">
                    {activeSpeak.level} · {activeSpeak.category}
                    {activeDialogueId && pick(' · Сохранённая беседа', ' · Saved thread')}
                  </div>
                  <h2 className="text-2xl font-bold en-prose text-[#0F172A] dark:text-[#F1F5F9]">
                    {activeSpeak.titleEn}
                  </h2>
                  {lang === 'ru' && (
                    <p className="text-sm text-[#475569] dark:text-[#94A3B8]">{activeSpeak.contextRu}</p>
                  )}
                  <div className="text-xs text-[#475569] dark:text-[#94A3B8] pt-1">
                    <span className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                      {pick('Опорные слова B2: ', 'Target B2 phrases: ')}
                    </span>
                    <span className="en-prose">{activeSpeak.usefulVocabulary.join(' · ')}</span>
                  </div>
                </div>

                {turns.length > 0 && (
                  <button
                    type="button"
                    onClick={handleStartFreshDialogue}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#1D4ED8] dark:text-[#60A5FA] bg-[#EFF6FF] dark:bg-[#1E3A8A]/45 hover:bg-[#DBEAFE] dark:hover:bg-[#1E3A8A]/70 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <MessageSquarePlus className="w-3.5 h-3.5" />
                    {pick('Новый диалог', 'New dialogue')}
                  </button>
                )}
              </div>

              {/* Starter Ideas & Ready Openers */}
              <div className="p-4 bg-[#F8FAFC] dark:bg-[#0B1120] border border-[#E2E8F0] dark:border-[#1E293B] rounded-xl space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setShowStarterIdeas((v) => !v)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] cursor-pointer"
                  >
                    <Lightbulb className="w-4 h-4 text-[#D97706] dark:text-[#FBBF24]" />
                    {pick('Идеи, о чём рассказать и с чего начать', 'Talking points & starter openers')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowStarterIdeas((v) => !v)}
                    className="text-[11px] font-medium text-[#1D4ED8] dark:text-[#60A5FA] hover:underline cursor-pointer"
                  >
                    {showStarterIdeas ? pick('Свернуть', 'Collapse') : pick('Показать', 'Show')}
                  </button>
                </div>

                {showStarterIdeas && (
                  <div className="space-y-3 pt-1">
                    {lang === 'ru' && (
                      <div className="grid grid-cols-1 gap-1.5">
                        {activeSpeak.starterIdeasRu.map((idea, idx) => (
                          <div key={idx} className="text-xs text-[#475569] dark:text-[#CBD5E1] flex items-start gap-2">
                            <span className="font-mono text-[#1D4ED8] dark:text-[#60A5FA] shrink-0">
                              0{idx + 1}.
                            </span>
                            <span>{idea}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className={`space-y-1.5 ${lang === 'ru' ? 'pt-2 border-t border-[#E2E8F0] dark:border-[#1E293B]' : ''}`}>
                      <div className="text-[11px] font-medium text-[#64748B] dark:text-[#94A3B8]">
                        {pick(
                          'Нажмите на стартовую фразу, чтобы подставить её в ответ:',
                          'Click an opener to insert it into your reply:',
                        )}
                      </div>
                      <div className="flex flex-col gap-1.5">
                        {activeSpeak.sampleOpenersEn.map((opener, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() =>
                              setSpeakInput((prev) =>
                                prev.trim() ? `${prev.trim()} ${opener}` : opener,
                              )
                            }
                            className="text-left px-3 py-2 text-xs en-prose bg-white dark:bg-[#111827] text-[#0F172A] dark:text-[#F1F5F9] hover:bg-[#EFF6FF] dark:hover:bg-[#1E3A8A]/45 border border-[#E2E8F0] dark:border-[#1E293B] hover:border-[#1D4ED8] dark:hover:border-[#3B82F6] rounded-lg transition-colors cursor-pointer"
                          >
                            “{opener}”
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Dialogue Thread */}
              <div className="space-y-4">
                <div className="p-4 bg-[#F8FAFC] dark:bg-[#0B1120] border border-[#E2E8F0] dark:border-[#1E293B] rounded-xl space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-mono font-semibold text-[#1D4ED8] dark:text-[#60A5FA]">
                      {pick('AI-собеседник (старт)', 'AI Partner (opening prompt)')}
                    </span>
                    <div className="w-[84px] flex items-center justify-end gap-1.5 shrink-0">
                      <TooltipIconButton
                        size="sm"
                        variant={
                          activeSpeechClipId === 'opening-prompt' && audioPlayback.status !== 'idle'
                            ? 'primary'
                            : 'ghost'
                        }
                        onClick={() =>
                          handleSpeakClip(
                            'opening-prompt',
                            activeSpeak.openingPromptEn,
                            activeSpeak.titleEn,
                          )
                        }
                        tooltip={
                          activeSpeechClipId === 'opening-prompt' && audioPlayback.status !== 'idle'
                            ? audioPlayback.status === 'playing'
                              ? pick('Пауза', 'Pause')
                              : pick('Дальше', 'Resume')
                            : pick('Слушать', 'Play')
                        }
                      >
                        {activeSpeechClipId === 'opening-prompt' && audioPlayback.status !== 'idle' ? (
                          audioPlayback.status === 'playing' ? (
                            <Pause className="w-3.5 h-3.5" />
                          ) : (
                            <Play className="w-3.5 h-3.5 fill-current" />
                          )
                        ) : (
                          <Volume2 className="w-3.5 h-3.5" />
                        )}
                      </TooltipIconButton>

                      {activeSpeechClipId === 'opening-prompt' && audioPlayback.status !== 'idle' && (
                        <TooltipIconButton
                          size="sm"
                          variant="danger"
                          onClick={handleStopClip}
                          tooltip={pick('Стоп', 'Stop')}
                        >
                          <Square className="w-3 h-3 fill-current" />
                        </TooltipIconButton>
                      )}
                    </div>
                  </div>
                  <p className="text-sm en-prose text-[#0F172A] dark:text-[#F1F5F9] leading-relaxed">
                    {activeSpeak.openingPromptEn}
                  </p>
                </div>

                {turns.map((turn, idx) => {
                  const clipId = `turn-${idx}`;
                  const isClipActive =
                    activeSpeechClipId === clipId && audioPlayback.status !== 'idle';
                  return (
                    <motion.div
                      key={idx}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.16 }}
                      className="space-y-3"
                    >
                      <div
                        className={`p-4 rounded-xl border ${
                          turn.role === 'user'
                            ? 'bg-[#EFF6FF]/60 dark:bg-[#1E3A8A]/30 border-[#BFDBFE] dark:border-[#1E3A8A] ml-6'
                            : 'bg-[#F8FAFC] dark:bg-[#0B1120] border-[#E2E8F0] dark:border-[#1E293B] mr-6'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className="text-xs font-mono font-semibold text-[#475569] dark:text-[#94A3B8]">
                            {turn.role === 'user'
                              ? pick('Ваш ответ', 'Your turn')
                              : pick('AI-собеседник', 'AI Partner')}
                          </span>
                          {turn.role === 'assistant' && (
                            <div className="w-[84px] flex items-center justify-end gap-1.5 shrink-0">
                              <TooltipIconButton
                                size="sm"
                                variant={isClipActive ? 'primary' : 'ghost'}
                                onClick={() =>
                                  handleSpeakClip(
                                    clipId,
                                    turn.text,
                                    pick('Ответ AI-репетитора', 'AI Tutor Reply'),
                                  )
                                }
                                tooltip={
                                  isClipActive
                                    ? audioPlayback.status === 'playing'
                                      ? pick('Пауза', 'Pause')
                                      : pick('Дальше', 'Resume')
                                    : pick('Слушать', 'Play')
                                }
                              >
                                {isClipActive ? (
                                  audioPlayback.status === 'playing' ? (
                                    <Pause className="w-3.5 h-3.5" />
                                  ) : (
                                    <Play className="w-3.5 h-3.5 fill-current" />
                                  )
                                ) : (
                                  <Volume2 className="w-3.5 h-3.5" />
                                )}
                              </TooltipIconButton>

                              {isClipActive && (
                                <TooltipIconButton
                                  size="sm"
                                  variant="danger"
                                  onClick={handleStopClip}
                                  tooltip={pick('Стоп', 'Stop')}
                                >
                                  <Square className="w-3 h-3 fill-current" />
                                </TooltipIconButton>
                              )}
                            </div>
                          )}
                        </div>
                        <p className="text-sm en-prose text-[#0F172A] dark:text-[#F1F5F9] leading-relaxed">
                          {turn.text}
                        </p>
                      </div>

                      {turn.feedback && (
                        <div className="p-5 bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] rounded-xl space-y-3">
                          <div className="flex items-center justify-between gap-3">
                            <span className="text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                              {pick('Разбор репетитора (CEFR)', 'Tutor Feedback (CEFR)')}
                            </span>
                            <span className="font-mono text-xs font-semibold text-[#1D4ED8] dark:text-[#60A5FA] tabular-nums">
                              {pick('Уровень:', 'Level:')} {turn.feedback.cefrEstimate} · {turn.feedback.score}/100
                            </span>
                          </div>

                          <p className="text-xs text-[#475569] dark:text-[#CBD5E1] leading-relaxed">
                            {turn.feedback.grammarFeedbackRu}
                          </p>

                          {turn.feedback.corrections.length > 0 && (
                            <div className="space-y-1.5 pt-1">
                              {turn.feedback.corrections.map((c, cIdx) => (
                                <div key={cIdx} className="text-xs p-2.5 bg-[#F8FAFC] dark:bg-[#0B1120] rounded-lg">
                                  <span className="line-through text-[#DC2626] dark:text-[#F87171] mr-2">
                                    {c.original}
                                  </span>
                                  <span className="font-semibold text-[#059669] dark:text-[#34D399]">
                                    → {c.corrected}
                                  </span>
                                  <div className="text-[#475569] dark:text-[#94A3B8] mt-0.5">{c.reasonRu}</div>
                                </div>
                              ))}
                            </div>
                          )}

                          <div className="p-3 bg-[#EFF6FF]/50 dark:bg-[#1E3A8A]/25 border border-[#DBEAFE] dark:border-[#1E3A8A] rounded-lg text-xs">
                            <span className="font-semibold text-[#1D4ED8] dark:text-[#60A5FA]">
                              {pick('Как сказать на уровне B2: ', 'Natural B2 phrasing: ')}
                            </span>
                            <span className="en-prose text-[#0F172A] dark:text-[#F1F5F9]">
                              “{turn.feedback.nativeB2Upgrade}”
                            </span>
                          </div>

                          {turn.feedback.suggestedVocab.length > 0 && (
                            <div className="flex flex-wrap gap-2 pt-1">
                              {turn.feedback.suggestedVocab.map((sv) => {
                                const saved =
                                  Boolean(savedVocabWords[sv.word]) ||
                                  savedWordSet.has(sv.word.trim().toLowerCase());
                                return (
                                  <button
                                    key={sv.word}
                                    type="button"
                                    disabled={saved}
                                    onClick={async () => {
                                      if (saved) return;
                                      await addCustomCard({
                                        deckId: 'custom',
                                        word: sv.word,
                                        ipa: sv.ipa,
                                        partOfSpeech: 'phrase',
                                        level: 'B2',
                                        translationRu: sv.translationRu,
                                        definitionEn: sv.example,
                                        exampleEn: sv.example,
                                        exampleRu: '',
                                        collocations: [],
                                      });
                                      setSavedVocabWords((p) => ({ ...p, [sv.word]: true }));
                                    }}
                                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs rounded-md border transition-colors ${
                                      saved
                                        ? 'bg-[#ECFDF5] dark:bg-[#064E3B]/45 border-[#A7F3D0] dark:border-[#047857] text-[#059669] dark:text-[#34D399]'
                                        : 'bg-[#F1F5F9] dark:bg-[#1E293B] border-transparent hover:bg-[#E2E8F0] dark:hover:bg-[#334155] text-[#0F172A] dark:text-[#F1F5F9] cursor-pointer'
                                    }`}
                                  >
                                    {saved ? (
                                      <CheckCircle2 className="w-3 h-3 shrink-0" />
                                    ) : (
                                      <Plus className="w-3 h-3 text-[#1D4ED8] dark:text-[#60A5FA] shrink-0" />
                                    )}
                                    <span className="font-semibold">{sv.word}</span>
                                    {sv.translationRu ? ` — ${sv.translationRu}` : ''}
                                    {saved && (
                                      <span className="text-[11px] font-medium opacity-85">
                                        · {pick('Добавлено', 'Saved')}
                                      </span>
                                    )}
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      )}
                    </motion.div>
                  );
                })}
              </div>

              {speakError && (
                <div className="p-3 bg-[#FEF2F2] dark:bg-[#7F1D1D]/30 border border-[#FECACA] dark:border-[#991B1B] rounded-lg text-xs text-[#DC2626] dark:text-[#F87171]">
                  {speakError}
                </div>
              )}

              {/* Input & Microphone Controls */}
              <form onSubmit={handleSendSpeakingTurn} className="space-y-3 pt-2 border-t border-[#E2E8F0] dark:border-[#1E293B]">
                <textarea
                  rows={3}
                  value={speakInput}
                  onChange={(e) => setSpeakInput(e.target.value)}
                  placeholder={pick(
                    'Нажмите «Записать голос» и говорите по-английски, либо выберите идею выше / наберите ответ здесь...',
                    'Click "Record voice" and speak in English, pick an opener above, or type your answer here...',
                  )}
                  className="w-full px-4 py-3 text-sm en-prose bg-[#F8FAFC] dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] border border-[#E2E8F0] dark:border-[#334155] rounded-lg focus:outline-none focus:border-[#1D4ED8] dark:focus:border-[#3B82F6]"
                />
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    {!isRecording ? (
                      <button
                        type="button"
                        onClick={startRecording}
                        disabled={transcribing}
                        className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] bg-[#F1F5F9] dark:bg-[#1E293B] hover:bg-[#E2E8F0] dark:hover:bg-[#334155] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Mic className="w-4 h-4 text-[#DC2626] dark:text-[#F87171]" />
                        {transcribing
                          ? pick('Расшифровываем аудио...', 'Transcribing audio...')
                          : pick('Записать голос', 'Record voice')}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={stopRecording}
                        className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#DC2626] hover:bg-[#B91C1C] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Square className="w-3.5 h-3.5" />
                        {pick('Остановить запись', 'Stop recording')}
                      </button>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={!speakInput.trim() || speakLoading}
                    className="inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-[#1D4ED8] dark:bg-[#3B82F6] hover:bg-[#1E40AF] dark:hover:bg-[#2563EB] disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {speakLoading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        {pick('Проверяем речь...', 'Evaluating speech...')}
                      </>
                    ) : (
                      <>
                        <Send className="w-4 h-4" />
                        {pick('Отправить на оценку B2', 'Submit for B2 feedback')}
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
