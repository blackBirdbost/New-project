import { getMaterialUrl } from "./materialService";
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

async function fetchPdf(m: PdfRef, onProgress?: Progress): Promise<Blob> {
  const url = await getMaterialUrl(m.file_path);

  let res: Response;
  try {
    res = await fetch(url);
  } catch (e) {
    const reason = e instanceof Error ? e.message : "unknown error";
    throw new Error(`Could not reach the file server (${reason}). Check the internet connection and try again.`);
  }

  if (!res.ok) {
    throw new Error(`The file could not be loaded (server error ${res.status}).`);
  }

  const total = Number(res.headers.get("content-length")) || m.file_size_bytes || 0;

  if (!res.body) {
    const buffer = await res.arrayBuffer();
    onProgress?.(100, buffer.byteLength);
    return new Blob([buffer], { type: "application/pdf" });
  }

  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let loaded = 0;

  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) {
      chunks.push(value);
      loaded += value.byteLength;
      if (total > 0) onProgress?.(Math.min(99, Math.round((loaded / total) * 100)), loaded);
      else onProgress?.(null, loaded);
    }
  }

  onProgress?.(100, loaded);
  return new Blob(chunks as unknown as BlobPart[], { type: "application/pdf" });
}

// Returns the file from the phone if saved. Otherwise downloads it and saves it.
export async function loadPdf(m: PdfRef, onProgress?: Progress): Promise<Blob> {
  const cached = await getCachedPdf(m.file_path).catch(() => null);
  if (cached) {
    onProgress?.(100, cached.size);
    return cached.blob;
  }

  const running = inFlight.get(m.file_path);
  if (running) return running;

  const job = fetchPdf(m, onProgress)
    .then(async (blob) => {
      await requestPersistence();
      await putCachedPdf({
        key: m.file_path,
        name: m.file_name,
        size: blob.size,
        savedAt: Date.now(),
        blob,
      });
      return blob;
    })
    .finally(() => inFlight.delete(m.file_path));

  inFlight.set(m.file_path, job);
  return job;
}

// Reads only from the phone. Never touches the network.
export async function loadOfflinePdf(m: PdfRef): Promise<Blob> {
  const cached = await getCachedPdf(m.file_path);
  if (!cached) {
    throw new Error("This file is not saved on this phone. Tap Save offline first.");
  }
  return cached.blob;
}

// True only if the file is really stored on this phone.
export async function isSavedOffline(m: PdfRef): Promise<boolean> {
  return hasCachedPdf(m.file_path).catch(() => false);
}

// Saves the file in the background. Returns whether it really got saved.
export async function prefetchPdf(m: PdfRef): Promise<boolean> {
  try {
    await loadPdf(m);
  } catch {
    // Fall through: the check below decides the result.
  }
  return isSavedOffline(m);
}

export async function saveOffline(m: PdfRef, onProgress?: Progress): Promise<void> {
  await loadPdf(m, onProgress);
}

export async function removeOfflineCopy(m: PdfRef): Promise<void> {
  await deleteCachedPdf(m.file_path);
}

function triggerSave(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function downloadPdf(m: PdfRef, onProgress?: Progress): Promise<void> {
  const blob = await loadPdf(m, onProgress);
  triggerSave(blob, m.file_name);
}

function showBlob(tab: Window | null, blob: Blob) {
  const url = URL.createObjectURL(blob);
  if (tab) tab.location.href = url;
  else window.location.href = url;
  setTimeout(() => URL.revokeObjectURL(url), 10 * 60 * 1000);
}

export async function openPdf(m: PdfRef, onProgress?: Progress): Promise<void> {
  const tab = window.open("", "_blank");
  try {
    const blob = await loadPdf(m, onProgress);
    showBlob(tab, blob);
  } catch (e) {
    tab?.close();
    throw e;
  }
}

export async function openOfflinePdf(m: PdfRef): Promise<void> {
  const tab = window.open("", "_blank");
  try {
    const blob = await loadOfflinePdf(m);
    showBlob(tab, blob);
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
    // Not critical. Old copies are cleaned up on a later visit.
  }
}
