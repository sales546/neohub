import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Metadata } from 'next';
import { constructMetadata } from '@/lib/seo/metadata';
import JsonLd from '@/components/seo/JsonLd';
import FAQSchema from '@/components/seo/FAQSchema';
import BreadcrumbSchema from '@/components/seo/BreadcrumbSchema';
import FaqAccordion from '@/components/FaqAccordion';
import PageBanner from '@/components/PageBanner';
import NeoHubLocations from '@/components/NeoHubLocations';
import { getBuildingSchema, getNetworkLocationsSchema, getServiceSchema } from '@/lib/seo/schema';
import { FAQItem } from '@/types/seo';
import { neoHubAddresses, workspaceGuideLinks } from '@/lib/siteData';
import { isSeoLandingSlug, seoLandings, SEO_LANDING_SLUGS } from '@/lib/content/seoLandings';
import { inr, services, serviceData, type ServiceSlug } from '@/lib/content/services';
import SeoLandingView from '@/components/seo/SeoLandingView';
import GomtiNagarExtras from '@/components/seo/GomtiNagarExtras';
import MeetingRoomsExtras from '@/components/seo/MeetingRoomsExtras';
import CentreComparison from '@/components/seo/CentreComparison';
import PlanFitGuide from '@/components/seo/PlanFitGuide';

const centreComparisonBySlug: Record<string, { product: string; priceKey?: 'cabin' | 'workstation' }> = {
  'private-cabins': { product: 'private cabins', priceKey: 'cabin' },
  'dedicated-desk': { product: 'dedicated desks', priceKey: 'workstation' },
  'hot-desk': { product: 'hot desks' },
  'conference-hall': { product: 'a conference hall' },
};
const planFitSlugs = ['private-cabins', 'dedicated-desk', 'hot-desk'];

const CYBER_HEIGHTS_DEST =
  'Levana Cyber Heights, TC-212, Vibhuti Khand, Gomti Nagar, Lucknow';

function directionsEmbed(origin: string) {
  return `https://maps.google.com/maps?saddr=${encodeURIComponent(origin)}&daddr=${encodeURIComponent(CYBER_HEIGHTS_DEST)}&output=embed`;
}

const relatedWorkspaceLinks = [
  { href: '/private-cabins', label: 'Private cabins' },
  { href: '/dedicated-desk', label: 'Dedicated desks' },
  { href: '/hot-desk', label: 'Hot desks' },
  { href: '/virtual-office', label: 'Virtual office' },
  { href: '/meeting-rooms', label: 'Meeting rooms' },
  { href: '/conference-hall', label: 'Conference halls' },
];

// Slugs data
const localities = ['gomti-nagar', 'vibhuti-khand', 'hazratganj', 'aliganj', 'indira-nagar'] as const;
const localitiesWithLocations = ['gomti-nagar', 'vibhuti-khand'] as const;

type LocalitySlug = typeof localities[number];

/**
 * Commute detail for localities NeoHub serves but does not have a building in.
 * Distances and times are planning estimates to Levana Cyber Heights, Vibhuti
 * Khand; metro facts reflect the operational Red Line (CCS Airport–Munshipulia),
 * which has no station in Gomti Nagar, Vibhuti Khand or Aliganj.
 */
interface LocalityCommute {
  distance: string;
  driveOffPeak: string;
  drivePeak: string;
  route: string;
  metro: string;
  bus: string;
  /** Origin for a keyless Google Maps directions link. */
  directionsOrigin: string;
}

