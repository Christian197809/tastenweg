import { useEffect, useState } from 'preact/hooks';
import { kvGet, kvSet } from './db';

/**
 * Kleiner reaktiver Speicher: Wert im Arbeitsspeicher, dauerhaft in IndexedDB,
 * Komponenten abonnieren Änderungen über useStore().
 */
export interface Store<T> {
  readonly key: string;
  /** Auf einen anderen Speicherschlüssel umschalten (z. B. anderes Profil) und laden. */
  setKey(key: string): Promise<void>;
  get(): T;
  set(next: T | ((prev: T) => T)): void;
  replace(value: unknown): void;
  load(): Promise<void>;
  subscribe(cb: (v: T) => void): () => void;
}

export function createStore<T>(initialKey: string, defaults: () => T, normalize: (raw: unknown) => T): Store<T> {
  let key = initialKey;
  let value = defaults();
  const subs = new Set<(v: T) => void>();
  const emit = () => subs.forEach((cb) => cb(value));

  const store: Store<T> = {
    get key() {
      return key;
    },
    async setKey(next) {
      key = next;
      await store.load();
    },
    get: () => value,
    set(next) {
      value = typeof next === 'function' ? (next as (p: T) => T)(value) : next;
      emit();
      void kvSet(key, value);
    },
    replace(raw) {
      value = normalize(raw);
      emit();
      void kvSet(key, value);
    },
    async load() {
      const raw = await kvGet<unknown>(key);
      value = raw === undefined ? defaults() : normalize(raw);
      emit();
    },
    subscribe(cb) {
      subs.add(cb);
      return () => subs.delete(cb);
    },
  };
  return store;
}

export function useStore<T>(store: Store<T>): T {
  const [v, setV] = useState(store.get());
  useEffect(() => {
    setV(store.get());
    return store.subscribe(setV);
  }, [store]);
  return v;
}

export function isObject(x: unknown): x is Record<string, unknown> {
  return typeof x === 'object' && x !== null && !Array.isArray(x);
}
