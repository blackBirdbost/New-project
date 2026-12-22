import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import type { Recommendation } from "./progressService";

const link = (r: Recommendation) => {
  if (r.kind === "weak_chapter") return `/student/training?mode=chapter&offering=${r.offering_id}&chapter=${r.chapter_id}`;
  if (r.kind === "start_subject") return `/student/training?mode=subject&offering=${r.offering_id}`;
  return "/student/training?mode=weak";
};

export default function Recommendations({ items, limit }: { items: Recommendation[]; limit?: number }) {
  const shown = limit ? items.slice(0, limit) : items;
  if (shown.length === 0) return null;
  return (
    <div className="space-y-2">
      {shown.map((r, i) => (
        <Card key={i} className="flex flex-wrap items-center justify-between gap-3">
          <p className="min-w-0 flex-1 text-sm font-semibold">{r.message}</p>
          <Button to={link(r)} variant="secondary">Practice</Button>
        </Card>
      ))}
    </div>
  );
}
