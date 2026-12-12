import { useSyncExternalStore } from 'react';

export type AudioPlaybackStatus = 'idle' | 'playing' | 'paused';

export interface AudioPlaybackState {
  status: AudioPlaybackStatus;
  label: string;
  source: 'tts' | 'html-audio' | null;
  elapsedSec: number;
  durationSec: number;
  showProgress: boolean;
}

const IDLE_STATE: AudioPlaybackState = {
  status: 'idle',
  label: '',
  source: null,
  elapsedSec: 0,
  durationSec: 0,
  showProgress: false,
};

interface TtsSession {
  fullText: string;
  baseOffset: number;
  lastBoundaryChar: number;
  rate: number;
  customLabel?: string;
  showProgress: boolean;
  wordCount: number;
  pendingRestartOffset: number | null;
  resolve: () => void;
}

const listeners = new Set<() => void>();
let activeHtmlAudio: HTMLAudioElement | null = null;
let detachHtmlListeners: (() => void) | null = null;
let currentUtterance: SpeechSynthesisUtterance | null = null;
let currentTtsSession: TtsSession | null = null;
let ttsTimerId: number | null = null;
let ttsLastTickAt = 0;

let playbackState: AudioPlaybackState = { ...IDLE_STATE };

function emitChange(next: AudioPlaybackState) {
  playbackState = next;
  listeners.forEach((cb) => cb());
}

function clearTtsTimer() {
  if (ttsTimerId !== null) {
    window.clearInterval(ttsTimerId);
    ttsTimerId = null;
  }
}

function clearHtmlListeners() {
  if (detachHtmlListeners) {
    detachHtmlListeners();
    detachHtmlListeners = null;
  }
}

export function getAudioSnapshot(): AudioPlaybackState {
  return playbackState;
}

