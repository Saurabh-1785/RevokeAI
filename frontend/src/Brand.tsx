// The mark is an R whose last piece has been released: consent withdrawn, letter still readable.
export function Mark() {
  return (
    <svg className="mark" viewBox="0 0 48 48" fill="none" aria-hidden="true">
      <defs>
        <linearGradient
          id="markFill"
          x1="4"
          y1="2"
          x2="44"
          y2="46"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#1fc8a9" />
          <stop offset=".55" stopColor="#0f7f94" />
          <stop offset="1" stopColor="#1b3f78" />
        </linearGradient>
      </defs>
      <rect width="48" height="48" rx="13" fill="url(#markFill)" />
      <path
        className="markLetter"
        pathLength="1"
        d="M15.5 36V12.5h9.3a7.4 7.4 0 0 1 0 14.8h-9.3M24 27.3l3.6 3.8"
      />
      <circle className="markPiece" cx="33" cy="36" r="3.5" />
    </svg>
  );
}

const wave = (y: number, rise: number) =>
  `M0 ${y}` +
  Array.from({ length: 8 }, () => `q50 ${-rise} 100 0t100 0`).join("") +
  "V520H0Z";

// Decorative only. It is hidden from assistive technology and holds no archive data.
export function Harbor() {
  return (
    <svg
      className="harbor"
      viewBox="0 0 800 520"
      preserveAspectRatio="xMidYMax slice"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="dawn" x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="#1b5a72" stopOpacity="0" />
          <stop offset=".55" stopColor="#2f8288" stopOpacity=".7" />
          <stop offset=".84" stopColor="#e9a184" />
          <stop offset="1" stopColor="#ffd3a8" />
        </linearGradient>
        <linearGradient id="water" x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="#d99a86" />
          <stop offset=".2" stopColor="#3f8088" />
          <stop offset="1" stopColor="#0d3247" />
        </linearGradient>
        <radialGradient id="glow">
          <stop stopColor="#ffe9c4" stopOpacity=".95" />
          <stop offset=".35" stopColor="#ffc394" stopOpacity=".5" />
          <stop offset="1" stopColor="#ffb08a" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="800" height="322" fill="url(#dawn)" />
      <circle className="sunGlow" cx="520" cy="300" r="190" fill="url(#glow)" />
      <circle className="sun" cx="520" cy="304" r="44" fill="#fff0d2" />
      <path
        fill="#2b6273"
        opacity=".55"
        d="M0 320v-22l70-20 60 12 74-34 88 38 70-10 60 36ZM800 320v-30l-56-16-72 20-58 26Z"
      />
      <rect y="318" width="800" height="202" fill="url(#water)" />
      <path
        className="glint"
        stroke="#ffe5c0"
        strokeWidth="4"
        strokeLinecap="round"
        d="M484 334h74M496 348h48M474 364h90M504 380h36"
      />
      <g className="ferry">
        <g className="bob">
          <path fill="#102a40" d="M0 330h150l-16 27H18Z" />
          <path fill="#f6efe2" d="M22 312h104v18H22Z" />
          <path fill="#dfe7e4" d="M40 297h66v15H40Z" />
          <path fill="#ef8f74" d="M62 277h15v20H62Z" />
          <path fill="#102a40" d="M62 277h15v6H62Z" />
          <path
            stroke="#1c4e63"
            strokeWidth="5"
            strokeDasharray="7 8"
            d="M31 321h88M48 304.5h52"
          />
          <g fill="#fff" className="smoke">
            <circle cx="68" cy="268" r="6" />
            <circle cx="58" cy="257" r="8" />
            <circle cx="44" cy="246" r="10" />
          </g>
        </g>
      </g>
      <path className="wave far" fill="#1f6473" d={wave(352, 9)} />
      <path className="wave middle" fill="#154a5f" d={wave(392, 13)} />
      <path className="wave near" fill="#0c2c43" d={wave(440, 17)} />
    </svg>
  );
}
