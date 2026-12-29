import Link from "next/link";
import { neoHubAddresses } from "@/lib/siteData";

const PRICE = {
  cabin: { label: "Cabin from", format: (v) => `₹${v}/cabin/mo + GST` },
  workstation: { label: "Desk from", format: (v) => `₹${v}/seat/mo + GST` },
};

/** Per-centre facts for one product. `priceKey` picks a column from centre.pricing; omit it when prices are network-wide. */
export default function CentreComparison({ product, priceKey = undefined }) {
  const price = PRICE[priceKey];

  return (
    <div className="seo-card">
      <h2 className="seo-card-title">Where to get {product} in Gomti Nagar</h2>
      <p className="seo-lead" style={{ textAlign: "left", margin: "0 0 16px" }}>
        All three NeoHub centres are in Vibhuti Khand, Gomti Nagar. They are open 24 hours;
        Cyber Heights and Experion close on Sundays.
      </p>
      <div className="seo-compare-wrap">
        <table className="seo-compare-table">
          <thead>
            <tr>
              <th>Centre</th>
              <th>Seats</th>
              <th>Hours</th>
              {price ? <th>{price.label}</th> : null}
              <th>Address</th>
            </tr>
          </thead>
          <tbody>
            {neoHubAddresses.map((centre) => (
              <tr key={centre.id}>
                <td>
                  <Link href={centre.pagePath}>{centre.shortName}</Link>
                </td>
                <td>{centre.seats}</td>
                <td>{centre.hours}</td>
                {price ? <td>{price.format(centre.pricing[priceKey])}</td> : null}
                <td>{centre.address.split(", Lucknow")[0]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
