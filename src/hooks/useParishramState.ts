/** Read-only React bindings for the additive Parishram external state store.
 *
 * Legacy scripts remain the owners of state and persistence. This hook never
 * writes to localStorage, mutates snapshots, or subscribes to legacy DOM events.
 * Legacy callers must invoke notify() after mutations they want React to see.
 */
import { useCallback, useRef, useSyncExternalStore } from 'react';
import {
  getSnapshot,
  getServerSnapshot,
  subscribe,
  type ParishramStateSnapshot,
} from '../../engine/state-store';

export type ParishramSelector<T> = (snapshot: ParishramStateSnapshot) => T;
export type ParishramEquality<T> = (previous: T, next: T) => boolean;

/**
 * Subscribe to the whole immutable snapshot, or select a read-only slice.
 *
 * The selector's result is cached by snapshot identity. An optional equality
 * comparison can preserve a previous selected result when unrelated fields
 * change, preventing unnecessary React re-renders.
 *
 * Selectors must be pure. Avoid returning newly allocated objects on every
 * invocation unless you also supply a suitable equality comparison.
 */
export function useParishramState(): ParishramStateSnapshot;
export function useParishramState<T>(
  selector: ParishramSelector<T>,
  isEqual?: ParishramEquality<T>,
): T;
export function useParishramState<T>(
  selector?: ParishramSelector<T>,
  isEqual: ParishramEquality<T> = Object.is,
): T | ParishramStateSnapshot {
  const selectorRef = useRef(selector);
  const equalityRef = useRef(isEqual);
  selectorRef.current = selector;
  equalityRef.current = isEqual;

  const cacheRef = useRef<{
    source: ParishramStateSnapshot;
    selector: ParishramSelector<T> | undefined;
    value: T | ParishramStateSnapshot;
  } | null>(null);

  const selectSnapshot = useCallback((source: ParishramStateSnapshot): T | ParishramStateSnapshot => {
    const currentSelector = selectorRef.current;
    const previous = cacheRef.current;
    if (previous && previous.source === source && previous.selector === currentSelector) {
      return previous.value;
    }
    const next = currentSelector ? currentSelector(source) : source;
    const value = previous && previous.selector === currentSelector &&
      equalityRef.current(previous.value as T, next as T)
      ? previous.value : next;
    cacheRef.current = { source, selector: currentSelector, value };
    return value;
  }, []);

  const getSelectedSnapshot = useCallback(() => selectSnapshot(getSnapshot()), [selectSnapshot]);
  const getSelectedServerSnapshot = useCallback(() => selectSnapshot(getServerSnapshot()), [selectSnapshot]);

  return useSyncExternalStore(subscribe, getSelectedSnapshot, getSelectedServerSnapshot);
}

/** Convenient typed selector for a top-level snapshot field. */
export function selectParishramField<K extends keyof ParishramStateSnapshot>(
  field: K,
): ParishramSelector<ParishramStateSnapshot[K]> {
  return snapshot => snapshot[field];
}
