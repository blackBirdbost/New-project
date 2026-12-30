
import { photoUrl } from "@/modules/profile/profileService";
import type { StudentBlock } from "./studentOfficialService";

const JSPDF_URL = "https://cdn.jsdelivr.net/npm/jspdf@2.5.1/+esm";
const QR_URL = "https://cdn.jsdelivr.net/npm/qrcode@1.5.4/+esm";

let jsPdfPromise: Promise<any> | null = null;
let qrPromise: Promise<any> | null = null;

function loadJsPdf(): Promise<any> {
  if (!jsPdfPromise) {
    jsPdfPromise = import(/* @vite-ignore */ JSPDF_URL)
      .then((m: any) => m.jsPDF ?? m.default?.jsPDF ?? m.default)
      .catch(() => {
        jsPdfPromise = null;
        throw new Error(
          "The PDF library could not load. Check the internet connection and try again."
        );
      });
  }
  return jsPdfPromise;
}

function loadQr(): Promise<any> {
  if (!qrPromise) {
    qrPromise = import(/* @vite-ignore */ QR_URL)
      .then((m: any) => m.default ?? m)
      .catch(() => {
        qrPromise = null;
        return null;
      });
  }
  return qrPromise;
}

async function photoData(
  path: string | null
): Promise<{ data: string; type: "PNG" | "JPEG" } | null> {
  if (!path) return null;

  try {
    const res = await fetch(photoUrl(path));
    if (!res.ok) return null;

    const blob = await res.blob();

    const data = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(blob);
    });

    if (data.startsWith("data:image/png")) {
      return { data, type: "PNG" };
    }

    if (
      data.startsWith("data:image/jpeg") ||
      data.startsWith("data:image/jpg")
    ) {
      return { data, type: "JPEG" };
    }

    return null;
  } catch {
    return null;
  }
}

async function qrDataUrl(text: string): Promise<string | null> {
  try {
    const qr = await loadQr();
    if (!qr) return null;

    return await qr.toDataURL(text, {
      margin: 1,
      width: 300,
    });
  } catch {
    return null;
  }
}

const safeName = (s: string) =>
  s.replace(/[^a-z0-9]+/gi, "_").replace(/^_+|_+$/g, "");

// NEW FEATURE: PDF output modes
export type PdfOutputMode = "view" | "download";

// NEW FEATURE: Open a browser tab before asynchronous PDF generation.
// This helps prevent popup blockers from blocking the preview.
function openPdfTab(): Window | null {
  const tab = window.open("", "_blank");

  if (tab) {
    tab.document.title = "Preparing PDF...";
    tab.document.body.innerHTML =
      "<p style='font-family:Arial,sans-serif;padding:24px'>Preparing your document...</p>";
  }

  return tab;
}

// NEW FEATURE: Deliver the generated PDF according to the selected mode.
function deliverPdf(
  doc: any,
  filename: string,
  mode: PdfOutputMode,
  tab: Window | null
): void {
  if (mode === "download") {
    if (tab && !tab.closed) {
      tab.close();
    }

    doc.save(filename);
    return;
  }

  const blob = doc.output("blob");
  const url = URL.createObjectURL(blob);

  if (tab && !tab.closed) {
    tab.location.href = url;
  } else {
    // Fallback if the browser blocks the preview tab.
    const fallback = document.createElement("a");
    fallback.href = url;
    fallback.target = "_blank";
    fallback.rel = "noopener noreferrer";
    fallback.click();
  }

  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 60000);
}

export interface PdfSubject {
  subject: string;
  grade: number;
  stream: string;
  marks_obtained: number;
  total_marks: number;
  percentage: number;
  passed: boolean;
}

export interface PdfCumulative {
  marks_obtained: number;
  total_marks: number;
  percentage: number;
  subjects_passed: number;
  subjects_total: number;
  released_at: string | null;
}

