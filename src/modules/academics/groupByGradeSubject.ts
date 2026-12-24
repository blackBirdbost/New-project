export interface SubjectGroup<T> {
  key: string;
  subject: string;
  stream: string | null;
  items: T[];
}

export interface GradeGroup<T> {
  grade: number;
  subjects: SubjectGroup<T>[];
  total: number;
}

// Groups any list by grade, then by subject (and stream).
export function groupByGradeSubject<T>(
  items: T[],
  pick: (item: T) => { grade: number; stream: string | null; subject: string }
): GradeGroup<T>[] {
  const grades = new Map<number, Map<string, SubjectGroup<T>>>();

  items.forEach((item) => {
    const { grade, stream, subject } = pick(item);
    const name = subject.trim();
    const subjectKey = `${stream ?? ""}|${name.toLowerCase()}`;

    let subjects = grades.get(grade);
    if (!subjects) {
      subjects = new Map<string, SubjectGroup<T>>();
      grades.set(grade, subjects);
    }

    let group = subjects.get(subjectKey);
    if (!group) {
      group = { key: subjectKey, subject: name, stream, items: [] };
      subjects.set(subjectKey, group);
    }
    group.items.push(item);
  });

  return [...grades.entries()]
    .sort(([a], [b]) => a - b)
    .map(([grade, subjects]) => {
      const list = [...subjects.values()].sort(
        (a, b) => a.subject.localeCompare(b.subject) || (a.stream ?? "").localeCompare(b.stream ?? "")
      );
      return { grade, subjects: list, total: list.reduce((n, s) => n + s.items.length, 0) };
    });
}
