import Link from "next/link";
import PageBanner from "@/components/PageBanner";
import AboutTabs from "@/components/AboutTabs";
import SiteImage from "@/components/SiteImage";
import { SiteIcon } from "@/components/SiteIcons";
import { trustStats } from "@/lib/siteData";
import { constructMetadata } from "@/lib/seo/metadata";
import BreadcrumbSchema from "@/components/seo/BreadcrumbSchema";

export const metadata = constructMetadata({
  title: "About NeoHub | Coworking in Gomti Nagar, Lucknow",
  description:
    "NeoHub runs three coworking centres in Vibhuti Khand, Gomti Nagar: Cyber Heights, Bhavya (open 24h) and Experion. Cabins, desks and meeting rooms. Book a tour.",
  canonical: "/about-us",
  absoluteTitle: true,
  ogSubtitle: "Mission, vision & workspace culture in Lucknow",
  keywords: ["about neohub", "coworking company lucknow", "neohub gomti nagar"],
});

const counterIconNames = ["users", "building", "mapPin", "star"];

const counterStats = trustStats.map((stat, index) => ({
  ...stat,
  iconName: counterIconNames[index] || "building",
}));

const tabsData = [
  {
    title: "Our Mission",
    content: "Give startups, remote teams, and branch offices in Lucknow ready-to-use desks and private cabins in Gomti Nagar without three-year leases or fit-out overhead.",
  },
  {
    title: "Three Centres",
    content: "Cyber Heights (130+ seats), Bhavya Corporate Tower (500 seats) and Experion (300+ seats), all in Vibhuti Khand and open 24 hours. Cyber Heights and Experion close on Sundays.",
  },
  {
    title: "Our Commitment",
    content: "Dual-fiber internet, power backup, transparent published pricing, and responsive on-floor reception from day one.",
  },
];

export default function AboutPage() {
  return (
    <>
      <BreadcrumbSchema items={[{ name: "Home", item: "/" }, { name: "About Us", item: "/about-us" }]} />
      <PageBanner title="About NeoHub Coworking in Lucknow" breadcrumbLabel="About Us" />

      <div className="about-page">
        <section id="about-sec" className="position-relative" style={{ backgroundSize: "100% 100%", backgroundPosition: "bottom" }}>
          <div className="container">
            <div className="our-about-box text-md-start text-center">
              <div className="row align-items-center">
                <div className="col-md-6 align-self-center text-md-start text-center pe-lg-5 pe-md-2 aos-init" data-aos="fade-right">
                  <div className="col-md-12 col-sm-9 col-11 heading-box m-auto pb-2">
                    <p className="section-kicker">About Us</p>
                    <h2 className="about-main-heading">
                      Three Coworking Floors in Vibhuti Khand, Gomti Nagar
                    </h2>
                    <p className="about-paragraph">
                      NeoHub operates lockable private cabins, dedicated workstations, hot desks,
                      meeting rooms, and virtual office addresses across Cyber Heights, Bhavya
                      Corporate Tower, and Experion.
                    </p>
                    <p className="about-paragraph">
                      Teams comparing a cabin to a traditional lease can start with{" "}
                      <Link href="/blog/why-startups-choose-coworking-over-traditional-offices-lucknow">
                        why Lucknow startups choose coworking
                      </Link>
                      , then tour all three buildings in one afternoon.
                    </p>
                  </div>

                  <AboutTabs tabs={tabsData} />

                  <div className="about-button-box pt-xl-4 pt-lg-4 pt-md-3 pt-3 pb-md-0 pb-4 d-flex flex-wrap gap-3 justify-content-md-start justify-content-center">
                    <Link className="about-btn btn" href="/spaces">
                      Explore Our Spaces
                    </Link>
                    <Link className="neo-btn-outline" href="/contact">
                      Book a Free Tour
                    </Link>
                  </div>
                </div>

                <div className="col-lg-6 col-md-6 aos-init mb-md-0 mb-4" data-aos="fade-left">
                  <div className="About-image">
                    <div className="about-main-img-one" style={{ visibility: "visible", animationDuration: "2s", animationName: "zoomInUp" }}>
                      <SiteImage
                        src="/assets/image_33ea1c1c.webp"
                        alt="Team collaborating in a NeoHub-style coworking bay"
                        width={629}
                        height={453}
                        sizes="(max-width: 768px) 100vw, 530px"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="counter-sec" className="position-relative">
          <div className="container">
            <div className="our-counter-box text-md-start text-center">
              <div className="counter-stats-grid">
                {counterStats.map((stat, index) => (
                  <div key={index} className="counter-outer-box aos-init" data-aos="flip-left">
                    <div className="counter-stat-inner">
                      <div className="counter-icon-img">
                        <SiteIcon name={stat.iconName} size={24} />
                      </div>
                      <div className="counter-box">
                        <p className="counter-number">
                          <span className="counter-value">{stat.value}</span>
                          <span>{stat.suffix}</span>
                        </p>
                        <p className="counter-title">{stat.label}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
