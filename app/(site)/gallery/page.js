import Link from "next/link";
import PageBanner from "@/components/PageBanner";
import SiteImage from "@/components/SiteImage";
import { galleryImages, neoHubAddresses, siteContact } from "@/lib/siteData";
import { constructMetadata } from "@/lib/seo/metadata";
import BreadcrumbSchema from "@/components/seo/BreadcrumbSchema";

export const metadata = constructMetadata({
  title: "NeoHub Office Gallery | Cyber Heights, Bhavya & Experion",
  description:
    "Preview private cabins, open desks, lounges and conference rooms across NeoHub's Cyber Heights, Bhavya and Experion centres in Gomti Nagar. Book a free tour.",
  canonical: "/gallery",
  absoluteTitle: true,
  ogSubtitle: "See the NeoHub coworking experience",
  keywords: ["neohub gallery", "coworking office photos lucknow", "cyber heights office tour"],
});

export default function GalleryPage() {
  return (
    <>
      <BreadcrumbSchema items={[{ name: "Home", item: "/" }, { name: "Gallery", item: "/gallery" }]} />
      <PageBanner title="NeoHub Workspace Gallery — Gomti Nagar" breadcrumbLabel="Gallery" />

      <div className="gallery-page">
        <div className="container">
          <header className="gallery-page-intro">
            <span className="seo-eyebrow">Workspace Preview</span>
            <h2 className="about-main-heading">What a NeoHub floor looks like</h2>
            <p>
              Preview the workspace formats available across our Gomti Nagar centres: lounges, open
              desks, lockable cabins, and meeting rooms. A walkthrough is still the honest way to
              check noise, daylight, and whether the cabin you want is free this month. Call{" "}
              <a href={`tel:${siteContact.phoneTel}`}>{siteContact.phone}</a> or write to{" "}
              <a href={`mailto:${siteContact.email}`}>{siteContact.email}</a>.
            </p>
            <p>
              Inventory sits in three buildings in Vibhuti Khand. Hours and starting rates differ
              by floor — Cyber Heights is a daytime centre, Bhavya is the 24-hour floor, and Experion
              runs into the evening. Compare them in{" "}
              <Link href="/blog/neohub-locations-cyber-heights-bhavya-experion">
                Cyber Heights, Bhavya, and Experion
              </Link>{" "}
              before you pick a pin on Maps.
            </p>
            <div className="gallery-intro-actions">
              <Link href="/contact" className="seo-cta-btn">
                Book a free tour
              </Link>
              <Link href="/pricing" className="seo-cta-btn seo-cta-btn-ghost">
                See published pricing
              </Link>
            </div>
          </header>

          <div className="gallery-outer">
            {galleryImages.map((image, index) => (
              <figure
                className={`gallery_page_front${index === 0 || index === galleryImages.length - 1 ? " gallery-card--wide" : ""}`}
                key={image.src}
              >
                <a href={image.src} className="gallery-page-link" title={image.alt}>
                  <SiteImage
                    src={image.src}
                    alt={image.alt}
                    width={900}
                    height={700}
                    sizes="(max-width: 639px) 100vw, (max-width: 991px) 50vw, 33vw"
                  />
                  <span className="home-gallery-zoom" aria-hidden="true">
                    <i className="fas fa-search-plus"></i>
                  </span>
                </a>
                {image.label ? (
                  <figcaption className="gallery-card-caption">{image.label}</figcaption>
                ) : null}
              </figure>
            ))}
          </div>

          <section className="gallery-centres" aria-labelledby="gallery-centres-heading">
            <div className="gallery-centres-header">
              <span className="seo-eyebrow">Gomti Nagar Network</span>
              <h2 id="gallery-centres-heading" className="about-main-heading">
                Three centres, one operator
              </h2>
              <p>
                Use the gallery to get a sense of workspace styles, and use the centre cards below for
                addresses, seats, and hours. Meeting rooms are booked by the hour — see{" "}
                <Link href="/blog/meeting-rooms-conference-booking-gomti-nagar">
                  meeting room booking in Gomti Nagar
                </Link>
                .
              </p>
            </div>

            <div className="gallery-centre-list">
              {neoHubAddresses.map((location) => (
                <article key={location.id} className="gallery-centre-card">
                  <div className="gallery-centre-meta">
                    {location.seats ? <span>{location.seats} seats</span> : null}
                    {location.hours ? <span>{location.hours}</span> : null}
                  </div>
                  <h3>
                    {location.pagePath ? (
                      <Link href={location.pagePath}>{location.shortName || location.name}</Link>
                    ) : (
                      location.name
                    )}
                  </h3>
                  <p className="gallery-centre-address">{location.address}</p>
                  <div className="gallery-centre-links">
                    {location.pagePath ? (
                      <Link href={location.pagePath} className="gallery-centre-link">
                        Centre details →
                      </Link>
                    ) : null}
                    {location.googleMapsUrl ? (
                      <a
                        href={location.googleMapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="gallery-centre-link"
                      >
                        Open Maps
                      </a>
                    ) : null}
                  </div>
                </article>
              ))}
            </div>

            <div className="seo-cta-row gallery-page-cta-row">
              <Link href="/contact" className="seo-cta-btn">
                Book a walkthrough
              </Link>
              <Link href="/spaces" className="seo-cta-btn seo-cta-btn-ghost">
                See plans and spaces
              </Link>
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
