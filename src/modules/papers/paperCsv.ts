import { parseCsv } from "@/modules/questions/csv";

export const paperHeaders = [
  "Question", "Option_A", "Option_B", "Option_C", "Option_D",
  "Correct_Answer", "Answer", "Explanation", "Question_Type",
];

const examples: string[][] = [
  ["Which organelle produces most of the cell's ATP?", "Mitochondria", "Ribosome", "Nucleus", "Chloroplast", "A", "Mitochondria",
    "Mitochondria carry out cellular respiration, which is where most ATP is made.", "mcq"],
  ["What is 7 x 8?", "54", "56", "58", "64", "B", "56", "Seven multiplied by eight equals 56.", "mcq"],
];

const quote = (v: string) => (/[",\n\r]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);

export function paperTemplateCsv(): string {
  return [paperHeaders, ...examples].map((r) => r.map(quote).join(",")).join("\r\n") + "\r\n";
}

export interface PaperRows {
  fatal?: string;
  rows: Record<string, unknown>[];
}

// Turns CSV text into the rows the database checks and saves.
export function buildPaperRows(text: string): PaperRows {
  const table = parseCsv(text);
  if (table.length < 2) return { fatal: "The file has no question rows.", rows: [] };

  const header = table[0].map((h) => h.trim().toLowerCase());
  const col = (name: string) => header.indexOf(name.toLowerCase());
  const missing = paperHeaders.filter((h) => col(h) < 0);
  if (missing.length > 0) {
    return { fatal: `Missing column${missing.length > 1 ? "s" : ""}: ${missing.join(", ")}. Download the template and keep its first row.`, rows: [] };
  }

  const rows: Record<string, unknown>[] = [];
  for (let i = 1; i < table.length; i++) {
    const cells = table[i];
    if (cells.every((c) => c.trim() === "")) continue;
    const get = (name: string) => (cells[col(name)] ?? "").trim();
    rows.push({
      _row: i + 1, // the header is row 1, like in a spreadsheet
      question: get("Question"),
      option_a: get("Option_A"),
      option_b: get("Option_B"),
      option_c: get("Option_C"),
      option_d: get("Option_D"),
      correct_answer: get("Correct_Answer").toUpperCase(),
      answer: get("Answer"),
      explanation: get("Explanation"),
      question_type: get("Question_Type").toLowerCase(),
    });
  }
  if (rows.length === 0) return { fatal: "The file has no question rows.", rows };
  return { rows };
}
