import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import EmptyState from "@/components/ui/EmptyState";
import type { StudentCategory, StudentPaper } from "@/modules/papers/studentPaperService";

interface Props {
  subjectName: string;
  papers: StudentPaper[];
  categories: StudentCategory[];
  busy: boolean;
  onStart: (paperId: string) => void;
}

export default function ExamSubjectView({ subjectName, papers, categories, busy, onStart }: Props) {
  const knownNumbers = new Set(categories.map((c) => c.number));
  const otherPapers = papers.filter((p) => !knownNumbers.has(p.category_number));

  const renderPaper = (p: StudentPaper) => (
    <Card key={p.id} className="space-y-2">
      <div className="min-w-0">
        <p className="font-display text-lg font-bold">{p.title}</p>
        <p className="text-sm text-muted">{p.question_count} questions</p>
      </div>

      {p.description && <p className="text-sm">{p.description}</p>}

      <Button className="w-full" disabled={busy} onClick={() => onStart(p.id)}>
        {busy ? "Preparing" : "Start practice"}
      </Button>
    </Card>
  );

  return (
    <div className="space-y-5">
      <div className="space-y-2">
        <Button variant="ghost" to="/student/exam-parts">
          Back to subjects
        </Button>
        <h1 className="text-2xl font-bold">{subjectName}</h1>
        <p className="text-muted">Choose an examination paper to practice.</p>
      </div>

      {papers.length === 0 && (
        <EmptyState
          title="No examinations yet"
          description="Published papers for this subject will appear here."
        />
      )}

      {categories.map((c) => {
        const list = papers.filter((p) => p.category_number === c.number);
        if (list.length === 0) return null;

        return (
          <section key={c.number} className="space-y-2">
            <h2 className="font-display text-lg font-bold">
              {c.number}. {c.name}
            </h2>
            {list.map(renderPaper)}
          </section>
        );
      })}

      {otherPapers.length > 0 && (
        <section className="space-y-2">
          <h2 className="font-display text-lg font-bold">Other exams</h2>
          {otherPapers.map(renderPaper)}
        </section>
      )}
    </div>
  );
}
