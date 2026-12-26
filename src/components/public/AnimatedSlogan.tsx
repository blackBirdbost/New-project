const css = `
@keyframes pbFlow { 0% { background-position: 0% 50%; } 100% { background-position: 200% 50%; } }
.pb-frame {
  padding: 2px; border-radius: 18px;
  background: linear-gradient(90deg, #D71920, #15803D, #D71920, #15803D);
  background-size: 200% 100%;
  animation: pbFlow 6s linear infinite;
}
.pb-hl {
  background: linear-gradient(90deg, #D71920, #15803D);
  -webkit-background-clip: text; background-clip: text; color: transparent;
}
@media (prefers-reduced-motion: reduce) { .pb-frame { animation: none; } }
`;

export default function AnimatedSlogan({ text, highlight }: { text: string; highlight: string }) {
  const parts = text.split(highlight);
  return (
    <>
      <style>{css}</style>
      <div className="pb-frame">
        <div className="rounded-2xl bg-white px-5 py-6 text-center sm:px-8">
          <p className="font-display text-xl font-extrabold uppercase leading-snug text-text sm:text-2xl">
            “{parts[0]}
            <span className="pb-hl">{highlight}</span>
            {parts.slice(1).join(highlight)}”
          </p>
        </div>
      </div>
    </>
  );
}
