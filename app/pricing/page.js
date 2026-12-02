import Link from "next/link";
import PageBanner from "@/components/PageBanner";
import BreadcrumbSchema from "@/components/seo/BreadcrumbSchema";
import FAQSchema from "@/components/seo/FAQSchema";
import FaqAccordion from "@/components/FaqAccordion";
import PlanFitGuide from "@/components/seo/PlanFitGuide";
import { hotDeskRates, inr, serviceData } from "@/lib/content/services";
import { constructMetadata } from "@/lib/seo/metadata";
import { neoHubAddresses, siteContact } from "@/lib/siteData";

export const metadata = constructMetadata({
  title: "NeoHub Pricing Lucknow | Desks, Cabins & Meeting Rooms",
  description:
    "NeoHub rates in Gomti Nagar: hot desks ₹350/day, desks from ₹5,500/mo, cabins from ₹20,000/mo, meeting rooms from ₹500/hr (+ GST where noted). Book a tour.",
  canonical: "/pricing",
  absoluteTitle: true,
  ogSubtitle: "Cyber Heights · Bhavya · Experion · published rates",
  keywords: [
    "neohub pricing lucknow",
    "coworking price gomti nagar",
    "meeting room rate lucknow",
  ],
});

const cyber = neoHubAddresses.find((c) => c.id === "levana");
const bhavya = neoHubAddresses.find((c) => c.id === "bhavya");
const experion = neoHubAddresses.find((c) => c.id === "experion");

const rows = [
  { product: "Seats", cyber: cyber.seats, bhavya: bhavya.seats, experion: experion.seats },
  { product: "Hours", cyber: cyber.hours, bhavya: bhavya.hours, experion: experion.hours },
  {
    product: "Hot desk",
    all: `${inr(hotDeskRates.day)}/day or ${inr(hotDeskRates.month)}/mo, any centre with a free seat`,
  },
  {
    product: "Dedicated desk",
    cyber: `${inr(cyber.pricing.workstation)}/mo + GST`,
    bhavya: `${inr(bhavya.pricing.workstation)}/mo + GST`,
    experion: `${inr(experion.pricing.workstation)}/mo + GST`,
  },
  {
    product: "Private cabin",
    cyber: `from ${inr(cyber.pricing.cabin)}/cabin/mo + GST`,
    bhavya: `from ${inr(bhavya.pricing.cabin)}/cabin/mo + GST`,
    experion: `from ${inr(experion.pricing.cabin)}/cabin/mo + GST`,
  },
  {
    product: "Meeting / conference",
    cyber: `${inr(cyber.pricing.conference)}/hr`,
    bhavya: `${inr(bhavya.pricing.conference)}/hr`,
    experion: `${inr(experion.pricing.conference)}/hr`,
  },
  {
    product: "Virtual office address",
    cyber: "₹12,000/year + GST",
    bhavya: "Mail handled at Cyber Heights",
    experion: "—",
  },
  {
    product: "GST registration kit",
    cyber: "₹18,000/year",
    bhavya: "—",
    experion: "—",
  },
  {
    product: "Half-day conference package",
    cyber: "from ₹7,500 / 4 hours",
    bhavya: "from ₹7,500 / 4 hours",
    experion: "Ask on tour",
  },
];

// Reuse the answers published on each product page so prices are stated once.
function faq(slug, question) {
  const item = serviceData[slug].faqs.find((f) => f.question === question);
  if (!item) throw new Error(`Missing FAQ "${question}" on ${slug}`);
  return item;
}

const pricingFaqs = [
  faq("dedicated-desk", "Is the ₹5,500 rate per seat?"),
  faq("private-cabins", "Is ₹20,000 per seat or per cabin?"),
  faq("hot-desk", "What is the monthly hot-desk rate?"),
  faq("meeting-rooms", "Can I book a meeting room for just one hour?"),
  faq("virtual-office", "What is the difference between ₹12,000 and ₹18,000?"),
  faq("private-cabins", "Is there a lock-in period?"),
  faq("dedicated-desk", "What is included besides the desk?"),
];

const breadcrumbItems = [
  { name: "Home", item: "/" },
  { name: "Pricing", item: "/pricing" },
];

export default function PricingPage() {
  return (
    <>
      <PageBanner title="NeoHub Pricing — Gomti Nagar Centres" breadcrumbLabel="Pricing" />
      <BreadcrumbSchema items={breadcrumbItems} />
      <FAQSchema items={pricingFaqs} />

      <div className="seo-page">
        <div className="container">
          <div className="seo-page-inner">
            <div className="seo-hero">
              <span className="seo-eyebrow">Published rates</span>
              <h2 className="seo-title">Desks, cabins, and rooms across three centres</h2>
              <p className="seo-lead">
                Starting prices at Levana Cyber Heights, Bhavya Corporate Tower, and Experion in
                Vibhuti Khand. Cabin figures are per cabin (typically 4–8 seats), not per seat.
                GST is extra where noted. Call {siteContact.phone} to confirm the floor you want
                before you sign.
              </p>
            </div>

            <div className="seo-card">
              <div className="seo-compare-wrap">
                <table className="seo-compare-table">
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th>
                        <Link href="/levana-cyber-heights">Cyber Heights</Link>
                      </th>
                      <th>
                        <Link href="/bhavya-corporate-tower">Bhavya</Link>
                      </th>
                      <th>
                        <Link href="/experion">Experion</Link>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((row) => (
                      <tr key={row.product}>
                        <td>{row.product}</td>
                        {row.all ? (
                          <td colSpan={3}>{row.all}</td>
                        ) : (
                          <>
                            <td>{row.cyber}</td>
                            <td>{row.bhavya}</td>
                            <td>{row.experion}</td>
                          </>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="seo-price-note" style={{ marginTop: 16 }}>
                Virtual office and GST kits use a Gomti Nagar address with mail handling. They are
                not centre-specific Experion listings and do not include a Google Business Profile.
                Half-day conference rates for Experion are confirmed on the tour — we do not
                publish a third-centre figure here.
              </p>
              <div className="seo-cta-row" style={{ margin: "18px 0 0" }}>
                <Link href="/contact" className="seo-cta-btn">
                  Book a free tour
                </Link>
                <Link href="/virtual-office" className="seo-cta-btn seo-cta-btn-ghost">
                  Virtual office &amp; GST kit
                </Link>
              </div>
            </div>

            <PlanFitGuide />

            <div className="seo-card">
              <h2 className="seo-card-title">Pricing questions</h2>
              <FaqAccordion items={pricingFaqs} />
            </div>

            <div className="seo-cta-row">
              <Link href="/contact" className="seo-cta-btn">
                Book a free tour
              </Link>
              <Link href="/meeting-rooms" className="seo-cta-btn seo-cta-btn-ghost">
                Meeting rooms
              </Link>
              <Link href="/spaces" className="seo-cta-btn seo-cta-btn-ghost">
                All workspaces
              </Link>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
