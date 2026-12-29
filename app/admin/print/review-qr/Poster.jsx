import localFont from "next/font/local";

// An Indian display face, chunky enough to read across a pantry.
const baloo = localFont({ src: "../../../fonts/baloo2-latin.woff2", weight: "600 800", preload: false });

const ORANGE = "#ff5b2e", MARIGOLD = "#ffc233", CHAI = "#dc9148", INK = "#2b1206", CREAM = "#fff3dc";
const GROUND = { "cyber-heights": "#2340c7", bhavya: "#0a6b4e", experion: "#8a1c4a" };

/** The logo redrawn as shapes: the PNG is 182px wide and prints blurry. */
function Logo(props) {
  return (
    <svg viewBox="0 0 182 35" role="img" aria-label="NeoHub Coworking" {...props}>
      <path fill="currentColor" d="M1.2 33V2.1h5.7l20.9 29.7-2.6 1.8L5 5.8V33zM29.8 2.1H33V16h15.8v3.5H33V33h-3.2zM52.6 2l5.9 5.3v2.9h-4.1v4.5h-3.5v-4.5h-4.1V7.3z" />
      <path fill="none" stroke="currentColor" strokeWidth="2.1" d="M68 23.8V5h1.5l11.2 17.7H82V4M101.8 5H89v17.7h12.8M89 13.5h12.8M126 4v19.8M140 4v19.8M126 13.6h14M146.2 4v13.9a4.8 4.8 0 0 0 4.8 4.8h4a4.8 4.8 0 0 0 4.8-4.8V4M167 13.6h8.6a4.3 4.3 0 0 0 0-8.6H167v17.7h8.6a4.55 4.55 0 0 0 0-9.1" />
      <rect x="105.4" y="5" width="14.6" height="17.7" rx="5" fill="none" stroke="currentColor" strokeWidth="2.1" />
      <text x="95" y="33.5" fontSize="7.8" textLength="52" fill="currentColor" style={{ fontFamily: "var(--font-outfit)" }}>COWORKING</text>
    </svg>
  );
}

/** Seen from above and tucked under the table; `at` is degrees clockwise from the top. */
function Chair({ at, color }) {
  return (
    <g transform={`rotate(${at} 74 124) translate(74 58)`}>
      <rect x="-14" y="-10" width="28" height="28" rx="8" fill={color} />
      <path d="M-16 -4C-15 -17 15 -17 16 -4" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
    </g>
  );
}

function Chai({ x, y }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle cx="1" cy="1.4" r="7" fill="#000" opacity=".14" />
      <circle r="7" fill="#fff" />
      <circle r="5.6" fill={CHAI} />
      <path d="M-3.6 -1.2A3.8 3.8 0 0 1 -.6 -3.8" fill="none" stroke={CREAM} strokeWidth="1.1" strokeLinecap="round" />
    </g>
  );
}

