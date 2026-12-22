import type { Offering } from "./academicsService";

// Stream key used for grades 9 and 10, which have no stream.
export const COMMON = "__common__";

// Shown on screen: removes bracketed short names, such as " (IT)" or " (HPE)".
export function cleanSubjectName(name: string): string {
  return name.replace(/\s*\(.*?\)\s*/g, " ").replace(/\s+/g, " ").trim();
}

// Used only to match duplicates. "&" and "and" are treated as the same word,
// so "Health & Physical Education" and "Health and Physical Education (HPE)" match.
export function matchKey(name: string): string {
  return cleanSubjectName(name.replace(/&/g, " and ")).toLowerCase();
}

export interface StreamChoice {
  key: string;
  label: string;
}

export interface SubjectChoice {
  offeringId: string;
  label: string;
  chapterCount: number;
}

// Only active offerings are offered to admins.
const activeOnly = (offerings: Offering[]) => offerings.filter((o) => o.isActive);

// Grades that have active subjects, sorted: 9, 10, 11, 12.
export function gradeOptions(offerings: Offering[]): number[] {
  return [...new Set(activeOnly(offerings).map((o) => o.grade))]
    .filter((g) => g > 0)
    .sort((a, b) => a - b);
}

// Streams for one grade. Grades 9 and 10 return only "Common".
// Grades 11 and 12 return Social Science and Natural Science.
export function streamOptions(offerings: Offering[], grade: number): StreamChoice[] {
  const rows = activeOnly(offerings).filter((o) => o.grade === grade);
  const choices: StreamChoice[] = [];

  if (rows.some((o) => o.stream === null)) {
    choices.push({ key: COMMON, label: "Common" });
  }

  [...new Set(rows.map((o) => o.stream).filter((s): s is string => !!s))]
    .sort()
    .forEach((s) => choices.push({ key: s, label: s }));

  return choices;
}

// Active subjects for one grade and one stream, with duplicates merged.
export function subjectOptions(offerings: Offering[], grade: number, streamKey: string): SubjectChoice[] {
  const rows = activeOnly(offerings).filter(
    (o) => o.grade === grade && (streamKey === COMMON ? o.stream === null : o.stream === streamKey)
  );

  const groups = new Map<string, Offering[]>();
  rows.forEach((o) => {
    const key = matchKey(o.subjectName);
    groups.set(key, [...(groups.get(key) ?? []), o]);
  });

  return [...groups.values()]
    .map((list) => {
      // If more than one active copy remains, keep the one with the most chapters.
      const best = [...list].sort(
        (a, b) => b.chapterCount - a.chapterCount || a.subjectName.length - b.subjectName.length
      )[0];
      return {
        offeringId: best.id,
        label: cleanSubjectName(best.subjectName),
        chapterCount: best.chapterCount,
      };
    })
    .sort((a, b) => a.label.localeCompare(b.label));
}
