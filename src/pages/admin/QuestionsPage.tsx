import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import EmptyState from "@/components/ui/EmptyState";
import { inputClass } from "@/components/ui/Field";
import Spinner from "@/components/ui/Spinner";
import { listChapters, listOfferings, type Chapter, type Offering } from "@/modules/academics/academicsService";
import {
  listQuestions, purposeHelp, purposeLabels, typeLabels, type Purpose, type QStatus, type QuestionSummary,
} from "@/modules/questions/questionService";

type Tab = "active" | QStatus;
const tabs: { key: Tab; label: string }[] = [
  { key: "active", label: "Active" },
  { key: "draft", label: "Draft" },
  { key: "published", label: "Published" },
  { key: "archived", label: "Archived" },
];
const statusTone = { draft: "warning", published: "success", archived: "danger" } as const;
const msg = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong.");

export default function QuestionsPage() {
  const [params, setParams] = useSearchParams();
  const offeringId = params.get("offering") ?? "";
  const chapterId = params.get("chapter") ?? "";
  const purpose: Purpose = params.get("purpose") === "exam" ? "exam" : "practice";

  const [offerings, setOfferings] = useState<Offering[]>([]);
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [questions, setQuestions] = useState<QuestionSummary[]>([]);
  const [tab, setTab] = useState<Tab>("active");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const update = (next: Record<string, string>) => {
    const merged: Record<string, string> = { offering: offeringId, chapter: chapterId, purpose, ...next };
    const clean: Record<string, string> = {};
    Object.entries(merged).forEach(([k, v]) => { if (v) clean[k] = v; });
    setParams(clean);
  };

  useEffect(() => {
    listOfferings().then(setOfferings).catch((e) => setError(msg(e)));
  }, []);

  useEffect(() => {
    if (!offeringId) {
      setChapters([]);
      return;
    }
    listChapters(offeringId).then((c) => setChapters(c.filter((x) => !x.archived_at))).catch((e) => setError(msg(e)));
  }, [offeringId]);

  useEffect(() => {
    if (!chapterId) {
      setQuestions([]);
      return;
    }
    setLoading(true);
    listQuestions(chapterId).then(setQuestions).catch((e) => setError(msg(e))).finally(() => setLoading(false));
  }, [chapterId]);

  const groups = useMemo(() => {
    const map = new Map<string, Offering[]>();
    offerings.forEach((o) => {
      const key = `Grade ${o.grade} · ${o.stream ?? "Common"}`;
      map.set(key, [...(map.get(key) ?? []), o]);
    });
    return [...map.entries()];
  }, [offerings]);

  const count = (p: Purpose) => questions.filter((q) => q.purpose === p && q.status !== "archived").length;
  const mine = questions.filter((q) => q.purpose === purpose);
  const visible = mine.filter((q) => (tab === "active" ? q.status !== "archived" : q.status === tab));
  const qs = `offering=${offeringId}&chapter=${chapterId}&purpose=${purpose}`;

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Question bank</h1>
      {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-bad">{error}</p>}

      <Card className="grid gap-3 sm:grid-cols-2">
        <label className="block text-sm font-semibold">Subject
          <select className={inputClass} value={offeringId} onChange={(e) => update({ offering: e.target.value, chapter: "" })}>
            <option value="">Select a subject</option>
            {groups.map(([title, items]) => (
              <optgroup key={title} label={title}>
                {items.map((o) => <option key={o.id} value={o.id}>{o.subjectName}</option>)}
              </optgroup>
            ))}
          </select>
        </label>
        <label className="block text-sm font-semibold">Chapter
          <select className={inputClass} value={chapterId} disabled={!offeringId} onChange={(e) => update({ chapter: e.target.value })}>
            <option value="">Select a chapter</option>
            {chapters.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
          </select>
        </label>
      </Card>

      {offeringId && chapters.length === 0 && (
        <EmptyState title="No chapters in this subject" description="Add a chapter first, then you can add questions to it." action={<Button to={`/admin/subjects/${offeringId}`} variant="secondary">Manage chapters</Button>} />
      )}

      {chapterId && (
        <>
          <div className="grid grid-cols-2 gap-2" role="tablist" aria-label="Question purpose">
            {(["practice", "exam"] as Purpose[]).map((p) => (
              <button key={p} role="tab" aria-selected={purpose === p} onClick={() => update({ purpose: p })}
                className={`rounded-xl border p-3 text-left ${purpose === p ? "border-ink bg-ink-tint" : "border-line bg-white"}`}>
                <p className="font-display font-bold">{purposeLabels[p]} questions</p>
                <p className="text-sm text-muted">{count(p)} active</p>
              </button>
            ))}
          </div>
          <p className="text-sm text-muted">{purposeHelp[purpose]}</p>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="-mx-4 flex gap-2 overflow-x-auto px-4 md:mx-0 md:px-0">
              {tabs.map((t) => (
                <button key={t.key} onClick={() => setTab(t.key)} className={`shrink-0 rounded-full border px-4 py-2 text-sm font-semibold min-h-[44px] ${tab === t.key ? "border-ink bg-ink text-white" : "border-line bg-white"}`}>
                  {t.label}
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              <Button variant="secondary" to={`/admin/import?${qs}`}>Import CSV</Button>
              <Button to={`/admin/questions/new?${qs}`}>Add question</Button>
            </div>
          </div>

          {loading ? (
            <Spinner label="Loading questions" />
          ) : visible.length === 0 ? (
            <EmptyState title={`No ${purposeLabels[purpose].toLowerCase()} questions here`} description="Add one, or import many at once from a CSV file." />
          ) : (
            <div className="space-y-3">
              {visible.map((q) => (
                <Link key={q.id} to={`/admin/questions/${q.id}?${qs}`} className="block">
                  <Card className="space-y-2 hover:border-ink">
                    <p className="line-clamp-2 font-semibold">{q.statement}</p>
                    <div className="flex flex-wrap gap-2">
                      <Badge>{typeLabels[q.question_type]}</Badge>
                      <Badge>{q.difficulty}</Badge>
                      <Badge>{q.marks} mark{q.marks === 1 ? "" : "s"}</Badge>
                      <Badge tone={statusTone[q.status]}>{q.status}</Badge>
                    </div>
                  </Card>
                </Link>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
