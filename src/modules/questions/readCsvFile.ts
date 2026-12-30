
/**
 * Safely reads CSV files exported from Microsoft Excel.
 *
 * Supports:
 * - UTF-8
 * - UTF-8 with BOM
 * - UTF-16 LE
 * - UTF-16 BE
 * - Windows-1252
 *
 * Preserves mathematical symbols such as:
 * √, ², ³, ÷, ×, π, ≤, ≥
 */
export async function readCsvFile(file: File): Promise<string> {
  const bytes = new Uint8Array(await file.arrayBuffer());

  // UTF-16 Little Endian
  if (
    bytes.length >= 2 &&
    bytes[0] === 0xff &&
    bytes[1] === 0xfe
  ) {
    return new TextDecoder("utf-16le").decode(
      bytes.subarray(2)
    );
  }

  // UTF-16 Big Endian
  if (
    bytes.length >= 2 &&
    bytes[0] === 0xfe &&
    bytes[1] === 0xff
  ) {
    return new TextDecoder("utf-16be").decode(
      bytes.subarray(2)
    );
  }

  // Remove UTF-8 BOM if present.
  const utf8Bytes =
    bytes.length >= 3 &&
    bytes[0] === 0xef &&
    bytes[1] === 0xbb &&
    bytes[2] === 0xbf
      ? bytes.subarray(3)
      : bytes;

  // First try strict UTF-8 decoding.
  try {
    return new TextDecoder("utf-8", {
      fatal: true,
    }).decode(utf8Bytes);
  } catch {
    // Fallback for older Excel CSV exports.
    return new TextDecoder("windows-1252").decode(
      utf8Bytes
    );
  }
}
