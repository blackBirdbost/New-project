export default function QuoteBanner() {
  return (
    <div className="-mt-6 w-72 rounded-2xl border border-emerald-200 border-t-4 border-t-[#059669] bg-white px-5 py-4 text-center shadow-lg shadow-emerald-900/5 sm:w-80">
      <p className="font-display text-xl font-extrabold text-slate-900">
        Learn deeply. Solve boldly. Lead forever.
      </p>
      <span className="mx-auto mt-2 block h-1 w-16 rounded-full bg-gradient-to-r from-[#064e3b] via-[#059669] to-[#10b981]" aria-hidden />
    </div>
  );
}
