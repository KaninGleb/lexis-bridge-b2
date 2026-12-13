import React, { createContext, useContext, useEffect, useState, useCallback, useMemo, useRef } from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signOut as firebaseSignOut,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
  testFirestoreConnection,
} from '../lib/firebase';
import {
  CefrLevel,
  FlashcardItem,
  ModuleProgressRecord,
  PracticeSessionRecord,
  SkillDomain,
  SpeakingDialogueRecord,
  SpeakingTurn,
  SrsRating,
  UserStudyProfile,
  VocabProgressRecord,
} from '../types/learning';
import { ALL_FLASHCARDS } from '../data/vocabDecks';
import { calculateNextSrs } from '../lib/srs';

const GUEST_STORAGE_KEY = 'lexisbridge_guest_state_v1';

interface GuestSnapshot {
  profile: UserStudyProfile;
  vocabProgress: Record<string, VocabProgressRecord>;
  moduleProgress: Record<string, ModuleProgressRecord>;
  sessions: PracticeSessionRecord[];
  speakingHistory?: SpeakingDialogueRecord[];
}

function todayStr(): string {
  return new Date().toISOString().slice(0, 10);
}

function createDefaultProfile(uid = 'guest', displayName = 'Learner', email = ''): UserStudyProfile {
  return {
    uid,
    displayName: displayName.slice(0, 120) || 'Learner',
    email: email.slice(0, 160),
    currentEstimate: 'A2',
    targetLevel: 'B2',
    streakDays: 0,
    lastActiveDate: todayStr(),
    totalXp: 0,
    diagnosticCompleted: false,
    skillScores: {
      vocabulary: 0,
      grammar: 0,
      listening: 0,
      speaking: 0,
      reading: 0,
      writing: 0,
    },
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
}

function hasAnyCompletedActivity(
  profile: UserStudyProfile,
  vocab: Record<string, VocabProgressRecord>,
  mods: Record<string, ModuleProgressRecord>,
  sessions: PracticeSessionRecord[],
): boolean {
  return (
    profile.totalXp > 0 ||
    profile.diagnosticCompleted ||
    Object.keys(vocab).length > 0 ||
    Object.keys(mods).length > 0 ||
    sessions.length > 0
  );
}

function zeroSkillScores(): Record<SkillDomain, number> {
  return {
    vocabulary: 0,
    grammar: 0,
    listening: 0,
    speaking: 0,
    reading: 0,
    writing: 0,
  };
}

function computeVocabSkillPct(vocabMap: Record<string, VocabProgressRecord>): number {
  const total = Object.values(vocabMap).reduce((acc, v) => {
    if (v.status === 'mastered') return acc + 2;
    if (v.repetitions > 0 || Boolean(v.customCard)) return acc + 1;
    return acc + 0.5;
  }, 0);
  return Math.min(100, Math.round(total));
}

function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 120);
  return cleaned || `id-${Date.now()}`;
}

function computeStreakUpdate(prevDate: string, prevStreak: number): { streakDays: number; lastActiveDate: string } {
  const today = todayStr();
  if (prevDate === today) return { streakDays: Math.max(1, prevStreak), lastActiveDate: today };
  const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  if (prevDate === yesterday) {
    return { streakDays: prevStreak + 1, lastActiveDate: today };
  }
  return { streakDays: 1, lastActiveDate: today };
}

interface StudyContextValue {
  authReady: boolean;
  user: User | null;
  cloudLoading: boolean;
  syncError: string | null;
  profile: UserStudyProfile;
  vocabProgress: Record<string, VocabProgressRecord>;
  moduleProgress: Record<string, ModuleProgressRecord>;
  sessions: PracticeSessionRecord[];
  speakingHistory: SpeakingDialogueRecord[];
  allCards: FlashcardItem[];
  dueCards: FlashcardItem[];
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
  reviewCard: (wordId: string, rating: SrsRating) => Promise<void>;
  addCustomCard: (card: Omit<FlashcardItem, 'id' | 'isCustom'>) => Promise<FlashcardItem>;
  recordGrammarAttempt: (moduleId: string, exerciseId: string, isCorrect: boolean, totalExercises: number) => Promise<void>;
  recordPracticeSession: (
    session: Omit<PracticeSessionRecord, 'id' | 'createdAt'>,
    skillToBoost?: SkillDomain,
  ) => Promise<void>;
  saveSpeakingDialogue: (input: {
    id?: string;
    scenarioId: string;
    scenarioTitleEn: string;
    scenarioTitleRu: string;
    mode: 'roleplay' | 'monologue';
    lastCefr: string;
    lastScore: number;
    turns: SpeakingTurn[];
  }) => Promise<string>;
  deleteSpeakingDialogue: (dialogueId: string) => Promise<void>;
  completeDiagnostic: (scorePct: number, estimate: CefrLevel, skillBoosts: Partial<Record<SkillDomain, number>>) => Promise<void>;
  recalculateSkillScoresFromHistory: () => Promise<void>;
  exportProgressJson: () => string;
  importProgressJson: (jsonText: string) => Promise<boolean>;
}