// Locality Content Map
const localityData: Record<LocalitySlug, {
  name: string;
  metaTitle: string;
  metaDescription: string;
  bannerTitle?: string;
  slogan: string;
  description: string;
  landmarks: string[];
  mapEmbedUrl: string;
  commute?: LocalityCommute;
  faqs: FAQItem[];
}> = {
  'gomti-nagar': {
    name: 'Gomti Nagar',
    metaTitle: 'Compare 3 Coworking Centres in Gomti Nagar | NeoHub',
    metaDescription: 'Compare NeoHub’s Gomti Nagar centres side by side: Cyber Heights, Bhavya (open 24h) and Experion. Seats, hours and desk prices. Tour all three in one visit.',
    bannerTitle: 'Compare NeoHub’s 3 Centres in Gomti Nagar',
    slogan: 'Cyber Heights, Bhavya or Experion: which centre fits your team?',
    description: 'NeoHub runs three coworking centres in Vibhuti Khand, Gomti Nagar: Levana Cyber Heights (130+ seats), Bhavya Corporate Tower (500 seats), and Experion (300+ seats). All three are open 24 hours; Cyber Heights and Experion close on Sundays. Dedicated desks start at ₹5,500/mo + GST, private cabins from ₹20,000/cabin/mo + GST, and meeting rooms from ₹500/hr. Book a tour within 24 hours on +91 70004 81286.',
    landmarks: ['Indira Gandhi Pratishthan', 'Levana Cyber Heights', 'Taj Mahal Palace Lucknow', 'One Awadh Center Mall'],
    mapEmbedUrl: 'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d444.89040154230764!2d81.00968106592566!3d26.867826200000007!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x399be3f2ba4b28db%3A0x5fa240616cd71f28!2sNeohub%20-%20Levana%20-%20Co-Working%20Spaces!5e0!3m2!1sen!2sin!4v1755697550688!5m2!1sen!2sin',
    faqs: [
      {
        question: 'Where is NeoHub located in Gomti Nagar?',
        answer: 'NeoHub operates three centres in Gomti Nagar: Levana Cyber Heights (2nd Floor, TC-212, opposite Indira Gandhi Pratishthan), Bhavya Corporate Tower (4th Floor, Vijaipur Colony), and Experion (6th Floor, 611). All three sit in Vibhuti Khand.'
      },
      {
        question: 'What are NeoHub’s hours in Gomti Nagar?',
        answer: 'All three centres are open 24 hours with staff on site. Bhavya Corporate Tower is open every day; Cyber Heights and Experion are open Monday to Saturday and closed on Sundays.'
      },
      {
        question: 'How much does a dedicated desk cost in Gomti Nagar?',
        answer: 'Dedicated workstations start at ₹5,500 per seat per month + GST at Cyber Heights and Bhavya, and ₹6,500 per seat per month + GST at Experion.'
      },
      {
        question: 'Do you have private cabins in Gomti Nagar?',
        answer: 'Yes. Lockable private cabins start at ₹20,000 per cabin per month + GST at Cyber Heights and Bhavya, and ₹25,000 per cabin per month + GST at Experion. Those figures are for the cabin, not per seat — typical layouts hold 4–8 people.'
      },
      {
        question: 'Can I book a meeting room by the hour?',
        answer: 'Yes. Conference rooms start at ₹500/hour at Cyber Heights and Bhavya, and ₹600/hour at Experion. Non-members can book as well as members.'
      },
      {
        question: 'Is parking available at the Gomti Nagar centres?',
        answer: 'Yes. Levana Cyber Heights provides member and visitor parking. Ask on the tour which basement or ground-level bays apply to your centre.'
      },
      {
        question: 'Can a Gomti Nagar startup use NeoHub as a GST address?',
        answer: 'Yes. Virtual office plans from our Gomti Nagar address start at ₹12,000/year for a business address, or ₹18,000/year for the GST-registration kit. A virtual office is not a Google Business Profile — we do not include a GBP listing.'
      }
    ]
  },
  'vibhuti-khand': {
    name: 'Vibhuti Khand',
    metaTitle: 'Shared Office Space in Vibhuti Khand Lucknow | NeoHub',
    metaDescription: 'Premium shared office space in Vibhuti Khand, Lucknow. Lockable private team cabins and dedicated desks with dual-fiber internet backup and corporate reception support.',
    slogan: 'Corporate-Grade Shared Workspaces in Vibhuti Khand',
    description: 'Vibhuti Khand is Lucknow\'s prime commercial IT and financial district. NeoHub\'s facility inside Levana Cyber Heights is engineered for high-performance teams, bringing gigabit fiber connectivity, professional boardrooms, and standard power backup systems to ensure your business remains online 24/7.',
    landmarks: ['Indira Gandhi Pratishthan', 'RML Mehrotra Hospital', 'Cyber Heights Office Tower'],
    mapEmbedUrl: 'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d7118.350186674988!2d80.99691699357909!3d26.866177600000018!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x399be3f5fe2ec023%3A0xa994cce33170b957!2sNEOHUB%20-%20Bhavya%20Tower!5e0!3m2!1sen!2sin!4v1755697317962!5m2!1sen!2sin',
    faqs: [
      {
        question: 'Why choose a coworking space in Vibhuti Khand?',
        answer: 'Vibhuti Khand is Lucknow’s commercial IT and finance corridor. A NeoHub address here puts you next to Indira Gandhi Pratishthan, Grade-A towers, and client-ready meeting inventory without a three-year lease.'
      },
      {
        question: 'Which NeoHub buildings are in Vibhuti Khand?',
        answer: 'All three: Levana Cyber Heights (130+ seats), Bhavya Corporate Tower (500 seats), and Experion (300+ seats). Combined inventory is 900+ seats in the same district.'
      },
      {
        question: 'Is there 24-hour coworking in Vibhuti Khand?',
        answer: 'Yes, at all three NeoHub centres. Bhavya Corporate Tower is open 24 hours every day. Cyber Heights and Experion are open 24 hours Monday to Saturday and closed on Sundays.'
      },
      {
        question: 'What does a private cabin cost in Vibhuti Khand?',
        answer: 'Cabins start at ₹20,000 per cabin per month + GST at Cyber Heights and Bhavya, and ₹25,000 per cabin per month + GST at Experion. That is the cabin package, typically 4–8 seats — not a per-seat rate.'
      },
      {
        question: 'How do I reach NeoHub from other parts of Lucknow?',
        answer: 'Indira Nagar is 10–20 minutes off-peak. Hazratganj is 15–25 minutes. Aliganj is 25–35 minutes. See our locality pages for driving, metro and bus notes.'
      },
      {
        question: 'Can I tour more than one Vibhuti Khand centre in one visit?',
        answer: 'Yes. Tell us your headcount on WhatsApp and we will sequence Cyber Heights, Bhavya and Experion so you compare floor plates in a single afternoon.'
      }
    ]
  },
  'hazratganj': {
    name: 'Hazratganj',
    metaTitle: 'Coworking Near Hazratganj, Lucknow | Commute Guide | NeoHub',
    metaDescription: 'NeoHub has no Hazratganj centre. Our Gomti Nagar centres are 8–9 km away: 15–25 min by car off-peak, or Red Line to Indira Nagar plus a short auto. See routes.',
    bannerTitle: 'Coworking Near Hazratganj: Commute Guide to NeoHub',
    slogan: '8–9 km by road, 15–25 minutes off-peak, or the Red Line to Indira Nagar',
    description: 'NeoHub has no building in Hazratganj. Our centres are in Vibhuti Khand, Gomti Nagar, about 8–9 km away: Levana Cyber Heights, Bhavya Corporate Tower and Experion, all open 24 hours (Bhavya on Sundays too). Most members drive via Rana Pratap Marg and Lohia Path, or ride the Red Line from Hazratganj to Indira Nagar and take an auto for the last 2.5–3 km. Below are the routes, peak-hour times, metro and bus options.',
    landmarks: ['Hazratganj Metro Station', 'Sahara Ganj Mall', 'Lucknow GPO', 'General Post Office'],
    mapEmbedUrl: directionsEmbed('Hazratganj, Lucknow, Uttar Pradesh'),
    commute: {
      distance: 'About 8–9 km by road',
      driveOffPeak: '15–25 minutes',
      drivePeak: '30–45 minutes',
      route: 'Mahatma Gandhi Marg to Rana Pratap Marg, then 1090 Chauraha and Lohia Path into Vibhuti Khand. From the northern side of Hazratganj, Ashok Marg via Sikandar Bagh and Nishatganj is the usual alternative.',
      metro: 'Hazratganj has its own station on the Lucknow Metro Red Line. Ride towards Munshipulia and get off at Indira Nagar, then take an auto or e-rickshaw for the last 2.5–3 km — there is no metro station in Gomti Nagar or Vibhuti Khand.',
      bus: 'City bus route PMI-07(A) runs the 1090 – Lohia Hospital – Indira Gandhi Pratishthan corridor. The Indira Gandhi Pratishthan stop is a 1–4 minute walk from our building.',
      directionsOrigin: 'Hazratganj, Lucknow, Uttar Pradesh'
    },
    faqs: [
      {
        question: 'Does NeoHub have an office inside Hazratganj?',
        answer: 'No. NeoHub does not operate a building in Hazratganj. Our three centres are all in Gomti Nagar — Levana Cyber Heights and Bhavya Corporate Tower in Vibhuti Khand, plus Experion — roughly 8–9 km from Hazratganj. Hazratganj-based teams book desks, cabins and meeting rooms at those centres, or use us purely as a registered business address.'
      },
      {
        question: 'How long does it take to get from Hazratganj to NeoHub?',
        answer: 'Allow 15–25 minutes by car outside peak hours, and 30–45 minutes during the weekday morning and evening rush. The Indira Gandhi Pratishthan crossing and the Vibhuti Khand service lanes are known office-hour bottlenecks, and delays are longer on event days at Indira Gandhi Pratishthan.'
      },
      {
        question: 'What is the best route from Hazratganj to NeoHub?',
        answer: 'Most members take Mahatma Gandhi Marg onto Rana Pratap Marg, then run through 1090 Chauraha and along Lohia Path into Vibhuti Khand. If you are starting from the northern end of Hazratganj, Ashok Marg via Sikandar Bagh and Nishatganj is usually the better option.'
      },
      {
        question: 'Can I reach NeoHub by metro from Hazratganj?',
        answer: 'Partly. Hazratganj is on the operational Red Line, so you can ride towards Munshipulia and alight at Indira Nagar. Gomti Nagar and Vibhuti Khand have no metro station, so the final 2.5–3 km from Indira Nagar station needs an auto or e-rickshaw — usually 10–15 minutes.'
      },
      {
        question: 'Is there a bus from Hazratganj to NeoHub?',
        answer: 'Yes. City bus route PMI-07(A) covers the 1090 – Lohia Hospital – Indira Gandhi Pratishthan corridor, and the Indira Gandhi Pratishthan stop is a 1–4 minute walk from Levana Cyber Heights. You will usually need an auto or e-rickshaw between interior Hazratganj and the bus corridor.'
      },
      {
        question: 'Can I register my Hazratganj business at a NeoHub address?',
        answer: 'Yes. Our virtual office plans run from our Gomti Nagar address: ₹12,000 per year for a business address, or ₹18,000 per year for the plan that supports GST registration. Both are billed annually plus GST.'
      }
    ]
  },
  'aliganj': {
    name: 'Aliganj',
    metaTitle: 'Coworking Near Aliganj, Lucknow | Commute Guide | NeoHub',
    metaDescription: 'NeoHub has no Aliganj centre. Our Gomti Nagar centres are 10–12 km away, 25–35 min by car off-peak via Faizabad Road. Routes, buses and virtual office plans.',
    bannerTitle: 'Coworking Near Aliganj: Commute Guide to NeoHub',
    slogan: '10–12 km by road, 25–35 minutes off-peak, and driving beats the metro',
    description: 'NeoHub has no building in Aliganj. Our centres are in Vibhuti Khand, Gomti Nagar, about 10–12 km away: Levana Cyber Heights, Bhavya Corporate Tower and Experion, all open 24 hours (Bhavya on Sundays too). Aliganj has no metro station, so most members drive via Kapoorthala, Badshah Nagar and Faizabad Road. Teams that only need a registered address use our Gomti Nagar virtual office instead of commuting.',
    landmarks: ['Aliganj Post Office', 'Kapoorthala Commercial Complex', 'Chandra Shekhar Azad Park'],
    mapEmbedUrl: directionsEmbed('Aliganj, Lucknow, Uttar Pradesh'),
    commute: {
      distance: 'About 10–12 km by road',
      driveOffPeak: '25–35 minutes',
      drivePeak: '40–60 minutes',
      route: 'Out of Kapoorthala or Kursi Road, across to Badshah Nagar and Indira Nagar, then along Faizabad (Ayodhya) Road through Polytechnic Chauraha into Vibhuti Khand. The first leg changes noticeably depending on whether you start from Kapoorthala, Sector B or the Engineering College side.',
      metro: 'Aliganj has no metro station. The nearest usable Red Line stations — IT Chauraha, Badshah Nagar, Indira Nagar and Munshipulia — all need a road trip first, so most Aliganj members find driving the whole way quicker.',
      bus: 'Buses and shared autos run from Aliganj towards Kapoorthala, IT Chauraha, Badshah Nagar and Indira Nagar. The practical pattern is a bus or auto to Indira Nagar or Polytechnic, then a short auto ride to Indira Gandhi Pratishthan.',
      directionsOrigin: 'Aliganj, Lucknow, Uttar Pradesh'
    },
    faqs: [
      {
        question: 'Does NeoHub have a centre in Aliganj?',
        answer: 'No. All three NeoHub centres are in Gomti Nagar — Levana Cyber Heights and Bhavya Corporate Tower in Vibhuti Khand, plus Experion. Aliganj is roughly 10–12 km away, and Aliganj teams either commute in for desks and cabins or use us as a registered business address only.'
      },
      {
        question: 'How far is NeoHub from Aliganj?',
        answer: 'About 10–12 km by road, depending on whether you start from Kapoorthala, Sector B or the Engineering College side. Budget 25–35 minutes outside peak hours and 40–60 minutes during the weekday rush.'
      },
      {
        question: 'What is the best route from Aliganj to Gomti Nagar?',
        answer: 'Head out via Kapoorthala or Kursi Road, cross to Badshah Nagar and Indira Nagar, then take Faizabad (Ayodhya) Road through Polytechnic Chauraha into Vibhuti Khand. Kisan Path is an outer bypass rather than a shortcut — it is only worth using during unusual congestion or diversions.'
      },
      {
        question: 'Is there a metro station in Aliganj?',
        answer: 'No. The operational Lucknow Metro Red Line runs from CCS Airport to Munshipulia and has no Aliganj station. The closest options are IT Chauraha, Badshah Nagar, Indira Nagar and Munshipulia, each requiring a road journey first. Since Gomti Nagar has no metro station either, driving is normally the simpler choice from Aliganj.'
      },
      {
        question: 'Can I get to NeoHub from Aliganj by bus?',
        answer: 'There is no reliable single-seat bus from every part of Aliganj. In practice members take a bus or shared auto to Indira Nagar or Polytechnic on Faizabad Road, then a short auto or e-rickshaw ride to the Indira Gandhi Pratishthan stop, which is a 1–4 minute walk from our building.'
      },
      {
        question: 'Do you offer virtual office registration for Aliganj businesses?',
        answer: 'Yes. We provide a business address from our Gomti Nagar centre at ₹12,000 per year, or ₹18,000 per year for the plan that supports GST registration. Both are annual and exclude GST.'
      }
    ]
  },
  'indira-nagar': {
    name: 'Indira Nagar',
    metaTitle: 'Coworking Near Indira Nagar | Commute Guide | NeoHub',
    metaDescription: 'NeoHub’s Gomti Nagar centres are 3–5 km from Indira Nagar: 10–20 min by car off-peak, the nearest metro stop, and bus routes 16 and 103. Plan your commute here.',
    bannerTitle: 'Coworking Near Indira Nagar: Commute Guide to NeoHub',
    slogan: '3–5 km, 10–20 minutes off-peak: the shortest commute we serve',
    description: 'NeoHub has no building in Indira Nagar, but it is the shortest commute of any area we serve: about 3–5 km to Vibhuti Khand, Gomti Nagar, home to our Levana Cyber Heights, Bhavya Corporate Tower and Experion centres, all open 24 hours (Bhavya on Sundays too). Indira Nagar station is the closest metro stop to our building, and city bus routes 16 and 103 run to Polytechnic in Vibhuti Khand.',
    landmarks: ['Indira Nagar Metro Station', 'Bhootnath Market', 'Shalimar Metropolis Mall'],
    mapEmbedUrl: directionsEmbed('Indira Nagar, Lucknow, Uttar Pradesh'),
    commute: {
      distance: 'About 3–5 km by road',
      driveOffPeak: '10–20 minutes',
      drivePeak: '20–35 minutes',
      route: 'Indira Nagar Main Road or the Bhootnath side onto Faizabad (Ayodhya) Road, through Polytechnic Chauraha and into Vibhuti Khand. From the eastern sectors, going via Munshipulia and the Ring Road onto Faizabad Road is often quicker.',
      metro: 'Indira Nagar has its own Red Line station, one stop before Munshipulia. Gomti Nagar has no metro station, so the final 2.5–3 km is a 10–15 minute auto or e-rickshaw ride — which makes Indira Nagar station the closest practical metro stop to our building.',
      bus: 'City bus route 16 runs the Indira Nagar and Faizabad Road corridor through Polytechnic in Vibhuti Khand, and route 103 also stops at Polytechnic. From there it is a short auto ride, or stay on to the Indira Gandhi Pratishthan stop.',
      directionsOrigin: 'Indira Nagar, Lucknow, Uttar Pradesh'
    },
    faqs: [
      {
        question: 'Is NeoHub located in Indira Nagar?',
        answer: 'No, but it is the closest of the localities we serve. NeoHub operates from Gomti Nagar — Levana Cyber Heights and Bhavya Corporate Tower in Vibhuti Khand, plus Experion — roughly 3–5 km from Indira Nagar depending on your sector.'
      },
      {
        question: 'How long is the commute from Indira Nagar to NeoHub?',
        answer: 'Usually 10–20 minutes by car outside peak hours, and 20–35 minutes during the weekday rush. It is the shortest commute of any locality we serve outside Gomti Nagar itself.'
      },
      {
        question: 'Which metro station is closest to NeoHub?',
        answer: 'Indira Nagar station on the Red Line is the closest practical metro stop to Levana Cyber Heights, at roughly 2.5–3 km. Neither Gomti Nagar nor Vibhuti Khand has a metro station, so plan on an auto or e-rickshaw for the last leg. Note that Gomti Nagar railway station is a mainline station, not a metro stop.'
      },
      {
        question: 'Can I take a bus from Indira Nagar to NeoHub?',
        answer: 'Yes. City bus route 16 covers the Indira Nagar and Faizabad Road corridor and stops at Polytechnic in Vibhuti Khand; route 103 also serves Polytechnic. The Indira Gandhi Pratishthan stop is a 1–4 minute walk from our building.'
      },
      {
        question: 'What is the best driving route from Indira Nagar?',
        answer: 'Take Indira Nagar Main Road or the Bhootnath side onto Faizabad (Ayodhya) Road, then continue through Polytechnic Chauraha into Vibhuti Khand. If you are in the eastern sectors, Munshipulia and the Ring Road onto Faizabad Road is often faster.'
      },
      {
        question: 'Is parking available for members commuting from Indira Nagar?',
        answer: 'Yes. Levana Cyber Heights provides parking for office members and guests, so driving in from Indira Nagar and the surrounding sectors is straightforward.'
      }
    ]
  }
};

