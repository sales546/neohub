import Link from "next/link";
import HomeSliderForm from "@/components/HomeSliderForm";
import { buildWhatsAppUrl } from "@/lib/siteData";

const HERO_FACTS = [
  { value: "1,000+", label: "Seats across 3 floors" },
  { value: "24 Hours", label: "Open at Bhavya Tower" },
  { value: "₹5,500/mo", label: "Dedicated desks (+ GST)" },
];

/**
 * Architectural coworking floor-plan line art (private cabin, desk bay,
 * and conference table) with gentle CSS-only corridor flow and zone beacons.
 */
function HeroWorkspaceMotion() {
  return (
    <svg
      className="neo-hero-motion"
      viewBox="0 0 1440 620"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <pattern id="neo-arch-grid" width="64" height="64" patternUnits="userSpaceOnUse">
          <path d="M64 0H0V64" fill="none" stroke="#0f172a" strokeOpacity="0.04" strokeWidth="1" />
        </pattern>
        <radialGradient id="neo-arch-fade" cx="72%" cy="48%" r="58%">
          <stop offset="0" stopColor="#fff" stopOpacity="1" />
          <stop offset="0.65" stopColor="#fff" stopOpacity="0.6" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        <mask id="neo-arch-mask">
          <rect width="1440" height="620" fill="url(#neo-arch-fade)" />
        </mask>
      </defs>

      <g mask="url(#neo-arch-mask)">
        <rect width="1440" height="620" fill="url(#neo-arch-grid)" />

        {/* Architectural workspace plan */}
        <g fill="none" stroke="#0f172a" strokeOpacity="0.09" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round">
          {/* Private Cabin zone (top-center-right) */}
          <rect x="640" y="72" width="230" height="150" rx="14" />
          <path d="M640 165a42 42 0 0 0 42-42h-42" strokeOpacity="0.12" />
          <rect x="705" y="102" width="118" height="44" rx="6" />
          <rect x="742" y="114" width="44" height="14" rx="3" />
          <circle cx="764" cy="172" r="14" />

          {/* Meeting / Conference room (lower-center) */}
          <rect x="570" y="340" width="250" height="175" rx="18" />
          <rect x="635" y="388" width="120" height="78" rx="36" strokeOpacity="0.14" />
          {/* Chairs around conference table */}
          <circle cx="668" cy="368" r="9" />
          <circle cx="722" cy="368" r="9" />
          <circle cx="668" cy="486" r="9" />
          <circle cx="722" cy="486" r="9" />
          <circle cx="614" cy="427" r="9" />
          <circle cx="776" cy="427" r="9" />

          {/* Open workstation bay (right side behind card edge) */}
          <g className="neo-hero-float-group">
            <rect x="1210" y="105" width="175" height="285" rx="16" />
            <rect x="1238" y="142" width="52" height="84" rx="8" />
            <rect x="1306" y="142" width="52" height="84" rx="8" />
            <rect x="1238" y="256" width="52" height="84" rx="8" />
            <rect x="1306" y="256" width="52" height="84" rx="8" />
          </g>
        </g>

        {/* Subtle corridor connection lines + slow light trace */}
        <path
          d="M764 222 C764 286, 695 280, 695 340 M870 148 C1020 148, 1080 245, 1210 245"
          fill="none"
          stroke="#ff5b2e"
          strokeOpacity="0.14"
          strokeWidth="1.5"
          strokeDasharray="4 6"
        />
        <path
          className="neo-hero-trace"
          d="M764 222 C764 286, 695 280, 695 340"
          fill="none"
          stroke="#ff5b2e"
          strokeOpacity="0.55"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path
          className="neo-hero-trace neo-hero-trace--delayed"
          d="M870 148 C1020 148, 1080 245, 1210 245"
          fill="none"
          stroke="#ff5b2e"
          strokeOpacity="0.5"
          strokeWidth="2"
          strokeLinecap="round"
        />

        {/* Soft breathing beacons on the three workspace zones */}
        <g className="neo-hero-beacon neo-hero-beacon--1">
          <circle className="neo-hero-beacon-ring" cx="764" cy="148" r="14" fill="none" stroke="#ff5b2e" strokeWidth="1.5" />
          <circle cx="764" cy="148" r="4" fill="#ff5b2e" fillOpacity="0.7" />
        </g>
        <g className="neo-hero-beacon neo-hero-beacon--2">
          <circle className="neo-hero-beacon-ring" cx="695" cy="427" r="14" fill="none" stroke="#ff5b2e" strokeWidth="1.5" />
          <circle cx="695" cy="427" r="4" fill="#ff5b2e" fillOpacity="0.7" />
        </g>
        <g className="neo-hero-beacon neo-hero-beacon--3">
          <circle className="neo-hero-beacon-ring" cx="1297" cy="245" r="14" fill="none" stroke="#ff5b2e" strokeWidth="1.5" />
          <circle cx="1297" cy="245" r="4" fill="#ff5b2e" fillOpacity="0.7" />
        </g>
      </g>
    </svg>
  );
}

export default function HomeHero() {
  return (
    <section className="neo-hero" aria-label="NeoHub hero">
      <div className="neo-hero-backdrop" aria-hidden="true">
        <HeroWorkspaceMotion />
      </div>

      <div className="neo-hero-layout">
        <div className="neo-hero-copy">
          <p className="neo-hero-eyebrow">Gomti Nagar, Lucknow · Cyber Heights · Bhavya · Experion</p>
          <h1>NeoHub — Premium Coworking in Gomti Nagar, Lucknow</h1>
          <p className="neo-hero-lead">
            Private cabins, dedicated workstations, and conference rooms across three Vibhuti Khand
            centres — ready from day one with transparent monthly pricing.
          </p>
          <div className="neo-hero-actions">
            <Link href="/spaces" className="neo-hero-btn">
              Explore Spaces
            </Link>
            <a
              href={buildWhatsAppUrl("Hi NeoHub, I would like to book a tour")}
              target="_blank"
              rel="noopener noreferrer"
              className="neo-hero-btn neo-hero-btn--ghost"
            >
              Book a Tour
            </a>
          </div>
          <dl className="neo-hero-facts">
            {HERO_FACTS.map((fact) => (
              <div key={fact.label} className="neo-hero-fact">
                <dt>{fact.label}</dt>
                <dd>{fact.value}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="neo-hero-form">
          <div className="neo-form-card slider-touch-form-box">
            <h2>Start Working at NeoHub</h2>
            <p className="neo-form-subtitle">Book a tour — we&apos;ll respond within 24 hours.</p>
            <HomeSliderForm />
          </div>
        </div>
      </div>
    </section>
  );
}
