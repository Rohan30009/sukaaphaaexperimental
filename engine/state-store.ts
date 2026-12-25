/**
 * Additive external-store bridge. Legacy lexical state remains owned by js/state.js;
 * persistent writes remain owned by window.SukaphaStore.
 *
 * IMPORTANT: classic-script mutations do not automatically emit notifications.
 * Call notify() after legacy changes if a React consumer must observe them.
 */
export interface ParishramStateSnapshot {
  readonly currentView: string;
  readonly activeThemeId: string;
  readonly lastApscMainsPaper: string;
  readonly progress: Readonly<Record<string, unknown>>;
  readonly preQuizAttempts: Readonly<Record<string, unknown>>;
  readonly themes: readonly unknown[];
  readonly topicCount: number;
  readonly questionCount: number;
}

interface LegacyStateAccess {
  getCurrentView(): string;
  getActiveThemeId(): string;
  getLastApscMainsPaper(): string;
  getProgressSnapshot(): Record<string, unknown>;
  getPreQuizAttemptsSnapshot(): Record<string, unknown>;
  getThemeDefinitions(): unknown[];
  getTopicCount(): number;
  getQuestionCount(): number;
}

interface LegacyStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

type LegacyWindow = Window & {
  SukaphaStateAccess?: LegacyStateAccess;
  SukaphaStore?: LegacyStore;
};

const PROGRESS_KEY = 'apsc_mains_master_tracker_v1';
const PRE_QUIZ_KEY = 'apsc_pre_quiz_attempts_v2';
const listeners = new Set<() => void>();

// A stable immutable fallback is essential for useSyncExternalStore during SSR.
const EMPTY: ParishramStateSnapshot = Object.freeze({
  currentView: '', activeThemeId: '', lastApscMainsPaper: '',
  progress: Object.freeze({}), preQuizAttempts: Object.freeze({}),
  themes: Object.freeze([]), topicCount: 0, questionCount: 0
});
let cached: ParishramStateSnapshot = EMPTY;
let signature = '';
let storageListening = false;

function browser(): LegacyWindow | undefined {
  return typeof window === 'undefined' ? undefined : window as LegacyWindow;
}

function deepFreeze<T>(value: T): T {
  if (value !== null && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const item of Object.values(value)) deepFreeze(item);
  }
  return value;
}

function readLegacy(): ParishramStateSnapshot {
  const api = browser()?.SukaphaStateAccess;
  if (!api) return EMPTY;
  return deepFreeze({
    currentView: api.getCurrentView(),
    activeThemeId: api.getActiveThemeId(),
    lastApscMainsPaper: api.getLastApscMainsPaper(),
    progress: api.getProgressSnapshot(),
    preQuizAttempts: api.getPreQuizAttemptsSnapshot(),
    themes: api.getThemeDefinitions(),
    topicCount: api.getTopicCount(),
    questionCount: api.getQuestionCount()
  });
}

/** Stable identity between changes, including repeated React renders. */
export function getSnapshot(): ParishramStateSnapshot {
  const next = readLegacy();
  const nextSignature = JSON.stringify(next);
  if (nextSignature !== signature) {
    cached = next;
    signature = nextSignature;
  }
  return cached;
}

/** Called by explicit writes and by cross-tab storage events. */
export function notify(_key?: string): void {
  // Always emit: an external storage event may precede legacy in-memory refresh.
  // React will compare the stable snapshot and skip renders when unchanged.
  getSnapshot();
  for (const listener of [...listeners]) listener();
}

function onStorage(event: StorageEvent): void {
  const win = browser();
  if (!win || (event.storageArea !== null && event.storageArea !== win.localStorage)) return;
  if (event.key === null || event.key === PROGRESS_KEY || event.key === PRE_QUIZ_KEY) {
    // Storage events never update the classic-script lexical variables.
    // Do not overwrite them: legacy state ownership and semantics are preserved.
    notify(event.key ?? undefined);
  }
}

/** Subscribe without requiring React or replacing legacy globals. */
export function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  const win = browser();
  if (win && !storageListening && typeof win.addEventListener === 'function') {
    win.addEventListener('storage', onStorage);
    storageListening = true;
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && storageListening && win) {
      win.removeEventListener('storage', onStorage);
      storageListening = false;
    }
  };
}

/** Exact raw storage operations delegated to the existing legacy adapter. */
export function getItem(key: string): string | null {
  const store = browser()?.SukaphaStore;
  if (!store) throw new Error('SukaphaStore is not initialized');
  return store.getItem(key);
}
export function setItem(key: string, value: string): void {
  const store = browser()?.SukaphaStore;
  if (!store) throw new Error('SukaphaStore is not initialized');
  store.setItem(key, value);
  notify(key);
}
export function removeItem(key: string): void {
  const store = browser()?.SukaphaStore;
  if (!store) throw new Error('SukaphaStore is not initialized');
  store.removeItem(key);
  notify(key);
}

/** Server snapshot used by useSyncExternalStore in Step 04 Batch 2. */
export function getServerSnapshot(): ParishramStateSnapshot { return EMPTY; }
