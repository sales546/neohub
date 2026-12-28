/** Centres with a review QR. Printed QRs point at /review/<slug>, so a Google listing can change here without reprinting. */
export const REVIEW_CENTRES = [
  { slug: "cyber-heights", name: "Cyber Heights", placeId: "ChIJEdns6m_jmzkRT_p73mXYo2o" },
  { slug: "bhavya", name: "Bhavya Corporate Tower", placeId: "ChIJI8Au_vXjmzkRV7lwMePMlKk" },
  { slug: "experion", name: "Experion", placeId: "ChIJgzYl3cnjmzkR3Ipd_VegoT0" },
];

export const googleReviewUrl = (placeId: string) => `https://search.google.com/local/writereview?placeid=${placeId}`;

type Three = [string, string, string]; // every list of wordings has exactly three, see `way` below

/** [chip, three ways to open the review] */
export const REVIEW_USES: [string, Three][] = [
  ["Desk", ["I use a coworking desk at", "I work from a desk at", "My desk is at"]],
  ["Private cabin", ["I work from a private cabin at", "I have a private office cabin at", "My office is a cabin at"]],
  ["Meeting room", ["I used a meeting room at", "I had a meeting at", "I booked a meeting room at"]],
  ["Virtual office", ["I have a virtual office at", "I use the virtual office service at", "My virtual office is at"]],
  ["Just visiting", ["I visited", "I stopped by", "I was a visitor at"]],
];
/** [topic, chip when liked, three ways to say it, how "could be better" names it]. The three must mean the same: rewording never adds praise. */
export const REVIEW_TOPICS: [string, string, Three, string][] = [
  ["Wi-Fi", "Fast Wi-Fi", ["the Wi-Fi is fast", "the internet is quick", "the internet speed is good"], "Wi-Fi"],
  ["Staff", "Helpful staff", ["the staff are helpful", "the team helps when you need something", "the people at the desk are helpful"], "staff support"],
  ["Location", "Easy to reach", ["it is easy to reach", "getting there is easy", "the location is convenient"], "location"],
  ["Cleanliness", "Clean", ["the place is clean", "it is kept clean", "everything is clean"], "cleanliness"],
  ["Seating", "Comfortable seating", ["the seating is comfortable", "the chairs are comfortable", "it is comfortable to sit and work"], "seating"],
  ["Noise", "Quiet", ["it is quiet", "the noise level is low", "it is quiet enough to focus"], "noise level"],
  ["Tea & coffee", "Good tea & coffee", ["the tea and coffee are good", "I like the tea and coffee", "the chai and coffee are good"], "tea and coffee"],
  ["Parking", "Easy parking", ["parking is easy", "finding parking is easy", "I had no trouble parking"], "parking"],
  ["Price", "Fair price", ["the price is fair", "the pricing is reasonable", "it is fairly priced"], "price"],
];

const WORDINGS = 3 ** (REVIEW_TOPICS.length + 4);
/** Picks one wording of everything. */
export const randomWording = () => Math.floor(Math.random() * WORDINGS);
/** Always changes the opening, so "Reword" never gives the same text back. */
export const reword = (wording: number) => (wording - (wording % 3) + ((wording + 1) % 3) + 3 * randomWording()) % WORDINGS;

export function shuffled<T>(list: T[]) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

const joined = (words: string[]) => (words.length > 1 ? `${words.slice(0, -1).join(", ")} and ${words.at(-1)}` : words[0]);

/** Says only what the customer tapped, good or bad. Google bans asking for specific content, so nothing is picked or praised for them. */
export function reviewDraft(centre: string, use: string, liked: string[], improve: string[], wording: number) {
  // Each base-3 digit of `wording` chooses one phrase, so changing a pick never rewords the rest.
  const way = (digit: number, three: Three) => three[Math.floor(wording / 3 ** digit) % 3];
  const topic = (name: string) => REVIEW_TOPICS.findIndex(([t]) => t === name);

  const openings = REVIEW_USES.find(([label]) => label === use)?.[1];
  const place = way(1, [`NeoHub ${centre} in Gomti Nagar`, `NeoHub in ${centre}, Gomti Nagar`, `NeoHub ${centre}, Lucknow`]);
  const opening = openings ? `${way(0, openings)} ${place}.` : "";
  const good = liked.length ? joined(liked.map((l) => way(topic(l) + 4, REVIEW_TOPICS[topic(l)][2]))) : "";
  const liking = good && `${good[0].toUpperCase()}${good.slice(1)}.`;
  const nouns = improve.length ? joined(improve.map((l) => REVIEW_TOPICS[topic(l)][3])) : "";
  const better = nouns && way(2, [`The ${nouns} could be better.`, `There is room to improve the ${nouns}.`, `I would improve the ${nouns}.`]);
  return way(3, ["use first", "use first", "liked first"]) === "liked first"
    ? [liking, opening, better].filter(Boolean).join(" ")
    : [opening, liking, better].filter(Boolean).join(" ");
}
