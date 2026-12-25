import { fetchMaterialBlob } from "./secureFetch";
import {
  deleteCachedPdf, getCachedPdf, hasCachedPdf, listCachedKeys, putCachedPdf, requestPersistence,
} from "./offlineStore";

export interface PdfRef {
  file_path: string;
  file_name: string;
  file_size_bytes?: number | null;
}

export type Progress = (percent: number | null, loaded: number) => void;

const inFlight = new Map<string, Promise<Blob>>();

// Returns the file from the phone if saved. Otherwise loads it through /api/pdf and saves it.
export async function loadPdf(m: PdfRef, onProgress?: Progress): Promise<Blob> {
  const cached = await getCachedPdf(m.file_path).catch(() => null);
  if (cached) {
    onProgress?.(100, cached.size);
    return cached.blob;
  }

  const running = inFlight.get(m.file_path);
  if (running) return running;

  const job = fetchMaterialBlob(m.file_path, m.file_size_bytes, onProgress)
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
        // Saving offline failed, but the file still opens now.
      }
      return blob;
    })
    .finally(() => inFlight.delete(m.file_path));

  inFlight.set(m.file_path, job);
  return job;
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

// Read: opens the file in a new tab from the app's own blob.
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

// Download: saves the file to the phone's Downloads.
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

// Read offline: opens the copy saved on this phone, with no network.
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
