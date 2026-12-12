export const LEAD_STAGES = [
  ["new", "New"], ["contacted", "Contacted"], ["tour_booked", "Tour booked"], ["toured", "Toured"],
  ["quote_sent", "Quote sent"], ["won", "Won"], ["lost", "Lost"], ["spam", "Spam"],
];
export const LEAD_SOURCES = [
  ["website", "Website"], ["whatsapp", "WhatsApp"], ["walk_in", "Walk-in"], ["phone", "Phone"],
  ["broker", "Broker"], ["referral", "Referral"], ["other", "Other"],
];
export const stageLabel = (s) => Object.fromEntries(LEAD_STAGES)[s] || (s ? s.replace(/_/g, " ") : "—");
