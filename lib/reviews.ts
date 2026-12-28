/** Centres with a review QR. Printed QRs point at /review/<slug>, so a Google listing can change here without reprinting. */
export const REVIEW_CENTRES = [
  { slug: "cyber-heights", name: "Cyber Heights", placeId: "ChIJEdns6m_jmzkRT_p73mXYo2o" },
  { slug: "bhavya", name: "Bhavya Corporate Tower", placeId: "ChIJI8Au_vXjmzkRV7lwMePMlKk" },
  { slug: "experion", name: "Experion", placeId: "ChIJgzYl3cnjmzkR3Ipd_VegoT0" },
];

export const googleReviewUrl = (placeId: string) => `https://search.google.com/local/writereview?placeid=${placeId}`;

/** [chip label, opening words of the review] */
export const REVIEW_USES = [
  ["Desk", "I use a coworking desk at"],
  ["Private cabin", "I work from a private office cabin at"],
  ["Meeting room", "I used a meeting room at"],
  ["Virtual office", "I have a virtual office at"],
  ["Just visiting", "I visited"],
];
/** [topic, chip when liked, how liking it reads, how "could be better" starts] */
export const REVIEW_TOPICS = [
  ["Wi-Fi", "Fast Wi-Fi", "the Wi-Fi is fast", "Wi-Fi"],
  ["Staff", "Helpful staff", "the staff are helpful", "staff support"],
  ["Location", "Easy to reach", "it is easy to reach", "location"],
  ["Cleanliness", "Clean", "the place is clean", "cleanliness"],
  ["Seating", "Comfortable seating", "the seating is comfortable", "seating"],
  ["Noise", "Quiet", "it is quiet enough to focus", "noise level"],
  ["Tea & coffee", "Good tea & coffee", "the tea and coffee are good", "tea and coffee"],
  ["Parking", "Easy parking", "parking is easy", "parking"],
  ["Price", "Fair price", "the price is fair", "price"],
];

const joined = (words: string[]) => (words.length > 1 ? `${words.slice(0, -1).join(", ")} and ${words.at(-1)}` : words[0]);

/** Says only what the customer tapped, good or bad. Google bans asking for specific content, so nothing is picked or praised for them. */
export function reviewDraft(centre: string, use: string, liked: string[], improve: string[]) {
  const words = (topics: string[], column: number) => joined(topics.map((t) => REVIEW_TOPICS.find(([topic]) => topic === t)![column]));
  const opening = REVIEW_USES.find(([label]) => label === use)?.[1];
  const good = liked.length ? words(liked, 2) : "";
  return [
    opening && `${opening} NeoHub ${centre} in Gomti Nagar, Lucknow.`,
    good && `${good[0].toUpperCase()}${good.slice(1)}.`,
    improve.length && `The ${words(improve, 3)} could be better.`,
  ].filter(Boolean).join(" ");
}
