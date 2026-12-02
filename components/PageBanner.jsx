import Link from "next/link";
import SiteImage from "@/components/SiteImage";
import { SiteIcon } from "@/components/SiteIcons";

function resolveBannerMeta(label = "", explicitImage = "") {
  const key = label.toLowerCase();

  if (/about/.test(key)) {
    return {
      image: explicitImage || "/assets/banners/about.jpg",
      eyebrow: "About NeoHub",
    };
  }
  if (/meeting|conference/.test(key)) {
    return {
      image: explicitImage || "/assets/banners/meeting.jpg",
      eyebrow: "Hourly & Event Booking",
    };
  }
  if (/blog|article/.test(key)) {
    return {
      image: explicitImage || "/assets/banners/editorial.jpg",
      eyebrow: "Workspace Guides",
    };
  }
  if (/gallery/.test(key)) {
    return {
      image: explicitImage || "/assets/banners/about.jpg",
      eyebrow: "Workspace Preview",
    };
  }
  if (/virtual|gst|company|pricing|contact|faq|privacy|terms/.test(key)) {
    return {
      image: explicitImage || "/assets/banners/reception.jpg",
      eyebrow: "Gomti Nagar, Lucknow",
    };
  }
  return {
    image: explicitImage || "/assets/banners/spaces.jpg",
    eyebrow: "Vibhuti Khand, Gomti Nagar",
  };
}

/**
 * `as` lets pages that already render their own <h1> (blog index, articles)
 * drop the banner to a non-heading element instead of emitting a second H1.
 * Styling follows the `title-box-heading` class, not the tag.
 */
export default function PageBanner({
  title,
  breadcrumbLabel,
  as: Heading = "h1",
  image = "",
  eyebrow = "",
}) {
  const label = breadcrumbLabel || title;
  const resolved = resolveBannerMeta(label || title, image);
  const kicker = eyebrow || resolved.eyebrow;

  return (
    <div className="title-box">
      <SiteImage
        src={resolved.image}
        alt=""
        fill
        priority
        sizes="100vw"
        className="neo-banner-img"
      />
      <div className="container">
        <div className="banner-heading">
          {kicker ? <p className="neo-banner-eyebrow">{kicker}</p> : null}
          <Heading className="title-box-heading">{title}</Heading>
          <nav className="breadcrums" aria-label="Breadcrumb">
            <Link href="/" className="neo-breadcrumb-home">
              <SiteIcon name="home" size={14} />
              <span>Home</span>
            </Link>
            <span className="neo-breadcrumb-sep" aria-hidden="true">/</span>
            <span>{label}</span>
          </nav>
        </div>
      </div>
    </div>
  );
}
