const css = `
@keyframes cwFade { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: none; } }
.cw { animation: cwFade 0.8s ease-out both; }
@media (prefers-reduced-motion: reduce) { .cw { animation: none; } }
`;

export default function CurvedWelcome() {
  return (
    <>
      <style>{css}</style>
      <div className="cw mx-auto w-full max-w-xs text-center">
        <svg viewBox="0 0 280 150" className="w-full" role="img" aria-label="Welcome to Aroon Academy">
          <defs>
            <linearGradient id="cwRedGold" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#B91C1C" />
              <stop offset="50%" stopColor="#C9A227" />
              <stop offset="100%" stopColor="#B91C1C" />
            </linearGradient>
            <path id="cwArc" d="M 40 92 Q 140 28 240 92" fill="none" />
          </defs>

          <text
            fill="url(#cwRedGold)"
            fontSize="15"
            fontWeight="700"
            letterSpacing="4"
            fontFamily="'Bricolage Grotesque', 'Inter', system-ui, sans-serif"
          >
            <textPath href="#cwArc" startOffset="50%" textAnchor="middle">WELCOME TO</textPath>
          </text>

          <line x1="70" y1="112" x2="210" y2="112" stroke="url(#cwRedGold)" strokeWidth="2" />

          <text
            x="140"
            y="138"
            textAnchor="middle"
            fill="#111114"
            fontSize="20"
            fontWeight="800"
            letterSpacing="1.5"
            fontFamily="'Bricolage Grotesque', 'Inter', system-ui, sans-serif"
          >
            AROON <tspan fill="#B91C1C">ACADEMY</tspan>
          </text>
        </svg>
      </div>
    </>
  );
}