// SSG slugs compiler
export async function generateStaticParams() {
  const allSlugs = [
    ...localities.map(slug => ({ slug })),
    ...services.map(slug => ({ slug })),
    ...SEO_LANDING_SLUGS.map(slug => ({ slug })),
  ];
  return allSlugs;
}

interface PageProps {
  params: Promise<{ slug: string }>;
}

// Generate dynamic metadata
export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  
  if (localities.includes(slug as LocalitySlug)) {
    const data = localityData[slug as LocalitySlug];
    return constructMetadata({
      title: data.metaTitle,
      description: data.metaDescription,
      canonical: `/${slug}`,
      absoluteTitle: true,
      ogSubtitle: data.slogan,
      keywords: [`coworking in ${data.name}`, `office space in ${data.name}`, `best desk ${data.name}`],
    });
  }

  if (services.includes(slug as ServiceSlug)) {
    const data = serviceData[slug as ServiceSlug];
    return constructMetadata({
      title: data.metaTitle,
      description: data.metaDescription,
      canonical: `/${slug}`,
      absoluteTitle: true,
      ogSubtitle: `${data.name} at NeoHub · Gomti Nagar, Lucknow`,
      keywords: [data.name, `${data.name} lucknow`, `${data.name} gomti nagar`],
    });
  }

  if (isSeoLandingSlug(slug)) {
    const data = seoLandings[slug];
    return constructMetadata({
      title: data.metaTitle,
      description: data.metaDescription,
      canonical: `/${slug}`,
      absoluteTitle: true,
      ogSubtitle: data.slogan,
      keywords: data.keywords,
    });
  }

  return constructMetadata({
    title: "Page not found",
    description: "The page you requested is not available on NeoHub.",
    canonical: `/${slug}`,
    noIndex: true,
  });
}

