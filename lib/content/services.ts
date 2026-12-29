import { FAQItem, ServicePricingInfo } from "@/types/seo";

export const services = ['private-cabins', 'dedicated-desk', 'hot-desk', 'virtual-office', 'meeting-rooms', 'conference-hall'] as const;

export type ServiceSlug = (typeof services)[number];

export const serviceData: Record<ServiceSlug, {
  name: string;
  metaTitle: string;
  metaDescription: string;
  bannerTitle?: string;
  heroTitle?: string;
  lead?: string;
  ctaLabel?: string;
  pricingDescription: string;
  features: string[];
  pricing: ServicePricingInfo[];
  faqs: FAQItem[];
}> = {
  'private-cabins': {
    name: 'Premium Private Cabins',
    bannerTitle: 'Private Cabins in Gomti Nagar, Lucknow',
    metaTitle: 'Private Cabin Office Spaces Lucknow | NeoHub Gomti Nagar',
    metaDescription: 'Rent lockable private cabins for teams in Gomti Nagar, Lucknow. Soundproof office cabins, high-speed fiber backup, biometric locks, and meeting room credits.',
    pricingDescription: 'Secure, sound-insulated private cabins designed for startups and corporate branches requiring high data privacy and dedicated assets.',
    features: ['Biometric Access Control', 'Dedicated High-Speed Bandwidth', 'Free Printing Credits', 'Access to Reception Support', 'Unlimited Tea & Coffee'],
    pricing: [
      { name: 'Private Cabin — Cyber Heights / Bhavya', price: '20000', currency: 'INR', unit: 'Month + GST', unitCode: 'MON', note: 'Per cabin (typically 4–8 seats), not per seat', badge: 'Best Value' },
      { name: 'Private Cabin — Experion', price: '25000', currency: 'INR', unit: 'Month + GST', unitCode: 'MON', note: 'Per cabin (typically 4–8 seats), not per seat', badge: 'Experion' }
    ],
    faqs: [
      {
        question: 'Are the private cabins lockable?',
        answer: 'Yes. Every cabin is lockable with biometric access or unique keys. Only authorised members of that cabin can enter.'
      },
      {
        question: 'Is ₹20,000 per seat or per cabin?',
        answer: 'Per cabin, per month + GST. Typical layouts hold 4–8 people. A per-seat quote for a larger team is calculated on the tour from the actual floor plan.'
      },
      {
        question: 'What team sizes do cabins support?',
        answer: 'Standard cabins start around 4 seats. Enterprise suites at Cyber Heights and Bhavya can be configured for 5–50+ with custom networking if you need a larger contiguous room.'
      },
      {
        question: 'Which centres offer private cabins?',
        answer: 'All three Gomti Nagar centres — Cyber Heights, Bhavya Corporate Tower, and Experion. Bhavya is the 500-seat centre if you need room to grow without changing buildings.'
      },
      {
        question: 'Is there a lock-in period?',
        answer: 'Cabin memberships are month-to-month unless you ask for a longer hold to lock a specific layout. Confirm the current notice period on the proposal.'
      },
      {
        question: 'Are meeting rooms included with a cabin?',
        answer: 'Members get access to book conference inventory. Hourly rates start at ₹500 at Cyber Heights and Bhavya, and ₹600 at Experion. Larger workshops use the conference hall packages.'
      }
    ]
  },
  'dedicated-desk': {
    name: 'Dedicated Desks',
    bannerTitle: 'Dedicated Desks in Gomti Nagar, Lucknow',
    metaTitle: 'Dedicated Desks in Gomti Nagar, Lucknow | NeoHub',
    metaDescription: 'Book dedicated coworking desks in Gomti Nagar, Lucknow. Get your own fixed workspace, ergonomic seating, secure lockers, and gigabit fiber backup.',
    pricingDescription: 'Your own fixed desk in a vibrant shared space. Ideal for freelancers, remote developers, and growing startup teams.',
    features: ['Personal Assigned Desk', 'Ergonomic Office Chair', 'Secure Storage Lockers', 'High-Speed Dual Fiber Internet', 'Daily Housekeeping Services'],
    pricing: [
      { name: 'Workstation — Cyber Heights / Bhavya', price: '5500', currency: 'INR', unit: 'Month + GST', unitCode: 'MON', note: 'Per reserved seat / month', badge: 'Most Popular' },
      { name: 'Workstation — Experion', price: '6500', currency: 'INR', unit: 'Month + GST', unitCode: 'MON', note: 'Per reserved seat / month', badge: 'Experion' }
    ],
    faqs: [
      {
        question: 'Do I get a locker with my dedicated desk?',
        answer: 'Yes. Every monthly dedicated desk membership includes a personal locker at no extra charge.'
      },
      {
        question: 'Is the ₹5,500 rate per seat?',
        answer: 'Yes. Dedicated desks are billed per reserved seat per month + GST: ₹5,500 at Cyber Heights and Bhavya, ₹6,500 at Experion.'
      },
      {
        question: 'Can I keep the same desk every day?',
        answer: 'Yes. A dedicated desk is yours — it is not hot-desked overnight. That is the difference from the ₹350/day hot-desk pass.'
      },
      {
        question: 'Can a small team sit together?',
        answer: 'Yes. We cluster neighbouring dedicated desks for 2–4 person pods. If you need acoustic privacy every day, a private cabin is the better next step.'
      },
      {
        question: 'What is included besides the desk?',
        answer: 'Ergonomic chair, dual-fiber internet, housekeeping, pantry tea/coffee, reception support, and the ability to book meeting rooms by the hour.'
      },
      {
        question: 'How fast can I start?',
        answer: 'Most dedicated desks can be assigned within a few days of a confirmed tour, subject to current inventory at that centre.'
      }
    ]
  },
  'hot-desk': {
    name: 'Flexible Hot Desks',
    bannerTitle: 'Hot Desks in Gomti Nagar, Lucknow',
    metaTitle: 'Hot Desking Lucknow | Flexible Shared Workstations',
    metaDescription: 'Hot desks at NeoHub Gomti Nagar from ₹350/day or ₹3,500/month. Pick any free seat in the open lounge with fast Wi-Fi and tea/coffee. WhatsApp to hold a seat.',
    pricingDescription: 'Plug-and-play flex desks in our premium open lounge area. Choose any available desk and start working instantly.',
    features: ['Flexible Seating Arrangement', 'Gigabit Wi-Fi Connectivity', 'Access to Shared Amenities', 'Complimentary Beverages', 'Networking Events Access'],
    pricing: [
      { name: 'Daily Hot Desk Pass', price: '350', currency: 'INR', unit: 'Day', unitCode: 'DAY', badge: 'Day Pass' },
      { name: 'Monthly Hot Desk Membership', price: '3500', currency: 'INR', unit: 'Month', unitCode: 'MON', badge: 'Monthly Flex' }
    ],
    faqs: [
      {
        question: 'Can I book a hot desk daily?',
        answer: 'Yes. Daily visitor passes start at ₹350 per day, with full Wi-Fi and pantry access for that day.'
      },
      {
        question: 'What is the monthly hot-desk rate?',
        answer: '₹3,500 per month for a flexible seat in the open lounge. You pick any available desk rather than a reserved workstation.'
      },
      {
        question: 'When should I upgrade to a dedicated desk?',
        answer: 'At 11+ days a month, the ₹3,500 monthly hot desk already beats daily passes. From 16+ days—or whenever you want a fixed seat and locker—upgrade to the ₹5,500 dedicated desk.'
      },
      {
        question: 'Do I need to book in advance?',
        answer: 'Walk-ins are possible on quiet days. For Monday mornings or month-end, message us on WhatsApp so we hold a seat.'
      },
      {
        question: 'Which centre should I use for a day pass?',
        answer: 'Cyber Heights is the usual first stop. If that floor is full we will point you to Bhavya or Experion in the same corridor.'
      },
      {
        question: 'Is printing included on a day pass?',
        answer: 'Light printing is available at reception. Heavy print jobs should be flagged when you book so we can confirm credits.'
      }
    ]
  },
  'virtual-office': {
    name: 'Virtual Offices',
    metaTitle: 'Virtual Office Lucknow | GST & Company Registration Address',
    metaDescription: 'Gomti Nagar business address from ₹12,000/year, or the ₹18,000/year GST kit with documents. Mail handling included. No Google Business Profile. Enquire today.',
    bannerTitle: 'Virtual Office in Lucknow — GST & Company Address',
    heroTitle: 'Gomti Nagar business address, mail handling, GST kit',
    ctaLabel: 'Request Virtual Office Kit',
    pricingDescription: 'Establish a corporate presence with a premium address at Levana Cyber Heights, complete with mail forwarding and GST registration compliance.',
    features: ['Premium Business Address', 'GST Registration Support', 'Company Registry Support', 'Professional Mail Handling', 'Meeting Room Access Credits'],
    pricing: [
      { name: 'Annual GST Registration Plan', price: '18000', currency: 'INR', unit: 'Year', unitCode: 'ANN', badge: 'GST Kit' },
      { name: 'Business Address Only', price: '12000', currency: 'INR', unit: 'Year', unitCode: 'ANN', badge: 'Address Only' }
    ],
    faqs: [
      {
        question: 'What documents are provided for GST registration?',
        answer: 'The GST plan includes a documentation kit: landlord NOC, utility bill, rent agreement, and ownership papers your CA typically needs to file a GST address.'
      },
      {
        question: 'What is the difference between ₹12,000 and ₹18,000?',
        answer: '₹12,000/year is a business address with mail handling. ₹18,000/year is the GST-registration kit. Both are billed annually plus GST.'
      },
      {
        question: 'Does a virtual office include a Google Business Profile?',
        answer: 'No. Google requires a staffed location with your own signage. A mailing address alone is not eligible for a GBP. We do not sell or include Google listings with virtual office plans.'
      },
      {
        question: 'Can I use the address for company incorporation?',
        answer: 'Yes. The business-address plan supports company registry filings. Share the exact document list your ROC consultant needs before we issue papers.'
      },
      {
        question: 'Do I get meeting room credits?',
        answer: 'Virtual office plans include limited meeting-room access so you can take client meetings in Gomti Nagar without maintaining a full desk. Confirm the current credit on the proposal.'
      },
      {
        question: 'Where is the registered address?',
        answer: 'Levana Cyber Heights, TC-212, 2nd Floor, Vibhuti Khand, Gomti Nagar, Lucknow 226010. Mail is handled at that centre.'
      },
      {
        question: 'How long does onboarding take?',
        answer: 'Most address kits are issued within a few working days after KYC. GST filing timelines then depend on your CA, not on NeoHub.'
      }
    ]
  },
  'meeting-rooms': {
    name: 'Meeting Rooms',
    metaTitle: 'Meeting Rooms in Gomti Nagar Lucknow | From ₹500/hr | NeoHub',
    metaDescription: 'Book hourly meeting and conference rooms in Gomti Nagar: ₹500/hr at Cyber Heights and Bhavya, ₹600/hr at Experion. Open to members and non-members. Book now.',
    bannerTitle: 'Meeting Rooms & Conference Rooms in Gomti Nagar, Lucknow',
    heroTitle: 'Rates by centre',
    ctaLabel: 'Book a Room',
    lead: 'Book hourly meeting and conference rooms at NeoHub in Gomti Nagar — members and external teams. Rooms include HD screens or a projector, video-conferencing gear, whiteboard, Wi-Fi, and beverages. Rates start at ₹500/hr at Cyber Heights and Bhavya, and ₹600/hr at Experion. Call +91 70004 81286, use the contact form, or WhatsApp to check the same-day calendar.',
    pricingDescription: 'Hourly meeting and conference rooms with AV across Cyber Heights, Bhavya, and Experion — members and non-members.',
    features: ['High-Definition Smart Screens', 'Video Conferencing Gear', 'Whiteboards and Markers', 'Complimentary Water & Beverages', 'High-Speed Wi-Fi'],
    pricing: [
      { name: 'Conference Booking — Cyber Heights / Bhavya', price: '500', currency: 'INR', unit: 'Hour', unitCode: 'HUR', badge: 'Cyber / Bhavya' },
      { name: 'Conference Booking — Experion', price: '600', currency: 'INR', unit: 'Hour', unitCode: 'HUR', badge: 'Experion' },
      { name: 'Half-day conference package', price: '7500', currency: 'INR', unit: '4 Hours', unitCode: 'HUR', unitQuantity: 4, note: 'Cyber Heights & Bhavya; ask on tour for Experion', badge: 'Half-Day' }
    ],
    faqs: [
      {
        question: 'Can I book a meeting room for just one hour?',
        answer: 'Yes. Bookings start at one hour. ₹500/hour at Cyber Heights and Bhavya, ₹600/hour at Experion.'
      },
      {
        question: 'What capacity do the rooms hold?',
        answer: 'Compact meeting cabins seat 4–8. Larger conference layouts seat 8–20. Tell us headcount when you book so we assign the right room.'
      },
      {
        question: 'What AV is included?',
        answer: 'HD displays or projector, video-conferencing setup, whiteboard, and Wi-Fi. Arrive 10 minutes early to test screen mirroring.'
      },
      {
        question: 'Can non-members book?',
        answer: 'Yes. External teams book hourly rooms for client visits in Gomti Nagar even if their registered office is elsewhere.'
      },
      {
        question: 'Is there a full-day option?',
        answer: 'Yes. For workshops use a half-day or full-day conference hall package rather than stacking hourly slots — from ₹7,500 for four hours.'
      },
      {
        question: 'Can I book the same day?',
        answer: 'Sometimes, if the calendar is open. For investor or client meetings, reserve at least 24 hours ahead.'
      }
    ]
  },
  'conference-hall': {
    name: 'Corporate Conference Halls',
    bannerTitle: 'Conference Hall for Rent in Gomti Nagar, Lucknow',
    metaTitle: 'Conference Hall for Rent Lucknow | Corporate Events Space',
    metaDescription: 'Rent a conference hall in Gomti Nagar, Lucknow for workshops and launches: ₹7,500 half-day or ₹12,000 full day, with projector, audio and an event coordinator.',
    ctaLabel: 'Book Conference Hall',
    pricingDescription: 'Large conference halls designed for corporate workshops, team gatherings, seminars, and product launches with complete technical layouts.',
    features: ['Projector Screens & Audio Systems', 'Adjustable Lighting Controls', 'Dedicated Event Coordinator', 'Catering Coordination Services', 'Separate Guest Lobby'],
    pricing: [
      { name: 'Half-Day Conference Hall Rent', price: '7500', currency: 'INR', unit: '4 Hours', unitCode: 'HUR', unitQuantity: 4, badge: 'Half-Day' },
      { name: 'Full-Day Conference Hall Rent', price: '12000', currency: 'INR', unit: '8 Hours', unitCode: 'HUR', unitQuantity: 8, badge: 'Full-Day' }
    ],
    faqs: [
      {
        question: 'Is catering available for corporate events?',
        answer: 'Yes. We coordinate coffee breaks and buffet lunches through partner vendors. Share dietary notes when you book.'
      },
      {
        question: 'What does the hall cost?',
        answer: '₹7,500 for a 4-hour half-day, or ₹12,000 for an 8-hour full day. AV and an event coordinator are included; catering is extra.'
      },
      {
        question: 'How many people can it hold?',
        answer: 'Layouts vary by centre. Tell us seated vs standing headcount and we will confirm the right floor before you send invites.'
      },
      {
        question: 'Is there a guest lobby?',
        answer: 'Yes. Guests check in at reception rather than walking onto the coworking floor.'
      },
      {
        question: 'Can startups use it for a product launch?',
        answer: 'Yes. Projector, audio, and lighting controls are part of the hall package. We can sequence a cabin hold the same week if you need a private prep room.'
      },
      {
        question: 'How far in advance should I book?',
        answer: 'A week is comfortable. Month-end and festival weeks fill faster — message us as soon as the date is firm.'
      }
    ]
  }
};

/** Formats a price like "5,500" or 20000 as "₹20,000". */
export const inr = (n: string | number) => `₹${Number(String(n).replace(/,/g, "")).toLocaleString("en-IN")}`;

// Look prices up by what they are, not their position, so reordering a list can't swap them.
function findPrice(slug: ServiceSlug, test: (p: ServicePricingInfo) => boolean) {
  const item = serviceData[slug].pricing.find(test);
  if (!item) throw new Error(`Missing price on ${slug}`);
  return item.price;
}

export const hotDeskRates = {
  day: findPrice("hot-desk", (p) => p.unitCode === "DAY"),
  month: findPrice("hot-desk", (p) => p.unitCode === "MON"),
};

export const virtualOfficeRates = {
  address: findPrice("virtual-office", (p) => /address/i.test(p.name)),
  gstKit: findPrice("virtual-office", (p) => /GST/.test(p.name)),
};
