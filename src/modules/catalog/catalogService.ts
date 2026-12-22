import { supabase } from "@/integrations/supabase/client";

export interface CatalogEntry {
  grade: number;
  stream: string | null;
  subject: string;
  category: string | null;
}

export interface CatalogSubject {
  name: string;
  label: string;
  category: string | null;
}

export interface Track {
  key: "common" | "social" | "natural";
  title: string;
  tag: string;
  subjects: CatalogSubject[];
}

const ORDER = [
  "Mathematics", "English", "Physics", "Chemistry", "Biology", "Information Technology",
  "Geography", "History", "Economics", "Citizenship Education", "Health & Physical Education", "Agriculture",
];

const orderOf = (name: string) => {
  const i = ORDER.findIndex((o) => o.toLowerCase() === name.toLowerCase());
  return i === -1 ? 99 : i;
};

const STREAM_LABEL: Record<string, string> = {
  "Social Science": "Social Sciences",
  "Natural Science": "Natural Sciences",
};

function uniqueSubjects(entries: CatalogEntry[], stream: string | null): CatalogSubject[] {
  const map = new Map<string, CatalogSubject>();
  entries.forEach((e) => {
    if (map.has(e.subject)) return;
    const suffix =
      stream && e.subject.toLowerCase() === "mathematics" ? ` (${STREAM_LABEL[stream] ?? stream})` : "";
    map.set(e.subject, { name: e.subject, label: `${e.subject}${suffix}`, category: e.category });
  });
  return [...map.values()].sort((a, b) => orderOf(a.name) - orderOf(b.name) || a.name.localeCompare(b.name));
}

export function buildTracks(entries: CatalogEntry[]): Track[] {
  const common = entries.filter((e) => e.stream === null && (e.grade === 9 || e.grade === 10));
  const social = entries.filter((e) => e.stream === "Social Science");
  const natural = entries.filter((e) => e.stream === "Natural Science");
  return [
    { key: "common", title: "Grades 9–10", tag: "Common", subjects: uniqueSubjects(common, null) },
    { key: "social", title: "Grades 11–12", tag: "Social Science", subjects: uniqueSubjects(social, "Social Science") },
    { key: "natural", title: "Grades 11–12", tag: "Natural Science", subjects: uniqueSubjects(natural, "Natural Science") },
  ];
}

export async function getPublicCatalog(): Promise<CatalogEntry[]> {
  const { data, error } = await supabase.rpc("public_catalog");
  if (error) throw new Error(error.message);
  return (data ?? []) as unknown as CatalogEntry[];
}
