import Link from "next/link";
import AboutTabs from "@/components/AboutTabs";
import HomeGallery from "@/components/HomeGallery";
import ClientPartners from "@/components/ClientPartners";
import HomeHero from "@/components/home/HomeHero";
import HomeTestimonials from "@/components/home/HomeTestimonials";
import {
  trustStats,
  pricingPlans,
  aboutHighlights,
  buildPlanWhatsAppUrl,
  workspaceGuideLinks,
} from "@/lib/siteData";
import BlogCard from "@/components/blog/BlogCard";
import { SiteIcon } from "@/components/SiteIcons";
import SiteImage from "@/components/SiteImage";
import { getBlogPosts } from "@/lib/blog/queries";
import { constructMetadata } from "@/lib/seo/metadata";
import JsonLd from "@/components/seo/JsonLd";
import { getWebSiteSchema, getNetworkLocationsSchema } from "@/lib/seo/schema";

export const metadata = constructMetadata({
  // Kept under ~58 chars so Google does not truncate it in results.
  title: "Coworking Space in Gomti Nagar, Lucknow | NeoHub",
  description:
    "Coworking in Gomti Nagar, Lucknow: private cabins, desks from ₹5,500/mo and meeting rooms from ₹500/hr at Cyber Heights, Bhavya & Experion. Book a free tour.",
  canonical: "/",
  absoluteTitle: true,
  ogSubtitle: "Bhavya · Cyber Heights · Experion · Gomti Nagar",
  keywords: [
    "shared office space lucknow",
    "office space in gomti nagar",
    "private cabins lucknow",
    "conference rooms lucknow",
    "levana cyber heights office",
  ],
});

const services = [
  { iconName: "wifi", title: "Fast Internet", desc: "Dual-fiber gigabit internet with automated failover and enterprise-grade security protocols." },
  { iconName: "clock", title: "24 Hr Access", desc: "Work at your own pace with secure biometric access cards available around the clock." },
  { iconName: "projector", title: "HD Projector", desc: "Ultra-HD projection screens and wireless smart TV casting for premium client presentations." },
  { iconName: "sparkles", title: "Cleaning Services", desc: "Continuous cleaning and sanitization services to ensure a clean, germ-free workspace." },
  { iconName: "car", title: "Car Parking", desc: "Member and visitor parking across our Vibhuti Khand buildings — confirm basement or ground bays on tour." },
  { iconName: "printer", title: "Office Equipment", desc: "High-speed printing, scanning, shredding facilities, and general stationery support." },
  { iconName: "lock", title: "Personal Lockers", desc: "Secure, digital-locking storage compartments for your personal files and valuables." },
  { iconName: "coffee", title: "Coffee Machine", desc: "Unlimited premium ground coffee, assorted teas, and filtered drinking water at the pantry." },
];

const aboutTabs = [
  { title: "Our Mission", content: "Give freelancers, startups, and branch offices in Lucknow ready-to-work desks and lockable cabins in Gomti Nagar without three-year lease lock-ins or utility setup." },
  { title: "Our Vision", content: "Run practical, well-maintained floors across Vibhuti Khand where small teams can start with one desk and expand into a private cabin in the same neighbourhood." },
  { title: "Our Commitment", content: "Dual-fiber internet, generator backup, transparent published rates, and responsive on-floor reception across Cyber Heights, Bhavya, and Experion." },
];

