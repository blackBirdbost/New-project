import { typeLabels, type QuestionType } from "./questionService";

export interface ImportError { row: number; message: string }

export type ImportKind = QuestionType | "mixed";

export const kindLabels: Record<ImportKind, string> = {
  mixed: "Mixed (all types in one file)",
  ...typeLabels,
};

const OPTIONAL = ["Explanation", "Marks", "Difficulty", "Case_Sensitive", "Partial_Marks"];

export const templateHeaders: Record<QuestionType, string[]> = {
  mcq: ["Question_Type", "Question", "Option_A", "Option_B", "Option_C", "Option_D", "Correct_Answer", "Explanation", "Marks", "Difficulty"],
  fill_blank: ["Question_Type", "Question", "Accepted_Answers", "Case_Sensitive", "Explanation", "Marks", "Difficulty"],
  matching: ["Question_Type", "Question", "Pairs", "Partial_Marks", "Explanation", "Marks", "Difficulty"],
  written: ["Question_Type", "Question", "Marking_Guide", "Explanation", "Marks", "Difficulty"],
};

const mixedHeaders = [
  "Question_Type", "Question", "Option_A", "Option_B", "Option_C", "Option_D", "Correct_Answer",
  "Accepted_Answers", "Case_Sensitive", "Pairs", "Partial_Marks", "Marking_Guide",
  "Explanation", "Marks", "Difficulty",
];

const examples: Record<QuestionType, string[][]> = {
  mcq: [["mcq", "Which organelle produces most of the cell's ATP?", "Mitochondria", "Ribosome", "Nucleus", "Chloroplast", "A", "Mitochondria carry out cellular respiration.", "1", "easy"]],
  fill_blank: [["fill_blank", "The capital of France is ____.", "Paris|paris", "false", "Paris has been the capital for centuries.", "1", "easy"]],
  matching: [["matching", "Match each country to its capital.", "France=Paris;Italy=Rome;Spain=Madrid", "true", "", "3", "medium"]],
  written: [["written", "Explain why the sky is blue.", "Sunlight is scattered by air molecules; blue light scatters most (Rayleigh scattering).", "", "5", "hard"]],
};

export const formatHelp: Record<ImportKind, string> = {
  mixed: "One file with any mix of types. Set Question_Type on each row to mcq, fill_blank, matching or written, and fill only the columns that type needs; leave the others empty.",
  mcq: "Correct_Answer is A, B, C or D.",
  fill_blank: "Accepted_Answers: separate blanks with ; and alternative answers with | (example: Paris|paris;Lyon). Case_Sensitive is true or false.",
  matching: "Pairs: write left=right and separate pairs with ; (items cannot contain = or ;). Partial_Marks is true or false.",
  written: "Marking_Guide holds the expected answer. Teachers grade written answers.",
};

const quote = (v: string) => (/[",\n\r]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);

export function templateCsv(kind: ImportKind): string {
  if (kind === "mixed") {
    const rows = (Object.keys(templateHeaders) as QuestionType[]).map((t) => {
      const rec: Record<string, string> = {};
      templateHeaders[t].forEach((h, i) => { rec[h] = examples[t][0][i]; });
      return mixedHeaders.map((h) => rec[h] ?? "");
    });
    return [mixedHeaders, ...rows].map((r) => r.map(quote).join(",")).join("\r\n") + "\r\n";
  }
  return [templateHeaders[kind], ...examples[kind]].map((r) => r.map(quote).join(",")).join("\r\n") + "\r\n";
}

export function parseCsv(input: string): string[][] {
  const s = input.replace(/^\uFEFF/, "");
  const first = s.split(/\r?\n/, 1)[0] ?? "";
  const delim = first.includes(",") ? "," : first.includes(";") ? ";" : ",";
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (inQuotes) {
      if (ch === '"') {
        if (s[i + 1] === '"') { field += '"'; i++; } else inQuotes = false;
      } else field += ch;
    } else if (ch === '"') inQuotes = true;
    else if (ch === delim) { row.push(field); field = ""; }
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && s[i + 1] === "\n") i++;
      row.push(field); field = ""; rows.push(row); row = [];
    } else field += ch;
  }
  if (field !== "" || row.length > 0) { row.push(field); rows.push(row); }
  return rows;
}

