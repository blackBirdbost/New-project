import { fetchMaterialBlob } from "./secureFetch";
import {
  deleteCachedPdf, getCachedPdf, hasCachedPdf, listCachedKeys, putCachedPdf, requestPersistence,
} from "./offlineStore";

export interface PdfRef {
  file_path: string;
  file_name: string;
  file_size_bytes?: number | null;
  external_url?: string | null;
}

export type Progress = (percent: number | null, loaded: number) => void;
export interface ProgressState { percent: number | null; loaded: number }

const inFlight = new Map<string, Promise<Blob>>();
const listeners = new Map<string, Set<Progress>>();
const latest = new Map<string, ProgressState>();

function emit(key: string, percent: number | null, loaded: number) {
  latest.set(key, { percent, loaded });
  listeners.get(key)?.forEach((cb) => cb(percent, loaded));
}

// Subscribe to a file's download progress. Gets the current state straight away.
export function watchProgress(key: string, cb: Progress): () => void {
  let set = listeners.get(key);
  if (!set) {
    set = new Set();
    listeners.set(key, set);
  }
  set.add(cb);
  const now = latest.get(key);
  if (now) cb(now.percent, now.loaded);
  return () => {
    set!.delete(cb);
    if (set!.size === 0) listeners.delete(key);
  };
}

async function loadInner(m: PdfRef): Promise<Blob> {
  const cached = await getCachedPdf(m.file_path).catch(() => null);
  if (cached) {
    emit(m.file_path, 100, cached.size);
    return cached.blob;
  }

  const running = inFlight.get(m.file_path);
  if (running) return running;

  emit(m.file_path, 0, 0);
  const job = fetchMaterialBlob(m.file_path, m.file_size_bytes, (p, l) => emit(m.file_path, p, l))
    .then(async (blob) => {
      try {
        await requestPersistence();
        await putCachedPdf({
          key: m.file_path,
          name: m.file_name,
          size: blob.size,
          savedAt: Date.now(),
          blob,
        });
      } catch {
        // Saving failed, but the file still opens now.
      }
      return blob;
    })
    .finally(() => inFlight.delete(m.file_path));

  inFlight.set(m.file_path, job);
  return job;
}

// Loads the file (from the phone, or from the server and saved). Any progress callback
// receives the same updates as every other screen showing this file.
export async function loadPdf(m: PdfRef, onProgress?: Progress): Promise<Blob> {
  const off = onProgress ? watchProgress(m.file_path, onProgress) : null;
  try {
    return await loadInner(m);
  } finally {
    off?.();
  }
}

export async function loadOfflinePdf(m: PdfRef): Promise<Blob> {
  const cached = await getCachedPdf(m.file_path);
  if (!cached) throw new Error("This file is not saved on this phone. Tap Save offline first.");
  return cached.blob;
}

export async function isSavedOffline(m: PdfRef): Promise<boolean> {
  return hasCachedPdf(m.file_path).catch(() => false);
}

export async function prefetchPdf(m: PdfRef): Promise<boolean> {
  try {
    await loadPdf(m);
  } catch {
    // The check below decides the result.
  }
  return isSavedOffline(m);
}

export async function saveOffline(m: PdfRef, onProgress?: Progress): Promise<void> {
  await loadPdf(m, onProgress);
}

export async function removeOfflineCopy(m: PdfRef): Promise<void> {
  await deleteCachedPdf(m.file_path);
}

export async function openPdf(m: PdfRef, onProgress?: Progress): Promise<void> {
  const tab = window.open("", "_blank");
  try {
    const blob = await loadPdf(m, onProgress);
    const url = URL.createObjectURL(blob);
    if (tab) tab.location.href = url;
    else window.location.href = url;
    setTimeout(() => URL.revokeObjectURL(url), 10 * 60 * 1000);
  } catch (e) {
    tab?.close();
    throw e;
  }
}

export async function downloadPdf(m: PdfRef, onProgress?: Progress): Promise<void> {
  const blob = await loadPdf(m, onProgress);
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = m.file_name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function openOfflinePdf(m: PdfRef): Promise<void> {
  const tab = window.open("", "_blank");
  try {
    const blob = await loadOfflinePdf(m);
    const url = URL.createObjectURL(blob);
    if (tab) tab.location.href = url;
    else window.location.href = url;
    setTimeout(() => URL.revokeObjectURL(url), 10 * 60 * 1000);
  } catch (e) {
    tab?.close();
    throw e;
  }
}

export async function pruneOffline(validPaths: string[]): Promise<void> {
  try {
    const keep = new Set(validPaths);
    const keys = await listCachedKeys();
    await Promise.all(keys.filter((k) => !keep.has(k)).map((k) => deleteCachedPdf(k)));
  } catch {
    // Not critical.
  }
}
