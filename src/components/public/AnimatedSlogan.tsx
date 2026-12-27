const css = `
@keyframes pbFlow { 0% { background-position: 0% 50%; } 100% { background-position: 200% 50%; } }
.pb-frame {
  padding: 2px; border-radius: 18px;
  background: linear-gradient(90deg, #064e3b, #10b981, #064e3b, #10b981);
  background-size: 200% 100%;
  animation: pbFlow 6s linear infinite;
}
.pb-hl {
  background: linear-gradient(90deg, #064e3b, #059669);
  -webkit-background-clip: text; background-clip: text; color: transparent;
}
@media (prefers-reduced-motion: reduce) { .pb-frame { animation: none; } }
`;

export default function AnimatedSlogan({ text, highlight }: { text: string; highlight: string }) {
  const i = highlight ? text.toLowerCase().indexOf(highlight.toLowerCase()) : -1;
  const before = i === -1 ? text : text.slice(0, i);
  const match = i === -1 ? "" : text.slice(i, i + highlight.length);
  const after = i === -1 ? "" : text.slice(i + highlight.length);

  return (
    <>
      <style>{css}</style>
      <div className="pb-frame">
        <div className="rounded-2xl bg-white px-5 py-6 text-center sm:px-8">
          <p className="font-display text-xl font-extrabold uppercase leading-snug text-slate-900 sm:text-2xl">
            &ldquo;{before}
            {match && <span className="pb-hl">{match}</span>}
            {after}&rdquo;
          </p>
        </div>
      </div>
    </>
  );
}
