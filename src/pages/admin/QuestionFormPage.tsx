import { useEffect, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft, Plus, Trash2 } from "lucide-react";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import { inputClass } from "@/components/ui/Field";
import Spinner from "@/components/ui/Spinner";
import {
  getQuestion, purposeHelp, purposeLabels, saveQuestion, setQuestionStatus, typeLabels,
  type Difficulty, type Purpose, type QStatus, type QuestionType, type SavePayload,
} from "@/modules/questions/questionService";

const LABELS = ["A", "B", "C", "D"];

interface FormState {
  type: QuestionType;
  purpose: Purpose;
  statement: string;
  explanation: string;
  markingGuide: string;
  marks: string;
  difficulty: Difficulty;
  caseSensitive: boolean;
  partialMarks: boolean;
  options: Record<string, string>;
  correct: string;
  answers: { blank: string; text: string }[];
  pairs: { left: string; right: string }[];
}

const emptyForm: FormState = {
  type: "mcq", purpose: "practice", statement: "", explanation: "", markingGuide: "", marks: "1", difficulty: "medium",
  caseSensitive: false, partialMarks: false,
  options: { A: "", B: "", C: "", D: "" }, correct: "",
  answers: [{ blank: "1", text: "" }],
  pairs: [{ left: "", right: "" }, { left: "", right: "" }],
};

const msg = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong.");

// Mirrors the database rules. The database enforces them again on save.
function buildPayload(f: FormState, status: QStatus): { payload: SavePayload } | { error: string } {
  const publish = status === "published";
  const statement = f.statement.trim();
  if (!statement) return { error: "Write the question statement." };
  const marks = Number(f.marks);
  if (!(marks > 0 && marks <= 100)) return { error: "Marks must be more than 0 and at most 100." };

  const options = LABELS.map((l) => ({ label: l, text: f.options[l].trim(), correct: f.correct === l })).filter((o) => o.text);
  const answers = f.answers.map((a) => ({ blank: Number(a.blank), text: a.text.trim() })).filter((a) => a.text);
  const pairs = f.pairs.map((p) => ({ left: p.left.trim(), right: p.right.trim() })).filter((p) => p.left && p.right);

  if (f.type === "mcq") {
    if (f.correct && !options.some((o) => o.correct)) return { error: "The correct answer must be one of the filled options." };
    if (publish && (options.length !== 4 || !f.correct)) return { error: "Fill all 4 options and mark the correct one." };
  }
  if (f.type === "fill_blank") {
    if (answers.some((a) => !Number.isInteger(a.blank) || a.blank < 1)) return { error: "Blank numbers must be whole numbers from 1." };
    if (publish && answers.length === 0) return { error: "Add at least one accepted answer." };
  }
  if (f.type === "matching" && publish && pairs.length < 2) return { error: "Add at least 2 complete pairs." };
  if (f.type === "written" && publish && !f.markingGuide.trim()) return { error: "Write a marking guide." };

  return {
    payload: {
      type: f.type, purpose: f.purpose, statement, explanation: f.explanation.trim(), marking_guide: f.markingGuide.trim(),
      marks, difficulty: f.difficulty, status,
      case_sensitive: f.caseSensitive, partial_marks: f.partialMarks,
      options: f.type === "mcq" ? options : [],
      answers: f.type === "fill_blank" ? answers : [],
      pairs: f.type === "matching" ? pairs : [],
    },
  };
}

