import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import Card from "@/components/ui/Card";
import EmptyState from "@/components/ui/EmptyState";
import Spinner from "@/components/ui/Spinner";
import Button from "@/components/ui/Button";
import { listMySubjects, type MySubject } from "@/modules/academics/academicsService";
import {
  listStudentPapers,
  startPaper,
  submitPaper,
  type StudentCategory,
  type StudentPaper,
} from "@/modules/papers/studentPaperService";
import TrainingResult from "@/modules/training/TrainingResult";
import TrainingRunner from "@/modules/training/TrainingRunner";
import type { AnswerValue, Review, StartResult } from "@/modules/training/trainingService";
import ExamSubjectView from "./ExamSubjectView";

const msg = (e: unknown): string =>
  e instanceof Error ? e.message : "Something went wrong.";

interface SubjectEntry {
  id: string;
  name: string;
  count: number;
}

export default function ExamPartsPage() {
  const [searchParams] = useSearchParams();
  const subjectId = searchParams.get("subject");

  const [subjects, setSubjects] = useState<MySubject[]>([]);
  const [categories, setCategories] = useState<StudentCategory[]>([]);
  const [papers, setPapers] = useState<StudentPaper[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [run, setRun] = useState<StartResult | null>(null);
  const [review, setReview] = useState<Review | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Each paper has its own preparing state. The ref blocks duplicate clicks
  // on the same paper right away, before React re-renders.
  const [preparingIds, setPreparingIds] = useState<Set<string>>(new Set());
  const preparingRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    const load = async () => {
      try {
        const [subjectData, list] = await Promise.all([
          listMySubjects(),
          listStudentPapers(),
        ]);
        setSubjects(subjectData);
        setCategories(list.categories);
        setPapers(list.papers);
      } catch (e: unknown) {
        setError(msg(e));
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, []);

  const subjectName = useMemo(
    () =>
      new Map<string, string>(
        subjects.map((s): [string, string] => [s.id, s.name])
      ),
    [subjects]
  );

  const myPapers = useMemo(
    () => papers.filter((p) => subjectName.has(p.offering_id)),
    [papers, subjectName]
  );

  const subjectEntries = useMemo<SubjectEntry[]>(() => {
    const map = new Map<string, SubjectEntry>();
    myPapers.forEach((p) => {
      const existing = map.get(p.offering_id);
      if (existing) {
        existing.count += 1;
      } else {
        map.set(p.offering_id, {
          id: p.offering_id,
          name: subjectName.get(p.offering_id) ?? "Subject",
          count: 1,
        });
      }
    });
    return [...map.values()].sort((a, b) => a.name.localeCompare(b.name));
  }, [myPapers, subjectName]);

  const chosen = subjectId
    ? subjectEntries.find((s) => s.id === subjectId) ?? null
    : null;

  const chosenPapers = subjectId
    ? myPapers.filter((p) => p.offering_id === subjectId)
    : [];

  // Starts one paper only. Other papers stay clickable while this one loads.
  const start = async (paper: StudentPaper) => {
    if (preparingRef.current.has(paper.id)) return;

    preparingRef.current.add(paper.id);
    setPreparingIds(new Set(preparingRef.current));
    setError(null);

    try {
      const started = await startPaper(paper.id);
      // Open the exam only if no other exam is already open.
      setRun((current) => current ?? started);
    } catch (e: unknown) {
      setError(`${paper.title}: ${msg(e)}`);
    } finally {
      preparingRef.current.delete(paper.id);
      setPreparingIds(new Set(preparingRef.current));
    }
  };

  const submit = async (answers: Record<string, AnswerValue>) => {
    if (!run) return;
    setSubmitting(true);
    setError(null);
    try {
      setReview(await submitPaper(run.session_id, answers));
      setRun(null);
    } catch (e: unknown) {
      setError(msg(e));
    } finally {
      setSubmitting(false);
    }
  };

  if (run) {
    return (
      <TrainingRunner
        data={run}
        busy={submitting}
        onSubmit={submit}
        onCancel={() => setRun(null)}
      />
    );
  }

  if (review) {
    return <TrainingResult review={review} onClose={() => setReview(null)} />;
  }

  if (loading) {
    return <Spinner label="Loading" />;
  }

  if (subjectId) {
    if (!chosen) {
      return (
        <div className="mx-auto max-w-2xl space-y-4">
          {error && (
            <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-bad">
              {error}
            </p>
          )}
          <EmptyState
            title="Subject not found"
            description="This subject has no published exams for your grade."
            action={<Button to="/student/exam-parts" variant="secondary">Back to subjects</Button>}
          />
        </div>
      );
    }

    return (
      <div className="mx-auto max-w-2xl space-y-4">
        {error && (
          <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-bad">
            {error}
          </p>
        )}
        <ExamSubjectView
          subjectName={chosen.name}
          papers={chosenPapers}
          categories={categories}
          preparingIds={preparingIds}
          onStart={start}
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div>
        <h1 className="text-2xl font-bold">Exam parts</h1>
        <p className="text-muted">Choose a subject to see its examination papers.</p>
      </div>

      {error && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-bad">
          {error}
        </p>
      )}

      {!error && subjectEntries.length === 0 && (
        <EmptyState
          title="No examinations yet"
          description="Published examination papers for your subjects will appear here."
        />
      )}

      <div className="space-y-3">
        {subjectEntries.map((s) => (
          <Link key={s.id} to={`/student/exam-parts?subject=${s.id}`} className="block">
            <Card className="flex items-center justify-between gap-3 hover:border-ink">
              <div className="min-w-0">
                <p className="font-display text-lg font-bold">{s.name}</p>
                <p className="text-sm text-muted">
                  {s.count} exam{s.count === 1 ? "" : "s"}
                </p>
              </div>
              <span className="shrink-0 text-sm font-semibold text-ink">Open</span>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
