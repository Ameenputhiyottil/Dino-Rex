export function TitleEmblem() {
  return (
    <div className="flex flex-col items-center select-none animate-gentle-bob">
      <svg
        viewBox="0 0 440 108"
        className="w-[310px] sm:w-[400px] md:w-[460px] h-auto"
        role="img"
        aria-label="Dino Rex"
      >
        <g>
          <text
            x="220"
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
            Dino Rex
          </text>
          <text
            x="220"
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
            Dino Rex
          </text>
        </g>

        <g transform="translate(220 95)">
          <path
            d="M-162 0 L-136 0 M136 0 L162 0"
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
            letterSpacing="3"
            fill="#1e293b"
          >
            PLAY • RUN • SURVIVE
          </text>
        </g>
      </svg>
    </div>
  );
}