const isTrue = (v: string) => ["true", "yes", "y", "1"].includes(v.trim().toLowerCase());
const isType = (v: string): v is QuestionType => v in templateHeaders;

export interface BuiltRows {
  fatal?: string;
  rows: Record<string, unknown>[];
  errors: ImportError[];
}

// Turns CSV text into the JSON that the database function checks and saves.
export function buildImportRows(kind: ImportKind, text: string): BuiltRows {
  const table = parseCsv(text);
  if (table.length < 2) return { fatal: "The file has no data rows.", rows: [], errors: [] };

  const header = table[0].map((h) => h.trim().toLowerCase());
  const col = (name: string) => header.indexOf(name.toLowerCase());
  const requiredFor = (t: QuestionType) =>
    templateHeaders[t].filter((h) => !OPTIONAL.includes(h));

  // Which types must have their columns present?
  let typesToCheck: QuestionType[];
  if (kind === "mixed") {
    if (col("Question_Type") < 0 || col("Question") < 0) {
      return { fatal: "Missing column: Question_Type or Question. Download the mixed template and use its header row.", rows: [], errors: [] };
    }
    const found = new Set<QuestionType>();
    table.slice(1).forEach((cells) => {
      const t = (cells[col("Question_Type")] ?? "").trim().toLowerCase();
      if (isType(t)) found.add(t);
    });
    typesToCheck = [...found];
  } else {
    typesToCheck = [kind];
  }
  const missing = [...new Set(typesToCheck.flatMap(requiredFor))].filter((h) => col(h) < 0);
  if (missing.length > 0) {
    return { fatal: `Missing column${missing.length > 1 ? "s" : ""}: ${missing.join(", ")}. Download the template and use its header row.`, rows: [], errors: [] };
  }

  const rows: Record<string, unknown>[] = [];
  const errors: ImportError[] = [];

  for (let i = 1; i < table.length; i++) {
    const cells = table[i];
    if (cells.every((c) => c.trim() === "")) continue;
    const rowNo = i + 1; // the header is row 1, like in a spreadsheet
    const get = (name: string) => (col(name) >= 0 ? (cells[col(name)] ?? "").trim() : "");

    const fileType = get("Question_Type").toLowerCase();
    let type: QuestionType;
    if (kind === "mixed") {
      if (!isType(fileType)) {
        errors.push({ row: rowNo, message: `Question_Type is "${fileType || "empty"}". Use mcq, fill_blank, matching or written` });
        continue;
      }
      type = fileType;
    } else {
      if (fileType !== kind) {
        errors.push({ row: rowNo, message: `Question_Type is "${fileType || "empty"}" but this import is for ${kind}` });
        continue;
      }
      type = kind;
    }

    const rawMarks = get("Marks");
    const data: Record<string, unknown> = {
      _row: rowNo,
      type,
      statement: get("Question"),
      explanation: get("Explanation"),
      marks: rawMarks === "" ? 1 : Number.isFinite(Number(rawMarks)) ? Number(rawMarks) : rawMarks,
      difficulty: get("Difficulty").toLowerCase() || "medium",
    };

    if (type === "mcq") {
      const correct = get("Correct_Answer").toUpperCase();
      data.options = ["A", "B", "C", "D"].map((l) => ({ label: l, text: get(`Option_${l}`), correct: l === correct }));
    } else if (type === "fill_blank") {
      data.answers = get("Accepted_Answers").split(";").flatMap((blank, bi) =>
        blank.split("|").map((t) => t.trim()).filter(Boolean).map((text) => ({ blank: bi + 1, text }))
      );
      data.case_sensitive = isTrue(get("Case_Sensitive"));
    } else if (type === "matching") {
      data.pairs = get("Pairs").split(";").map((p) => {
        const k = p.indexOf("=");
        return k < 0 ? { left: p.trim(), right: "" } : { left: p.slice(0, k).trim(), right: p.slice(k + 1).trim() };
      }).filter((p) => p.left || p.right);
      data.partial_marks = isTrue(get("Partial_Marks"));
    } else {
      data.marking_guide = get("Marking_Guide");
    }
    rows.push(data);
  }

  if (rows.length === 0 && errors.length === 0) return { fatal: "The file has no data rows.", rows, errors };
  return { rows, errors };
}
