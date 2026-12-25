const DB_NAME = "smart-exam-offline";
const STORE = "pdfs";

export interface CachedPdf {
  key: string;
  name: string;
  size: number;
  savedAt: number;
  blob: Blob;
}

let dbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains(STORE)) {
          req.result.createObjectStore(STORE, { keyPath: "key" });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => {
        dbPromise = null;
        reject(req.error);
      };
    });
  }
  return dbPromise;
}

function run<T>(mode: IDBTransactionMode, make: (store: IDBObjectStore) => IDBRequest): Promise<T> {
  return openDb().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const tx = db.transaction(STORE, mode);
        const req = make(tx.objectStore(STORE));
        req.onsuccess = () => resolve(req.result as T);
        req.onerror = () => reject(req.error);
      })
  );
}

export async function getCachedPdf(key: string): Promise<CachedPdf | null> {
  const row = await run<CachedPdf | undefined>("readonly", (s) => s.get(key));
  return row ?? null;
}

export async function hasCachedPdf(key: string): Promise<boolean> {
  const count = await run<number>("readonly", (s) => s.count(key));
  return count > 0;
}

export async function putCachedPdf(row: CachedPdf): Promise<void> {
  await run("readwrite", (s) => s.put(row));
}

export async function deleteCachedPdf(key: string): Promise<void> {
  await run("readwrite", (s) => s.delete(key));
}

export async function listCachedKeys(): Promise<string[]> {
  const keys = await run<IDBValidKey[]>("readonly", (s) => s.getAllKeys());
  return keys.map((k) => String(k));
}

// Asks the browser not to delete saved files when storage runs low.
export async function requestPersistence(): Promise<void> {
  try {
    await navigator.storage?.persist?.();
  } catch {
    // Not supported on this browser. Files still save.
  }
}