export default function QuestionFormPage() {
  const { questionId } = useParams();
  const isNew = !questionId;
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const offeringId = params.get("offering") ?? "";
  const [chapterId, setChapterId] = useState(params.get("chapter") ?? "");

  const [f, setF] = useState<FormState>({ ...emptyForm, purpose: params.get("purpose") === "exam" ? "exam" : "practice" });
  const [status, setStatus] = useState<QStatus>("draft");
  const [loading, setLoading] = useState(!isNew);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const backPath = `/admin/questions?offering=${offeringId}&chapter=${chapterId}&purpose=${f.purpose}`;
  const patch = (p: Partial<FormState>) => setF((prev) => ({ ...prev, ...p }));

  useEffect(() => {
    if (!questionId) return;
    getQuestion(questionId)
      .then((q) => {
        if (!q) {
          setError("Question not found.");
          return;
        }
        setChapterId(q.chapter_id);
        setStatus(q.status);
        const options = { A: "", B: "", C: "", D: "" } as Record<string, string>;
        q.question_options.forEach((o) => { options[o.label] = o.option_text; });
        setF({
          type: q.question_type, purpose: q.purpose, statement: q.statement, explanation: q.explanation ?? "",
          markingGuide: q.marking_guide ?? "", marks: String(q.marks), difficulty: q.difficulty,
          caseSensitive: q.case_sensitive, partialMarks: q.partial_marks, options,
          correct: q.question_options.find((o) => o.is_correct)?.label ?? "",
          answers: q.accepted_answers.length
            ? q.accepted_answers.map((a) => ({ blank: String(a.blank_index), text: a.answer_text }))
            : [{ blank: "1", text: "" }],
          pairs: q.matching_pairs.length
            ? [...q.matching_pairs].sort((a, b) => a.position - b.position).map((p) => ({ left: p.left_text, right: p.right_text }))
            : emptyForm.pairs,
        });
      })
      .catch((e) => setError(msg(e)))
      .finally(() => setLoading(false));
  }, [questionId]);

  const submit = async (target: QStatus) => {
    setError(null);
    const built = buildPayload(f, target);
    if ("error" in built) {
      setError(built.error);
      return;
    }
    setBusy(true);
    try {
      await saveQuestion(questionId ?? null, chapterId, built.payload);
      navigate(backPath);
    } catch (e) {
      setError(msg(e));
      setBusy(false);
    }
  };

  const changeArchive = async (next: QStatus) => {
    if (next === "archived" && !window.confirm("Archive this question? Students will no longer get it, and exam history is kept.")) return;
    setBusy(true);
    try {
      await setQuestionStatus(questionId!, next);
      navigate(backPath);
    } catch (e) {
      setError(msg(e));
      setBusy(false);
    }
  };

  if (loading) return <Spinner label="Loading question" />;
  if (!chapterId) return <p className="text-bad">No chapter selected. Go back and choose a chapter first.</p>;

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <Link to={backPath} className="inline-flex items-center gap-1 text-sm font-semibold text-ink">
        <ArrowLeft size={16} aria-hidden /> Question bank
      </Link>
      <div className="flex items-center gap-3">
        <h1 className="text-2xl font-bold">{isNew ? "New question" : "Edit question"}</h1>
        {!isNew && <Badge tone={status === "published" ? "success" : status === "archived" ? "danger" : "warning"}>{status}</Badge>}
      </div>

      {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-bad">{error}</p>}

      <Card className="space-y-4">
        <fieldset>
          <legend className="text-sm font-semibold">This question is for</legend>
          <div className="mt-1 grid grid-cols-2 gap-2">
            {(["practice", "exam"] as Purpose[]).map((p) => (
              <button key={p} type="button" aria-pressed={f.purpose === p} onClick={() => patch({ purpose: p })}
                className={`rounded-lg border px-3 py-2 text-left min-h-[48px] ${f.purpose === p ? "border-ink bg-ink-tint" : "border-line bg-white"}`}>
                <span className="font-semibold">{purposeLabels[p]}</span>
              </button>
            ))}
          </div>
          <p className="mt-1 text-sm text-muted">{purposeHelp[f.purpose]}</p>
        </fieldset>

        <label className="block text-sm font-semibold">Question type
          <select className={inputClass} value={f.type} disabled={!isNew} onChange={(e) => patch({ type: e.target.value as QuestionType })}>
            {(Object.keys(typeLabels) as QuestionType[]).map((t) => <option key={t} value={t}>{typeLabels[t]}</option>)}
          </select>
        </label>

        <label className="block text-sm font-semibold">Question statement
          <textarea className={inputClass} rows={3} value={f.statement} onChange={(e) => patch({ statement: e.target.value })} />
        </label>
        {f.type === "fill_blank" && <p className="text-sm text-muted">Write ____ where each blank goes, for example: The capital of France is ____.</p>}

        <div className="grid grid-cols-2 gap-3">
          <label className="block text-sm font-semibold">Marks
            <input type="number" min="0.5" max="100" step="0.5" className={inputClass} value={f.marks} onChange={(e) => patch({ marks: e.target.value })} />
          </label>
          <label className="block text-sm font-semibold">Difficulty
            <select className={inputClass} value={f.difficulty} onChange={(e) => patch({ difficulty: e.target.value as Difficulty })}>
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>
          </label>
        </div>

        {f.type === "mcq" && (
          <fieldset className="space-y-2">
            <legend className="text-sm font-semibold">Options (select the correct one)</legend>
            {LABELS.map((l) => (
              <div key={l} className="flex items-center gap-2">
                <input type="radio" name="correct" aria-label={`Option ${l} is correct`} className="h-5 w-5 shrink-0" checked={f.correct === l} onChange={() => patch({ correct: l })} />
                <span className="w-5 font-bold">{l}</span>
                <input className={`${inputClass} mt-0`} value={f.options[l]} onChange={(e) => patch({ options: { ...f.options, [l]: e.target.value } })} />
              </div>
            ))}
          </fieldset>
        )}

        {f.type === "fill_blank" && (
          <fieldset className="space-y-2">
            <legend className="text-sm font-semibold">Accepted answers</legend>
            {f.answers.map((a, i) => (
              <div key={i} className="flex items-center gap-2">
                <input type="number" min="1" aria-label="Blank number" className={`${inputClass} mt-0 w-20 shrink-0`} value={a.blank}
                  onChange={(e) => patch({ answers: f.answers.map((x, j) => (j === i ? { ...x, blank: e.target.value } : x)) })} />
                <input aria-label="Accepted answer" placeholder="Answer" className={`${inputClass} mt-0`} value={a.text}
                  onChange={(e) => patch({ answers: f.answers.map((x, j) => (j === i ? { ...x, text: e.target.value } : x)) })} />
                <button type="button" aria-label="Remove answer" className="grid h-11 w-11 shrink-0 place-items-center text-muted"
                  onClick={() => patch({ answers: f.answers.length > 1 ? f.answers.filter((_, j) => j !== i) : f.answers })}><Trash2 size={18} /></button>
              </div>
            ))}
            <p className="text-sm text-muted">The first number is the blank. Add several rows with the same number for alternative accepted answers.</p>
            <Button type="button" variant="secondary" onClick={() => patch({ answers: [...f.answers, { blank: "1", text: "" }] })}><Plus size={16} /> Add answer</Button>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-5 w-5" checked={f.caseSensitive} onChange={(e) => patch({ caseSensitive: e.target.checked })} /> Case sensitive matching</label>
          </fieldset>
        )}

        {f.type === "matching" && (
          <fieldset className="space-y-2">
            <legend className="text-sm font-semibold">Matching pairs (left item, correct right item)</legend>
            {f.pairs.map((p, i) => (
              <div key={i} className="flex items-center gap-2">
                <input aria-label="Left item" placeholder="Left" className={`${inputClass} mt-0`} value={p.left}
                  onChange={(e) => patch({ pairs: f.pairs.map((x, j) => (j === i ? { ...x, left: e.target.value } : x)) })} />
                <input aria-label="Right item" placeholder="Right" className={`${inputClass} mt-0`} value={p.right}
                  onChange={(e) => patch({ pairs: f.pairs.map((x, j) => (j === i ? { ...x, right: e.target.value } : x)) })} />
                <button type="button" aria-label="Remove pair" className="grid h-11 w-11 shrink-0 place-items-center text-muted"
                  onClick={() => patch({ pairs: f.pairs.length > 2 ? f.pairs.filter((_, j) => j !== i) : f.pairs })}><Trash2 size={18} /></button>
              </div>
            ))}
            <Button type="button" variant="secondary" onClick={() => patch({ pairs: [...f.pairs, { left: "", right: "" }] })}><Plus size={16} /> Add pair</Button>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-5 w-5" checked={f.partialMarks} onChange={(e) => patch({ partialMarks: e.target.checked })} /> Give partial marks</label>
            <p className="text-sm text-muted">Right-side items are shuffled for students automatically.</p>
          </fieldset>
        )}

        {f.type === "written" && (
          <label className="block text-sm font-semibold">Marking guide (expected answer)
            <textarea className={inputClass} rows={4} value={f.markingGuide} onChange={(e) => patch({ markingGuide: e.target.value })} />
          </label>
        )}

        <label className="block text-sm font-semibold">Explanation (shown after answering, optional)
          <textarea className={inputClass} rows={2} value={f.explanation} onChange={(e) => patch({ explanation: e.target.value })} />
        </label>
      </Card>

      <div className="flex flex-wrap gap-2">
        <Button disabled={busy} onClick={() => submit("published")}>{status === "published" ? "Save and keep published" : "Publish"}</Button>
        <Button variant="secondary" disabled={busy} onClick={() => submit("draft")}>Save as draft</Button>
        {!isNew && status !== "archived" && <Button variant="ghost" disabled={busy} onClick={() => changeArchive("archived")}>Archive</Button>}
        {!isNew && status === "archived" && <Button variant="ghost" disabled={busy} onClick={() => changeArchive("draft")}>Restore as draft</Button>}
      </div>
    </div>
  );
}
