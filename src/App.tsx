/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React, { useState } from 'react';
import { flushSync } from 'react-dom';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { LogOut, Moon, Sun, UserCheck } from 'lucide-react';
import { StudyProvider, useStudy } from './context/StudyContext';
import { usePreferences } from './context/PreferencesContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { DashboardView, AppSection, NavigationTarget } from './components/DashboardView';
import { VocabularyStudio } from './components/VocabularyStudio';
import { GrammarStudio } from './components/GrammarStudio';
import { AudioSpeakingStudio } from './components/AudioSpeakingStudio';
import { ReadingWritingStudio } from './components/ReadingWritingStudio';
import { GlobalAudioBar } from './components/GlobalAudioBar';
import { readNavState, patchNavState } from './lib/navStorage';

function StudioShell() {
  const { user, cloudLoading, syncError, signInWithGoogle, signOutUser } = useStudy();
  const { theme, toggleTheme, lang, setLang, pick } = usePreferences();

  const [section, setSection] = useState<AppSection>(() => readNavState().section);
  const [audioSubTab, setAudioSubTab] = useState<'listening' | 'speaking'>(
    () => readNavState().audioSubTab,
  );
  const [readSubTab, setReadSubTab] = useState<'reading' | 'writing'>(
    () => readNavState().readSubTab,
  );
  const [navTarget, setNavTarget] = useState<NavigationTarget>({});
  const [authMenuOpen, setAuthMenuOpen] = useState(false);

  const handleNavigate = (next: AppSection, subTab?: string, target?: NavigationTarget) => {
    setSection(next);
    setNavTarget(target || {});

    const patch: Parameters<typeof patchNavState>[0] = { section: next };

    if (next === 'audio-speaking') {
      const nextAudioSub =
        subTab === 'listening' || subTab === 'speaking' ? subTab : audioSubTab;
      if (subTab === 'listening' || subTab === 'speaking') {
        setAudioSubTab(subTab);
        patch.audioSubTab = subTab;
      }
      if (target?.targetId) {
        if (nextAudioSub === 'speaking') {
          patch.speakId = target.targetId;
        } else {
          patch.listenId = target.targetId;
        }
      }
    }

    if (next === 'reading-writing') {
      const nextReadSub =
        subTab === 'reading' || subTab === 'writing' ? subTab : readSubTab;
      if (subTab === 'reading' || subTab === 'writing') {
        setReadSubTab(subTab);
        patch.readSubTab = subTab;
      }
      if (target?.targetId) {
        if (nextReadSub === 'writing') {
          patch.writingTaskId = target.targetId;
        } else {
          patch.articleId = target.targetId;
        }
      }
    }

    if (next === 'vocabulary' && target?.deckId) {
      patch.vocabDeckId = target.deckId;
      patch.vocabTab = 'review';
    }

    if (next === 'grammar' && target?.moduleId) {
      patch.grammarModuleId = target.moduleId;
    }

    patchNavState(patch);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navItems: Array<{ id: AppSection; label: string }> = [
    { id: 'dashboard', label: pick('Обзор', 'Overview') },
    { id: 'vocabulary', label: pick('Словарь', 'Vocabulary') },
    { id: 'grammar', label: pick('Грамматика', 'Grammar') },
    { id: 'audio-speaking', label: pick('Речь и Аудио', 'Speaking & Audio') },
    { id: 'reading-writing', label: pick('Чтение и Письмо', 'Reading & Writing') },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] transition-colors duration-200">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 bg-white/95 dark:bg-[#111827]/95 backdrop-blur border-b border-[#E2E8F0] dark:border-[#1E293B] transition-colors duration-200">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 sm:gap-8">
          {/* Zone 1: Single-line Wordmark */}
          <button
            onClick={() => handleNavigate('dashboard')}
            className="font-brand text-xl font-semibold tracking-tight text-[#0F172A] dark:text-[#F8FAFC] whitespace-nowrap shrink-0 cursor-pointer"
          >
            LexisBridge
          </button>

          {/* Zone 2: 5 concise single-line nav links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
            {navItems.map((item) => {
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleNavigate(item.id)}
                  className={`relative py-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'text-[#1D4ED8] dark:text-[#60A5FA] font-semibold'
                      : 'text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
                  }`}
                >
                  {item.label}
                  {active && (
                    <motion.span
                      layoutId="nav-underline"
                      transition={{ duration: 0.18, ease: 'easeOut' }}
                      className="absolute left-0 right-0 bottom-0 h-0.5 bg-[#1D4ED8] dark:bg-[#3B82F6] rounded-full"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Language + Theme + Primary Account Action */}
          <div className="flex items-center gap-2 shrink-0">
            <div
              className="flex items-center p-0.5 bg-[#F1F5F9] dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#334155] rounded-lg"
              role="group"
              aria-label={pick('Язык интерфейса', 'Interface language')}
            >
              <button
                type="button"
                onClick={() => setLang('ru')}
                className={`px-2 py-1 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  lang === 'ru'
                    ? 'bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F8FAFC] shadow-xs'
                    : 'text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
                }`}
              >
                RU
              </button>
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`px-2 py-1 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  lang === 'en'
                    ? 'bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F8FAFC] shadow-xs'
                    : 'text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
                }`}
              >
                EN
              </button>
            </div>

            <motion.button
              type="button"
              whileTap={{ scale: 0.9 }}
              onClick={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const x = rect.left + rect.width / 2;
                const y = rect.top + rect.height / 2;
                const endRadius = Math.hypot(
                  Math.max(x, window.innerWidth - x),
                  Math.max(y, window.innerHeight - y),
                );
                const reducedMotion =
                  typeof window !== 'undefined' &&
                  window.matchMedia('(prefers-reduced-motion: reduce)').matches;
                const startVT = (
                  document as Document & {
                    startViewTransition?: (cb: () => void) => { finished: Promise<void> };
                  }
                ).startViewTransition;

                if (!reducedMotion && typeof startVT === 'function') {
                  document.documentElement.style.setProperty('--theme-x', `${x}px`);
                  document.documentElement.style.setProperty('--theme-y', `${y}px`);
                  document.documentElement.style.setProperty('--theme-r', `${endRadius}px`);
                  startVT.call(document, () => {
                    flushSync(() => {
                      toggleTheme();
                    });
                  });
                } else {
                  toggleTheme();
                }
              }}
              title={
                theme === 'dark'
                  ? pick('Включить светлую тему', 'Switch to light theme')
                  : pick('Включить тёмную тему', 'Switch to dark theme')
              }
              aria-label={
                theme === 'dark'
                  ? pick('Включить светлую тему', 'Switch to light theme')
                  : pick('Включить тёмную тему', 'Switch to dark theme')
              }
              className="w-8 h-8 inline-flex items-center justify-center rounded-lg bg-[#F1F5F9] dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#334155] text-[#475569] dark:text-[#CBD5E1] hover:text-[#0F172A] dark:hover:text-white transition-colors shrink-0 cursor-pointer overflow-hidden"
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={theme}
                  initial={{ rotate: -90, scale: 0.65, opacity: 0 }}
                  animate={{ rotate: 0, scale: 1, opacity: 1 }}
                  exit={{ rotate: 90, scale: 0.65, opacity: 0 }}
                  transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                  className="inline-flex items-center justify-center"
                >
                  {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                </motion.span>
              </AnimatePresence>
            </motion.button>

            <div className="relative shrink-0">
              {!user ? (
                <button
                  onClick={signInWithGoogle}
                  className="px-3.5 py-2 text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#3B82F6] dark:hover:bg-[#2563EB] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {pick('Войти с Google', 'Sign in')}
                </button>
              ) : (
                <div>
                  <button
                    onClick={() => setAuthMenuOpen((o) => !o)}
                    className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium text-[#0F172A] dark:text-[#F1F5F9] bg-[#F1F5F9] dark:bg-[#1E293B] border border-transparent dark:border-[#334155] hover:bg-[#E2E8F0] dark:hover:bg-[#334155] rounded-lg transition-colors whitespace-nowrap shrink-0 max-w-[155px] cursor-pointer"
                  >
                    <UserCheck className="w-3.5 h-3.5 text-[#059669] dark:text-[#34D399] shrink-0" />
                    <span className="truncate">{user.displayName || user.email}</span>
                  </button>
                  <AnimatePresence>
                    {authMenuOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: 6, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 4, scale: 0.98 }}
                        transition={{ duration: 0.14 }}
                        className="absolute right-0 mt-2 w-56 bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] rounded-xl p-3 shadow-sm space-y-2 z-50"
                      >
                        <div className="text-xs text-[#64748B] dark:text-[#94A3B8] truncate">
                          {user.email}
                        </div>
                        <div className="text-xs text-[#059669] dark:text-[#34D399]">
                          {cloudLoading
                            ? pick('Синхронизация...', 'Syncing...')
                            : pick('Облако Firebase подключено', 'Firebase cloud connected')}
                        </div>
                        <button
                          onClick={() => {
                            setAuthMenuOpen(false);
                            signOutUser();
                          }}
                          className="w-full inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium text-[#DC2626] dark:text-[#F87171] hover:bg-[#FEF2F2] dark:hover:bg-[#7F1D1D]/30 rounded-md transition-colors cursor-pointer"
                        >
                          <LogOut className="w-3.5 h-3.5" />
                          {pick('Выйти из аккаунта', 'Sign out')}
                        </button>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Mobile navigation row */}
        <div className="md:hidden border-t border-[#E2E8F0] dark:border-[#1E293B] px-4 py-2 flex items-center gap-4 overflow-x-auto">
          {navItems.map((item) => {
            const active = section === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleNavigate(item.id)}
                className={`text-xs font-medium whitespace-nowrap shrink-0 py-1 cursor-pointer ${
                  active
                    ? 'text-[#1D4ED8] dark:text-[#60A5FA] font-semibold'
                    : 'text-[#475569] dark:text-[#94A3B8]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </header>

      <main className="flex-1 max-w-[1280px] w-full mx-auto px-4 sm:px-6 py-8 sm:py-10 pb-24">
        {syncError && (
          <div className="mb-6 p-4 bg-[#FEF2F2] dark:bg-[#7F1D1D]/25 border border-[#FECACA] dark:border-[#991B1B] rounded-xl text-sm text-[#DC2626] dark:text-[#FCA5A5]">
            {syncError}
          </div>
        )}

        <AnimatePresence mode="wait">
          <motion.div
            key={section}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16, ease: 'easeOut' }}
          >
            {section === 'dashboard' && <DashboardView onNavigate={handleNavigate} />}
            {section === 'vocabulary' && <VocabularyStudio initialDeckId={navTarget.deckId} />}
            {section === 'grammar' && <GrammarStudio initialModuleId={navTarget.moduleId} />}
            {section === 'audio-speaking' && (
              <AudioSpeakingStudio
                key={navTarget.targetId || 'audio-speaking-studio'}
                initialTab={audioSubTab}
                initialTargetId={navTarget.targetId}
                onTabChange={(tab) => {
                  setAudioSubTab(tab);
                  patchNavState({ audioSubTab: tab });
                }}
              />
            )}
            {section === 'reading-writing' && (
              <ReadingWritingStudio
                key={navTarget.targetId || 'reading-writing-studio'}
                initialTab={readSubTab}
                initialTargetId={navTarget.targetId}
                onTabChange={(tab) => {
                  setReadSubTab(tab);
                  patchNavState({ readSubTab: tab });
                }}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      <GlobalAudioBar />

      <footer className="border-t border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#111827] transition-colors duration-200">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#64748B] dark:text-[#94A3B8]">
          <span>
            {pick(
              'LexisBridge B2 · Персональная программа перехода A2–B1 → B2',
              'LexisBridge B2 · Personal A2–B1 to Upper-Intermediate B2 Curriculum',
            )}
          </span>
          <span>
            {pick(
              'Словарь и прогресс синхронизируются с вашим профилем',
              'Vocabulary and progress sync automatically with your profile',
            )}
          </span>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ErrorBoundary>
        <StudyProvider>
          <StudioShell />
        </StudyProvider>
      </ErrorBoundary>
    </MotionConfig>
  );
}