function Biscuit({ x, y, turn }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn})`}>
      <rect x="-5.5" y="-3.7" width="11" height="7.4" rx="1.4" fill="#e8a13a" stroke="#b8701a" strokeWidth=".6" />
      <path d="M-3 -1.3h0M0 -1.3h0M3 -1.3h0M-3 1.3h0M0 1.3h0M3 1.3h0" stroke="#b8701a" strokeWidth="1.1" strokeLinecap="round" />
    </g>
  );
}

/** A5, drawn in millimetres: a coworking table from above, with the QR as its placemat. */
export default function Poster({ slug, name }) {
  return (
    <svg viewBox="0 0 148 210" className={`${baloo.className} block h-full w-full`} role="img" aria-label={`Spill the chai. Scan to review NeoHub ${name} on Google.`}>
      <rect width="148" height="210" fill={GROUND[slug]} />
      <g fill={CREAM}>
        <text x="10" y="30" fontSize="30" fontWeight="800" letterSpacing="-.8">Spill</text>
        <text x="10" y="57.5" fontSize="30" fontWeight="800" letterSpacing="-.8">the chai.</text>
        <text fontSize="6.6" fontWeight="600"><tspan x="84" y="16.5">What’s it really</tspan><tspan x="84" y="24">like working here?</tspan></text>
      </g>

      <Chair at={-52} color={ORANGE} /><Chair at={52} color={MARIGOLD} />
      <Chair at={-104} color={MARIGOLD} /><Chair at={104} color={ORANGE} />
      <circle cx="75.5" cy="126.5" r="56" opacity=".22" />
      <circle cx="74" cy="124" r="56" fill={ORANGE} />
      <circle cx="74" cy="124" r="53.6" fill="none" stroke="#fff" strokeOpacity=".35" strokeWidth=".7" />

      <Chai x={63} y={77.5} /><Chai x={81} y={76.5} />
      <Biscuit x={95} y={80} turn={24} /><Biscuit x={99} y={82.6} turn={52} />
      <g transform="rotate(-7 27.5 124)">
        <rect x="21.5" y="110" width="12" height="28" rx="1.4" fill={MARIGOLD} />
        <path d="M24 110v28" stroke={INK} strokeWidth=".7" />
        <path d="M30 115v17" stroke={INK} strokeWidth="1.6" strokeLinecap="round" />
      </g>
      <g transform="rotate(9 120.5 124)">
        <rect x="115" y="113" width="11" height="22" rx="2.2" fill={INK} />
        <rect x="116.1" y="114.6" width="8.8" height="18.8" rx="1.2" fill="#bfe3ff" />
        <path d="M118 119h5M118 122h5M118 125h3" stroke={INK} strokeWidth=".9" strokeLinecap="round" />
      </g>

      <rect x="38" y="88.5" width="74" height="74" rx="2" opacity=".18" />
      <rect x="37" y="87" width="74" height="74" rx="2" fill="#fff" />
      {/* Kept square and black on white with its full margin, so it always scans. */}
      <image href={`/qr/review-${slug}.svg`} x="38" y="88" width="72" height="72" />

      {/* The spill runs off the table and carries the instruction. */}
      <path fill={CHAI} d="M0 188C9 182 20 187 31 183.5C44 179 47 170.5 58 167.5C67 165 78 165 84 168C91 171.5 88 178 98 181C111 185 121 177.5 133 182C140 184.5 144 184 148 182V210H0Z" />
      <path d="M57 171.5C49 174 46 182 34 186.5" fill="none" stroke={CREAM} strokeWidth="1.5" strokeLinecap="round" />
      <g fill={CHAI}><circle cx="37" cy="173.5" r="2" /><circle cx="17" cy="180" r="1.7" /><circle cx="113" cy="176" r="2.3" /></g>
      <g transform="translate(84 171.5) rotate(-14)">
        <path d="M0 -7.5L21 -5V5L0 7.5Z" fill="#dff1ff" />
        <path d="M0 2.5L14 5.85L0 7.5Z" fill={CHAI} />
        <path d="M2 -4.3L18 -2.9M2 -.4L18 -.3" stroke="#8fc3e8" strokeWidth="1" strokeLinecap="round" />
        <path d="M19 -5.25L21.5 -5V5L19 5.25Z" fill="#8fc3e8" />
        <ellipse rx="2.6" ry="7.5" fill="#fff" />
        <path d="M-2.2 2.5H2.2A2.6 7.5 0 0 1 -2.2 2.5Z" fill={CHAI} />
      </g>

      <g fill={INK}>
        <text x="10" y="197" fontSize="10" fontWeight="800" letterSpacing="-.15">Scan and tell Google</text>
        <text x="10" y="203.5" fontSize="4.6" fontWeight="600">{name}</text>
      </g>
      <Logo x="105" y="197" width="33" height="6.35" color={INK} />
    </svg>
  );
}
