
import { fetchMaterialBlob } from "./secureFetch";

// Downloads through the secure PDF endpoint and reports progress.
export async function downloadWithProgress(
  material: {
    file_path: string;
    file_name: string;
    file_size_bytes?: number | null;
  },
  onProgress: (percent: number | null, loadedBytes: number) => void
): Promise<void> {
  const blob = await fetchMaterialBlob(
    material.file_path,
    material.file_size_bytes,
    onProgress
  );

  if (!blob || blob.size === 0) {
    throw new Error("The downloaded PDF is empty.");
  }

  onProgress(100, blob.size);

  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = objectUrl;
  link.download = material.file_name;

  document.body.appendChild(link);
  link.click();
  link.remove();

  window.setTimeout(() => {
    URL.revokeObjectURL(objectUrl);
  }, 1000);
}