const spacesCarousel = [
  {
    title: "Premium Private Cabins",
    href: "/private-cabins",
    desc: "Secure, lockable cabins tailored for startups and businesses requiring high privacy and dedicated bandwidth.",
    image: "/assets/spaces-private-cabins.webp",
    alt: "Private office spaces at NeoHub Lucknow",
    info: [["Capacity", "4–15 seats"], ["Status", "Available"], ["Access", "24/7 (Bhavya)"], ["Type", "Private Cabin"], ["WiFi", "Gigabit"], ["From", "₹20,000/mo"]],
  },
  {
    title: "Flexible Hot Desking",
    href: "/hot-desk",
    desc: "On-demand workspace access by the day or month, giving you the freedom to work from any open seat in the hub.",
    image: "/assets/spaces-hot-desking.webp",
    alt: "Hot desking coworking tables at NeoHub Gomti Nagar",
    info: [["Pass", "Daily / Monthly"], ["Status", "Available"], ["Hours", "Centre hours"], ["Type", "Hot Desk"], ["WiFi", "Gigabit"], ["From", "₹350/day"]],
  },
  {
    title: "Event & Workshop Spaces",
    href: "/conference-hall",
    desc: "Versatile event layouts with AV systems and projector screens to host meetups, workshops, and company announcements.",
    image: "/assets/spaces-events.webp",
    alt: "Coworking office break rooms and wellness amenities",
    info: [["Layout", "Flexible"], ["Status", "On request"], ["AV", "Included"], ["Type", "Conference Hall"], ["WiFi", "Gigabit"], ["From", "₹7,500"]],
  },
  {
    title: "Private Meeting Cabins",
    href: "/meeting-rooms",
    desc: "Acoustic-insulated compact cabins designed for focused team discussions, video calls, or executive interviews.",
    image: "/assets/spaces-meeting-cabins.webp",
    alt: "Startup team workspaces in Lucknow",
    info: [["Seats", "4–8"], ["Status", "Available"], ["Access", "Hourly"], ["Type", "Meeting Cabin"], ["WiFi", "Gigabit"], ["From", "₹500/hr"]],
  },
  {
    title: "Dedicated Workstations",
    href: "/dedicated-desk",
    desc: "Your own reserved desk in a shared environment, complete with lockable drawers and premium ergonomic chairs.",
    image: "/assets/spaces-workstations.webp",
    alt: "Dedicated desks and ergonomic workstations",
    info: [["Desk", "Reserved"], ["Status", "Available"], ["Access", "24/7 (Bhavya)"], ["Type", "Workstation"], ["WiFi", "Gigabit"], ["From", "₹5,500/mo"]],
  },
  {
    title: "State-of-the-Art Conference Rooms",
    href: "/conference-hall",
    desc: "High-tech meeting rooms equipped with smart TVs, video conferencing gear, writeable boards, and tea/coffee services.",
    image: "/assets/spaces-conference.webp",
    alt: "High-tech corporate meeting rooms",
    info: [["Seats", "8–20"], ["Status", "Available"], ["AV", "HD Projector"], ["Type", "Conference"], ["WiFi", "Gigabit"], ["From", "₹500/hr"]],
  },
  {
    title: "Shared Coworking Desks",
    href: "/hot-desk",
    desc: "Flexible, plug-and-play seating options in our open-plan area, perfect for freelancers and remote professionals.",
    image: "/assets/spaces-coworking.webp",
    alt: "Shared coworking areas and hot desks",
    info: [["Seating", "Open plan"], ["Status", "Available"], ["Hours", "Centre hours"], ["Type", "Monthly Flex"], ["WiFi", "Gigabit"], ["From", "₹3,500/mo"]],
  },
  {
    title: "Enterprise Office Suites",
    href: "/private-cabins",
    desc: "Fully furnished, private suites configured for team sizes of 5 to 50+ members with custom server and networking options.",
    image: "/assets/spaces-enterprise.webp",
    alt: "Business opportunities and networking lounges",
    info: [["Teams", "5–50+"], ["Status", "Available"], ["Access", "24/7 (Bhavya)"], ["Type", "Enterprise"], ["WiFi", "Dedicated"], ["From", "Custom"]],
  },
];

const whyChooseItems = [
  { iconName: "layout", title: "Flexible Workspaces", desc: "Choose from hot desks, dedicated workstations, or private cabins with simple month-to-month terms." },
  { iconName: "coffee", title: "Top-Notch Amenities", desc: "Complimentary tea/coffee, reception support, housekeeping, and printing stations included." },
  { iconName: "rupee", title: "Transparent Pricing", desc: "Published rates from ₹350/day, ₹5,500/mo desks, and ₹20,000/cabin/mo — no surprise fit-out costs." },
  { iconName: "zap", title: "Dual-Fiber Internet", desc: "Redundant high-speed internet and power backup so client calls stay uninterrupted." },
  { iconName: "mapPin", title: "Three Vibhuti Khand Centres", desc: "Cyber Heights, Bhavya Corporate Tower (open 24h), and Experion — all within one Gomti Nagar corridor." },
  { iconName: "trendingUp", title: "Easy Room to Grow", desc: "Start with a single desk and add neighbouring seats or a lockable cabin without moving buildings." },
];