// Unified Render Component
export default async function ProgrammaticPage({ params }: PageProps) {
  const { slug } = await params;

  const isLocality = localities.includes(slug as LocalitySlug);
  const isService = services.includes(slug as ServiceSlug);
  const isLanding = isSeoLandingSlug(slug);

  if (!isLocality && !isService && !isLanding) {
    notFound();
  }

  if (isLanding) {
    const landing = seoLandings[slug];
    const centre = landing.centreId
      ? neoHubAddresses.find((c) => c.id === landing.centreId)
      : undefined;
    return (
      <SeoLandingView
        landing={landing}
        extraSchema={centre ? getBuildingSchema(centre) : undefined}
      />
    );
  }

  // 1. Render Locality Landing Page
  if (isLocality) {
    const data = localityData[slug as LocalitySlug];
    const breadcrumbItems = [
      { name: 'Home', item: '/' },
      { name: 'Localities', item: '/spaces' },
      { name: data.name, item: `/${slug}` }
    ];

    // Commute guides lead with the journey; their landmarks are starting points, so they follow it.
    const landmarksCard = (
      <div className="seo-card">
        <h2 className="seo-card-title">
          {data.commute ? `Common starting points in ${data.name}` : 'Strategic Proximity & Near Landmarks'}
        </h2>
        <div className="seo-landmarks-grid">
          {data.landmarks.map((landmark, i) => (
            <div key={i} className="seo-landmark-item">{landmark}</div>
          ))}
        </div>
      </div>
    );

    return (
      <>
        <PageBanner title={data.bannerTitle || `Coworking in ${data.name}`} breadcrumbLabel={data.name} />
        <BreadcrumbSchema items={breadcrumbItems} />
        <FAQSchema items={data.faqs} />
        {slug === 'gomti-nagar'
          ? getNetworkLocationsSchema().map((loc) => (
              <JsonLd key={loc['@id']} data={loc} />
            ))
          : null}

        <div className="seo-page">
          <div className="container">
            <div className="seo-page-inner">
              <div className="seo-hero">
                <span className="seo-eyebrow">NeoHub Lucknow</span>
                <h2 className="seo-title">{data.slogan}</h2>
                <p className="seo-lead">{data.description}</p>
              </div>

              {slug === 'gomti-nagar' ? <GomtiNagarExtras /> : null}

              {data.commute ? null : landmarksCard}

              {data.commute ? (
                <>
                  <div className="seo-card">
                    <h2 className="seo-card-title">Commute from {data.name} to NeoHub Gomti Nagar</h2>
                    <p className="seo-lead" style={{ textAlign: 'left', margin: '0 0 20px' }}>
                      The map below is a driving route to Levana Cyber Heights in Vibhuti Khand — not a centre inside {data.name}.
                    </p>
                    <dl className="seo-commute-grid">
                      <div className="seo-commute-item">
                        <dt>Distance</dt>
                        <dd>{data.commute.distance}</dd>
                      </div>
                      <div className="seo-commute-item">
                        <dt>Drive (off-peak / peak)</dt>
                        <dd>{data.commute.driveOffPeak} / {data.commute.drivePeak}</dd>
                      </div>
                      <div className="seo-commute-item">
                        <dt>Typical driving route</dt>
                        <dd>{data.commute.route}</dd>
                      </div>
                      <div className="seo-commute-item">
                        <dt>Metro</dt>
                        <dd>{data.commute.metro}</dd>
                      </div>
                      <div className="seo-commute-item">
                        <dt>Bus</dt>
                        <dd>{data.commute.bus}</dd>
                      </div>
                    </dl>
                  </div>
                  <div className="seo-section">
                    <h2 className="seo-card-title">Driving directions from {data.name}</h2>
                    <div className="seo-map-wrap">
                      <iframe
                        src={data.mapEmbedUrl}
                        width="100%"
                        height="450"
                        style={{ border: 0 }}
                        allowFullScreen={true}
                        loading="lazy"
                        referrerPolicy="no-referrer-when-downgrade"
                        title={`Driving directions from ${data.name} to NeoHub Gomti Nagar`}
                      ></iframe>
                    </div>
                  </div>
                  {landmarksCard}
                </>
              ) : localitiesWithLocations.includes(slug as typeof localitiesWithLocations[number]) ? (
                <div className="seo-card">
                  <NeoHubLocations showMaps title={`NeoHub Centres in ${data.name}`} />
                </div>
              ) : null}

              <div className="seo-card">
                <h2 className="seo-card-title">Workspaces you can book</h2>
                <ul className="seo-related-list">
                  {relatedWorkspaceLinks.map((link) => (
                    <li key={link.href}>
                      <Link href={link.href}>{link.label}</Link>
                    </li>
                  ))}
                  {workspaceGuideLinks.map((link) => (
                    <li key={link.href}>
                      <Link href={link.href}>{link.label}</Link>
                    </li>
                  ))}
                  <li>
                    <Link href="/pricing">Published pricing</Link>
                  </li>
                </ul>
              </div>

              <div className="seo-card">
                <h2 className="seo-card-title">Frequently Asked Questions</h2>
                <FaqAccordion items={data.faqs} />
              </div>
            </div>
          </div>
        </div>
      </>
    );
  }

  // 2. Render Service Landing Page
  if (isService) {
    const data = serviceData[slug as ServiceSlug];
    const serviceSchema = getServiceSchema(
      data.bannerTitle || data.name,
      data.lead || data.pricingDescription,
      data.pricing
    );
    const breadcrumbItems = [
      { name: 'Home', item: '/' },
      { name: 'Spaces', item: '/spaces' },
      { name: data.name, item: `/${slug}` }
    ];

    return (
      <>
        <PageBanner title={data.bannerTitle || data.name} breadcrumbLabel={data.name} />
        <JsonLd data={serviceSchema} />
        <BreadcrumbSchema items={breadcrumbItems} />
        <FAQSchema items={data.faqs} />

        <div className="seo-page">
          <div className="container">
            <div className="seo-page-inner">
              <div className="seo-hero">
                <span className="seo-eyebrow">Office Solutions</span>
                <h2 className="seo-title">{data.heroTitle || `${data.name} in Gomti Nagar`}</h2>
                <p className="seo-lead">{data.lead || data.pricingDescription}</p>
              </div>

              <div className="seo-pricing-grid">
                {data.pricing.map((priceItem, i) => (
                  <div key={i} className="seo-price-card">
                    <span className="seo-price-badge">{priceItem.badge || 'Lucknow Rate'}</span>
                    <h3 className="seo-price-name">{priceItem.name}</h3>
                    <p className="seo-price-amount">{inr(priceItem.price)}</p>
                    <p className="seo-price-unit">per {priceItem.unit}</p>
                    {priceItem.note ? <p className="seo-price-note">{priceItem.note}</p> : null}
                    <a
                      href={`https://wa.me/917000481286?text=Hi%20NeoHub%20I%20am%20interested%20in%20${encodeURIComponent(priceItem.name)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="seo-cta-btn"
                    >
                      {data.ctaLabel || 'Book Free Tour'}
                    </a>
                  </div>
                ))}
              </div>

              <div className="seo-card">
                <h2 className="seo-card-title">{slug === 'meeting-rooms' ? "What's included" : 'What is Included in Your Membership'}</h2>
                <div className="seo-features-grid">
                  {data.features.map((feature, i) => (
                    <div key={i} className="seo-feature-item">
                      <span className="seo-feature-check" aria-hidden="true">✓</span>
                      <span>{feature}</span>
                    </div>
                  ))}
                </div>
              </div>

              {slug === 'meeting-rooms' ? <MeetingRoomsExtras /> : null}

              {slug in centreComparisonBySlug ? <CentreComparison {...centreComparisonBySlug[slug]} /> : null}

              {planFitSlugs.includes(slug) ? <PlanFitGuide /> : null}

              {slug === 'virtual-office' ? (
                <div className="seo-card">
                  <h2 className="seo-card-title">GST registration vs company address</h2>
                  <div className="seo-intent-grid">
                    <div className="seo-intent-card">
                      <h3>GST registration kit — ₹18,000/year</h3>
                      <p>
                        Use this when you need a Gomti Nagar address to file GST. The kit covers the landlord NOC,
                        utility bill, rent agreement and ownership papers your CA typically asks for.
                      </p>
                      <p>
                        <Link href="/gst-registration-lucknow">GST registration virtual office →</Link>
                      </p>
                    </div>
                    <div className="seo-intent-card">
                      <h3>Business address only — ₹12,000/year</h3>
                      <p>
                        Use this for company incorporation, mail handling and a professional letterhead address
                        without the GST document pack. Meeting-room credits are available on both plans.
                      </p>
                      <p>
                        <Link href="/company-registration-lucknow">Company registration address →</Link>
                      </p>
                    </div>
                  </div>
                </div>
              ) : null}

              <div className="seo-card">
                <h2 className="seo-card-title">Related workspaces</h2>
                <ul className="seo-related-list">
                  {relatedWorkspaceLinks
                    .filter((link) => link.href !== `/${slug}`)
                    .map((link) => (
                      <li key={link.href}>
                        <Link href={link.href}>{link.label}</Link>
                      </li>
                    ))}
                  <li>
                    <Link href="/gomti-nagar">Coworking in Gomti Nagar</Link>
                  </li>
                  <li>
                    <Link href="/pricing">Published pricing</Link>
                  </li>
                  <li>
                    <Link href="/contact">Book a tour</Link>
                  </li>
                  {slug === "meeting-rooms" ? (
                    <>
                      <li>
                        <Link href="/levana-cyber-heights">Levana Cyber Heights</Link>
                      </li>
                      <li>
                        <Link href="/bhavya-corporate-tower">Bhavya Corporate Tower</Link>
                      </li>
                      <li>
                        <Link href="/experion">Experion</Link>
                      </li>
                    </>
                  ) : null}
                  <li>
                    <Link href="/blog/coworking-space-pricing-lucknow-2026">
                      Coworking pricing in Lucknow (2026)
                    </Link>
                  </li>
                  {(slug === "meeting-rooms" || slug === "conference-hall") ? (
                    <li>
                      <Link href="/blog/meeting-rooms-conference-booking-gomti-nagar">
                        Meeting room booking in Gomti Nagar
                      </Link>
                    </li>
                  ) : null}
                </ul>
              </div>

              <div className="seo-card">
                <h2 className="seo-card-title">Frequently Asked Questions</h2>
                <FaqAccordion items={data.faqs} />
              </div>
            </div>
          </div>
        </div>
      </>
    );
  }
}
