/** Centres with a review QR. Printed QRs point at /review/<slug>, so a Google listing can change here without reprinting. */
export const REVIEW_CENTRES = [
  { slug: "cyber-heights", name: "Cyber Heights", placeId: "ChIJEdns6m_jmzkRT_p73mXYo2o" },
  { slug: "bhavya", name: "Bhavya Corporate Tower", placeId: "ChIJI8Au_vXjmzkRV7lwMePMlKk" },
  { slug: "experion", name: "Experion", placeId: "ChIJgzYl3cnjmzkR3Ipd_VegoT0" },
];

export const googleReviewUrl = (placeId: string) => `https://search.google.com/local/writereview?placeid=${placeId}`;

/** [chip label, how it reads in a sentence] */
export const REVIEW_USES = [
  ["Desk", "work from a desk"],
  ["Private cabin", "work from a private cabin"],
  ["Meeting room", "used a meeting room"],
  ["Virtual office", "have a virtual office"],
  ["Just visiting", "visited someone"],
];
export const REVIEW_TOPICS = [
  ["Wi-Fi", "Wi-Fi"],
  ["Staff", "staff"],
  ["Location", "location"],
  ["Cleanliness", "cleanliness"],
  ["Seating", "seating"],
  ["Noise level", "noise level"],
  ["Tea & coffee", "tea and coffee"],
  ["Parking", "parking"],
  ["Price", "price"],
];

const phrase = (list: string[][], label: string) => list.find(([l]) => l === label)?.[1] || "";
const joined = (labels: string[]) => {
  const words = labels.map((l) => phrase(REVIEW_TOPICS, l));
  return words.length > 1 ? `${words.slice(0, -1).join(", ")} and ${words.at(-1)}` : words[0];
};

/** Says only what the customer picked, good or bad: Google bans asking for specific content, so never add keywords or praise here. */
export function reviewDraft(centre: string, use: string, liked: string[], improve: string[]) {
  return [
    use && `I ${phrase(REVIEW_USES, use)} at NeoHub, ${centre}.`,
    liked.length && `I liked the ${joined(liked)}.`,
    improve.length && `The ${joined(improve)} could be better.`,
  ].filter(Boolean).join(" ");
}
