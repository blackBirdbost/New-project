import EmptyState from "@/components/ui/EmptyState";
import Button from "@/components/ui/Button";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-20">
      <EmptyState title="Page not found" description="The address may be wrong or the page may have moved." action={<Button to="/">Go to the home page</Button>} />
    </div>
  );
}