const StudyContext = createContext<StudyContextValue | null>(null);

export function StudyProvider({ children }: { children: React.ReactNode }) {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [cloudLoading, setCloudLoading] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);

  const [profile, setProfile] = useState<UserStudyProfile>(() => {
    try {
      const raw = localStorage.getItem(GUEST_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as GuestSnapshot;
        if (parsed?.profile) return parsed.profile;
      }
    } catch {
      // ignore invalid guest cache
    }
    return createDefaultProfile();
  });

  const [vocabProgress, setVocabProgress] = useState<Record<string, VocabProgressRecord>>(() => {
    try {
      const raw = localStorage.getItem(GUEST_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as GuestSnapshot;
        if (parsed?.vocabProgress) return parsed.vocabProgress;
      }
    } catch {
      // ignore
    }
    return {};
  });

  const [moduleProgress, setModuleProgress] = useState<Record<string, ModuleProgressRecord>>(() => {
    try {
      const raw = localStorage.getItem(GUEST_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as GuestSnapshot;
        if (parsed?.moduleProgress) return parsed.moduleProgress;
      }
    } catch {
      // ignore
    }
    return {};
  });

  const [sessions, setSessions] = useState<PracticeSessionRecord[]>(() => {
    try {
      const raw = localStorage.getItem(GUEST_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as GuestSnapshot;
        if (Array.isArray(parsed?.sessions)) return parsed.sessions;
      }
    } catch {
      // ignore
    }
    return [];
  });

  const [speakingHistory, setSpeakingHistory] = useState<SpeakingDialogueRecord[]>(() => {
    try {
      const raw = localStorage.getItem(GUEST_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as GuestSnapshot;
        if (Array.isArray(parsed?.speakingHistory)) return parsed.speakingHistory;
      }
    } catch {
      // ignore
    }
    return [];
  });

  const profileRef = useRef<UserStudyProfile>(profile);
  const vocabProgressRef = useRef<Record<string, VocabProgressRecord>>(vocabProgress);
  const moduleProgressRef = useRef<Record<string, ModuleProgressRecord>>(moduleProgress);
  const speakingHistoryRef = useRef<SpeakingDialogueRecord[]>(speakingHistory);

  useEffect(() => {
    profileRef.current = profile;
  }, [profile]);

  useEffect(() => {
    vocabProgressRef.current = vocabProgress;
  }, [vocabProgress]);

  useEffect(() => {
    moduleProgressRef.current = moduleProgress;
  }, [moduleProgress]);

  useEffect(() => {
    speakingHistoryRef.current = speakingHistory;
  }, [speakingHistory]);

  // Normalize untouched legacy guest snapshot so skill readiness starts transparently at 0%
  useEffect(() => {
    if (user) return;
    const anyScore = Object.values(profile.skillScores).some((v) => v > 0);
    if (anyScore && !hasAnyCompletedActivity(profile, vocabProgress, moduleProgress, sessions)) {
      const normalized: UserStudyProfile = {
        ...profile,
        streakDays: 0,
        skillScores: zeroSkillScores(),
      };
      profileRef.current = normalized;
      setProfile(normalized);
    }
  }, [user, profile, vocabProgress, moduleProgress, sessions]);

  // Save guest state locally when signed out
  useEffect(() => {
    if (user) return;
    try {
      const snapshot: GuestSnapshot = { profile, vocabProgress, moduleProgress, sessions, speakingHistory };
      localStorage.setItem(GUEST_STORAGE_KEY, JSON.stringify(snapshot));
    } catch {
      // ignore quota errors
    }
  }, [user, profile, vocabProgress, moduleProgress, sessions, speakingHistory]);

  useEffect(() => {
    testFirestoreConnection();
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      setUser(fbUser);
      setAuthReady(true);
      if (!fbUser) return;

      setCloudLoading(true);
      setSyncError(null);
      try {
        const userDocRef = doc(db, 'users', fbUser.uid);
        let userSnap;
        try {
          userSnap = await getDoc(userDocRef);
        } catch (err) {
          handleFirestoreError(err, OperationType.GET, `users/${fbUser.uid}`);
        }

        if (!userSnap.exists()) {
          const initial = createDefaultProfile(
            fbUser.uid,
            fbUser.displayName || 'Learner',
            fbUser.email || '',
          );
          try {
            await setDoc(userDocRef, {
              uid: fbUser.uid,
              displayName: initial.displayName,
              email: initial.email,
              currentEstimate: initial.currentEstimate,
              targetLevel: initial.targetLevel,
              streakDays: initial.streakDays,
              lastActiveDate: initial.lastActiveDate,
              totalXp: initial.totalXp,
              diagnosticCompleted: initial.diagnosticCompleted,
              skillScores: initial.skillScores,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          } catch (err) {
            handleFirestoreError(err, OperationType.CREATE, `users/${fbUser.uid}`);
          }
          profileRef.current = initial;
          vocabProgressRef.current = {};
          moduleProgressRef.current = {};
          speakingHistoryRef.current = [];
          setProfile(initial);
          setVocabProgress({});
          setModuleProgress({});
          setSessions([]);
          setSpeakingHistory([]);
        } else {
          const data = userSnap.data();
          const loadedProfile: UserStudyProfile = {
            uid: fbUser.uid,
            displayName: String(data.displayName || fbUser.displayName || 'Learner'),
            email: String(data.email || fbUser.email || ''),
            currentEstimate: (data.currentEstimate as CefrLevel) || 'B1',
            targetLevel: 'B2',
            streakDays: Number(data.streakDays || 1),
            lastActiveDate: String(data.lastActiveDate || todayStr()),
            totalXp: Number(data.totalXp || 0),
            diagnosticCompleted: Boolean(data.diagnosticCompleted),
            skillScores: {
              vocabulary: Number(data.skillScores?.vocabulary ?? 0),
              grammar: Number(data.skillScores?.grammar ?? 0),
              listening: Number(data.skillScores?.listening ?? 0),
              speaking: Number(data.skillScores?.speaking ?? 0),
              reading: Number(data.skillScores?.reading ?? 0),
              writing: Number(data.skillScores?.writing ?? 0),
            },
            createdAt: Date.now(),
            updatedAt: Date.now(),
          };
          profileRef.current = loadedProfile;
          setProfile(loadedProfile);

          // Load vocabProgress, moduleProgress, and practiceSessions with bounded limits
          const vocabPath = `users/${fbUser.uid}/vocabProgress`;
          let vocabSnap;
          try {
            vocabSnap = await getDocs(query(collection(db, vocabPath), limit(400)));
          } catch (err) {
            handleFirestoreError(err, OperationType.LIST, vocabPath);
          }
          const nextVocab: Record<string, VocabProgressRecord> = {};
          vocabSnap.forEach((d) => {
            const vd = d.data();
            const rec: VocabProgressRecord = {
              wordId: String(vd.wordId || d.id),
              intervalDays: Number(vd.intervalDays || 0),
              easeFactor: Number(vd.easeFactor || 2.5),
              repetitions: Number(vd.repetitions || 0),
              status: (vd.status as VocabProgressRecord['status']) || 'new',
              nextReviewAt: Number(vd.nextReviewAt || 0),
              lastReviewedAt: Number(vd.lastReviewedAt || 0),
            };
            if (vd.isCustom && vd.word) {
              rec.customCard = {
                id: rec.wordId,
                deckId: String(vd.deckId || 'custom'),
                word: String(vd.word),
                ipa: String(vd.ipa || ''),
                partOfSpeech: String(vd.partOfSpeech || 'word'),
                level: (vd.level as CefrLevel) || 'B2',
                translationRu: String(vd.translationRu || ''),
                definitionEn: String(vd.definitionEn || ''),
                exampleEn: String(vd.exampleEn || ''),
                exampleRu: String(vd.exampleRu || ''),
                collocations: Array.isArray(vd.collocations) ? vd.collocations.map(String) : [],
                nuanceRu: vd.nuanceRu ? String(vd.nuanceRu) : undefined,
                isCustom: true,
              };
            }
            nextVocab[rec.wordId] = rec;
          });
          vocabProgressRef.current = nextVocab;
          setVocabProgress(nextVocab);

          const modPath = `users/${fbUser.uid}/moduleProgress`;
          let modSnap;
          try {
            modSnap = await getDocs(query(collection(db, modPath), limit(40)));
          } catch (err) {
            handleFirestoreError(err, OperationType.LIST, modPath);
          }
          const nextMods: Record<string, ModuleProgressRecord> = {};
          modSnap.forEach((d) => {
            const md = d.data();
            nextMods[d.id] = {
              moduleId: String(md.moduleId || d.id),
              completedExerciseIds: Array.isArray(md.completedExerciseIds)
                ? md.completedExerciseIds.map(String)
                : [],
              correctCount: Number(md.correctCount || 0),
              attemptCount: Number(md.attemptCount || 0),
              bestScore: Number(md.bestScore || 0),
              mastered: Boolean(md.mastered),
              updatedAt: Date.now(),
            };
          });
          moduleProgressRef.current = nextMods;
          setModuleProgress(nextMods);

          const sessPath = `users/${fbUser.uid}/practiceSessions`;
          let sessSnap;
          try {
            sessSnap = await getDocs(
              query(collection(db, sessPath), orderBy('createdAt', 'desc'), limit(30)),
            );
          } catch (err) {
            handleFirestoreError(err, OperationType.LIST, sessPath);
          }
          const nextSessions: PracticeSessionRecord[] = [];
          sessSnap.forEach((d) => {
            const sd = d.data();
            nextSessions.push({
              id: String(sd.id || d.id),
              type: (sd.type as PracticeSessionRecord['type']) || 'speaking',
              title: String(sd.title || ''),
              cefrEstimate: String(sd.cefrEstimate || 'B1'),
              score: Number(sd.score || 0),
              summaryRu: String(sd.summaryRu || ''),
              userText: sd.userText ? String(sd.userText) : undefined,
              createdAt: sd.createdAt?.toMillis ? sd.createdAt.toMillis() : Date.now(),
            });
          });
          setSessions(nextSessions);

          const speakHistPath = `users/${fbUser.uid}/speakingHistory`;
          let speakHistSnap;
          try {
            speakHistSnap = await getDocs(
              query(collection(db, speakHistPath), orderBy('updatedAt', 'desc'), limit(40)),
            );
          } catch (err) {
            handleFirestoreError(err, OperationType.LIST, speakHistPath);
          }
          const nextSpeakingHistory: SpeakingDialogueRecord[] = [];
          speakHistSnap.forEach((d) => {
            const hd = d.data();
            nextSpeakingHistory.push({
              id: String(hd.id || d.id),
              scenarioId: String(hd.scenarioId || ''),
              scenarioTitleEn: String(hd.scenarioTitleEn || ''),
              scenarioTitleRu: String(hd.scenarioTitleRu || ''),
              mode: hd.mode === 'monologue' ? 'monologue' : 'roleplay',
              turnCount: Number(hd.turnCount || 0),
              lastCefr: String(hd.lastCefr || 'B1+'),
              lastScore: Number(hd.lastScore || 0),
              turns: Array.isArray(hd.turns) ? (hd.turns as SpeakingTurn[]) : [],
              createdAt: hd.createdAt?.toMillis ? hd.createdAt.toMillis() : Date.now(),
              updatedAt: hd.updatedAt?.toMillis ? hd.updatedAt.toMillis() : Date.now(),
            });
          });
          speakingHistoryRef.current = nextSpeakingHistory;
          setSpeakingHistory(nextSpeakingHistory);

          // If this existing cloud profile had legacy starter scores with zero activity, reset transparently to 0%
          const anyScore = Object.values(loadedProfile.skillScores).some((v) => v > 0);
          if (anyScore && !hasAnyCompletedActivity(loadedProfile, nextVocab, nextMods, nextSessions)) {
            const cleanedProfile: UserStudyProfile = {
              ...loadedProfile,
              streakDays: 0,
              skillScores: zeroSkillScores(),
            };
            profileRef.current = cleanedProfile;
            setProfile(cleanedProfile);
            try {
              await updateDoc(userDocRef, {
                streakDays: 0,
                skillScores: cleanedProfile.skillScores,
                updatedAt: serverTimestamp(),
              });
            } catch {
              // ignore silent cleanup write failure
            }
          }
        }
      } catch (err) {
        setSyncError(err instanceof Error ? err.message : 'Ошибка синхронизации с облаком.');
      } finally {
        setCloudLoading(false);
      }
    });
    return () => unsub();
  }, []);

  const signInWithGoogle = useCallback(async () => {
    setSyncError(null);
    await signInWithPopup(auth, googleProvider);
  }, []);

  const signOutUser = useCallback(async () => {
    await firebaseSignOut(auth);
    const fresh = createDefaultProfile();
    profileRef.current = fresh;
    vocabProgressRef.current = {};
    moduleProgressRef.current = {};
    speakingHistoryRef.current = [];
    setProfile(fresh);
    setVocabProgress({});
    setModuleProgress({});
    setSessions([]);
    setSpeakingHistory([]);
  }, []);

  const persistProfileStats = useCallback(
    async (xpDelta: number, skillBoosts?: Partial<Record<SkillDomain, number>>, extra?: Partial<UserStudyProfile>) => {
      const prev = profileRef.current;
      const { streakDays, lastActiveDate } = computeStreakUpdate(prev.lastActiveDate, prev.streakDays);
      const nextSkills = { ...prev.skillScores };
      if (skillBoosts) {
        (Object.keys(skillBoosts) as SkillDomain[]).forEach((k) => {
          const boost = skillBoosts[k] || 0;
          nextSkills[k] = Math.min(100, Math.max(0, Math.round(nextSkills[k] + boost)));
        });
      }
      const updatedSnapshot: UserStudyProfile = {
        ...prev,
        ...extra,
        streakDays,
        lastActiveDate,
        totalXp: prev.totalXp + xpDelta,
        skillScores: nextSkills,
        updatedAt: Date.now(),
      };
      profileRef.current = updatedSnapshot;
      setProfile(updatedSnapshot);

      if (user) {
        const path = `users/${user.uid}`;
        try {
          await updateDoc(doc(db, 'users', user.uid), {
            currentEstimate: updatedSnapshot.currentEstimate,
            streakDays: updatedSnapshot.streakDays,
            lastActiveDate: updatedSnapshot.lastActiveDate,
            totalXp: updatedSnapshot.totalXp,
            diagnosticCompleted: updatedSnapshot.diagnosticCompleted,
            skillScores: updatedSnapshot.skillScores,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, path);
        }
      }
    },
    [user],
  );

  const reviewCard = useCallback(
    async (wordId: string, rating: SrsRating) => {
      const safeId = sanitizeId(wordId);
      const nextRec = calculateNextSrs(vocabProgressRef.current[safeId], safeId, rating);
      vocabProgressRef.current = { ...vocabProgressRef.current, [safeId]: nextRec };
      setVocabProgress((prev) => ({ ...prev, [safeId]: nextRec }));

      if (user) {
        const docPath = `users/${user.uid}/vocabProgress/${safeId}`;
        const custom = nextRec.customCard;
        const payload: Record<string, unknown> = {
          wordId: safeId,
          intervalDays: nextRec.intervalDays,
          easeFactor: nextRec.easeFactor,
          repetitions: nextRec.repetitions,
          status: nextRec.status,
          nextReviewAt: nextRec.nextReviewAt,
          lastReviewedAt: nextRec.lastReviewedAt,
          isCustom: Boolean(custom),
          updatedAt: serverTimestamp(),
        };
        if (custom) {
          payload.deckId = String(custom.deckId).slice(0, 60);
          payload.word = String(custom.word).slice(0, 100);
          payload.ipa = String(custom.ipa || '').slice(0, 100);
          payload.partOfSpeech = String(custom.partOfSpeech || 'word').slice(0, 40);
          payload.level = String(custom.level || 'B2').slice(0, 10);
          payload.translationRu = String(custom.translationRu).slice(0, 240);
          payload.definitionEn = String(custom.definitionEn).slice(0, 400);
          payload.exampleEn = String(custom.exampleEn).slice(0, 400);
          payload.exampleRu = String(custom.exampleRu || '').slice(0, 400);
          payload.collocations = (custom.collocations || []).slice(0, 8).map((c) => String(c).slice(0, 80));
          if (custom.nuanceRu) payload.nuanceRu = String(custom.nuanceRu).slice(0, 300);
        }
        try {
          await setDoc(doc(db, 'users', user.uid, 'vocabProgress', safeId), payload);
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, docPath);
        }
      }

      const xp = rating === 'again' ? 2 : rating === 'hard' ? 5 : 8;
      const targetVocabPct = Math.max(
        profileRef.current.skillScores.vocabulary,
        computeVocabSkillPct(vocabProgressRef.current),
      );
      const vocabDelta = Math.max(0, targetVocabPct - profileRef.current.skillScores.vocabulary);
      await persistProfileStats(xp, vocabDelta > 0 ? { vocabulary: vocabDelta } : undefined);
    },
    [user, persistProfileStats],
  );

  const addCustomCard = useCallback(
    async (cardInput: Omit<FlashcardItem, 'id' | 'isCustom'>): Promise<FlashcardItem> => {
      const slug = sanitizeId(`custom-${cardInput.word.toLowerCase()}-${Date.now().toString(36)}`);
      const newCard: FlashcardItem = {
        ...cardInput,
        id: slug,
        deckId: cardInput.deckId || 'custom',
        isCustom: true,
      };
      const record: VocabProgressRecord = {
        wordId: slug,
        intervalDays: 0,
        easeFactor: 2.5,
        repetitions: 0,
        status: 'learning',
        nextReviewAt: Date.now(),
        lastReviewedAt: Date.now(),
        customCard: newCard,
      };
      vocabProgressRef.current = { ...vocabProgressRef.current, [slug]: record };
      setVocabProgress((prev) => ({ ...prev, [slug]: record }));

      if (user) {
        const docPath = `users/${user.uid}/vocabProgress/${slug}`;
        const payload: Record<string, unknown> = {
          wordId: slug,
          intervalDays: 0,
          easeFactor: 2.5,
          repetitions: 0,
          status: 'learning',
          nextReviewAt: record.nextReviewAt,
          lastReviewedAt: record.lastReviewedAt,
          isCustom: true,
          deckId: String(newCard.deckId).slice(0, 60),
          word: String(newCard.word).slice(0, 100),
          ipa: String(newCard.ipa || '').slice(0, 100),
          partOfSpeech: String(newCard.partOfSpeech || 'word').slice(0, 40),
          level: String(newCard.level || 'B2').slice(0, 10),
          translationRu: String(newCard.translationRu).slice(0, 240),
          definitionEn: String(newCard.definitionEn).slice(0, 400),
          exampleEn: String(newCard.exampleEn).slice(0, 400),
          exampleRu: String(newCard.exampleRu || '').slice(0, 400),
          collocations: (newCard.collocations || []).slice(0, 8).map((c) => String(c).slice(0, 80)),
          updatedAt: serverTimestamp(),
        };
        if (newCard.nuanceRu) {
          payload.nuanceRu = String(newCard.nuanceRu).slice(0, 300);
        }
        try {
          await setDoc(doc(db, 'users', user.uid, 'vocabProgress', slug), payload);
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, docPath);
        }
      }
      const targetVocabPct = Math.max(
        profileRef.current.skillScores.vocabulary,
        computeVocabSkillPct(vocabProgressRef.current),
      );
      const vocabDelta = Math.max(0, targetVocabPct - profileRef.current.skillScores.vocabulary);
      await persistProfileStats(10, vocabDelta > 0 ? { vocabulary: vocabDelta } : undefined);
      return newCard;
    },
    [user, persistProfileStats],
  );

  const recordGrammarAttempt = useCallback(
    async (moduleId: string, exerciseId: string, isCorrect: boolean, totalExercises: number) => {
      const safeModId = sanitizeId(moduleId);
      const prev = moduleProgressRef.current[safeModId] || {
        moduleId: safeModId,
        completedExerciseIds: [],
        correctCount: 0,
        attemptCount: 0,
        bestScore: 0,
        mastered: false,
        updatedAt: Date.now(),
      };

      const completedSet = new Set(prev.completedExerciseIds);
      const isNewlySolved = isCorrect && !completedSet.has(exerciseId);
      if (isCorrect) completedSet.add(exerciseId);
      const completedExerciseIds = Array.from(completedSet).slice(0, 40);
      const correctCount = prev.correctCount + (isCorrect ? 1 : 0);
      const attemptCount = prev.attemptCount + 1;
      const coverage = Math.round((completedExerciseIds.length / Math.max(1, totalExercises)) * 100);
      const bestScore = Math.max(prev.bestScore, coverage);
      const mastered = completedExerciseIds.length >= Math.min(totalExercises, 6);

      const updated: ModuleProgressRecord = {
        moduleId: safeModId,
        completedExerciseIds,
        correctCount,
        attemptCount,
        bestScore,
        mastered,
        updatedAt: Date.now(),
      };
      moduleProgressRef.current = { ...moduleProgressRef.current, [safeModId]: updated };
      setModuleProgress((m) => ({ ...m, [safeModId]: updated }));

      if (user) {
        const docPath = `users/${user.uid}/moduleProgress/${safeModId}`;
        try {
          await setDoc(doc(db, 'users', user.uid, 'moduleProgress', safeModId), {
            moduleId: safeModId,
            completedExerciseIds,
            correctCount,
            attemptCount,
            bestScore,
            mastered,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, docPath);
        }
      }
      await persistProfileStats(isCorrect ? 12 : 3, isNewlySolved ? { grammar: 2 } : undefined);
    },
    [user, persistProfileStats],
  );

  const recordPracticeSession = useCallback(
    async (
      sessionInput: Omit<PracticeSessionRecord, 'id' | 'createdAt'>,
      skillToBoost?: SkillDomain,
    ) => {
      const id = sanitizeId(`sess-${sessionInput.type}-${Date.now().toString(36)}`);
      const rec: PracticeSessionRecord = {
        ...sessionInput,
        id,
        createdAt: Date.now(),
      };
      setSessions((prev) => [rec, ...prev].slice(0, 30));

      if (user) {
        const docPath = `users/${user.uid}/practiceSessions/${id}`;
        try {
          await setDoc(doc(db, 'users', user.uid, 'practiceSessions', id), {
            id,
            type: rec.type,
            title: rec.title.slice(0, 180),
            cefrEstimate: rec.cefrEstimate.slice(0, 20),
            score: Math.min(100, Math.max(0, Math.round(rec.score))),
            summaryRu: rec.summaryRu.slice(0, 1200),
            userText: (rec.userText || '').slice(0, 4000),
            createdAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, docPath);
        }
      }

      const boosts: Partial<Record<SkillDomain, number>> = {};
      if (skillToBoost) {
        boosts[skillToBoost] = rec.score >= 70 ? 6 : 4;
      }
      await persistProfileStats(Math.max(15, Math.round(rec.score / 3)), boosts);
    },
    [user, persistProfileStats],
  );

  const saveSpeakingDialogue = useCallback(
    async (input: {
      id?: string;
      scenarioId: string;
      scenarioTitleEn: string;
      scenarioTitleRu: string;
      mode: 'roleplay' | 'monologue';
      lastCefr: string;
      lastScore: number;
      turns: SpeakingTurn[];
    }): Promise<string> => {
      const existing = input.id
        ? speakingHistoryRef.current.find((d) => d.id === input.id)
        : undefined;
      const dialogueId = existing
        ? existing.id
        : sanitizeId(`dlg-${input.scenarioId}-${Date.now().toString(36)}`);

      const sanitizedTurns: SpeakingTurn[] = input.turns.slice(0, 40).map((t) => {
        const cleanTurn: SpeakingTurn = {
          role: t.role === 'user' ? 'user' : 'assistant',
          text: String(t.text || '').slice(0, 2800),
        };
        if (t.feedback) {
          cleanTurn.feedback = {
            cefrEstimate: String(t.feedback.cefrEstimate || 'B1+').slice(0, 20),
            score: Math.min(100, Math.max(0, Math.round(Number(t.feedback.score || 0)))),
            grammarFeedbackRu: String(t.feedback.grammarFeedbackRu || '').slice(0, 1200),
            corrections: (t.feedback.corrections || []).slice(0, 6).map((c) => ({
              original: String(c.original || '').slice(0, 300),
              corrected: String(c.corrected || '').slice(0, 300),
              reasonRu: String(c.reasonRu || '').slice(0, 400),
            })),
            nativeB2Upgrade: String(t.feedback.nativeB2Upgrade || '').slice(0, 600),
            suggestedVocab: (t.feedback.suggestedVocab || []).slice(0, 6).map((sv) => ({
              word: String(sv.word || '').slice(0, 80),
              ipa: String(sv.ipa || '').slice(0, 80),
              translationRu: String(sv.translationRu || '').slice(0, 160),
              example: String(sv.example || '').slice(0, 300),
            })),
          };
        }
        return cleanTurn;
      });

      const turnCount = Math.min(40, Math.max(1, sanitizedTurns.length));
      const now = Date.now();
      const rec: SpeakingDialogueRecord = {
        id: dialogueId,
        scenarioId: input.scenarioId.slice(0, 80),
        scenarioTitleEn: input.scenarioTitleEn.slice(0, 180),
        scenarioTitleRu: input.scenarioTitleRu.slice(0, 180),
        mode: input.mode,
        turnCount,
        lastCefr: input.lastCefr.slice(0, 20) || 'B1+',
        lastScore: Math.min(100, Math.max(0, Math.round(input.lastScore))),
        turns: sanitizedTurns,
        createdAt: existing?.createdAt || now,
        updatedAt: now,
      };

      const nextList = [
        rec,
        ...speakingHistoryRef.current.filter((d) => d.id !== dialogueId),
      ].slice(0, 40);
      speakingHistoryRef.current = nextList;
      setSpeakingHistory(nextList);

      if (user) {
        const docPath = `users/${user.uid}/speakingHistory/${dialogueId}`;
        try {
          if (existing) {
            await updateDoc(doc(db, 'users', user.uid, 'speakingHistory', dialogueId), {
              turnCount: rec.turnCount,
              lastCefr: rec.lastCefr,
              lastScore: rec.lastScore,
              turns: rec.turns,
              updatedAt: serverTimestamp(),
            });
          } else {
            await setDoc(doc(db, 'users', user.uid, 'speakingHistory', dialogueId), {
              id: dialogueId,
              scenarioId: rec.scenarioId,
              scenarioTitleEn: rec.scenarioTitleEn,
              scenarioTitleRu: rec.scenarioTitleRu,
              mode: rec.mode,
              turnCount: rec.turnCount,
              lastCefr: rec.lastCefr,
              lastScore: rec.lastScore,
              turns: rec.turns,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
        } catch (err) {
          handleFirestoreError(err, existing ? OperationType.UPDATE : OperationType.CREATE, docPath);
        }
      }
      return dialogueId;
    },
    [user],
  );

  const deleteSpeakingDialogue = useCallback(
    async (dialogueId: string) => {
      const safeId = sanitizeId(dialogueId);
      const nextList = speakingHistoryRef.current.filter((d) => d.id !== safeId);
      speakingHistoryRef.current = nextList;
      setSpeakingHistory(nextList);

      if (user) {
        const docPath = `users/${user.uid}/speakingHistory/${safeId}`;
        try {
          await deleteDoc(doc(db, 'users', user.uid, 'speakingHistory', safeId));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, docPath);
        }
      }
    },
    [user],
  );

  const recalculateSkillScoresFromHistory = useCallback(async () => {
    const modValues = Object.values(moduleProgressRef.current);
    const prevScores = profileRef.current.skillScores;

    const vocabPct = computeVocabSkillPct(vocabProgressRef.current);
    const grammarCorrect = modValues.reduce((acc, m) => acc + m.completedExerciseIds.length, 0);
    const grammarPct = Math.min(100, grammarCorrect * 2);

    const countSkillFromSessions = (type: PracticeSessionRecord['type']) => {
      const relevant = sessions.filter((s) => s.type === type);
      return Math.min(
        100,
        relevant.reduce((acc, s) => acc + (s.score >= 70 ? 6 : 4), 0),
      );
    };

    const nextSkills: Record<SkillDomain, number> = {
      vocabulary: Math.max(prevScores.vocabulary ?? 0, vocabPct),
      grammar: Math.max(prevScores.grammar ?? 0, grammarPct),
      listening: Math.max(prevScores.listening ?? 0, countSkillFromSessions('listening')),
      speaking: Math.max(prevScores.speaking ?? 0, countSkillFromSessions('speaking')),
      reading: Math.max(prevScores.reading ?? 0, countSkillFromSessions('reading')),
      writing: Math.max(prevScores.writing ?? 0, countSkillFromSessions('writing')),
    };

    const updatedSnapshot: UserStudyProfile = {
      ...profileRef.current,
      skillScores: nextSkills,
      updatedAt: Date.now(),
    };
    profileRef.current = updatedSnapshot;
    setProfile(updatedSnapshot);

    if (user) {
      const path = `users/${user.uid}`;
      try {
        await updateDoc(doc(db, 'users', user.uid), {
          skillScores: nextSkills,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    }
  }, [sessions, user]);

  const completeDiagnostic = useCallback(
    async (scorePct: number, estimate: CefrLevel, skillBoosts: Partial<Record<SkillDomain, number>>) => {
      await persistProfileStats(40, skillBoosts, {
        diagnosticCompleted: true,
        currentEstimate: estimate,
      });
      await recordPracticeSession({
        type: 'diagnostic',
        title: 'Входная диагностика A2–B2',
        cefrEstimate: estimate,
        score: scorePct,
        summaryRu: `Стартовый срез: ${scorePct}% (${estimate}). Программа адаптирована под переход к B2.`,
      });
    },
    [persistProfileStats, recordPracticeSession],
  );

  const allCards = useMemo(() => {
    const customCards: FlashcardItem[] = [];
    Object.values(vocabProgress).forEach((rec) => {
      if (rec.customCard) customCards.push(rec.customCard);
    });
    return [...customCards, ...ALL_FLASHCARDS];
  }, [vocabProgress]);

  const dueCards = useMemo(() => {
    const now = Date.now();
    return allCards.filter((card) => {
      const rec = vocabProgress[card.id];
      if (!rec) return true;
      return rec.nextReviewAt <= now;
    });
  }, [allCards, vocabProgress]);

  const exportProgressJson = useCallback(() => {
    return JSON.stringify(
      { profile, vocabProgress, moduleProgress, sessions, speakingHistory },
      null,
      2,
    );
  }, [profile, vocabProgress, moduleProgress, sessions, speakingHistory]);

  const importProgressJson = useCallback(
    async (jsonText: string): Promise<boolean> => {
      try {
        const parsed = JSON.parse(jsonText) as GuestSnapshot;
        if (!parsed || typeof parsed !== 'object' || !parsed.vocabProgress) return false;
        vocabProgressRef.current = parsed.vocabProgress;
        setVocabProgress(parsed.vocabProgress);
        if (parsed.moduleProgress) {
          moduleProgressRef.current = parsed.moduleProgress;
          setModuleProgress(parsed.moduleProgress);
        }
        if (Array.isArray(parsed.sessions)) setSessions(parsed.sessions.slice(0, 30));
        if (Array.isArray(parsed.speakingHistory)) {
          speakingHistoryRef.current = parsed.speakingHistory.slice(0, 40);
          setSpeakingHistory(parsed.speakingHistory.slice(0, 40));
        }
        if (parsed.profile) {
          const nextProfile: UserStudyProfile = {
            ...profileRef.current,
            totalXp: parsed.profile.totalXp ?? profileRef.current.totalXp,
            skillScores: parsed.profile.skillScores ?? profileRef.current.skillScores,
            currentEstimate: parsed.profile.currentEstimate ?? profileRef.current.currentEstimate,
          };
          profileRef.current = nextProfile;
          setProfile(nextProfile);
        }
        return true;
      } catch {
        return false;
      }
    },
    [],
  );

  const value: StudyContextValue = {
    authReady,
    user,
    cloudLoading,
    syncError,
    profile,
    vocabProgress,
    moduleProgress,
    sessions,
    speakingHistory,
    allCards,
    dueCards,
    signInWithGoogle,
    signOutUser,
    reviewCard,
    addCustomCard,
    recordGrammarAttempt,
    recordPracticeSession,
    saveSpeakingDialogue,
    deleteSpeakingDialogue,
    completeDiagnostic,
    recalculateSkillScoresFromHistory,
    exportProgressJson,
    importProgressJson,
  };

  return <StudyContext.Provider value={value}>{children}</StudyContext.Provider>;
}

export function useStudy() {
  const ctx = useContext(StudyContext);
  if (!ctx) throw new Error('useStudy must be used inside StudyProvider');
  return ctx;
}
