"use client";

import { useState } from "react";
import Link from "next/link";

export default function ContactMapsTabs({ locations = [] }) {
  const [activeId, setActiveId] = useState(() => locations[0]?.id || "");
  const active = locations.find((loc) => loc.id === activeId) || locations[0];
  if (!active) return null;

  return (
    <div className="contact-maps-tabbed">
      <div className="contact-map-tabs" role="tablist" aria-label="Select a NeoHub centre">
        {locations.map((loc) => {
          const selected = loc.id === active.id;
          return (
            <button
              key={loc.id}
              type="button"
              role="tab"
              aria-selected={selected}
              className={`contact-map-tab${selected ? " is-active" : ""}`}
              onClick={() => setActiveId(loc.id)}
            >
              <span>{loc.shortName || loc.name}</span>
              {loc.hours ? <small>{loc.hours}</small> : null}
            </button>
          );
        })}
      </div>

      <div className="contact-map-panel" role="tabpanel">
        <div className="contact-map-panel-meta">
          <div>
            <h3 className="contact-map-card-title">
              {active.name}
              {active.seats ? ` · ${active.seats} seats` : ""}
            </h3>
            <p className="contact-map-panel-address">{active.address}</p>
          </div>
          <div className="contact-map-panel-links">
            {active.pagePath ? (
              <Link href={active.pagePath} className="seo-cta-btn seo-cta-btn-ghost">
                Centre details
              </Link>
            ) : null}
            {active.googleMapsUrl ? (
              <a
                href={active.googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="seo-cta-btn"
              >
                Open in Google Maps
              </a>
            ) : null}
          </div>
        </div>

        <div className="contact-map-wrap">
          <iframe
            key={active.id}
            width="100%"
            height="380"
            style={{ border: 0 }}
            loading="lazy"
            allowFullScreen
            referrerPolicy="no-referrer-when-downgrade"
            title={`${active.name} map`}
            src={active.mapEmbedUrl}
          />
        </div>
      </div>
    </div>
  );
}