// CUMULATIVE RESULT PDF
export async function buildCumulativePdf(
  input: {
    student: StudentBlock;
    grade: number;
    stream: string;
    cumulative: PdfCumulative;
    subjects: PdfSubject[];
  },
  mode: PdfOutputMode = "download"
): Promise<void> {
  // NEW FEATURE: Prepare preview tab when viewing.
  const tab = mode === "view" ? openPdfTab() : null;

  const JsPDF = await loadJsPdf();

  const doc = new JsPDF({
    unit: "mm",
    format: "a4",
  });

  const c = input.cumulative;
  const issued = c.released_at
    ? new Date(c.released_at)
    : new Date();

  // Header
  doc.setFillColor(42, 53, 201);
  doc.rect(0, 0, 210, 34, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.text("Aroon Accadamy", 14, 16);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.text("Cumulative Result Statement", 14, 24);

  doc.text(
    `Academic year: ${input.student.academic_year ?? "-"}`,
    196,
    24,
    { align: "right" }
  );

  // Student information
  doc.setTextColor(20, 20, 20);

  const photo = await photoData(input.student.photo_path);

  if (photo) {
    doc.addImage(photo.data, photo.type, 14, 42, 28, 28);
  }

  const x0 = photo ? 48 : 14;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.text(input.student.student_name, x0, 48);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);

  doc.text(
    `Student ID: ${input.student.student_code ?? "-"}`,
    x0,
    55
  );

  doc.text(`Grade ${input.grade} · ${input.stream}`, x0, 61);

  doc.text(
    `School: ${input.student.school_name ?? "-"}`,
    x0,
    67
  );

  // Results table
  let y = 80;

  doc.setFillColor(235, 237, 245);
  doc.rect(14, y - 5, 182, 8, "F");

  doc.setFont("helvetica", "bold");

  doc.text("Subject", 18, y);
  doc.text("Marks", 120, y, { align: "right" });
  doc.text("Total", 145, y, { align: "right" });
  doc.text("%", 165, y, { align: "right" });
  doc.text("Result", 192, y, { align: "right" });

  y += 8;

  doc.setFont("helvetica", "normal");

  for (const s of input.subjects) {
    if (y > 260) {
      doc.addPage();
      y = 20;
    }

    doc.text(s.subject, 18, y);

    doc.text(
      String(s.marks_obtained),
      120,
      y,
      { align: "right" }
    );

    doc.text(
      String(s.total_marks),
      145,
      y,
      { align: "right" }
    );

    doc.text(
      Number(s.percentage).toFixed(1),
      165,
      y,
      { align: "right" }
    );

    doc.setTextColor(
      s.passed ? 21 : 194,
      s.passed ? 128 : 54,
      s.passed ? 61 : 47
    );

    doc.text(
      s.passed ? "Pass" : "Fail",
      192,
      y,
      { align: "right" }
    );

    doc.setTextColor(20, 20, 20);

    y += 8;
  }

  // Cumulative summary
  y += 4;

  doc.setFont("helvetica", "bold");

  doc.text(
    `Total: ${c.marks_obtained} of ${c.total_marks} marks`,
    18,
    y
  );

  doc.text(
    `${Number(c.percentage).toFixed(1)}%`,
    192,
    y,
    { align: "right" }
  );

  y += 8;

  doc.text(
    `Subjects passed: ${c.subjects_passed} of ${c.subjects_total}`,
    18,
    y
  );

  y += 8;

  doc.text(
    `Overall status: ${Number(c.percentage) > 50 ? "Pass" : "Fail"}`,
    18,
    y
  );

  // Footer
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(110, 110, 110);

  doc.text(
    "Based on examinations only. Pass is above 50%.",
    14,
    287
  );

  doc.text(
    `Issued ${issued.toLocaleDateString()}`,
    196,
    287,
    { align: "right" }
  );

  // NEW FEATURE: View or download.
  deliverPdf(
    doc,
    `Cumulative_Grade${input.grade}_${safeName(input.stream)}.pdf`,
    mode,
    tab
  );
}