export function subscribeAudio(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useAudioPlayback(): AudioPlaybackState {
  return useSyncExternalStore(subscribeAudio, getAudioSnapshot, getAudioSnapshot);
}

function summarizeLabel(text: string, customLabel?: string): string {
  if (customLabel) return customLabel;
  const trimmed = text.trim();
  if (trimmed.length <= 54) return trimmed;
  return `${trimmed.slice(0, 52)}…`;
}

function estimateTtsDuration(wordCount: number, rate: number, showProgress: boolean): number {
  if (!showProgress) return 0;
  return Math.max(2.2, wordCount / (2.45 * Math.max(0.55, rate)));
}

function snapToWordStart(text: string, rawIdx: number): number {
  const len = text.length;
  if (len === 0 || rawIdx <= 0) return 0;
  let idx = Math.min(rawIdx, len - 1);
  // Step back to the start of the current word if inside a word
  while (idx > 0 && !/\s/.test(text[idx - 1])) {
    idx -= 1;
  }
  // Skip any whitespace forward so utterance starts cleanly on a word
  while (idx < len && /\s/.test(text[idx])) {
    idx += 1;
  }
  if (idx >= len) {
    // Fallback to start of the final word
    let back = len - 1;
    while (back > 0 && /\s/.test(text[back])) back -= 1;
    while (back > 0 && !/\s/.test(text[back - 1])) back -= 1;
    return back;
  }
  return idx;
}

function getCurrentTtsCharOffset(session: TtsSession): number {
  if (session.pendingRestartOffset !== null) {
    return session.pendingRestartOffset;
  }
  if (session.lastBoundaryChar > 0) {
    return snapToWordStart(session.fullText, session.baseOffset + session.lastBoundaryChar);
  }
  if (playbackState.durationSec > 0 && session.fullText.length > 0) {
    const ratio = Math.min(0.98, Math.max(0, playbackState.elapsedSec / playbackState.durationSec));
    return snapToWordStart(session.fullText, Math.floor(ratio * session.fullText.length));
  }
  return session.baseOffset;
}

function startTtsProgressTicker(utterance: SpeechSynthesisUtterance) {
  clearTtsTimer();
  ttsLastTickAt = Date.now();
  ttsTimerId = window.setInterval(() => {
    if (currentUtterance !== utterance) {
      clearTtsTimer();
      return;
    }
    const now = Date.now();
    if (playbackState.status === 'playing' && playbackState.showProgress) {
      const dtSec = Math.max(0, (now - ttsLastTickAt) / 1000);
      const maxWait = Math.max(0.5, playbackState.durationSec * 0.98);
      const nextElapsed = Math.min(maxWait, playbackState.elapsedSec + dtSec);
      if (Math.abs(nextElapsed - playbackState.elapsedSec) >= 0.08) {
        emitChange({ ...playbackState, elapsedSec: nextElapsed });
      }
    }
    ttsLastTickAt = now;
  }, 120);
}

function detachCurrentUtteranceHandlers() {
  if (currentUtterance) {
    currentUtterance.onend = null;
    currentUtterance.onerror = null;
    currentUtterance.onpause = null;
    currentUtterance.onresume = null;
    currentUtterance.onboundary = null;
    currentUtterance = null;
  }
}

function finishTtsSession(session: TtsSession) {
  clearTtsTimer();
  detachCurrentUtteranceHandlers();
  if (currentTtsSession === session) {
    currentTtsSession = null;
    emitChange({ ...IDLE_STATE });
  }
  session.resolve();
}

function launchTtsUtterance(session: TtsSession, rawStartOffset: number) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    finishTtsSession(session);
    return;
  }

  const startOffset = snapToWordStart(session.fullText, rawStartOffset);
  const remaining = session.fullText.slice(startOffset);
  if (!remaining.trim()) {
    finishTtsSession(session);
    return;
  }

  clearTtsTimer();
  detachCurrentUtteranceHandlers();
  try {
    window.speechSynthesis.cancel();
  } catch {
    // ignore
  }

  session.baseOffset = startOffset;
  session.lastBoundaryChar = 0;
  session.pendingRestartOffset = null;

  const estimatedTotal = estimateTtsDuration(session.wordCount, session.rate, session.showProgress);
  const initialElapsed =
    session.showProgress && session.fullText.length > 0
      ? (startOffset / session.fullText.length) * estimatedTotal
      : 0;

  const utterance = new SpeechSynthesisUtterance(remaining);
  utterance.lang = 'en-GB';
  utterance.rate = session.rate;
  const voices = window.speechSynthesis.getVoices();
  const englishVoice =
    voices.find((v) => v.lang.startsWith('en-GB') && v.name.includes('Google')) ||
    voices.find((v) => v.lang.startsWith('en-US') && v.name.includes('Google')) ||
    voices.find((v) => v.lang.startsWith('en'));
  if (englishVoice) utterance.voice = englishVoice;

  currentUtterance = utterance;

  utterance.onboundary = (ev) => {
    if (currentUtterance !== utterance || currentTtsSession !== session) return;
    if (typeof ev.charIndex === 'number' && ev.charIndex >= 0) {
      session.lastBoundaryChar = ev.charIndex;
      if (session.showProgress && session.fullText.length > 0 && estimatedTotal > 0) {
        const absRatio = Math.min(
          0.98,
          Math.max(0, (session.baseOffset + ev.charIndex) / session.fullText.length),
        );
        const charElapsed = absRatio * estimatedTotal;
        if (Math.abs(charElapsed - playbackState.elapsedSec) >= 0.45) {
          ttsLastTickAt = Date.now();
          emitChange({
            ...playbackState,
            elapsedSec: charElapsed,
            durationSec: estimatedTotal,
          });
        }
      }
    }
  };

  utterance.onend = () => {
    if (currentUtterance === utterance && currentTtsSession === session) {
      finishTtsSession(session);
    }
  };

  utterance.onerror = () => {
    if (currentUtterance === utterance && currentTtsSession === session) {
      finishTtsSession(session);
    }
  };

  utterance.onpause = () => {
    if (currentUtterance === utterance && currentTtsSession === session) {
      emitChange({
        ...playbackState,
        status: 'paused',
        label: summarizeLabel(session.fullText, session.customLabel),
        source: 'tts',
      });
    }
  };

  utterance.onresume = () => {
    if (currentUtterance === utterance && currentTtsSession === session) {
      ttsLastTickAt = Date.now();
      emitChange({
        ...playbackState,
        status: 'playing',
        label: summarizeLabel(session.fullText, session.customLabel),
        source: 'tts',
      });
    }
  };

  emitChange({
    status: 'playing',
    label: summarizeLabel(session.fullText, session.customLabel),
    source: 'tts',
    elapsedSec: initialElapsed,
    durationSec: estimatedTotal,
    showProgress: session.showProgress,
  });

  if (session.showProgress) {
    startTtsProgressTicker(utterance);
  }
  window.speechSynthesis.speak(utterance);
}

export function stopAudioPlayback(): void {
  clearTtsTimer();
  clearHtmlListeners();
  detachCurrentUtteranceHandlers();
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }
  if (currentTtsSession) {
    const sess = currentTtsSession;
    currentTtsSession = null;
    sess.resolve();
  }
  if (activeHtmlAudio) {
    try {
      activeHtmlAudio.pause();
      activeHtmlAudio.currentTime = 0;
    } catch {
      // ignore
    }
    activeHtmlAudio = null;
  }
  if (playbackState.status !== 'idle') {
    emitChange({ ...IDLE_STATE });
  }
}

