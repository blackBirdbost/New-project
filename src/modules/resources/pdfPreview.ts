import { loadPdf, type PdfRef } from "./pdfLoader";

const PDFJS_URL = "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.4.168/build/pdf.mjs";
const PDFJS_WORKER = "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.4.168/build/pdf.worker.mjs";

let libPromise: Promise<any> | null = null;

function loadPdfJs(): Promise<any> {
  if (!libPromise) {
    libPromise = import(/* @vite-ignore */ PDFJS_URL).then((lib: any) => {
      lib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER;
      return lib;
    });
    libPromise.catch(() => {
      libPromise = null;
    });
  }
  return libPromise;
}

// Keeps rendered first pages in memory for this visit.
const imageCache = new Map<string, string>();

// Returns a PNG image of page 1. Uses the saved copy when the phone has one.
export async function firstPageImage(m: PdfRef, width = 600): Promise<string> {
  const cached = imageCache.get(m.file_path);
  if (cached) return cached;

  const blob = await loadPdf(m);
  const lib = await loadPdfJs();
  const pdf = await lib.getDocument({ data: await blob.arrayBuffer() }).promise;

  try {
    const page = await pdf.getPage(1);
    const base = page.getViewport({ scale: 1 });
    const viewport = page.getViewport({ scale: width / base.width });

    const canvas = document.createElement("canvas");
    canvas.width = Math.floor(viewport.width);
    canvas.height = Math.floor(viewport.height);
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Preview is not supported on this phone.");

    await page.render({ canvasContext: ctx, viewport }).promise;
    const url = canvas.toDataURL("image/png");
    imageCache.set(m.file_path, url);
    return url;
  } finally {
    pdf.destroy?.();
  }
}