// INDIVIDUAL SUBJECT CERTIFICATE PDF
export async function buildCertificatePdf(
  input: {
    student: StudentBlock;
    subject: string;
    grade: number;
    stream: string;
    marks_obtained: number;
    total_marks: number;
    percentage: number;
    passed: boolean;
    certificate_code: string;
    released_at: string | null;
  },
  mode: PdfOutputMode = "download"
): Promise<void> {
  // NEW FEATURE: Prepare preview tab when viewing.
  const tab = mode === "view" ? openPdfTab() : null;

  const JsPDF = await loadJsPdf();

  const doc = new JsPDF({
    orientation: "landscape",
    unit: "mm",
    format: "a4",
  });

  const W = 297;
  const H = 210;

  const issued = input.released_at
    ? new Date(input.released_at)
    : new Date();

  const verifyUrl =
    `${window.location.origin}/verify-result/${input.certificate_code}`;

  // Certificate border
  doc.setDrawColor(42, 53, 201);
  doc.setLineWidth(1.2);
  doc.rect(8, 8, W - 16, H - 16);

  doc.setLineWidth(0.3);
  doc.rect(11, 11, W - 22, H - 22);

  // Academy name
  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.setTextColor(42, 53, 201);

  doc.text(
    "AROON ACCADAMY",
    W / 2,
    26,
    { align: "center" }
  );

  // Certificate title
  doc.setFontSize(28);
  doc.setTextColor(20, 20, 20);

  doc.text(
    "Certificate of Achievement",
    W / 2,
    42,
    { align: "center" }
  );

  doc.setFont("helvetica", "normal");
  doc.setFontSize(12);

  doc.text(
    "This certifies that",
    W / 2,
    56,
    { align: "center" }
  );

  // Student name
  doc.setFont("helvetica", "bold");
  doc.setFontSize(22);

  doc.text(
    input.student.student_name,
    W / 2,
    70,
    { align: "center" }
  );

  // Achievement information
  doc.setFont("helvetica", "normal");
  doc.setFontSize(12);

  doc.text(
    "has completed all published examinations in",
    W / 2,
    82,
    { align: "center" }
  );

  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.setTextColor(42, 53, 201);

  doc.text(
    input.subject,
    W / 2,
    94,
    { align: "center" }
  );

  // Grade and academic information
  doc.setTextColor(20, 20, 20);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);

  doc.text(
    `Grade ${input.grade} · ${input.stream} · Academic year ${input.student.academic_year ?? "-"}`,
    W / 2,
    106,
    { align: "center" }
  );

  doc.text(
    `Marks: ${input.marks_obtained} of ${input.total_marks} · Score: ${Number(input.percentage).toFixed(1)}% · Status: ${input.passed ? "Pass" : "Fail"}`,
    W / 2,
    115,
    { align: "center" }
  );

  doc.text(
    `Student ID: ${input.student.student_code ?? "-"}`,
    W / 2,
    124,
    { align: "center" }
  );

  doc.text(
    `Issued: ${issued.toLocaleDateString()}`,
    W / 2,
    133,
    { align: "center" }
  );

  // Student photo
  const photo = await photoData(input.student.photo_path);

  if (photo) {
    doc.addImage(
      photo.data,
      photo.type,
      22,
      36,
      30,
      30
    );
  }

  // QR verification
  const qr = await qrDataUrl(verifyUrl);

  if (qr) {
    doc.addImage(
      qr,
      "PNG",
      W - 58,
      H - 62,
      36,
      36
    );
  }

  doc.setFontSize(8);
  doc.setTextColor(90, 90, 90);

  doc.text(
    "Scan to verify",
    W - 40,
    H - 22,
    { align: "center" }
  );

  doc.text(
    `Certificate ID: ${input.certificate_code}`,
    22,
    H - 20
  );

  // NEW FEATURE: View or download.
  deliverPdf(
    doc,
    `Certificate_${safeName(input.subject)}_Grade${input.grade}.pdf`,
    mode,
    tab
  );
}
