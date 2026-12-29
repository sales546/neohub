import Link from "next/link";
import PageBanner from "@/components/PageBanner";
import SiteImage from "@/components/SiteImage";
import { constructMetadata } from "@/lib/seo/metadata";
import BreadcrumbSchema from "@/components/seo/BreadcrumbSchema";

export const metadata = constructMetadata({
  title: "Coworking Spaces & Meeting Rooms in Lucknow | NeoHub",
  description:
    "Cabins, dedicated desks, hot desks, meeting rooms, and virtual office plans across three Gomti Nagar centres. See live rates and book a tour.",
  canonical: "/spaces",
  absoluteTitle: true,
  ogSubtitle: "Cabins · Workstations · Conference rooms in Lucknow",
  keywords: ["coworking spaces lucknow", "meeting rooms gomti nagar", "private cabin pricing"],
});

const workspacePlans = [
  {
    title: "Private Cabins & Enterprise Suites",
    href: "/private-cabins",
    image: "/assets/spaces-private-cabins.webp",
    description:
      "Lockable cabins from ₹20,000/cabin/mo + GST (typically 4–8 seats) and custom enterprise suites for 5–50+ people with dedicated bandwidth.",
  },
  {
    title: "Dedicated Workstations",
    href: "/dedicated-desk",
    image: "/assets/spaces-workstations.webp",
    description:
      "Your own reserved desk from ₹5,500/mo + GST with an ergonomic chair, personal locker, and dual-fiber internet.",
  },
  {
    title: "Flexible Hot Desking",
    href: "/hot-desk",
    image: "/assets/spaces-hot-desking.webp",
    description:
      "Open-lounge seating from ₹350/day or ₹3,500/month with Wi-Fi and pantry access — pick any available desk.",
  },
  {
    title: "Meeting Rooms",
    href: "/meeting-rooms",
    image: "/assets/spaces-meeting-cabins.webp",
    description:
      "Hourly acoustic rooms (4–20 seats) from ₹500/hr with HD display, video-conferencing gear, and whiteboard — open to non-members.",
  },
  {
    title: "Conference & Event Halls",
    href: "/conference-hall",
    image: "/assets/spaces-conference.webp",
    description:
      "Workshops, town halls, and product launches with projector, audio, and event support — ₹7,500 half-day or ₹12,000 full day.",
  },
];

const centresData = [
  {
    title: "Levana Cyber Heights",
    href: "/levana-cyber-heights",
    image: "/assets/spaces-coworking.webp",
    description:
      "130+ seats on the 2nd floor opposite Indira Gandhi Pratishthan. Desks from ₹5,500/mo + GST. Open 24 hours, Monday to Saturday.",
  },
  {
    title: "Bhavya Corporate Tower",
    href: "/bhavya-corporate-tower",
    image: "/assets/spaces-enterprise.webp",
    description:
      "500 seats on the 4th floor, Vijaipur Colony. Open 24 hours, every day. NeoHub's largest floor in Vibhuti Khand.",
  },
  {
    title: "Experion",
    href: "/experion",
    image: "/assets/spaces-events.webp",
    description:
      "300+ seats on the 6th floor of Experion, Vibhuti Khand. Desks from ₹6,500/mo + GST. Open 24 hours, Monday to Saturday.",
  },
];

const businessServicesData = [
  {
    title: "Virtual Office & Business Address",
    href: "/virtual-office",
    image: "/assets/spaces-hot-desking.webp",
    description:
      "Gomti Nagar business address with mail handling and meeting-room access from ₹12,000/year + GST (no Google listing).",
  },
  {
    title: "GST Registration Address",
    href: "/gst-registration-lucknow",
    image: "/assets/spaces-private-cabins.webp",
    description:
      "₹18,000/year kit: landlord NOC, utility bill, rent agreement, and ownership papers for Lucknow GST filing.",
  },
  {
    title: "Company Registration Address",
    href: "/company-registration-lucknow",
    image: "/assets/spaces-workstations.webp",
    description:
      "₹12,000/year Gomti Nagar registered-office address for MCA incorporation and mail handling without the GST pack.",
  },
  {
    title: "Office Space for Rent in Lucknow",
    href: "/office-space-for-rent-lucknow",
    image: "/assets/spaces-enterprise.webp",
    description:
      "Ready lockable cabins and team floors in Vibhuti Khand instead of signing a 3-year bare-shell commercial lease.",
  },
  {
    title: "Managed Office in Gomti Nagar",
    href: "/managed-office-gomti-nagar",
    image: "/assets/spaces-conference.webp",
    description:
      "A furnished private office with fiber, housekeeping, and reception already run across Cyber Heights, Bhavya, or Experion.",
  },
];

function SpaceSectionGrid({ id, kicker, heading, items }) {
  return (
    <section id={id} className="position-relative spaces-section-block">
      <div className="container">
        <div className="col-md-8 col-lg-7 heading-box m-auto text-center mb-lg-5 mb-4">
          <p className="section-kicker">{kicker}</p>
          <h2 className="about-main-heading">{heading}</h2>
        </div>
        <div className="row">
          {items.map((space) => (
            <div key={space.href} className="col-xl-4 col-lg-4 col-md-6 col-sm-6 col-12 spaces-content-outer mb-4">
              <div className="spaces-img-outer-box">
                <div className="spaces-image-box">
                  <Link href={space.href}>
                    <SiteImage
                      src={space.image}
                      className="space-image"
                      alt={space.title}
                      width={640}
                      height={420}
                      sizes="(max-width: 768px) 100vw, 33vw"
                    />
                  </Link>
                </div>
              </div>
              <div className="spaces-box-outer">
                <div className="spaces-content-box">
                  <div className="spaces-text-box align-self-center text-center">
                    <h3 className="spaces-title mb-2">
                      <Link href={space.href}>{space.title}</Link>
                    </h3>
                    <p>{space.description}</p>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default function SpacesPage() {
  return (
    <>
      <BreadcrumbSchema items={[{ name: "Home", item: "/" }, { name: "Spaces", item: "/spaces" }]} />
      <PageBanner title="Workspaces & Centres in Gomti Nagar" breadcrumbLabel="Spaces" />

      <div id="spaces-page" className="position-relative">
        <div className="container pt-5">
          <div className="col-md-9 col-lg-8 heading-box m-auto text-center">
            <h2 className="about-main-heading">Cabins, desks, meeting rooms, and virtual office</h2>
            <p>
              Published rates are on <Link href="/pricing">NeoHub pricing</Link> and{" "}
              <Link href="/blog/coworking-space-pricing-lucknow-2026">
                coworking space pricing in Lucknow (2026)
              </Link>
              . Hourly rooms are covered in{" "}
              <Link href="/blog/meeting-rooms-conference-booking-gomti-nagar">
                meeting room booking in Gomti Nagar
              </Link>
              .
            </p>
          </div>
        </div>

        <SpaceSectionGrid
          id="spaces-plans"
          kicker="By Workspace Type"
          heading="Workspace plans"
          items={workspacePlans}
        />

        <SpaceSectionGrid
          id="spaces-centres"
          kicker="Vibhuti Khand"
          heading="Our three Gomti Nagar centres"
          items={centresData}
        />

        <SpaceSectionGrid
          id="spaces-business"
          kicker="Addresses & Suites"
          heading="Virtual office & managed solutions"
          items={businessServicesData}
        />
      </div>
    </>
  );
}
