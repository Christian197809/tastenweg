import { openDB, type IDBPDatabase } from 'idb';

/** Eine einfache Schlüssel-Wert-Ablage in IndexedDB („kv“). */
const DB_NAME = 'tastenweg';
const STORE = 'kv';

let dbPromise: Promise<IDBPDatabase> | null = null;

function db(): Promise<IDBPDatabase> {
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, 1, {
      upgrade(d) {
        if (!d.objectStoreNames.contains(STORE)) d.createObjectStore(STORE);
      },
    });
  }
  return dbPromise;
}

export async function kvGet<T>(key: string): Promise<T | undefined> {
  try {
    return (await (await db()).get(STORE, key)) as T | undefined;
  } catch (err) {
    console.warn('IndexedDB nicht lesbar', err);
    return undefined;
  }
}

export async function kvSet<T>(key: string, value: T): Promise<void> {
  try {
    await (await db()).put(STORE, value, key);
  } catch (err) {
    console.warn('IndexedDB nicht schreibbar', err);
  }
}

export async function kvDelete(key: string): Promise<void> {
  try {
    await (await db()).delete(STORE, key);
  } catch (err) {
    console.warn('IndexedDB: Löschen fehlgeschlagen', err);
  }
}

/** Nur für Tests: Verbindung vergessen. */
export function resetDbForTests(): void {
  dbPromise = null;
}
