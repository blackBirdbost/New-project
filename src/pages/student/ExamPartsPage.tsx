import { useEffect, useMemo, useState } from "react";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import EmptyState from "@/components/ui/EmptyState";
import Spinner from "@/components/ui/Spinner";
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

const msg = (e: unknown): string =>
  e instanceof Error ? e.message : "Something went wrong.";

export default function ExamPartsPage() {
  const [subjects, setSubjects] = useState<MySubject[]>([]);
  const [categories, setCategories] = useState<StudentCategory[]>([]);
  const [papers, setPapers] = useState<StudentPaper[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [run, setRun] = useState<StartResult | null>(null);
  const [review, setReview] = useState<Review | null>(null);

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

  // Only papers for the student's own subjects.
  const myPapers = useMemo(
    () => papers.filter((p) => subjectName.has(p.offering_id)),
    [papers, subjectName]
  );

  const start = async (paperId: string) => {
    setBusy(true);
    setError(null);
    try {
      setRun(await startPaper(paperId));
    } catch (e: unknown) {
      setError(msg(e));
    } finally {
      setBusy(false);
    }
  };

  const submit = async (answers: Record<string, AnswerValue>) => {
    if (!run) return;
    setBusy(true);
    setError(null);
    try {
      setReview(await submitPaper(run.session_id, answers));
      setRun(null);
    } catch (e: unknown) {
      setError(msg(e));
    } finally {
      setBusy(false);
    }
  };

  if (run) {
    return (
      <TrainingRunner
        data={run}
        busy={busy}
        onSubmit={submit}
        onCancel={() => setRun(null)}
      />
    );
  }

  if (review) {
    return <TrainingResult review={review} onClose={() => setReview(null)} />;
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div>
        <h1 className="text-2xl font-bold">Exam parts</h1>
        <p className="text-muted">
          Practice full examination papers for your subjects.
        </p>
      </div>

      {error && (
        <p
          role="alert"
          className="rounded-lg bg-red-50 px-3 py-2 text-sm text-bad"
        >
          {error}
        </p>
      )}

      {loading && <Spinner label="Loading" />}

      {!loading && myPapers.length === 0 && !error && (
        <EmptyState
          title="No examinations yet"
          description="Published examination papers for your subjects will appear here."
        />
      )}

      {categories.map((c) => {
        const list = myPapers.filter((p) => p.category_number === c.number);
        if (list.length === 0) return null;

        return (
          <section key={c.number} className="space-y-2">
            <h2 className="font-display text-lg font-bold">
              {c.number}. {c.name}
            </h2>

            {list.map((p) => (
              <Card key={p.id} className="space-y-2">
                <div className="min-w-0">
                  <p className="font-display text-lg font-bold">{p.title}</p>
                  <p className="text-sm text-muted">
                    {subjectName.get(p.offering_id) ?? "Subject"} ·{" "}
                    {p.question_count} questions
                  </p>
                </div>

                {p.description && <p className="text-sm">{p.description}</p>}

                <Button
                  className="w-full"
                  disabled={busy}
                  onClick={() => start(p.id)}
                >
                  {busy ? "Preparing" : "Start practice"}
                </Button>
              </Card>
            ))}
          </section>
        );
      })}
    </div>
  );
}
