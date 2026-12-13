export type PersistedSection =
  | 'dashboard'
  | 'vocabulary'
  | 'grammar'
  | 'audio-speaking'
  | 'reading-writing';

export interface PersistedNavState {
  section: PersistedSection;
  dashboardMode: 'overview' | 'curriculum';
  audioSubTab: 'listening' | 'speaking';
  readSubTab: 'reading' | 'writing';
  vocabTab: 'review' | 'explorer' | 'decks';
  vocabDeckId: string;
  grammarModuleId: string;
  listenId: string;
  speakId: string;
  articleId: string;
  writingTaskId: string;
}

const NAV_STORAGE_KEY = 'lexisbridge_nav_state_v1';

const DEFAULT_NAV_STATE: PersistedNavState = {
  section: 'dashboard',
  dashboardMode: 'overview',
  audioSubTab: 'listening',
  readSubTab: 'reading',
  vocabTab: 'review',
  vocabDeckId: 'all',
  grammarModuleId: '',
  listenId: '',
  speakId: '',
  articleId: '',
  writingTaskId: '',
};

export function readNavState(): PersistedNavState {
  if (typeof window === 'undefined') return DEFAULT_NAV_STATE;
  try {
    const raw = window.localStorage.getItem(NAV_STORAGE_KEY);
    if (!raw) return DEFAULT_NAV_STATE;
    const parsed = JSON.parse(raw) as Partial<PersistedNavState>;
    const validSections: PersistedSection[] = [
      'dashboard',
      'vocabulary',
      'grammar',
      'audio-speaking',
      'reading-writing',
    ];
    return {
      section: validSections.includes(parsed.section as PersistedSection)
        ? (parsed.section as PersistedSection)
        : 'dashboard',
      dashboardMode: parsed.dashboardMode === 'curriculum' ? 'curriculum' : 'overview',
      audioSubTab: parsed.audioSubTab === 'speaking' ? 'speaking' : 'listening',
      readSubTab: parsed.readSubTab === 'writing' ? 'writing' : 'reading',
      vocabTab:
        parsed.vocabTab === 'explorer' || parsed.vocabTab === 'decks'
          ? parsed.vocabTab
          : 'review',
      vocabDeckId: typeof parsed.vocabDeckId === 'string' && parsed.vocabDeckId ? parsed.vocabDeckId : 'all',
      grammarModuleId: typeof parsed.grammarModuleId === 'string' ? parsed.grammarModuleId : '',
      listenId: typeof parsed.listenId === 'string' ? parsed.listenId : '',
      speakId: typeof parsed.speakId === 'string' ? parsed.speakId : '',
      articleId: typeof parsed.articleId === 'string' ? parsed.articleId : '',
      writingTaskId: typeof parsed.writingTaskId === 'string' ? parsed.writingTaskId : '',
    };
  } catch {
    return DEFAULT_NAV_STATE;
  }
}

export function patchNavState(patch: Partial<PersistedNavState>): void {
  if (typeof window === 'undefined') return;
  try {
    const current = readNavState();
    window.localStorage.setItem(NAV_STORAGE_KEY, JSON.stringify({ ...current, ...patch }));
  } catch {
    // ignore storage quota errors
  }
}