const counterIconNames = ["users", "building", "mapPin", "star"];

const counterStats = trustStats.map((stat, index) => ({
  ...stat,
  iconName: counterIconNames[index] || "building",
}));

const aboutHighlightIcons = ["mapPin", "users"];

const SpaceSvg = () => (
  <svg width="1200" height="600" viewBox="0 0 1200 600" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path fillRule="evenodd" clipRule="evenodd" d="M950.998 570.988C1197.08 500.592 1200 0 1200 0V590C1200 595.523 1195.52 600 1190 600H0V561.539C0 561.539 704.916 641.384 950.998 570.988Z" fill="#FF5B2E" />
  </svg>
);

export const revalidate = 60;

export default async function HomePage() {
  const latestPosts = await getBlogPosts({ limit: 3 });

  return (
    <>
      <JsonLd data={getWebSiteSchema()} />
      {getNetworkLocationsSchema().map((loc) => (
        <JsonLd key={loc['@id']} data={loc} />
      ))}
      <HomeHero />

      <ClientPartners />

      {/* Services / Amenities */}
      <section id="services-sec" className="position-relative">
        <div className="container">
          <div className="col-md-7 col-sm-10 col-12 heading-box m-auto text-center mb-lg-5 mb-4">
            <p className="section-kicker">Included Amenities</p>
            <h2 className="about-main-heading align-self-center">Coworking Amenities in Gomti Nagar, Lucknow</h2>
          </div>
          <div className="neo-amenities-grid">
            {services.map((svc, i) => (
              <div key={i} className="services-content-outer">
                <div className="service-box-outer">
                  <div className="services-content-box">
                    <div className="services-img-box">
                      <SiteIcon name={svc.iconName} size={22} />
                    </div>
                    <h3 className="service-title"><Link href="/spaces">{svc.title}</Link></h3>
                    <p>{svc.desc}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* About Section */}
      <section id="about-sec" className="position-relative" style={{ backgroundSize: "100% 100%", backgroundPosition: "bottom" }}>
        <div className="container">
          <div className="our-about-box text-md-start text-center">
            <div className="row">
              <div className="col-md-6 align-self-center text-md-start text-center pe-lg-5 pe-md-2 aos-init" data-aos="fade-right">
                <div className="col-md-12 col-sm-9 col-11 heading-box m-auto pb-2">
                  <p className="section-kicker">About Us</p>
                  <h2 className="about-main-heading">Lucknow&apos;s Premium Destination for High-Performance Teams</h2>
                  <p className="about-paragraph">NeoHub provides custom enterprise suites, hot desks, dedicated workstations, and meeting rooms in Gomti Nagar. Focus entirely on your vision while we handle your operations.</p>
                </div>
                <AboutTabs tabs={aboutTabs} />
                <div className="about-button-box pt-xl-4 pt-lg-4 pt-md-3 pt-3 pb-md-0 pb-4">
                  <Link className="about-btn btn" href="/about-us">Explore More</Link>
                </div>
              </div>
              <div className="col-lg-6 col-md-6 aos-init mb-md-0 mb-5" data-aos="fade-left" style={{ position: "relative" }}>
                <div className="About-image">
                  <div className="about-main-img-one" style={{ visibility: "visible", animationDuration: "2s", animationName: "zoomInUp" }}>
                    <SiteImage
                      src="/assets/image_33ea1c1c.webp"
                      alt="About NeoHub"
                      width={655}
                      height={486}
                      sizes="(max-width: 768px) 100vw, 530px"
                      loading="eager"
                    />
                  </div>
                  <div className="about-counter-box d-flex">
                    {aboutHighlights.map((item, index) => (
                      <div key={item.label} className="about-box text-start">
                        <div className="about-icon-img">
                          <SiteIcon name={aboutHighlightIcons[index] || "building"} size={22} />
                        </div>
                        <p className="about-inner-title">
                          <span className="about-counter-value">{item.value}</span>
                          <span>{item.suffix}</span>
                        </p>
                        <p className="about-inner-paragraph">{item.label}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Spaces Carousel */}
      <section id="spaces-sec" className="position-relative">
        <div className="container">
          <div className="col-md-6 col-sm-9 col-11 heading-box m-auto text-center mb-lg-5 mb-4">
            <p className="section-kicker">Our Spaces</p>
            <h2 className="about-main-heading align-self-center">Workspace Options for Teams in Lucknow</h2>
          </div>
          <div className="owl-carousel">
            {spacesCarousel.map((space, i) => (
              <div key={i} className="service-content ms-md-2 ms-sm-0 me-sm-2 me-2">
                <div className="row">
                  <div className="col-lg-4 col-md-6 pe-md-0 mb-2">
                    <div className="service-active-content-box">
                      <div className="service-active-inner-box">
                        <h3 className="pt-2"><Link href={space.href}>{space.title}</Link></h3>
                        <p className="service-active-text pb-xl-4 pb-2">{space.desc}</p>
                        <div className="spaces-information-outer-box pb-2">
                          {space.info.map(([label, value], j) => (
                            <div key={j} className="spaces-information">
                              <p className="spaces-information-title">{label}</p>
                              <p className="spaces-information-text">{value}</p>
                            </div>
                          ))}
                        </div>
                        <div className="spaces-button-box pt-md-4 pt-4 pb-2">
                          <a className="spaces-btn btn" href={buildPlanWhatsAppUrl(space.title)} target="_blank" rel="noopener noreferrer">
                            Book Now<span className="sr-only"> — {space.title}</span>
                          </a>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="col-lg-8 col-md-6 ps-md-0 ps-sm-3">
                    <div className="spaces-image-main-box">
                      <div className="spaces-image">
                        <SiteImage
                          src={space.image}
                          alt={space.alt}
                          width={850}
                          height={500}
                          sizes="(max-width: 768px) 100vw, 850px"
                          loading={i === 0 ? "eager" : "lazy"}
                          fetchPriority={i === 0 ? "high" : undefined}
                        />
                      </div>
                      <div className="bg-img-space"><SpaceSvg /></div>
                      <div className="slide-info"><span className="active-slide">0{i + 1}</span></div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="spaces-bg-outer-box">
          <div className="spaces-bg-clor"></div>
        </div>
      </section>

      {/* Why Choose Us */}
      <section id="why-choose" className="position-relative" style={{ backgroundSize: "100% 100%", backgroundPosition: "bottom" }}>
        <div className="why-choose-main-box">
          <div className="container">
            <div className="row pb-lg-4 pb-3" style={{ justifyContent: "space-between" }}>
              <div className="col-xl-6 col-lg-6 col-md-6 heading-box text-md-start text-center pe-lg-5 aos-init" data-aos="fade-right">
                <p className="section-kicker">Why Choose Us</p>
                <h2 className="about-main-heading">Three Gomti Nagar centres built for growing teams</h2>
              </div>
              <div className="col-xl-5 col-lg-6 col-md-6 text-md-start text-center align-self-center ps-lg-4 aos-init" data-aos="fade-left">
                <p className="about-main-paragraph">
                  Three Vibhuti Khand floors with clear published rates: Cyber Heights for daytime teams, Bhavya Corporate Tower for 24-hour operations, and Experion for evening access.
                </p>
                <p className="about-main-paragraph mb-0">
                  <Link href="/gomti-nagar">Compare Cyber Heights, Bhavya and Experion →</Link>
                </p>
              </div>
            </div>
            <div className="row why-choose-grid-box align-items-stretch">
              <div className="col-xl-5 col-lg-5 col-md-12 why-choose-head-image-box order-lg-1 order-2 aos-init pt-lg-0 pt-4" data-aos="fade-right">
                <div className="why-choose-image">
                  <SiteImage
                    src="/assets/image_ecf3979e.webp"
                    alt="Why choose NeoHub"
                    width={655}
                    height={486}
                    sizes="(max-width: 768px) 100vw, 530px"
                  />
                </div>
              </div>
              <div className="col-xl-7 col-lg-7 col-md-12 why-choose-head-content-box order-lg-2 order-1 aos-init" data-aos="fade-left">
                <div className="why-choose-us-progress-box">
                  {whyChooseItems.map((item, i) => (
                    <div key={i} className="why-choose-us-outer-box">
                      <div className="why-choose-card-head">
                        <div className="why-choose-us-icon-img"><SiteIcon name={item.iconName} size={20} /></div>
                        <h3 className="why-choose-us-title">{item.title}</h3>
                      </div>
                      <p className="why-choose-us-text">{item.desc}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Counter Stats */}
      <section id="counter-sec" className="position-relative">
        <div className="container">
          <div className="our-counter-box text-md-start text-center">
            <div className="counter-counter-box row" style={{ backgroundSize: "100% 100%", backgroundPosition: "bottom" }}>
              <div className="owl-carousel">
                {counterStats.map((stat, i) => (
                  <div key={i} className="counter-outer-box aos-init" data-aos="flip-left">
                    <div className="row" style={{ justifyContent: "center" }}>
                      <div className="col-md-2 col-sm-2 col-2 align-self-center" style={{ width: "fit-content" }}>
                        <div className="counter-icon-img"><SiteIcon name={stat.iconName} size={24} /></div>
                      </div>
                      <div className="col-md-8 col-sm-7 col-7 ps-0">
                        <div className="counter-box">
                          <p className="counter-number"><span className="counter-value">{stat.value}</span><span>{stat.suffix}</span></p>
                          <p className="counter-title">{stat.label}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing Plans */}
      <section id="pricing_plans">
        <div className="container">
          <div className="col-md-6 col-sm-9 col-11 heading-box m-auto text-center mb-lg-5 mb-4">
            <p className="section-kicker">Our Pricing</p>
            <h2 className="about-main-heading align-self-center">Coworking Pricing Plans in Lucknow</h2>
            <p>
              Starting rates by product. Compare all three centres on{" "}
              <Link href="/pricing">published pricing</Link>.
            </p>
          </div>
          <div className="owl-carousel">
            {pricingPlans.map((plan, i) => (
              <div key={i} className="text-center pricing-plans position-relative aos-init" data-aos="flip-up">
                <div className="pricing-plans-outer-box position-relative">
                  <div className="pricing-plans-box">
                    <p className="pricing-plan-tag align-self-center">{plan.tag}</p>
                    <div className="pricing-plan-icon"><SiteIcon name={plan.iconName} size={28} /></div>
                    <h3>{plan.name}</h3>
                    <div className="price-plan">
                      <p className="dollar">₹</p>
                      <span className="price">{plan.price}</span>
                      <p className="monthly align-self-end">{plan.unit || "/Monthly"}</p>
                    </div>
                    <div className="pricing-package text-center"><p>{plan.desc}</p></div>
                    <div className="plan-button-box pt-xl-3 pt-lg-4 pt-md-3 pt-3">
                      <a className="plan-btn btn" href={buildPlanWhatsAppUrl(plan.name)} target="_blank" rel="noopener noreferrer">
                        Book Now<span className="sr-only"> — {plan.name}</span>
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <HomeTestimonials />

      <HomeGallery />

      {/* Blog Preview */}
      <section id="blog" className="neo-home-blog">
        <div className="container">
          <div className="neo-home-blog-head">
            <div>
              <p className="section-kicker">News &amp; Blogs</p>
              <h2 className="blog-main-heading">Our latest news &amp; blogs</h2>
            </div>
            <p className="neo-home-blog-lede">
              Practical notes on desks, cabins, and meeting rooms in Gomti Nagar — written for teams comparing Lucknow workspace options.
            </p>
          </div>
          <div className="home-blog-grid">
            {latestPosts.map((post) => (
              <BlogCard key={post.slug} post={post} compact titleAs="h3" />
            ))}
          </div>
          <nav className="neo-guide-links" aria-label="Workspace guides">
            <h3 className="neo-guide-links-title">Workspace guides</h3>
            <ul>
              {workspaceGuideLinks.map((link) => (
                <li key={link.href}>
                  <Link href={link.href}>{link.label}</Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </section>
    </>
  );
}
