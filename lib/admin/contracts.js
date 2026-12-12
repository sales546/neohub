export const PLANS = [["desk", "Dedicated desk"], ["cabin", "Private cabin"], ["virtual_office", "Virtual office"], ["meeting_credits", "Meeting credits"], ["custom", "Custom"]];
export const planLabel = (p) => Object.fromEntries(PLANS)[p] || p;
