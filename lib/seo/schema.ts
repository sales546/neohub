import { BreadcrumbItem, FAQItem, ServicePricingInfo } from "@/types/seo";
import { neoHubAddresses, siteContact } from "@/lib/siteData";
import { buildOgImageUrl } from "@/lib/seo/metadata";

const BASE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://www.neohubspaces.in";

/** Primary NAP = the centre flagged `isPrimary` (currently Bhavya), else the first row. */
function getPrimaryCentre() {
  return neoHubAddresses.find((a) => a.isPrimary) || neoHubAddresses[0];
}

export function getWebSiteSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${BASE_URL}/#website`,
    name: "NeoHub",
    alternateName: ["NeoHub Coworking Space", "NeoHub Lucknow"],
    url: BASE_URL,
    publisher: { "@id": `${BASE_URL}/#organization` },
    inLanguage: "en-IN",
  };
}

export function getOrganizationSchema() {
  const primary = getPrimaryCentre();
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": `${BASE_URL}/#organization`,
    name: "NeoHub Coworking Space",
    url: BASE_URL,
    logo: {
      "@type": "ImageObject",
      url: `${BASE_URL}/assets/logo_67f6779b.png`,
      width: "182",
      height: "35",
    },
    sameAs: [
      "https://www.facebook.com/NeoHubLucknow",
      "https://www.instagram.com/NeoHubLucknow",
      "https://www.linkedin.com/company/neohub-coworking-space/",
      primary.googleMapsUrl,
    ].filter(Boolean),
    contactPoint: {
      "@type": "ContactPoint",
      telephone: siteContact.phoneTel,
      contactType: "customer support",
      areaServed: "IN",
      availableLanguage: ["en", "hi"],
      email: siteContact.email,
    },
    subOrganization: neoHubAddresses.map((centre) => ({
      "@type": "CoworkingSpace",
      "@id": `${BASE_URL}/#location-${centre.id}`,
      name: centre.name,
      url: `${BASE_URL}${centre.pagePath || "/contact"}`,
    })),
  };
}

function centreHours(centre: (typeof neoHubAddresses)[number]) {
  const hours = centre.hours || "";
  if (/24/i.test(hours)) {
    return {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
      opens: "00:00",
      closes: "23:59",
    };
  }
  // Experion Google: 9 am–10 pm; Cyber Heights Google: 9 am–5 pm
  const closes = /10\s*pm/i.test(hours) ? "22:00" : "17:00";
  return {
    "@type": "OpeningHoursSpecification",
    dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
    opens: "09:00",
    closes,
  };
}

function centreToPlace(centre: (typeof neoHubAddresses)[number]) {
  const latLng = centre.googleMapsUrl?.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
  const latitude = latLng?.[1] || "26.8661776";
  const longitude = latLng?.[2] || "80.9969169";

  return {
    "@type": "CoworkingSpace",
    "@id": `${BASE_URL}/#location-${centre.id}`,
    name: centre.name,
    url: `${BASE_URL}${centre.pagePath || "/contact"}`,
    telephone: centre.phoneTel || siteContact.phoneTel,
    image: buildOgImageUrl(centre.name, "Coworking in Gomti Nagar, Lucknow"),
    address: {
      "@type": "PostalAddress",
      streetAddress: centre.address.split(",").slice(0, 3).join(",").trim() || centre.address,
      addressLocality: "Lucknow",
      addressRegion: "Uttar Pradesh",
      postalCode: "226010",
      addressCountry: "IN",
    },
    geo: {
      "@type": "GeoCoordinates",
      latitude,
      longitude,
    },
    openingHoursSpecification: centreHours(centre),
  };
}

const SHARED_AMENITIES = [
  { "@type": "LocationFeatureSpecification", name: "High-Speed Fiber Internet Backup", value: true },
  { "@type": "LocationFeatureSpecification", name: "Uninterrupted Power Backup", value: true },
  { "@type": "LocationFeatureSpecification", name: "Unlimited Tea and Coffee", value: true },
  { "@type": "LocationFeatureSpecification", name: "Secure Biometric Access", value: true },
  { "@type": "LocationFeatureSpecification", name: "Conference Rooms", value: true },
];