export function pauseAudioPlayback(): void {
  if (playbackState.status !== 'playing') return;
  if (playbackState.source === 'tts' && typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.pause();
      emitChange({ ...playbackState, status: 'paused' });
    } catch {
      stopAudioPlayback();
    }
  } else if (playbackState.source === 'html-audio' && activeHtmlAudio) {
    try {
      activeHtmlAudio.pause();
      emitChange({
        ...playbackState,
        status: 'paused',
        elapsedSec: Number.isFinite(activeHtmlAudio.currentTime)
          ? activeHtmlAudio.currentTime
          : playbackState.elapsedSec,
      });
    } catch {
      stopAudioPlayback();
    }
  }
}

export function resumeAudioPlayback(): void {
  if (playbackState.status !== 'paused') return;
  if (playbackState.source === 'tts' && typeof window !== 'undefined' && 'speechSynthesis' in window) {
    if (currentTtsSession && currentTtsSession.pendingRestartOffset !== null) {
      launchTtsUtterance(currentTtsSession, currentTtsSession.pendingRestartOffset);
      return;
    }
    try {
      ttsLastTickAt = Date.now();
      window.speechSynthesis.resume();
      emitChange({ ...playbackState, status: 'playing' });
    } catch {
      stopAudioPlayback();
    }
  } else if (playbackState.source === 'html-audio' && activeHtmlAudio) {
    activeHtmlAudio
      .play()
      .then(() => {
        emitChange({ ...playbackState, status: 'playing' });
      })
      .catch(() => {
        stopAudioPlayback();
      });
  }
}

export function togglePauseAudioPlayback(): void {
  if (playbackState.status === 'playing') {
    pauseAudioPlayback();
  } else if (playbackState.status === 'paused') {
    resumeAudioPlayback();
  }
}

export function setAudioPlaybackRate(rate: number): void {
  const safeRate = Math.min(2, Math.max(0.5, rate));
  if (playbackState.status === 'idle') return;

  if (playbackState.source === 'html-audio' && activeHtmlAudio) {
    activeHtmlAudio.playbackRate = safeRate;
    return;
  }

  if (playbackState.source === 'tts' && currentTtsSession) {
    if (Math.abs(currentTtsSession.rate - safeRate) < 0.01) return;
    const currentOffset = getCurrentTtsCharOffset(currentTtsSession);
    currentTtsSession.rate = safeRate;
    const nextDuration = estimateTtsDuration(
      currentTtsSession.wordCount,
      safeRate,
      currentTtsSession.showProgress,
    );
    const ratio =
      currentTtsSession.fullText.length > 0
        ? currentOffset / currentTtsSession.fullText.length
        : 0;

    if (playbackState.status === 'paused') {
      currentTtsSession.pendingRestartOffset = currentOffset;
      detachCurrentUtteranceHandlers();
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
      emitChange({
        ...playbackState,
        durationSec: nextDuration,
        elapsedSec: ratio * nextDuration,
      });
    } else {
      launchTtsUtterance(currentTtsSession, currentOffset);
    }
  }
}

export function seekAudioPlayback(fraction: number): void {
  const frac = Math.min(1, Math.max(0, fraction));
  if (playbackState.status === 'idle') return;

  if (playbackState.source === 'html-audio' && activeHtmlAudio) {
    const dur =
      Number.isFinite(activeHtmlAudio.duration) && activeHtmlAudio.duration > 0
        ? activeHtmlAudio.duration
        : playbackState.durationSec;
    if (dur > 0) {
      const targetTime = Math.min(Math.max(0, frac * dur), Math.max(0, dur - 0.05));
      activeHtmlAudio.currentTime = targetTime;
      emitChange({
        ...playbackState,
        elapsedSec: targetTime,
        durationSec: dur,
      });
    }
    return;
  }

  if (playbackState.source === 'tts' && currentTtsSession && currentTtsSession.showProgress) {
    const targetChar = snapToWordStart(
      currentTtsSession.fullText,
      Math.floor(frac * currentTtsSession.fullText.length),
    );
    if (playbackState.status === 'paused') {
      currentTtsSession.pendingRestartOffset = targetChar;
      detachCurrentUtteranceHandlers();
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
      emitChange({
        ...playbackState,
        elapsedSec: frac * playbackState.durationSec,
      });
    } else {
      launchTtsUtterance(currentTtsSession, targetChar);
    }
  }
}

