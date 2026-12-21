export function TitleEmblem() {
  return (
    <div className="flex flex-col items-center select-none animate-gentle-bob">
      <svg
        viewBox="0 0 420 108"
        className="w-[300px] sm:w-[390px] md:w-[440px] h-auto"
        role="img"
        aria-label="Dino Run"
      >
        <g>
          <text
            x="210"
            y="74"
            textAnchor="middle"
            aria-hidden="true"
            fontFamily="'Fraunces', Georgia, serif"
            fontSize="68"
            fontWeight="800"
            letterSpacing="-1.5"
            fill="#0f172a"
            opacity="0.22"
          >
            Dino Run
          </text>
          <text
            x="210"
            y="70"
            textAnchor="middle"
            fontFamily="'Fraunces', Georgia, serif"
            fontSize="68"
            fontWeight="800"
            letterSpacing="-1.5"
            fill="#0f766e"
            stroke="#ffffff"
            strokeWidth="10"
            paintOrder="stroke fill"
          >
            Dino Run
          </text>
        </g>

        <g transform="translate(210 95)">
          <path
            d="M-118 0 L-92 0 M92 0 L118 0"
            stroke="#334155"
            strokeWidth="2.2"
            strokeLinecap="round"
            opacity="0.55"
          />
          <text
            x="0"
            y="4"
            textAnchor="middle"
            fontFamily="'Outfit', sans-serif"
            fontSize="13.5"
            fontWeight="700"
            letterSpacing="3.2"
            fill="#1e293b"
          >
            INFINITE LEVELS
          </text>
        </g>
      </svg>
    </div>
  );
}