export function getBuildingSchema(centre: (typeof neoHubAddresses)[number]) {
  const place = centreToPlace(centre);
  return {
    "@context": "https://schema.org",
    ...place,
    description: `${centre.shortName} coworking in Vibhuti Khand, Gomti Nagar, Lucknow — ${centre.seats} seats. ${centre.hours}.`,
    email: siteContact.email,
    priceRange: `₹${centre.pricing.workstation} - ₹${centre.pricing.cabin}`,
    hasMap: centre.googleMapsUrl,
    areaServed: [
      { "@type": "City", name: "Lucknow" },
      { "@type": "AdministrativeArea", name: "Gomti Nagar" },
      { "@type": "AdministrativeArea", name: "Vibhuti Khand" },
    ],
    amenityFeature: SHARED_AMENITIES,
    parentOrganization: { "@id": `${BASE_URL}/#organization` },
  };
}

/**
 * Independent CoworkingSpace entity per physical centre (linked via parentOrganization),
 * following Google Search Central multi-location guidance instead of using `department`.
 */
export function getNetworkLocationsSchema() {
  return neoHubAddresses.map((centre) => getBuildingSchema(centre));
}

export function getBreadcrumbSchema(items: BreadcrumbItem[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: `${BASE_URL}${item.item}`,
    })),
  };
}

export function getFAQPageSchema(items: FAQItem[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
    })),
  };
}

export function getBlogPostingSchema(post: {
  title: string;
  description: string;
  url: string;
  image?: string | null;
  datePublished?: string | null;
  dateModified?: string | null;
  author?: string | null;
  keywords?: string[];
  articleSection?: string[];
}) {
  const imageUrl = post.image
    ? (post.image.startsWith("http") ? post.image : `${BASE_URL}${post.image}`)
    : buildOgImageUrl(post.title, "NeoHub coworking insights · Lucknow");

  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.description,
    image: [imageUrl],
    datePublished: post.datePublished || undefined,
    dateModified: post.dateModified || post.datePublished || undefined,
    author: {
      "@type": "Organization",
      name: post.author || "NeoHub Team",
      url: BASE_URL,
    },
    publisher: {
      "@type": "Organization",
      name: "NeoHub Coworking Space",
      logo: {
        "@type": "ImageObject",
        url: `${BASE_URL}/assets/logo_67f6779b.png`,
      },
    },
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": post.url,
    },
    url: post.url,
    keywords: post.keywords?.join(", "),
    articleSection: post.articleSection?.join(", "),
    inLanguage: "en-IN",
  };
}

export function getBlogListSchema(
  posts: Array<{ title: string; url: string; datePublished?: string | null }>
) {
  return {
    "@context": "https://schema.org",
    "@type": "Blog",
    name: "NeoHub Coworking Insights",
    description:
      "Guides on coworking spaces, private cabins, pricing, and flexible offices in Gomti Nagar, Lucknow.",
    url: `${BASE_URL}/blog`,
    publisher: {
      "@type": "Organization",
      name: "NeoHub Coworking Space",
    },
    blogPost: posts.map((post) => ({
      "@type": "BlogPosting",
      headline: post.title,
      url: post.url,
      datePublished: post.datePublished || undefined,
    })),
  };
}

export function getServiceSchema(
  serviceName: string,
  description: string,
  pricing: ServicePricingInfo[]
) {
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    name: serviceName,
    description,
    provider: {
      "@type": "CoworkingSpace",
      name: "NeoHub Coworking Space Lucknow",
      url: BASE_URL,
    },
    areaServed: {
      "@type": "City",
      name: "Lucknow",
    },
    offers: pricing.map((p) => ({
      "@type": "Offer",
      name: p.name,
      price: p.price,
      priceCurrency: p.currency,
      availability: "https://schema.org/InStock",
      priceSpecification: {
        "@type": "UnitPriceSpecification",
        price: p.price,
        priceCurrency: p.currency,
        valueAddedTaxIncluded: p.taxIncluded ?? false,
        referenceQuantity: {
          "@type": "QuantitativeValue",
          value: String(p.unitQuantity ?? 1),
          unitCode: p.unitCode,
        },
      },
    })),
  };
}
