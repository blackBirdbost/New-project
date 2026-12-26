const css = `
@keyframes cwFade { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: none; } }
.cw { animation: cwFade 0.8s ease-out both; }
@media (prefers-reduced-motion: reduce) { .cw { animation: none; } }
`;

export default function CurvedWelcome() {
  return (
    <>
      <style>{css}</style>
      <div className="cw mx-auto w-full max-w-md text-center">
        <svg viewBox="0 0 360 170" className="w-full" role="img" aria-label="Welcome to Aroon Academy">
          <defs>
            <path id="cwArc" d="M 30 120 Q 180 0 330 120" fill="none" />
          </defs>
          <text fill="#111114" fontSize="26" fontWeight="700" letterSpacing="4">
            <textPath href="#cwArc" startOffset="50%" textAnchor="middle">WELCOME TO</textPath>
          </text>
          <text x="180" y="158" textAnchor="middle" fill="#111114" fontSize="30" fontWeight="800">
            AROON <tspan fill="#0F5132">ACADEMY</tspan>
          </text>
        </svg>
      </div>
    </>
  );
}
