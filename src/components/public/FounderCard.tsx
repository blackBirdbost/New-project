const rows: [string, string][] = [
  ["Founder", "Ararsa Zeleke"],
  ["University", "Haramaya"],
  ["Department", "B.Sc. Software Engineering"],
  ["Additional department", "B.Sc. Management"],
];

export default function FounderCard() {
  return (
    <div className="mx-auto mt-6 w-full max-w-md rounded-xl border border-zinc-200 bg-white p-5">
      <div className="mb-3 h-1 w-12 rounded bg-[#0F5132]" aria-hidden />
      <dl className="space-y-2 text-sm">
        {rows.map(([label, value]) => (
          <div key={label} className="flex flex-wrap justify-between gap-2">
            <dt className="text-zinc-500">{label}</dt>
            <dd className="font-semibold text-[#111114]">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
