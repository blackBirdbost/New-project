const css = `
@keyframes prSpin { to { transform: rotate(360deg); } }
.pr-ring {
  background: conic-gradient(#000, #dc2626, #fff, #dc2626, #000);
  box-shadow: 0 0 0 1px #d1d5db;
  animation: prSpin 4s linear infinite;
}
@media (prefers-reduced-motion: reduce) { .pr-ring { animation: none; } }
`;

export default function ProfileRing({ src, alt, size = 128 }: { src: string; alt: string; size?: number }) {
  return (
    <span className="relative inline-grid shrink-0 place-items-center" style={{ width: size, height: size }}>
      <style>{css}</style>
      <span aria-hidden className="pr-ring absolute inset-0 rounded-full" />
      <img src={src} alt={alt} className="relative rounded-full object-cover" style={{ width: size - 8, height: size - 8 }} />
    </span>
  );
}
