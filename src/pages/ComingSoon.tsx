import EmptyState from "@/components/ui/EmptyState";

export default function ComingSoon({ title }: { title: string }) {
  return (
    <div>
      <h1 className="mb-4 text-2xl font-bold">{title}</h1>
      <EmptyState title="Not built yet" description="This section is added in a later phase of the project." />
    </div>
  );
}
