import Link from "next/link";
import { neoHubAddresses } from "@/lib/siteData";
import { hotDeskRates, inr, virtualOfficeRates } from "@/lib/content/services";

// Every figure comes from published rates, so this table never drifts from the price cards.
const cyber = neoHubAddresses.find((c) => c.id === "levana");
const experion = neoHubAddresses.find((c) => c.id === "experion");
// First day count where day passes cost strictly more than the monthly plan.
const breakEvenDays = Math.floor(Number(hotDeskRates.month) / Number(hotDeskRates.day)) + 1;

const PLANS = [
  {
    href: "/hot-desk",
    plan: "Hot desk",
    price: `${inr(hotDeskRates.day)}/day or ${inr(hotDeskRates.month)}/mo`,
    fit: "Freelancers and remote staff who come in a few days a week and don't need a fixed seat.",
  },
  {
    href: "/dedicated-desk",
    plan: "Dedicated desk",
    price: `${inr(cyber.pricing.workstation)}/seat/mo + GST (${inr(experion.pricing.workstation)} at Experion)`,
    fit: "People in most days who want the same desk, a locker and their setup left in place.",
  },
  {
    href: "/private-cabins",
    plan: "Private cabin",
    price: `${inr(cyber.pricing.cabin)}/cabin/mo + GST (${inr(experion.pricing.cabin)} at Experion)`,
    fit: "Teams that need a lockable room for calls and client data. The price is for the whole cabin, typically 4–8 seats.",
  },
  {
    href: "/meeting-rooms",
    plan: "Meeting room",
    price: `${inr(cyber.pricing.conference)}/hr (${inr(experion.pricing.conference)} at Experion)`,
    fit: "Client meetings and interviews, for members and non-members, without a monthly plan.",
  },
  {
    href: "/virtual-office",
    plan: "Virtual office",
    price: `${inr(virtualOfficeRates.address)}/yr address · ${inr(virtualOfficeRates.gstKit)}/yr GST kit`,
    fit: "Businesses that need a Gomti Nagar address for GST or company registration, not a desk.",
  },
];

export default function PlanFitGuide() {
  return (
    <div className="seo-card">
      <h2 className="seo-card-title">Which NeoHub plan fits you?</h2>
      <div className="seo-compare-wrap">
        <table className="seo-compare-table">
          <thead>
            <tr>
              <th>Plan</th>
              <th>Published price</th>
              <th>Best for</th>
            </tr>
          </thead>
          <tbody>
            {PLANS.map((p) => (
              <tr key={p.plan}>
                <td>
                  <Link href={p.href}>{p.plan}</Link>
                </td>
                <td>{p.price}</td>
                <td>{p.fit}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul style={{ margin: "16px 0 0", paddingLeft: 20 }}>
        <li>
          Coming in {breakEvenDays} or more days a month? The {inr(hotDeskRates.month)} monthly hot desk
          costs less than paying {inr(hotDeskRates.day)} a day.
        </li>
        <li>
          Need the same seat, storage, or quiet for calls every day? Move up to a dedicated desk, then
          a cabin when the team needs its own room.
        </li>
        <li>
          Cabins are priced per cabin, not per seat, so the cost per person drops as the team fills
          it. Confirm the cabin size for your headcount on the tour.
        </li>
      </ul>
    </div>
  );
}