export function attachHtmlAudioPlayback(
  audioEl: HTMLAudioElement,
  label: string,
  options?: { showProgress?: boolean },
): void {
  clearTtsTimer();
  detachCurrentUtteranceHandlers();
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }
  if (currentTtsSession) {
    const sess = currentTtsSession;
    currentTtsSession = null;
    sess.resolve();
  }
  if (activeHtmlAudio && activeHtmlAudio !== audioEl) {
    clearHtmlListeners();
    try {
      activeHtmlAudio.pause();
    } catch {
      // ignore
    }
  }
  activeHtmlAudio = audioEl;
  clearHtmlListeners();

  const readMetrics = () => {
    const dur = Number.isFinite(audioEl.duration) && audioEl.duration > 0 ? audioEl.duration : 0;
    const cur = Number.isFinite(audioEl.currentTime) ? audioEl.currentTime : 0;
    const explicitShow = options?.showProgress;
    const shouldShow = explicitShow !== undefined ? explicitShow : dur >= 3.5 || dur === 0;
    return { dur, cur, shouldShow };
  };

  const onTimeUpdate = () => {
    if (activeHtmlAudio !== audioEl || playbackState.status === 'idle') return;
    const { dur, cur, shouldShow } = readMetrics();
    emitChange({
      ...playbackState,
      elapsedSec: cur,
      durationSec: dur,
      showProgress: shouldShow,
    });
  };

  const onLoadedMetadata = () => {
    if (activeHtmlAudio !== audioEl || playbackState.status === 'idle') return;
    const { dur, cur, shouldShow } = readMetrics();
    emitChange({
      ...playbackState,
      elapsedSec: cur,
      durationSec: dur,
      showProgress: shouldShow,
    });
  };

  audioEl.addEventListener('timeupdate', onTimeUpdate);
  audioEl.addEventListener('loadedmetadata', onLoadedMetadata);
  detachHtmlListeners = () => {
    audioEl.removeEventListener('timeupdate', onTimeUpdate);
    audioEl.removeEventListener('loadedmetadata', onLoadedMetadata);
  };

  const { dur, cur, shouldShow } = readMetrics();
  emitChange({
    status: 'playing',
    label,
    source: 'html-audio',
    elapsedSec: cur,
    durationSec: dur,
    showProgress: shouldShow,
  });
}

export function syncHtmlAudioState(
  audioEl: HTMLAudioElement,
  status: 'playing' | 'paused' | 'idle',
  label: string,
): void {
  if (activeHtmlAudio && activeHtmlAudio !== audioEl) return;
  if (status === 'idle') {
    clearHtmlListeners();
    activeHtmlAudio = null;
    emitChange({ ...IDLE_STATE });
  } else {
    activeHtmlAudio = audioEl;
    const dur =
      Number.isFinite(audioEl.duration) && audioEl.duration > 0
        ? audioEl.duration
        : playbackState.durationSec;
    const cur = Number.isFinite(audioEl.currentTime)
      ? audioEl.currentTime
      : playbackState.elapsedSec;
    emitChange({
      status,
      label,
      source: 'html-audio',
      elapsedSec: cur,
      durationSec: dur,
      showProgress: dur >= 3.5 || dur === 0,
    });
  }
}

export function speakWithBrowserTts(
  text: string,
  rate = 0.95,
  customLabel?: string,
  options?: { forceProgress?: boolean },
): Promise<void> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      resolve();
      return;
    }
    try {
      stopAudioPlayback();
      const trimmed = text.trim();
      const wordCount = trimmed ? trimmed.split(/\s+/).length : 0;
      const isLongPassage =
        options?.forceProgress !== undefined
          ? options.forceProgress
          : trimmed.length > 45 && wordCount > 5;

      const session: TtsSession = {
        fullText: text,
        baseOffset: 0,
        lastBoundaryChar: 0,
        rate,
        customLabel,
        showProgress: isLongPassage,
        wordCount,
        pendingRestartOffset: null,
        resolve,
      };
      currentTtsSession = session;
      launchTtsUtterance(session, 0);
    } catch {
      clearTtsTimer();
      emitChange({ ...IDLE_STATE });
      resolve();
    }
  });
}

export function base64ToBlobUrl(base64: string, mimeType = 'audio/wav'): string {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const blob = new Blob([bytes], { type: mimeType });
  return URL.createObjectURL(blob);
}

export async function playDictionaryOrTts(word: string, audioUrl?: string): Promise<void> {
  if (audioUrl) {
    try {
      stopAudioPlayback();
      const audio = new Audio(audioUrl);
      activeHtmlAudio = audio;
      emitChange({
        status: 'playing',
        label: word,
        source: 'html-audio',
        elapsedSec: 0,
        durationSec: 0,
        showProgress: false,
      });
      audio.onended = () => {
        if (activeHtmlAudio === audio) {
          activeHtmlAudio = null;
          emitChange({ ...IDLE_STATE });
        }
      };
      audio.onerror = () => {
        if (activeHtmlAudio === audio) {
          activeHtmlAudio = null;
          emitChange({ ...IDLE_STATE });
        }
      };
      await audio.play();
      return;
    } catch {
      stopAudioPlayback();
    }
  }
  await speakWithBrowserTts(word, 0.95, word, { forceProgress: false });
}
